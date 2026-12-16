import {linkFor,short,type RecordItem} from '../lib/api'
export function Records({rows,refund,copy,connected}:{rows:RecordItem[],refund?:(item:RecordItem)=>void,copy:(s:string)=>void,connected:boolean}){
  return <>
    {!rows.length&&<p>{!connected?'Connect your wallet to load '+(refund?'claim links.':'activity.'):refund?'No claim links yet.':'No activity yet.'}</p>}
    {rows.map((r,i)=>{
      const tx=r.l1_tx_hash||(r.claim_mode==='L1'?r.settlement_tx_hash:null)
      const hash=r.payment_hash||r.fiber_payment_hash||r.settlement_tx_hash
      return <section key={r.id||i}>
        <div className="row"><strong>{r.recipient_label}</strong><b>{r.amount_ckb} CKB</b></div>
        <small>{r.status?.replaceAll('_',' ')}{r.created_at&&' · '+new Date(r.created_at).toLocaleDateString('en-US')}</small>
        {r.memo&&<p>{r.memo}</p>}
        {r.expires_at&&<small>Expiry · {new Date(r.expires_at).toLocaleString('en-US')}</small>}
        {refund&&r.status==='HELD'&&<div className="row">
          <button className="text" onClick={()=>copy(linkFor(r.id))}>Copy for chat</button>
          <button onClick={()=>refund(r)}>Refund</button>
        </div>}
        {hash&&<button className="text" onClick={()=>copy(hash)}>Copy hash · {short(hash)}</button>}
        {tx&&/^(0x)?[\da-f]{64}$/i.test(tx)&&<a href={'https://pudge.explorer.nervos.org/transaction/'+tx} target="_blank" rel="noreferrer">View on Explorer ↗</a>}
      </section>
    })}
  </>
}
