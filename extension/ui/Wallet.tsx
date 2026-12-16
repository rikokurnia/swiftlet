import {useEffect,useState} from 'react'
import {short,type Wallet as Status} from '../lib/api'
import {balance} from '../lib/amount'
import {Icon} from './Icon'

export function Wallet({data,small,copy,connect}:{data?:Status,small:boolean,copy:(value:string)=>void,connect:()=>void}){
  const [hidden,hide]=useState(false)
  const [expanded,expand]=useState(false)
  useEffect(()=>{hide(localStorage.hideBalance==='yes')},[])
  useEffect(()=>{if(!small)expand(false)},[small])
  const compact=small&&!expanded
  const address=data?.address||data?.ckb_address
  const amount=hidden?'••••':balance(data)
  return <div className={'wallet'+(compact?' compact':'')}>
    {['01-back-card','02-nervos-card','03-leather-front'].map(name=>
      <img className="layer" src={'/Swiftlet/wallet/'+name+'.webp'} key={name} alt=""/>)}
    <button className="address" tabIndex={compact?-1:0} title={address?'Copy '+address:'Connect wallet'} onClick={()=>address?copy(address):connect()}>{address?short(address):'Connect'}</button>
    <div className="funds">
      <img src="/Swiftlet/brand/swiftlet.svg" alt=""/>
      <span>Available balance</span>
      <button className={hidden?'hiddenBalance':''} aria-label={hidden?'Show balance':'Hide balance'} onClick={()=>{localStorage.hideBalance=hidden?'no':'yes';hide(!hidden)}}><Icon name="eye" size={17}/></button>
      <b style={{fontSize:amount.length>14?14:amount.length>9?19:undefined}}>{amount} CKB</b>
    </div>
    {small&&<button className="toggle" aria-label={compact?'Expand wallet':'Collapse wallet'} onClick={()=>expand(!expanded)}><Icon name="down"/></button>}
  </div>
}
