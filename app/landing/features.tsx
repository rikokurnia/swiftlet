import Image from "next/image";
import "./features.css";

const ways = [
  ["pay-invoice", "Pay invoices"],
  ["send-contact", "Send to contacts"],
  ["claim-link", "Share claim links"],
];

export function Features() {
  return <section id="features" className="text-center">
    <h2>Three ways to pay</h2>
    <div className="methods relative grid grid-cols-3">
      <svg aria-hidden viewBox="0 0 600 50" preserveAspectRatio="none">
        <path id="thread" d="M0 25 C70 -34 80 83 165 36 S255 40 300 27 S435 6 482 33 S550 40 600 12"/>
        <use href="#thread"/>
      </svg>
      {ways.map(([image, label]) => (
        <div key={image} className="method relative">
          <Image alt="" src={`/Swiftlet/landing/${image}.webp`} width={724} height={724} unoptimized/>
          <h3>{label}</h3>
        </div>
      ))}
    </div>
  </section>;
}
