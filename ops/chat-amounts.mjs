import assert from "node:assert/strict";

// Live chat only. No confirmation or payment endpoints are called.
const api = process.env.API_BASE || "https://swiftlet.vercel.app/api/";
async function conversation(question, answer, expected) {
  const session = crypto.randomUUID();
  const history = [];
  async function chat(message) {
    const res = await fetch(api + "agent/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Swiftlet-Session": session },
      body: JSON.stringify({ message, history, session_id: session }),
    });
    const result = await res.json();
    assert.equal(res.status, 200, result.error);
    history.push({ role: "user", content: message }, { role: "assistant", content: result.reply });
    console.log(message, result.reply);
    return result;
  }
  const first = await chat(question);
  assert.equal(first.confirmation_card, undefined);
  assert.match(first.reply, /CKB/i);
  const next = await chat(answer);
  const rows = next.confirmation_card?.items;
  assert.ok(rows);
  assert.deepEqual(rows.map(i => [i.recipient_label.toLowerCase(), Number(i.amount_ckb), i.route]), expected);
}

await Promise.all([
  conversation("make 2 link for budi and chris", "70 each", [
    ["budi", 70, "CLAIM_LINK"], ["chris", 70, "CLAIM_LINK"],
  ]),
  conversation("Buat link klaim untuk Rani selama 24 jam", "100 CKB", [
    ["rani", 100, "CLAIM_LINK"],
  ]),
  conversation("Create claim links for Sam for 80 CKB and Lee whose amount is still missing", "Lee gets 95 CKB", [
    ["sam", 80, "CLAIM_LINK"], ["lee", 95, "CLAIM_LINK"],
  ]),
]);
