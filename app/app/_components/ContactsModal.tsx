"use client";

import { useEffect, useState } from "react";
import { getInitials } from "../_lib/amount";
import { shortAddress } from "../_lib/api";
import type { Contact } from "../_lib/types";
import { CloseIcon, CopyIcon, PlusIcon, SpinnerIcon, TrashIcon } from "./Icons";

interface ContactsModalProps {
  open: boolean;
  contacts: Contact[];
  loading: boolean;
  onClose: () => void;
  onSelectForSend: (contact: Contact) => void;
  onCreateContact: (input: {
    name: string;
    ckb_address?: string;
    fiber_pubkey?: string;
    notes?: string;
  }) => Promise<void>;
  onDeleteContact: (id: string) => Promise<void>;
  onCopy: (text: string, label?: string) => void;
}

const CKB_ADDR_RE = /^ckt1[a-z0-9]{20,}$/i;
const PUBKEY_RE = /^(0x)?0[23][a-f\d]{64}$/i;

export function ContactsModal({
  open,
  contacts,
  loading,
  onClose,
  onSelectForSend,
  onCreateContact,
  onDeleteContact,
  onCopy,
}: ContactsModalProps) {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [ckbAddress, setCkbAddress] = useState("");
  const [fiberPubkey, setFiberPubkey] = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedAddr = ckbAddress.trim();
    const trimmedPubkey = fiberPubkey.trim();

    if (!trimmedName) {
      setFormError("Enter a contact name.");
      return;
    }
    if (!trimmedAddr && !trimmedPubkey) {
      setFormError("Provide a CKB Pudge address (ckt1...) or Fiber pubkey.");
      return;
    }
    if (trimmedAddr && !CKB_ADDR_RE.test(trimmedAddr)) {
      setFormError("CKB Pudge Testnet addresses start with ckt1.");
      return;
    }
    if (trimmedPubkey && !PUBKEY_RE.test(trimmedPubkey)) {
      setFormError("Fiber pubkey must be a 33-byte compressed hex key.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await onCreateContact({
        name: trimmedName,
        ckb_address: trimmedAddr || undefined,
        fiber_pubkey: trimmedPubkey || undefined,
        notes: notes.trim() || undefined,
      });
      setName("");
      setCkbAddress("");
      setFiberPubkey("");
      setNotes("");
      setAdding(false);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Could not save contact."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id);
    try {
      await onDeleteContact(id);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      className="sw-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sw-contacts-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sw-modal">
        <div className="sw-modal-head">
          <h2 id="sw-contacts-title">Saved contacts</h2>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="sw-btn-mini"
              onClick={() => {
                setAdding((prev) => !prev);
                setFormError(null);
              }}
            >
              <PlusIcon size={13} />
              <span>{adding ? "Cancel" : "Add contact"}</span>
            </button>
            <button
              type="button"
              className="sw-icon-ghost"
              aria-label="Close contacts"
              onClick={onClose}
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        <div className="sw-modal-body">
          {adding && (
            <form
              onSubmit={handleSubmit}
              style={{
                padding: "14px",
                borderRadius: "16px",
                border: "1px solid rgba(0, 212, 255, 0.3)",
                background: "rgba(3, 18, 42, 0.78)",
                display: "flex",
                flexDirection: "column",
                gap: "11px",
              }}
            >
              <div className="sw-field">
                <label htmlFor="sw-contact-name">Name / alias</label>
                <input
                  id="sw-contact-name"
                  className="sw-input"
                  placeholder="e.g. Maya Chen"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="sw-field">
                <label htmlFor="sw-contact-addr">CKB Pudge address (ckt1...)</label>
                <input
                  id="sw-contact-addr"
                  className="sw-input sw-tabular"
                  placeholder="ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsq..."
                  value={ckbAddress}
                  onChange={(e) => setCkbAddress(e.target.value)}
                />
              </div>

              <div className="sw-field">
                <label htmlFor="sw-contact-pubkey">
                  Fiber node pubkey (optional, enables ~60ms Keysend)
                </label>
                <input
                  id="sw-contact-pubkey"
                  className="sw-input sw-tabular"
                  placeholder="0x02..."
                  value={fiberPubkey}
                  onChange={(e) => setFiberPubkey(e.target.value)}
                />
              </div>

              <div className="sw-field">
                <label htmlFor="sw-contact-notes">Notes (optional)</label>
                <input
                  id="sw-contact-notes"
                  className="sw-input"
                  placeholder="Design contributor"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {formError && (
                <div style={{ fontSize: "12.5px", color: "var(--sw-rose)", fontWeight: 600 }}>
                  {formError}
                </div>
              )}

              <button
                type="submit"
                className="sw-btn-primary"
                style={{ height: "42px", fontSize: "14px" }}
                disabled={saving}
              >
                {saving ? <SpinnerIcon size={15} /> : null}
                <span>{saving ? "Saving…" : "Save contact"}</span>
              </button>
            </form>
          )}

          {loading && contacts.length === 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div className="sw-skeleton" style={{ height: "48px" }} />
              <div className="sw-skeleton" style={{ height: "48px" }} />
            </div>
          ) : contacts.length === 0 ? (
            <div className="sw-rail-empty" style={{ textAlign: "center", alignItems: "center", padding: "24px 16px" }}>
              <span>
                No contacts saved yet. Add a CKB address or Fiber pubkey so you
                can send by name in any language.
              </span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {contacts.map((contact) => (
                <div key={contact.id} className="sw-contact-row">
                  <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                    <span
                      className="sw-avatar-badge"
                      style={{ width: "38px", height: "38px", fontSize: "13.5px" }}
                    >
                      {getInitials(contact.name)}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: "14.5px", fontWeight: 750, color: "#fff" }}>
                        {contact.name}
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--sw-text-dim)", marginTop: "2px" }}>
                        {contact.fiber_pubkey
                          ? "Fiber Keysend ~60ms"
                          : "Fiber → CKB L1"}
                        {contact.ckb_address
                          ? ` · ${shortAddress(contact.ckb_address, 6, 5)}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="sw-btn-mini"
                      onClick={() => onSelectForSend(contact)}
                    >
                      Send
                    </button>
                    {contact.ckb_address && (
                      <button
                        type="button"
                        className="sw-icon-ghost"
                        style={{ width: "32px", height: "32px" }}
                        aria-label={`Copy ${contact.name} address`}
                        onClick={() =>
                          onCopy(contact.ckb_address!, `${contact.name}'s address copied`)
                        }
                      >
                        <CopyIcon size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className="sw-icon-ghost"
                      style={{ width: "32px", height: "32px", color: "var(--sw-rose)" }}
                      aria-label={`Delete ${contact.name}`}
                      disabled={deletingId === contact.id}
                      onClick={() => handleDelete(contact.id)}
                    >
                      {deletingId === contact.id ? (
                        <SpinnerIcon size={14} />
                      ) : (
                        <TrashIcon size={14} />
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
