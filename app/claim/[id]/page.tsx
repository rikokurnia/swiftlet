"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import WalletButton from "../../WalletButton";
import { ExplorerButton } from "../../../shared/ExplorerButton";
import { onChainHash } from "../../../shared/transaction";
import { formatCkbAmount } from "../../app/_lib/amount";
import {
  ClockIcon,
  WalletIcon,
  FileInvoiceIcon,
  RefreshIcon,
} from "../../app/_components/Icons";
import { ClaimShell } from "./ClaimShell";
import { ClaimProof, type Claim } from "./ClaimProof";

function countdown(seconds: number) {
  return [
    Math.floor(seconds / 3600),
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <ClaimPage key={id} url={"/api/claims/" + encodeURIComponent(id)} />;
}

function ClaimPage({ url }: { url: string }) {
  const [row, set] = useState<Claim>();
  const [mode, choose] = useState<"L1" | "FIBER">("L1");
  const [address, fill] = useState(""),
    [invoice, paste] = useState("");
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [loadError, report] = useState(""),
    [attempt, retry] = useState(0);
  const [clock, tick] = useState(0);
  const l1 = mode === "L1";
  const held = row?.status === "HELD";
  const success = !!row?.status.startsWith("CLAIMED_");
  const pending =
    busy ||
    row?.status === "CLAIMING" ||
    row?.status === "LOCKING" ||
    row?.status === "CANCELLING";
  const left =
    Math.max(
      0,
      Math.ceil((Date.parse(row?.expires_at || "") - clock) / 1000),
    ) || 0;

  useEffect(() => {
    if (!held) return;
    const timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [held]);

  useEffect(() => {
    // Pause status reads while submitting so a stale HELD response cannot replace a payout.
    if (busy) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      let poll = true;
      try {
        const res = await fetch(url, {
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (!res.ok) {
          if (res.status === 404) poll = false;
          throw Error(data.error || "Unable to load this claim.");
        }
        tick(Date.now());
        set(data);
        report("");
        if (data.status !== "HELD") warn("");
        poll =
          !data.status.startsWith("CLAIMED_") &&
          !["REFUNDED", "FAILED"].includes(data.status);
      } catch (e) {
        if (!controller.signal.aborted) report((e as Error).message);
      } finally {
        if (!controller.signal.aborted && poll) timer = setTimeout(check, 5000);
      }
    }
    function check() {
      if (document.hidden) timer = setTimeout(check, 5000);
      else void load();
    }
    void load();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [url, busy, attempt]);

  async function submit() {
    if (busy || !held || !left) return;
    wait(true);
    warn("");
    try {
      const res = await fetch(url + "/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          l1
            ? { mode, ckbAddress: address.trim() }
            : { mode, fiberInvoice: invoice.trim() },
        ),
      });
      const data = await res.json();
      if (!res.ok) throw Error(data.error || "Could not complete the claim.");
      set(data);
      report("");
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const available = held && left > 0;
  const title = success
    ? row?.status === "CLAIMED_L1"
      ? "Claimed on CKB"
      : "Claimed via Fiber"
    : pending
      ? row?.status === "LOCKING"
        ? "Preparing claim"
        : row?.status === "CANCELLING"
          ? "Refunding"
          : "Confirming payout"
      : held
        ? available
          ? "Ready to claim"
          : "Claim expired"
        : row?.status === "REFUNDED"
          ? "Refunded"
          : "Claim unavailable";
  const amount = formatCkbAmount(row?.amount_ckb);
  return (
    <ClaimShell success={success} pending={pending || (!row && !loadError)}>
      {!row && (
        <div className="claim-empty">
          <h1 role="status">{loadError || "Checking claim…"}</h1>
          {loadError && (
            <>
              <p>
                {loadError === "Link not found"
                  ? "Check that the sender shared the full claim link."
                  : "We couldn’t verify this link. Please try again."}
              </p>
              <button
                className="claim-retry"
                onClick={() => {
                  report("");
                  retry((n) => n + 1);
                }}
              >
                <RefreshIcon /> Try again
              </button>
            </>
          )}
        </div>
      )}
      {row && (
        <>
          <div className="claim-heading">
            <div className="claim-status" role="status">
              {title}
            </div>
            <h1 data-long={amount.length > 10}>
              {amount} <span>CKB</span>
            </h1>
            <p>
              For <b>{row.recipient_label}</b>
              {row.memo && " · " + row.memo}
            </p>
            {available && !pending && (
              <span className="claim-timer">
                <ClockIcon /> Expires in {countdown(left)}
              </span>
            )}
          </div>
          {available && (
            <div className="claim-form">
              <nav aria-label="Receive payment via" data-fiber={!l1}>
                {(["L1", "FIBER"] as const).map((m) => (
                  <button
                    key={m}
                    disabled={busy}
                    aria-pressed={mode === m}
                    onClick={() => {
                      choose(m);
                      warn("");
                    }}
                  >
                    {m === "L1" ? (
                      <>
                        <WalletIcon /> CKB wallet
                      </>
                    ) : (
                      <>
                        <FileInvoiceIcon /> Fiber invoice
                      </>
                    )}
                  </button>
                ))}
              </nav>
              <div key={mode} className="claim-input">
                <div className="claim-field-heading">
                  <label htmlFor="destination">
                    {l1 ? "CKB address" : "Fiber invoice"}
                  </label>
                  {l1 && <WalletButton onAddress={fill} />}
                </div>
                <textarea
                  id="destination"
                  disabled={busy}
                  spellCheck={false}
                  autoCapitalize="none"
                  rows={3}
                  placeholder={
                    l1 ? "Paste a ckt1… address" : "Paste a fibt1… invoice"
                  }
                  value={l1 ? address : invoice}
                  onChange={(e) => {
                    (l1 ? fill : paste)(e.target.value);
                    warn("");
                  }}
                />
                <p>
                  {l1
                    ? "Use a Pudge testnet address. The minimum depends on your wallet lock."
                    : "Use a testnet invoice for exactly " + amount + " CKB."}
                </p>
              </div>
              <button
                className="claim-action"
                disabled={
                  busy ||
                  !(l1
                    ? address.trim().startsWith("ckt1")
                    : invoice.trim().startsWith("fibt"))
                }
                onClick={submit}
              >
                {busy
                  ? "Verifying payment…"
                  : l1
                    ? "Claim CKB now"
                    : "Claim via Fiber"}
              </button>
            </div>
          )}
          {pending && !busy && (
            <p className="claim-note">This page updates automatically.</p>
          )}
          {held && !left && !busy && (
            <p className="claim-note">Ask the sender for a new link.</p>
          )}
          {(error || loadError) && <p role="alert">{error || loadError}</p>}
          <ExplorerButton hash={onChainHash(row)} primary />
          <ClaimProof row={row} />
        </>
      )}
    </ClaimShell>
  );
}
