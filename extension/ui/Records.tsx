import {linkFor,short,type RecordItem} from '../lib/api'
import {ExplorerButton} from '../../shared/ExplorerButton'
import {onChainHash} from '../../shared/transaction'
export function Records({rows,refund,copy,connected}:{rows:RecordItem[],refund?:(item:RecordItem)=>void,copy:(s:string)=>void,connected:boolean}){
  return <>
    {!rows.length&&<p>{!connected?'Connect your wallet to load '+(refund?'claim links.':'activity.'):refund?'No claim links yet.':'No activity yet.'}</p>}
    {rows.map((r,i)=>{
      const tx=onChainHash(r)
      const hash=tx||r.payment_hash||r.fiber_payment_hash||r.settlement_tx_hash
      return <section key={r.id||i}>
        <div className="row"><strong>{r.recipient_label}</strong><b>{r.amount_ckb} CKB</b></div>
        <small>{r.status?.replaceAll('_',' ')}{r.created_at&&' · '+new Date(r.created_at).toLocaleDateString('en-US')}</small>
        {r.memo&&<p>{r.memo}</p>}
        {r.expires_at&&<small>Expiry · {new Date(r.expires_at).toLocaleString('en-US')}</small>}
        {refund&&r.status==='HELD'&&<div className="row">
          <button className="text" onClick={()=>copy(linkFor(r.id))}>Copy for chat</button>
          <button onClick={()=>refund(r)}>Refund</button>
        </div>}
        <div style={{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'6px 14px'}}>
          {hash&&<button className="text" title={hash} onClick={()=>copy(hash)}>{tx?'Copy TX hash':'Copy hash · '+short(hash)}</button>}
          <ExplorerButton hash={tx} />
        </div>
      </section>
    })}
  </>
}
