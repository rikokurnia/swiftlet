# Swiftlet for Chrome

The Manifest V3 companion runs as a 400 × 600 popup and a responsive side panel. The archive contains the same files as the unpacked build. Both use locally bundled Next.js pages, Plus Jakarta Sans and the shared Swiftlet artwork.

## Build and verification

The root lockfile supplies the runtime and build dependencies. Inside the extension package, `npm run build` creates the static export and assembles the unpacked extension. `npm test` exercises review validation and exact CKB arithmetic. `npm run visual` requires playwright-core on the Node module search path and installed Google Chrome. It generates screenshots in the working directory and intercepts requests with isolated fixtures. It checks the packaged HTML under the extension content security policy. It does not install the extension, open Chrome's native side panel or settle funds.

## API assumptions

The extension uses the hosted Swiftlet session with credentialed requests to the PRD origin. Connect wallet requests wallet status. Settings links to the hosted wallet for sign-in. A missing session or API leaves balances unavailable. Signing, invoicing and settlement remain server responsibilities.

Chat sends the prompt, session ID and recent message history. A confirmation card contains one item or an items array. A claim link requires a future expiry. Refunds require one claim ID. Direct items require a destination. The extension validates the review again on confirmation and never retries a money-moving request automatically. Server-side validation, session authorization and duplicate protection are still required.

Only the active view holds the conversation in memory. Pinning transfers the current draft, messages and review through local storage. The panel consumes the handoff within 15 seconds. The onboarding flag, balance visibility and chat session ID persist across opens.
