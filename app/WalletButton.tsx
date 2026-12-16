"use client";
import dynamic from "next/dynamic";
export default dynamic(() => import("./Connector"), {
  ssr: false,
  loading: () => <span style={{ fontSize: 12 }}>Wallet…</span>,
});
