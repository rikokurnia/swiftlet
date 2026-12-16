const {chromium}=require('playwright-core')
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const root=path.resolve(__dirname,'../unpacked')
const {content_security_policy:csp}=require(root+'/manifest.json')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({viewport:{width:400,height:600}})
 p.setDefaultTimeout(3500)
 const errors=[],calls=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))})
 let online=true
 await p.route('**/*',async route=>{
  const url=new URL(route.request().url())
  if(url.pathname.startsWith('/api/')){
    calls.push(url.pathname)
    if(!online)return route.fulfill({status:503})
    let json={}
    if(url.pathname.endsWith('/status'))json={address:'ckt1example7q2p',balance_ckb:'1250',active_claims:[{id:'example',amount_ckb:'1',recipient_label:'Test',status:'HELD'}]}
    if(url.pathname.endsWith('/chat')){
      await new Promise(r=>setTimeout(r,1200))
      json={confirmation_card:{recipient_label:'Maya Chen',route:'FIBER_KEYSEND',destination:'02'+'a'.repeat(64),amount_ckb:120}}
    }
    if(url.pathname.endsWith('/contacts'))json=[{id:'test',name:'Test contact',ckb_address:'ckt1example'}]
    return route.fulfill({json,headers:{'Access-Control-Allow-Origin':'https://extension.test','Access-Control-Allow-Credentials':'true','Access-Control-Allow-Headers':'content-type'}})
  }
  const file=root+url.pathname
  if(!fs.existsSync(file))return route.fulfill({status:404})
  return route.fulfill({path:file,headers:{'Content-Security-Policy':csp.extension_pages}})
 })
 const snap=async(name,wait=650)=>{
   await p.waitForTimeout(wait)
   await p.screenshot({path:'swiftlet-'+name+'.png'})
   const size=await p.evaluate(()=>{const s=document.querySelector('.scroll')||document.querySelector('main');return [s.clientWidth,s.scrollWidth,s.clientHeight,s.scrollHeight]})
   console.log(name,size)
   assert.equal(size[0],size[1],name+' must fit horizontally')
   assert.equal(size[2],size[3],name+' must fit vertically')
 }
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 await p.goto('https://extension.test/index.html')
 await snap('welcome')
 await click('Open Swiftlet')
 await snap('modes')
 await p.getByRole('button',{name:/Try the demo/}).click()
 await click('Skip tour')
 await click('Hide balance')
 await p.getByText('•••• CKB').waitFor()
 await click('Show balance')
 await snap('home')
 const input=p.getByPlaceholder('Ask Swiftlet...')
 await input.fill('Send 120 CKB to Maya Chen.')
 await click('Send')
 await snap('processing')
 await p.getByText('Review payment').waitFor()
 await snap('review')
 assert(!calls.includes('/api/payments/direct'))
 await click('Edit')
 assert((await input.inputValue()).includes('120'))
 await click('Send')
 await click('Confirm & Send')
 await p.getByText(/Request submitted/).waitFor()
 assert.equal(calls.filter(c=>c==='/api/payments/direct').length,1)
 await click('Links')
 await click('Refund')
 await click('Cancel')
 assert(!calls.some(c=>c.endsWith('cancel')))
 await click('Contacts')
 await p.getByText('Test contact').click()
 assert((await input.inputValue()).includes('Test contact'))
 await p.setViewportSize({width:360,height:800})
 await p.goto('https://extension.test/panel.html')
 await snap('panel')
 await p.setViewportSize({width:420,height:660})
 await snap('wide')
 await p.setViewportSize({width:420,height:600})
 await snap('short')
 await p.setViewportSize({width:360,height:800})
 online=false
 await click('Activity')
 await snap('offline')
 assert(!await p.getByText('1,250 CKB').count())
 assert.deepEqual(errors,[])
 console.log('PASS')
 }finally{await browser.close()}
})()
