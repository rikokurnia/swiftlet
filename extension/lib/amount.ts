const unit = 100000000n
export function shannons(value:unknown){
  const [whole, fraction=''] = String(value).split('.')
  if (!/^\d+(\.\d{1,8})?$/.test(String(value))) throw Error('Invalid CKB amount')
  return BigInt(whole)*unit + BigInt(fraction.padEnd(8,'0'))
}
export function format(value:bigint){
  const digits = (value%unit).toString().padStart(8,'0').replace(/0+$/,'')
  return (value/unit).toLocaleString('en-US') + (digits ? '.'+digits : '')
}
export function balance(wallet?:{available_balance_ckb?:unknown,balance_ckb?:unknown,channels?:{local_balance:string}[]}){
  try{
    const amount = wallet?.available_balance_ckb ?? wallet?.balance_ckb
    if (amount != null) return format(shannons(amount))
    if (wallet?.channels) return format(wallet.channels.reduce((sum,c)=>sum+BigInt(c.local_balance),0n))
  }catch{}
  return '—'
}
