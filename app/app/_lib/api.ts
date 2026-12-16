import type {
  ActivityRecord,
  ClaimRecord,
  Contact,
  ReviewPayload,
  SettlementClaimOutput,
  SettlementResult,
  WalletStatus,
} from "./types";

export class SwiftletApiError extends Error {
  status: number;
  unauthorized: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SwiftletApiError";
    this.status = status;
    this.unauthorized = status === 401;
  }
}

async function requestJson<T>(
  path: string,
  options: { method?: string; body?: unknown; timeoutMs?: number } = {}
): Promise<T> {
  const { method = options.body !== undefined ? "POST" : "GET", body, timeoutMs = 100_000 } = options;

  let response: Response;
  try {
    response = await fetch(`/api/${path}`, {
      method,
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(timeoutMs),
      headers: { "X-Swiftlet-Session": localStorage.swiftletSession ||= crypto.randomUUID(), ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new SwiftletApiError("Request timed out. Fiber node may be syncing.", 408);
    }
    throw new SwiftletApiError(
      "Unable to reach the Swiftlet backend. Check your connection or node status.",
      0
    );
  }

  if (!response.ok) {
    let serverMessage = "";
    try {
      const payload = (await response.json()) as Record<string, unknown>;
      if (typeof payload.error === "string") serverMessage = payload.error;
      else if (typeof payload.message === "string") serverMessage = payload.message;
    } catch {
      // Ignore non-JSON error payloads
    }

    if (response.status === 401) {
      throw new SwiftletApiError(
        serverMessage || "Connect your wallet in Swiftlet to continue.",
        401
      );
    }
    if (response.status === 404) {
      throw new SwiftletApiError(
        serverMessage || "Swiftlet API service is not connected on this server yet.",
        404
      );
    }
    throw new SwiftletApiError(
      serverMessage || `Swiftlet backend returned HTTP ${response.status}.`,
      response.status
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function isClaimActive(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return normalized === "HELD" || normalized === "LOCKING" || normalized === "PENDING";
}

export function normalizeWalletStatus(raw: unknown): WalletStatus {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const claims = asArray<ClaimRecord>(data.claims);
  const activeRaw = asArray<ClaimRecord>(data.active_claims);
  const activeClaims =
    activeRaw.length > 0 ? activeRaw : claims.filter((item) => isClaimActive(item.status));

  const directPayments = asArray<ActivityRecord>(data.direct_payments);
  const explicitActivity = asArray<ActivityRecord>(data.activity);

  let activity = explicitActivity;
  if (activity.length === 0) {
    const mappedClaims: ActivityRecord[] = claims
      .filter((claim) => !isClaimActive(claim.status))
      .map((claim) => {
        const upper = claim.status.toUpperCase();
        const isRefund = upper.includes("REFUND") || upper.includes("CANCEL");
        return {
          id: claim.id,
          recipient_label: claim.memo || claim.recipient_label,
          memo: claim.memo,
          amount_ckb: claim.amount_ckb,
          status: claim.status,
          route: isRefund
            ? "CANCEL"
            : claim.claim_mode === "L1"
              ? "FIBER_TO_L1"
              : "CLAIM_LINK",
          kind: isRefund ? "refund" : "claim",
          direction: isRefund ? "in" : "out",
          payment_hash: claim.payment_hash,
          preimage: claim.preimage,
          settlement_tx_hash: claim.settlement_tx_hash,
          claim_mode: claim.claim_mode,
          created_at: claim.created_at,
          expires_at: claim.expires_at,
        };
      });

    activity = [...directPayments, ...mappedClaims].sort((a, b) => {
      const aTime = a.created_at ? Date.parse(a.created_at) : 0;
      const bTime = b.created_at ? Date.parse(b.created_at) : 0;
      return bTime - aTime;
    });
  }

  return {
    address:
      typeof data.address === "string"
        ? data.address
        : typeof data.ckb_address === "string"
          ? data.ckb_address
          : undefined,
    ckb_address: typeof data.ckb_address === "string" ? data.ckb_address : undefined,
    network: typeof data.network === "string" ? data.network : "Pudge Testnet",
    balance_ckb:
      typeof data.balance_ckb === "string" || typeof data.balance_ckb === "number"
        ? data.balance_ckb
        : undefined,
    available_balance_ckb:
      typeof data.available_balance_ckb === "string" ||
      typeof data.available_balance_ckb === "number"
        ? data.available_balance_ckb
        : undefined,
    channels: asArray(data.channels),
    node_info:
      data.node_info && typeof data.node_info === "object"
        ? (data.node_info as WalletStatus["node_info"])
        : undefined,
    funding_tx_url:
      typeof data.funding_tx_url === "string" ? data.funding_tx_url : undefined,
    funding_tx_hash:
      typeof data.funding_tx_hash === "string" ? data.funding_tx_hash : undefined,
    active_claims: activeClaims,
    claims: claims.length > 0 ? claims : activeClaims,
    activity,
    direct_payments: directPayments,
  };
}

export async function fetchWalletStatus(): Promise<WalletStatus> {
  const raw = await requestJson<unknown>("wallet/status");
  return normalizeWalletStatus(raw);
}

export async function fetchContacts(): Promise<Contact[]> {
  const raw = await requestJson<unknown>("contacts");
  if (Array.isArray(raw)) return raw as Contact[];
  if (raw && typeof raw === "object" && Array.isArray((raw as { contacts?: unknown }).contacts)) {
    return (raw as { contacts: Contact[] }).contacts;
  }
  return [];
}

export async function createContact(input: {
  name: string;
  ckb_address?: string;
  fiber_pubkey?: string;
  notes?: string;
}): Promise<Contact> {
  const raw = await requestJson<unknown>("contacts", { method: "POST", body: input });
  if (raw && typeof raw === "object" && "contact" in raw) {
    return (raw as { contact: Contact }).contact;
  }
  return raw as Contact;
}

export async function deleteContact(id: string): Promise<void> {
  try {
    await requestJson<void>(`contacts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch (error) {
    if (error instanceof SwiftletApiError && error.status === 405) {
      await requestJson<void>(`contacts/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      return;
    }
    throw error;
  }
}

export interface AgentChatResponse {
  reply: string;
  confirmation_card?: unknown;
  title?: string;
}

export async function sendAgentMessage(payload: {
  message: string;
  session_id: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<AgentChatResponse> {
  const raw = await requestJson<Record<string, unknown>>("agent/chat", {
    method: "POST",
    body: payload,
  });

  const reply =
    (typeof raw.reply === "string" && raw.reply) ||
    (typeof raw.message === "string" && raw.message) ||
    (typeof raw.content === "string" && raw.content) ||
    "Review the payment details below.";

  const confirmationCard =
    raw.confirmation_card ?? raw.confirmationCard ?? raw.action_payload ?? undefined;

  return {
    reply,
    confirmation_card: confirmationCard,
    title: typeof raw.title === "string" ? raw.title : undefined,
  };
}

export async function executeReviewAction(
  review: ReviewPayload
): Promise<SettlementResult> {
  if (review.kind === "refund") {
    const target = review.items[0];
    const id = target.claim_id!;
    const raw = await requestJson<Record<string, unknown>>(
      `claims/${encodeURIComponent(id)}/cancel`,
      { method: "POST", body: { claim_id: id } }
    );
    return {
      kind: "refund",
      status: typeof raw.status === "string" ? raw.status : "REFUNDED",
      summary: `Refunded ${target.amount_ckb} CKB to your Fiber channel after Fiber confirmation.`,
      latencyLabel: String(raw.refund_ms) + " ms refund",
      payment_hash:
        typeof raw.payment_hash === "string" ? raw.payment_hash : undefined,
      refunded_claim_id: id,
    };
  }

  if (review.kind === "lock") {
    const raw = await requestJson<Record<string, unknown>>("claims/create", {
      method: "POST",
      body: { items: review.items },
    });

    const rawList = Array.isArray(raw.claims)
      ? raw.claims
      : raw.claim && typeof raw.claim === "object"
        ? [raw.claim]
        : raw.id
          ? [raw]
          : [];

    const claims: SettlementClaimOutput[] = rawList.map((entry, idx) => {
      const item = entry as Record<string, unknown>;
      const fallback = review.items[idx] ?? review.items[0];
      const id = String(item.id ?? "");
      return {
        id,
        recipient_label: String(item.recipient_label ?? fallback.recipient_label),
        amount_ckb: (item.amount_ckb as string | number) ?? fallback.amount_ckb,
        url: typeof item.url === "string" ? item.url : id ? claimUrlFor(id) : undefined,
        payment_hash:
          typeof item.payment_hash === "string" ? item.payment_hash : undefined,
        expires_at:
          typeof item.expires_at === "string" ? item.expires_at : fallback.expires_at,
        status: typeof item.status === "string" ? item.status : "HELD",
        memo: typeof item.memo === "string" ? item.memo : fallback.memo,
      };
    });

    return {
      kind: "lock",
      status: "HELD",
      summary:
        claims.length > 1
          ? `Locked ${review.totalFormatted} CKB across ${claims.length} async claim links.`
          : `Locked ${review.totalFormatted} CKB via Fiber Hold Invoice. Share the link below.`,
      latencyLabel: "Fiber hold received",
      payment_hash: claims[0]?.payment_hash,
      claims,
    };
  }

  const raw = await requestJson<Record<string, unknown>>("payments/direct", {
    method: "POST",
    body: {
      items: review.items,
      ...(review.items.length === 1 ? review.items[0] : {}),
    },
  });

  const hasL1 =
    typeof raw.l1_tx_hash === "string" ||
    review.items.some((item) => item.route === "FIBER_TO_L1");

  const settledItems = Array.isArray(raw.payments)
    ? (raw.payments as Array<Record<string, unknown>>).map((p, idx) => ({
        recipient_label: String(
          p.recipient_label ?? review.items[idx]?.recipient_label ?? "Recipient"
        ),
        amount_ckb:
          (p.amount_ckb as string | number) ?? review.items[idx]?.amount_ckb ?? "0",
        route: typeof p.route === "string" ? p.route : review.items[idx]?.route,
        payment_hash:
          typeof p.fiber_payment_hash === "string"
            ? p.fiber_payment_hash
            : typeof p.payment_hash === "string"
              ? p.payment_hash
              : undefined,
        l1_tx_hash: typeof p.l1_tx_hash === "string" ? p.l1_tx_hash : undefined,
      }))
    : review.items.map((item) => ({
        recipient_label: item.recipient_label,
        amount_ckb: item.amount_ckb,
        route: item.route,
        payment_hash:
          typeof raw.fiber_payment_hash === "string"
            ? raw.fiber_payment_hash
            : typeof raw.payment_hash === "string"
              ? raw.payment_hash
              : undefined,
        l1_tx_hash: typeof raw.l1_tx_hash === "string" ? raw.l1_tx_hash : undefined,
      }));

  return {
    kind: "direct",
    status: typeof raw.status === "string" ? raw.status : "CONFIRMED",
    summary:
      review.items.length > 1
        ? `Sent ${review.totalFormatted} CKB to ${review.items.length} recipients.`
        : `Sent ${review.totalFormatted} CKB to ${review.items[0].recipient_label}.`,
    latencyLabel: hasL1 ? "Fiber → CKB L1 settled" : "Settled via Fiber",
    payment_hash:
      typeof raw.payment_hash === "string"
        ? raw.payment_hash
        : typeof raw.fiber_payment_hash === "string"
          ? raw.fiber_payment_hash
          : undefined,
    fiber_payment_hash:
      typeof raw.fiber_payment_hash === "string" ? raw.fiber_payment_hash : undefined,
    l1_tx_hash: typeof raw.l1_tx_hash === "string" ? raw.l1_tx_hash : undefined,
    settlement_tx_hash:
      typeof raw.settlement_tx_hash === "string" ? raw.settlement_tx_hash : undefined,
    preimage: typeof raw.preimage === "string" ? raw.preimage : undefined,
    items: settledItems,
  };
}

export async function cancelClaimById(id: string): Promise<void> {
  await requestJson<unknown>(`claims/${encodeURIComponent(id)}/cancel`, {
    method: "POST",
    body: { claim_id: id },
  });
}

export function claimUrlFor(id: string): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}/claim/${encodeURIComponent(id)}`;
  }
  return `https://swiftlet.vercel.app/claim/${encodeURIComponent(id)}`;
}

export function explorerTxUrl(txHash: string): string {
  return `https://pudge.explorer.nervos.org/transaction/${encodeURIComponent(txHash)}`;
}

export function explorerAddressUrl(address: string): string {
  return `https://pudge.explorer.nervos.org/address/${encodeURIComponent(address)}`;
}

export function shortAddress(value: string, head = 4, tail = 4): string {
  const cleaned = value.trim();
  if (cleaned.length <= head + tail + 3) return cleaned;
  return `${cleaned.slice(0, head)}...${cleaned.slice(-tail)}`;
}

export function shortHash(value: string): string {
  const cleaned = value.trim();
  if (cleaned.length <= 16) return cleaned;
  return `${cleaned.slice(0, 10)}…${cleaned.slice(-8)}`;
}
