import { setTimeout as delay } from "node:timers/promises";
export class Fault extends Error {
  constructor(message, code = 400) {
    super(message);
    this.code = code;
  }
}
export function check(ok, message, code) {
  if (!ok) throw new Fault(message, code);
}
export const hex = (n) => "0x" + BigInt(n).toString(16);
export const amount = (s) => {
  check(/^\d{1,8}(\.\d{1,8})?$/.test(s), "Invalid CKB amount");
  const [a, b = ""] = String(s).split(".");
  const n = BigInt(a) * 100000000n + BigInt(b.padEnd(8, "0"));
  check(n > 0n, "Amount must be positive");
  return n;
};
export const ckb = (n) =>
  BigInt(n) / 100000000n +
  "." +
  String(BigInt(n) % 100000000n).padStart(8, "0");
function node(port) {
  return async (method, params) => {
    const response = await fetch("http://127.0.0.1:" + port, {
      method: "POST",
      headers: { "content-type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        id: 1,
        jsonrpc: "2.0",
        method,
        params: params ? [params] : [],
      }),
    });
    const { result, error } = await response.json();
    if (error) {
      console.warn(method, error.code);
      throw new Fault("Fiber rejected " + method, 422);
    }
    return result;
  };
}
export const sender = node(8227),
  hub = node(8237);
export const invoice = (payment_hash) => hub("get_invoice", { payment_hash });
export const payment = (rpc, payment_hash) =>
  rpc("get_payment", { payment_hash });
export async function parse(invoice) {
  check(/^fibt[0-9]*1[a-z0-9]+$/.test(invoice), "Expected Pudge invoice");
  const { invoice: i } = await sender("parse_invoice", { invoice });
  const attrs = Object.assign({}, ...i.data.attrs);
  check(
    i.currency === "Fibt" &&
      i.amount &&
      BigInt(i.amount) > 0n &&
      !attrs.udt_type_script,
    "Native fixed-amount CKB invoices only",
  );
  check(
    !attrs.expiry_time ||
      Number(i.data.timestamp) + Number(attrs.expiry_time) * 1000 > Date.now(),
    "Expired invoice",
  );
  return {
    amount_ckb: ckb(i.amount),
    payment_hash: i.data.payment_hash,
    description: attrs.description,
  };
}
export async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  do {
    const value = await fn();
    if (value) return value;
    await delay(100);
  } while (Date.now() < end);
  throw new Fault("Still pending. Check Activity before retrying.", 504);
}
export async function paid(rpc, hash) {
  return until(async () => {
    const p = await payment(rpc, hash);
    check(p.status !== "Failed", "Fiber payment failed", 422);
    return p.status === "Success" && p;
  });
}
