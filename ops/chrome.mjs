import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";
import assert from "node:assert/strict";
const root = resolve("extension/unpacked");
const csp = JSON.parse(readFileSync(root + "/manifest.json"))
  .content_security_policy.extension_pages;
const server = createServer((req, res) => {
  const file = resolve(
    root,
    "." + new URL(req.url, "http://localhost").pathname,
  );
  try {
    assert(file.startsWith(root + sep));
    const data = readFileSync(file);
    res.setHeader("Content-Security-Policy", csp);
    res.setHeader(
      "Content-Type",
      {
        html: "text/html",
        js: "text/javascript",
        css: "text/css",
        svg: "image/svg+xml",
      }[file.split(".").at(-1)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(3187, "127.0.0.1");
const chrome = await chromium.launch({ channel: "chrome" });
const site = "https://swiftlet.vercel.app";
try {
  await Promise.all(
    [
      "/app",
      "/guide",
      "/connect",
      "/claim/invalid",
      "index.html",
      "panel.html",
    ].map(async (path) => {
      const web = path.startsWith("/");
      const p = await chrome.newPage({
        viewport: { width: web ? 1280 : 400, height: web ? 840 : 600 },
      });
      p.setDefaultTimeout(26000);
      p.on("pageerror", (e) => {
        console.log(path, e.message.slice(0, 130));
        process.exitCode = 1;
      });
      p.on("response", (r) => {
        if (r.url().includes("/api/"))
          console.log(path, r.url().split("/api/")[1], r.status());
      });
      try {
        await p.goto(web ? site + path : "http://127.0.0.1:3187/" + path, {
          waitUntil: "domcontentloaded",
        });
        if (!web)
          await p.getByText("Open Swiftlet", { exact: false }).first().click();
        if (!web || path === "/app") {
          await p.getByRole("button",{name:/Try the demo/}).click();
          await p.getByRole("button",{name:"Skip tour"}).click();
          await p.waitForTimeout(2300);
          const q = p.getByPlaceholder(/Ask Swiftlet/);
          await q.fill("Create a claim link for Jo for 100 CKB");
          await p
            .getByRole("button", {
              name: web ? "Send message" : "Send",
              exact: true,
            })
            .click();
          await p
            .getByText(/Confirm & lock/i)
            .first()
            .waitFor();
          console.log(path, "review displayed");
        }
        if(path==="/app"){
          await p.getByRole("button",{name:/Demo Vault/}).click();
          await p.getByText(/Switch to personal wallet/).click();
          await p.getByRole("button",{name:"Skip tour"}).click();
        }
        if (path === "/connect" || path === "/app") {
          await p
            .getByRole("button", { name: /Connect wallet/i })
            .first()
            .click();
          await p.waitForTimeout(3000);
          await p.getByText("JoyID Passkey").first().waitFor({ timeout: 5000 });
          await p.screenshot({ path: ".qa" + path + ".png" });
          console.log(
            path,
            "CCC",
            await p.locator("body").evaluate((body) => {
              const walk = (e) =>
                [
                  e.innerText || e.textContent?.slice(0, 0) || "",
                  ...Array.from(e.querySelectorAll("*"))
                    .filter((n) => n.shadowRoot)
                    .map((n) => walk(n.shadowRoot)),
                ].join(" ");
              return walk(body)
                .match(
                  /.{0,8}(joyid|connect wallet|unisat|metamask|okx).{0,8}/gi,
                )
                ?.slice(-8);
            }),
          );
        }
        if (path === "/guide") await p.getByText(/Fiber v0.10.1/).waitFor();
        if (path === "/claim/invalid")
          await p.getByText("Link not found").waitFor();
        console.log(path, "checked");
      } catch (e) {
        console.log(
          path,
          e.message.slice(0, 180),
          (await p.locator("body").innerText()).slice(-250),
        );
        process.exitCode = 1;
      }
    }),
  );
} finally {
  await chrome.close();
  server.close();
}
