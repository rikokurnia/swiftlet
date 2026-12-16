"use client";
import { ccc } from "@ckb-ccc/connector-react";
import { useEffect, useState } from "react";
import { Personal } from "../../../shared/Personal";
import { looksLikePudge } from "../../../shared/pudge";
import { preparePersonal } from "../_lib/personal";

function Account({ demo }: { demo: () => void }) {
  const { open, disconnect } = ccc.useCcc();
  const signer = ccc.useSigner();
  const [account, set] = useState<{ address: string; signer: typeof signer }>();
  const [error, report] = useState("");
  const [draft] = useState(() => {
    if (!location.hash.startsWith("#personal/")) return;
    const params = new URLSearchParams(
      location.hash.slice("#personal/".length),
    );
    const from = params.get("from") || "";
    if (looksLikePudge(from))
      return {
        from,
        to: params.get("to") || "",
        amount: params.get("amount") || "",
      };
  });
  useEffect(() => {
    let active = true;
    report("");
    set(undefined);
    if (signer)
      void signer
        .getRecommendedAddress()
        .then((address) => {
          if (!active) return;
          if (!looksLikePudge(address) || signer.client.addressPrefix !== "ckt")
            throw Error();
          set({ address, signer });
        })
        .catch(() => {
          if (active) {
            report("Choose a Pudge testnet wallet.");
            void disconnect();
          }
        });
    return () => {
      active = false;
    };
  }, [signer]);
  const address = account?.signer === signer ? account?.address || "" : "";
  return (
    <Personal
      key={address}
      address={address}
      initialDraft={draft}
      demo={demo}
      connect={() => void open()}
      disconnect={() => {
        set(undefined);
        void disconnect();
      }}
      error={error}
      prepare={(to, amount) => preparePersonal(signer!, address, to, amount)}
    />
  );
}

export default function PersonalWallet({ demo }: { demo: () => void }) {
  return (
    <ccc.Provider>
      <Account demo={demo} />
    </ccc.Provider>
  );
}
