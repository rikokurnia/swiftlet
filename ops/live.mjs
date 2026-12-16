import assert from "node:assert/strict";
const base = process.env.API_BASE || "https://swiftlet.vercel.app/api/";
const id = crypto.randomUUID();
async function call(path, body, method = body ? "POST" : "GET", session = id) {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "X-Swiftlet-Session": session,
    },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, 200, JSON.stringify(data.error));
  return data;
}
const w = await call("wallet/status");
assert.equal(w.node_info.version, "0.10.1");
const a = await call("contacts", { name: "Indra", ckb_address: w.address });
const b = await call("contacts", { name: "Lucia", fiber_pubkey: w.hub_pubkey });
try {
  assert.equal((await call("contacts")).length, 2);
  assert.equal(
    (await call("contacts", undefined, "GET", crypto.randomUUID())).length,
    0,
  );
  const check = async (message, routes) => {
    const r = await call("agent/chat", { message });
    const actual = r.confirmation_card?.items.map((i) => i.route) ?? [];
    console.log(actual, r.reply.slice(0, 100));
    assert.deepEqual(actual, routes);
  };
  await check("Kirim 100 CKB ke Indra dan 3 CKB ke Lucia", [
    "FIBER_TO_L1",
    "FIBER_KEYSEND",
  ]);
  await check("Crea dos enlaces de cobro, 90 CKB para Nia y 2 CKB para Eli", [
    "CLAIM_LINK",
    "CLAIM_LINK",
  ]);
  await check("今日は何を料理しようかな？", []);
  if (process.env.INVOICE)
    await check("Pay this invoice " + process.env.INVOICE, ["FIBER_INVOICE"]);
  const after = await call("wallet/status");
  assert.equal(after.claims.length + after.direct_payments.length, 0);
} finally {
  await call("contacts/" + a.id, undefined, "DELETE");
  await call("contacts?id=" + b.id, undefined, "DELETE");
  assert.equal((await call("contacts")).length, 0);
  console.log("Both delete routes verified");
}
