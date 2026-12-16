import { cpSync, readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs'
import sharp from 'sharp'

// Chrome reserves top-level directories beginning with an underscore.
rmSync('unpacked', {recursive: true, force: true})
cpSync('out/_next/static', 'unpacked/runtime/static', {recursive:true})
for (const name of ['index.html','panel.html']) {
  cpSync('out/'+name, 'unpacked/'+name)
}
for (const file of readdirSync('unpacked',{recursive:true})) {
  if (!/\.(js|html|css)$/.test(file)) continue
  const path = 'unpacked/'+file
  const source = readFileSync(path,'utf8').replaceAll('/_next/', '/runtime/')
  if (file.endsWith('.html') && /<script(?![^>]*(src=|type="application\/json"))/i.test(source))
    throw Error('Unexpected inline script')
  writeFileSync(path,source)
}
const origin=process.env.NEXT_PUBLIC_SWIFTLET_ORIGIN || 'https://swiftlet.vercel.app'
if(!/^https:\/\/[a-z0-9.-]+$|^http:\/\/localhost:\d+$/.test(origin))throw Error('Invalid Swiftlet origin')
writeFileSync('unpacked/manifest.json',readFileSync('manifest.json','utf8').replaceAll('https://swiftlet.vercel.app',origin))
cpSync('wallet.js','unpacked/wallet.js')
cpSync('../public/Swiftlet','unpacked/Swiftlet',{recursive:true})
const logo = readFileSync('unpacked/Swiftlet/brand/swiftlet.svg','utf8')
const badge = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" rx="60" fill="#007be9"/>'+logo.replace('<svg ','<svg x="56" y="38" width="144" height="180" ')+'</svg>'
for (const size of [16,32,48,128]) await sharp(Buffer.from(badge)).resize(size).png().toFile('unpacked/'+size+'.png')
