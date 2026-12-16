import Image from "next/image";
import "./navigation.css";

export const repository = "https://github.com/rikokurnia/swiftlet";

export function Brand() {
  return <a className="brand inline-flex items-center" href="#top">
    <Image src="/Swiftlet/brand/swiftlet.svg" alt="" width={96} height={120} />Swiftlet
  </a>;
}

export function Launch({ label = "Launch app", arrow = true }) {
  return <a className="pill" href="/app">{label}
    {arrow && <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <path d="M2 14 14 2M3 2h11v11" />
    </svg>}
  </a>;
}

export function Navigation() {
  return <header className="flex items-center justify-between">
    <Brand />
    <nav className="flex" aria-label="Main">
      <a href="#how">How it works</a>
      <a href="#features">Features</a>
      <a href="#faq">FAQ</a>
    </nav>
    <Launch />
  </header>;
}
