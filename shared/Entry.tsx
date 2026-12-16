"use client";

import { Facade } from "./Facade";
import { useEffect, useRef, useState, type ReactNode } from "react";

export type Mode = "demo" | "personal";
type Select = (mode: Mode | "choose") => void;
export const modeKey = "swiftlet.mode.v1";

export function Wordmark() {
  return (
    <strong className="sl-word">
      <img src="/Swiftlet/brand/swiftlet.svg" alt="" />
      Swiftlet
    </strong>
  );
}

function Choice({ select }: { select: Select }) {
  return (
    <div className="sl-choice">
      <div className="sl-scene">
        <Wordmark />
        <div className="sl-pavilion">
          <img alt="" src="/Swiftlet/onboarding/pavilion.webp" />
          <Facade />
        </div>
        <svg
          viewBox="0 0 600 120"
          aria-hidden="true"
          preserveAspectRatio="none"
        >
          {Array.from({ length: 14 }, (_, i) => (
            <path
              key={i}
              d={`M-10 ${20 + i * 4} C100 105 147 ${115 - i * 6} 300 63 S450 ${i * 7} 610 ${87 - i * 4}`}
            />
          ))}
        </svg>
      </div>
      <div className="sl-options">
        <small>Pudge Testnet</small>
        <h1>Welcome to Swiftlet</h1>
        <p>Choose how to get started. You can switch anytime.</p>
        <button className="sl-option" onClick={() => select("demo")}>
          <img src="/Swiftlet/landing/claim-link.webp" alt="" />
          <span>
            <b>Try the demo</b>
            <span>
              Use shared test CKB for Fiber payments and claim links. No wallet
              needed.
            </span>
          </span>
          <strong>→</strong>
        </button>
        <button className="sl-option" onClick={() => select("personal")}>
          <img src="/Swiftlet/landing/send-contact.webp" alt="" />
          <span>
            <b>Personal wallet</b>
            <span>
              Connect to send CKB on-chain, or view a testnet address without
              signing.
            </span>
          </span>
          <strong>→</strong>
        </button>
        <p className="sl-note">Testnet CKB has no monetary value.</p>
      </div>
    </div>
  );
}

const steps = {
  demo: [
    [
      "Ask Swiftlet",
      "Describe a payment in chat, or choose a quick action. Demo funds are shared.",
    ],
    [
      "Review before sending",
      "Check the recipient, amount and route. Only confirm if all three are correct.",
    ],
    [
      "Follow your payment",
      "Open Links for pending claims and Activity for payment results and proofs.",
    ],
  ],
  personal: [
    [
      "Choose your address",
      "Connect a Pudge wallet to sign, or paste a public address for a read-only view.",
    ],
    [
      "Get test CKB",
      "If your balance is low, copy your address, visit the faucet and refresh after the deposit.",
    ],
    [
      "Review and sign",
      "Review the destination and fee on the web. Your wallet authorizes each transfer. Track it in Explorer.",
    ],
  ],
};

function Tour({ mode, done }: { mode: Mode; done: () => void }) {
  const [index, go] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  const [title, body] = steps[mode][index];
  return (
    <dialog
      className="sl-tour"
      ref={dialog}
      onCancel={done}
      aria-labelledby="sl-title"
    >
      <small>
        {mode === "demo" ? "Demo Vault" : "Personal wallet"} · {index + 1} of 3
      </small>
      <div key={index} aria-live="polite">
        <h2 id="sl-title">{title}</h2>
        <p>{body}</p>
      </div>
      <section>
        <button onClick={done}>Skip tour</button>
        <button
          className="sl-action"
          onClick={() => (index === 2 ? done() : go(index + 1))}
        >
          {index === 2 ? "Get started" : "Next →"}
        </button>
      </section>
    </dialog>
  );
}

export function Entry({
  demo,
  personal,
  intro,
  panel = false,
  extension = false,
}: {
  demo: (select: Select) => ReactNode;
  personal: (select: Select) => ReactNode;
  intro?: (start: () => void) => ReactNode;
  panel?: boolean;
  extension?: boolean;
}) {
  const [mode, setMode] = useState<Mode | "intro" | "choose" | null>(null);
  const [tour, show] = useState(false);
  function select(next: Mode | "choose") {
    localStorage.setItem(modeKey, next);
    setMode(next);
    show(next !== "choose" && !localStorage.getItem("swiftlet.tour." + next));
  }
  useEffect(() => {
    const sync = () => {
      const saved = localStorage.getItem(modeKey);
      if (!extension && location.hash.startsWith("#personal/")) {
        setMode("personal");
        show(false);
        return;
      }
      setMode(
        saved === "demo" || saved === "personal"
          ? saved
          : !saved && intro
            ? "intro"
            : "choose",
      );
      show(false);
    };
    sync();
    function changed(e: StorageEvent) {
      if (e.key === modeKey) sync();
    }
    addEventListener("storage", changed);
    return () => removeEventListener("storage", changed);
  }, []);
  if (!mode) return null;
  if (mode === "intro") return intro?.(() => select("choose"));
  if (mode === "choose")
    return (
      <main
        className={`sl-shell ${extension ? "sl-extension" : ""} ${panel ? "panel" : ""}`}
      >
        <Choice select={select} />
      </main>
    );
  return (
    <>
      {mode === "demo" ? demo(select) : personal(select)}
      {tour && (
        <Tour
          key={mode}
          mode={mode}
          done={() => {
            localStorage.setItem("swiftlet.tour." + mode, "done");
            show(false);
          }}
        />
      )}
    </>
  );
}
