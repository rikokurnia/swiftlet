import Image from "next/image";
import { Fiber } from "./fiber";
import { Launch } from "./navigation";
import "./closing.css";

export function Closing() {
  return <section className="closing relative">
    <Fiber end/>
    <div className="pavilion absolute">
      <Image alt="" width={1672} height={941} unoptimized src="/Swiftlet/onboarding/pavilion.webp" />
      <svg className="facade absolute inset-0" viewBox="0 0 1000 563" aria-hidden>
        <defs>
          <linearGradient id="glass" x2="0" y2="1">
            <stop stopColor="#001735"/><stop offset=".4" stopColor="#004083"/>
            <stop offset=".82" stopColor="#00dcff"/><stop offset="1" stopColor="#91ffff"/>
          </linearGradient>
          <linearGradient id="stone" x2="0" y2="1">
            <stop stopColor="#00eaff"/><stop offset=".09" stopColor="#0056a0"/>
            <stop offset=".41" stopColor="#002058"/><stop offset=".48" stopColor="#0070c5"/>
            <stop offset=".55" stopColor="#00245c"/><stop offset=".95" stopColor="#001334"/>
            <stop offset="1" stopColor="#03b8ee"/>
          </linearGradient>
        </defs>
        <path d="M667 300 843 353V443H667Z" fill="url(#glass)"/>
        {[668,704,741,777,814].map((x,i) =>
          <path key={x} d={`M${x} ${302+i*11}V442`} stroke="#001b4d" strokeWidth="2" opacity=".8"/>
        )}
        <path fill="url(#stone)" d="M665 441H847L893 443V453L912 455V463H715V473H665Z"/>
        <path fill="url(#stone)" d="M665 434H677V446H699V461H717V472H665Z"/>
        <path fill="none" stroke="#46baf8" strokeWidth="2" d="M662 447H699M662 461H719M662 472H716"/>
      </svg>
    </div>
    <div className="relative">
      <h2>Ready to send?</h2>
      <Launch label="Launch Swiftlet" />
    </div>
  </section>;
}
