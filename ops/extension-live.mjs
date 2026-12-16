import { chromium } from "playwright-core";
import { resolve } from "node:path";
import assert from "node:assert/strict";
// The popup creates one real 1 CKB hold. The panel cancels it.
assert.equal(
  process.env.SWIFTLET_LIVE_TEST,
  "pudge",
  "Explicitly enable the live Pudge hold and refund test",
);
const c = await chromium.launchPersistentContext("", {
  channel: "chrome",
  headless: true,
  ignoreDefaultArgs: ["--disable-extensions"],
  viewport: { width: 400, height: 600 },
});
try {
  const session = await c.browser().newBrowserCDPSession();
  const { id } = await session.send("Extensions.loadUnpacked", {
    path: resolve("extension/unpacked"),
  });
  const base = "chrome-extension://" + id + "/";
  console.log("extension loaded", id);
  const p = await c.newPage();
  p.setDefaultTimeout(15000);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  p.on("response", (r) => {
    if (r.url().includes("/api/"))
      console.log(
        r.request().method(),
        new URL(r.url()).pathname.split("/")[2],
        r.status(),
      );
  });
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto(base + "index.html");
  console.log(
    "worker",
    c.serviceWorkers().map((s) => s.url()),
  );
  await p
    .getByText(/Open Swiftlet/)
    .first()
    .click();
  await p.getByRole("button",{name:/Try the demo/}).click();
  await btn("Skip tour").click();
  await p.locator(".funds b").filter({ hasText: /[0-9]/ }).waitFor();
  console.log("Vault", await p.locator(".funds b").textContent());
  await btn("Contacts").click();
  await p.locator("input[name=name]").fill("LocalHub");
  await p
    .locator("input[name=fiber_pubkey]")
    .fill("02154e455de72f2a2aa42e291dcc312a4c8807ea7e0ad6ac86a0b5debe14b006ee");
  await btn("Save contact").click();
  await p.getByText("LocalHub", { exact: false }).first().waitFor();
  await btn("Close").click();
  await p
    .getByPlaceholder("Ask Swiftlet...")
    .fill("Create a claim link for Ada for 1 CKB");
  await btn("Send").click();
  await p.locator(".review").getByText("Ada", { exact: true }).waitFor();
  assert.match(
    await p.locator(".review .recipient b").innerText(),
    /^1(\.0+)? CKB$/,
  );
  await btn("Confirm & Lock Funds").click();
  await p.getByText(/Claim links ready/).waitFor();
  console.log("popup held");
  await btn("Links").click();
  await btn("Refund").waitFor();
  await p.goto(base + "panel.html");
  await p.setViewportSize({ width: 375, height: 840 });
  await btn("Links").click();
  await btn("Refund").click();
  await btn("Confirm & Refund").click();
  await p.getByText(/Request submitted/).waitFor();
  await btn("Activity").click();
  await p
    .getByText(/REFUNDED/)
    .first()
    .waitFor();
  console.log("panel refunded in activity");
  await btn("Chat").click();
  await btn("Contacts").click();
  await btn("Remove").click();
  await btn("Confirm removal").click();
  await p.getByText(/No contacts/).waitFor();
  console.log("contacts synced, removal verified");
  await btn("Close").click();
  await p.getByRole("button",{name:/Demo Vault/}).click();
  await btn("Switch to personal wallet").click();
  await btn("Skip tour").click();
  const pair = c.waitForEvent("page", { timeout: 10000 });
  await btn("Connect wallet").click();
  const tab = await pair;
  await tab.getByRole("button", { name: /Connect wallet/i }).click();
  await tab.getByText("JoyID Passkey").first().waitFor();
  console.log("CCC wallet picker launched from paired extension");
} finally {
  await c.close();
}
