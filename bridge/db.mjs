import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  createHash,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { readFileSync } from "node:fs";
import { check } from "./fiber.mjs";
const db = new DatabaseSync("swiftlet.db");
db.exec(`
PRAGMA journal_mode=WAL;
PRAGMA synchronous=FULL;
CREATE TABLE IF NOT EXISTS contacts(id TEXT PRIMARY KEY,owner TEXT,name TEXT COLLATE NOCASE,ckb_address TEXT,fiber_pubkey TEXT,notes TEXT,created_at TEXT, UNIQUE(owner,name));
CREATE TABLE IF NOT EXISTS claims(
 id TEXT PRIMARY KEY,owner TEXT,recipient_label TEXT,memo TEXT,amount_ckb TEXT,payment_hash TEXT UNIQUE,
 preimage_encrypted TEXT,fiber_invoice TEXT,status TEXT,claim_mode TEXT,settlement_tx_hash TEXT,
 raw_tx TEXT,expires_at TEXT,created_at TEXT,refund_ms INTEGER);
CREATE TABLE IF NOT EXISTS direct_payments(
 id TEXT PRIMARY KEY,owner TEXT,recipient_label TEXT,amount_ckb TEXT,route TEXT,destination TEXT,
 fiber_payment_hash TEXT,l1_tx_hash TEXT,raw_tx TEXT,status TEXT,created_at TEXT);
CREATE TABLE IF NOT EXISTS chat_messages(
 id TEXT PRIMARY KEY,session_id TEXT,role TEXT,content TEXT,action_payload_json TEXT,created_at TEXT,used INTEGER DEFAULT 0);
CREATE INDEX IF NOT EXISTS mine ON claims(owner,created_at);
CREATE INDEX IF NOT EXISTS stage ON claims(status,expires_at);
`);
export const all = (sql, ...args) => db.prepare(sql).all(...args);
export const one = (sql, ...args) => db.prepare(sql).get(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args).changes;
export const uid = () => randomBytes(24).toString("base64url");
export const now = () => new Date().toISOString();
const key = Buffer.from(readFileSync("vault", "utf8").trim(), "hex");
export function secret() {
  const bytes = randomBytes(32),
    iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([
    iv,
    cipher.update(bytes),
    cipher.final(),
    cipher.getAuthTag(),
  ]);
  return {
    hash: "0x" + createHash("sha256").update(bytes).digest("hex"),
    encrypted: data.toString("base64"),
  };
}
export function reveal(row) {
  const data = Buffer.from(row.preimage_encrypted, "base64");
  const cipher = createDecipheriv("aes-256-gcm", key, data.subarray(0, 12));
  cipher.setAuthTag(data.subarray(-16));
  return (
    "0x" +
    Buffer.concat([
      cipher.update(data.subarray(12, -16)),
      cipher.final(),
    ]).toString("hex")
  );
}
export function claim(id) {
  const row = one("SELECT * FROM claims WHERE id=?", id);
  check(row, "Link not found", 404);
  return row;
}
export function view(row) {
  const { owner, raw_tx, preimage_encrypted, fiber_invoice, ...out } = row;
  if (row.status.startsWith("CLAIMED_")) out.preimage = reveal(row);
  return out;
}
export function transition(id, from, to) {
  check(
    run("UPDATE claims SET status=? WHERE id=? AND status=?", to, id, from),
    "Claim state changed. Refresh the link.",
    409,
  );
}
