import {useState,useEffect} from 'react'
import {api,short,type Contact} from '../lib/api'

export function Contacts({select}:{select:(name:string)=>void}){
  const [people,set]=useState<Contact[]>([])
  const [status,tell]=useState('Loading contacts…')
  const [removing,remove]=useState('')
  const [busy,lock]=useState(false)
  async function load(){
    try{
      const data=await api<Contact[]|{contacts:Contact[]}>('contacts')
      const rows=Array.isArray(data)?data:data.contacts
      if(!Array.isArray(rows))throw Error()
      set(rows)
      tell(rows.length?'':'No contacts saved yet.')
    }catch{tell('Unable to load contacts.')}
  }
  useEffect(()=>{void load()},[])
  async function update(body:Partial<Contact>,form?:HTMLFormElement){
    lock(true)
    try{
      if(form)await api('contacts',body)
      else await api('contacts?id='+encodeURIComponent(body.id! ),undefined,'DELETE')
      form?.reset()
      remove('')
      await load()
    }catch{tell('Unable to update contacts. Check your connection.')}
    finally{lock(false)}
  }
  return <>
    {status&&<p role="status">{status}</p>}
    {people.map(c=><div className="row contact" key={c.id}>
      <button onClick={()=>select(c.name)}>{c.name}<small>{short(c.ckb_address||c.fiber_pubkey||'')}</small></button>
      <button className="text" disabled={busy} onClick={()=>removing===c.id?update({id:c.id}):remove(c.id)}>{removing===c.id?'Confirm removal':'Remove'}</button>
    </div>)}
    <form className="fields" onSubmit={e=>{
      e.preventDefault()
      const form=e.currentTarget
      const values=Object.fromEntries(new FormData(form))
      if(!String(values.name).trim()||(!values.ckb_address&&!values.fiber_pubkey))return tell('Enter a name and a testnet address or Fiber key.')
      void update(values,form)
    }}>
      <h3>New contact</h3>
      <input required name="name" placeholder="Name" maxLength={64}/>
      <input name="ckb_address" pattern="ckt1[a-z0-9]+" placeholder="CKB address · ckt1…"/>
      <input name="fiber_pubkey" pattern="(0x)?0[23][A-Fa-f0-9]{64}" placeholder="Fiber public key"/>
      <button className="primary" disabled={busy}>Save contact</button>
    </form>
  </>
}
