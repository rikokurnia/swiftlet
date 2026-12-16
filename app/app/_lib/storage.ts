import { validateReviewCard } from "./review";
import type { ChatMessage, ChatSession, StoredPreferences } from "./types";

const SESSIONS_KEY = "swiftlet.dashboard.sessions.v1";
const PREFS_KEY = "swiftlet.dashboard.prefs.v1";
const MAX_SESSIONS = 24;

interface SerializedMessage extends Omit<ChatMessage, "review"> {
  reviewItems?: unknown;
}

interface SerializedSession extends Omit<ChatSession, "messages"> {
  messages: SerializedMessage[];
}

export function loadPreferences(): StoredPreferences {
  if (typeof window === "undefined") {
    return { hideBalance: false, calmMotion: false };
  }
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { hideBalance: false, calmMotion: false };
    const parsed = JSON.parse(raw) as Partial<StoredPreferences>;
    return {
      hideBalance: Boolean(parsed.hideBalance),
      calmMotion: Boolean(parsed.calmMotion),
    };
  } catch {
    return { hideBalance: false, calmMotion: false };
  }
}

export function savePreferences(prefs: StoredPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / private mode issues
  }
}

export function loadSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SerializedSession[];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((session) => session && typeof session.id === "string")
      .slice(0, MAX_SESSIONS)
      .map((session): ChatSession => ({
        id: session.id,
        title: typeof session.title === "string" && session.title.trim() ? session.title : "New chat",
        createdAt: session.createdAt || new Date().toISOString(),
        updatedAt: session.updatedAt || new Date().toISOString(),
        messages: Array.isArray(session.messages)
          ? session.messages.map((msg): ChatMessage => {
              let review: ChatMessage["review"] = undefined;
              if (msg.reviewItems) {
                try {
                  review = validateReviewCard({ items: msg.reviewItems });
                } catch {
                  // Expired or invalidated pending cards gracefully downgrade
                  review = undefined;
                }
              }
              return {
                id: msg.id,
                role: msg.role,
                content: msg.content,
                createdAt: msg.createdAt,
                review,
                reviewStatus: msg.reviewStatus === "executing" ? "pending" : msg.reviewStatus,
                result: msg.result,
                retryPrompt: msg.retryPrompt,
              };
            })
          : [],
      }));
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    const serialized: SerializedSession[] = sessions
      .filter((s) => s.messages.length > 0)
      .slice(0, MAX_SESSIONS)
      .map((session) => ({
        id: session.id,
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        messages: session.messages.map((msg) => ({
          id: msg.id,
          role: msg.role,
          content: msg.content,
          createdAt: msg.createdAt,
          reviewItems: msg.review?.items,
          reviewStatus: msg.reviewStatus,
          result: msg.result,
          retryPrompt: msg.retryPrompt,
        })),
      }));
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(serialized));
  } catch {
    // Ignore storage errors
  }
}

export function clearStoredSessions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSIONS_KEY);
  } catch {
    // Ignore
  }
}

export function deriveChatTitle(prompt: string): string {
  const cleaned = prompt
    .trim()
    .replace(/^["'`]+|["'`]+$/g, "")
    .replace(/\s+/g, " ");
  if (!cleaned) return "New chat";
  if (cleaned.length <= 30) return cleaned;
  return `${cleaned.slice(0, 29).trimEnd()}…`;
}

export function createEmptySession(): ChatSession {
  const now = new Date().toISOString();
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    title: "New chat",
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}
