import Link from "next/link";
import type { ReactNode } from "react";
import { Fiber } from "../../landing/fiber";
import { CheckIcon, ExternalArrowIcon } from "../../app/_components/Icons";
import "@fontsource-variable/plus-jakarta-sans";
import "./claim.css";

export function ClaimShell({
  children,
  success,
  pending,
}: {
  children: ReactNode;
  success: boolean;
  pending: boolean;
}) {
  return (
    <main className="sl-claim" data-success={success} data-pending={pending}>
      <div className="claim-ocean" aria-hidden="true">
        <Fiber />
      </div>
      <header>
        <Link href="/" className="claim-brand">
          <img
            src="/Swiftlet/brand/swiftlet.svg"
            width="24"
            height="30"
            alt=""
          />
          Swiftlet
        </Link>
        <span className="claim-network">Pudge Testnet</span>
      </header>
      <div className="claim-stage">
        <article>
          <div className="claim-art" aria-hidden="true">
            <Fiber />
            <img
              src="/Swiftlet/landing/claim-link.webp"
              alt=""
              width="128"
              height="128"
              fetchPriority="high"
            />
            {success && (
              <span>
                <CheckIcon size={21} />
              </span>
            )}
          </div>
          {children}
        </article>
        <footer>
          <Link href="/app">
            Open wallet <ExternalArrowIcon />
          </Link>
          <Link href="/guide">
            Verification guide <ExternalArrowIcon />
          </Link>
        </footer>
      </div>
    </main>
  );
}
