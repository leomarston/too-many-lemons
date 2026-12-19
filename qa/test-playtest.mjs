import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { browser, finish, errors, warp, wait, info } from './driver.mjs'
import { playFinale } from './play-finale.mjs'
import { oldCost, allCosts } from './late-run.mjs'

const folder = resolve(process.argv[2] || 'playtest')
const late = resolve(folder, '700 million left.html')
const fresh = resolve(folder, 'From the beginning.html')
const observed = resolve('test-output', 'observed.html')
mkdirSync('test-output', {recursive: true})
const html = readFileSync(late, 'utf8')
const hooked = html.replace(/=\{crew:(\w+),guests:(\w+),camera:/,'=window.game={crew:$1,guests:$2,camera:')
assert.ok(html !== hooked)
writeFileSync(observed, hooked.replaceAll('lemons-pacing-late','lemons-pacing-observed'))
const pages = []
await finish(pages, async () => {
  const p = await browser.newPage({viewport:{width:1280,height:720}})
  pages.push(p)
  p.setDefaultTimeout(50000)
  p.on('pageerror', e => { console.log(e.message.slice(0,150)); errors.push(e.message.slice(0,150)) })
  p.on('console', e => { if(e.type()==='error') console.log(e.text().slice(0,150)) })
  await p.addInitScript(() => {
    for(const name of ['lemons-pacing-late','lemons-pacing-fresh','lemons-pacing-observed'])
      localStorage.setItem(name+':options-1', JSON.stringify({quality:'Low', motion:false, muted:true}))
    localStorage.setItem('billion-lemons:street-1', 'sentinel')
    let el=null
    const set=e=>{el=e;document.dispatchEvent(new Event('pointerlockchange'))}
    Object.defineProperty(document,'pointerLockElement',{get:()=>el})
    Element.prototype.requestPointerLock=function(){set(this);return Promise.resolve()}
    document.exitPointerLock=()=>set(null)
  })
  const key = v => p.keyboard.press(v)
  const open = async path => {
    await p.goto(pathToFileURL(path).href)
    await p.waitForSelector('#play')
  }
  const start = async () => {
    await p.click('#play')
    await p.waitForSelector('#hud')
  }
  const order = async id => {
    await key('e')
    await p.waitForSelector('#order', {timeout:6000})
    assert.equal(await p.getAttribute('.shopPart[aria-pressed=true]', 'data-key'),id)
    console.log(await p.innerText('#details'))
    assert.ok(await p.isEnabled('#order'))
    await p.click('#order')
    await key('q')
    await p.waitForSelector('#hud')
  }
  const saved = () => p.evaluate(()=>JSON.parse(localStorage.getItem('lemons-pacing-late:street-1')).state)
  const isolated = async () => assert.equal(await p.evaluate(()=>localStorage.getItem('billion-lemons:street-1')), 'sentinel')
  try {
    if (!process.argv.includes('--observed-only')) {
      await open(fresh)
      assert.equal(await p.evaluate(()=>localStorage.getItem('lemons-pacing-fresh:street-1')), null)
      await isolated()
      await open(late)
      assert.equal((await saved()).sold,oldCost)
      assert.equal(await p.innerText('#playLabel'),'Continue')
      assert.ok(!await p.evaluate(()=>!!window.game))
      await start()
      await p.waitForTimeout(700)
      await order('giant')
      await wait(p, x => JSON.parse(localStorage.getItem('lemons-pacing-late:street-1')).state.sold >= x,oldCost+3000000)
      const sale = await saved()
      assert.ok(sale.owned.includes('giant') && !sale.owned.includes('twin'))
      await p.reload()
      await p.waitForSelector('#play')
      assert.ok((await saved()).sold >= sale.sold)
      await isolated()
      console.log('Offline files open, purchase and reload correctly. Existing saves isolated.')
    }
    await open(observed)
    await start()
    await wait(p,()=>game.action==='shop')
    await order('giant')
    const advance = (t,goal) => p.evaluate(([seconds,goal])=>{
      const {state:s,plant} = game
      let ticks=0
      const events = []
      let msg=''
      while(ticks < seconds*30 && s.sold < goal){
        ticks++
        s.elapsed+=1/30
        plant.automate(1/30)
        const text=document.getElementById('milestone').textContent
        if (msg!==text){msg=text;events.push([s.sold,msg])}
        if(plant.supply()<1)throw Error('Reserved fruit taken')
      }
      return {seconds:ticks/30, sold:s.sold, wallet:s.wallet, stock:plant.supply(), events}
    },[t,goal])
    const before=await advance(615,allCosts)
    console.log('Ready for Twin drive',before)
    assert.ok(before.seconds > 450 && before.sold >= allCosts && before.sold < allCosts + 4000000)
    await warp(p,'shop',18.93,1.59,9.35,21,1.23,9.35)
    await order('twin')
    const after=await advance(250,999999999)
    console.log('After Twin drive',after)
    assert.ok(after.seconds>115 && after.seconds<180)
    assert.equal(after.sold,999999999)
    assert.equal(after.stock,1)
    assert.equal(after.wallet, after.sold - allCosts)
    await warp(p,'last',0.65,1.59,-6.16,0.65,0.157,-7.76)
    await key('e')
    await wait(p,()=>game.state.lastHand && game.state.hands===1)
    await warp(p,'cut',8.65,1.59,10.29,8.65,1,9.25)
    await p.keyboard.down('e')
    await wait(p,()=>game.state.cups===1)
    await p.keyboard.up('e')
    await warp(p,'sell',5.48,1.59,13.05,6.94,1,13.05)
    await key('e')
    await wait(p,()=>game.state.finished)
    console.log('Final hand sale complete')
    await playFinale(p)
    const score = await p.innerText('#ending')
    assert.ok(score.includes('700,947,781') && score.includes('299,052,219'))
    await isolated()
    console.log('Finished the factory run, verified scorecard and save.')
  } catch (err) {
    console.log('Browser state',await info(p))
    await p.screenshot({path:'test-output/failure.jpg',quality:78})
    throw err
  }
})
