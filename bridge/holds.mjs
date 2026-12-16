import { run, claim, view, transition, uid, now, secret } from "./db.mjs";
import {
  hex,
  amount,
  check,
  sender,
  hub,
  payment,
  invoice,
  until,
} from "./fiber.mjs";

export async function lock(owner, item) {
  const { recipient_label, memo, amount_ckb, expires_at } = item;
  const id = uid(),
    { hash, encrypted } = secret();
  // Leave time for an in-progress Pudge confirmation after the link closes.
  const ttl = Math.ceil((Date.parse(expires_at) - Date.now()) / 1000) + 1800;
  const { invoice_address } = await hub("new_invoice", {
    currency: "Fibt",
    amount: hex(amount(amount_ckb)),
    description: "Swiftlet",
    payment_hash: hash,
    hash_algorithm: "sha256",
    expiry: hex(ttl),
    final_expiry_delta: hex(Math.max(10800000, (ttl + 300) * 1000)),
  });
  run(
    `INSERT INTO claims(id,owner,recipient_label,memo,amount_ckb,payment_hash,preimage_encrypted,
    fiber_invoice,status,expires_at,created_at) VALUES(?,?,?,?,?,?,?,?,'LOCKING',?,?)`,
    id,
    owner,
    recipient_label,
    memo || null,
    amount_ckb,
    hash,
    encrypted,
    invoice_address,
    expires_at,
    now(),
  );
  try {
    await sender("send_payment", {
      invoice: invoice_address,
      tlc_expiry_limit: hex(604800000),
    });
  } catch (e) {
    if (e.code === 422 && (await invoice(hash)).status === "Open") {
      await hub("cancel_invoice", { payment_hash: hash });
      transition(id, "LOCKING", "FAILED");
    }
    throw e;
  }
  return until(() => observeLock(claim(id)));
}

export async function observeLock(row) {
  const { id, payment_hash: hash } = row;
  const [i, p] = await Promise.all([invoice(hash), payment(sender, hash)]);
  if (p.status === "Failed") {
    transition(id, "LOCKING", "FAILED");
    check(false, "Hold rejected by Fiber", 422);
  }
  if (i.status !== "Received" || p.status !== "Inflight") return;
  transition(id, "LOCKING", "HELD");
  return view(claim(id));
}

export async function refund(row) {
  const { id, payment_hash: hash } = row,
    start = Date.now();
  if (row.status !== "CANCELLING") transition(id, "HELD", "CANCELLING");
  const i = await invoice(hash);
  if (!["Cancelled", "Expired"].includes(i.status))
    await hub("cancel_invoice", { payment_hash: hash });
  await until(async () => {
    const p = await payment(sender, hash);
    return (
      p.status === "Failed" &&
      ["Cancelled", "Expired"].includes((await invoice(hash)).status)
    );
  });
  run(
    "UPDATE claims SET status='REFUNDED', refund_ms=? WHERE id=? AND status='CANCELLING'",
    Date.now() - start,
    id,
  );
  return view(claim(id));
}
