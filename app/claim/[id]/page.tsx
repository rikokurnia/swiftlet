"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Receipt } from "../../Receipt";
import WalletButton from "../../WalletButton";
import type { ClaimRecord } from "../../app/_lib/types";
import { explorerTxUrl } from "../../app/_lib/api";

type Claim = ClaimRecord & {
  invoice_status: string;
  payment_status: string;
  refund_ms?: number;
};

export default function Page() {
  const { id } = useParams<{ id: string }>();
  const url = "/api/claims/" + encodeURIComponent(id);
  const [row, set] = useState<Claim>();
  const [mode, choose] = useState<"L1" | "FIBER">("L1");
  const [address, fill] = useState(""),
    [invoice, paste] = useState("");
  const [error, warn] = useState(""),
    [busy, wait] = useState(false);
  const [clock, tick] = useState(0),
    [proof, verify] = useState("");
  const l1 = mode === "L1";
  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const res = await fetch(url, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw Error(data.error);
        if (live) set(data);
      } catch (e) {
        if (live) warn((e as Error).message);
      }
    }
    tick(Date.now());
    void load();
    const timer = setInterval(() => {
      if (!document.hidden) void load();
    }, 5000);
    const second = setInterval(() => tick(Date.now()), 1000);
    return () => {
      live = false;
      clearInterval(timer);
      clearInterval(second);
    };
  }, [url]);
  useEffect(() => {
    if (!row?.preimage) return;
    const bytes = Uint8Array.from(row.preimage.slice(2).match(/../g)!, (v) =>
      parseInt(v, 16),
    );
    void crypto.subtle
      .digest("SHA-256", bytes)
      .then((b) =>
        verify(
          "0x" +
            Array.from(new Uint8Array(b), (n) =>
              n.toString(16).padStart(2, "0"),
            ).join(""),
        ),
      );
  }, [row?.preimage]);
  async function submit() {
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
      if (!res.ok) throw Error(data.error);
      set(data);
    } catch (e) {
      warn((e as Error).message);
    } finally {
      wait(false);
    }
  }
  const left = Math.max(
    0,
    Math.ceil((Date.parse(row?.expires_at || "") - clock) / 1000),
  );
  return (
    <Receipt>
      {!row && !error && <p>Checking the Fiber hold…</p>}
      {row && (
        <>
          <small>SWIFTLET VAULT · {row.status.replaceAll("_", " ")}</small>
          <h1>{Number(row.amount_ckb)} CKB</h1>
          <p>
            For <b>{row.recipient_label}</b>
            {row.memo && " · " + row.memo}
          </p>
          {row.status === "HELD" && (
            <>
              <small>
                {left
                  ? Math.floor(left / 3600) +
                    "h " +
                    (Math.floor(left / 60) % 60) +
                    "m " +
                    (left % 60) +
                    "s remaining"
                  : "Expired"}
              </small>
              <nav>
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
                    {m === "L1" ? "CKB wallet" : "Fiber invoice"}
                  </button>
                ))}
              </nav>
              {l1 ? (
                <>
                  <WalletButton onAddress={fill} />
                  <p>
                    Or paste a Pudge address. The minimum output depends on the
                    wallet lock.
                  </p>
                  <textarea
                    aria-label="CKB address"
                    rows={3}
                    placeholder="ckt1…"
                    value={address}
                    onChange={(e) => fill(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <p>
                    Use a native testnet invoice for exactly{" "}
                    {Number(row.amount_ckb)} CKB.
                  </p>
                  <textarea
                    aria-label="Fiber invoice"
                    rows={4}
                    placeholder="fibt1…"
                    value={invoice}
                    onChange={(e) => paste(e.target.value)}
                  />
                </>
              )}
              <button
                className="action"
                disabled={
                  busy ||
                  !left ||
                  !(l1
                    ? address.trim().startsWith("ckt1")
                    : invoice.trim().startsWith("fibt1"))
                }
                onClick={submit}
              >
                {busy
                  ? "Verifying payment…"
                  : l1
                    ? "Claim CKB now"
                    : "Claim via Fiber"}
              </button>
            </>
          )}
          {row.status === "CLAIMING" && (
            <p>Confirming payout. This page updates automatically.</p>
          )}
          {row.claim_mode === "L1" && row.settlement_tx_hash && (
            <a
              href={explorerTxUrl(row.settlement_tx_hash)}
              target="_blank"
              rel="noreferrer"
            >
              Track Pudge transaction ↗
            </a>
          )}
          <details open={!!row.preimage}>
            <summary>Fiber proof</summary>
            <p>
              Invoice {row.invoice_status} · Payment {row.payment_status}
            </p>
            {row.refund_ms != null && (
              <p>Refund confirmed in {row.refund_ms} ms</p>
            )}
            Payment hash<code>{row.payment_hash}</code>
            {row.settlement_tx_hash && (
              <>
                Payout hash<code>{row.settlement_tx_hash}</code>
              </>
            )}
            {row.preimage && (
              <>
                Preimage<code>{row.preimage}</code>
                <strong>
                  {!proof
                    ? "Computing SHA-256…"
                    : proof === row.payment_hash
                      ? "✓ SHA-256 matches payment hash"
                      : "Hash mismatch"}
                </strong>
              </>
            )}
          </details>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </Receipt>
  );
}
