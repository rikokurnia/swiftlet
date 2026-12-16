import "./faq.css";

export function FAQ() {
  return <section id="faq" className="flex items-start">
    <h2>FAQ</h2>
    <div className="grow">
      <details>
        <summary>Do I need a Fiber node?</summary>
        <p>No. Swiftlet handles the Fiber connection for you. To claim a payment without a node, connect a wallet or enter a CKB testnet address.</p>
      </details>
      <details>
        <summary>Can recipients claim later?</summary>
        <p>Yes. Share the claim link in a chat. Recipients can open it when they’re back online and claim before it expires. If the link expires or you cancel it first, the funds return to your balance.</p>
      </details>
    </div>
  </section>;
}
