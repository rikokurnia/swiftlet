"use client";

import { useEffect, useMemo, useState } from "react";
import {
  formatCkbAmount,
  formatRelativeTimestamp,
  formatTimeRemaining,
} from "../_lib/amount";
import {
  claimUrlFor,
  explorerTxUrl,
  isClaimActive,
  shortHash,
} from "../_lib/api";
import type { ClaimRecord } from "../_lib/types";
import {
  CheckIcon,
  ClockIcon,
  CopyIcon,
  ExternalArrowIcon,
  LinkIcon,
  PlusIcon,
  RefreshIcon,
  RefundIcon,
  SpinnerIcon,
} from "./Icons";

type LinkFilter = "all" | "active" | "claimed" | "refunded";

interface LinksViewProps {
  claims: ClaimRecord[];
  loading: boolean;
  hideBalance: boolean;
  focusedClaimId: string | null;
  onCopy: (text: string, label?: string) => void;
  onCancelClaim: (claimId: string) => Promise<void>;
  onRefresh: () => void;
  onCreateNew: () => void;
}

function badgeForStatus(status: string, claimMode?: string | null): {
  label: string;
  tone: "aqua" | "mint" | "amber" | "muted";
} {
  const upper = status.toUpperCase();
  if (upper === "HELD" || upper === "LOCKING" || upper === "PENDING") {
    return { label: "HELD · LOCKED", tone: "aqua" };
  }
  if (upper.includes("CLAIMED")) {
    const mode =
      claimMode?.toUpperCase() ||
      (upper.includes("L1") ? "L1" : upper.includes("FIBER") ? "FIBER" : "");
    return {
      label: mode ? `CLAIMED · ${mode}` : "CLAIMED",
      tone: "mint",
    };
  }
  if (upper.includes("REFUND") || upper.includes("CANCEL")) {
    return { label: "REFUNDED · 0s", tone: "amber" };
  }
  return { label: upper.replace(/_/g, " "), tone: "muted" };
}

export function LinksView({
  claims,
  loading,
  hideBalance,
  focusedClaimId,
  onCopy,
  onCancelClaim,
  onRefresh,
  onCreateNew,
}: LinksViewProps) {
  const [filter, setFilter] = useState<LinkFilter>("all");
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return claims.filter((claim) => {
      const upper = claim.status.toUpperCase();
      if (filter === "active" && !isClaimActive(claim.status)) return false;
      if (filter === "claimed" && !upper.includes("CLAIMED")) return false;
      if (
        filter === "refunded" &&
        !upper.includes("REFUND") &&
        !upper.includes("CANCEL")
      ) {
        return false;
      }
      if (q) {
        const hay = `${claim.recipient_label} ${claim.memo ?? ""} ${claim.id} ${claim.status}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [claims, filter, query]);

  async function executeCancel(claimId: string) {
    setCancellingId(claimId);
    try {
      await onCancelClaim(claimId);
      setConfirmCancelId(null);
    } finally {
      setCancellingId(null);
    }
  }

  function copyLink(claim: ClaimRecord) {
    const url = claim.url || claimUrlFor(claim.id);
    onCopy(url, "Claim link copied");
    setCopiedId(claim.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === claim.id ? null : cur));
    }, 1800);
  }

  return (
    <main className="sw-center" aria-label="Async claim links">
      <div className="sw-stage-header">
        <div>
          <h1 className="sw-stage-title">Claim links</h1>
          <p className="sw-stage-subtitle">
            Fiber Hold Invoice links claimable via Fiber (~60ms) or CKB L1, with
            instant 0-second refund.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button
            type="button"
            className="sw-icon-ghost"
            aria-label="Refresh claim links"
            onClick={onRefresh}
          >
            <RefreshIcon size={17} className={loading ? "sw-spinner" : ""} />
          </button>
          <button type="button" className="sw-btn-mini" onClick={onCreateNew}>
            <PlusIcon size={14} />
            <span>New link</span>
          </button>
        </div>
      </div>

      <div className="sw-view-toolbar">
        <div className="sw-filter-pills" role="group" aria-label="Filter claim links">
          {(
            [
              ["all", "All"],
              ["active", "Held"],
              ["claimed", "Claimed"],
              ["refunded", "Refunded"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className="sw-filter-pill"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="sw-search-input"
          placeholder="Search links or memos…"
          aria-label="Search claim links"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="sw-record-list">
        {loading && claims.length === 0 ? (
          <div className="sw-record-card">
            <div className="sw-skeleton" style={{ width: "44%" }} />
            <div className="sw-skeleton" style={{ width: "76%" }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="sw-empty-panel">
            <div className="sw-record-icon-box">
              <LinkIcon size={20} />
            </div>
            <h3>
              {claims.length === 0
                ? "No claim links yet"
                : "No links match this filter"}
            </h3>
            <p>
              Ask Swiftlet in Chat to pay anyone without collecting a CKB
              address upfront. Funds lock safely in a Fiber Hold Invoice until
              claimed or refunded.
            </p>
            <button type="button" className="sw-btn-primary" style={{ height: "42px", fontSize: "14px" }} onClick={onCreateNew}>
              Create a claim link in Chat
            </button>
          </div>
        ) : (
          filtered.map((claim) => {
            const active = isClaimActive(claim.status);
            const badge = badgeForStatus(claim.status, claim.claim_mode);
            const remaining = formatTimeRemaining(claim.expires_at, nowMs);
            const url = claim.url || claimUrlFor(claim.id);
            const isHighlighted = focusedClaimId === claim.id;

            return (
              <article
                key={claim.id}
                className="sw-record-card"
                style={
                  isHighlighted
                    ? {
                        borderColor: "rgba(0, 245, 255, 0.68)",
                        boxShadow: "0 0 24px rgba(0, 232, 255, 0.16)",
                      }
                    : undefined
                }
              >
                <div className="sw-record-main">
                  <div className="sw-record-left">
                    <div
                      className="sw-record-icon-box"
                      data-tone={badge.tone === "mint" ? "mint" : undefined}
                    >
                      <LinkIcon size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "15.5px", fontWeight: 760, color: "#fff" }}>
                        {claim.memo || claim.recipient_label}
                      </div>
                      <div style={{ fontSize: "12.8px", color: "var(--sw-text-dim)", marginTop: "2px" }}>
                        {claim.memo ? `${claim.recipient_label} · ` : ""}
                        {claim.created_at
                          ? formatRelativeTimestamp(claim.created_at, nowMs)
                          : claim.id}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div className="sw-tabular" style={{ fontSize: "17px", fontWeight: 800 }}>
                      {hideBalance
                        ? "•••• CKB"
                        : `${formatCkbAmount(claim.amount_ckb)} CKB`}
                    </div>
                    <div style={{ marginTop: "4px", display: "flex", justifyContent: "flex-end", gap: "6px", alignItems: "center" }}>
                      {active && (
                        <span className="sw-rail-timer sw-tabular">
                          <ClockIcon size={13} />
                          <span>{remaining.label}</span>
                        </span>
                      )}
                      <span className="sw-status-pill" data-tone={badge.tone}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="sw-record-actions">
                  {active && (
                    <>
                      <button
                        type="button"
                        className="sw-btn-mini"
                        onClick={() => copyLink(claim)}
                      >
                        {copiedId === claim.id ? (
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

                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="sw-btn-mini"
                      >
                        <span>Open claim page</span>
                        <ExternalArrowIcon size={12} />
                      </a>

                      {confirmCancelId === claim.id ? (
                        <>
                          <button
                            type="button"
                            className="sw-btn-mini"
                            data-danger="true"
                            disabled={cancellingId === claim.id}
                            onClick={() => executeCancel(claim.id)}
                          >
                            {cancellingId === claim.id ? (
                              <SpinnerIcon size={13} />
                            ) : (
                              <RefundIcon size={13} />
                            )}
                            <span>
                              {cancellingId === claim.id
                                ? "Refunding…"
                                : "Confirm 0s refund"}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="sw-btn-mini"
                            onClick={() => setConfirmCancelId(null)}
                          >
                            Keep locked
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className="sw-btn-mini"
                          data-danger="true"
                          onClick={() => setConfirmCancelId(claim.id)}
                        >
                          <RefundIcon size={13} />
                          <span>Cancel &amp; refund</span>
                        </button>
                      )}
                    </>
                  )}

                  {claim.settlement_tx_hash &&
                    claim.settlement_tx_hash.startsWith("0x") && (
                      <a
                        href={explorerTxUrl(claim.settlement_tx_hash)}
                        target="_blank"
                        rel="noreferrer"
                        className="sw-btn-mini"
                      >
                        <span>Explorer TX</span>
                        <ExternalArrowIcon size={12} />
                      </a>
                    )}
                </div>

                {(claim.payment_hash || claim.preimage) && (
                  <details className="sw-proof-drawer" style={{ marginTop: 0 }}>
                    <summary>Cryptographic proof</summary>
                    <div className="sw-proof-grid">
                      {claim.payment_hash && (
                        <div className="sw-proof-row">
                          <span>payment_hash</span>
                          <code className="sw-tabular" title={claim.payment_hash}>
                            {shortHash(claim.payment_hash)}
                          </code>
                          <button
                            type="button"
                            className="sw-btn-mini"
                            onClick={() =>
                              onCopy(claim.payment_hash!, "Payment hash copied")
                            }
                          >
                            <CopyIcon size={12} />
                          </button>
                        </div>
                      )}
                      {claim.preimage && (
                        <div className="sw-proof-row">
                          <span>preimage</span>
                          <code className="sw-tabular" title={claim.preimage}>
                            {shortHash(claim.preimage)}
                          </code>
                          <button
                            type="button"
                            className="sw-btn-mini"
                            onClick={() =>
                              onCopy(claim.preimage!, "Preimage copied")
                            }
                          >
                            <CopyIcon size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
