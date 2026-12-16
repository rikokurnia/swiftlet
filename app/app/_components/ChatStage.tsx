"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type {
  ChatMessage,
  ChatSession,
  ReviewPayload,
  WalletStatus,
  WaveMood,
} from "../_lib/types";
import { ConfirmationCard } from "./ConfirmationCard";
import { FiberWave } from "./FiberWave";
import {
  ArrowUpIcon,
  ChevronDownIcon,
  ContactsIcon,
  DotsIcon,
  FileInvoiceIcon,
  LinkIcon,
  PlusIcon,
  ShieldCheckIcon,
  SpinnerIcon,
  TrashIcon,
} from "./Icons";
import { ResultCard } from "./ResultCard";
import { Wallet3D } from "./Wallet3D";

interface ChatStageProps {
  session: ChatSession;
  composerText: string;
  onComposerChange: (text: string) => void;
  onSendMessage: (text?: string) => void;
  onConfirmReview: (messageId: string, review: ReviewPayload) => void;
  onCancelReview: (messageId: string) => void;
  onUpdateReview: (messageId: string, review: ReviewPayload) => void;
  onCancelClaim: (claimId: string) => Promise<void>;
  onCopy: (text: string, label?: string) => void;
  onOpenContacts: () => void;
  onNewChat: () => void;
  onRenameSession: (title: string) => void;
  onClearSession: () => void;
  onNotify: (message: string) => void;
  processingState: { active: boolean; title: string; subtitle: string };
  wallet: WalletStatus | null;
  walletLoading: boolean;
  hideBalance: boolean;
  calmMotion: boolean;
  waveMood: WaveMood;
  onToggleHide: () => void;
  onRefreshWallet: () => void;
  onOpenSettings: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
}

const QUICK_ACTIONS = [
  {
    id: "invoice",
    label: "Pay invoices",
    hint: "Fiber ~60ms",
    art: "/Swiftlet/landing/pay-invoice.webp",
    template: "Pay this Fiber invoice: ",
  },
  {
    id: "contact",
    label: "Send to a contact",
    hint: "Keysend or L1",
    art: "/Swiftlet/landing/send-contact.webp",
    template: "Send 50 CKB to ",
  },
  {
    id: "claim",
    label: "Share claim link",
    hint: "Offline-ready",
    art: "/Swiftlet/landing/claim-link.webp",
    template: "Create a 100 CKB claim link for ",
  },
] as const;

const STARTER_CHIPS = [
  "Check my available Fiber balance",
  "Show my active claim links",
  "Create a 50 CKB claim link, 24h expiry",
];

export function ChatStage({
  session,
  composerText,
  onComposerChange,
  onSendMessage,
  onConfirmReview,
  onCancelReview,
  onUpdateReview,
  onCancelClaim,
  onCopy,
  onOpenContacts,
  onNewChat,
  onRenameSession,
  onClearSession,
  onNotify,
  processingState,
  wallet,
  walletLoading,
  hideBalance,
  calmMotion,
  waveMood,
  onToggleHide,
  onRefreshWallet,
  onOpenSettings,
  inputRef,
}: ChatStageProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [titleDraft, setTitleDraft] = useState(session.title);
  const [scrolledUp, setScrolledUp] = useState(false);
  const [topFade, setTopFade] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const invoiceFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitleDraft(session.title);
    setRenaming(false);
  }, [session.id, session.title]);

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  // Smooth auto-scroll on new messages or processing state
  useEffect(() => {
    const el = streamRef.current;
    if (!el || scrolledUp) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [session.messages.length, processingState.active, scrolledUp]);

  function handleStreamScroll() {
    const el = streamRef.current;
    if (!el) return;
    setTopFade(el.scrollTop > 12);
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setScrolledUp(distanceFromBottom > 120);
  }

  function scrollToLatest() {
    const el = streamRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setScrolledUp(false);
  }

  function handleQuickCardClick(actionId: string, template: string) {
    if (actionId === "contact") {
      onComposerChange(template);
      onOpenContacts();
      return;
    }
    onComposerChange(template);
    inputRef.current?.focus();
  }

  function handleCardSpotlight(e: React.PointerEvent<HTMLButtonElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - rect.top}px`);
  }

  async function handleInvoiceUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > 8192) {
      onNotify("Choose an invoice text file under 8 KB.");
      return;
    }
    try {
      const content = (await file.text()).trim();
      if (!/^fibt[0-9]*1[a-z0-9]+$/i.test(content)) {
        onNotify("Expected a valid Fiber Pudge testnet invoice (fibt1...).");
        return;
      }
      onComposerChange(`Pay this Fiber invoice: ${content}`);
      inputRef.current?.focus();
      onNotify("Fiber invoice loaded into composer.");
    } catch {
      onNotify("Unable to read invoice file.");
    }
  }

  function submitRename(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = titleDraft.trim();
    if (cleaned) onRenameSession(cleaned);
    setRenaming(false);
  }

  const isEmpty = session.messages.length === 0 && !processingState.active;

  return (
    <main className="sw-center" aria-label="AI payment conversation">
      {/* Compact collapsible wallet bar on tablet & mobile */}
      <div className="sw-mobile-wallet-slot">
        <Wallet3D
          wallet={wallet}
          loading={walletLoading}
          hideBalance={hideBalance}
          onToggleHide={onToggleHide}
          onCopyAddress={(addr) => onCopy(addr, "CKB address copied")}
          onRefresh={onRefreshWallet}
          onOpenSettings={onOpenSettings}
          compactMode={!isEmpty}
        />
      </div>

      {/* Conversation Header */}
      <div className="sw-stage-header" data-empty={isEmpty}>
        {renaming ? (
          <form onSubmit={submitRename} style={{ display: "flex", gap: "8px", flex: 1 }}>
            <input
              className="sw-input"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              maxLength={60}
              autoFocus
              aria-label="Rename conversation"
            />
            <button type="submit" className="sw-btn-mini">
              Save
            </button>
          </form>
        ) : (
          <h1 className="sw-stage-title">{session.title}</h1>
        )}

        <div className="sw-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="sw-icon-ghost"
            aria-label="Conversation options"
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <DotsIcon size={20} />
          </button>

          {menuOpen && (
            <div className="sw-popover" role="menu">
              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  onNewChat();
                  setMenuOpen(false);
                }}
              >
                <PlusIcon size={15} />
                <span>Start new chat</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  setRenaming(true);
                  setMenuOpen(false);
                }}
              >
                <FileInvoiceIcon size={15} />
                <span>Rename conversation</span>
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
                <span>Manage contacts</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="sw-popover-item"
                onClick={() => {
                  invoiceFileRef.current?.click();
                  setMenuOpen(false);
                }}
              >
                <FileInvoiceIcon size={15} />
                <span>Import invoice (.txt)</span>
              </button>
              <Link
                role="menuitem"
                href="/guide"
                className="sw-popover-item"
                onClick={() => setMenuOpen(false)}
              >
                <ShieldCheckIcon size={15} />
                <span>Judge verification guide</span>
              </Link>
              {session.messages.length > 0 && (
                <button
                  type="button"
                  role="menuitem"
                  className="sw-popover-item"
                  data-danger="true"
                  onClick={() => {
                    onClearSession();
                    setMenuOpen(false);
                  }}
                >
                  <TrashIcon size={15} />
                  <span>Clear this conversation</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable Conversation Stream */}
      <div className="sw-stream-wrap">
        <div
          ref={streamRef}
          className="sw-stream"
          data-top-fade={topFade}
          onScroll={handleStreamScroll}
        >
          {isEmpty ? (
            <div className="sw-welcome">
              <div className="sw-welcome-wave">
                <FiberWave mode="ambient" mood={waveMood} calm={calmMotion} />
              </div>
              <h2 className="sw-welcome-title">How can I help you pay?</h2>
              <p className="sw-welcome-sub">
                Type in any language to pay Fiber invoices, send CKB to saved
                contacts, or lock async claim links. Every transfer requires your
                explicit confirmation.
              </p>

              <div className="sw-quick-grid">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    className="sw-quick-card"
                    onPointerMove={handleCardSpotlight}
                    onClick={() =>
                      handleQuickCardClick(action.id, action.template)
                    }
                  >
                    <Image
                      src={action.art}
                      alt=""
                      width={72}
                      height={72}
                      unoptimized
                      className="sw-quick-art"
                    />
                    <span className="sw-quick-label">{action.label}</span>
                    <span className="sw-quick-hint">{action.hint}</span>
                  </button>
                ))}
              </div>

              <div className="sw-prompt-chips">
                {STARTER_CHIPS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="sw-prompt-chip"
                    onClick={() => {
                      onComposerChange(prompt);
                      inputRef.current?.focus();
                    }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {session.messages.map((msg: ChatMessage) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="sw-msg-user-row">
                      <div className="sw-user-bubble">{msg.content}</div>
                    </div>
                  );
                }

                if (msg.role === "error") {
                  return (
                    <div key={msg.id} className="sw-msg-ai-block">
                      <div className="sw-error-card" role="alert">
                        <span>{msg.content}</span>
                        {msg.retryPrompt && (
                          <button
                            type="button"
                            className="sw-error-retry"
                            onClick={() => onSendMessage(msg.retryPrompt)}
                          >
                            Retry
                          </button>
                        )}
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="sw-msg-ai-block">
                    <div className="sw-ai-lead">
                      <div className="sw-ai-emblem">
                        <FiberWave mode="emblem" calm={calmMotion} />
                      </div>
                      <p className="sw-ai-text">{msg.content}</p>
                    </div>

                    {msg.review && (
                      <ConfirmationCard
                        review={msg.review}
                        status={msg.reviewStatus ?? "pending"}
                        onConfirm={(updated) => onConfirmReview(msg.id, updated)}
                        onCancel={() => onCancelReview(msg.id)}
                        onUpdateReview={(updated) => onUpdateReview(msg.id, updated)}
                      />
                    )}

                    {msg.result && (
                      <ResultCard
                        result={msg.result}
                        onCopy={onCopy}
                        onCancelClaim={onCancelClaim}
                      />
                    )}
                  </div>
                );
              })}

              {processingState.active && (
                <div className="sw-processing-stage" role="status" aria-live="polite">
                  <div className="sw-processing-canvas">
                    <FiberWave
                      mode="processing"
                      mood="processing"
                      calm={calmMotion}
                    />
                  </div>
                  <p className="sw-processing-title">{processingState.title}</p>
                  {processingState.subtitle && (
                    <p className="sw-processing-sub">{processingState.subtitle}</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {scrolledUp && (
          <button
            type="button"
            className="sw-jump-latest"
            onClick={scrollToLatest}
          >
            <span>Latest</span>
            <ChevronDownIcon size={14} />
          </button>
        )}
      </div>

      {/* Glowing Capsule Composer Bar */}
      <div className="sw-composer-wrap">
        <input
          ref={invoiceFileRef}
          type="file"
          hidden
          accept="text/plain,.txt"
          onChange={handleInvoiceUpload}
        />

        <form
          className="sw-composer"
          onSubmit={(e) => {
            e.preventDefault();
            onSendMessage();
          }}
        >
          <button
            type="button"
            className="sw-composer-tool"
            aria-label="Open saved contacts"
            title="Pick or add a saved contact"
            disabled={processingState.active}
            onClick={onOpenContacts}
          >
            <ContactsIcon size={19} />
          </button>

          <span className="sw-composer-sep" aria-hidden="true" />

          <button
            type="button"
            className="sw-composer-tool"
            aria-label="Create async claim link or attach Fiber invoice"
            title="Start a claim link (Shift+click to import .txt invoice)"
            disabled={processingState.active}
            onClick={(e) => {
              if (e.shiftKey) {
                invoiceFileRef.current?.click();
                return;
              }
              onComposerChange(
                composerText.trim()
                  ? `${composerText.trim()} as a claim link with 24h expiry`
                  : "Create a claim link for "
              );
              inputRef.current?.focus();
            }}
          >
            <LinkIcon size={18} />
          </button>

          <span className="sw-composer-sep" aria-hidden="true" />

          <input
            ref={inputRef}
            type="text"
            className="sw-composer-input"
            placeholder="Ask Swiftlet in any language"
            aria-label="Ask Swiftlet in any language"
            value={composerText}
            onChange={(e) => onComposerChange(e.target.value)}
            maxLength={4096}
            disabled={processingState.active}
          />

          <button
            type="submit"
            className="sw-composer-send"
            aria-label="Send message"
            disabled={processingState.active || !composerText.trim()}
          >
            {processingState.active ? (
              <SpinnerIcon size={19} />
            ) : (
              <ArrowUpIcon size={20} />
            )}
          </button>
        </form>
      </div>
    </main>
  );
}
