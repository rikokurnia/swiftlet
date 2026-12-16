import { z } from "zod";
import { all, one, run, uid, now } from "./db.mjs";
import { check, amount } from "./fiber.mjs";
import { status } from "./wallet.mjs";
import { lock } from "./holds.mjs";
import { direct } from "./direct.mjs";

const schema = z
  .array(
    z.object({
      review_id: z.string(),
      recipient_label: z.string().trim().min(1).max(100),
      memo: z.string().max(300).optional(),
      amount_ckb: z.coerce.string(),
      route: z.enum([
        "CLAIM_LINK",
        "FIBER_TO_L1",
        "FIBER_INVOICE",
        "FIBER_KEYSEND",
      ]),
      destination: z.string().max(9000).optional(),
      expires_at: z.iso.datetime().optional(),
    }),
  )
  .min(1)
  .max(10);

export function record(owner, { message, reply, items }) {
  const id = uid();
  run(
    "INSERT INTO chat_messages VALUES(?,?,?,?,?,?,0)",
    uid(),
    owner,
    "user",
    message,
    null,
    now(),
  );
  run(
    "INSERT INTO chat_messages VALUES(?,?,?,?,?,?,0)",
    id,
    owner,
    "assistant",
    reply,
    items ? JSON.stringify(items) : null,
    now(),
  );
  return { review_id: id };
}

export async function execute(owner, body, hold) {
  const items = schema.parse(body.items ?? [body]);
  const id = items[0].review_id;
  const review = one(
    "SELECT * FROM chat_messages WHERE id=? AND session_id=? AND used=0",
    id,
    owner,
  );
  check(
    review?.action_payload_json &&
      Date.parse(review.created_at) > Date.now() - 900000,
    "Review expired or submitted. Check Activity.",
    409,
  );
  const original = JSON.parse(review.action_payload_json);
  check(items.length === original.length, "Review changed");
  let total = 0n;
  for (const [i, item] of items.entries()) {
    const old = original[i];
    check(
      item.review_id === id &&
        item.route === old.route &&
        item.destination === old.destination &&
        hold === (item.route === "CLAIM_LINK"),
      "Confirm the original route and destination",
    );
    total += amount(item.amount_ckb);
    if (hold) {
      const time = Date.parse(item.expires_at) - Date.now();
      check(
        time > 0 && time <= 72 * 3600000,
        "Choose an expiry within 72 hours",
      );
    }
  }
  // This public testnet demo spends from a shared vault. Bound cumulative exposure
  // even when a client rotates its anonymous browser session.
  const since = new Date(Date.now() - 86400000).toISOString();
  const reserved = all(
    `SELECT amount_ckb FROM claims WHERE status NOT IN ('REFUNDED','FAILED') AND (created_at>=? OR status IN ('HELD','LOCKING','CLAIMING'))
      UNION ALL SELECT amount_ckb FROM direct_payments WHERE status!='FAILED' AND created_at>=?`,
    since,
    since,
  ).reduce((sum, row) => sum + amount(row.amount_ckb), 0n);
  check(
    reserved + total <= amount("1000"),
    "Shared demo limit of 1,000 CKB per rolling day reached",
    429,
  );
  const wallet = await status(owner);
  check(
    wallet.node_info.open_channel_count,
    "Waiting for a funded channel",
    409,
  );
  check(
    total <= amount(wallet.available_balance_ckb),
    "Insufficient channel balance",
    409,
  );
  check(
    run("UPDATE chat_messages SET used=1 WHERE id=? AND used=0", id),
    "Already submitted",
    409,
  );
  const rows = [];
  for (const item of items)
    rows.push(await (hold ? lock : direct)(owner, item));
  return hold
    ? { claims: rows }
    : { payments: rows, ...(rows.length === 1 ? rows[0] : {}) };
}
