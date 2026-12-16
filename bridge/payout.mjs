import { run, claim, view, transition, reveal, one } from "./db.mjs";
import {
  amount,
  check,
  sender,
  hub,
  invoice,
  payment,
  paid,
  parse,
} from "./fiber.mjs";
import { prepare, broadcast } from "./chain.mjs";

// Serialize selection of live cells and persist signed bytes before any broadcast.
let tail = Promise.resolve();
export function serial(fn) {
  const work = tail.then(fn);
  tail = work.catch(() => {});
  return work;
}

export async function redeem(id, { mode, ckbAddress, fiberInvoice }) {
  check(["L1", "FIBER"].includes(mode), "Unknown claim mode");
  const row = claim(id);
  check(Date.parse(row.expires_at) > Date.now(), "Expired link", 410);
  transition(id, "HELD", "CLAIMING");
  let hash, raw;
  try {
    const n = amount(row.amount_ckb);
    if (mode === "L1") {
      ({ hash, raw } = await prepare(ckbAddress, n));
    } else {
      const target = await parse(fiberInvoice);
      check(
        amount(target.amount_ckb) === n,
        "Invoice amount must match the link",
      );
      hash = target.payment_hash;
      check(
        !one(
          "SELECT id FROM claims WHERE payment_hash=? OR settlement_tx_hash=?",
          hash,
          hash,
        ),
        "Invoice already reserved",
      );
    }
    check(
      (await invoice(row.payment_hash)).status === "Received",
      "Hold is no longer live",
      409,
    );
    run(
      "UPDATE claims SET claim_mode=?,settlement_tx_hash=?,raw_tx=? WHERE id=?",
      mode,
      hash,
      raw ?? null,
      id,
    );
  } catch (e) {
    transition(id, "CLAIMING", "HELD");
    throw e;
  }
  if (mode === "FIBER") {
    try {
      await hub("send_payment", { invoice: fiberInvoice });
    } catch (e) {
      if (e.code === 422) release(id);
      throw e;
    }
  }
  return complete(claim(id));
}

function release(id) {
  run(
    "UPDATE claims SET status='HELD',claim_mode=NULL,settlement_tx_hash=NULL WHERE id=? AND status='CLAIMING'",
    id,
  );
}
export async function complete(row) {
  const { id, claim_mode: mode, settlement_tx_hash: hash, payment_hash } = row;
  if (!hash) return release(id);
  if (mode === "L1") await broadcast(hash, row.raw_tx);
  else {
    if ((await payment(hub, hash)).status === "Failed") {
      release(id);
      check(false, "Fiber payout failed", 422);
    }
    await paid(hub, hash);
  }
  if ((await invoice(payment_hash)).status !== "Paid") {
    await hub("settle_invoice", {
      payment_hash,
      payment_preimage: reveal(row),
    });
  }
  await paid(sender, payment_hash);
  transition(id, "CLAIMING", "CLAIMED_" + mode);
  return view(claim(id));
}
