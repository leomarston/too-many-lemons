import {readFileSync, writeFileSync, mkdirSync, unlinkSync} from 'node:fs'
import assert from 'node:assert/strict'
import {browser, errors, warp, wait, info} from './driver.mjs'

const dir = new URL('../test-output/', import.meta.url)
mkdirSync(dir, {recursive:true})
// The observer exists only in a temporary QA copy, never in the shipped game.
const html = readFileSync(new URL('../build/index.html', import.meta.url), 'utf8')
const observed = html.replace(/=\{crew:(\w+),guests:(\w+),camera:/, '=window.game={crew:$1,guests:$2,camera:')
assert.ok(html !== observed)
const target = new URL('phone-'+process.pid+'.html',dir)
writeFileSync(target,observed)
const landscape = {width:844, height:390}
const portrait = {width:390, height:844}
const compact = {width:667, height:375}
const p = await browser.newPage({isMobile:true,hasTouch:true,viewport:landscape,deviceScaleFactor:2})
const session = await p.context().newCDPSession(p)
if(process.env.AUDIO_QA) {
  await session.send('WebAudio.enable')
  for (const event of ['contextCreated','contextChanged'])
    session.on('WebAudio.'+event, ({context})=>console.log('Audio',context.contextState))
}
p.on('pageerror',e=>{ console.error(e.message.slice(0,130)); errors.push(e.message.slice(0,130)) })
p.on('console',e=>{ if (e.type()==='error') console.log('console',e.text().slice(0,145)) })
p.setDefaultTimeout(15000)
const snap = async name=>{
  await p.waitForTimeout(355)
  if(process.env.SHOTS || name==='failed')
    await p.screenshot({path:'test-output/'+name+'.jpg',quality:85,scale:'css'})
}
const tap = sel=>p.tap(sel)
const size = async dimensions=>{
  await p.setViewportSize(dimensions)
  await p.waitForTimeout(140)
}
const point = async (id,sel)=>{
  await p.waitForSelector(sel)
  const b=await p.locator(sel).boundingBox()
  assert.ok(b,sel+' is hidden')
  return {id,x:b.x+b.width/2,y:b.y+b.height/2}
}
const send = (type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints})
const use = ()=>tap('#pad-use')
const press = async (until)=>{
  await send('Start',await point(1,'#pad-use'))
  await wait(p,until)
  await send('End')
}
const sell = async n=>{
  await warp(p,'sell',5.48,1.59,13.05,6.94,1,13.05)
  await use()
  await wait(p,v=>game.state.sold===v,n)
}
const cut = async ()=>{
  await warp(p,'cut',8.65,1.59,10.29,8.65,1,9.25)
  await press(()=>game.state.cups===1)
  await wait(p,()=>!game.tool.working)
}
try {
  await p.goto(target.href+(process.argv.includes('--gpu')?'':'?gl'),{waitUntil:'domcontentloaded'})
  await p.waitForSelector('#play',{timeout:45000})
  if (process.argv.includes('--machines')) {
    await machines()
  } else {
    if (process.argv.includes('--finale')) {
      await tap('#play')
      await tap('#skipFilm')
      await p.waitForSelector('#pad-use')
    } else await street()
    await finale()
  }
  assert.deepEqual(errors,[])
} catch(e) {
  console.log(await info(p),await p.evaluate(()=>[window.game?.pos,window.game?.camera.rotation.y,window.game?.plant.operator]))
  await snap('failed')
  throw e
} finally {
  await browser.close()
  unlinkSync(target)
}

async function street(){
  await snap('menu')
  await size(portrait)
  await snap('smallmenu')
  await tap('#menu [data-page=settings]')
  await snap('settings')
  await tap('#quality')
  await snap('graphics')
  await size(landscape)
  await snap('largegraphics')
  await tap('#backPage')
  await tap('#closePage')
  await tap('#play')
  await p.waitForSelector('#skipFilm')
  await snap('opening')
  await tap('#skipFilm')
  await p.waitForSelector('#pad-use')
  await snap('street')
  console.log('Loaded',await p.evaluate(()=>[innerWidth,innerHeight,game.renderer.backend.isWebGPUBackend,document.querySelector('#quality').textContent]))
  const ring=await point(1,'#pad-ring')
  const go={...ring,y:ring.y-45}
  const look={id:2,x:500,y:162}
  const pose=()=>p.evaluate(()=>[game.pos.z,game.camera.rotation.y])
  const [z,yaw]=await pose()
  await send('Start',ring)
  await send('Start',ring,look)
  await send('Move',go,{...look,x:591})
  await p.waitForTimeout(435)
  await snap('moving')
  const after=await pose()
  assert.ok(Math.abs(z-after[0])>.35,'Stick should move')
  assert.ok(Math.abs(yaw-after[1])>.13,'Drag should turn while moving')
  await send('Cancel')
  await p.waitForTimeout(510)
  assert.ok(await p.evaluate(()=>Math.hypot(game.vel.x,game.vel.z)<.1))
  await tap('#pad-aim')
  await tap('#pad-pause')
  await snap('pause')
  await size(portrait)
  await snap('smallpause')
  await tap('#pause [data-page=help]')
  await snap('help')
  await tap('#closePage')
  await tap('#resume')
  await snap('smallstreet')
  await warp(p,'take',4,1.59,-7.42,4,.44,-9.4)
  await snap('hill')
  await use()
  await wait(p,()=>game.state.hands===1)
  await snap('picked')
  await wait(p,()=>!game.tool.reaching)
  await send('Start',await point(1,'#pad-exit'))
  await wait(p,()=>game.launcherTool.aiming)
  await size(landscape)
  await send('Cancel')
  await wait(p,()=>!game.launcherTool.aiming)
  assert.equal(await p.evaluate(()=>game.state.hands),1,'Rotating while aiming must not throw')
  await size(portrait)
  await cut()
  await sell(1)
  console.log('Two fingers, pause, rotation, picking, hand squeeze and selling passed')
  await size(compact)
  await warp(p,'garage',13.24,1.59,9.35,16,1.34,9.35)
  await use()
  await wait(p,()=>game.bay.open)
  await p.evaluate(()=>Object.assign(game.state,{wallet:3,sold:3}))
  await warp(p,'shop',18.93,1.59,9.35,21,1.23,9.35)
  await use()
  await p.waitForSelector('#order')
  await snap('compactshop')
  assert.deepEqual(await p.evaluate(()=>[game.state.wallet,game.state.tier]),[3,0],
    'Opening the shop over Buy must not purchase anything')
  await tap('#depart')
  await warp(p,'shop',18.93,1.59,9.35,21,1.23,9.35)
  await send('Start',await point(1,'#pad-use'))
  await p.waitForSelector('#order')
  await p.waitForTimeout(300)
  await send('End')
  await p.waitForTimeout(300)
  assert.deepEqual(await p.evaluate(()=>[game.state.wallet,game.state.tier]),[3,0],
    'Releasing the action button over Buy must not purchase anything')
  await size(landscape)
  await snap('shop')
  await size(portrait)
  await snap('smallshop')
  await tap('#order')
  await wait(p,()=>game.state.tier===1)
  const page=await point(1,'#pages')
  await send('Start',{...page,y:page.y+95})
  for(let i=1;i<=8;i++) await send('Move',{...page,y:page.y+95-i*25})
  await send('End')
  await wait(p,()=>document.querySelector('#pages').scrollTop>50)
  assert.equal(await p.evaluate(()=>game.state.tier),1)
  await tap('#depart')
  await wait(p,()=>!game.shop.open)
  await warp(p,'take',4,1.59,-7.42,4,.44,-9.4)
  await use()
  await wait(p,()=>game.state.hands===1)
  await warp(p,'twist',6.47,1.59,8.29,6.47,1,7.03)
  await snap('juicer')
  await press(()=>game.state.drink===1)
  await wait(p,()=>game.action==='fill')
  await use()
  await wait(p,()=>!game.plant.busy&&game.state.cups===1)
  await sell(4)
  console.log('Touch purchase, hand juicer, fill and sell passed')
}

async function finale() {
  await size(landscape)
  await p.evaluate(()=>{
    Object.assign(game.state,{sold:999999999,hands:0,drink:0,cups:0})
    game.plant.updateStock()
  })
  await warp(p,'last',.65,1.59,-6.16,.65,.157,-7.76)
  await use()
  await wait(p,()=>game.state.lastHand && game.state.hands===1)
  await cut()
  await sell(1e9)
  await wait(p,()=>game.finale?.mode==='renew')
  await snap('lastfilm')
  await tap('#pad-skip')
  await wait(p,()=>game.finale.mode==='ready')
  await snap('run')
  await tap('#pad-pause')
  await wait(p,()=>game.finale.progress.paused)
  await tap('#finalResume')
  await wait(p,()=>!game.finale.progress.paused)
  console.log('Last lemon, final delivery and pause passed')
  const base=await point(1,'#pad-ring')
  const forward={...base,y:base.y-37}, jump=await point(2,'#pad-jump')
  // Drive both thumbs using the course markers in play-finale, without
  // advancing the clock or moving the character from outside the game.
  const lanes=[[89,97,2.65],[97,110,-2.6],[110,123,2.65],[123,136,-2.6],[136,148,2.57],
    [156,167,2.48],[167,181,-2.48],[181,195,2.48],[195,209,-2.48],[209,223,2.48],
    [272,283,2.6],[283,294,-2.5]]
  let prev=0, pressed=false, stage=0
  await send('Start',forward)
  for(let i=0;i<10500;i++) {
    const {runner:r,stage:at,attempts}=await p.evaluate(()=>game.finale.progress)
    if(at!==stage) console.log('Reached stage',stage=at,'after',attempts,'retries')
    if(at===4) break
    assert.ok(attempts<4,'Runner stuck at '+r.s)
    const s=r.s
    const x=lanes.find(([a,b])=>s>=a&&s<b)?.[2]||0
    const d=x-r.x-r.dx*.075
    const direction=Math.abs(d)<.20?0:Math.sign(d)
    const point={...forward,x:forward.x+direction*33}
    const jumping=[16,33,53,68,265,302,26,43,86,249,314].some(a=>a-s<4.3&&a>s)
    if(jumping!==pressed) {
      if(jumping) await send('Start',point,jump)
      else {
        await send('End')
        await send('Start',point)
      }
      pressed=jumping
    } else if(prev!==direction) await send('Move',point)
    prev=direction
    await p.waitForTimeout(22)
  }
  await send('End')
  await wait(p,()=>game.finale.mode==='desk')
  await snap('desk')
  await size(portrait)
  await snap('smalldesk')
  for(const key of ['stop','left','right']){
    await send('Start',await point(1,'#pad-'+key))
    await send('End')
    await p.waitForTimeout(610)
    if(key==='stop') await snap('desk1')
    if(key==='left') await snap('desk2')
  }
  await wait(p,()=>game.finale.mode==='credits')
  await tap('#pad-skip')
  await p.waitForSelector('#ending')
  await snap('receipt')
  await size(landscape)
  await snap('largereceipt')
  assert.ok(await p.evaluate(()=>game.state.celebrated && game.state.sold===1e9))
  await tap('#ending button')
  await p.waitForSelector('#pad-stick')
  console.log('All factory stages, desk, credits, scorecard and returning to street passed')
}

async function machines(){
  await p.addInitScript(()=>{
    const save=sessionStorage.getItem('qaSave')
    if(save) localStorage.setItem('billion-lemons:street-1',save)
  })
  const resume = async (tier,extra={})=>{
    await p.evaluate(({tier,extra})=>{
      sessionStorage.setItem('qaSave',JSON.stringify({
        state:{workshopVersion:1,sold:10000,wallet:2000,tier,...extra}
      }))
    },{tier,extra})
    await p.reload({waitUntil:'domcontentloaded'})
    await p.waitForSelector('#play',{timeout:45000})
    assert.equal(await p.evaluate(()=>game.state.tier),tier)
    await tap('#play')
    await p.waitForSelector('#pad-stick')
  }
  await resume(11,{load:160})
  await warp(p,'vat',10.99,1.59,11.69,10.99,.34,11.41)
  await use()
  await wait(p,()=>game.state.intake===160&&!game.plant.busy)
  await snap('stomp')
  await tap('#pad-jump')
  await wait(p,()=>game.state.drink===160)
  await use()
  await wait(p,()=>game.state.cargo===160)
  await warp(p,'deliver',5.48,1.59,13.05,6.94,1,13.05)
  await use()
  await wait(p,()=>game.state.sold===10160&&!game.plant.busy)
  await p.waitForTimeout(450)
  console.log('Vat, jump, barrel delivery passed')
  await warp(p,'wardrobe',22.74,1.76,10.2,22.74,1.56,11.94)
  await use()
  await snap('dresser')
  await size(portrait)
  await snap('smalldresser')
  await tap('#wardrobe .shuffle')
  await tap('#wardrobe .wear')
  await warp(p,'playSlots',26.22,1.76,13.31,27.94,1.38,13.31)
  await use()
  await p.waitForTimeout(900)
  await snap('slots')
  await tap('#walk-away')
  await size(landscape)
  console.log('Wardrobe and Lucky Lemon menus passed')
  await resume(16)
  const ring=await point(1,'#pad-ring')
  const drive=async until=>{
    await send('Start',{...ring,y:ring.y-48})
    await wait(p,until)
    await send('End')
  }
  await warp(p,'loader',-4.84,1.59,-.22,-4.84,1,-2.38)
  await use()
  await wait(p,()=>game.plant.driving)
  await drive(()=>game.state.scoop===24000)
  await snap('loader')
  await tap('#pad-exit')
  await wait(p,()=>!game.plant.driving)
  await p.evaluate(()=>game.state.loader={x:3.51,z:-5.11,angle:-1.16})
  await warp(p,'loader',2.28,1.59,-3.99,3.51,1,-5.11)
  await use()
  await use()
  await wait(p,()=>game.state.scoop===0)
  await tap('#pad-exit')
  await warp(p,'roller',-1.85,1.59,6.22,-1.85,1,4.02)
  await use()
  await wait(p,()=>game.state.spread>0)
  await drive(()=>!game.state.spread)
  await tap('#pad-exit')
  console.log('Loader drive, tip, roller, parking passed')
  await resume(21)
  await warp(p,'giant',13.95,1.59,9.42,13.95,1,7.33)
  await tap('#pad-motor')
  await wait(p,()=>!game.state.motorOn)
  await tap('#pad-motor')
  await wait(p,()=>game.state.motorOn)
  console.log('Automatic press toggle passed')
}
