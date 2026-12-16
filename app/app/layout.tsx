import type { Metadata } from "next";
import "./_styles/dashboard.css";
import "@fontsource-variable/plus-jakarta-sans";
import "../../shared/entry.css";
import "../../shared/personal.css";

export const metadata: Metadata = {
  title: "Swiftlet | AI Fiber Wallet Dashboard",
  description:
    "Send CKB in any language on Nervos CKB Fiber Network. Review every invoice, Keysend transfer, and async claim link before confirming.",
  icons: { icon: "/Swiftlet/brand/swiftlet.svg" },
};

export default function AppDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
