import { explorer } from "./pudge";

type Proof = {
  l1_tx_hash?: string;
  settlement_tx_hash?: string;
  claim_mode?: string | null;
  route?: string;
  status?: string;
};

export function txHash(value?: string) {
  if (!value || !/^(?:0x)?[a-f0-9]{64}$/i.test(value)) return;
  return "0x" + value.slice(-64).toLowerCase();
}

// The bridge also stores off-chain invoice hashes in settlement_tx_hash.
export function onChainHash(row: Proof) {
  if (row.status === "FAILED") return;
  const direct = txHash(row.l1_tx_hash);
  if (direct) return direct;
  const l1 = row.claim_mode
    ? row.claim_mode === "L1"
    : row.status === "CLAIMED_L1" || row.route === "FIBER_TO_L1";
  if (l1) return txHash(row.settlement_tx_hash);
}

export function explorerTxUrl(hash: string) {
  const normalized = txHash(hash);
  return normalized ? explorer + "/transaction/" + normalized : undefined;
}
