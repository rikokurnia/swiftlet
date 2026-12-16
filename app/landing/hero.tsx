import Image from "next/image";
import { Fiber } from "./fiber";
import { Launch } from "./navigation";
import "./hero.css";

function Wallet() {
  return (
    <div className="wallet" aria-hidden="true">
      <div className="pocket">
        {["01-back-card", "02-nervos-card", "03-leather-front"].map(layer => (
          <Image key={layer} src={`/Swiftlet/wallet/${layer}.webp`} width={1600} height={680}
            alt="" loading="eager" unoptimized />
        ))}
        <div className="balance">
          Available balance
          <svg viewBox="0 0 26 22" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 11Q13-3 24 11Q13 25 2 11Z"/><circle cx="13" cy="11" r="3"/>
          </svg>
          <strong className="block">•••• CKB</strong>
        </div>
      </div>
      <div className="speech flex justify-center items-center">
        <svg className="bubble" viewBox="0 0 320 96" fill="none" preserveAspectRatio="none">
          <defs><radialGradient id="message" r="66%" cy="35%"><stop stopColor="#001733"/><stop offset=".6" stopColor="#002d63"/><stop offset="1" stopColor="#009cfa"/></radialGradient></defs>
          <path d="M26 3 H294 Q317 3 317 26 V39 Q317 62 294 62 H210 L166 92 L182 62 H26 Q3 62 3 39 V26 Q3 3 26 3Z"
            stroke="#d2ffff" strokeWidth="1.8" fill="url(#message)"/>
        </svg>
        <svg className="chat" viewBox="0 0 32 28" fill="currentColor">
          <path fill="none" stroke="currentColor" strokeWidth="2" d="M5 19C-3 10 5 2 16 2S31 7 30 13Q29 24 12 23L4 26Z"/>
          {[10,16,22].map(x => <circle cx={x} cy="12" r="1.85" key={x}/>)}
        </svg>
        Send CKB to a friend
      </div>
    </div>
  );
}

export function Hero() {
  return <section className="hero relative">
    <div className="pitch relative z-10">
      <h1>Send CKB<br/><span>with AI.</span></h1>
      <p>Pay an invoice, send to a contact,<br/>or share a claim link. In any language.</p>
      <div className="actions flex">
        <Launch arrow={false}/>
        <a className="pill extension" href="/Swiftlet.zip" download="Swiftlet.zip" aria-label="Get extension (Chrome ZIP download)">
          <span aria-hidden className="chrome-icon"/>Get extension
        </a>
      </div>
    </div>
    <Wallet />
    <Fiber />
  </section>;
}
