# Swiftlet

[Chat wallet](https://swiftlet.vercel.app/app) · [Live verification](https://swiftlet.vercel.app/guide) · [Chrome extension](https://swiftlet.vercel.app/Swiftlet.zip)

Swiftlet routes native CKB payments on Pudge through Fiber v0.10.1. Gemini proposes a review card for a transfer, batch, claim link or cancellation. Confirmation is a separate request. The shared demo vault has a rolling 1,000 CKB limit. Contacts and history belong to the current browser session.

## Live run on 16 December 2026

The two Swiftlet nodes supplied the payer and invoice endpoints. The sender's funding address received both L1 test payouts. Each Explorer link below corresponds to a committed transaction.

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

## Runtime

The Next.js server uses GEMINI_API_KEY, FIBER_VPS_URL and FIBER_VPS_SECRET. The bridge authenticates server requests, records state in SQLite, encrypts preimages, and signs Pudge transfers on the VPS. Claims reserve a single payout before dispatch. Direct L1 sends require Fiber success first. L1 claims require a committed transaction before invoice settlement. A pending transaction can resume from its saved signed bytes.

The Chrome popup and side panel share the extension session. The wallet picker opens in a web tab and returns a public testnet address after confirmation. The web wallet's chat also works without a connected wallet.
