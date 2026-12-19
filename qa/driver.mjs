import {chromium} from 'playwright-core'
import {strict as assert} from 'node:assert'
export const url='http://localhost:54362/'
export const saveKey='billion-lemons:street-1'
export const errors=[]
export const browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio','--disk-cache-size=4194304','--disable-gpu-shader-disk-cache','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
export const wait=(p,fn,v,t=25000)=>p.waitForFunction(fn,v,{timeout:t})
export const key=(p,k)=>p.keyboard.press(k)
export const click=(p,k)=>p.click('#'+k)
export const state=p=>p.evaluate(()=>game.state)
export const info=p=>p.evaluate(()=>({
  menu:!document.getElementById('menu').hidden,
  lobby:document.getElementById('crewLobby')?.open,
  detail:document.getElementById('roomDetail')?.textContent?.slice(0,74),
  active:window.game?.active,guest:window.game?.crew.guest,count:window.game?.crew.count,
  sold:window.game?.state.sold,balance:window.game?.state.wallet,hands:window.game?.state.hands,
  cups:window.game?.state.cups,action:window.game?.action,mode:window.game?.finale?.mode,
  progress:window.game?.finale?.progress?.stage,
  alone:!window.patch?.rooms
})).catch(()=>null)
export const warp=async(p,action,...v)=>{
  await p.evaluate(pos=>game.warp(...pos),v)
  if(action)await wait(p,a=>game.action===a,action,10000)
  await p.waitForTimeout(230)
}
export const start=async(n,initial=null,observe=true,code='')=>{
  const ctx=await browser.newContext({viewport:{width:920,height:560}})
  const p=await ctx.newPage()
  p.setDefaultTimeout(65000)
  p.on('pageerror',e=>{const msg=e.message.slice(0,160);errors.push(msg);console.log('Game error',n,msg)})
  p.on('console',msg=>{if(msg.type()==='error'){const t=msg.text().replace(/https?:\/\/\S+/g,'[URL]').slice(0,160);console.log('Console',n,t);errors.push(t)}})
  p.on('requestfailed',r=>console.log('Connection notice',n,new URL(r.url()).hostname,r.failure()?.errorText))
  await p.addInitScript(([save,k,join])=>{
    if(!sessionStorage.getItem('qaBoot')){
      sessionStorage.setItem('qaBoot','1')
      if(join)sessionStorage.setItem('billion-lemons:next-room',join)
      localStorage.setItem('billion-lemons:options-1',JSON.stringify({quality:'Low',motion:false,muted:true}))
      if(save)localStorage.setItem(k,JSON.stringify(save))
    }
    // Keep each co-op client focused during headless testing.
    let el=null
    const set=e=>{el=e;document.dispatchEvent(new Event('pointerlockchange'))}
    Object.defineProperty(document,'pointerLockElement',{get:()=>el})
    Element.prototype.requestPointerLock=function(){set(this);return Promise.resolve()}
    document.exitPointerLock=()=>set(null)
  },[initial,saveKey,code])
  if(observe) await p.route(url+'**',async route=>{
    if(route.request().resourceType()!=='document')return route.continue()
    const res=await route.fetch()
    const text=await res.text()
    const patched=text.replace(/=\{crew:(\w+),guests:(\w+),camera:/,'=window.game={crew:$1,guests:$2,camera:')
    assert.notEqual(patched===text,true,'test hook missing')
    await route.fulfill({response:res,body:patched})
  })
  await p.goto(url+'?test='+n+(n>2&&!process.env.ALL_GPU?'&gl':''),{waitUntil:'domcontentloaded',timeout:90000})
  await p.waitForSelector('#play',{timeout:40000}).catch(async e=>{
    console.log('Startup',n,await p.evaluate(()=>({message:document.getElementById('wait')?.textContent?.trim().slice(0,190),canvas:!!document.querySelector('canvas'),game:!!window.game})))
    throw e
  })
  console.log('Ready',n,await p.evaluate(()=>[!!window.patch?.rooms,!!window.game,document.querySelector('#friends')?.hidden,window.game?.renderer.backend.isWebGPUBackend?'WebGPU':'WebGL']))
  return p
}
export async function roomReady(p) {
 await wait(p,()=>!document.getElementById('enterRoom')?.hidden||document.getElementById('roomHeading')?.textContent==='Room closed',null,45000)
 const code=await p.textContent('#roomHeading')
 if(!/^Room [A-Z0-9]{6}$/.test(code))throw Error('Could not join: '+await p.textContent('#roomDetail'))
 return code.slice(5)
}
export async function host(p) {
  await click(p,'friends')
  await click(p,'hostRoom')
  const code=await roomReady(p)
  console.log('Private room created')
  await click(p,'enterRoom')
  await p.waitForSelector('#hud')
  return code
}
export async function join(p,code){
  await click(p,'friends')
  await p.fill('#roomCode',code.toLowerCase())
  await Promise.all([p.waitForEvent('domcontentloaded'),p.click('#guestRoom button')])
  await p.waitForSelector('#crewLobby[open]')
  assert.equal(await roomReady(p),code)
  await click(p,'enterRoom')
  await p.waitForSelector('#hud')
  console.log('Guest joined with room code')
}
export async function finish(pages,fn) {
 try {await fn();assert.deepEqual(errors,[])}
 catch(e){
  console.log('FAIL',e.name,String(e.message).slice(0,230),String(e.stack).split('\n').filter(t=>t.includes('.mjs:')).slice(-3))
  for(const p of pages)if(p&&!p.isClosed())console.log('At failure',await info(p))
  process.exitCode=1
 }finally{await browser.close()}
}
