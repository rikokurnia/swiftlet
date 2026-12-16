import type { Metadata } from "next";
import { Footer } from "./landing/footer";
import { Closing } from "./landing/closing";
import { FAQ } from "./landing/faq";
import { Review } from "./landing/review";
import { Features } from "./landing/features";
import { Hero } from "./landing/hero";
import "./landing/base.css";
import { Navigation } from "./landing/navigation";
import "./landing/motion.css";

export const metadata: Metadata = {
  title: "Swiftlet | Send CKB with AI",
  description: "Pay Fiber invoices, send CKB to contacts, or share claim links in any language. Review every payment before you send.",
  icons: { icon: "/Swiftlet/brand/swiftlet.svg" },
};

export default function Home() {
  return (
    <div className="swiftlet" id="top">
      <div className="frame">
        <Navigation />
        <main>
          <Hero />
          <Features />
          <Review />
          <FAQ />
          <Closing />
        </main>
        <Footer />
      </div>
    </div>
  );
}
