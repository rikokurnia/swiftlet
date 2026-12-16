import { z } from "zod";
import { sender, hub, ckb, check } from "./fiber.mjs";
import { all, run, uid, now, view } from "./db.mjs";
import { address, destination } from "./chain.mjs";

const contact = z.object({
  name: z.string().trim().min(1).max(80),
  ckb_address: z.string().max(500).optional(),
  fiber_pubkey: z
    .string()
    .regex(/^(0x)?0[23][a-f\d]{64}$/i)
    .or(z.literal(""))
    .optional(),
  notes: z.string().max(500).optional(),
});
export function contacts(owner) {
  return all(
    "SELECT id,name,ckb_address,fiber_pubkey,notes,created_at FROM contacts WHERE owner=? ORDER BY name",
    owner,
  );
}
export async function save(owner, body) {
  const c = contact.parse(body);
  check(c.ckb_address || c.fiber_pubkey, "Provide an address or public key");
  if (c.ckb_address) await destination(c.ckb_address);
  const id = uid();
  check(
    run(
      "INSERT OR IGNORE INTO contacts VALUES(?,?,?,?,?,?,?)",
      id,
      owner,
      c.name,
      c.ckb_address || null,
      c.fiber_pubkey || null,
      c.notes || null,
      now(),
    ),
    "Name already in use",
    409,
  );
  return { ...c, id };
}
export async function status(owner) {
  const [info, peer, list] = await Promise.all([
    sender("node_info"),
    hub("node_info"),
    sender("list_channels", {}),
  ]);
  const channels = list.channels
    .filter((c) => !c.funding_udt_type_script)
    .map((c) => ({
      channel_id: c.channel_id,
      peer_id: c.pubkey,
      state: c.state.state_name === "ChannelReady" ? "CHANNEL_READY" : c.state.state_name ?? c.state,
      local_balance: c.local_balance,
      remote_balance: c.remote_balance,
      offered_tlc_balance: c.offered_tlc_balance,
      channel_outpoint: c.channel_outpoint,
    }));
  const ready = channels.filter(
    (c) => c.state === "CHANNEL_READY" && c.peer_id === peer.pubkey,
  );
  const outpoint = ready[0]?.channel_outpoint;
  const funding = typeof outpoint === 'string' && /^0x[0-9a-f]{72}$/.test(outpoint)
    ? outpoint.slice(0,66) : outpoint?.tx_hash;
  const balance = ready.reduce((n, c) => n + BigInt(c.local_balance), 0n);
  const available = ready.reduce(
    (n, c) => n + BigInt(c.local_balance) - BigInt(c.offered_tlc_balance),
    0n,
  );
  const claims = all(
    "SELECT * FROM claims WHERE owner=? ORDER BY created_at DESC LIMIT 200",
    owner,
  ).map(view);
  const direct_payments = all(
    "SELECT * FROM direct_payments WHERE owner=? ORDER BY created_at DESC LIMIT 200",
    owner,
  ).map((r) => ({ ...view(r), payment_hash: r.fiber_payment_hash }));
  return {
    network: "Pudge Testnet",
    address: address(info.default_funding_lock_script),
    channels,
    node_info: {
      ...info,
      node_id: info.pubkey,
      open_channel_count: ready.length,
    },
    hub_pubkey: peer.pubkey,
    balance_ckb: ckb(balance),
    available_balance_ckb: ckb(available),
    funding_tx_hash: funding,
    funding_tx_url:
      funding && "https://pudge.explorer.nervos.org/transaction/" + funding,
    claims,
    active_claims: claims.filter((c) => ["HELD", "LOCKING"].includes(c.status)),
    direct_payments,
  };
}
