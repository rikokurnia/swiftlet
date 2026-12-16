"use client";

import { useState } from "react";
import {
  formatCkbAmount,
  formatTimeRemaining,
  getInitials,
} from "../_lib/amount";
import { shortHash } from "../_lib/api";
import {
  buildEditedReview,
  primaryActionLabel,
  reviewTitleFor,
  ROUTE_META,
} from "../_lib/review";
import type { ReviewItem, ReviewPayload, ReviewStatus } from "../_lib/types";
import { CheckIcon, ClockIcon, SpinnerIcon } from "./Icons";

interface ConfirmationCardProps {
  review: ReviewPayload;
  status: ReviewStatus;
  onConfirm: (updatedReview: ReviewPayload) => void;
  onCancel: () => void;
  onUpdateReview: (updatedReview: ReviewPayload) => void;
}

const EXPIRY_OPTIONS = [
  { label: "1 hour", hours: 1 },
  { label: "6 hours", hours: 6 },
  { label: "12 hours", hours: 12 },
  { label: "24 hours", hours: 24 },
  { label: "72 hours", hours: 72 },
];

export function ConfirmationCard({
  review,
  status,
  onConfirm,
  onCancel,
  onUpdateReview,
}: ConfirmationCardProps) {
  const [editing, setEditing] = useState(false);
  const [draftItems, setDraftItems] = useState<ReviewItem[]>(review.items);
  const [editError, setEditError] = useState<string | null>(null);

  const primaryItem = review.items[0];
  const primaryRoute = ROUTE_META[primaryItem.route];
  const isBatch = review.items.length > 1;
  const canEdit = status === "pending" && review.kind !== "refund";

  function openEditor() {
    setDraftItems(review.items.map((item) => ({ ...item })));
    setEditError(null);
    setEditing(true);
  }

  function saveEdits() {
    try {
      const validated = buildEditedReview(draftItems);
      onUpdateReview(validated);
      setEditing(false);
      setEditError(null);
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : "Please enter valid payment details."
      );
    }
  }

  function updateDraft(index: number, patch: Partial<ReviewItem>) {
    setDraftItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  }

  return (
    <section
      className="sw-review-card"
      data-status={status}
      aria-label={reviewTitleFor(review.kind, review.items.length)}
    >
      <div className="sw-review-head">
        <h3 className="sw-review-title">
          {reviewTitleFor(review.kind, review.items.length)}
        </h3>

        {status === "pending" && canEdit && !editing && (
          <button type="button" className="sw-text-action" onClick={openEditor}>
            Edit
          </button>
        )}
        {status === "pending" && editing && (
          <button
            type="button"
            className="sw-text-action"
            onClick={() => {
              setEditing(false);
              setEditError(null);
            }}
          >
            Done
          </button>
        )}
        {status === "confirmed" && (
          <span className="sw-status-pill" data-tone="mint">
            <CheckIcon size={13} />
            Confirmed
          </span>
        )}
        {status === "cancelled" && (
          <span className="sw-status-pill" data-tone="muted">
            Cancelled
          </span>
        )}
      </div>

      <div className="sw-review-items">
        {(editing ? draftItems : review.items).map((item, idx) => {
          const meta = ROUTE_META[item.route];
          const subtitle = item.contact_type || meta.subtitle;
          const expiryInfo = item.expires_at
            ? formatTimeRemaining(item.expires_at)
            : null;

          return (
            <div key={`${item.recipient_label}-${idx}`}>
              <div className="sw-recipient-row">
                <span className="sw-avatar-badge" aria-hidden="true">
                  {getInitials(item.recipient_label)}
                </span>
                <div className="sw-recipient-meta">
                  <div className="sw-recipient-name">{item.recipient_label}</div>
                  <div className="sw-recipient-sub">
                    {subtitle}
                    {expiryInfo && item.route === "CLAIM_LINK"
                      ? ` · ${expiryInfo.label}`
                      : ""}
                  </div>
                </div>
                <div className="sw-recipient-amount sw-tabular">
                  {formatCkbAmount(item.amount_ckb)} CKB
                </div>
              </div>

              {!editing && item.memo && (
                <p className="sw-review-memo">{item.memo}</p>
              )}

              {!editing && (item.destination || item.claim_id) && (
                <details className="sw-review-details">
                  <summary>
                    {item.claim_id ? "Claim ID" : "Destination"} (
                    {shortHash(item.destination || item.claim_id || "")})
                  </summary>
                  <code className="sw-tabular">
                    {item.destination || item.claim_id}
                  </code>
                </details>
              )}

              {editing && (
                <div className="sw-review-edit-box">
                  <div className="sw-field">
                    <label htmlFor={`sw-edit-amt-${idx}`}>Amount (CKB)</label>
                    <input
                      id={`sw-edit-amt-${idx}`}
                      className="sw-input sw-tabular"
                      inputMode="decimal"
                      value={String(item.amount_ckb)}
                      onChange={(e) =>
                        updateDraft(idx, { amount_ckb: e.target.value })
                      }
                    />
                  </div>

                  {item.route === "CLAIM_LINK" ? (
                    <div className="sw-field">
                      <label htmlFor={`sw-edit-exp-${idx}`}>Claim expiry</label>
                      <select
                        id={`sw-edit-exp-${idx}`}
                        className="sw-input"
                        defaultValue="24"
                        onChange={(e) => {
                          const hrs = Number(e.target.value);
                          if (hrs > 0) {
                            updateDraft(idx, {
                              expires_at: new Date(
                                Date.now() + hrs * 3_600_000
                              ).toISOString(),
                            });
                          }
                        }}
                      >
                        {EXPIRY_OPTIONS.map((opt) => (
                          <option key={opt.hours} value={opt.hours}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <div className="sw-field">
                      <label htmlFor={`sw-edit-label-${idx}`}>Recipient</label>
                      <input
                        id={`sw-edit-label-${idx}`}
                        className="sw-input"
                        value={item.recipient_label}
                        onChange={(e) =>
                          updateDraft(idx, { recipient_label: e.target.value })
                        }
                      />
                    </div>
                  )}

                  <div className="sw-field sw-field-full">
                    <label htmlFor={`sw-edit-memo-${idx}`}>Memo (optional)</label>
                    <input
                      id={`sw-edit-memo-${idx}`}
                      className="sw-input"
                      placeholder="Add a note for this payout"
                      value={item.memo ?? ""}
                      onChange={(e) =>
                        updateDraft(idx, { memo: e.target.value })
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editing && (
        <div style={{ marginTop: "12px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
          {editError ? (
            <span style={{ fontSize: "12.5px", color: "var(--sw-rose)", fontWeight: 600 }}>
              {editError}
            </span>
          ) : (
            <span style={{ fontSize: "12px", color: "var(--sw-text-muted)" }}>
              Amounts validate to exact 8-decimal shannon precision.
            </span>
          )}
          <button type="button" className="sw-btn-mini" onClick={saveEdits}>
            Apply changes
          </button>
        </div>
      )}

      <div className="sw-review-divider" />

      <div className="sw-route-row">
        <span>Funding source</span><strong>Shared Demo Vault</strong>
      </div>
      <div className="sw-route-row">
        <span>Route</span>
        <span className="sw-route-value">
          <span
            className="sw-route-dot"
            style={{
              backgroundColor: primaryRoute.dotColor,
              color: primaryRoute.dotColor,
            }}
          />
          <span>{primaryRoute.label}</span>
        </span>
      </div>

      {review.kind === "lock" && primaryItem.expires_at && (
        <div
          className="sw-route-row"
          style={{ marginTop: "9px", fontSize: "13.5px", color: "var(--sw-text-dim)" }}
        >
          <span>Refund window</span>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              color: "#ffd06b",
              fontWeight: 650,
            }}
          >
            <ClockIcon size={14} />
            <span>
              {formatTimeRemaining(primaryItem.expires_at).label} · 0s auto-refund
            </span>
          </span>
        </div>
      )}

      {isBatch && (
        <div className="sw-review-total">
          <span>Batch total ({review.items.length} recipients)</span>
          <strong className="sw-tabular">{review.totalFormatted} CKB</strong>
        </div>
      )}

      {(status === "pending" || status === "executing") && (
        <div className="sw-review-actions">
          <button
            type="button"
            className="sw-btn-primary"
            disabled={status === "executing" || editing}
            onClick={() => onConfirm(review)}
          >
            {status === "executing" ? (
              <>
                <SpinnerIcon size={17} />
                <span>
                  {review.kind === "lock"
                    ? "Locking funds…"
                    : review.kind === "refund"
                      ? "Refunding…"
                      : "Sending…"}
                </span>
              </>
            ) : (
              <span>{primaryActionLabel(review.kind)}</span>
            )}
          </button>

          <button
            type="button"
            className="sw-btn-secondary"
            disabled={status === "executing"}
            onClick={onCancel}
          >
            Cancel
          </button>
        </div>
      )}
    </section>
  );
}
