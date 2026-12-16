"use client";

import { useMemo, useState } from "react";
import { formatCkbAmount, formatRelativeTimestamp } from "../_lib/amount";
import { explorerTxUrl, shortHash } from "../_lib/api";
import { ExplorerButton } from "../../../shared/ExplorerButton";
import { onChainHash } from "../../../shared/transaction";
import type { ActivityRecord } from "../_lib/types";
import {
  ActivityIcon,
  CopyIcon,
  ExternalArrowIcon,
  LinkIcon,
  ReceiptIcon,
  RefreshIcon,
  RefundIcon,
} from "./Icons";

type ActivityFilter = "all" | "direct" | "claim" | "refund";

interface ActivityViewProps {
  items: ActivityRecord[];
  loading: boolean;
  hideBalance: boolean;
  focusedActivityId: string | null;
  onCopy: (text: string, label?: string) => void;
  onRefresh: () => void;
  onStartPayment: () => void;
}

function classifyActivity(item: ActivityRecord): "direct" | "claim" | "refund" {
  if (item.kind) return item.kind;
  const upper = item.status.toUpperCase();
  if (upper.includes("REFUND") || upper.includes("CANCEL") || item.direction === "in") {
    return "refund";
  }
  if (item.route === "CLAIM_LINK" || upper.includes("CLAIM")) {
    return "claim";
  }
  return "direct";
}

export function ActivityView({
  items,
  loading,
  hideBalance,
  focusedActivityId,
  onCopy,
  onRefresh,
  onStartPayment,
}: ActivityViewProps) {
  const [filter, setFilter] = useState<ActivityFilter>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const kind = classifyActivity(item);
      if (filter !== "all" && kind !== filter) return false;
      if (q) {
        const hay = `${item.recipient_label} ${item.memo ?? ""} ${item.status} ${item.route ?? ""} ${item.payment_hash ?? ""} ${onChainHash(item) ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, query]);

  return (
    <main className="sw-center" aria-label="Verified transaction activity">
      <div className="sw-stage-header">
        <div>
          <h1 className="sw-stage-title">Activity</h1>
          <p className="sw-stage-subtitle">
            Verifiable Fiber payment hashes, preimages, and CKB Pudge Explorer
            L1 settlements.
          </p>
        </div>

        <button
          type="button"
          className="sw-icon-ghost"
          aria-label="Refresh activity feed"
          onClick={onRefresh}
        >
          <RefreshIcon size={17} className={loading ? "sw-spinner" : ""} />
        </button>
      </div>

      <div className="sw-view-toolbar">
        <div className="sw-filter-pills" role="group" aria-label="Filter transactions">
          {(
            [
              ["all", "All"],
              ["direct", "Direct"],
              ["claim", "Claims"],
              ["refund", "Refunds"],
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
          placeholder="Filter by recipient or hash…"
          aria-label="Search transaction activity"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      <div className="sw-record-list">
        {loading && items.length === 0 ? (
          <div className="sw-record-card">
            <div className="sw-skeleton" style={{ width: "52%" }} />
            <div className="sw-skeleton" style={{ width: "74%" }} />
          </div>
        ) : filtered.length === 0 ? (
          <div className="sw-empty-panel">
            <div className="sw-record-icon-box">
              <ActivityIcon size={20} />
            </div>
            <h3>
              {items.length === 0
                ? "No verified activity yet"
                : "No matching transactions"}
            </h3>
            <p>
              Every settled Fiber invoice, Keysend transfer, L1 fallback payout,
              and 0-second Hold Invoice refund is logged here with full proof.
            </p>
            <button
              type="button"
              className="sw-btn-primary"
              style={{ height: "42px", fontSize: "14px" }}
              onClick={onStartPayment}
            >
              Start a payment in Chat
            </button>
          </div>
        ) : (
          filtered.map((item) => {
            const kind = classifyActivity(item);
            const positive = kind === "refund" || item.direction === "in";
            const paymentHash = item.fiber_payment_hash || item.payment_hash;
            const l1Hash = onChainHash(item);
            const highlighted = focusedActivityId === item.id;

            return (
              <article
                key={item.id}
                className="sw-record-card"
                style={
                  highlighted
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
                      data-tone={positive ? "mint" : undefined}
                    >
                      {positive ? (
                        <RefundIcon size={18} />
                      ) : kind === "claim" ? (
                        <LinkIcon size={18} />
                      ) : (
                        <ReceiptIcon size={18} />
                      )}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "15.5px", fontWeight: 760, color: "#fff" }}>
                        {positive && !item.memo
                          ? `Refund · ${item.recipient_label}`
                          : item.memo || item.recipient_label}
                      </div>
                      <div style={{ fontSize: "12.8px", color: "var(--sw-text-dim)", marginTop: "2px" }}>
                        {item.route ? item.route.replace(/_/g, " ") : kind.toUpperCase()}
                        {item.created_at
                          ? ` · ${formatRelativeTimestamp(item.created_at)}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <div
                      className="sw-tabular"
                      style={{
                        fontSize: "17px",
                        fontWeight: 800,
                        color: positive ? "var(--sw-mint)" : "#ffffff",
                      }}
                    >
                      {hideBalance
                        ? "•••• CKB"
                        : `${positive ? "+" : "−"}${formatCkbAmount(item.amount_ckb)} CKB`}
                    </div>
                    <div style={{ marginTop: "4px" }}>
                      <span
                        className="sw-status-pill"
                        data-tone={positive ? "mint" : "aqua"}
                      >
                        {item.status.replace(/_/g, " ")}
                      </span>
                    </div>
                  </div>
                </div>

                {(paymentHash || l1Hash || item.preimage) && (
                  <div className="sw-receipt-actions">
                    <ExplorerButton hash={l1Hash} />
                    <details className="sw-proof-drawer">
                      <summary>Inspect proof</summary>
                      <div className="sw-proof-grid">
                        {paymentHash && (
                          <div className="sw-proof-row">
                            <span>payment_hash</span>
                            <code className="sw-tabular" title={paymentHash}>
                              {shortHash(paymentHash)}
                            </code>
                            <button
                              type="button"
                              className="sw-btn-mini"
                              onClick={() =>
                                onCopy(paymentHash, "Payment hash copied")
                              }
                            >
                              <CopyIcon size={12} />
                            </button>
                          </div>
                        )}
                        {item.preimage && (
                          <div className="sw-proof-row">
                            <span>preimage (sha256 verified)</span>
                            <code className="sw-tabular" title={item.preimage}>
                              {shortHash(item.preimage)}
                            </code>
                            <button
                              type="button"
                              className="sw-btn-mini"
                              onClick={() =>
                                onCopy(item.preimage!, "Preimage copied")
                              }
                            >
                              <CopyIcon size={12} />
                            </button>
                          </div>
                        )}
                        {l1Hash && (
                          <div className="sw-proof-row">
                            <span>Pudge L1 TX</span>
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
              </article>
            );
          })
        )}
      </div>
    </main>
  );
}
