import {useRef} from 'react'
import {Icon} from './Icon'
const tabs=['Chat','Links','Activity'] as const
export type Tab=typeof tabs[number]
export function Dock({tab,go}:{tab:Tab,go:(tab:Tab)=>void}){
  return <nav style={{'--index':tabs.indexOf(tab)} as React.CSSProperties}>
    {tabs.map(t=><button key={t} aria-current={t===tab?'page':undefined} onClick={()=>go(t)}><Icon name={t}/>{t}</button>)}
  </nav>
}
export function Composer({text,change,send,contacts,locked,notify}:{
  text:string,change:(value:string)=>void,send:()=>void,contacts:()=>void,locked:boolean,notify:(s:string)=>void
}){
  const file=useRef<HTMLInputElement>(null)
  return <form className="composer" onSubmit={e=>{e.preventDefault();send()}}>
    <input aria-label="Ask Swiftlet" placeholder="Ask Swiftlet..." value={text} onChange={e=>change(e.target.value)} maxLength={8192} disabled={locked}/>
    <button aria-label="Contacts" type="button" onClick={contacts} disabled={locked}><Icon name="book"/></button>
    <input hidden ref={file} type="file" accept="text/plain,.txt" onChange={async e=>{
      const f=e.target.files?.[0]
      e.target.value=''
      if(!f)return
      if(f.size>8192)return notify('Choose an invoice text file under 8 KB.')
      try {
        const invoice=(await f.text()).trim()
        if(!/^fibt[0-9]*1[a-z0-9]+$/.test(invoice))return notify('Expected a Fiber testnet invoice.')
        change('Pay invoice '+invoice)
      }catch{notify('Unable to read invoice.')}
    }}/>
    <button aria-label="Attach invoice text file" type="button" disabled={locked} onClick={()=>file.current?.click()}><Icon name="clip" size={18}/></button>
    <button className="send" aria-label="Send" disabled={locked||!text.trim()}><Icon name="send" size={16}/></button>
  </form>
}
export function Quick({choose}:{choose:(action:number)=>void}){
  return <div className="quick">
    {['pay-invoice','send-contact','claim-link'].map((name,i)=>
      <button key={name} onClick={()=>choose(i)}><img src={'/Swiftlet/landing/'+name+'.webp'} alt=""/><span>{['Pay invoices','Send to a contact','Share claim link'][i]}</span></button>)}
  </div>
}
