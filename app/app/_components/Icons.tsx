"use client";

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number;
};

function base(size: number, props: SVGProps<SVGSVGElement>) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.85,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}

export function ChatIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M5.5 17.5C3.4 15.8 2.5 13.7 2.5 11.4 2.5 6.8 6.8 3.2 12 3.2s9.5 3.6 9.5 8.2-4.3 8.2-9.5 8.2c-1.3 0-2.5-.2-3.6-.6L4 20.8l1.5-3.3Z" />
      <circle cx="8.6" cy="11.4" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="11.4" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15.4" cy="11.4" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function LinkIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M9.8 14.2 14.2 9.8" />
      <path d="M11.6 6.8 13.8 4.6a4 4 0 1 1 5.6 5.6l-2.2 2.2" />
      <path d="M12.4 17.2 10.2 19.4a4 4 0 0 1-5.6-5.6l2.2-2.2" />
    </svg>
  );
}

export function ActivityIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M6.5 18.5v-5" strokeWidth={2.1} />
      <path d="M12 18.5v-9.5" strokeWidth={2.1} />
      <path d="M17.5 18.5v-13" strokeWidth={2.1} />
    </svg>
  );
}

export function SettingsIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.6 1.6 0 0 0-1.4 1Z" />
    </svg>
  );
}

export function ContactsIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="9.2" cy="8.2" r="3" />
      <path d="M3.5 18.6c.4-3.1 2.7-4.8 5.7-4.8s5.3 1.7 5.7 4.8" />
      <circle cx="16.6" cy="9.4" r="2.2" />
      <path d="M16.2 13.9c2.1.2 3.8 1.4 4.3 3.9" />
    </svg>
  );
}

export function PlusIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M12 5v14M5 12h14" strokeWidth={2.1} />
    </svg>
  );
}

export function ArrowUpIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M12 19V5.5" strokeWidth={2.3} />
      <path d="m6.5 11 5.5-5.5 5.5 5.5" strokeWidth={2.3} />
    </svg>
  );
}

export function EyeIcon({
  size = 18,
  hidden = false,
  ...props
}: IconProps & { hidden?: boolean }) {
  return (
    <svg {...base(size, props)}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.8" />
      {hidden && <path d="M4 4l16 16" strokeWidth={2.1} />}
    </svg>
  );
}

export function ClockIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v4.8l3.2 1.8" />
    </svg>
  );
}

export function ReceiptIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M5.5 3.5h13v17l-2.2-1.6-2.1 1.6-2.2-1.6-2.1 1.6-2.2-1.6-2.2 1.6v-17Z" />
      <path d="M8.8 8.5h6.4M8.8 12.2h6.4M8.8 15.6h3.8" />
    </svg>
  );
}

export function RefundIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M4.2 11.2A7.8 7.8 0 1 1 6.4 17.5" />
      <path d="M4 6.5v4.8h4.8" />
    </svg>
  );
}

export function DotsIcon({ size = 20, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <circle cx="5.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="18.5" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ChevronDownIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="m6 9 6 6 6-6" strokeWidth={2.1} />
    </svg>
  );
}

export function ExternalArrowIcon({ size = 14, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M7 17 17 7M8.5 7H17v8.5" strokeWidth={2} />
    </svg>
  );
}

export function CopyIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <rect x="9" y="9" width="11" height="11" rx="2.4" />
      <path d="M5 15H4.4A2.4 2.4 0 0 1 2 12.6V4.4A2.4 2.4 0 0 1 4.4 2h8.2A2.4 2.4 0 0 1 15 4.4V5" />
    </svg>
  );
}

export function CheckIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="m5 12.5 4.5 4.5 9.5-9.8" strokeWidth={2.3} />
    </svg>
  );
}

export function RefreshIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M20 11a8 8 0 0 0-14.2-4.8L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.2 4.8L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

export function CloseIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M6 6l12 12M18 6 6 18" strokeWidth={2.1} />
    </svg>
  );
}

export function TrashIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M4.5 7h15M9.5 7V4.8c0-.7.6-1.3 1.3-1.3h2.4c.7 0 1.3.6 1.3 1.3V7" />
      <path d="M6.8 7l.8 12.2c.1.9.8 1.5 1.7 1.5h5.4c.9 0 1.6-.6 1.7-1.5L17.2 7" />
    </svg>
  );
}

export function ShieldCheckIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M12 3 5 6v5.5c0 4.6 3 8.1 7 9.5 4-1.4 7-4.9 7-9.5V6l-7-3Z" />
      <path d="m9 12 2.2 2.2 4-4.2" />
    </svg>
  );
}

export function MenuIcon({ size = 19, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M4 7h16M4 12h12M4 17h16" strokeWidth={2} />
    </svg>
  );
}

export function WalletIcon({ size = 18, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <rect x="3" y="6" width="18" height="13" rx="3" />
      <path d="M16 12.5h5" />
      <path d="M6 6V4.8A1.8 1.8 0 0 1 7.8 3h8.4" />
    </svg>
  );
}

export function FileInvoiceIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg {...base(size, props)}>
      <path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8l-4.5-4.5Z" />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h4" />
    </svg>
  );
}

export function SpinnerIcon({ size = 17, ...props }: IconProps) {
  return (
    <svg {...base(size, props)} className={`sw-spinner ${props.className ?? ""}`}>
      <circle cx="12" cy="12" r="9" opacity={0.25} />
      <path d="M21 12a9 9 0 0 0-9-9" strokeWidth={2.4} />
    </svg>
  );
}
