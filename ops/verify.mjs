import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { ccc } from "@ckb-ccc/core";

const report = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const proofs = [
  ...report.matchAll(
    /\| (L1|Fiber) \| .0x([a-f0-9]{64}). \| .0x([a-f0-9]{64}). \|/g,
  ),
];
assert.equal(proofs.length, 2);
for (const [, mode, hash, preimage] of proofs) {
  assert.equal(
    createHash("sha256").update(Buffer.from(preimage, "hex")).digest("hex"),
    hash,
  );
  console.log(mode, "SHA-256 verified");
}
const receipts = [
  ...report.matchAll(
    /transaction\/(0x[a-f0-9]{64})\) \| ([0-9,]+) \| ([0-9,]+) CKB/g,
  ),
];
assert.equal(receipts.length, 4);
const owner = ccc.ClientPublicTestnet.open({
  urls: ["https://testnet.ckb.dev/rpc"],
});
try {
  for (const [, hash, block, capacity] of receipts) {
    const tx = await owner.value.getTransaction(hash);
    assert.equal(tx?.status, "committed");
    assert.equal(tx.blockNumber, BigInt(block.replaceAll(",", "")));
    assert.equal(
      tx.transaction.outputs[0].capacity,
      BigInt(capacity.replaceAll(",", "")) * 100000000n,
    );
    assert.equal(tx.transaction.hash(), hash);
    console.log(hash, tx.status, block, capacity + " CKB");
  }
  const r = await fetch("https://swiftlet.vercel.app/api/wallet/status");
  assert.equal(r.status, 200);
  const wallet = await r.json();
  assert.equal(wallet.funding_tx_hash, receipts[1][1]);
  assert(wallet.channels.some((c) => c.state === "CHANNEL_READY"));
  console.log(
    wallet.node_info.version,
    wallet.available_balance_ckb,
    "available CKB",
  );
} finally {
  await owner.dispose();
}
