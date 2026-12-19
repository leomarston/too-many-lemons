import {browser,host,join,wait,click,key,finish,saveKey,errors} from './driver.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const pages=[]
const touch=process.argv.includes('--touch')
const url=pathToFileURL(resolve('build/index.html')).href
await finish(pages,async()=>{
 const ctx=await browser.newContext(touch
   ? {viewport:{width:844,height:390},hasTouch:true,isMobile:true}
   : {viewport:{width:1000,height:600}})
 const add=async()=>{
   const p=await ctx.newPage()
   p.setDefaultTimeout(55000)
   p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
   p.on('console',m=>{ if(m.type()==='error')errors.push(m.text().slice(0,120))})
   pages.push(p)
   await p.addInitScript(()=>{
    localStorage.setItem('billion-lemons:options-1',JSON.stringify({quality:'Low',motion:false,muted:true}))
   })
   await p.goto(url);await p.waitForSelector('#play')
   assert.ok(await p.evaluate(()=>!window.game&&!window.patch))
   return p
 }
 const h=await add()
 const code=await host(h)
 if(touch) await h.tap('#pad-pause')
 else {
   await key(h,'p')
   if(!await h.isVisible('#pause'))await key(h,'p')
 }
 await h.waitForSelector('#pause')
 const g=await add()
 await join(g,code)
 await g.waitForFunction(()=>document.getElementById('crewBadge').textContent.includes('2/4'))
 if(touch){
   await g.setViewportSize({width:390,height:844})
   await g.tap('#pad-wave')
   if(process.env.SHOTS) await g.screenshot({path:'test-output/crew.jpg'})
   await g.tap('#pad-pause')
 } else await key(g,'p')
 await g.waitForSelector('#pause')
 if(touch)await g.tap('#roomMenu')
 else await click(g,'roomMenu')
 assert.equal(await g.isVisible('#copyRoom'),false)
 if(touch)await g.tap('#leaveRoom')
 else await click(g,'leaveRoom')
 await g.waitForSelector('#play')
 console.log('Standalone copy: two real file tabs joined and returned to title without access to Patch.')
})
