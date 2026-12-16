import { explorerTxUrl } from "./transaction";
import styles from "./ExplorerButton.module.css";

export function ExplorerButton({
  hash,
  label = "View in Explorer",
  primary = false,
}: {
  hash?: string;
  label?: string;
  primary?: boolean;
}) {
  const href = hash && explorerTxUrl(hash);
  if (!href) return null;
  return (
    <a
      className={styles.explorer}
      data-primary={primary}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title="Open transaction in CKB Explorer (new tab)"
    >
      {label}
      <svg
        width="15"
        height="15"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 12 12 4M4 4h8v8"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </a>
  );
}
