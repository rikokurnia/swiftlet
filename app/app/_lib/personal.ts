import { ccc } from "@ckb-ccc/core";
import { decimal, looksLikePudge, shannons } from "../../../shared/pudge";

export async function preparePersonal(
  signer: ccc.Signer,
  from: string,
  to: string,
  value: string,
) {
  async function checkAccount() {
    if (
      signer.client.addressPrefix !== "ckt" ||
      !looksLikePudge(from) ||
      (await signer.getRecommendedAddress()) !== from
    )
      throw Error("Reconnect the same wallet on Pudge Testnet.");
  }
  await checkAccount();
  if (!looksLikePudge(to)) throw Error("Enter a Pudge testnet address.");
  const client = signer.client;
  const { script: lock } = await ccc.Address.fromString(to, client).catch(
    () => {
      throw Error("Check the recipient address.");
    },
  );
  const source = (await ccc.Address.fromString(from, client)).script;
  const amount = shannons(value);
  const minimum = BigInt(8 + lock.occupiedSize);
  if (amount < minimum * 100000000n)
    throw Error(`This recipient requires at least ${minimum} CKB.`);
  if (
    lock.codeHash ===
    (await client.getKnownScript(ccc.KnownScript.AlwaysSuccess)).codeHash
  )
    throw Error("Choose a protected recipient address.");
  const tx = ccc.Transaction.from({
    outputs: [{ capacity: amount, lock }],
    outputsData: ["0x"],
  });
  try {
    await tx.completeInputsByCapacity(signer);
    await tx.completeFeeBy(signer);
  } catch {
    throw Error(
      "Cannot prepare this transfer. Check spendable CKB, change capacity and network access.",
    );
  }
  // Never consume another account's cells or use tokens as fee inputs.
  for (const input of tx.inputs) {
    const cell = await input.getCell(client);
    if (
      !cell.cellOutput.lock.eq(source) ||
      cell.cellOutput.type ||
      cell.outputData !== "0x"
    )
      throw Error("Only plain CKB from the displayed address can be used.");
  }
  if (
    !tx.outputs[0].lock.eq(lock) ||
    tx.outputs[0].capacity !== amount ||
    tx.outputs.slice(1).some((o) => !o.lock.eq(source) || o.type)
  )
    throw Error("Unexpected recipient or change address.");
  const fee = await tx.getFee(client);
  if (fee < 0n || fee > 100000000n)
    throw Error("Unexpected transaction fee. Please refresh.");
  const hash = tx.hash();
  let submitted = false;
  return {
    from,
    to,
    amount: decimal(amount),
    fee: decimal(fee),
    async sign() {
      if (submitted) throw Error("Review already submitted.");
      submitted = true;
      await checkAccount();
      const signed = await signer.signTransaction(tx);
      if (signed.hash() !== hash)
        throw Error("Wallet changed the transaction.");
      return client.sendTransaction(signed);
    },
    async committed(id: string) {
      await client.waitTransaction(id, 1);
    },
  };
}
