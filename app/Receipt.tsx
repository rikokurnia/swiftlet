import Link from "next/link";
import type { ReactNode } from "react";
import "@fontsource-variable/plus-jakarta-sans";
import "./receipt.css";

export function Receipt({ children }: { children: ReactNode }) {
  return (
    <main className="receipt">
      <header>
        <Link href="/">
          <img src="/Swiftlet/brand/swiftlet.svg" width="26" alt="" />
          Swiftlet
        </Link>
        <span>Pudge Testnet</span>
      </header>
      <article>{children}</article>
      <footer>
        <Link href="/app">Open wallet ↗</Link>
        <Link href="/guide">Verification guide</Link>
      </footer>
    </main>
  );
}
