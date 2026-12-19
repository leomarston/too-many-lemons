import assert from 'node:assert/strict'
import { start, click, key, wait, finish, saveKey } from './driver.mjs'

// Use pch dev --trace-events. The previous street has played for just over
// 50 minutes and saved at the last factory checkpoint. No QA code is shipped.
const pages = []
await finish(pages, async () => {
  const p = await start(1, {state:{
    workshopVersion:1, sold:1_000_000_000, finished:true, elapsed:3029.6,
    dispatch:{at:325, timer:17, attempts:2, elapsed:61.8},
  }})
  pages.push(p)
  const saved = () => p.evaluate(k => JSON.parse(localStorage.getItem(k)).state, saveKey)
  const win = async () => {
    await click(p, 'play')
    await wait(p, () => game.finale?.mode === 'ready')
    await key(p, 'w')
    await wait(p, () => game.finale.mode === 'desk')
    for (const code of ['e','e','d','e']) {
      await p.waitForTimeout(680)
      await key(p, code)
    }
    await wait(p, () => game.finale.mode === 'credits')
    assert.equal((await saved()).finishReported, true)
  }
  await win()
  await key(p, 'Space')
  await p.waitForSelector('#ending')
  const s = await saved()
  assert.ok(s.celebrated && s.finished)
  const seconds = await p.evaluate(() => {
    const time = [...document.querySelectorAll('#ending dt')].find(t => t.textContent === 'Total time')
    return time.nextElementSibling.textContent.split(':').reduce((n, t) => 60 * n + Number(t), 0)
  })
  assert.equal(seconds, Math.round(s.elapsed) + s.finalRun.time)
  assert.equal(s.finalRun.attempts, 2)
  console.log('Saved solo scorecard in seconds', JSON.stringify({
    stand:Math.round(s.elapsed), factory:s.finalRun.time, total:seconds, retries:s.finalRun.attempts,
  }))
  await p.reload({waitUntil:'domcontentloaded'})
  await p.waitForSelector('#replayFinal')
  await click(p, 'replayFinal')
  await wait(p, () => game.finale?.mode === 'renew')
  assert.equal((await saved()).finishReported, true)
  console.log('Returning to a completed save retained the original win.')
})
