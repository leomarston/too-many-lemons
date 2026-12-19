import assert from 'node:assert/strict'
// Play with real key events. No teleporting or advancing the simulation clock.
export async function playFinale(p, demo = false) {
  const wait = (f) => p.waitForFunction(f, null, { timeout: 23000 })
  const press = (k) => p.keyboard.press(k)
  await wait(() => game.finale?.mode === 'renew')
  await press('Space')
  await wait(() => game.finale.mode === 'ready')
  const checkView = async (name) => {
    const visible = (await p.locator('#finale').innerText()).trim()
    assert.match(visible, /^\d:\d\d$/, name + ' expected only the timer, got ' + visible)
    if (demo) await p.screenshot({ path: '../clean-' + name + '.jpg', quality: 85 })
  }
  await p.waitForTimeout(370)
  await checkView('start')
  assert.equal(await p.evaluate(() => game.finale.progress.timer), 90)
  if (demo) {
    await p.keyboard.down('w')
    await wait(() => game.finale.progress.runner.s > 10)
    await checkView('gap')
    await wait(() => game.finale.progress.death > 0)
    await checkView('retry')
    await p.keyboard.up('w')
    await wait(() => game.finale.progress.death <= 0)
    assert.equal(await p.evaluate(() => game.finale.progress.checkpoint), 0)
    await press('p')
    const t = await p.evaluate(() => game.finale.progress.timer)
    await p.waitForTimeout(440)
    assert.equal(await p.evaluate(() => game.finale.progress.timer), t)
    await p.click('#finalResume')
  }
  await p.evaluate(() => {
    const keys = new Set()
    function set(code, down) {
      if (down === keys.has(code)) return
      if (down) keys.add(code)
      else keys.delete(code)
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
    }

    window.drive = function () {
      const f = game.finale,
        { runner: r, attempts, stage } = f.progress

      const s = r.s
      let x = 0
      for (const [a, b, y] of [
        [89, 97, 2.65],
        [97, 110, -2.6],
        [110, 123, 2.65],
        [123, 136, -2.6],
        [136, 148, 2.57],
        [156, 167, 2.48],
        [167, 181, -2.48],
        [181, 195, 2.48],
        [195, 209, -2.48],
        [209, 223, 2.48],
        [272, 283, 2.6],
        [283, 294, -2.5],
      ])
        if (s >= a && s < b) x = y
      const d = x - r.x - r.dx * 0.075
      set('KeyA', d < -0.18)
      set('KeyD', d > 0.18)
      const jump =
        [16, 33, 53, 68, 265, 302].some((a) => a - s < 4.33 && a > s) ||
        [26, 43, 86, 249, 314].some((a) => a - s < 4.3 && a > s)
      set('Space', jump)
      set('KeyW', true)
      if (f.mode !== 'desk') requestAnimationFrame(drive)
    }
    drive()
  })

  for (let i of [1, 2, 3, 4]) {
    await p.waitForFunction((stage) => game.finale.progress.stage >= stage, i, { timeout: 32000 })
    await p.waitForTimeout(i === 4 ? 650 : 310)
    await checkView('gate-' + i)
    console.log('Passed factory section ' + i)
  }
  assert.equal(await p.evaluate(() => game.finale.progress.attempts), demo ? 1 : 0)
  if (!demo) {
    await p.reload()
    await p.click('#play')
    await wait(() => game.finale?.mode === 'ready')
    assert.equal(await p.evaluate(() => game.finale.progress.checkpoint), 325)
    await press('w')
    await wait(() => game.finale.mode === 'desk')
  }
  for (const key of ['e', 'e', 'e']) {
    await press(key)
    await p.waitForTimeout(515)
  }
  assert.equal(
    await p.evaluate(() => game.finale.progress.question),
    0,
    'Discount should not cancel the subscription',
  )
  for (const key of ['e', 'e', 'd', 'e']) {
    await press(key)
    await p.waitForTimeout(520)
  }
  await wait(() => game.finale.mode === 'credits')
  await press('Space')
  await p.waitForSelector('#ending')
  assert.ok(await p.evaluate(() => game.state.celebrated && game.state.sold === 1e9))
}
