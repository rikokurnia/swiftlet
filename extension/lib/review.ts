import {shannons} from './amount'

export const routes = {
  FIBER_INVOICE:'Fiber Invoice', FIBER_KEYSEND:'Fiber Keysend',
  FIBER_TO_L1:'Fiber → CKB L1', CLAIM_LINK:'Fiber Hold Invoice', CANCEL:'Refund claim'
}
export type Item = {
  review_id?:string,recipient_label:string, amount_ckb:string|number, route:keyof typeof routes,
  destination?:string, memo?:string, expires_at?:string, claim_id?:string
}
export type Review = {items:Item[], kind:'direct'|'lock'|'refund', total:bigint}
const valid = (value:unknown):value is string => typeof value==='string' && !!value.trim()
const slug = /^[\w-]+$/
export function review(card:unknown):Review {
  const fail = () => {throw Error('Incomplete payment details. Please rephrase your request.')}
  if (!card || typeof card!=='object') return fail()
  const rows = 'items' in card ? card.items : [card]
  if (!Array.isArray(rows) || !rows.length) return fail()
  let total = 0n
  const items = rows.map((row):Item=>{
    if (!row || typeof row!=='object') return fail()
    const {recipient_label,amount_ckb,route,destination,memo,expires_at,claim_id} = row
    if (!valid(recipient_label) || !Object.hasOwn(routes,route) || typeof route!=='string'
      || !['string','number'].includes(typeof amount_ckb)
      || (memo!=null && typeof memo!=='string')) return fail()
    const n = shannons(amount_ckb)
    if(n<=0n) return fail()
    total += n
    const base = {recipient_label,amount_ckb,memo,...(row.review_id?{review_id:row.review_id}:{})}
    if(route==='CANCEL'){
      if(!valid(claim_id)||!slug.test(claim_id)||rows.length!==1) return fail()
      return {...base,route,claim_id}
    }
    if(route==='CLAIM_LINK'){
      if(!valid(expires_at)||!(Date.parse(expires_at)>Date.now())) return fail()
      return {...base,route,expires_at}
    }
    if(!valid(destination)) return fail()
    if(route==='FIBER_INVOICE' && !/^fibt[0-9]*1[a-z0-9]+$/.test(destination)) return fail()
    if(route==='FIBER_TO_L1' && !/^ckt1[a-z0-9]+$/.test(destination)) return fail()
    if(route==='FIBER_KEYSEND' && !/^(0x)?0[23][a-f\d]{64}$/i.test(destination)) return fail()
    return {...base,route:route as Item['route'],destination}
  })
  const kinds = new Set(items.map(i=>i.route==='CANCEL'?'refund':i.route==='CLAIM_LINK'?'lock':'direct'))
  if(kinds.size!==1) return fail()
  return {items,kind:[...kinds][0],total}
}
export function endpoint(r:Review){
  if(r.kind==='refund') return 'claims/'+r.items[0].claim_id+'/cancel'
  return r.kind==='lock'?'claims/create':'payments/direct'
}
