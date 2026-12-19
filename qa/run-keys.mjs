export async function drive(p){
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

}
