"use client";
import { useState } from "react";
import { Receipt } from "../Receipt";
import WalletButton from "../WalletButton";

declare const chrome: {
  runtime: {
    sendMessage: (id: string, data: unknown) => Promise<{ ok: boolean }>;
  };
};
export default function Connect() {
  const [address, set] = useState(""),
    [message, tell] = useState("");
  async function share() {
    const [id, nonce] = location.hash.slice(1).split("/");
    try {
      if (!/^[a-p]{32}$/.test(id)) throw Error();
      const reply = await chrome.runtime.sendMessage(id, { nonce, address });
      if (!reply?.ok) throw Error();
      tell("Address saved. You can return to Swiftlet.");
    } catch {
      tell("Connection expired. Open Connect wallet in the extension again.");
    }
  }
  return (
    <Receipt>
      <small>CHROME EXTENSION</small>
      <h1>Connect your wallet</h1>
      <p>Choose a wallet to share its public Pudge address with Swiftlet.</p>
      <WalletButton onAddress={set} />
      {address && (
        <>
          <code>{address}</code>
          <button className="action" onClick={share}>
            Share address with extension
          </button>
        </>
      )}
      <p role="status">{message}</p>
    </Receipt>
  );
}
