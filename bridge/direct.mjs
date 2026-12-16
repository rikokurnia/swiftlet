import { run, uid, now, one, view } from "./db.mjs";
import {
  sender,
  hub,
  amount,
  check,
  parse,
  hex,
  payment,
  paid,
} from "./fiber.mjs";
import { prepare, broadcast } from "./chain.mjs";

export async function direct(
  owner,
  { recipient_label, amount_ckb, route, destination },
) {
  const id = uid(),
    n = amount(amount_ckb);
  let params, tx, expected;
  if (route === "FIBER_KEYSEND") {
    check(/^(0x)?0[23][a-f0-9]{64}$/i.test(destination), "Invalid node key");
    params = {
      target_pubkey: destination.replace(/^0x/, ""),
      amount: hex(n),
      keysend: true,
    };
  } else {
    let invoice = destination;
    if (route === "FIBER_TO_L1") {
      tx = await prepare(destination, n);
      invoice = (
        await hub("new_invoice", {
          amount: hex(n),
          currency: "Fibt",
          description: "Swiftlet Pudge",
          expiry: hex(600),
        })
      ).invoice_address;
    }
    const target = await parse(invoice);
    expected = target.payment_hash;
    check(amount(target.amount_ckb) === n, "Invoice amount changed");
    check(
      !one("SELECT id FROM claims WHERE payment_hash=?", expected),
      "Cannot pay a hold invoice directly",
    );
    check(
      !one(
        "SELECT id FROM direct_payments WHERE fiber_payment_hash=? AND status!='FAILED'",
        expected,
      ),
      "Invoice already submitted",
    );
    params = { invoice };
  }
  run(
    `INSERT INTO direct_payments VALUES(?,?,?,?,?,?,?,?,?,'SENDING',?)`,
    id,
    owner,
    recipient_label,
    amount_ckb,
    route,
    destination,
    expected ?? null,
    tx?.hash ?? null,
    tx?.raw ?? null,
    now(),
  );
  let result;
  try {
    result = await sender("send_payment", params);
  } catch (e) {
    if (e.code === 422)
      run("UPDATE direct_payments SET status='FAILED' WHERE id=?", id);
    throw e;
  }
  run(
    "UPDATE direct_payments SET status='INFLIGHT',fiber_payment_hash=? WHERE id=?",
    result.payment_hash,
    id,
  );
  return finishDirect(one("SELECT * FROM direct_payments WHERE id=?", id));
}
export async function finishDirect(row) {
  const { id, fiber_payment_hash: hash, l1_tx_hash, raw_tx } = row;
  if ((await payment(sender, hash)).status === "Failed") {
    run("UPDATE direct_payments SET status='FAILED' WHERE id=?", id);
    check(false, "Fiber payment failed", 422);
  }
  const p = await paid(sender, hash);
  if (l1_tx_hash) await broadcast(l1_tx_hash, raw_tx);
  run("UPDATE direct_payments SET status='CONFIRMED' WHERE id=?", id);
  return {
    ...view(row),
    status: "CONFIRMED",
    payment_hash: hash,
    preimage: p.payment_preimage,
  };
}
