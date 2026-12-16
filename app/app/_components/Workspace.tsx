"use client";
import dynamic from "next/dynamic";
import { Entry } from "../../../shared/Entry";
import { DashboardClient } from "./DashboardClient";

const PersonalWallet = dynamic(() => import("./PersonalWallet"), {
  ssr: false,
  loading: () => <main className="sl-shell">Opening personal wallet…</main>,
});

export function Workspace() {
  return (
    <Entry
      demo={(select) => (
        <DashboardClient switchMode={() => select("personal")} />
      )}
      personal={(select) => (
        <PersonalWallet
          demo={() => {
            history.replaceState(null, "", location.pathname);
            select("demo");
          }}
        />
      )}
    />
  );
}
