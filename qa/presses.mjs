import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { browser, errors, finish, host, join, key, saveKey, state, wait, warp } from './driver.mjs'

// Exercise the built game in a separate browser profile, including its save
// and room code. The observation hook exists only in this temporary copy.
const folder = new URL('../test-output/', import.meta.url)
mkdirSync(folder, { recursive: true })
const target = new URL('presses-' + process.pid + '.html', folder)
const html = readFileSync(new URL('../build/index.html', import.meta.url), 'utf8')
const observed = html.replace(/=\{crew:(\w+),guests:(\w+),camera:/, '=window.game={crew:$1,guests:$2,camera:')
assert.notEqual(html === observed, true)
writeFileSync(target, observed)
const pages = []
const initial = {
  workshopVersion: 1, doorOpen: true, sold: 78, wallet: 56, tier: 3,
  intake: 4, docked: 'twist', load: 3, drink: 1, source: 'twist',
}
const lever = [7.53, 1.59, 8.25, 7.53, 1, 7.03]
const batch = s => [s.load, s.intake, s.docked, s.slices, s.drink, s.source, s.sold]
async function open(context, fixture) {
  const p = await context.newPage()
  pages.push(p)
  p.setDefaultTimeout(45000)
  p.on('pageerror', e => errors.push(e.message.slice(0, 150)))
  await p.addInitScript(([k, seed]) => {
    if (seed && !sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1')
      localStorage.setItem(k, JSON.stringify({ state: seed }))
      localStorage.setItem('billion-lemons:options-1', JSON.stringify({quality:'Low', motion:false, muted:true}))
    }
    // Keep the two local room tabs focused.
    let locked = null
    Object.defineProperty(document, 'pointerLockElement', {get: () => locked})
    Element.prototype.requestPointerLock = async function () { locked = this }
    document.exitPointerLock = () => { locked = null }
  }, [saveKey, fixture])
  await p.goto(target.href + '?gl', {waitUntil: 'domcontentloaded'})
  await p.waitForSelector('#play')
  return p
}

async function desktop() {
  const ctx = await browser.newContext({viewport:{width:1024, height:600}})
  const p = await open(ctx, initial)
  await p.click('#play')
  await p.waitForSelector('#hud')
  await warp(p, 'shop', 18.93, 1.59, 9.35, 21, 1.23, 9.35)
  await key(p, 'e')
  await p.click('[data-key="lever"]')
  await p.click('#order')
  await key(p, 'q')
  assert.ok((await state(p)).owned.includes('lever'))
  await warp(p, 'lever', ...lever)
  assert.deepEqual(batch(await state(p)), [3,4,'twist',0,1,'twist',78])
  await key(p, 'e')
  await wait(p, () => game.state.drink === 2 && !game.plant.busy)
  assert.deepEqual(batch(await state(p)), [0,6,'lever',0,2,'lever',78])
  await key(p, 'p')
  await p.reload({waitUntil: 'domcontentloaded'})
  await p.click('#play')
  await p.waitForSelector('#hud')
  assert.deepEqual(batch(await state(p)), [0,6,'lever',0,2,'lever',78])
  await warp(p, 'lever', ...lever)
  await p.keyboard.down('e')
  await wait(p, () => game.state.drink === 8 && !game.plant.busy, null, 45000)
  await p.keyboard.up('e')
  assert.deepEqual(batch(await state(p)), [0,0,'',0,8,'lever',78])
  await wait(p, () => game.action === 'fill')
  await key(p, 'e')
  await wait(p, () => game.state.cargo === 8)
  await warp(p, 'deliver', 5.48, 1.59, 13.05, 6.94, 1, 13.05)
  await key(p, 'e')
  await wait(p, () => !game.plant.busy && game.state.sold === 86)
  assert.equal((await state(p)).wallet, 56 - 12 + 8)
  console.log('Workshop purchase, one E stroke, reload, hold to finish and sell passed')
  await ctx.close()
}

async function phone() {
  const ctx = await browser.newContext({viewport:{width:844, height:390}, hasTouch:true, isMobile:true})
  const p = await open(ctx, {...initial, tier:6})
  await p.tap('#play')
  await p.waitForSelector('#pad-stick')
  await warp(p, 'chop', 8.68, 1.59, 8.22, 8.68, 1, 7.03)
  await p.tap('#pad-use')
  await wait(p, () => game.state.drink === 8 && !game.plant.busy)
  assert.deepEqual(batch(await state(p)), [0,0,'',0,8,'lever',78])
  console.log('Single touch moved the previous batch, chopped and pressed a row')
  await ctx.close()
}

async function room() {
  const ctx = await browser.newContext({viewport:{width:920, height:560}})
  const h = await open(ctx, {...initial, tier:4, load:0})
  const code = await host(h)
  const g = await open(ctx)
  await join(g, code)
  await wait(g, () => game.crew.count === 2 && game.state.intake === 4)
  await warp(g, 'lever', ...lever)
  await warp(h, 'twist', 6.47, 1.59, 8.29, 6.47, 1, 7.03)
  await key(h, 'e')
  await wait(g, () => game.crew.occupied('twist'))
  await key(g, 'e')
  assert.equal((await state(g)).docked, 'twist')
  await wait(g, () => game.state.drink === 2 && !game.crew.occupied('twist'))
  await key(g, 'e')
  for (const p of [h,g]) {
    await wait(p, () => game.state.drink === 3)
    assert.deepEqual(batch(await state(p)), [0,2,'lever',0,3,'lever',78])
  }
  console.log('Co-op protected an active batch, then synced the guest switch and stroke')
  await ctx.close()
}

try {
  await finish(pages, async () => {
    await desktop()
    await phone()
    await room()
  })
} finally {
  unlinkSync(target)
}
