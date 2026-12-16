const test=require('node:test')
const assert=require('node:assert/strict')
const {review,endpoint}=require('../.qa/review.js')
const {balance,format}=require('../.qa/amount.js')

const direct={route:'FIBER_INVOICE',destination:'fibt1test',recipient_label:'Merchant',amount_ckb:'0.00000001'}
const lock={route:'CLAIM_LINK',recipient_label:'Recipient',amount_ckb:'1',expires_at:new Date(Date.now()+60000).toISOString()}

test('unknown balances stay unknown, zero is explicit',()=>{
  assert.equal(balance(),'—')
  assert.equal(balance({balance_ckb:0}),'0')
  assert.equal(balance({channels:[{local_balance:'100000001'},{local_balance:'0x1'}]}),'1.00000002')
})
test('one shannon survives addition beyond safe integer range',()=>{
  const r=review({items:[direct,{...direct,amount_ckb:'990000000'}]})
  assert.equal(format(r.total),'990,000,000.00000001')
  assert.equal(endpoint(r),'payments/direct')
})
test('untrusted card fields cannot override the route',()=>{
  const r=review({...direct,claim_id:'anything',url:'extra'})
  assert.deepEqual(r.items[0],{...direct,memo:undefined})
})
test('reject invalid precision and nonpositive amounts',()=>{
  for(const amount_ckb of ['1.000000001',-1,'0','1e3',null,[],{},NaN]) assert.throws(()=>review({...direct,amount_ckb}))
})
test('reject ambiguous destinations and mixed routes',()=>{
  assert.throws(()=>review({items:[direct,lock]}))
  assert.throws(()=>review({...direct,destination:''}))
  assert.throws(()=>review({...direct,route:'FIBER_TO_L1'}))
  assert.throws(()=>review({...direct,route:'FIBER_KEYSEND'}))
})
test('lock requires future expiry and refunds require one valid claim',()=>{
  assert.equal(endpoint(review(lock)),'claims/create')
  assert.throws(()=>review({...lock,expires_at:new Date(0).toISOString()}))
  const refund={...lock,route:'CANCEL',claim_id:'a-1'}
  assert.equal(endpoint(review(refund)),'claims/a-1/cancel')
  assert.throws(()=>review({...refund,claim_id:'../other'}))
  assert.throws(()=>review({items:[refund,refund]}))
})
