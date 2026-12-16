"use client";

import { useState } from "react";
import { formatCkbAmount, formatTimeRemaining } from "../_lib/amount";
import { claimUrlFor, explorerTxUrl, shortHash } from "../_lib/api";
import { ExplorerButton } from "../../../shared/ExplorerButton";
import { onChainHash } from "../../../shared/transaction";
import type { SettlementResult } from "../_lib/types";
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ExternalArrowIcon,
  RefundIcon,
  ShieldCheckIcon,
  SpinnerIcon,
} from "./Icons";

interface ResultCardProps {
  result: SettlementResult;
  onCopy: (text: string, label?: string) => void;
  onCancelClaim: (claimId: string) => Promise<void>;
}

export function ResultCard({ result, onCopy, onCancelClaim }: ResultCardProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [cancelledIds, setCancelledIds] = useState<Set<string>>(() => new Set());

  function handleCopy(id: string, value: string, toastLabel: string) {
    onCopy(value, toastLabel);
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur));
    }, 1800);
  }

  async function handleCancel(claimId: string) {
    setCancellingId(claimId);
    try {
      await onCancelClaim(claimId);
      setCancelledIds((prev) => new Set(prev).add(claimId));
    } finally {
      setCancellingId(null);
    }
  }

  const single = result.items?.length === 1 ? result.items[0] : undefined;
  const l1Hash = onChainHash({ ...result, route: single?.route }) ||
    (single && onChainHash(single));
  const fiberHash = result.fiber_payment_hash || result.payment_hash;

  return (
    <section className="sw-result-card" aria-label="Payment settlement receipt">
      <div className="sw-result-head">
        <span className="sw-status-pill" data-tone="mint">
          <ShieldCheckIcon size={14} />
          <span>{result.status.replace(/_/g, " ")}</span>
        </span>
        {result.latencyLabel && (
          <span className="sw-route-badge">{result.latencyLabel}</span>
        )}
      </div>

      <p className="sw-result-summary">{result.summary}</p>

      {result.kind === "lock" && result.claims && result.claims.length > 0 && (
        <div>
          {result.claims.map((claim) => {
            const url = claim.url || (claim.id ? claimUrlFor(claim.id) : "");
            const isRefunded = cancelledIds.has(claim.id);
            const remaining = formatTimeRemaining(claim.expires_at);
            return (
              <div className="sw-claim-box" key={claim.id || claim.recipient_label}>
                <div className="sw-claim-box-top">
                  <div>
                    <strong style={{ fontSize: "14.5px", color: "#ffffff" }}>
                      {claim.recipient_label}
                    </strong>
                    {claim.memo && (
                      <div style={{ fontSize: "12px", color: "var(--sw-text-dim)" }}>
                        {claim.memo}
                      </div>
                    )}
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div className="sw-tabular" style={{ fontSize: "15.5px", fontWeight: 800 }}>
                      {formatCkbAmount(claim.amount_ckb)} CKB
                    </div>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        fontSize: "11.5px",
                        color: isRefunded ? "var(--sw-mint)" : "#ffd06b",
                      }}
                    >
                      <ClockIcon size={12} />
                      <span>{isRefunded ? "Refunded (0s)" : remaining.label}</span>
                    </div>
                  </div>
                </div>

                {url && !isRefunded && (
                  <div className="sw-claim-url-row">
                    <div className="sw-claim-url sw-tabular" title={url}>
                      {url}
                    </div>
                    <button
                      type="button"
                      className="sw-btn-mini"
                      onClick={() =>
                        handleCopy(
                          `url-${claim.id}`,
                          url,
                          "Claim link copied for chat"
                        )
                      }
                    >
                      {copiedId === `url-${claim.id}` ? (
                        <>
                          <CheckIcon size={13} />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon size={13} />
                          <span>Copy link</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {!isRefunded && claim.id && (
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <a
                      href={`/claim/${encodeURIComponent(claim.id)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="sw-btn-mini"
                    >
                      <span>Open claim page</span>
                      <ExternalArrowIcon size={12} />
                    </a>
                    <button
                      type="button"
                      className="sw-btn-mini"
                      data-danger="true"
                      disabled={cancellingId === claim.id}
                      onClick={() => handleCancel(claim.id)}
                    >
                      {cancellingId === claim.id ? (
                        <SpinnerIcon size={13} />
                      ) : (
                        <RefundIcon size={13} />
                      )}
                      <span>
                        {cancellingId === claim.id
                          ? "Refunding…"
                          : "Cancel & refund (0s)"}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {result.kind === "direct" && result.items && result.items.length > 1 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {result.items.map((item, idx) => (
            <div className="sw-proof-row" style={{ flexWrap: "wrap" }} key={`${item.recipient_label}-${idx}`}>
              <span style={{ fontWeight: 650, color: "#eef6ff", fontSize: "13.5px" }}>
                {item.recipient_label}
              </span>
              <span className="sw-tabular" style={{ fontWeight: 750, color: "var(--sw-aqua)" }}>
                {formatCkbAmount(item.amount_ckb)} CKB
              </span>
              <ExplorerButton hash={onChainHash(item)} />
            </div>
          ))}
        </div>
      )}

      {(fiberHash || l1Hash || result.preimage) && (
        <div className="sw-receipt-actions">
          <ExplorerButton hash={l1Hash} />
          <details className="sw-proof-drawer">
            <summary>Inspect proof</summary>
            <div className="sw-proof-grid">
              {fiberHash && (
                <div className="sw-proof-row">
                  <span style={{ flexShrink: 0 }}>Payment hash</span>
                  <code className="sw-tabular" title={fiberHash}>
                    {shortHash(fiberHash)}
                  </code>
                  <button
                    type="button"
                    className="sw-btn-mini"
                    onClick={() =>
                      handleCopy("hash", fiberHash, "Payment hash copied")
                    }
                  >
                    {copiedId === "hash" ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                  </button>
                </div>
              )}
              {result.preimage && (
                <div className="sw-proof-row">
                  <span style={{ flexShrink: 0 }}>Preimage</span>
                  <code className="sw-tabular" title={result.preimage}>
                    {shortHash(result.preimage)}
                  </code>
                  <button
                    type="button"
                    className="sw-btn-mini"
                    onClick={() =>
                      handleCopy("preimage", result.preimage!, "Preimage copied")
                    }
                  >
                    {copiedId === "preimage" ? <CheckIcon size={12} /> : <CopyIcon size={12} />}
                  </button>
                </div>
              )}
              {l1Hash && (
                <div className="sw-proof-row">
                  <span style={{ flexShrink: 0 }}>CKB L1 TX</span>
                  <a
                    href={explorerTxUrl(l1Hash)}
                    target="_blank"
                    rel="noreferrer"
                    className="sw-btn-mini"
                  >
                    <span className="sw-tabular">{shortHash(l1Hash)}</span>
                    <ExternalArrowIcon size={12} />
                  </a>
                </div>
              )}
            </div>
          </details>
        </div>
      )}
    </section>
  );
}
