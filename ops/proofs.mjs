// Exercise receipts with recorded hashes. All Swiftlet API traffic is intercepted.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const site = process.env.SITE || "http://localhost:3257";
const report = readFileSync("README.md", "utf8");
const [, , direct, payout] = [
  ...report.matchAll(/transaction\/(0x[\da-f]{64})/g),
].map((m) => m[1]);
assert(payout && direct);
const [payment_hash, preimage] = report
  .match(/\| L1 \| .(0x[\da-f]{64}). \| .(0x[\da-f]{64})./)
  .slice(1);
const claim = {
  id: "receipt",
  recipient_label: "Claim",
  amount_ckb: "100",
  status: "CLAIMED_L1",
  claim_mode: "L1",
  settlement_tx_hash: payout,
  payment_hash,
  preimage,
  invoice_status: "Paid",
  payment_status: "Success",
};
const fiber = {
  ...claim,
  id: "fiber",
  recipient_label: "Fiber only",
  claim_mode: "FIBER",
  status: "CLAIMED_FIBER",
  settlement_tx_hash: payment_hash,
};
const items = [direct, payout].map((l1_tx_hash, i) => ({
  id: "direct" + i,
  recipient_label: "Transfer " + i,
  amount_ckb: "100",
  route: "FIBER_TO_L1",
  destination: "ckt1" + "a".repeat(90),
  status: "CONFIRMED",
  l1_tx_hash,
}));
const wallet = {
  claims: [claim, fiber],
  direct_payments: [items[0]],
  available_balance_ckb: "500",
};
const context = await chromium.launchPersistentContext("", {
  channel: "chrome",
  headless: true,
  ignoreDefaultArgs: ["--disable-extensions"],
  serviceWorkers: "block",
});
const c = await context.browser().newBrowserCDPSession();
const { id } = await c.send("Extensions.loadUnpacked", {
  path: resolve("extension/unpacked"),
});
async function check(surface) {
  const p = await context.newPage();
  const ext = surface === "popup";
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9500);
  await p.route("**/api/**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const json = {
      "/api/claims/receipt": claim,
      "/api/wallet/status": wallet,
      "/api/contacts": [],
      "/api/agent/chat": { reply: "Review", confirmation_card: { items } },
      "/api/payments/direct": { payments: items },
    }[path];
    return json ? route.fulfill({ json }) : route.abort();
  });
  const btn = (name) => p.getByRole("button", { name, exact: true }).first();
  const view = p.getByRole("link", { name: "View in Explorer", exact: true });
  async function checkHashes(expected) {
    await view.nth(expected.length - 1).waitFor();
    const hashes = await view.evaluateAll((els) =>
      els.map((e) => e.href.split("/").pop()),
    );
    assert.deepEqual(hashes.sort(), [...expected].sort());
    assert(
      await view.evaluateAll((els) =>
        els.every((e) => e.target === "_blank" && e.rel.includes("noreferrer")),
      ),
    );
  }
  async function capture(name) {
    await p.waitForTimeout(420);
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    if (process.env.CAPTURE)
      await p.screenshot({ path: ".qa/" + name + ".png" });
  }
  try {
    if (surface === "claim") {
      await p.setViewportSize({ width: 375, height: 812 });
      await p.goto(site + "/claim/receipt");
      await checkHashes([payout]);
      await capture("claimProof");
      const tab = context.waitForEvent("page");
      await view.click();
      const explorer = await tab;
      await explorer
        .getByText("Block Height", { exact: true })
        .first()
        .waitFor({ timeout: 30000 });
      assert(explorer.url().endsWith("/transaction/" + payout));
      assert(
        (await explorer.locator("body").innerText()).includes("23,405,577"),
      );
      await explorer.close();
    } else {
      await p.setViewportSize(
        ext ? { width: 400, height: 600 } : { width: 1366, height: 768 },
      );
      await p.goto(
        ext ? "chrome-extension://" + id + "/index.html" : site + "/app",
      );
      if (ext) await btn(/Open Swiftlet/).click();
      await btn(/Try the demo/).click();
      await btn("Skip tour").click();
      const composer = p.getByPlaceholder(/Ask Swiftlet/);
      await composer.fill("Check the transfer");
      if (!ext) {
        assert.equal(
          await composer.evaluate((e) => getComputedStyle(e).outlineStyle),
          "none",
        );
        await capture("chatFocus");
      }
      await btn(ext ? "Send" : "Send message").click();
      await btn(/Confirm & send/i).click();
      await checkHashes([direct, payout]);
      await capture(surface + "Batch");
      await btn("Activity").click();
      await p.getByText("Fiber only", { exact: true }).first().waitFor();
      await checkHashes([direct, payout]);
      await capture(surface + "Proof");
      if (!ext) {
        await p.setViewportSize({ width: 390, height: 844 });
        await capture("narrowProof");
      }
      await btn("Links").click();
      await p.getByText("Fiber only", { exact: true }).first().waitFor();
      await checkHashes([payout]);
    }
    assert.deepEqual(errors, []);
    console.log("PASS", surface);
  } catch (e) {
    console.error(
      surface,
      e.message.slice(0, 320),
      errors,
      (await p.locator("body").innerText()).slice(-430),
    );
    process.exitCode = 1;
  }
}
try {
  await Promise.all(["claim", "dashboard", "popup"].map(check));
} finally {
  await context.close();
}
