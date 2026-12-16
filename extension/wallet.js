chrome.runtime.onMessageExternal.addListener((data,sender,reply)=>{
  const origin=new URL(chrome.runtime.getManifest().host_permissions[0]).origin
  if(sender.origin!==origin||!/^ckt1[a-z0-9]{40,490}$/.test(data.address))return
  chrome.storage.local.get('pending').then(async({pending})=>{
    if(!pending||pending.nonce!==data.nonce||Date.now()-pending.at>300000)return reply({ok:false})
    await chrome.storage.local.remove('pending')
    await chrome.storage.local.set({address:data.address})
    reply({ok:true})
  })
  return true
})
