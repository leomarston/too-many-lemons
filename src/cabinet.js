import { setback } from './floor.js'
import {
  T,
  V,
  TAU,
  scene,
  group,
  box,
  ball,
  cyl,
  rod,
  ring,
  mesh,
  plane,
  canvas,
  block,
  bake,
  clamp,
} from './core.js'
import { strip, stakes } from './slots.js'
import { reelArt, marquee, payGlass } from './fruitArt.js'
import { fx } from './sound.js'

export const machineCenter = { x: 23.94+setback, z: 13.31 }
const angle = -0.85,
  pitch = TAU / strip.length
const ink = 0x351c1c,
  wine = 0x9c2520,
  oak = 0x814129
const sides = [-1, 1]
const flat = (map, opts = {}) => new T.MeshBasicMaterial({ map, ...opts })
// Broad window highlights and a warm floor reflected in the plated trim.
function enamel(stops) {
  const map = canvas(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 42, 255)
    stops.forEach(([x, color]) => g.addColorStop(x, color))
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    const shine = c.createRadialGradient(77, 62, 6, 77, 62, 38)
    shine.addColorStop(0, '#fffce5')
    shine.addColorStop(0.22, '#fffde6bb')
    shine.addColorStop(1, '#fff6d000')
    c.fillStyle = shine
    c.fillRect(0, 0, 256, 256)
  })
  return new T.MeshMatcapMaterial({ matcap: map })
}
function drumGeometry() {
  // Center of each strip cell reaches the payline at its own positive detent.
  const g = new T.PlaneGeometry(0.232, 1, 1, 128)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const a = (uv.getY(i) - 0.5 + 0.5 / strip.length) * TAU
    position.setY(i, 0.299 * Math.sin(a))
    position.setZ(i, 0.299 * Math.cos(a))
  }
  g.computeVertexNormals()
  return g
}
export function installCabinet(home) {
  const { x, z } = machineCenter
  const body = group(home, x-setback, 0, z),
    moving = group(scene, x, 0, z)
  body.rotation.y = moving.rotation.y = angle
  moving.name = 'Lucky Lemon'
  block(x-setback, z, 1.16, 1.16, 2.21)
  const brass = enamel([
    [0, '#985b24'],
    [0.23, '#fff4b0'],
    [0.46, '#de9a37'],
    [0.54, '#8e471d'],
    [0.74, '#ffcf6a'],
    [1, '#995025'],
  ])
  const chrome = enamel([
    [0, '#738594'],
    [0.26, '#fffbea'],
    [0.44, '#a7bcce'],
    [0.52, '#343142'],
    [0.68, '#eed2ae'],
    [1, '#747585'],
  ])
  const ruby = enamel([
    [0, '#ffaba0'],
    [0.27, '#ff3b29'],
    [0.62, '#bc1518'],
    [0.89, '#730f16'],
    [1, '#ff7a50'],
  ])
  // Three interleaved circuits chase the motion of the reels and warm up on payout.
  const bulbs = Array.from({ length: 3 }, () => group(moving))
  const lamp = new T.MeshBasicMaterial({ color: 0xffffff })
  function illuminate(t = 0, win = false) {
    bulbs.forEach((circuit, i) => {
      const glow = win ? 0.5 + 0.5 * Math.cos(12 * t) : 0.5 + 0.5 * Math.cos(t * 12 - (i * TAU) / 3)
      const color = circuit.children[0].material.color
      if (t === 0) color.set(0xffefae)
      else color.setRGB(1, 0.36 + 0.58 * glow, 0.058 + 0.55 * glow)
    })
  }
  const trim = (y, w, h, d, color, r = 0.02) => box(body, 0, y, d, w, h, 0.04, color, r)
  // Fluted pedestal, inset service door, rolled shoulders and two-tone fascia.
  box(body, 0, 0.498, 0, 0.89, 0.49, 0.635, oak, 0.045)
  for (const y of [0.289, 0.722]) {
    box(body, 0, y, 0, 1, 0.078, 0.737, ink, 0.03)
    box(body, 0, y + 0.032, 0, 0.97, 0.019, 0.707, brass, 0.008)
  }
  trim(0.505, 0.691, 0.314, 0.316, ink)
  for (let j = -7; j <= 7; j++) box(body, j * 0.042, 0.505, 0.343, 0.028, 0.267, 0.02, oak, 0.009)
  box(body, 0, 1.434, -0.142, 0.986, 1.404, 0.406, ink, 0.078)
  box(body, 0, 1.433, -0.085, 0.94, 1.39, 0.382, wine, 0.064)
  for (const [mid, h] of [
    [1.061, 0.614],
    [1.958, 0.376],
  ]) {
    box(body, 0, mid, 0.177, 0.875, h, 0.217, brass, 0.024)
    box(body, 0, mid, 0.197, 0.84, h - 0.013, 0.209, ink, 0.017)
  }
  for (const s of sides) box(body, s * 0.407, 1.56, 0.186, 0.087, 0.477, 0.23, ink, 0.012)
  for (const s of sides) {
    box(body, s * 0.456, 1.458, 0.228, 0.071, 1.367, 0.154, wine, 0.033)
    box(body, s * 0.451, 1.458, 0.304, 0.021, 1.28, 0.014, brass, 0.007)
    box(body, s * 0.39, 1.568, 0.306, 0.045, 0.417, 0.061, brass, 0.017)
    box(body, s * 0.123, 1.568, 0.305, 0.016, 0.392, 0.036, brass, 0.007)
    box(body, 0, 1.568 + s * 0.199, 0.31, 0.807, 0.026, 0.054, brass, 0.01)
    for (let i = 0; i < 11; i++) {
      ball(body, s * 0.45, 0.922 + i * 0.111, 0.312, 0.017, 0.017, 0.011, brass)
      ball(bulbs[i % 3], s * 0.45, 0.922 + i * 0.111, 0.318, 0.012, 0.012, 0.01, lamp)
    }
    for (let i = 0; i < 3; i++)
      box(body, s * 0.344, 0.956 + 0.032 * i, 0.305, 0.098, 0.011, 0.03, brass, 0.005)
  }
  trim(1.976, 0.888, 0.351, 0.302, brass)
  trim(1.976, 0.853, 0.312, 0.326, ink)
  plane(body, 0, 1.977, 0.35, 0.815, 0.208, flat(marquee()))
  for (let i = -6; i <= 6; i++)
    ball(bulbs[(i + 6) % 3], i * 0.06, 2.108, 0.35, 0.011, 0.011, 0.009, lamp)
  bulbs.forEach(bake)
  illuminate()
  for (let i = -5; i <= 5; i++) box(body, i * 0.064, 1.854, 0.35, 0.047, 0.01, 0.008, brass, 0.004)
  box(body, 0, 2.156, -0.006, 0.942, 0.058, 0.613, brass, 0.025)
  box(body, 0, 2.191, -0.013, 0.794, 0.039, 0.502, wine, 0.018)
  trim(1.298, 0.804, 0.119, 0.308, brass)
  plane(body, 0, 1.298, 0.331, 0.776, 0.089, flat(payGlass()))
  trim(1.147, 0.849, 0.167, 0.311, wine)
  // Recessed coin chute and catch tray.
  trim(0.983, 0.52, 0.115, 0.311, chrome)
  trim(0.983, 0.472, 0.079, 0.327, ink)
  box(body, 0, 0.797, 0.389, 0.847, 0.049, 0.287, brass, 0.019)
  box(body, 0, 0.823, 0.406, 0.781, 0.012, 0.208, ink, 0.005)
  box(body, 0, 0.822, 0.525, 0.85, 0.052, 0.035, chrome, 0.014)
  for (const s of sides) box(body, s * 0.409, 0.846, 0.409, 0.031, 0.085, 0.231, chrome, 0.012)
  for (const s of sides)
    for (let i = 0; i < 3; i++)
      box(body, s * (0.349 - i * 0.019), 0.823, 0.546, 0.009, 0.026, 0.006, brass, 0.003).rotation.z =
        s * 0.36

  const paper = flat(reelArt()),
    geo = drumGeometry()
  const drums = [-1, 0, 1].map((s, i) => {
    const roll = mesh(moving, geo, paper, s * 0.246, 1.568, 0, false)
    roll.name = 'fruit reel ' + i
    return roll
  })
  const glass = canvas(640, 320, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 320)
    for (const [t, color] of [
      [0, '#210815c9'],
      [0.16, '#43212922'],
      [0.29, '#ffffff55'],
      [0.34, '#ffffff00'],
      [0.56, '#ffdb7900'],
      [1, '#311311de'],
    ])
      g.addColorStop(t, color)
    c.fillStyle = g
    c.fillRect(0, 0, 640, 320)
    c.fillStyle = '#b3372690'
    for (let j = 0; j < 3; j++) {
      c.fillRect(j * 214, 159, 36, 3)
      c.fillRect(j * 214 + 177, 159, 36, 3)
    }
    for (const e of [0, 640]) {
      c.beginPath()
      c.moveTo(e, 146)
      c.lineTo(e ? 618 : 22, 160)
      c.lineTo(e, 174)
      c.fillStyle = '#cb2b1b'
      c.fill()
    }
  })
  plane(body, 0, 1.568, 0.341, 0.74, 0.376, flat(glass, { transparent: true, depthWrite: false }))
  const keys = stakes.map((amount, i) => {
    const X = (i - 1.5) * 0.197
    box(body, X, 1.147, 0.34, 0.182, 0.117, 0.049, brass, 0.013)
    const cap = group(moving, X, 1.147, 0.37)
    box(cap, 0, 0, 0, 0.163, 0.1, 0.049, ink, 0.012)
    const face = plane(
      cap,
      0,
      0,
      0.025,
      0.15,
      0.083,
      flat(
        canvas(256, 142, (c) => {
          c.fillStyle = '#fff3cd'
          c.beginPath()
          c.roundRect(0, 0, 256, 142, 15)
          c.fill()
          c.fillStyle = '#542118'
          c.textAlign = 'center'
          c.font = '800 90px "Baloo 2", sans-serif'
          c.fillText('$' + amount, 128, 101, 226)
        }),
        { alphaTest: 0.4 },
      ),
    )
    return { cap, face }
  })
  const arm = group(moving, 0.598, 1.275, 0.136)
  rod(body, [0.465, 1.275, 0.136], [0.654, 1.275, 0.136], 0.091, chrome, 0.091, 40)
  rod(body, [0.648, 1.275, 0.136], [0.668, 1.275, 0.136], 0.063, brass, 0.063, 32)
  rod(arm, [0, 0.065, 0], [0, 0.522, 0], 0.029, chrome, 0.018, 24)
  for (const y of [0.102, 0.442, 0.46]) cyl(arm, 0, y, 0, 0.033, 0.034, 0.016, brass, 24)
  const knob = mesh(arm, new T.SphereGeometry(0.085, 40, 28), ruby, 0, 0.538, 0, false)
  knob.name = 'lever grip'
  const coins = Array.from({ length: 16 }, () => {
    const g = group(moving)
    cyl(g, 0, 0, 0, 0.034, 0.034, 0.009, brass, 28)
    ring(g, 0, 0.005, 0, 0.028, 0.002, brass)
    bake(g)
    g.visible = false
    return g
  })
  const origin = V(x, 0, z)
  const local = (a, b, c) =>
    V(a, b, c)
      .applyAxisAngle(V(0, 1, 0), angle)
      .add(origin)
  const lever = (a) => {
    arm.rotation.x = 0.245 + a * 1.62
  }
  lever(0)
  function rest(stops) {
    drums.forEach((drum, i) => (drum.rotation.x = (4 - stops[i]) * pitch))
  }
  rest([0, 1, 2])
  let runs = [],
    dropCount = 0,
    elapsed = 0
  function clearTray() {
    coins.forEach((g) => (g.visible = false))
    dropCount = 0
    illuminate()
  }
  function launch(stops) {
    runs = drums.map((roll, i) => {
      const start = roll.rotation.x
      const target = (4 - stops[i]) * pitch
      const delta = (2 + i) * TAU + ((target - start + TAU) % TAU)
      return { start, delta, target, end: 1.12 + i * 0.46, done: false, tick: 0 }
    })
    clearTray()
    elapsed = 0
  }
  function wind(dt) {
    elapsed += dt
    illuminate(elapsed)
    runs.forEach((run, i) => {
      const { end, start, delta, target } = run
      // A flywheel accelerates, coasts and brakes against a spring-loaded pawl.
      const t = clamp(elapsed / end)
      const d = t < 0.12 ? (t * t) / 0.24 : t < 0.7 ? t - 0.06 : 0.79 - (1 - t) ** 2 / 0.6
      let a = start + (delta * d) / 0.79
      const tick = Math.floor((a - start) / pitch)
      if (!run.done && tick > run.tick && (i === 0 || runs[i - 1].done))
        fx('ratchet', 0.55, (i - 1) * 0.21)
      run.tick = tick
      if (t === 1) {
        if (!run.done) {
          run.done = true
          fx('detent', 1 + i * 0.1, (i - 1) * 0.32)
        }
        const u = elapsed - end
        a = target + (u < 0.22 ? 0.106 * Math.sin(u * 36) * Math.exp(-u * 16) : 0)
      }
      drums[i].rotation.x = a
    })
    if (elapsed < runs[2].end + 0.225) return false
    illuminate()
    return true
  }
  function pay(n) {
    dropCount = n ? Math.min(coins.length, 2 + Math.ceil(Math.sqrt(n) * 1.55)) : 0
    elapsed = 0
    for (let i = 0; i < dropCount; i++) {
      const g = coins[i]
      g.position.set(Math.sin(i * 35) * 0.172, 0.986, 0.355)
      g.velocity = V(Math.cos(i * 23) * 1.12, 0.12 + (i % 3) * 0.145, 0.34 + (i % 4) * 0.205)
      g.rotation.set(1.3, 0, i)
      g.bounces = 0
    }
  }
  function cascade(dt) {
    elapsed += dt
    illuminate(elapsed, true)
    for (let i = 0; i < dropCount; i++) {
      const g = coins[i]
      if (elapsed < i * 0.066) continue
      g.visible = true
      const v = g.velocity,
        p = g.position
      const floor = 0.839 + 0.009 * Math.floor(i / 5)
      // Substep the short impacts against the metal trough, even at low frame rates.
      for (let t = dt; t > 0; t -= 0.008) {
        const h = Math.min(t, 0.008)
        v.y -= 9.81 * h
        p.addScaledVector(v, h)
        if (Math.abs(p.x) > 0.358) {
          p.x = clamp(p.x, -0.358, 0.358)
          v.x *= -0.56
        }
        if (p.z > 0.48 || p.z < 0.35) {
          p.z = clamp(p.z, 0.35, 0.48)
          v.z *= -0.53
        }
        if (p.y < floor) {
          p.y = floor
          if (v.y < -0.39) fx('coin', Math.min(1, -v.y * 0.48), p.x)
          v.multiplyScalar(0.59)
          v.y *= -0.75
          g.bounces++
        }
        if (!g.bounces) {
          g.rotation.x += 15 * h
          g.rotation.z += 13 * h
        } else {
          g.rotation.x *= 1 - h * 18
          g.rotation.z *= 1 - h * 18
        }
      }
    }
    if (elapsed > dropCount * 0.066 + 0.63) {
      dropCount = 0
      illuminate()
    }
    return !!dropCount
  }
  return { local, lever, knob, keys, launch, wind, rest, pay, cascade, clearTray }
}
