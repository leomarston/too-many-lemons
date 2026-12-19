import {start,host,join,wait,key,click,warp,state,finish,saveKey} from './driver.mjs'
import {strict as assert} from 'node:assert'
import {drive} from './run-keys.mjs'
import {catalogue} from '../src/progression.js'
const pages=[]
await finish(pages,async()=>{
 const h=await start(1,{state:{workshopVersion:1,sold:999999970,wallet:514689280,hopper:29,owned:catalogue.map(c=>c.id),motorOn:true,doorOpen:true}});pages.push(h)
 const code=await host(h)
 const g=await start(2,{state:{workshopVersion:1,sold:97,wallet:50}});pages.push(g)
 await join(g,code)
 for(const p of pages)await wait(p,()=>game.state.sold===999999999&&game.plant.supply()===1)
 console.log('Both players at 999,999,999 with a single lemon left, automatic press stopped')
 await warp(g,'last',.65,1.59,-6.16,.65,.157,-7.76)
 await key(g,'e')
 await wait(h,()=>[...game.crew.players.values()].some(p=>p.bag.lastHand))
 await wait(g,()=>game.state.lastHand&&game.state.hands===1)
 await g.waitForTimeout(700)
 console.log('Guest claimed last lemon, host sees no duplicate')
 await warp(g,'cut',8.65,1.59,10.29,8.65,1,9.25)
 await g.keyboard.down('e')
 await wait(g,()=>game.state.cups===1,null,42000)
 await g.keyboard.up('e')
 await wait(h,()=>[...game.crew.players.values()].some(p=>p.bag.cups===1))
 await g.waitForTimeout(850)
 await warp(g,'sell',5.48,1.59,13.05,6.94,1,13.05)
 await key(g,'e')
 for(const p of pages)await wait(p,()=>['renew','ready'].includes(game.finale?.mode))
 console.log('Guest made final sale and both reached the film')
 for(const p of pages)if(await p.evaluate(()=>game.finale.mode==='renew'))await key(p,'Space')
 for(const p of pages)await wait(p,()=>game.finale?.mode==='ready')
 await key(h,'w')
 await wait(g,()=>game.finale?.mode==='run')
 await drive(g)
 for(let i=1;i<=4;i++){
   await wait(g,n=>game.finale.progress.stage>=n,i,65000)
   console.log('Guest checkpoint',i,await g.evaluate(()=>[game.finale.progress.attempts,game.finale.progress.timer,game.crew.race]))
 }
 await wait(g,()=>game.finale.mode==='desk')
 await g.waitForTimeout(700)
 for(const k of ['e','e','d','e']){await key(g,k);await g.waitForTimeout(730)}
 for(const p of pages)await wait(p,()=>game.finale.mode==='credits')
 for(const p of pages){
   await key(p,'Space');await p.waitForSelector('#ending')
   assert.match(await p.innerText('#ending'),/1,000,000,000 cups sold/)
   assert.ok((await state(p)).celebrated)
 }
 const persisted=await h.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,saveKey)
 assert.ok(persisted.celebrated&&persisted.finished&&persisted.sold===1e9)
 assert.equal(await g.evaluate(k=>JSON.parse(localStorage.getItem(k)).state.sold,saveKey),97)
 console.log('GUEST WIN. Both scorecards at one billion, host save complete, guest solo save preserved.')
})
