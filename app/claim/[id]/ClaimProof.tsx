import { useEffect, useState } from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  ShieldCheckIcon,
} from "../../app/_components/Icons";
import type { ClaimRecord } from "../../app/_lib/types";

export type Claim = ClaimRecord & {
  invoice_status?: string;
  payment_status?: string;
  refund_ms?: number;
};

function ProofValue({ label, value }: { label: string; value: string }) {
  const [message, report] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => report(""), 2200);
    return () => clearTimeout(timer);
  }, [message]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      report("Copied");
    } catch {
      report("Select the text to copy");
    }
  }
  return (
    <div className="claim-value">
      <div>
        {label}
        <button type="button" aria-label={"Copy " + label} onClick={copy}>
          <span role="status">{message}</span>
          {message === "Copied" ? <CheckIcon /> : <CopyIcon />}
        </button>
      </div>
      <code>{value}</code>
    </div>
  );
}

export function ClaimProof({ row }: { row: Claim }) {
  const [proof, verify] = useState("");
  const { preimage, payment_hash } = row;
  useEffect(() => {
    if (!preimage) return;
    let live = true;
    async function digest(value: string) {
      if (!/^0x[\da-f]{64}$/i.test(value)) return "invalid";
      const bytes = Uint8Array.from(value.slice(2).match(/../g)!, (hex) =>
        parseInt(hex, 16),
      );
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      return (
        "0x" +
        Array.from(new Uint8Array(hash), (b) =>
          b.toString(16).padStart(2, "0"),
        ).join("")
      );
    }
    void digest(preimage)
      .catch(() => "invalid")
      .then((hash) => {
        if (live) verify(hash);
      });
    return () => {
      live = false;
    };
  }, [preimage]);
  const verified = proof && proof === payment_hash?.toLowerCase();
  if (
    !payment_hash &&
    !row.settlement_tx_hash &&
    !preimage &&
    row.refund_ms == null
  )
    return null;
  return (
    <details className="claim-proof" open={!!preimage}>
      <summary>
        <ShieldCheckIcon size={18} /> Fiber proof <ChevronDownIcon size={16} />
      </summary>
      <div className="claim-evidence">
        {row.invoice_status && row.payment_status && (
          <p>
            Invoice {row.invoice_status} · Payment {row.payment_status}
          </p>
        )}
        {row.refund_ms != null && <p>Refund confirmed in {row.refund_ms} ms</p>}
        {payment_hash && (
          <ProofValue label="Payment hash" value={payment_hash} />
        )}
        {row.settlement_tx_hash && (
          <ProofValue label="Payout hash" value={row.settlement_tx_hash} />
        )}
        {preimage && (
          <>
            <ProofValue label="Preimage" value={preimage} />
            <strong role="status" data-verified={!!verified}>
              {verified && <CheckIcon size={16} />}
              {!proof
                ? "Computing SHA-256…"
                : verified
                  ? "SHA-256 matches payment hash"
                  : proof === "invalid"
                    ? "Could not verify the proof"
                    : "Hash mismatch"}
            </strong>
          </>
        )}
      </div>
    </details>
  );
}
