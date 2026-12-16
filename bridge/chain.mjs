import { ccc } from "@ckb-ccc/core";
import { readFileSync } from "node:fs";
import { sender, hub, check, Fault } from "./fiber.mjs";

const owner = ccc.ClientPublicTestnet.open({
  urls: ["https://testnet.ckb.dev/rpc"],
});
export const client = owner.value;
const signer = new ccc.SignerCkbPrivateKey(
  client,
  "0x" + readFileSync("signer", "utf8").trim(),
);
export const address = (lock) =>
  ccc.Address.fromScript(
    { codeHash: lock.code_hash, hashType: lock.hash_type, args: lock.args },
    client,
  ).toString();
export async function addresses() {
  return Promise.all([
    ...[sender, hub].map(async (rpc) =>
      address((await rpc("node_info")).default_funding_lock_script),
    ),
    signer.getRecommendedAddress(),
  ]);
}
export async function destination(value, n) {
  check(/^ckt1[a-z0-9]+$/.test(value), "Use a Pudge address");
  const { script } = await ccc.Address.fromString(value, client).catch(() => {
    throw new Fault("Invalid Pudge address");
  });
  const min = 8 + script.occupiedSize;
  if (n)
    check(
      n >= BigInt(min) * 100000000n,
      "This address requires at least " + min + " CKB per output",
    );
  return script;
}
export async function prepare(to, n) {
  const lock = await destination(to, n);
  check(
    lock.codeHash !==
      (await client.getKnownScript(ccc.KnownScript.AlwaysSuccess)).codeHash,
    "Unsafe recipient lock",
  );
  const tx = ccc.Transaction.from({
    outputs: [{ capacity: n, lock }],
    outputsData: ["0x"],
  });
  await tx.completeInputsByCapacity(signer);
  await tx.completeFeeBy(signer);
  const signed = await signer.signTransaction(tx);
  check(signed.outputs[0].capacity === n, "Output amount changed");
  return { hash: signed.hash(), raw: ccc.hexFrom(signed.toBytes()) };
}
export async function broadcast(hash, raw) {
  const known = await client.getTransaction(hash);
  if (!known)
    check(
      (await client.sendTransaction(ccc.Transaction.fromBytes(raw))) === hash,
      "Broadcast hash mismatch",
    );
  const receipt = await client.waitTransaction(hash, 0, 65000, 1600);
  check(
    receipt?.status === "committed" && receipt.blockNumber != null,
    "Waiting for Pudge confirmation",
    504,
  );
}
