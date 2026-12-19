import {start,finish,click,wait,key,saveKey} from './driver.mjs'
import assert from 'node:assert/strict'
const pages=[]
await finish(pages,async()=>{
 const p=await start(1,null,false)
 pages.push(p)
 assert.equal(await p.evaluate(()=>window.game===undefined),true)
 await click(p,'play')
 await p.waitForSelector('#skipFilm')
 await key(p,'Space')
 await p.waitForSelector('#hud')
 await p.waitForTimeout(1100)
 await key(p,'p')
 await p.click('#pause [data-page="settings"]')
 await click(p,'quality')
 for(const setting of ['Medium','High','Ultra','Low']) {
   const b=p.locator('[data-preset="'+setting+'"]')
   await b.click()
   assert.equal(await b.getAttribute('aria-pressed'),'true')
 }
 await click(p,'backPage')
 await click(p,'exportStreet')
 await p.waitForSelector('#saveData')
 const raw=await p.inputValue('#saveData')
 const save=JSON.parse(raw)
 assert.equal(save.state.sold,0)
 await click(p,'cancelTransfer')
 console.log('Clean release boots, graphics presets apply, exported valid save')
 await click(p,'importStreet')
 await p.fill('#saveData','partial')
 await click(p,'acceptTransfer')
 assert.match(await p.textContent('#saveTitle'),/Could not load/)
 await click(p,'cancelTransfer')
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.sold,saveKey),0)
 const test=JSON.parse(raw);test.state.sold=31;test.state.wallet=31
 const load=async(backup,select)=>{
   await click(p,'importStreet')
   if(select)await p.setInputFiles('#streetFile',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(backup)})
   else{
     await p.fill('#saveData',backup);await click(p,'acceptTransfer')
   }
   await p.waitForFunction(()=>document.querySelector('#acceptTransfer').textContent==='Load street')
   await Promise.all([p.waitForEvent('domcontentloaded'),click(p,'acceptTransfer')])
   await p.waitForSelector('#play')
 }
 await load(JSON.stringify(test),false)
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.sold,saveKey),31)
 await p.click('#menu [data-page="settings"]')
 await load(raw,true)
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.sold,saveKey),0)
 assert.equal(await p.evaluate(k=>JSON.parse(localStorage.getItem(k+':before-import')).state.sold,saveKey),31)
 console.log('Invalid import refused, paste and file recovery passed, previous save backed up')
})
