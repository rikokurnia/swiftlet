import "./review.css";

function PaymentPreview() {
  return <div className="review-card" role="img" aria-label="Payment review showing the recipient, amount, and payment route before confirmation">
    <div className="flex items-center justify-between">
      <strong>Review payment</strong><span>Edit</span>
    </div>
    <div className="recipient flex items-center">
      <div className="avatar grid place-items-center">
        <svg viewBox="0 0 24 24" width="58%" fill="white" aria-hidden>
          <circle cx="12" cy="7" r="5"/><path d="M3 22a9 8 0 0 1 18 0Z"/>
        </svg>
      </div>
      <div>Recipient<small className="block">Saved contact</small></div>
      <strong>••• CKB</strong>
    </div>
    <div className="route flex items-center justify-between">
      Route <span>Fiber Keysend</span>
    </div>
    <div className="approve text-center">Confirm &amp; send</div>
  </div>;
}

export function Review() {
  return <section id="how" className="flex items-stretch">
    <PaymentPreview/>
    <div className="steps">
      <h2>You&apos;re in control.</h2>
      <ol className="relative flex justify-between text-center">
        <li>Type a<br/>request</li>
        <li>Review<br/>the details</li>
        <li>Confirm<br/>to send</li>
      </ol>
      <p className="flex items-center">
        <svg aria-hidden viewBox="0 0 72 32" fill="var(--aqua)">
          {[0,8,16].map(y => <path key={y} transform={`translate(${8-y/2} ${y})`}
            d="M0 13 C24 -9 37 12 62 1 C39 21 23 1 0 13"/>)}
        </svg>
        Works in your browser and Chrome side panel.
      </p>
    </div>
  </section>;
}
