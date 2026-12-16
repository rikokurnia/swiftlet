"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt } from "../Receipt";
import { fetchWalletStatus } from "../app/_lib/api";
import type { WalletStatus } from "../app/_lib/types";
export default function Guide() {
  const [wallet, set] = useState<WalletStatus>();
  const [error, warn] = useState(false);
  useEffect(() => {
    const sync = () =>
      fetchWalletStatus()
        .then((w) => {
          set(w);
          warn(false);
        })
        .catch(() => warn(true));
    void sync();
    const interval = setInterval(sync, 15000);
    return () => clearInterval(interval);
  }, []);
  return (
    <Receipt>
      <small>LIVE VERIFICATION · 60 SECONDS</small>
      <h1>Follow the CKB</h1>
      <p aria-live="polite">
        {error
          ? "Cannot reach the vault"
          : wallet
            ? "Fiber v" +
              wallet.node_info?.version +
              " · " +
              Number(wallet.available_balance_ckb) +
              " CKB available"
            : "Checking the channel…"}
      </p>
      {wallet?.funding_tx_url ? (
        <a href={wallet.funding_tx_url} target="_blank" rel="noreferrer">
          View channel funding on Pudge ↗
        </a>
      ) : (
        <p>Waiting for a ready channel.</p>
      )}
      <ol>
        <li>
          Ask Swiftlet to “Create a 100 CKB claim link for Alex and a 1 CKB link
          for Mei.” Review both amounts and confirm.
        </li>
        <li>
          Open Alex’s link. Check that the invoice shows Received. Claim to a
          Pudge address or use an exact 100 CKB Fiber invoice.
        </li>
        <li>
          Expand Fiber proof to verify the SHA-256 match. For L1, follow the
          transaction to Pudge Explorer.
        </li>
        <li>
          In Links, refund Mei’s hold. Open the link again to check the sender’s
          Failed status and measured refund time.
        </li>
      </ol>
      <Link href="/app" className="action">
        Open chat →
      </Link>
      {wallet?.claims.map((c) => (
        <p key={c.id}>
          <Link href={"/claim/" + c.id}>
            {c.recipient_label} · {c.status} ↗
          </Link>
        </p>
      ))}
    </Receipt>
  );
}
