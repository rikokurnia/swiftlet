"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelClaimById,
  createContact,
  deleteContact,
  executeReviewAction,
  fetchContacts,
  fetchWalletStatus,
  sendAgentMessage,
  SwiftletApiError,
} from "../_lib/api";
import { validateReviewCard } from "../_lib/review";
import {
  clearStoredSessions,
  createEmptySession,
  deriveChatTitle,
  loadPreferences,
  loadSessions,
  savePreferences,
  saveSessions,
} from "../_lib/storage";
import type {
  ActivityRecord,
  ChatMessage,
  ChatSession,
  ClaimRecord,
  Contact,
  DashboardTab,
  ReviewPayload,
  StoredPreferences,
  WalletStatus,
  WaveMood,
} from "../_lib/types";
import { ActivityView } from "./ActivityView";
import { ChatStage } from "./ChatStage";
import { ContactsModal } from "./ContactsModal";
import { CheckIcon, CloseIcon } from "./Icons";
import { LeftSidebar, MobileBottomDock } from "./LeftSidebar";
import { LinksView } from "./LinksView";
import { RightRail } from "./RightRail";
import { SettingsModal } from "./SettingsModal";
import { TopBar } from "./TopBar";

function makeId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function summarizePromptForProcessing(prompt: string): string {
  const amountMatch = prompt.match(/(\d+(?:[.,]\d+)?)\s*ckb/i);
  const toMatch = prompt.match(/(?:to|ke|for|untuk)\s+([A-Za-z0-9_.-]+(?:\s+[A-Za-z0-9_.-]+)?)/i);
  if (amountMatch && toMatch) {
    const cleanTarget = toMatch[1].replace(/[.,!?]+$/, "");
    return `${cleanTarget} · ${amountMatch[1]} CKB`;
  }
  if (amountMatch) {
    return `${amountMatch[1]} CKB · Verifying Fiber liquidity`;
  }
  if (/fibt[0-9]*1[a-z0-9]+/i.test(prompt)) {
    return "Decoding Fiber invoice route";
  }
  return "Analyzing payment intent in any language";
}

export function DashboardClient({switchMode}:{switchMode:()=>void}) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("Chat");
  const [wallet, setWallet] = useState<WalletStatus | null>(null);
  const [walletState, setWalletState] = useState<"loading" | "online" | "offline">("loading");
  const [walletError, setWalletError] = useState<string | null>(null);

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>(() => [createEmptySession()]);
  const [activeSessionId, setActiveSessionId] = useState<string>("");
  const [hydrated, setHydrated] = useState(false);

  const [composerText, setComposerText] = useState("");
  const [processingState, setProcessingState] = useState({
    active: false,
    title: "Checking payment route...",
    subtitle: "",
  });
  const [waveMood, setWaveMood] = useState<WaveMood>("idle");

  const [prefs, setPrefs] = useState<StoredPreferences>({
    hideBalance: false,
    calmMotion: false,
  });

  const [contactsOpen, setContactsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

  const [focusedClaimId, setFocusedClaimId] = useState<string | null>(null);
  const [focusedActivityId, setFocusedActivityId] = useState<string | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const successTimerRef = useRef<number | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2800);
  }, []);

  const flashSuccessWave = useCallback(() => {
    setWaveMood("success");
    if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    successTimerRef.current = window.setTimeout(() => setWaveMood("idle"), 2400);
  }, []);

  // Hydrate persisted sessions & user preferences on client mount
  useEffect(() => {
    const savedPrefs = loadPreferences();
    setPrefs(savedPrefs);

    const savedSessions = loadSessions();
    if (savedSessions.length > 0) {
      setSessions(savedSessions);
      setActiveSessionId(savedSessions[0].id);
    } else {
      const fresh = createEmptySession();
      setSessions([fresh]);
      setActiveSessionId(fresh.id);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveSessions(sessions);
  }, [sessions, hydrated]);

  const refreshWallet = useCallback(async (silent = false) => {
    if (!silent) setWalletState("loading");
    try {
      const data = await fetchWalletStatus();
      setWallet(data);
      setWalletState("online");
      setWalletError(null);
    } catch (error) {
      const msg =
        error instanceof SwiftletApiError
          ? error.message
          : "Unable to connect to the Swiftlet testnet node.";
      setWalletState("offline");
      setWalletError(msg);
    }
  }, []);

  const refreshContacts = useCallback(async () => {
    setContactsLoading(true);
    try {
      const list = await fetchContacts();
      setContacts(list);
    } catch {
      // Contacts endpoint may not be mounted yet; keep clean empty state
    } finally {
      setContactsLoading(false);
    }
  }, []);

  // Initial fetch + gentle visibility-aware polling
  useEffect(() => {
    void refreshWallet();
    void refreshContacts();

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void refreshWallet(true);
      }
    }, 20_000);

    return () => {
      window.clearInterval(interval);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (successTimerRef.current) window.clearTimeout(successTimerRef.current);
    };
  }, [refreshWallet, refreshContacts]);

  // Cmd/Ctrl+K shortcut for New chat
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const fresh = createEmptySession();
        setSessions((prev) => [fresh, ...prev.filter((s) => s.messages.length > 0)]);
        setActiveSessionId(fresh.id);
        setActiveTab("Chat");
        window.setTimeout(() => composerInputRef.current?.focus(), 40);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const activeSession =
    sessions.find((s) => s.id === activeSessionId) ?? sessions[0];

  function updateSession(
    sessionId: string,
    updater: (session: ChatSession) => ChatSession
  ) {
    setSessions((prev) =>
      prev.map((session) => (session.id === sessionId ? updater(session) : session))
    );
  }

  function handleUpdatePrefs(patch: Partial<StoredPreferences>) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }

  async function handleCopy(text: string, label = "Copied to clipboard") {
    try {
      await navigator.clipboard.writeText(text);
      notify(label);
    } catch {
      notify("Unable to access clipboard in this browser.");
    }
  }

  function handleNewChat() {
    const existingEmpty = sessions.find((s) => s.messages.length === 0);
    if (existingEmpty) {
      setActiveSessionId(existingEmpty.id);
    } else {
      const fresh = createEmptySession();
      setSessions((prev) => [fresh, ...prev]);
      setActiveSessionId(fresh.id);
    }
    setActiveTab("Chat");
    setLeftDrawerOpen(false);
    window.setTimeout(() => composerInputRef.current?.focus(), 40);
  }

  function handleSelectSession(id: string) {
    setActiveSessionId(id);
    setActiveTab("Chat");
    setLeftDrawerOpen(false);
  }

  function handleDeleteSession(id: string) {
    setSessions((prev) => {
      const remaining = prev.filter((s) => s.id !== id);
      if (remaining.length === 0) {
        const fresh = createEmptySession();
        setActiveSessionId(fresh.id);
        return [fresh];
      }
      if (activeSessionId === id) {
        setActiveSessionId(remaining[0].id);
      }
      return remaining;
    });
  }

  function handleClearCurrentSession() {
    if (!activeSession) return;
    updateSession(activeSession.id, (s) => ({
      ...s,
      title: "New chat",
      messages: [],
      updatedAt: new Date().toISOString(),
    }));
  }

  function handleClearAllChats() {
    clearStoredSessions();
    const fresh = createEmptySession();
    setSessions([fresh]);
    setActiveSessionId(fresh.id);
    notify("Local chat history cleared.");
  }

  async function handleSendMessage(overridePrompt?: string) {
    const text = (overridePrompt ?? composerText).trim();
    if (!text || processingState.active || !activeSession) return;

    const targetSessionId = activeSession.id;
    const isFirstMessage = activeSession.messages.length === 0;
    const userMsg: ChatMessage = {
      id: makeId("user"),
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const historyForApi = activeSession.messages
      .filter((m): m is ChatMessage & { role: "user" | "assistant" } =>
        m.role === "user" || m.role === "assistant"
      )
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    updateSession(targetSessionId, (s) => ({
      ...s,
      title: isFirstMessage ? deriveChatTitle(text) : s.title,
      updatedAt: userMsg.createdAt,
      messages: [...s.messages, userMsg],
    }));

    if (!overridePrompt) setComposerText("");
    setActiveTab("Chat");
    setWaveMood("processing");
    setProcessingState({
      active: true,
      title: "Checking payment route...",
      subtitle: summarizePromptForProcessing(text),
    });

    try {
      const response = await sendAgentMessage({
        message: text,
        session_id: targetSessionId,
        history: historyForApi,
      });

      let validatedReview: ReviewPayload | undefined;
      let validationNotice = "";
      if (response.confirmation_card) {
        try {
          validatedReview = validateReviewCard(response.confirmation_card);
        } catch (err) {
          validationNotice =
            err instanceof Error
              ? ` (${err.message})`
              : " (Payment details could not be verified.)";
        }
      }

      const aiMsg: ChatMessage = {
        id: makeId("ai"),
        role: "assistant",
        content: `${response.reply}${validationNotice}`,
        createdAt: new Date().toISOString(),
        review: validatedReview,
        reviewStatus: validatedReview ? "pending" : undefined,
      };

      updateSession(targetSessionId, (s) => ({
        ...s,
        title: response.title?.trim() || s.title,
        updatedAt: aiMsg.createdAt,
        messages: [...s.messages, aiMsg],
      }));
      setWaveMood("idle");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Swiftlet could not process your request right now.";
      const errMsg: ChatMessage = {
        id: makeId("err"),
        role: "error",
        content: message,
        createdAt: new Date().toISOString(),
        retryPrompt: text,
      };
      updateSession(targetSessionId, (s) => ({
        ...s,
        updatedAt: errMsg.createdAt,
        messages: [...s.messages, errMsg],
      }));
      setWaveMood("idle");
    } finally {
      setProcessingState({ active: false, title: "", subtitle: "" });
    }
  }

  function handleUpdateReview(messageId: string, updatedReview: ReviewPayload) {
    if (!activeSession) return;
    updateSession(activeSession.id, (s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === messageId ? { ...m, review: updatedReview } : m
      ),
    }));
    notify("Review details updated.");
  }

  function handleCancelReview(messageId: string) {
    if (!activeSession) return;
    updateSession(activeSession.id, (s) => ({
      ...s,
      updatedAt: new Date().toISOString(),
      messages: [
        ...s.messages.map((m) =>
          m.id === messageId ? { ...m, reviewStatus: "cancelled" as const } : m
        ),
        {
          id: makeId("ai"),
          role: "assistant",
          content: "Payment cancelled. No funds were locked or moved.",
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }

  async function handleConfirmReview(messageId: string, review: ReviewPayload) {
    if (!activeSession) return;
    const sessionId = activeSession.id;

    updateSession(sessionId, (s) => ({
      ...s,
      messages: s.messages.map((m) =>
        m.id === messageId
          ? { ...m, review, reviewStatus: "executing" as const }
          : m
      ),
    }));

    setWaveMood("processing");
    setProcessingState({
      active: true,
      title:
        review.kind === "lock"
          ? "Locking Fiber hold invoice..."
          : review.kind === "refund"
            ? "Releasing 0s hold refund..."
            : "Settling Fiber payment...",
      subtitle:
        review.items.length > 1
          ? `${review.items.length} recipients · ${review.totalFormatted} CKB`
          : `${review.items[0].recipient_label} · ${review.totalFormatted} CKB`,
    });

    try {
      const result = await executeReviewAction(review);
      updateSession(sessionId, (s) => ({
        ...s,
        updatedAt: new Date().toISOString(),
        messages: [
          ...s.messages.map((m) =>
            m.id === messageId
              ? { ...m, review, reviewStatus: "confirmed" as const }
              : m
          ),
          {
            id: makeId("res"),
            role: "assistant",
            content:
              review.kind === "lock"
                ? "Hold invoice locked. Share this claim link in any chat."
                : review.kind === "refund"
                  ? "Hold invoice cancelled and refunded to your Fiber channel."
                  : "Payment settled on Nervos CKB Pudge Testnet.",
            createdAt: new Date().toISOString(),
            result,
          },
        ],
      }));
      flashSuccessWave();
      notify(result.summary);
      void refreshWallet(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Execution failed. No funds were confirmed.";
      updateSession(sessionId, (s) => ({
        ...s,
        updatedAt: new Date().toISOString(),
        messages: [
          ...s.messages.map((m) =>
            m.id === messageId
              ? { ...m, reviewStatus: "pending" as const }
              : m
          ),
          {
            id: makeId("err"),
            role: "error",
            content: message,
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      setWaveMood("idle");
      notify(message);
    } finally {
      setProcessingState({ active: false, title: "", subtitle: "" });
    }
  }

  async function handleCancelClaim(claimId: string) {
    try {
      await cancelClaimById(claimId);
      flashSuccessWave();
      notify("Claim link cancelled — refund confirmed by Fiber.");
      void refreshWallet(true);
    } catch (error) {
      const msg =
        error instanceof Error ? error.message : "Could not cancel claim link.";
      notify(msg);
      throw error;
    }
  }

  async function handleCreateContact(input: {
    name: string;
    ckb_address?: string;
    fiber_pubkey?: string;
    notes?: string;
  }) {
    const created = await createContact(input);
    setContacts((prev) => [created, ...prev]);
    notify(`Saved ${created.name} to contacts.`);
  }

  async function handleDeleteContact(id: string) {
    await deleteContact(id);
    setContacts((prev) => prev.filter((c) => c.id !== id));
    notify("Contact removed.");
  }

  function handleSelectContactForSend(contact: Contact) {
    setContactsOpen(false);
    setActiveTab("Chat");
    setComposerText((prev) => {
      const trimmed = prev.trim();
      if (trimmed && /to\s*$/i.test(trimmed)) {
        return `${trimmed} ${contact.name}`;
      }
      return `Send 50 CKB to ${contact.name}`;
    });
    window.setTimeout(() => composerInputRef.current?.focus(), 40);
  }

  function handleQuickCreateLink() {
    setActiveTab("Chat");
    setRightDrawerOpen(false);
    setComposerText("Create a 100 CKB claim link for ");
    window.setTimeout(() => composerInputRef.current?.focus(), 40);
  }

  function handleInspectClaim(claim: ClaimRecord) {
    setFocusedClaimId(claim.id);
    setActiveTab("Links");
    setRightDrawerOpen(false);
  }

  function handleInspectActivity(item: ActivityRecord) {
    setFocusedActivityId(item.id);
    setActiveTab("Activity");
    setRightDrawerOpen(false);
  }

  return (
    <div className="swiftlet-dash" data-calm-motion={prefs.calmMotion}>
      <TopBar
        switchMode={()=>processingState.active?notify("Finish the current request before switching."):switchMode()}
        wallet={wallet}
        walletState={walletState}
        onRefresh={() => void refreshWallet()}
        onOpenContacts={() => {
          setContactsOpen(true);
          void refreshContacts();
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenLeftDrawer={() => setLeftDrawerOpen(true)}
        onOpenRightDrawer={() => setRightDrawerOpen(true)}
      />

      <div className="sw-shell">
        <LeftSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => setActiveTab(tab)}
          sessions={sessions}
          activeSessionId={activeSession?.id ?? ""}
          onSelectSession={handleSelectSession}
          onNewChat={handleNewChat}
          onDeleteSession={handleDeleteSession}
          onOpenSettings={() => setSettingsOpen(true)}
          activeLinksCount={wallet?.active_claims?.length ?? 0}
        />

        {activeTab === "Chat" && activeSession && (
          <ChatStage
            session={activeSession}
            composerText={composerText}
            onComposerChange={setComposerText}
            onSendMessage={(txt) => void handleSendMessage(txt)}
            onConfirmReview={(msgId, rev) => void handleConfirmReview(msgId, rev)}
            onCancelReview={handleCancelReview}
            onUpdateReview={handleUpdateReview}
            onCancelClaim={handleCancelClaim}
            onCopy={(txt, lbl) => void handleCopy(txt, lbl)}
            onOpenContacts={() => {
              setContactsOpen(true);
              void refreshContacts();
            }}
            onNewChat={handleNewChat}
            onRenameSession={(title) =>
              updateSession(activeSession.id, (s) => ({ ...s, title }))
            }
            onClearSession={handleClearCurrentSession}
            onNotify={notify}
            processingState={processingState}
            wallet={wallet}
            walletLoading={walletState === "loading"}
            hideBalance={prefs.hideBalance}
            calmMotion={prefs.calmMotion}
            waveMood={waveMood}
            onToggleHide={() =>
              handleUpdatePrefs({ hideBalance: !prefs.hideBalance })
            }
            onRefreshWallet={() => void refreshWallet()}
            onOpenSettings={() => setSettingsOpen(true)}
            inputRef={composerInputRef}
          />
        )}

        {activeTab === "Links" && (
          <LinksView
            claims={wallet?.claims ?? []}
            loading={walletState === "loading"}
            hideBalance={prefs.hideBalance}
            focusedClaimId={focusedClaimId}
            onCopy={(txt, lbl) => void handleCopy(txt, lbl)}
            onCancelClaim={handleCancelClaim}
            onRefresh={() => void refreshWallet()}
            onCreateNew={handleQuickCreateLink}
          />
        )}

        {activeTab === "Activity" && (
          <ActivityView
            items={wallet?.activity ?? []}
            loading={walletState === "loading"}
            hideBalance={prefs.hideBalance}
            focusedActivityId={focusedActivityId}
            onCopy={(txt, lbl) => void handleCopy(txt, lbl)}
            onRefresh={() => void refreshWallet()}
            onStartPayment={() => {
              setActiveTab("Chat");
              window.setTimeout(() => composerInputRef.current?.focus(), 40);
            }}
          />
        )}

        <RightRail
          wallet={wallet}
          loading={walletState === "loading"}
          walletError={walletError}
          hideBalance={prefs.hideBalance}
          calmMotion={prefs.calmMotion}
          waveMood={waveMood}
          onToggleHide={() =>
            handleUpdatePrefs({ hideBalance: !prefs.hideBalance })
          }
          onCopyAddress={(addr) => void handleCopy(addr, "CKB address copied")}
          onRefresh={() => void refreshWallet()}
          onViewAllLinks={() => setActiveTab("Links")}
          onViewAllActivity={() => setActiveTab("Activity")}
          onQuickCreateLink={handleQuickCreateLink}
          onInspectClaim={handleInspectClaim}
          onInspectActivity={handleInspectActivity}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      </div>

      {/* Mobile bottom gliding dock */}
      <MobileBottomDock activeTab={activeTab} onSelectTab={setActiveTab} />

      {/* Mobile Left Drawer (Recent Chats + Navigation + Settings) */}
      {leftDrawerOpen && (
        <div
          className="sw-drawer-backdrop"
          data-side="left"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLeftDrawerOpen(false);
          }}
        >
          <div className="sw-drawer-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
              <strong style={{ fontSize: "16px" }}>Workspace</strong>
              <button
                type="button"
                className="sw-icon-ghost"
                aria-label="Close navigation drawer"
                onClick={() => setLeftDrawerOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <LeftSidebar
              activeTab={activeTab}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                setLeftDrawerOpen(false);
              }}
              sessions={sessions}
              activeSessionId={activeSession?.id ?? ""}
              onSelectSession={handleSelectSession}
              onNewChat={handleNewChat}
              onDeleteSession={handleDeleteSession}
              onOpenSettings={() => {
                setLeftDrawerOpen(false);
                setSettingsOpen(true);
              }}
              activeLinksCount={wallet?.active_claims?.length ?? 0}
              inDrawer
            />
          </div>
        </div>
      )}

      {/* Tablet / Mobile Right Drawer (3D Wallet + Active links + Recent activity) */}
      {rightDrawerOpen && (
        <div
          className="sw-drawer-backdrop"
          data-side="right"
          role="dialog"
          aria-modal="true"
          aria-label="Wallet summary"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRightDrawerOpen(false);
          }}
        >
          <div className="sw-drawer-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
              <strong style={{ fontSize: "16px" }}>CKB Fiber Wallet</strong>
              <button
                type="button"
                className="sw-icon-ghost"
                aria-label="Close wallet drawer"
                onClick={() => setRightDrawerOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <RightRail
              wallet={wallet}
              loading={walletState === "loading"}
              walletError={walletError}
              hideBalance={prefs.hideBalance}
              calmMotion={prefs.calmMotion}
              waveMood={waveMood}
              onToggleHide={() =>
                handleUpdatePrefs({ hideBalance: !prefs.hideBalance })
              }
              onCopyAddress={(addr) =>
                void handleCopy(addr, "CKB address copied")
              }
              onRefresh={() => void refreshWallet()}
              onViewAllLinks={() => {
                setActiveTab("Links");
                setRightDrawerOpen(false);
              }}
              onViewAllActivity={() => {
                setActiveTab("Activity");
                setRightDrawerOpen(false);
              }}
              onQuickCreateLink={handleQuickCreateLink}
              onInspectClaim={handleInspectClaim}
              onInspectActivity={handleInspectActivity}
              onOpenSettings={() => {
                setRightDrawerOpen(false);
                setSettingsOpen(true);
              }}
              inDrawer
            />
          </div>
        </div>
      )}

      {/* Contacts Modal */}
      <ContactsModal
        open={contactsOpen}
        contacts={contacts}
        loading={contactsLoading}
        onClose={() => setContactsOpen(false)}
        onSelectForSend={handleSelectContactForSend}
        onCreateContact={handleCreateContact}
        onDeleteContact={handleDeleteContact}
        onCopy={(txt, lbl) => void handleCopy(txt, lbl)}
      />

      {/* Settings & Node Modal */}
      <SettingsModal
        open={settingsOpen}
        wallet={wallet}
        walletState={walletState}
        prefs={prefs}
        onUpdatePrefs={handleUpdatePrefs}
        onRefreshWallet={() => void refreshWallet()}
        onClearChats={handleClearAllChats}
        onClose={() => setSettingsOpen(false)}
      />

      {/* Live Toast Notification */}
      {toast && (
        <div className="sw-toast" role="status" aria-live="polite">
          <CheckIcon size={15} style={{ color: "var(--sw-aqua)" }} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
