import {start,host,join,wait,key,click,finish,saveKey} from './driver.mjs'
import assert from 'node:assert/strict'
const pages=[]
await finish(pages,async()=>{
 const h=await start(1,null,false); pages.push(h)
 const code=await host(h)
 await key(h,'p');await click(h,'roomMenu')
 assert.ok(await h.isVisible('#copyRoom'))
 await h.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async v=>{window.inviteCopy=v}}})})
 await click(h,'copyRoom')
 await h.waitForTimeout(800)
 console.log('Patch invite result',await h.evaluate(()=>({label:document.getElementById('copyRoom').innerText,clipboardWithRoom:!!window.inviteCopy?.includes('room='),fallback:document.getElementById('roomDetail').innerText.startsWith('Share the room')})))
 const g=await start(2,null,false);pages.push(g)
 await join(g,code)
 await wait(g,()=>document.getElementById('crewBadge').innerText.includes('2/4'))
 await click(h,'enterRoom')
 await wait(h,()=>document.getElementById('crewBadge').innerText.includes('2/4'))
 console.log('Exact production bytes: real host and guest joined without the test hook.')
})
