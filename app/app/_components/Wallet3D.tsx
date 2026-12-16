"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { computeAvailableBalance } from "../_lib/amount";
import { explorerTxUrl, shortAddress } from "../_lib/api";
import type { WalletStatus } from "../_lib/types";
import {
  ChevronDownIcon,
  ExternalArrowIcon,
  EyeIcon,
  RefreshIcon,
} from "./Icons";

interface Wallet3DProps {
  wallet: WalletStatus | null;
  loading: boolean;
  hideBalance: boolean;
  onToggleHide: () => void;
  onCopyAddress: (addr: string) => void;
  onRefresh: () => void;
  onOpenSettings: () => void;
  compactMode?: boolean;
}

export function Wallet3D({
  wallet,
  loading,
  hideBalance,
  onToggleHide,
  onCopyAddress,
  onRefresh,
  onOpenSettings,
  compactMode = false,
}: Wallet3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [expandedMobile, setExpandedMobile] = useState(false);

  const address = wallet?.address || wallet?.ckb_address;
  const computed = computeAvailableBalance(wallet ?? undefined);
  const displayAmount = hideBalance
    ? "••••"
    : loading && !wallet
      ? "…"
      : computed ?? "—";

  const showCompact = compactMode && !expandedMobile;

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 11;
    const ry = (px - 0.5) * 13;
    el.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    el.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
    el.style.setProperty("--gx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--gy", `${(py * 100).toFixed(1)}%`);
  }

  function handlePointerLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--gx", "50%");
    el.style.setProperty("--gy", "30%");
  }

  if (showCompact) {
    return (
      <div className="sw-wallet-compact">
        <Image
          src="/Swiftlet/brand/swiftlet.svg"
          alt="Swiftlet"
          width={20}
          height={25}
          className="sw-wallet-compact-logo"
        />
        <span className="sw-wallet-compact-sep" aria-hidden="true" />
        <span className="sw-wallet-compact-amount sw-tabular">
          {displayAmount} CKB
        </span>
        <button
          type="button"
          className="sw-eye-btn"
          aria-label={hideBalance ? "Show balance" : "Hide balance"}
          onClick={onToggleHide}
        >
          <EyeIcon size={17} hidden={hideBalance} />
        </button>
        <button
          type="button"
          className="sw-wallet-compact-toggle"
          aria-label="Expand 3D wallet card"
          onClick={() => setExpandedMobile(true)}
        >
          <ChevronDownIcon size={17} />
        </button>
      </div>
    );
  }

  const fundingUrl =
    wallet?.funding_tx_url ||
    (wallet?.funding_tx_hash ? explorerTxUrl(wallet.funding_tx_hash) : undefined);

  return (
    <div className="sw-wallet-stage">
      <div
        ref={cardRef}
        className="sw-wallet-card"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <Image
          src="/Swiftlet/wallet/01-back-card.webp"
          alt=""
          width={1600}
          height={680}
          unoptimized
          priority
          className="sw-wallet-layer sw-wallet-layer-back"
        />
        <Image
          src="/Swiftlet/wallet/02-nervos-card.webp"
          alt=""
          width={1600}
          height={680}
          unoptimized
          priority
          className="sw-wallet-layer sw-wallet-layer-nervos"
        />
        <div className="sw-wallet-glint" aria-hidden="true" />

        {address && (
          <button
            type="button"
            className="sw-wallet-addr-chip sw-tabular"
            title={`Copy ${address}`}
            onClick={() => onCopyAddress(address)}
          >
            {shortAddress(address)}
          </button>
        )}

        <Image
          src="/Swiftlet/wallet/03-leather-front.webp"
          alt="Swiftlet Nervos CKB wallet"
          width={1600}
          height={680}
          unoptimized
          priority
          className="sw-wallet-layer sw-wallet-layer-leather"
        />

        <div className="sw-wallet-readout">
          <div className="sw-wallet-caption-row">
            <span>Available balance</span>
            <button
              type="button"
              className="sw-eye-btn"
              aria-label={hideBalance ? "Show balance" : "Hide balance"}
              aria-pressed={hideBalance}
              onClick={onToggleHide}
            >
              <EyeIcon size={16} hidden={hideBalance} />
            </button>
          </div>
          <div
            className="sw-wallet-balance sw-tabular"
            data-hidden={hideBalance}
            style={{
              fontSize:
                displayAmount.length > 12
                  ? "18px"
                  : displayAmount.length > 8
                    ? "21px"
                    : undefined,
            }}
          >
            {displayAmount} CKB
          </div>
        </div>
      </div>

      <div className="sw-wallet-meta-bar">
        <button
          type="button"
          className="sw-wallet-meta-pill"
          onClick={onRefresh}
          title="Refresh live Fiber channel balance"
        >
          <RefreshIcon size={13} className={loading ? "sw-spinner" : ""} />
          <span>
            {wallet?.channels?.length
              ? `${wallet.channels.length} Fiber ${wallet.channels.length === 1 ? "channel" : "channels"}`
              : loading
                ? "Syncing node…"
                : "Refresh balance"}
          </span>
        </button>

        {fundingUrl ? (
          <a
            href={fundingUrl}
            target="_blank"
            rel="noreferrer"
            className="sw-wallet-meta-pill"
          >
            <span>Funding TX</span>
            <ExternalArrowIcon size={12} />
          </a>
        ) : compactMode ? (
          <button
            type="button"
            className="sw-wallet-meta-pill"
            onClick={() => setExpandedMobile(false)}
          >
            <span>Collapse</span>
          </button>
        ) : (
          <button
            type="button"
            className="sw-wallet-meta-pill"
            onClick={onOpenSettings}
          >
            <span>Node details</span>
          </button>
        )}
      </div>
    </div>
  );
}
