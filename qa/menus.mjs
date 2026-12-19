import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { presets } from '../src/graphics.js'

const browser = await chromium.launch({channel: 'chrome', headless: true, args: ['--mute-audio']})
const game = new URL('../build/index.html', import.meta.url)
const errors = []
async function check(gl) {
  const p = await browser.newPage({
    viewport: {width: 1280, height: 720},
    reducedMotion: gl ? 'reduce' : 'no-preference',
  })
  p.setDefaultTimeout(35000)
  p.on('pageerror', e => errors.push(e.message.slice(0,200)))
  p.on('console', e => { if (e.type() === 'error') errors.push(e.text().slice(0,200)) })
  await p.addInitScript(() => {
    window.progress = []
    new MutationObserver(changes => {
      for (const {target} of changes) if (target.id === 'loadProgress')
        window.progress.push(Number(target.getAttribute('aria-valuenow')))
    }).observe(document, {subtree:true, attributes:true, attributeFilter:['aria-valuenow']})
  })
  const saved = () => p.evaluate(() => localStorage.getItem('billion-lemons:street-1'))
  const options = () => p.evaluate(() => JSON.parse(localStorage.getItem('billion-lemons:options-1')))
  const open = async (parent) => {
    await p.click(parent + ' [data-page=settings]')
    await p.waitForFunction(() => !document.querySelector('#book').getAnimations().length)
    const measure = () => p.evaluate((parent) => {
      const book = document.querySelector('#book')
      const rect = book.getBoundingClientRect()
      const page = book.querySelector('.settingsPage:not([hidden])')
      const style = getComputedStyle(book, '::backdrop')
      return {
        width:rect.width, font:getComputedStyle(page).fontSize, row:page.firstElementChild.offsetHeight,
        x:Math.round(rect.left + rect.width/2), y:Math.round(rect.top + rect.height/2),
        blur:style.backdropFilter, tint:style.backgroundColor,
        behind:getComputedStyle(document.querySelector(parent)).visibility,
      }
    },parent)
    const before = await measure()
    await p.click('label[for="quality"]',{position:{x:15,y:18}})
    await p.waitForSelector('#graphics')
    assert.deepEqual(await measure(),before)
    assert.equal(before.behind,'visible')
    assert.notEqual(before.blur,'none')
    assert.equal(await p.isVisible('#contactsRow'),!gl)
  }
  await p.goto(game.href+(gl?'?gl':''))
  await p.waitForSelector('#play')
  await p.waitForSelector('#wait',{state:'hidden'})
  const loaded = await p.evaluate(() => ({
    image:document.querySelector('.stand-art').naturalWidth,
    title:document.querySelector('#titleStack #logo').naturalWidth,
    progress, still:document.querySelector('#wait').classList.contains('still'),
  }))
  assert.ok(loaded.image > 0 && loaded.title > 0)
  assert.equal(loaded.still,gl)
  assert.ok(loaded.progress.length > 3 && loaded.progress.every((v,i,a)=>v>(a[i-1]??0)))
  assert.equal(loaded.progress.at(-1),100)
  await open('#menu')
  for (const [name,preset] of Object.entries(presets)) {
    await p.click('[data-preset="'+name+'"]')
    assert.deepEqual((await options()).graphics,preset)
    assert.equal(await p.textContent('#quality'),name)
  }
  await p.keyboard.press('ArrowLeft')
  assert.equal((await options()).quality,'High')
  await p.focus('#renderScale')
  await p.keyboard.press('ArrowLeft')
  assert.equal((await options()).graphics.scale,95)
  await p.click('[data-level=shadows] [data-step="-1"]')
  await p.click('[data-level=grass] [data-step="1"]')
  if (!gl) await p.click('#contacts')
  const custom = (await options()).graphics
  assert.deepEqual(custom,{scale:95,shadows:'Medium',grass:'Ultra',contacts:gl})
  for(const [width,height] of [[844,390],[390,844],[1280,720]]) {
    await p.setViewportSize({width,height})
    assert.ok(await p.evaluate(()=>{
      const d=document.querySelector('#book'),r=d.getBoundingClientRect()
      return Math.abs(r.left+r.width/2-innerWidth/2)<1 && Math.abs(r.top+r.height/2-innerHeight/2)<1 &&
        d.scrollWidth<=d.clientWidth+1 && d.scrollHeight<=d.clientHeight+1
    }))
  }
  await p.click('#backPage')
  assert.ok(await p.isVisible('#settings'))
  assert.equal(await p.evaluate(()=>document.activeElement.id),'quality')
  assert.equal(await p.textContent('#quality'),'Custom')
  await p.keyboard.press('Escape')
  assert.equal(await saved(),null)
  await p.click('#play')
  await p.waitForSelector('#film')
  assert.ok(await p.evaluate(()=>document.querySelector('#film .openingTitle').naturalWidth>0))
  await p.keyboard.press('Space')
  await p.waitForSelector('#hud')
  await p.keyboard.press('p')
  await p.waitForSelector('#pause')
  const save=await saved()
  assert.ok(save)
  await open('#pause')
  await p.click('[data-preset=Medium]')
  await p.keyboard.press('Escape')
  assert.ok(await p.isVisible('#settings'))
  assert.equal(await p.textContent('#quality'),'Medium')
  assert.equal(await saved(),save)
  await p.click('#closePage')
  await p.click('#resume')
  await p.waitForSelector('#hud')
  await p.keyboard.press('p')
  await p.waitForSelector('#pause')
  const last=await saved()
  await p.reload()
  await p.waitForSelector('#play')
  assert.equal(await p.textContent('#playLabel'),'Continue')
  assert.deepEqual((await options()).graphics,presets.Medium)
  assert.equal(await saved(),last)
  assert.deepEqual(errors,[])
  await p.close()
  console.log(gl?'WebGL reduced motion':'WebGPU', 'loading, menu, presets, custom, resize, pause, Back, Escape, resume and restore passed')
}
try {
  await check(false)
  await check(true)
} finally {
  await browser.close()
}
