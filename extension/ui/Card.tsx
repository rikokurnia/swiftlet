import {routes,type Review} from '../lib/review'
import {format} from '../lib/amount'
import {Fiber} from './Fiber'

export function Card({review,confirm,cancel,edit}:{review:Review,confirm:()=>void,cancel:()=>void,edit?:()=>void}){
  const {kind,items,total}=review
  return <div className="review">
    <div className="ready"><Fiber/>Ready for your review.</div>
    <section>
      <div className="row"><h2>Review {kind==='lock'?'claim link':kind==='refund'?'refund':'payment'}</h2>
        {edit&&<button className="text" onClick={edit}>Edit</button>}</div>
      <small>Funding source · Shared Demo Vault</small>
      {items.map((item,i)=><div className="item" key={i}>
        <div className="row recipient">
          <span className="avatar">{item.recipient_label.split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase()}</span>
          <div><strong>{item.recipient_label}</strong><small>{kind!=='direct'?'Claim link':item.route==='FIBER_INVOICE'?'Merchant':'Saved contact'}</small></div>
          <b>{item.amount_ckb} CKB</b>
        </div>
        <details><summary>{item.claim_id?'Claim ID':'Destination'}</summary>{item.destination||item.claim_id||'Shareable claim link'}</details>
        {item.memo&&<p>{item.memo}</p>}
        {item.expires_at&&<small>Expires {new Date(item.expires_at).toLocaleString('en-US')}</small>}
        <div className="row route">Route <span><i/>{routes[item.route]}</span></div>
      </div>)}
      {items.length>1&&<div className="row route">Total <strong>{format(total)} CKB</strong></div>}
      <button className="primary" onClick={confirm}>Confirm &amp; {kind==='lock'?'Lock Funds':kind==='refund'?'Refund':'Send'}</button>
      <button className="cancel" onClick={cancel}>Cancel</button>
    </section>
  </div>
}
