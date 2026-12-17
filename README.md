<div align="center">

<img src="public/Swiftlet/onboarding/pavilion.webp" alt="Swiftlet payment pavilion with the Nervos CKB mark" width="420">

# Swiftlet

**Send now. Claim when ready.**

An AI chat-native wallet built on the Nervos Fiber Network (Web App & Chrome Extension Side Panel). Pay native CKB to anyone in any language—directly to merchant invoices and saved contacts, or via async claim links that work even when the receiver is offline or has no Fiber channel.

[![Network](https://img.shields.io/badge/CKB-Pudge_Testnet-00C8E8?style=flat-square)](https://swiftlet.vercel.app/guide)
[![Fiber](https://img.shields.io/badge/Fiber-v0.10.1-0068DF?style=flat-square)](#how-fiber-works)
[![Chrome](https://img.shields.io/badge/Chrome-Manifest_V3-123565?style=flat-square)](https://swiftlet.vercel.app/Swiftlet.zip)
[![AI](https://img.shields.io/badge/AI-Gemini_Router-0EA5E9?style=flat-square)](#technical-architecture)

[Open Swiftlet](https://swiftlet.vercel.app/app) · [Live verification](https://swiftlet.vercel.app/guide) · [Chrome extension](https://swiftlet.vercel.app/Swiftlet.zip) · [Judge walkthrough](#judge-walkthrough) · [How Fiber works](#how-fiber-works) · [Payment evidence](#payment-evidence) · [Run locally](#run-locally)

</div>

## Project overview

### The problem

Paying people across borders and inside everyday chats is still broken. According to the World Bank (*Remittance Prices Worldwide, Q1 2025*), sending **$200** abroad costs an average of **6.49% ($12.98)**. Crypto fixes the fee floor, yet everyday UX still stalls: in [Dular's 30-user Fiber field study](https://talk.nervos.org/t/dular-what-mobile-money-users-taught-us-building-on-fiber/10717), **19 of 23 respondents** wanted to keep using Fiber, while **reliability ranked lowest at 3.39/5** because payments fail when a receiver is offline or lacks an inbound channel—the same challenge flagged by `@FiberDevs` (*Dev Log 43*, Dec 10, 2026).

In real life, work, shopping, and community rewards happen inside WhatsApp, Telegram, Discord, and X—not inside a wallet terminal. Chasing 60-character addresses, asking whether someone is online, or juggling multiple payment tools breaks the flow before a payment even starts.

### Our approach

**Swiftlet** turns one multilingual AI chat into a complete **chat-to-pay-anything** wallet for Nervos CKB. Pin the **Chrome Extension Side Panel** directly beside WhatsApp Web, Telegram Web, Discord, or X—or open the hosted Web App on any desktop or mobile browser. Type naturally in any language, review the AI-prepared confirmation card (funds never move without your explicit click), and let Swiftlet pick the right settlement route automatically.

| Core feature | What Swiftlet does | Settlement route & speed |
|---|---|---|
| **Multilingual AI Chat-to-Pay** | Type naturally in any language (English, Indonesian, Spanish, etc.) to pay one person, run a batch payout (up to 10 recipients), or paste a merchant invoice (`fibt1...`). Every fund-moving action opens an explicit review card before execution. | **Merchant invoice:** direct Fiber off-chain (**56 ms** measured) |
| **Contacts (Address Book)** | Save a name with a CKB address (`ckt1...`) or Fiber public key once, then pay directly by name in chat (e.g., *"Send 3 CKB to SwiftHub"*). No repeated copy-pasting of long addresses. | **Fiber Keysend** (**55 ms** measured) when online with a pubkey, or **Fiber → CKB L1** (funds still land even when offline) |
| **Async Claim Links (Hold Invoices)** | When you don't have the receiver's address yet—or they are offline with no Fiber channel—Swiftlet locks CKB in a real **Fiber Hold Invoice** and generates a private shareable link. | Claim later via **Fiber** (**19 ms** measured, down to 1 CKB) or **CKB L1** (≥ 61 CKB). Cancel or let expire for **0-fee refund** (**115 ms** measured) |
| **One Chat, Anything** | Not limited to payroll or gifts—use the same chat for everyday shopping invoices, cross-border freelance payouts, community bounties, or quick transfers to friends. | **Web App** + **Chrome Extension** (400 × 600 Popup + Side Panel) |

**Network and asset:** Swiftlet runs live on **CKB Pudge Testnet** using **native CKB** and **`nervos/fiber` v0.10.1**. All payment paths execute real testnet transactions with verifiable hashes and Explorer links.

**Team Swiftlet** · [rikokurnia](https://github.com/rikokurnia) · [Show Me the Use Case — Fiber Network Product Hackathon](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371)

---

## Hackathon alignment

Built for **Show Me the Use Case: Fiber Network Product Hackathon** (Social / Community Payments + Regional & Cross-Border Payments).

| Requirement | Swiftlet implementation and evidence |
|---|---|
| **User-facing product** | Full Web App (`/` landing, `/app` chat wallet, `/claim/[id]` receiver page, `/guide` verifier) plus installable Chrome Extension (Popup + Side Panel). |
| **Meaningful use of Fiber** | Uses Fiber **Hold Invoices** (`new_invoice`, `settle_invoice`, `cancel_invoice`), **Keysend**, and **direct invoice routing** (`parse_invoice`, `send_payment`) to solve offline/zero-channel receiving. |
| **AI safety (human-in-the-loop)** | Gemini only parses multilingual intent into a structured review card; execution requires a separate, session-bound confirmation request. |
| **Hosted live demo** | Immediately testable at [swiftlet.vercel.app/app](https://swiftlet.vercel.app/app) using the shared Pudge demo vault (rolling 1,000 CKB limit), plus [live verification guide](https://swiftlet.vercel.app/guide). |
| **Wallet ecosystem integration** | Supports JoyID, MetaMask, UniSat, and OKX on CKB Pudge Testnet via `@ckb-ccc/connector-react` for claims and optional personal wallet use. |
| **On-chain & off-chain proof** | Committed CKB Pudge Explorer transactions, live Fiber payment hashes, node-measured latencies, and SHA-256 preimage verification. See [Payment evidence](#payment-evidence). |

---

## Judge walkthrough

**Start at [swiftlet.vercel.app/app](https://swiftlet.vercel.app/app).** The shared vault supplies test CKB, so no wallet setup or installation is required to test immediately. Check [swiftlet.vercel.app/guide](https://swiftlet.vercel.app/guide) for live channel liquidity and the funding transaction.

> Create a 100 CKB claim link for Alex and a 1 CKB link for Mei.

| Step | Expected result |
|---|---|
| **1. Review the request** | Two recipients, 101 CKB total, and an expiry for each link appear in a confirmation card. Edit or cancel before any funds move. |
| **2. Confirm and lock funds** | Two independent holds appear in **Links**. A Fiber invoice marked `Received` means the funds are locked and waiting for the recipient to claim. |
| **3. Open Alex's link** | Choose a **CKB Pudge address** (connect JoyID/MetaMask/UniSat/OKX or paste `ckt1...`, ≥ 61 CKB due to CKB's cell minimum) or an exact **100 CKB Fiber testnet invoice**. |
| **4. Inspect Alex's receipt** | The proof panel verifies `SHA-256(preimage) === payment_hash`. An L1 claim also links directly to the committed transaction on Pudge Explorer. |
| **5. Refund Mei's unused link** | Return to **Links** in the original sender session and confirm the refund. The claim flips to `REFUNDED` and the Fiber hold is cancelled with **0 fee**. |

### Additional flows to try

- **Direct send to a saved contact:** Save a name + `ckt1...` address (or Fiber pubkey) in **Contacts**, then type *"Send 70 CKB to Riko"* in chat. Swiftlet routes via Fiber Keysend (if pubkey is reachable) or Fiber → CKB L1 so funds land even when the recipient is offline.
- **Pay a merchant invoice:** Paste any valid `fibt1...` Fiber testnet invoice in chat (e.g., *"Pay this invoice fibt1..."*) to decode, review, and settle off-chain in milliseconds.
- **Multilingual chat:** Type *"Berapa saldo saya sekarang?"* (Indonesian) or *"Paga 100 CKB a Maya"* (Spanish). Missing amounts trigger a clarifying follow-up before review.
- **Chrome Extension (Popup + Side Panel):** Download [Swiftlet.zip](https://swiftlet.vercel.app/Swiftlet.zip), extract, and load unpacked in Chrome (`chrome://extensions` → Developer Mode). Pin it to your toolbar for the **400 × 600 popup**, or click **Pin to Side Panel** to keep Swiftlet beside WhatsApp Web or Telegram Web. See [extension notes](extension/README.md).
- **Personal wallet:** Connect a Pudge wallet via CCC to display a public address in read-only mode or sign personal on-chain transfers independently of the shared demo vault.

**Keep active links private.** Anyone with an active claim link can redeem it. For read-only verification, see the [recorded receipts](#payment-evidence) below.

---

## How Fiber works

Fiber separates the moment a sender commits funds from the moment a recipient comes online. A **Hold Invoice** keeps the payment locked (`Received`) until the bridge releases its preimage or cancels the invoice—allowing the receiver to collect over **Fiber** (even for small amounts under CKB's **61 CKB** L1 cell minimum) or over **CKB L1** without ever opening a Fiber channel.

```mermaid
sequenceDiagram
    participant S as Sender (Web / Side Panel)
    participant A as Swiftlet (AI + Bridge)
    participant F as Fiber (fnn-sender & fnn-hub)
    participant R as Recipient
    S->>A: Chat in any language (invoice / contact / link)
    A-->>S: Review card (route, amount, expiry)
    S->>A: Explicit confirm
    alt Merchant invoice or Fiber Keysend
        A->>F: send_payment (invoice / keysend)
        F-->>A: Success (~55–56 ms)
    else Async claim link (Hold Invoice)
        A->>F: new_invoice (hold) + send_payment
        F-->>A: Received (funds locked)
        A-->>S: Private shareable claim link
        alt Recipient redeems
            S-->>R: Share link in chat
            R->>A: Provide Fiber invoice or CKB address
            A->>A: Reserve claim & verify payout first
            A->>F: settle_invoice with preimage
            A-->>R: Receipt + SHA-256 / Explorer proof
        else Sender cancels or hold expires
            A->>F: cancel_invoice
            F-->>A: Payment released (0 fee)
        end
    end
```

**Safe settlement ordering:**
- **Direct Fiber → L1:** Requires Fiber payment success first before broadcasting the CKB L1 transaction.
- **Async L1 claim:** Reserves a single atomic payout in SQLite and waits for the recipient's CKB L1 transaction to **commit on-chain** before calling `settle_invoice` on the sender's hold.
- **Async Fiber claim:** Verifies the hub's outgoing invoice payment first before settling the hold.

---

## Payment evidence

### Committed CKB Pudge Testnet receipts · 16 December 2026

Both Swiftlet `fnn v0.10.1` nodes supplied the payer and hub endpoints on **Tencent Cloud Lighthouse VPS**. Every Explorer link below points to a committed transaction on CKB Pudge Testnet.

| Pudge action | Block | Outputs |
|---|---:|---|
| [Faucet distribution](https://pudge.explorer.nervos.org/transaction/0x232007c8e4eb53b663e6472c7f47ce2e7d5041fdcb4306a7f34cadce62945f2c) | 23,405,541 | 5,000 CKB sender, 2,000 CKB hub, 2,999.99988540 CKB signer change |
| [Channel funding](https://pudge.explorer.nervos.org/transaction/0xa1b1543011dde87b7e1bc23e058eb51cb8761bdb5a952f05939cca4e9405a05c) | 23,405,547 | 5,500 CKB funding cell (`fiber-scripts`) |
| [Direct Fiber to L1](https://pudge.explorer.nervos.org/transaction/0x871163cbf25f927f5ce79d4ffb54729f01d364d85d4e3a9f1f05ca9eb0add47b) | 23,405,564 | 100 CKB |
| [Async L1 claim](https://pudge.explorer.nervos.org/transaction/0xf262169e72f3583ccbe8a7ad8cc8722167b1462f8ecac1364fa6faadf7f9e8aa) | 23,405,577 | 100 CKB |

### Live Fiber (`fnn v0.10.1`) payment receipts

Durations reflect the node's own payment creation and last-update timestamps (browser, LLM, and L1 verification times are separate).

| Action | Result | Payment hash |
|---|---|---|
| 3 CKB merchant invoice | Success in **56 ms** | `0x881623fd936c65e42574bc91dbbcf301872d5df7571fc689df6e034983e44aa3` |
| 2 CKB keysend | Success in **55 ms** | `0x9d81f3cac671610ed56a76a6b7cc7cda539cd1493fe2d2d61a31e1c095e8fb9a` |
| 100 CKB direct send | Fiber success in **55 ms** before L1 broadcast | `0x67656f1b284d445c76ba3e2465eec748aa6fef78260bad3d5ce177aadb3c8974` |
| 10 CKB async Fiber claim | Hub success in **19 ms** | `0x2d72a01a98f3561ef568782d9a0ff65e6f9eea46bb5b4e0e31ffa7c4f65b74cf` |
| 4 CKB cancellation | `InvoiceCancelled`, **0 fee**, **115 ms** (bridge-measured) | `0x23cffa681787c1052f08262a92dea6ce9a0a1be873074fbae4da70ee1da1cb6c` |

### Settled hold invoice proofs (`SHA-256`)

Both holds reached `Received` in a single batch. The L1 hold stayed `Received` until the on-chain payout committed. The receiver page computes SHA-256 on the 32 decoded bytes of the released preimage.

| Mode | Hold payment hash | Released preimage |
|---|---|---|
| L1 | `0xf1346048d0069bf30d335ac4b8402830ec7a3d077b9053d23803f6febc66a873` | `0xb2e640bd0904772ba19b6226b0a7504ff79cb13144bde687e1e20b08fd9dba6e` |
| Fiber | `0x7b937e6cebd38d28499ae3ba74cc600ccc3be52261e8a30e3d995e4a212b562c` | `0x3317e5d78a78ce8bbd7f27a320b35fb109161c05cf4b51f9998bf95a66b5ca59` |

Run the [read-only verifier](ops/verify.mjs) (`node ops/verify.mjs`) to independently check both hash pairs, verify all four transactions against Pudge, and compare the live channel funding hash.

---

## Technical architecture

```mermaid
flowchart LR
    Client["Web App & Chrome Extension (Popup + Side Panel)"]
    Vercel["Vercel Next.js Server (API + Gemini AI Router)"]
    Bridge["Tencent Cloud Lighthouse VPS · Auth Bridge + SQLite + L1 Signer"]
    Nodes["fnn-sender ↔ fnn-hub (Fiber v0.10.1 · 127.0.0.1 RPC)"]
    CKB["Nervos CKB Pudge Testnet (fiber-scripts + L1 Transfers)"]

    Client -->|HTTPS + CORS| Vercel
    Vercel -->|Bearer Token via Cloudflare Tunnel| Bridge
    Bridge -->|Local JSON-RPC| Nodes
    Bridge -->|@ckb-ccc/core L1 Signer| CKB
    Nodes -->|Public RPC| CKB
```

| Component | Responsibility |
|---|---|
| [Web dashboard](app/app) and [extension](extension) | Next.js and React clients for AI chat, explicit review cards, contacts, links, and receipts |
| [Payment assistant](app/api/agent.ts) | Gemini interprets multilingual requests and returns structured, non-executing review payloads |
| [API boundary](app/api/bridge.ts) and [review checks](bridge/reviews.mjs) | Authenticate bridge requests, bind reviews to a session, validate routes, and reject expired/reused reviews |
| [Fiber client](bridge/fiber.mjs), [direct sends](bridge/direct.mjs), and [holds](bridge/holds.mjs) | Operate private `fnn-sender` and `fnn-hub` nodes, decode invoices, and track payment outcomes |
| [Claim execution](bridge/payout.mjs), [CKB signer](bridge/chain.mjs), and [recovery](bridge/recovery.mjs) | Reserve one payout per claim, persist signed transaction bytes, and resume pending work |
| [SQLite storage](bridge/db.mjs) | Store session records, contacts, encrypted preimages, and atomic payment state across restarts |

**Key isolation:** **Zero private keys exist in GitHub or Vercel.** All Fiber node keys, the CKB L1 signer key, and encrypted preimages live strictly on the VPS inside an isolated non-root account (`127.0.0.1` RPC only).

### Repository structure

```text
app/app/          Main AI chat dashboard (Chat, Contacts, Links, Activity)
app/claim/[id]/   Receiver claim page (CKB L1 + Fiber invoice + SHA-256 proof)
app/guide/        60-second live judge verification page
app/api/          Next.js API proxy and Gemini payment assistant
extension/        Chrome Extension Manifest V3 (Popup + Side Panel)
bridge/           VPS bridge, Fiber JSON-RPC client, CKB L1 signer, SQLite
ops/              Host setup and read-only on-chain verifier (verify.mjs)
```

---

## Run locally

The web and extension builds share the root dependencies. Use **Node.js 24 LTS** with npm. *(The hosted demo is the fastest way to evaluate live payments without running your own Fiber bridge.)*

```sh
npm ci
npm run dev
```

Open `http://localhost:3000`. Connecting live payment features requires three server-side environment variables:

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Authorizes the multilingual Gemini payment assistant |
| `FIBER_VPS_URL` | Points the Next.js server to the authenticated HTTPS bridge |
| `FIBER_VPS_SECRET` | Bearer token authenticating Next.js requests to the bridge |

An independent full deployment also requires two funded `fnn v0.10.1` testnet nodes with an open channel, persistent SQLite storage, and a funded Pudge L1 signer. See [service setup](ops/setup.sh) for the host reference. Never commit `.env` files or expose secrets to client code.

### Testing and verification

```sh
npm run typecheck
npm --prefix extension test
npm --prefix extension run build
npm run build
node ops/verify.mjs
```

`node ops/verify.mjs` reads public network state and makes no payments. [Receipt tests](ops/proofs.mjs) and [claim-page tests](ops/claims.mjs) run UI checks independently of live channel liquidity.

### MVP boundaries

- **Testnet only:** Runs on CKB Pudge Testnet with native test CKB; the shared demo vault enforces a rolling **1,000 CKB** limit across sessions (reviews last 15 minutes, batches support up to 10 items, claim expiry up to 72 hours).
- **CKB L1 cell minimum:** On-chain L1 outputs require at least **61 CKB** (depending on the receiving lock script); smaller amounts settle via Fiber off-chain.
- **Session scope:** Contacts and chat history are scoped to the browser session; the extension popup and side panel share one extension session.
- **Operator-managed demo relay:** In this testnet MVP, the VPS bridge operates the two Fiber nodes, preimages, and L1 fallback signer (to be migrated to trust-minimized on-chain *Fiber Claim Cell* scripts on mainnet).

---

## Go-to-market and roadmap

| Phase | Proposed action | Decision metric |
|---|---|---|
| **Phase 1 — Launch & Pilots (Month 1)** | Publish the Chrome Extension to the Chrome Web Store. Run a 4-week pilot with 10–15 Web3, creator, and developer communities distributing recurring payouts in WhatsApp/Telegram. | At least 60% of pilot organizers complete a second payout round within 30 days. |
| **Phase 2 — Mainnet & Multi-Asset (Months 2–3)** | Deploy to CKB Mainnet integrated with public mainnet LSPs (*Cellula on Fiber*), add xUDT stablecoin support (post-USDI), and adopt on-chain *Fiber Claim Cell* scripts. | **> 75%** of issued claim links redeemed within 48 hours; verified non-custodial L1 fallback. |
| **Phase 3 — Cross-Chain & Teams (Months 4–6)** | Integrate Fiber Cross-Chain Hub (CCH) for Bitcoin Lightning ↔ Fiber payouts, plus optional Pro team tools (recurring batch templates, reconciliation exports). | First paid team pilot commitments before scaling beyond initial communities. |
