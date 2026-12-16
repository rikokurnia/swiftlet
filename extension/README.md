# Swiftlet for Chrome

The Manifest V3 companion includes a 400 × 600 popup, a responsive side panel and a wallet connection service worker. The public ZIP and unpacked build use the same resources.

## Integration

The production API origin is https://swiftlet.vercel.app. An optional build-time NEXT_PUBLIC_SWIFTLET_ORIGIN sets the API origin, host permissions, wallet handoff and CSP together. Allowed development origins must also pass the API's CORS allowlist.

The popup and panel share contacts, transfers, settings and a browser session. Pinning passes the current messages, draft and outstanding review through extension storage. The panel consumes the handoff within 15 seconds. Settings can launch a CCC wallet picker in a web tab. The extension accepts only an address tied to its pending, short-lived pairing nonce from the configured origin.

A payment proposal needs explicit confirmation. Session-scoped review identifiers protect against repeated submissions. After an interrupted request, Links and Activity show the server's recorded status.

## Live verification

The Chrome integration test uses a temporary profile, installs the unpacked extension, saves a contact, creates a 1 CKB hold in the popup, refunds it in the panel, checks Activity, removes the contact and opens CCC. It requires SWIFTLET_LIVE_TEST set to pudge because it moves real testnet funds. The separate receipt verifier is read-only.
