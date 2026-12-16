import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { timingSafeEqual } from "node:crypto";
import { ZodError } from "zod";
import { claim, view, run } from "./db.mjs";
import { parse, check, Fault, invoice, payment, sender } from "./fiber.mjs";
import { status, contacts, save } from "./wallet.mjs";
import { serial, redeem } from "./payout.mjs";
import { refund } from "./holds.mjs";
import { execute, record } from "./reviews.mjs";
import { recover } from "./recovery.mjs";

const auth = Buffer.from("Bearer " + readFileSync("token", "utf8").trim());
async function route(method, url, owner, body) {
  const path = url.pathname;
  if (method === "GET" && path === "/wallet/status") return status(owner);
  if (path === "/contacts" && method === "GET") return contacts(owner);
  if (path === "/contacts" && method === "POST") return save(owner, body);
  if (/^\/contacts(\/[\w-]+)?$/.test(path) && method === "DELETE") {
    const id = path.split("/")[2] || url.searchParams.get("id") || body.id;
    check(
      id && run("DELETE FROM contacts WHERE id=? AND owner=?", id, owner),
      "Unknown contact",
      404,
    );
    return { deleted: true };
  }
  if (method === "POST") {
    if (path === "/internal/parse") return parse(body.invoice);
    if (path === "/internal/chat") return record(owner, body);
    if (path === "/claims/create" || path === "/payments/direct")
      return serial(() => execute(owner, body, path === "/claims/create"));
  }
  const match = path.match(/^\/claims\/([\w-]+)(?:\/(claim|cancel))?$/);
  if (match) {
    const [, id, action] = match;
    const row = claim(id);
    if (method === "GET" && !action) {
      const [i, p] = await Promise.all([
        invoice(row.payment_hash),
        payment(sender, row.payment_hash),
      ]);
      return {
        ...view(row),
        invoice_status: i.status,
        payment_status: p.status,
        failed_error: p.failed_error,
      };
    }
    if (method === "POST" && action === "claim")
      return serial(() => redeem(id, body));
    if (method === "POST" && action === "cancel" && row.owner === owner)
      return serial(() => refund(claim(id)));
  }
  throw new Fault("Unknown resource", 404);
}
createServer(async (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET" && req.url === "/health")
      return res.end('{"ok":true}');
    const supplied = Buffer.from(req.headers.authorization || "");
    check(
      auth.length === supplied.length && timingSafeEqual(auth, supplied),
      "Unauthorized",
      401,
    );
    const owner = req.headers["x-session"];
    check(/^[a-f0-9]{64}$/.test(owner), "Missing session");
    let data = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      data += chunk;
      check(data.length < 64000, "Body too large", 413);
    }
    const result = await route(
      req.method,
      new URL(req.url, "http://localhost"),
      owner,
      JSON.parse(data || "{}"),
    );
    res.end(JSON.stringify(result));
  } catch (e) {
    res.statusCode =
      e instanceof Fault
        ? e.code
        : e instanceof ZodError || e instanceof SyntaxError
          ? 400
          : 502;
    if (res.statusCode === 502) console.warn("Bridge failure", e.name);
    res.end(
      JSON.stringify({
        error:
          e instanceof Fault
            ? e.message
            : res.statusCode === 400
              ? "Invalid request"
              : "Could not verify settlement. Check Activity.",
      }),
    );
  }
}).listen(8787, "127.0.0.1", recover);
