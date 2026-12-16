import {useEffect,useRef,useState} from 'react'
import {api,origin,list,type Wallet as Status,type RecordItem} from '../lib/api'
import {useChat} from '../lib/chat'
import {review} from '../lib/review'
import {Brand,Welcome} from './Brand'
import {Wallet} from './Wallet'
import {Quick,Dock,Composer,type Tab} from './Dock'
import {Contacts} from './Contacts'
import {Records} from './Records'
import {Entry} from '../../shared/Entry'
import {Personal} from '../../shared/Personal'
import {ExplorerButton} from '../../shared/ExplorerButton'
import {Icon} from './Icon'
import {Fiber} from './Fiber'
import {Card} from './Card'

declare const chrome:{
  runtime:{id:string},
  storage:{local:{get:(k:string)=>Promise<{address?:string}>,set:(data:unknown)=>Promise<void>,remove:(k:string)=>Promise<void>},
    onChanged:{addListener:(fn:()=>void)=>void,removeListener:(fn:()=>void)=>void}},
  windows:{getCurrent:()=>Promise<{id:number}>},
  sidePanel:{open:(options:{windowId:number})=>Promise<void>}
}
function routingLabel(message?:string){
  const payment=message?.match(/^send ([\d.,]+) CKB to (.+?)[.]?$/i)
  return payment?payment[2]+' · '+payment[1]+' CKB':message
}
export function App({panel=false}:{panel?:boolean}){
  const [windowId,identify]=useState<number>()
  const [pairError,report]=useState("")
  useEffect(()=>{if(typeof chrome!=="undefined")void chrome.windows?.getCurrent().then(w=>identify(w.id))},[])
  const [address,setAddress]=useState('')
  useEffect(()=>{
    if(typeof chrome==='undefined'||!chrome.storage)return
    const sync=()=>{void chrome.storage.local.get('address').then(x=>setAddress(x.address||''))}
    sync()
    chrome.storage.onChanged.addListener(sync)
    return ()=>chrome.storage.onChanged.removeListener(sync)
  },[])
  async function pair(){
    if(!chrome.storage) return report('Use the installed Chrome extension to pair.')
    report("")
    const nonce=crypto.randomUUID()
    try{await chrome.storage.local.set({pending:{nonce,at:Date.now()}})}
    catch{return report('Unable to start pairing. Reopen the extension.')}
    window.open(origin+'/connect#'+chrome.runtime.id+'/'+nonce,'_blank','noopener')
  }
  return <Entry extension panel={panel}
    intro={start=><Welcome start={start} panel={panel}/>}
    personal={select=><Personal key={address} address={address} panel={panel} origin={origin}
      error={pairError}
      pin={!panel && windowId!=null ? <button aria-label="Open side panel" title="Open side panel" onClick={()=>chrome.sidePanel.open({windowId}).then(()=>window.close()).catch(()=>report("Unable to open side panel."))}><Icon name="panel"/></button> : undefined}
      connect={()=>void pair()} disconnect={()=>void chrome.storage.local.remove('address')}
      demo={()=>{void chrome.storage?.local.remove('pending');select('demo')}}/>}
    demo={select=><Demo windowId={windowId} panel={panel} switchMode={()=>{localStorage.removeItem('handoff');select('personal')}}/>}
  />
}

function Demo({panel,switchMode,windowId}:{panel:boolean,switchMode:()=>void,windowId?:number}){
  const [wallet,setWallet]=useState<Status>()
  const [tab,select]=useState<Tab>('Chat')
  const [sheet,open]=useState('')
  const [notice,tell]=useState('')
  const dialog=useRef<HTMLDialogElement>(null)
  const scroll=useRef<HTMLDivElement>(null)
  const timer=useRef(0)
  const request=useRef(0)
  function notify(s:string){
    tell(s)
    clearTimeout(timer.current)
    timer.current=window.setTimeout(()=>tell(''),3200)
  }
  async function refresh(loud=false){
    const id=++request.current
    try{
      const data=await api<Status>('wallet/status')
      if(!data||!(data.address||data.ckb_address||data.channels||data.balance_ckb!=null||data.available_balance_ckb!=null))throw Error()
      if(request.current===id)setWallet(data)
    }catch{
      if(request.current!==id)return
      setWallet(undefined)
      if(loud)notify('Wallet unavailable. Reconnect in settings.')
    }
  }
  const chat=useChat(refresh)
  const {messages,pending,busy,draft,change}=chat
  function restore(){
    if(!panel||!localStorage.handoff)return
    const state=JSON.parse(localStorage.handoff)
    localStorage.removeItem('handoff')
    if(Date.now()-state.time>15000)return
    select(state.tab)
    chat.set(state.messages)
    change(state.draft)
    try{chat.prepare(state.items?review({items:state.items}):undefined)}catch{notify('Review expired.')}
  }
  useEffect(()=>{
    restore()
    addEventListener('storage',restore)
    return ()=>removeEventListener('storage',restore)
  },[])
  useEffect(()=>{
    const sync=()=>{if(!document.hidden)void refresh()}
    void refresh(tab==='Chat')
    const interval=setInterval(sync,30000)
    addEventListener('focus',sync)
    return ()=>{clearInterval(interval);removeEventListener('focus',sync)}
  },[tab])
  useEffect(()=>{
    if(sheet)dialog.current?.showModal()
    else dialog.current?.close()
  },[sheet])
  useEffect(()=>{
    const el=scroll.current
    if(!el)return
    el.scrollTop=tab==='Chat'?el.scrollHeight:0
  },[messages,pending,busy,tab])
  async function pin(){
    if(windowId==null)return notify('Side panel requires the Chrome extension.')
    try{
      localStorage.handoff=JSON.stringify({time:Date.now(),messages,draft,tab,items:pending?.items})
      await chrome.sidePanel.open({windowId})
      window.close()
    }catch{localStorage.removeItem('handoff');notify('Unable to open the side panel.')}
  }
  async function copy(s:string){
    try{await navigator.clipboard.writeText(s);notify('Copied to clipboard.')}
    catch{notify('Unable to access clipboard.')}
  }
  function choose(action:number){
    if(action===1){open('Contacts');return}
    change(action===0?'Pay invoice ':'Create a claim link for ')
    document.querySelector<HTMLInputElement>('.composer input')?.focus()
  }
  function refund(item:RecordItem){
    if(pending||busy)return notify('Finish the current request in Chat first.')
    try{
      chat.prepare(review({...item,claim_id:item.id,route:'CANCEL'}))
      select('Chat')
    }catch{notify('Invalid claim details. Refresh Links.')}
  }
  const claims=list(wallet?.claims?.length?wallet.claims:wallet?.active_claims)
  const activity=list(wallet?.activity?.length?wallet.activity:[...list(wallet?.direct_payments),...claims])
  const home=tab==='Chat'&&!messages.length&&!pending&&!busy
  return <main className={panel?'panel':''}>
    <header>
      {tab==='Chat'&&!home&&!busy&&!pending&&<button aria-label="New chat" onClick={()=>{chat.set([]);change('');localStorage.removeItem('sessionId')}}><Icon name="back"/></button>}
      <Brand/><button className="demo-account" disabled={!!busy} onClick={()=>open('Settings')}>Demo Vault ▾</button>
      {!panel&&<button title="Pin to Side Panel" aria-label="Pin to Side Panel" onClick={pin} disabled={!!busy}><Icon name="panel"/></button>}
      <span><i/>Pudge</span>
    </header>
    <Wallet data={wallet} small={!home}/>
    <div className="scroll" ref={scroll}>
      {home?<div className="home"><Fiber/><h1>How can I help you pay?</h1><Quick choose={choose}/></div>:
      tab==='Chat'?<div className="thread">
        {messages.map((m,i)=><div className={'message'+(m.mine?' mine':'')} key={i}>{m.text}
          {m.links?.map(url=><div key={url}><button className="text" onClick={()=>copy(url)}>Copy for chat · {url.split('/').pop()}</button></div>)}
          {m.transactions?.map(({hash,label})=><div key={hash} style={{marginTop:8}}>
            {m.transactions!.length>1&&<div>{label}</div>}
            <ExplorerButton hash={hash}/>
          </div>)}
        </div>)}
        {busy&&<div className="processing" role="status"><Fiber busy/><h2>{busy}</h2><p>{routingLabel(messages.at(-1)?.text)}</p></div>}
        {pending&&<Card review={pending} cancel={()=>chat.cancel()} confirm={chat.confirm} edit={pending.kind==='refund'?undefined:()=>chat.cancel(true)}/>}
      </div>:<div className="records">
        <div className="row"><h2>{tab==='Links'?'Claim links':'Activity'}</h2><button className="text" onClick={()=>refresh(true)}>Refresh</button></div>
        <Records rows={tab==='Links'?claims:activity} refund={tab==='Links'?refund:undefined} connected={!!wallet} copy={copy}/>
      </div>}
    </div>
    <footer>
      {tab==='Chat'&&<Composer text={draft} change={change} contacts={()=>open('Contacts')} send={chat.send} locked={!!busy||!!pending} notify={notify}/>}
      <Dock tab={tab} go={select}/>
    </footer>
    <dialog ref={dialog} onClose={()=>open('')}>
      <div className="row"><h2>{sheet}</h2><button aria-label="Close" onClick={()=>open('')}><Icon name="close"/></button></div>
      {sheet==='Contacts'?<Contacts select={name=>{open('');change(draft?draft+' '+name:'Send to '+name+' ')}}/>:
      <div className="fields">
        <p>CKB · Pudge Testnet</p>
        <b>Shared Demo Vault</b>
        <ExplorerButton hash={wallet?.funding_tx_hash} label="View funding in Explorer" />
        <small>Test funds are shared. The rolling daily limit is 1,000 CKB across all users.</small>
        <button className="primary" onClick={switchMode} disabled={!!busy}>Switch to personal wallet</button>
        <a href={origin+'/app'} target="_blank" rel="noreferrer">Open Swiftlet wallet ↗</a>
        <button className="primary" onClick={()=>{open('');void refresh(true)}}>Refresh connection</button>
      </div>}
    </dialog>
    {notice&&<div className="notice" role="status">{notice}</div>}
  </main>
}
