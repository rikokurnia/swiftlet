"use client";
import { ccc } from "@ckb-ccc/connector-react";
import { createPortal } from "react-dom";
import { useEffect, useState } from "react";

export type WalletProps = { onAddress?: (value: string) => void };
function Badge({ onAddress }: WalletProps) {
  const { open, disconnect } = ccc.useCcc();
  const signer = ccc.useSigner();
  const [address, set] = useState("");
  const [error, warn] = useState(false);
  useEffect(() => {
    let live = true;
    set("");
    warn(false);
    if (signer)
      void signer
        .getRecommendedAddress()
        .then((a) => {
          if (!live) return;
          if (!a.startsWith("ckt1")) return warn(true);
          set(a);
          onAddress?.(a);
        })
        .catch(() => {
          if (live) warn(true);
        });
    return () => {
      live = false;
    };
  }, [signer, onAddress]);
  return (
    <button
      type="button"
      title={signer ? "Disconnect " + address : "Connect a Pudge wallet"}
      style={{
        background: "#0674e7",
        color: "white",
        borderRadius: 22,
        padding: "9px 13px",
        fontSize: 13,
        fontWeight: 650,
        cursor: "pointer",
        whiteSpace: "nowrap",
      }}
      onClick={() => {
        if (signer) {
          onAddress?.("");
          void disconnect();
        } else open();
      }}
    >
      {error
        ? "Disconnect · use Pudge"
        : address
          ? address.slice(0, 7) + "…" + address.slice(-4) + " ×"
          : signer
            ? "Connecting…"
            : "Connect wallet"}
    </button>
  );
}
export default function Connector(props: WalletProps) {
  const [anchor, setAnchor] = useState<HTMLSpanElement | null>(null);
  return (
    <>
      <span ref={setAnchor} />
      {anchor &&
        createPortal(
          <ccc.Provider>
            {createPortal(<Badge {...props} />, anchor)}
          </ccc.Provider>,
          document.body,
        )}
    </>
  );
}
