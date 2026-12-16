// Local responses only. No claim creation, redemption or wallet signatures.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const site = process.env.SITE || "http://localhost:3261";
const report = readFileSync("README.md", "utf8");
const [payment_hash, preimage] = report
  .match(/\| L1 \| .(0x[\da-f]{64}). \| .(0x[\da-f]{64})./)
  .slice(1);
const payout = report.match(/\[L1 claim\].*?transaction\/(0x[\da-f]{64})/)[1];
const chrome = await chromium.launch({ channel: "chrome" });
const errors = [];
const page = await chrome.newPage({
  viewport: { width: 1366, height: 800 },
  permissions: ["clipboard-write", "clipboard-read"],
});
page.setDefaultTimeout(10000);
page.on("pageerror", (e) => errors.push(e.message));
const held = {
  status: "HELD",
  recipient_label: "Riko",
  amount_ckb: "100",
  payment_hash,
  invoice_status: "Received",
  payment_status: "Inflight",
  expires_at: new Date(Date.now() + 3600000).toISOString(),
};
let row = held;
let submissions = 0;
await page.route("**/api/**", async (route) => {
  const req = route.request();
  if (req.method() === "POST") {
    const data = req.postDataJSON();
    assert.equal(new URL(req.url()).pathname, "/api/claims/preview/claim");
    assert(data.ckbAddress || data.fiberInvoice);
    submissions++;
    row = {
      ...held,
      status: "CLAIMED_" + data.mode,
      claim_mode: data.mode,
      settlement_tx_hash: data.mode === "L1" ? payout : payment_hash,
      invoice_status: "Paid",
      payment_status: "Success",
      preimage,
    };
    await new Promise((r) => setTimeout(r, 350));
  }
  return row
    ? route.fulfill({ json: row })
    : route.fulfill({ status: 404, json: { error: "Link not found" } });
});
const button = (name) => page.getByRole("button", { name, exact: true });
async function shot(name) {
  await page.waitForTimeout(670);
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
  if (process.env.CAPTURE)
    await page.screenshot({ path: ".qa/" + name + ".png", fullPage: true });
}
const address = "ckt1" + "a".repeat(90);
try {
  await page.goto(site + "/claim/preview");
  await button("Connect wallet").waitFor();
  assert(await button("Claim CKB now").isDisabled());
  await shot("ocean");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel("CKB address").fill(address);
  await shot("oceanPhone");
  await button("Fiber invoice").click();
  await page.getByRole("textbox").fill("fibt1" + "b".repeat(120));
  await button("CKB wallet").click();
  assert.equal(await page.getByLabel("CKB address").inputValue(), address);
  await button("Claim CKB now").click();
  await page.getByText("Verifying payment…").waitFor();
  await page.getByText("SHA-256 matches payment hash").waitFor();
  assert(
    (await page.getByText("View in Explorer").getAttribute("href")).endsWith(
      payout,
    ),
  );
  await shot("oceanSuccess");
  await button("Copy Payout hash").click();
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    payout,
  );
  row = held;
  await page.reload();
  await button("Fiber invoice").click();
  await page.getByRole("textbox").fill("fibt1" + "b".repeat(120));
  await button("Claim via Fiber").click();
  await page.getByText("Claimed via Fiber").waitFor();
  assert.equal(await page.getByText("View in Explorer").count(), 0);
  assert.equal(submissions, 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 640 });
  for (const [status, title] of [
    ["HELD", "Claim expired"],
    ["CLAIMING", "Confirming payout"],
    ["REFUNDED", "Refunded"],
    [null, "Link not found"],
  ]) {
    row = status
      ? { ...held, status, expires_at: new Date(0).toISOString() }
      : null;
    await page.reload();
    await page.getByText(title, { exact: true }).waitFor();
    assert.equal(await button("Claim CKB now").count(), 0);
    assert(
      await page.evaluate(
        () =>
          document.body.scrollWidth <= innerWidth &&
          document.getAnimations().length === 0,
      ),
    );
  }
  await shot("oceanMissing");
  row = held;
  await button("Try again").click();
  await button("Connect wallet").waitFor();
  await button("Connect wallet").click();
  await page.getByText("JoyID Passkey").first().waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "PASS claim states, both simulated payouts, timing, proof copy, wallet picker, retry, reduced motion and responsive layouts",
  );
} finally {
  await chrome.close();
}
