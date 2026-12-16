export type DashboardTab = "Chat" | "Links" | "Activity";

export type WaveMood = "idle" | "processing" | "success";

export type ReviewRoute =
  | "FIBER_INVOICE"
  | "FIBER_KEYSEND"
  | "FIBER_TO_L1"
  | "CLAIM_LINK"
  | "CANCEL";

export type ReviewKind = "direct" | "lock" | "refund";

export interface ReviewItem {
  review_id?: string;
  recipient_label: string;
  amount_ckb: string | number;
  route: ReviewRoute;
  destination?: string;
  memo?: string;
  expires_at?: string;
  claim_id?: string;
  contact_type?: string;
}

export interface ReviewPayload {
  items: ReviewItem[];
  kind: ReviewKind;
  totalShannons: bigint;
  totalFormatted: string;
}

export interface ChannelSummary {
  channel_id?: string;
  peer_id?: string;
  state?: string;
  local_balance: string;
  remote_balance?: string;
}

export interface NodeInfoSummary {
  version?: string;
  node_id?: string;
  network?: string;
  chain_hash?: string;
  open_channel_count?: number;
}

export interface ClaimRecord {
  id: string;
  recipient_label: string;
  memo?: string;
  amount_ckb: string | number;
  amount_shannons?: string;
  status: string;
  claim_mode?: string | null;
  payment_hash?: string;
  preimage?: string;
  fiber_invoice?: string;
  settlement_tx_hash?: string;
  receiver_destination?: string;
  expires_at?: string;
  created_at?: string;
  url?: string;
}

export interface ActivityRecord {
  id: string;
  recipient_label: string;
  memo?: string;
  amount_ckb: string | number;
  status: string;
  route?: string;
  kind?: "direct" | "claim" | "refund";
  direction?: "in" | "out";
  payment_hash?: string;
  fiber_payment_hash?: string;
  preimage?: string;
  settlement_tx_hash?: string;
  l1_tx_hash?: string;
  claim_mode?: string | null;
  created_at?: string;
  expires_at?: string;
}

export interface WalletStatus {
  address?: string;
  ckb_address?: string;
  network?: string;
  balance_ckb?: string | number;
  available_balance_ckb?: string | number;
  channels: ChannelSummary[];
  node_info?: NodeInfoSummary;
  funding_tx_url?: string;
  funding_tx_hash?: string;
  active_claims: ClaimRecord[];
  claims: ClaimRecord[];
  activity: ActivityRecord[];
  direct_payments: ActivityRecord[];
}

export interface Contact {
  id: string;
  name: string;
  ckb_address?: string;
  fiber_pubkey?: string;
  notes?: string;
  created_at?: string;
}

export interface SettlementClaimOutput {
  id: string;
  recipient_label: string;
  amount_ckb: string | number;
  url?: string;
  payment_hash?: string;
  expires_at?: string;
  status: string;
  memo?: string;
}

export interface SettlementResult {
  kind: ReviewKind;
  status: string;
  summary: string;
  latencyLabel?: string;
  payment_hash?: string;
  fiber_payment_hash?: string;
  l1_tx_hash?: string;
  settlement_tx_hash?: string;
  preimage?: string;
  claims?: SettlementClaimOutput[];
  items?: Array<{
    recipient_label: string;
    amount_ckb: string | number;
    route?: string;
    payment_hash?: string;
    l1_tx_hash?: string;
  }>;
  refunded_claim_id?: string;
}

export type ReviewStatus = "pending" | "executing" | "confirmed" | "cancelled";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "error";
  content: string;
  createdAt: string;
  review?: ReviewPayload;
  reviewStatus?: ReviewStatus;
  result?: SettlementResult;
  retryPrompt?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface StoredPreferences {
  hideBalance: boolean;
  calmMotion: boolean;
}
