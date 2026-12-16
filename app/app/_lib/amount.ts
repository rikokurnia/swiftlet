const SHANNONS_PER_CKB = 100_000_000n;

export function parseShannons(value: unknown): bigint {
  const raw = String(value ?? "").trim().replace(/,/g, "");
  if (!/^\d+(\.\d{1,8})?$/.test(raw)) {
    throw new Error("Invalid CKB amount");
  }
  const [whole, fraction = ""] = raw.split(".");
  return BigInt(whole) * SHANNONS_PER_CKB + BigInt(fraction.padEnd(8, "0"));
}

export function formatShannons(value: bigint): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const whole = abs / SHANNONS_PER_CKB;
  const remainder = (abs % SHANNONS_PER_CKB)
    .toString()
    .padStart(8, "0")
    .replace(/0+$/, "");
  const formatted =
    whole.toLocaleString("en-US") + (remainder ? `.${remainder}` : "");
  return negative ? `-${formatted}` : formatted;
}

export function formatCkbAmount(value: string | number | undefined | null): string {
  if (value === undefined || value === null || value === "") return "—";
  try {
    return formatShannons(parseShannons(value));
  } catch {
    return String(value);
  }
}

export function computeAvailableBalance(wallet?: {
  available_balance_ckb?: string | number | null;
  balance_ckb?: string | number | null;
  channels?: Array<{ local_balance?: string | number }>;
}): string | null {
  if (!wallet) return null;
  const direct = wallet.available_balance_ckb ?? wallet.balance_ckb;
  if (direct !== undefined && direct !== null && direct !== "") {
    try {
      return formatShannons(parseShannons(direct));
    } catch {
      return null;
    }
  }
  if (Array.isArray(wallet.channels) && wallet.channels.length > 0) {
    try {
      const total = wallet.channels.reduce((sum, channel) => {
        const raw = channel.local_balance;
        if (raw === undefined || raw === null || raw === "") return sum;
        return sum + BigInt(String(raw));
      }, 0n);
      return formatShannons(total);
    } catch {
      return null;
    }
  }
  return null;
}

export function formatTimeRemaining(expiresAt?: string, nowMs = Date.now()): {
  label: string;
  expired: boolean;
  urgent: boolean;
} {
  if (!expiresAt) {
    return { label: "No expiry", expired: false, urgent: false };
  }
  const target = Date.parse(expiresAt);
  if (Number.isNaN(target)) {
    return { label: "—", expired: false, urgent: false };
  }
  const diffMs = target - nowMs;
  if (diffMs <= 0) {
    return { label: "Expired", expired: true, urgent: true };
  }
  const totalMinutes = Math.ceil(diffMs / 60_000);
  if (totalMinutes < 60) {
    return {
      label: `${totalMinutes}m left`,
      expired: false,
      urgent: totalMinutes <= 30,
    };
  }
  const hours = Math.floor(totalMinutes / 60);
  if (hours < 48) {
    return {
      label: `${hours}h left`,
      expired: false,
      urgent: hours <= 3,
    };
  }
  const days = Math.floor(hours / 24);
  return {
    label: `${days}d left`,
    expired: false,
    urgent: false,
  };
}

export function formatRelativeTimestamp(iso?: string, nowMs = Date.now()): string {
  if (!iso) return "";
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - time) / 1000));
  if (diffSec < 45) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(time).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function getInitials(label: string): string {
  const cleaned = label.trim();
  if (!cleaned) return "CK";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}
