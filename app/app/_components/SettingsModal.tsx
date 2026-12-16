"use client";

import Link from "next/link";
import { useEffect } from "react";
import { explorerTxUrl, shortHash } from "../_lib/api";
import type { StoredPreferences, WalletStatus } from "../_lib/types";
import {
  CloseIcon,
  ExternalArrowIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TrashIcon,
} from "./Icons";

interface SettingsModalProps {
  open: boolean;
  wallet: WalletStatus | null;
  walletState: "loading" | "online" | "offline";
  prefs: StoredPreferences;
  onUpdatePrefs: (patch: Partial<StoredPreferences>) => void;
  onRefreshWallet: () => void;
  onClearChats: () => void;
  onClose: () => void;
}

export function SettingsModal({
  open,
  wallet,
  walletState,
  prefs,
  onUpdatePrefs,
  onRefreshWallet,
  onClearChats,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const fundingUrl =
    wallet?.funding_tx_url ||
    (wallet?.funding_tx_hash ? explorerTxUrl(wallet.funding_tx_hash) : undefined);

  return (
    <div
      className="sw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-settings-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sw-modal">
        <div className="sw-modal-head">
          <h2 id="sw-settings-title">Settings &amp; Node</h2>
          <button
            type="button"
            className="sw-icon-ghost"
            aria-label="Close settings"
            onClick={onClose}
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="sw-modal-body">
          {/* Live Fiber Node Summary */}
          <div
            style={{
              padding: "14px 16px",
              borderRadius: "16px",
              border: "1px solid var(--sw-border)",
              background: "rgba(3, 18, 42, 0.72)",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: 750, color: "#fff" }}>
                Network &amp; Fiber Node
              </span>
              <span
                className="sw-status-pill"
                data-tone={walletState === "online" ? "mint" : "amber"}
              >
                {walletState === "online"
                  ? "Connected"
                  : walletState === "loading"
                    ? "Syncing"
                    : "Standby"}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "6px", fontSize: "12.8px", color: "var(--sw-text-dim)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Network</span>
                <strong style={{ color: "#fff" }}>
                  {wallet?.network || "CKB Pudge Testnet"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Fiber daemon</span>
                <strong className="sw-tabular" style={{ color: "#fff" }}>
                  {wallet?.node_info?.version || "fnn v0.10.1"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Open channels</span>
                <strong className="sw-tabular" style={{ color: "#fff" }}>
                  {wallet?.channels?.length ?? 0}
                </strong>
              </div>
              {wallet?.node_info?.node_id && (
                <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                  <span>Node ID</span>
                  <code className="sw-tabular" style={{ color: "#9eeeff" }}>
                    {shortHash(wallet.node_info.node_id)}
                  </code>
                </div>
              )}
            </div>

            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "4px" }}>
              <button
                type="button"
                className="sw-btn-mini"
                onClick={onRefreshWallet}
              >
                <RefreshIcon size={13} />
                <span>Refresh node status</span>
              </button>
              {fundingUrl && (
                <a
                  href={fundingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="sw-btn-mini"
                >
                  <span>Pudge channel TX</span>
                  <ExternalArrowIcon size={12} />
                </a>
              )}
            </div>
          </div>

          {/* Display & Motion Controls */}
          <div className="sw-toggle-row">
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>
                Hide CKB balances
              </div>
              <div style={{ fontSize: "12px", color: "var(--sw-text-dim)", marginTop: "2px" }}>
                Mask wallet totals and feed amounts on screen
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.hideBalance}
              aria-label="Hide CKB balances"
              className="sw-switch"
              onClick={() => onUpdatePrefs({ hideBalance: !prefs.hideBalance })}
            >
              <span className="sw-switch-thumb" />
            </button>
          </div>

          <div className="sw-toggle-row">
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#fff" }}>
                Calm motion mode
              </div>
              <div style={{ fontSize: "12px", color: "var(--sw-text-dim)", marginTop: "2px" }}>
                Pause continuous ambient Fiber waves and caustic background
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={prefs.calmMotion}
              aria-label="Calm motion mode"
              className="sw-switch"
              onClick={() => onUpdatePrefs({ calmMotion: !prefs.calmMotion })}
            >
              <span className="sw-switch-thumb" />
            </button>
          </div>

          {/* Links & Local Storage */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", paddingTop: "4px" }}>
            <Link href="/guide" className="sw-btn-mini" onClick={onClose}>
              <ShieldCheckIcon size={13} />
              <span>60s Judge Walkthrough</span>
            </Link>
            <Link href="/" className="sw-btn-mini" onClick={onClose}>
              <span>Swiftlet landing</span>
              <ExternalArrowIcon size={12} />
            </Link>
            <button
              type="button"
              className="sw-btn-mini"
              data-danger="true"
              onClick={() => {
                onClearChats();
                onClose();
              }}
            >
              <TrashIcon size={13} />
              <span>Clear local chat history</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
