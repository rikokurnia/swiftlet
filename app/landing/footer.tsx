import { Brand, repository } from "./navigation";
import "./footer.css";

export function Footer() {
  return <footer className="flex items-center">
    <Brand/>
    <span className="network">CKB Pudge Testnet</span>
    <a href="/guide" aria-label="Docs and judge walkthrough">Docs</a>
    <a href={repository}>GitHub</a>
    <a href={`https://x.com/intent/post?text=Swiftlet&url=${encodeURIComponent(repository)}`} aria-label="Share Swiftlet on X">X</a>
  </footer>;
}
