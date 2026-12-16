import {useRef,useState} from 'react'
import {api,linkFor,type RecordItem} from './api'
import {review,endpoint,type Review} from './review'
import {onChainHash} from '../../shared/transaction'

export type Message={mine?:boolean,text:string,links?:string[],transactions?:{hash:string,label:string}[]}
type Reply={reply?:string,confirmation_card?:unknown}
type Result=Partial<RecordItem>&{claim?:RecordItem,claims?:RecordItem[],payments?:RecordItem[],success?:boolean}
export function useChat(refresh:()=>void){
  const [messages,set]=useState<Message[]>([])
  const [draft,change]=useState('')
  const [pending,prepare]=useState<Review>()
  const [busy,setBusy]=useState('')
  const guard=useRef(false)
  function append(message:Message){set(old=>[...old,message])}
  async function send(){
    const message=draft.trim()
    if(!message||guard.current||pending)return
    guard.current=true
    append({mine:true,text:message})
    change('')
    setBusy('Checking payment route…')
    try{
      const session_id=localStorage.sessionId ||= crypto.randomUUID()
      const history=messages.slice(-12).map(m=>({role:m.mine?'user':'assistant',content:m.text}))
      const data=await api<Reply>('agent/chat',{message,session_id,history})
      if(data.confirmation_card)prepare(review(data.confirmation_card))
      else if(typeof data.reply==='string' && data.reply)append({text:data.reply})
      else throw Error()
    }catch{
      append({text:'Couldn’t prepare this request. Nothing was sent. Check your connection or edit your message.'})
      change(message)
    }finally{guard.current=false;setBusy('')}
  }
  async function confirm(){
    if(!pending||guard.current)return
    guard.current=true
    prepare(undefined)
    setBusy('Processing request…')
    try{
      const current=review(pending)
      const result=await api<Result>(endpoint(current),current.kind==='refund'?{claim_id:current.items[0].claim_id}:{items:current.items})
      if(!result||result.success===false||result.status==='FAILED')throw Error()
      const claims=result.claims??(result.claim?[result.claim]:result.id?[result as RecordItem]:[])
      const links=current.kind==='lock'?claims.filter(c=>c.status==='HELD'&&/^[\w-]+$/.test(c.id)).map(c=>linkFor(c.id)):[]
      const payments=result.payments?.length?result.payments:[result]
      const transactions=payments.flatMap((payment,i)=>{
        const hash=onChainHash(payment)
        const label=payment.recipient_label||current.items[i]?.recipient_label||'Payment '+(i+1)
        return hash?[{hash,label}]:[]
      })
      append({text:links.length?'Claim links ready to share.':transactions.length?'Payment submitted.':'Request submitted. Check Activity for settlement.',links,transactions})
    }catch{
      append({text:'Unable to verify the result. Check Links and Activity before trying again.'})
    }finally{guard.current=false;setBusy('');refresh()}
  }
  function cancel(edit=false){
    if(edit)change(messages.at(-1)?.text||'')
    prepare(undefined)
    if(!edit)append({text:'Review cancelled. No funds moved.'})
  }
  return {messages,set,draft,change,pending,prepare,busy,send,confirm,cancel}
}
