import { formatShannons, parseShannons } from "./amount";
import type { ReviewItem, ReviewKind, ReviewPayload, ReviewRoute } from "./types";

export const ROUTE_META: Record<
  ReviewRoute,
  { label: string; badge: string; subtitle: string; dotColor: string }
> = {
  FIBER_INVOICE: {
    label: "Fiber Invoice",
    badge: "~60ms",
    subtitle: "Merchant invoice",
    dotColor: "#00f5b8",
  },
  FIBER_KEYSEND: {
    label: "Fiber Keysend",
    badge: "~60ms",
    subtitle: "Saved contact",
    dotColor: "#00f5b8",
  },
  FIBER_TO_L1: {
    label: "Fiber → CKB L1",
    badge: "~12s L1",
    subtitle: "Offline CKB address",
    dotColor: "#38d9ff",
  },
  CLAIM_LINK: {
    label: "Fiber Hold Invoice",
    badge: "Async link",
    subtitle: "Claimable offline",
    dotColor: "#00f5b8",
  },
  CANCEL: {
    label: "Cancel & Refund",
    badge: "0s refund",
    subtitle: "Pending claim link",
    dotColor: "#42f5c5",
  },
};

const VALID_ROUTES = new Set<string>(Object.keys(ROUTE_META));
const SLUG_RE = /^[\w-]+$/;
const FIBER_INVOICE_RE = /^fibt[0-9]*1[a-z0-9]+$/i;
const CKB_ADDRESS_RE = /^ckt1[a-z0-9]+$/i;
const FIBER_PUBKEY_RE = /^(0x)?0[23][a-f\d]{64}$/i;

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function normalizeRoute(route: unknown): ReviewRoute | null {
  if (typeof route !== "string") return null;
  const upper = route.trim().toUpperCase();
  if (VALID_ROUTES.has(upper)) {
    return upper as ReviewRoute;
  }
  return null;
}

export function validateReviewCard(card: unknown): ReviewPayload {
  const fail = (reason?: string): never => {
    throw new Error(
      reason ?? "Incomplete payment details. Please rephrase your request."
    );
  };

  if (!card || typeof card !== "object") {
    return fail();
  }

  const record = card as Record<string, unknown>;
  const rawItems = Array.isArray(record.items) ? record.items : [record];
  if (rawItems.length === 0) {
    return fail();
  }

  let total = 0n;
  const items: ReviewItem[] = rawItems.map((entry): ReviewItem => {
    if (!entry || typeof entry !== "object") {
      return fail();
    }
    const row = entry as Record<string, unknown>;
    const recipient = row.recipient_label ?? row.recipient ?? row.name;
    const route = normalizeRoute(row.route);
    const amountRaw = row.amount_ckb ?? row.amount;
    const memo = row.memo;
    const destination = row.destination;
    const expiresAt = row.expires_at;
    const claimId = row.claim_id;
    const contactType = row.contact_type;

    if (!isNonEmptyString(recipient) || !route) {
      return fail();
    }
    if (typeof amountRaw !== "string" && typeof amountRaw !== "number") {
      return fail();
    }
    if (memo !== undefined && memo !== null && typeof memo !== "string") {
      return fail();
    }

    const shannons = parseShannons(amountRaw);
    if (shannons <= 0n) {
      return fail("Payment amount must be greater than 0 CKB.");
    }
    total += shannons;

    const base: ReviewItem = {
      review_id: typeof row.review_id === "string" ? row.review_id : undefined,
      recipient_label: recipient.trim(),
      amount_ckb: String(amountRaw).trim(),
      route,
      memo: typeof memo === "string" && memo.trim() ? memo.trim() : undefined,
      contact_type:
        typeof contactType === "string" && contactType.trim()
          ? contactType.trim()
          : undefined,
    };

    if (route === "CANCEL") {
      if (!isNonEmptyString(claimId) || !SLUG_RE.test(claimId.trim()) || rawItems.length !== 1) {
        return fail("Refund request is missing a valid claim ID.");
      }
      return { ...base, claim_id: claimId.trim() };
    }

    if (route === "CLAIM_LINK") {
      let resolvedExpiry = typeof expiresAt === "string" ? expiresAt.trim() : "";
      if (!resolvedExpiry) {
        // Fallback 24h expiry if backend sends duration_hours or omits ISO string
        const hours =
          typeof row.expiry_hours === "number" && row.expiry_hours > 0
            ? row.expiry_hours
            : 24;
        resolvedExpiry = new Date(Date.now() + hours * 3_600_000).toISOString();
      }
      const parsedExpiry = Date.parse(resolvedExpiry);
      if (Number.isNaN(parsedExpiry) || parsedExpiry <= Date.now()) {
        return fail("Claim link expiry must be in the future.");
      }
      return {
        ...base,
        expires_at: resolvedExpiry,
        destination: isNonEmptyString(destination) ? destination.trim() : undefined,
      };
    }

    if (!isNonEmptyString(destination)) {
      return fail("Missing payment destination.");
    }
    const dest = destination.trim();
    if (route === "FIBER_INVOICE" && !FIBER_INVOICE_RE.test(dest)) {
      return fail("Expected a valid Fiber testnet invoice (fibt1...).");
    }
    if (route === "FIBER_TO_L1" && !CKB_ADDRESS_RE.test(dest)) {
      return fail("Expected a valid CKB Pudge Testnet address (ckt1...).");
    }
    if (route === "FIBER_KEYSEND" && !FIBER_PUBKEY_RE.test(dest)) {
      return fail("Expected a valid compressed Fiber node public key.");
    }
    return { ...base, destination: dest };
  });

  const kinds = new Set<ReviewKind>(
    items.map((item) =>
      item.route === "CANCEL"
        ? "refund"
        : item.route === "CLAIM_LINK"
          ? "lock"
          : "direct"
    )
  );
  if (kinds.size !== 1) {
    return fail("Mixed payment actions cannot be combined in a single review card.");
  }

  return {
    items,
    kind: [...kinds][0],
    totalShannons: total,
    totalFormatted: formatShannons(total),
  };
}

export function buildEditedReview(items: ReviewItem[]): ReviewPayload {
  return validateReviewCard({ items });
}

export function primaryActionLabel(kind: ReviewKind): string {
  if (kind === "lock") return "Confirm & lock funds";
  if (kind === "refund") return "Confirm & refund";
  return "Confirm & send";
}

export function reviewTitleFor(kind: ReviewKind, count: number): string {
  if (kind === "lock") {
    return count > 1 ? `Review batch claim links (${count})` : "Review claim link";
  }
  if (kind === "refund") return "Review refund";
  return count > 1 ? `Review batch payment (${count})` : "Review payment";
}
