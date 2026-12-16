// Read-only smoke test. No signing, claim creation or fixture balances.
import { chromium } from "playwright-core";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const site = process.env.SITE || "https://swiftlet.vercel.app";
const ext = process.argv.includes("--extension");
const context = await chromium.launchPersistentContext("", {
  channel: "chrome",
  headless: true,
  ignoreDefaultArgs: ["--disable-extensions"],
  viewport: ext ? { width: 400, height: 600 } : { width: 1280, height: 795 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("response", (r) => {
  if (r.url().includes("/api/"))
    console.log(r.status(), new URL(r.url()).pathname);
});
page.setDefaultTimeout(24000);
const button = (name) => page.getByRole("button", { name }).first();
async function shot(name) {
  await page.waitForTimeout(850);
  if (process.env.CAPTURE)
    await page.screenshot({
      path: ".qa/" + (ext ? "ext" : "web") + name + ".png",
    });
  assert(await page.evaluate(() => document.body.scrollWidth <= innerWidth));
}
try {
  let url = site + "/app";
  if (ext) {
    const c = await context.browser().newBrowserCDPSession();
    const { id } = await c.send("Extensions.loadUnpacked", {
      path: resolve("extension/unpacked"),
    });
    url = "chrome-extension://" + id + "/index.html";
  }
  await page.goto(url, { waitUntil: "domcontentloaded" });
  if (ext) await button(/Open Swiftlet/).click();
  await button(/Try the demo/).waitFor();
  await shot("choice");
  await button(/Try the demo/).click();
  await shot("tour");
  await button(/Next/).click();
  await button(/Next/).click();
  await button(/Get started/).click();
  await page
    .getByText(/Shared demo funds/i)
    .first()
    .waitFor({ state: "attached" });
  await shot("demo");
  await page.reload();
  await button(/Demo Vault/i).waitFor();
  assert.equal(await button(/Skip tour/).count(), 0);
  await button(/Demo Vault/i).click();
  await page
    .getByText(/Switch to personal wallet/i)
    .first()
    .click();
  await button(/Skip tour/).click();
  await button(/Connect wallet/i).waitFor();
  await shot("personal");
  assert.equal(await page.getByText(/Shared demo funds/i).count(), 0);
  const address = (await (await fetch(site + "/api/wallet/status")).json())
    .address;
  await page.getByPlaceholder(/ckt1/).first().fill(address);
  await button(/View balance only/).click();
  await page.locator(".sl-leather b").filter({ hasText: /[0-9]/ }).waitFor();
  console.log("Watch-only L1", await page.locator(".sl-leather b").innerText());
  await shot("watch");
  if (ext) {
    await page.setViewportSize({ width: 365, height: 800 });
    await page.goto(url.replace("index.html", "panel.html"));
  } else {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
  }
  await page.getByText("Viewing an address").waitFor();
  await shot("return");
  const pairing = ext ? context.waitForEvent("page") : Promise.resolve(page);
  await button(/Connect wallet/i).click();
  const wallet = await pairing;
  if (ext)
    await wallet.getByRole("button", { name: /Connect wallet/i }).click();
  await wallet.getByText("JoyID Passkey").first().waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS", ext ? "extension" : "dashboard");
} catch (e) {
  console.log(errors, (await page.locator("body").innerText()).slice(-420));
  await shot("fail");
  throw e;
} finally {
  await context.close();
}
