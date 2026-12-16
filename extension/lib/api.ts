export const origin = process.env.NEXT_PUBLIC_SWIFTLET_ORIGIN || 'https://swiftlet.vercel.app'

export async function api<T>(path:string, body?:unknown, method = body ? 'POST' : 'GET'):Promise<T> {
  const response = await fetch(origin+'/api/'+path, {
    credentials:'include', cache:'no-store', redirect:'error', method,
    signal: AbortSignal.timeout(100000),
    headers:{'X-Swiftlet-Session':localStorage.swiftletSession ||= crypto.randomUUID(),...(body ? {'Content-Type':'application/json'} : {})},
    body:body ? JSON.stringify(body) : undefined
  })
  if (!response.ok) throw Error(response.status === 401 ? 'Connect your wallet in Swiftlet.' : 'Swiftlet is unavailable. Try again later.')
  if (response.status === 204) return undefined as T
  return response.json()
}
export type Contact = {id:string,name:string,ckb_address?:string,fiber_pubkey?:string}
export type RecordItem = {
  id:string,recipient_label:string,amount_ckb:string|number,status:string,memo?:string,
  created_at?:string,expires_at?:string,payment_hash?:string,fiber_payment_hash?:string,
  settlement_tx_hash?:string,l1_tx_hash?:string,claim_mode?:string,route?:string
}
export type Wallet = {
  address?:string, ckb_address?:string, balance_ckb?:number|string, available_balance_ckb?:number|string,
  channels?:{local_balance:string}[], active_claims?:RecordItem[], claims?:RecordItem[],
  activity?:RecordItem[], direct_payments?:RecordItem[], funding_tx_hash?:string
}
export const linkFor = (id:string) => origin+'/claim/'+encodeURIComponent(id)
export const short = (s:string) => s.length>13 ? s.slice(0,5)+'…'+s.slice(-5) : s
export const list = <T,>(data:T[]|undefined) => Array.isArray(data) ? data : []
