"use client";

import { useEffect, useRef, useState } from "react";
import { Wordmark } from "./Entry";
import { explorer, faucet, looksLikePudge, short, shannons } from "./pudge";

type Review = {
  from: string;
  to: string;
  amount: string;
  fee: string;
  sign: () => Promise<string>;
  committed: (id: string) => Promise<void>;
};

type Props = {
  pin?: React.ReactNode;
  address: string;
  connect: () => void;
  disconnect: () => void;
  demo: () => void;
  prepare?: (to: string, amount: string) => Promise<Review>;
  error?: string;
  origin?: string;
  panel?: boolean;
  initialDraft?: { to: string; amount: string; from: string };
};

export function Personal({
  pin,
  address,
  connect,
  disconnect,
  demo,
  prepare,
  error,
  origin = "",
  panel,
  initialDraft,
}: Props) {
  const [watch, view] = useState("");
  const [input, enter] = useState("");
  const [balance, setBalance] = useState<string>();
  const [issue, report] = useState("");
  const [nonce, refresh] = useState(0);
  const [prompt, ask] = useState("");
  const [to, destination] = useState(initialDraft?.to || "");
  const [amount, change] = useState(initialDraft?.amount || "");
  const [note, tell] = useState("");
  const [review, setReview] = useState<Review>();
  const [busy, wait] = useState(false);
  const [receipt, show] = useState("");
  const [hidden, hide] = useState(false);
  const guard = useRef(false);
  const account = address || watch;
  const extension = !!origin;
  const mismatch = !!initialDraft?.from && initialDraft.from !== address;

  useEffect(() => {
    if (!address) view(localStorage.getItem("swiftlet.watch") || "");
    else {
      localStorage.removeItem("swiftlet.watch");
      view("");
    }
    setReview(undefined);
    show("");
    tell("");
  }, [address]);
  useEffect(() => {
    setBalance(undefined);
    report("");
    if (!account) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(origin + "/api/personal/balance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address: account }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok && typeof result.balance === "string") {
          setBalance(result.balance);
          report("");
          if (!address) localStorage.setItem("swiftlet.watch", account);
        } else {
          setBalance(undefined);
          report(result.error || "Unable to load balance.");
        }
      } catch {
        if (!controller.signal.aborted) {
          setBalance(undefined);
          report("Pudge is unavailable. Try refreshing.");
        }
      }
    }
    void load();
    const tick = setInterval(() => {
      if (!document.hidden) void load();
    }, 30000);
    return () => {
      controller.abort();
      clearInterval(tick);
    };
  }, [account, nonce, origin, address]);

  async function run(task: () => Promise<void>) {
    if (guard.current) return;
    guard.current = true;
    wait(true);
    tell("");
    try {
      await task();
    } catch (e) {
      tell(e instanceof Error ? e.message : "Please try again.");
    } finally {
      guard.current = false;
      wait(false);
    }
  }
  function reset() {
    document
      .querySelector<HTMLDetailsElement>(".sl-menu")
      ?.removeAttribute("open");
    setBalance(undefined);
    localStorage.removeItem("swiftlet.watch");
    view("");
    enter("");
    report("");
    tell("");
    if (address) disconnect();
  }
  async function parse() {
    const res = await fetch(origin + "/api/personal/intent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: prompt }),
    });
    if (!res.ok) throw Error("AI unavailable. Enter the details manually.");
    const result = await res.json();
    if (result.balance) {
      refresh((n) => n + 1);
      tell("Refreshing your on-chain balance above.");
      return;
    }
    if (result.reply) {
      tell(result.reply);
      return;
    }
    if (!prompt.includes(result.address) || !prompt.includes(result.amount))
      throw Error("Check the recipient and amount.");
    destination(result.address);
    change(result.amount);
    ask("");
    tell("Draft ready. Check both fields before reviewing.");
  }
  async function sign() {
    if (!review || review.from !== address) return;
    let id;
    try {
      id = await review.sign();
    } catch {
      setReview(undefined);
      tell(
        "No confirmed result. Check your wallet and Explorer before retrying.",
      );
      return;
    }
    show(id);
    setReview(undefined);
    tell("Submitted. Waiting for confirmation…");
    try {
      await review.committed(id);
      tell("Confirmed on Pudge Testnet.");
      refresh((n) => n + 1);
    } catch {
      tell("Submitted. Check the transaction status in Explorer.");
    }
  }
  function reviewTransfer() {
    if (!address || mismatch) return;
    if (extension) {
      if (!looksLikePudge(to)) return tell("Enter a Pudge address.");
      try {
        if (!shannons(amount)) throw Error();
      } catch {
        return tell("Enter a positive CKB amount.");
      }
      const draft = new URLSearchParams({ from: address, to, amount });
      window.open(origin + "/app#personal/" + draft, "_blank", "noopener");
      tell(
        "Continue in Swiftlet web to review the fee and sign with the same wallet.",
      );
    } else if (prepare)
      void run(async () => setReview(await prepare(to, amount)));
  }
  return (
    <main
      className={`sl-shell sl-personal ${extension ? "sl-extension" : ""} ${panel ? "panel" : ""}`}
    >
      <div className="sl-desk">
        <div className="sl-bar">
          <Wordmark />
          {pin}
          {!account ? (
            <button className="sl-action" onClick={connect}>
              Connect wallet
            </button>
          ) : (
            <details className="sl-menu">
              <summary>{short(account)} ▾</summary>
              {account && (
                <button
                  onClick={() =>
                    navigator.clipboard.writeText(account).then(
                      () => tell("Address copied."),
                      () => tell("Select the address to copy it."),
                    )
                  }
                >
                  Copy address
                </button>
              )}
              {account && (
                <a
                  href={explorer + "/address/" + account}
                  target="_blank"
                  rel="noreferrer"
                >
                  View on Explorer ↗
                </a>
              )}
              {account && (
                <button disabled={busy} onClick={reset}>
                  {address ? "Disconnect wallet" : "Remove address"}
                </button>
              )}
              <button disabled={busy} onClick={demo}>
                Switch to Demo Vault
              </button>
            </details>
          )}
        </div>
        <div className="sl-columns">
          <section>
            <small>
              Pudge Testnet ·{" "}
              {address
                ? extension
                  ? "Paired address"
                  : "Connected wallet"
                : watch
                  ? "View only"
                  : "Personal wallet"}
            </small>
            <div className="sl-leather">
              {["01-back-card", "02-nervos-card", "03-leather-front"].map(
                (s) => (
                  <img key={s} alt="" src={"/Swiftlet/wallet/" + s + ".webp"} />
                ),
              )}
              <div>
                <button disabled={!account} onClick={() => hide(!hidden)}>
                  On-chain balance {account && (hidden ? "· Show" : "· Hide")}
                </button>
                <b>
                  {!account || issue ? "—" : hidden ? "••••" : (balance ?? "…")}{" "}
                  CKB
                </b>
              </div>
            </div>
            {account ? (
              <>
                <code>{account}</code>
                <div className="sl-links">
                  <button
                    onClick={() =>
                      navigator.clipboard.writeText(account).then(
                        () => tell("Address copied."),
                        () => tell("Select the address to copy it."),
                      )
                    }
                  >
                    Copy address
                  </button>
                  <button onClick={() => refresh((n) => n + 1)}>Refresh</button>
                  <a href={faucet} target="_blank" rel="noreferrer">
                    Get test CKB ↗
                  </a>
                </div>
                {balance === "0" && (
                  <p>
                    Copy this address into the faucet, then refresh once the
                    deposit is confirmed.
                  </p>
                )}
                {issue && <p role="alert">{issue}</p>}
              </>
            ) : (
              <p>
                Only your Pudge address is used here. The shared Demo Vault is
                separate.
              </p>
            )}
          </section>
          <section className="sl-form">
            {!address ? (
              <>
                <h1>{watch ? "Viewing an address" : "Use your wallet"}</h1>
                <p>
                  {extension
                    ? "Pair your wallet in a Swiftlet tab. Signing always happens on the web."
                    : "Connect a Pudge wallet to review and sign an on-chain transfer."}
                </p>
                {initialDraft && (
                  <p>
                    Connect the wallet for {short(initialDraft.from)} to
                    continue reviewing the extension draft.
                  </p>
                )}
                {watch && (
                  <button className="sl-action" onClick={connect}>
                    Connect wallet
                  </button>
                )}
                <label>
                  {watch ? "View another address" : "Or view a public address"}
                  <input
                    placeholder="ckt1…"
                    value={input}
                    onChange={(e) => enter(e.target.value.trim())}
                  />
                </label>
                <button
                  className="sl-view"
                  onClick={() => {
                    if (!looksLikePudge(input))
                      return tell(
                        "Enter a testnet address starting with ckt1.",
                      );
                    setBalance(undefined);
                    view(input);
                    tell("");
                    refresh((n) => n + 1);
                  }}
                >
                  View balance only →
                </button>
              </>
            ) : mismatch ? (
              <p>
                This draft belongs to {short(initialDraft!.from)}. Disconnect
                and select the same wallet you paired in Chrome.
              </p>
            ) : receipt ? (
              <>
                <h1>Transfer submitted</h1>
                <a
                  href={explorer + "/transaction/" + receipt}
                  target="_blank"
                  rel="noreferrer"
                >
                  Track in Explorer ↗
                </a>
                <button
                  disabled={busy}
                  onClick={() => {
                    show("");
                    destination("");
                    change("");
                    tell("");
                  }}
                >
                  New transfer
                </button>
              </>
            ) : review && review.from === address ? (
              <>
                <h1>Review transfer</h1>
                <small>From your Pudge wallet</small>
                <code>{review.from}</code>
                <small>Recipient</small>
                <code>{review.to}</code>
                <b>{review.amount} CKB</b>
                <p>Network fee · {review.fee} CKB</p>
                <button
                  className="sl-action"
                  disabled={busy}
                  onClick={() => void run(sign)}
                >
                  Confirm in wallet
                </button>
                <button disabled={busy} onClick={() => setReview(undefined)}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <h1>Send on-chain</h1>
                <p>
                  {initialDraft
                    ? "Draft from Chrome. Verify the destination and amount."
                    : "Ask Swiftlet to draft a transfer or enter the details below."}
                </p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void run(parse);
                  }}
                >
                  <input
                    required
                    disabled={busy}
                    aria-label="Ask Swiftlet"
                    placeholder="Send CKB to ckt1…"
                    value={prompt}
                    onChange={(e) => ask(e.target.value)}
                  />
                  <button disabled={busy}>Draft with AI</button>
                </form>
                <label>
                  Recipient
                  <input
                    disabled={busy}
                    value={to}
                    placeholder="ckt1…"
                    onChange={(e) => destination(e.target.value.trim())}
                  />
                </label>
                <label>
                  Amount in CKB
                  <input
                    disabled={busy}
                    value={amount}
                    placeholder="0.00"
                    inputMode="decimal"
                    onChange={(e) => change(e.target.value.trim())}
                  />
                </label>
                <button
                  className="sl-action"
                  disabled={busy || !amount || !to}
                  onClick={reviewTransfer}
                >
                  {extension ? "Review on web ↗" : "Review transfer"}
                </button>
              </>
            )}
            {busy && !note && <p role="status">Working…</p>}
            <p role="status">{error || note}</p>
            <button className="sl-alt" disabled={busy} onClick={demo}>
              Use Demo Vault for Fiber &amp; claim links →
            </button>
          </section>
        </div>
      </div>
    </main>
  );
}
