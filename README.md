<div align="center">

<img src="public/Swiftlet/onboarding/pavilion.webp" alt="Swiftlet payment pavilion with the Nervos CKB mark" width="420">

# Swiftlet

**Send a reward now. Let the recipient choose how to collect it.**

A chat wallet for community payouts on Nervos Fiber. Organizers can pay a contributor before they know their wallet address. Recipients can claim later over Fiber or on CKB.

[![Network](https://img.shields.io/badge/CKB-Pudge_Testnet-00C8E8?style=flat-square)](https://swiftlet.vercel.app/guide)
[![Fiber](https://img.shields.io/badge/Fiber-v0.10.1-0068DF?style=flat-square)](#how-fiber-works)
[![Chrome](https://img.shields.io/badge/Chrome-Manifest_V3-123565?style=flat-square)](https://swiftlet.vercel.app/Swiftlet.zip)

[Open Swiftlet](https://swiftlet.vercel.app/app) · [Live verification](https://swiftlet.vercel.app/guide) · [Chrome extension](https://swiftlet.vercel.app/Swiftlet.zip) · [Judge walkthrough](#judge-walkthrough) · [Payment evidence](#payment-evidence) · [Run locally](#run-locally)

</div>

## Project overview

A community organizer has just approved two bounties. One contributor has a Fiber invoice ready. The other is asleep in another time zone. Collecting addresses, checking who can receive a payment and following up on failures can take longer than approving the work.

Swiftlet lets the organizer describe both rewards in one message. The assistant prepares a review card. After the sender confirms, each recipient gets a separate, time-limited link. The organizer can see which payments arrived and reclaim an unused hold.

| What the sender has | What Swiftlet does | What the recipient needs |
|---|---|---|
| A merchant invoice | Decodes the invoice for review and pays it through Fiber | A valid Fiber testnet invoice |
| A saved contact | Routes to a Fiber public key by keysend or through the hub to a Pudge address | A reachable Fiber route or a valid CKB output |
| Only a name | Reserves funds through a Fiber hold invoice and returns a shareable link | An exact-amount invoice or a suitable Pudge address at claim time |
| An unclaimed link | Cancels the hold and checks that the sender’s payment has been released | No action |

**Team Swiftlet** · [rikokurnia](https://github.com/rikokurnia) · [Show Me the Use Case — Fiber Network Product Hackathon](https://talk.nervos.org/t/show-me-the-use-case-fiber-network-product-hackathon-announcement/11371)

## Judge walkthrough

**Start with [Try the demo](https://swiftlet.vercel.app/app).** The shared vault supplies test CKB. No wallet connection or installation is required to send. The [verification guide](https://swiftlet.vercel.app/guide) shows current channel liquidity and the funding transaction.

> Create a 100 CKB claim link for Alex and a 1 CKB link for Mei.

| Step | Expected result |
|---|---|
| 1. Review the request | Two recipients, 101 CKB total and an expiry for each link. The sender can edit or cancel before any funds move. |
| 2. Confirm and lock funds | Two independent holds appear in **Links**. A Fiber invoice marked `Received` means the funds are reserved. The recipient still needs to claim. |
| 3. Open Alex’s link | Choose a Pudge receiving address or an exact 100 CKB Fiber testnet invoice. An on-chain payout can take several minutes. The minimum output depends on the receiving lock script. |
| 4. Inspect Alex’s receipt | The proof panel checks the released preimage against the hold hash. An L1 receipt also links to the committed transaction in Explorer. |
| 5. Refund Mei’s unused link | Return to **Links** in the original sender session and confirm the refund. The claim becomes `REFUNDED`. The underlying payment shows `Failed` because the invoice was cancelled. |

**Keep active links private.** Anyone who obtains one can redeem it. For a read-only evaluation, the [recorded receipts](#payment-evidence) below require no vault funds or wallet.

### Other ways to use Swiftlet

- **Multilingual chat.** “Berapa saldo saya sekarang?” requests the current balance in Indonesian. A payment request with a missing amount prompts a follow-up before review.
- **Chrome companion.** The [400 × 600 popup and side panel](extension/README.md) put Chat, Links and Activity beside a conversation. Contacts live in the composer. The two extension views share a session. The web dashboard has a separate history.
- **Personal wallet.** The web app can display a public Pudge address in read-only mode or request a wallet signature for a personal on-chain transfer. The shared vault funds the Fiber demo independently.

## Audience and market evidence

The first users we want to reach are organizers who pay contributors repeatedly for translations, event work and community bounties. Their recurring job is to account for every reward, including the ones that never reach a recipient.

[Dular’s field study](https://talk.nervos.org/t/dular-what-mobile-money-users-taught-us-building-on-fiber/10717) reported that 19 of 23 respondents would use its Fiber product again, while reliability ranked lowest at 3.39/5. That adjacent research informed two choices in Swiftlet. A recipient can defer choosing a payout route, and a sender can distinguish a reservation from a completed payment.

For a known recipient with a working invoice, a direct payment is simpler. A claim link earns its place when the organizer would otherwise keep a spreadsheet of missing addresses and chase each contributor before closing a payout round. The trade-off is that funds remain reserved until claim or refund.

**Product hypothesis.** Organizers will repeat a payout round if links reduce address collection and follow-up without increasing failed claims. The field study concerns a different audience. Swiftlet still needs its own retention and willingness-to-pay data.

## How Fiber works

Fiber separates the moment an organizer commits funds from the moment a contributor comes online. A hold invoice keeps the payment pending until the bridge releases its preimage or cancels the invoice. The recipient can choose an on-chain payout without opening a Fiber channel.

```mermaid
sequenceDiagram
    participant S as Sender
    participant A as Swiftlet
    participant F as Fiber sender and hub
    participant R as Recipient
    S->>A: Describe rewards
    A-->>S: Review recipients, amounts and expiry
    S->>A: Confirm
    A->>F: Create and pay hold invoice
    F-->>A: Received
    A-->>S: Private claim link
    alt Recipient redeems
        S-->>R: Share link privately
        R->>A: Provide invoice or Pudge address
        A->>A: Reserve claim and verify payout
        A->>F: Settle hold with preimage
        A-->>R: Receipt and proof
    else Sender cancels or hold expires
        A->>F: Cancel unused invoice
        F-->>A: Payment released
    end
```

**Ordering matters.** For a direct Fiber-to-L1 send, the bridge requires Fiber success before broadcasting the CKB transaction. For an L1 claim, it waits for the recipient’s transaction to commit before settling the sender’s hold. For a Fiber claim, it checks the hub’s outgoing invoice payment first.

## Payment evidence

### Pudge receipts · 16 December 2026

The two Swiftlet nodes supplied the payer and invoice endpoints. Both L1 test payouts returned to the sender’s funding address. These are controlled testnet runs. They demonstrate payment execution and provide no measure of customer adoption.

| Pudge action | Block | Outputs |
|---|---:|---|
| [Faucet distribution](https://pudge.explorer.nervos.org/transaction/0x232007c8e4eb53b663e6472c7f47ce2e7d5041fdcb4306a7f34cadce62945f2c) | 23,405,541 | 5,000 CKB sender, 2,000 CKB hub, 2,999.99988540 CKB signer change |
| [Channel funding](https://pudge.explorer.nervos.org/transaction/0xa1b1543011dde87b7e1bc23e058eb51cb8761bdb5a952f05939cca4e9405a05c) | 23,405,547 | 5,500 CKB funding cell |
| [Direct Fiber to L1](https://pudge.explorer.nervos.org/transaction/0x871163cbf25f927f5ce79d4ffb54729f01d364d85d4e3a9f1f05ca9eb0add47b) | 23,405,564 | 100 CKB |
| [L1 claim](https://pudge.explorer.nervos.org/transaction/0xf262169e72f3583ccbe8a7ad8cc8722167b1462f8ecac1364fa6faadf7f9e8aa) | 23,405,577 | 100 CKB |

Fiber durations use the node's payment creation and last update timestamps. Browser, model and L1 verification time are separate.

| Action | Result | Payment hash |
|---|---|---|
| 3 CKB invoice | Success in 56 ms | `0x881623fd936c65e42574bc91dbbcf301872d5df7571fc689df6e034983e44aa3` |
| 2 CKB keysend | Success in 55 ms | `0x9d81f3cac671610ed56a76a6b7cc7cda539cd1493fe2d2d61a31e1c095e8fb9a` |
| 100 CKB direct send | Fiber success in 55 ms before L1 broadcast | `0x67656f1b284d445c76ba3e2465eec748aa6fef78260bad3d5ce177aadb3c8974` |
| 10 CKB receiver payout | Hub success in 19 ms | `0x2d72a01a98f3561ef568782d9a0ff65e6f9eea46bb5b4e0e31ffa7c4f65b74cf` |
| 4 CKB cancellation | InvoiceCancelled, zero fee, 115 ms measured by the bridge | `0x23cffa681787c1052f08262a92dea6ce9a0a1be873074fbae4da70ee1da1cb6c` |

### Settled hold proofs

Both holds reached Received in one batch. The L1 hold stayed Received while the payout was pending. Both settled to Paid and Success. The receiver page computes SHA-256 on the 32 decoded bytes of the preimage.

| Mode | Hold payment hash | Released preimage |
|---|---|---|
| L1 | `0xf1346048d0069bf30d335ac4b8402830ec7a3d077b9053d23803f6febc66a873` | `0xb2e640bd0904772ba19b6226b0a7504ff79cb13144bde687e1e20b08fd9dba6e` |
| Fiber | `0x7b937e6cebd38d28499ae3ba74cc600ccc3be52261e8a30e3d995e4a212b562c` | `0x3317e5d78a78ce8bbd7f27a320b35fb109161c05cf4b51f9998bf95a66b5ca59` |

A matching preimage proves that the released secret corresponds to the hold hash. The payout needs separate evidence. The [read-only verifier](ops/verify.mjs) checks both hash pairs, then checks the four transactions against Pudge and compares the live channel funding hash with the recorded one.

## Technical architecture

| Component | Responsibility |
|---|---|
| [Web dashboard](app/app) and [extension](extension) | Next.js and React clients for chat, explicit review, contacts, links and receipts |
| [Payment assistant](app/api/agent.ts) | Gemini interprets requests. The server resolves payment details and returns structured review items. |
| [API boundary](app/api/bridge.ts) and [review checks](bridge/reviews.mjs) | Authenticate bridge requests, bind reviews to a session, validate destinations and routes, and reject expired or reused reviews |
| [Fiber client](bridge/fiber.mjs), [direct sends](bridge/direct.mjs) and [holds](bridge/holds.mjs) | Operate a private sender node and hub, decode invoices and track payment outcomes |
| [Claim execution](bridge/payout.mjs), [CKB signer](bridge/chain.mjs) and [recovery](bridge/recovery.mjs) | Reserve one payout per claim, persist transaction details and resume pending work |
| [SQLite storage](bridge/db.mjs) | Store session records, encrypted preimages and payment state across restarts |

### Trust model and MVP limits

- **Pudge only.** Test CKB has no monetary value. The demo operator controls the nodes, vault, preimages and L1 signer. Users rely on that operator for availability and settlement.
- **Shared capacity.** The vault applies a rolling 1,000 CKB limit across sessions. Outstanding holds count toward it. Reviews last 15 minutes, batches support up to 10 items and claim expiry is limited to 72 hours.
- **Partial completion is possible.** The bridge processes batch items sequentially. After an interruption, check individual records in Links and Activity before retrying.
- **Evidence scope.** The receipts above cover testnet execution. Browser tests also use isolated responses for repeatable UI checks. External wallet approvals, third-party channel reachability and production-scale reliability need separate validation.

## Run locally

The web and extension builds share the root dependencies. Use Node.js 24 LTS with npm. The hosted demo is the simplest way to evaluate payments without operating a bridge.

```sh
npm ci
npm run dev
```

The development server defaults to `http://localhost:3000`. Rendering the interface locally does not provision a funded channel. Live payment features require these server-side settings.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Authorizes the payment assistant |
| `FIBER_VPS_URL` | Points the Next.js server to the private bridge |
| `FIBER_VPS_SECRET` | Authenticates requests to that bridge |

An independent deployment also needs two funded Fiber testnet nodes with a ready channel, persistent SQLite storage, bridge credentials and a funded Pudge signer. The [service setup](ops/setup.sh) describes the original host configuration and requires adaptation for another machine. Keep private keys and bridge credentials off the client.

### Testing and verification

```sh
npm run typecheck
npm --prefix extension test
npm --prefix extension run build
npm run build
node ops/verify.mjs
```

The extension build produces the unpacked Chrome package. The web build stages the existing extension ZIP for download. The final check reads public network state and makes no payment. [Receipt tests](ops/proofs.mjs) and [claim-page tests](ops/claims.mjs) use intercepted API responses in Chrome to exercise UI behavior independently of channel liquidity.

## Go-to-market and roadmap

| Stage | Proposed action | Decision metric |
|---|---|---|
| Recruit organizers | Run a four-week pilot with five CKB communities that already distribute recurring rewards. Record each organizer’s existing payout time and follow-up count. | At least three organizers complete a second round within 30 days. |
| Improve first claims | Share private reward links through existing community conversations. Compare time to claim, expiry and support requests by payout route. | Aim for 80% of issued links claimed within 24 hours. Investigate every unresolved payout. |
| Test paid team tools | Offer a reconciliation export and shared approval workflow to repeat organizers. Compare a monthly team plan with the cost of manual follow-up. | Seek two paid pilot commitments before expanding beyond the initial communities. |

These are proposed targets. The next engineering priorities are per-recipient retry visibility, liquidity alerts and independent-node testing. A mainnet pilot would require a custody review, stronger authorization, security testing and a recovery plan for interrupted payouts.
