"use client";

import Image from "next/image";
import WalletButton from "../../WalletButton";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { explorerAddressUrl, shortAddress } from "../_lib/api";
import type { WalletStatus } from "../_lib/types";
import {
  CheckIcon,
  ChevronDownIcon,
  ContactsIcon,
  CopyIcon,
  ExternalArrowIcon,
  MenuIcon,
  RefreshIcon,
  SettingsIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "./Icons";

interface TopBarProps {
  wallet: WalletStatus | null;
  walletState: "loading" | "online" | "offline";
  onRefresh: () => void;
  onCopyAddress: (addr: string) => void;
  onOpenContacts: () => void;
  onOpenSettings: () => void;
  onOpenLeftDrawer: () => void;
  onOpenRightDrawer: () => void;
}

export function TopBar({
  wallet,
  walletState,
  onRefresh,
  onCopyAddress,
  onOpenContacts,
  onOpenSettings,
  onOpenLeftDrawer,
  onOpenRightDrawer,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const address = wallet?.address || wallet?.ckb_address;
  const networkName = wallet?.network || "Pudge Testnet";

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [menuOpen]);

  function handleCopy() {
    if (!address) return;
    onCopyAddress(address);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <header className="sw-topbar">
      <div className="sw-topbar-left">
        <button
          type="button"
          className="sw-mobile-icon-btn"
          aria-label="Open menu and recent chats"
          onClick={onOpenLeftDrawer}
        >
          <MenuIcon size={19} />
        </button>

        <Link href="/" className="sw-brand-link" aria-label="Swiftlet home">
          <Image
            src="/Swiftlet/brand/swiftlet.svg"
            alt=""
            width={24}
            height={30}
            className="sw-brand-mark"
            priority
          />
          <span>Swiftlet</span>
        </Link>
      </div>

      <div className="sw-topbar-right">
        <WalletButton/>
        <button
          type="button"
          className="sw-network-pill"
          onClick={onOpenSettings}
          title={
            walletState === "online"
              ? "Connected to Nervos CKB Pudge Testnet"
              : walletState === "loading"
                ? "Checking Fiber node connection"
                : "Backend API offline — click for details"
          }
        >
          <span className="sw-live-dot" data-state={walletState} />
          <span className="sw-network-label-short">
            {networkName.replace(/\s+Testnet$/i, "")}
          </span>
          <span className="sw-network-label-long" style={{ marginLeft: "-4px" }}>
            {networkName.toLowerCase().includes("testnet") ? "Testnet" : ""}
          </span>
        </button>

        <span className="sw-topbar-sep" aria-hidden="true" />

        <div ref={menuRef} style={{ position: "relative" }}>
          <button
            type="button"
            className="sw-account-trigger"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span className="sw-account-orb" aria-hidden="true" />
            <span className="sw-tabular">
              {address ? shortAddress(address) : "Wallet"}
            </span>
            <ChevronDownIcon
              size={15}
              style={{
                transform: menuOpen ? "rotate(180deg)" : undefined,
                transition: "transform 0.2s ease",
              }}
            />
          </button>

          {menuOpen && (
            <div className="sw-popover" role="menu">
              <div className="sw-popover-header">
                <div className="sw-popover-label">
                  {address ? "Active CKB Account" : "Wallet Status"}
                </div>
                <div className="sw-popover-addr sw-tabular">
                  {address
                    ? address
                    : walletState === "loading"
                      ? "Connecting to Swiftlet node…"
                      : "No wallet session detected yet."}
                </div>
              </div>

              {address && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    className="sw-popover-item"
                    onClick={handleCopy}
                  >
                    {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span>{copied ? "Address copied" : "Copy CKB address"}</span>
                  </button>
                  <a
                    role="menuitem"
                    href={explorerAddressUrl(address)}
                    target="_blank"
                    rel="noreferrer"
                    className="sw-popover-item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <ExternalArrowIcon size={15} />
                    <span>View on Pudge Explorer</span>
                  </a>
                </>
              )}

              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  onRefresh();
                  setMenuOpen(false);
                }}
              >
                <RefreshIcon size={15} />
                <span>Sync Fiber balance</span>
              </button>

              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  onOpenContacts();
                  setMenuOpen(false);
                }}
              >
                <ContactsIcon size={15} />
                <span>Address book</span>
              </button>

              <Link
                role="menuitem"
                href="/guide"
                className="sw-popover-item"
                onClick={() => setMenuOpen(false)}
              >
                <ShieldCheckIcon size={15} />
                <span>60s verification guide</span>
              </Link>

              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  onOpenSettings();
                  setMenuOpen(false);
                }}
              >
                <SettingsIcon size={15} />
                <span>Settings</span>
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          className="sw-mobile-icon-btn sw-mobile-wallet-trigger"
          aria-label="Open wallet summary and recent activity"
          onClick={onOpenRightDrawer}
        >
          <WalletIcon size={18} />
        </button>
      </div>
    </header>
  );
}
