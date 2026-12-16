"use client";

import { useEffect, useState } from "react";
import { formatCkbAmount, formatTimeRemaining } from "../_lib/amount";
import type { ActivityRecord, ClaimRecord, WalletStatus, WaveMood } from "../_lib/types";
import { FiberWave } from "./FiberWave";
import {
  ClockIcon,
  ExternalArrowIcon,
  LinkIcon,
  ReceiptIcon,
  RefundIcon,
} from "./Icons";
import { Wallet3D } from "./Wallet3D";

interface RightRailProps {
  wallet: WalletStatus | null;
  loading: boolean;
  walletError: string | null;
  hideBalance: boolean;
  calmMotion: boolean;
  waveMood: WaveMood;
  onToggleHide: () => void;
  onCopyAddress: (addr: string) => void;
  onRefresh: () => void;
  onViewAllLinks: () => void;
  onViewAllActivity: () => void;
  onQuickCreateLink: () => void;
  onInspectClaim: (claim: ClaimRecord) => void;
  onInspectActivity: (item: ActivityRecord) => void;
  onOpenSettings: () => void;
  inDrawer?: boolean;
}

function isPositiveActivity(item: ActivityRecord): boolean {
  if (item.direction === "in") return true;
  if (item.kind === "refund") return true;
  const upper = item.status.toUpperCase();
  return upper.includes("REFUND") || upper.includes("CANCEL");
}

function ActivityGlyph({ item }: { item: ActivityRecord }) {
  if (isPositiveActivity(item)) {
    return (
      <span className="sw-rail-icon" data-tone="mint">
        <RefundIcon size={17} />
      </span>
    );
  }
  if (item.kind === "claim" || item.route === "CLAIM_LINK") {
    return (
      <span className="sw-rail-icon">
        <LinkIcon size={17} />
      </span>
    );
  }
  return (
    <span className="sw-rail-icon">
      <ReceiptIcon size={17} />
    </span>
  );
}

export function RightRail({
  wallet,
  loading,
  walletError,
  hideBalance,
  calmMotion,
  waveMood,
  onToggleHide,
  onCopyAddress,
  onRefresh,
  onViewAllLinks,
  onViewAllActivity,
  onQuickCreateLink,
  onInspectClaim,
  onInspectActivity,
  onOpenSettings,
  inDrawer = false,
}: RightRailProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeLinks = wallet?.active_claims ?? [];
  const recentActivity = wallet?.activity ?? [];

  return (
    <aside
      className={inDrawer ? undefined : "sw-right"}
      aria-label="Wallet and live activity"
    >
      <Wallet3D
        wallet={wallet}
        loading={loading}
        hideBalance={hideBalance}
        onToggleHide={onToggleHide}
        onCopyAddress={onCopyAddress}
        onRefresh={onRefresh}
        onOpenSettings={onOpenSettings}
      />

      <div className="sw-rail-wave">
        <FiberWave mode="ambient" mood={waveMood} calm={calmMotion} />
      </div>

      {/* Active links */}
      <section className="sw-rail-block" aria-labelledby="sw-active-links-heading">
        <div className="sw-rail-head">
          <h2 id="sw-active-links-heading" className="sw-rail-title">
            Active links
          </h2>
          <button
            type="button"
            className="sw-rail-viewall"
            onClick={onViewAllLinks}
          >
            <span>View all</span>
            <ExternalArrowIcon size={13} />
          </button>
        </div>

        {loading && !wallet ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "6px 2px" }}>
            <div className="sw-skeleton" style={{ width: "86%" }} />
            <div className="sw-skeleton" style={{ width: "72%" }} />
          </div>
        ) : activeLinks.length === 0 ? (
          <div className="sw-rail-empty">
            <span>
              {walletError
                ? "Live claim links load automatically once your testnet node responds."
                : "No pending hold-invoice claim links right now."}
            </span>
            <button
              type="button"
              className="sw-rail-empty-cta"
              onClick={onQuickCreateLink}
            >
              Create a claim link →
            </button>
          </div>
        ) : (
          <div className="sw-rail-list">
            {activeLinks.slice(0, 4).map((claim) => {
              const remaining = formatTimeRemaining(claim.expires_at, nowMs);
              const amount = formatCkbAmount(claim.amount_ckb);
              return (
                <button
                  key={claim.id}
                  type="button"
                  className="sw-rail-row"
                  onClick={() => onInspectClaim(claim)}
                  title={`Inspect ${claim.memo || claim.recipient_label}`}
                >
                  <span className="sw-rail-icon">
                    <LinkIcon size={17} />
                  </span>
                  <span className="sw-rail-label">
                    {claim.memo || claim.recipient_label}
                  </span>
                  <span className="sw-rail-amount sw-tabular">
                    {hideBalance ? "••••" : `${amount} CKB`}
                  </span>
                  <span
                    className="sw-rail-timer sw-tabular"
                    style={
                      remaining.expired ? { color: "var(--sw-rose)" } : undefined
                    }
                  >
                    <ClockIcon size={14} />
                    <span>{remaining.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent activity */}
      <section className="sw-rail-block" aria-labelledby="sw-recent-activity-heading">
        <div className="sw-rail-head">
          <h2 id="sw-recent-activity-heading" className="sw-rail-title">
            Recent activity
          </h2>
          {recentActivity.length > 0 && (
            <button
              type="button"
              className="sw-rail-viewall"
              onClick={onViewAllActivity}
            >
              <span>View all</span>
              <ExternalArrowIcon size={13} />
            </button>
          )}
        </div>

        {loading && !wallet ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", padding: "6px 2px" }}>
            <div className="sw-skeleton" style={{ width: "80%" }} />
            <div className="sw-skeleton" style={{ width: "68%" }} />
          </div>
        ) : recentActivity.length === 0 ? (
          <div className="sw-rail-empty">
            <span>
              {walletError
                ? walletError
                : "Verified Fiber payments, L1 claims, and 0s refunds will appear here."}
            </span>
          </div>
        ) : (
          <div className="sw-rail-list">
            {recentActivity.slice(0, 5).map((item) => {
              const positive = isPositiveActivity(item);
              const amount = formatCkbAmount(item.amount_ckb);
              return (
                <button
                  key={item.id}
                  type="button"
                  className="sw-rail-row"
                  onClick={() => onInspectActivity(item)}
                >
                  <ActivityGlyph item={item} />
                  <span className="sw-rail-label">
                    {positive && !item.memo ? "Refund" : item.memo || item.recipient_label}
                  </span>
                  <span
                    className="sw-rail-amount sw-tabular"
                    data-positive={positive}
                  >
                    {hideBalance
                      ? "••••"
                      : `${positive ? "+" : "−"}${amount} CKB`}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </aside>
  );
}
