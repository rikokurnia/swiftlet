import { all, now } from "./db.mjs";
import { complete, serial } from "./payout.mjs";
import { refund, observeLock } from "./holds.mjs";
import { finishDirect } from "./direct.mjs";

// Only retry operations that reuse a recorded hash. Never issue another keysend.
async function sweep() {
  const jobs = all(
    "SELECT * FROM claims WHERE (status='HELD' AND expires_at<=?) OR status IN ('LOCKING','CANCELLING','CLAIMING')",
    now(),
  );
  for (const row of jobs) {
    const fn =
      row.status === "CLAIMING"
        ? complete
        : row.status === "LOCKING"
          ? observeLock
          : refund;
    await fn(row).catch(() => console.warn("Unresolved hold", row.status));
  }
  for (const row of all(
    "SELECT * FROM direct_payments WHERE status IN ('SENDING','INFLIGHT') AND fiber_payment_hash IS NOT NULL",
  )) {
    await finishDirect(row).catch(() =>
      console.warn("Unresolved payment", row.status),
    );
  }
}
export function recover() {
  serial(sweep)
    .catch(() => console.warn("Recovery failed"))
    .finally(() => setTimeout(recover, 5000));
}
