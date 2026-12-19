import { spillTime } from './picking.js'
import {
  T,
  V,
  PI,
  group,
  box,
  cyl,
  ring,
  ball,
  tube,
  rod,
  mesh,
  bake,
  scene,
  red,
  white,
  steel,
  dark,
  metal,
  stand,
  clamp,
  ease,
  blocks,
} from './core.js'
import { cupSurface, glassWall, ribbon } from './lemonade.js'
import { stream } from './hands.js'
import { jugGrip } from './sculpt.js'
import { pitcher, paperCup } from './props.js'
import { location, trayColumn } from './equipment.js'
import { has, carrier, size, available, processor } from './progression.js'
import { fruit, height } from './hill.js'
import { fx } from './sound.js'
import { floorAt } from './floor.js'

const honey = 0xffb329,
  enamel = 0x23716b
// The street aisle is only 1.35 m deep at the cutting table. Dock
// across it, with the handles facing the open side of the workstation.
const barrelDock = 0.645
const station = (id) => {
  const { x, z } = location(id)
  return V(x, 0, z + (id === 'vat' ? 1.36 : id === 'giant' ? 1.02 : id === 'engine' ? 0.77 : 0.568))
}
export function putDown(pos, yaw, wide) {
  for (const offset of [0, 0.74, -0.74, 1.5, -1.5, PI]) {
    const a = yaw + offset,
      d = wide ? 1.33 : 0.88
    const x = pos.x - d * Math.sin(a),
      z = pos.z - d * Math.cos(a)
    const r = wide ? 0.6 : 0.24
    let y = Math.max(height(x, z) + 0.064, floorAt({ x, z }))
    if (
      Math.abs(height(x + r, z) - height(x - r, z)) > 0.17 ||
      Math.abs(height(x, z + r) - height(x, z - r)) > 0.17
    )
      continue
    let blocked = false
    for (const o of blocks) {
      if (Math.abs(x - o.x) > o.w / 2 + r || Math.abs(z - o.z) > o.d / 2 + r || o.b > 2) continue
      if (wide || o.h > 1.12 || Math.abs(x - o.x) > o.w / 2 - r || Math.abs(z - o.z) > o.d / 2 - r) {
        blocked = true
        break
      }
      y = Math.max(y, o.h)
    }
    if (!blocked) return { x, y, z, yaw }
  }
}
// A sight glass with a continuous moving meniscus and stainless ferrules.
function reservoir(p, x, y, z, r, h) {
  const base = group(p, x, y, z)
  mesh(base, new T.CylinderGeometry(r, r, h, 48, 1, true), glassWall, 0, h / 2, 0, false).renderOrder = 5
  const rim = group(base)
  for (const v of [0, h]) {
    cyl(rim, 0, v, 0, r + 0.013, r + 0.013, 0.039, steel, 40)
    ring(rim, 0, v + 0.019, 0, r + 0.009, 0.006, red)
  }
  for (let i = 1; i < 8; i++)
    box(rim, 0, (h * i) / 8, r + 0.003, i % 2 ? 0.032 : 0.066, 0.005, 0.004, white)
  bake(rim)
  const volume = cyl(base, 0, 0, 0, r - 0.003, r - 0.003, 1, ribbon, 48)
  const top = cupSurface(base, 0, r - 0.003)
  return (level) => {
    top.visible = volume.visible = level > 0.00001
    const n = clamp(level) * h * 0.955
    volume.position.y = n / 2
    volume.scale.y = Math.max(0.0001, n)
    top.position.y = n + 0.001
  }
}
function checkoutStand(root, s) {
  const register = group(scene, stand.x, 0.876, stand.z - 0.649)
  register.rotation.y = PI / 2
  const frame = group(register)
  box(frame, 0, 0.073, 0, 0.445, 0.144, 0.39, enamel, 0.022)
  box(frame, 0, 0.184, -0.061, 0.406, 0.136, 0.256, white, 0.026)
  box(frame, 0, 0.253, -0.107, 0.358, 0.136, 0.129, enamel, 0.019)
  for (const side of [-1, 1]) {
    box(frame, 0, 0.263, -0.107 + side * 0.065, 0.311, 0.077, 0.01, dark, 0.005)
    for (let i = 0; i < 5; i++)
      box(
        frame,
        0.112 - i * 0.042,
        0.265,
        -0.107 + side * 0.072,
        0.023,
        0.041,
        0.004,
        i === 2 ? honey : white,
        0.002,
      )
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 3; j++)
      cyl(
        frame,
        (i - 1.5) * 0.059,
        0.163 + 0.029 * j,
        0.142 - 0.044 * j,
        0.022,
        0.019,
        0.027,
        i === 3 ? red : dark,
      )
  bake(frame)
  const drawer = group(register, 0, 0.076, 0)
  box(drawer, 0, 0, 0.109, 0.406, 0.085, 0.193, dark, 0.008)
  box(drawer, 0, 0, 0.21, 0.416, 0.101, 0.024, red, 0.011)
  box(drawer, 0, 0, 0.237, 0.174, 0.022, 0.041, steel, 0.008)
  for (let i = -1; i < 2; i++) {
    box(drawer, i * 0.118, 0.044, 0.115, 0.092, 0.013, 0.143, 0x86b481, 0.003)
    cyl(drawer, i * 0.118, 0.055, 0.12, 0.032, 0.032, 0.008, honey)
  }
  bake(drawer)
  const dispenser = group(root, stand.x + 0.16, 0.881, stand.z + 0.62)
  const serviceCup = paperCup(root, stand.x - 0.089, 0.902, stand.z + 0.283, false)
  const head = cupSurface(serviceCup, 0.016, 0.051)
  const connector = group(root)
  tube(
    connector,
    [
      [7.911, 0.872, 13.201],
      [7.88, 0.859, 13.46],
      [7.674, 1.178, 13.658],
      [7.22, 1.195, 13.67],
    ],
    0.042,
    steel,
  )
  for (const x of [7.43, 7.49]) rod(connector, [x, 1.19, 13.667], [x + 0.027, 1.19, 13.667], 0.061, red)
  bake(connector)
  const level = reservoir(dispenser, 0, 0.206, 0, 0.17, 0.415)
  cyl(dispenser, 0, 0.085, 0, 0.137, 0.191, 0.17, enamel, 36)
  cyl(dispenser, 0, 0.64, 0, 0.136, 0.179, 0.043, red, 40)
  ball(dispenser, 0, 0.679, 0, 0.041, 0.025, 0.041, dark)
  tube(
    dispenser,
    [
      [-0.096, 0.273, -0.067],
      [-0.214, 0.292, -0.161],
      [-0.25, 0.319, -0.292],
      [-0.25, 0.301, -0.341],
    ],
    0.024,
    steel,
  )
  cyl(dispenser, -0.25, 0.297, -0.341, 0.024, 0.022, 0.082, steel)
  const tap = group(dispenser, -0.25, 0.345, -0.341)
  box(tap, 0, 0.027, 0, 0.029, 0.095, 0.086, red, 0.011)
  let age = 10,
    sold = s.sold
  return (dt, delivery) => {
    age += dt
    if (sold !== s.sold) {
      sold = s.sold
      age = 0
    }
    drawer.position.z = 0.169 * ease(age / 0.116) * ease((0.85 - age) / 0.253)
    if (age >= 0.78 && age - dt < 0.78) fx('latch', 0.46)
    dispenser.visible = has(s, 'jug')
    const drain = delivery?.kind === 'tank' ? delivery.p : 0
    const pour = ['jug', 'barrel'].includes(delivery?.id) ? delivery.p : 0
    const slide = ease((pour - 0.16) / 0.52)
    const open = ease((drain - 0.12) / 0.21) * ease((0.94 - drain) / 0.23)
    connector.visible = has(s, 'pipe')
    const f = drain ? ease((drain - 0.21) / 0.59) : ease((pour - 0.56) / 0.33)
    serviceCup.visible = !!(pour || drain)
    serviceCup.scale.setScalar(ease((drain || pour) * 7) * ease((1 - (drain || pour)) * 9))
    head.visible = f > 0
    head.position.y = 0.014 + 0.17 * f
    head.scale.setScalar(0.05 + 0.025 * f)
    level(0.93 * (drain ? open : slide * (1 - f)))
    tap.rotation.z = -1.25 * Math.max(open, ease((pour - 0.62) / 0.21) * ease((1 - pour) / 0.16))
  }
}
export function deliveryRig(s) {
  const root = group(scene)
  root.name = 'Lemonade service'
  const register = checkoutStand(root, s)
  const bench = group(root)
  bench.name = 'Press outlet'
  const loose = group(bench),
    fountain = group(bench)
  const deck = group(loose)
  box(deck, 0, 0.639, 0, 0.733, 0.038, 0.394, steel, 0.014)
  box(deck, 0, 0.66, 0, 0.697, 0.012, 0.363, enamel, 0.005)
  for (let i of [-1, 1]) rod(deck, [i * 0.274, 0.419, -0.265], [i * 0.274, 0.619, 0.127], 0.018, metal)
  bake(deck)
  const { jug, liquid } = pitcher(loose, 0.118, 0.666, 0),
    hand = jugGrip(loose)
  const cups = [-0.247, -0.063].map((x) => {
    const g = paperCup(loose, x, 0.666, 0.062, false)
    const top = cupSurface(g, 0.01, 0.05)
    return { g, top, x }
  })
  const tap = group(fountain, 0, 0.616, 0.189)
  box(tap, 0, 0.05, 0, 0.021, 0.095, 0.022, steel)
  box(tap, 0, 0.097, 0, 0.108, 0.028, 0.036, red, 0.008)
  const level = reservoir(fountain, 0.096, 0.65, 0, 0.159, 0.316)
  const frame = group(fountain)
  cyl(frame, 0.096, 0.988, 0, 0.129, 0.175, 0.035, enamel, 40)
  tube(
    frame,
    [
      [0.093, 0.661, 0],
      [0.092, 0.607, 0.08],
      [0, 0.593, 0.18],
      [0, 0.557, 0.22],
    ],
    0.024,
    steel,
  )
  cyl(frame, 0, 0.547, 0.22, 0.03, 0.028, 0.031, dark)
  for (const i of [-1, 1]) {
    rod(frame, [i * 0.286, 0.172, -0.193], [i * 0.286, 0.63, -0.043], 0.019, steel)
    rod(frame, [i * 0.286, 0.63, -0.041], [0, 0.63, 0], 0.018, enamel)
  }
  bake(frame)
  const rack = group(fountain)
  box(rack, 0, 0.256, 0.196, 0.748, 0.036, 0.399, steel, 0.013)
  for (const side of [-1, 1])
    rod(rack, [side * 0.272, 0.078, -0.183], [side * 0.272, 0.25, 0.285], 0.023, metal)
  bake(rack)
  const nozzle = group(bench)
  tube(
    nozzle,
    [
      [0.099, 1.063, -0.38],
      [0.115, 1.066, -0.245],
      [0.118, 1.068, -0.022],
      [0.118, 1.022, 0],
    ],
    0.019,
    steel,
  )
  cyl(nozzle, 0.118, 1.026, 0, 0.025, 0.026, 0.036, dark)
  cyl(nozzle, 0.118, 1.023, 0, 0.028, 0.028, 0.014, red)
  bake(nozzle)
  const vatRiser = group(bench)
  tube(
    vatRiser,
    [
      [0, 0.219, -0.191],
      [0, 0.21, -0.073],
      [-0.24, 0.417, -0.135],
      [-0.26, 1.067, -0.166],
      [0.118, 1.06, -0.16],
    ],
    0.042,
    enamel,
  )
  bake(vatRiser)
  const inflow = stream(bench),
    outflow = stream(bench),
    counterFlow = stream(root)
  const hose = group(bench)
  tube(
    hose,
    [
      [0, 0.552, 0.22],
      [-0.248, 0.483, 0.254],
      [-0.478, 0.787, 0.382],
      [-0.414, 1.495, 0.572],
      [0, 1.586, barrelDock],
      [0, 1.377, barrelDock],
    ],
    0.039,
    dark,
  )
  for (let y of [1.408, 1.472]) cyl(hose, 0, y, barrelDock, 0.051, 0.051, 0.032, metal)
  bake(hose)
  const unload = group(root, stand.x, 0, stand.z)
  tube(
    unload,
    [
      [-0.51, 0.71, 0.5],
      [-0.444, 0.452, 0.72],
      [-0.346, 1.207, 0.866],
      [-0.108, 1.67, 0.714],
      [0.151, 1.651, 0.62],
      [0.16, 1.528, 0.62],
    ],
    0.038,
    dark,
  )
  for (let y of [1.534, 1.581]) cyl(unload, 0.16, y, 0.62, 0.055, 0.055, 0.023, metal)
  bake(unload)
  unload.name = 'Barrel discharge hose'
  unload.visible = hose.visible = false
  const parkedCups = [-0.098, 0.098].map((x) => paperCup(root, x, 0, 0))
  const bin = group(root)
  bin.name = "Fruit intake"
  const hopper = group(bin)
  box(hopper, 0, 0.24, 0, 0.531, 0.367, 0.444, red, 0.033)
  box(hopper, 0, 0.435, 0, 0.569, 0.06, 0.492, steel, 0.015)
  box(hopper, 0, 0.471, 0, 0.496, 0.019, 0.431, dark)
  for (const i of [-1, 1]) box(hopper, i * 0.194, 0.09, 0, 0.058, 0.115, 0.313, dark, 0.008)
  bake(hopper)
  // Nest the next load in the gaps between the first nine lemons. Keep the
  // pile bounded even when a later machine takes hundreds in a single trip.
  const places = Array.from({ length: 16 }, (_, i) => {
    if (i < 9) {
      const j = [4, 3, 5, 1, 7, 0, 2, 6, 8][i]
      return V(((j % 3) - 1) * 0.163, 0.535, (Math.floor(j / 3) - 1) * 0.123)
    }
    if (i < 15) return V(((i % 3) - 1) * 0.163, 0.624, i < 12 ? -0.0615 : 0.0615)
    return V(0, 0.713, 0)
  })
  const lemons = places.map(({x,y,z}) => fruit(bin, x, y, z, false))
  const falling = Array.from({length:16}, () => fruit(bin))
  const spill = group(root)
  const rolling = Array.from({ length: 18 }, () => fruit(spill))
  const road = group(root)
  // Follow the physical routes with an advancing length of juice inside clear tubing.
  const routes = new Map()
  function line(id, points, r, skin = true) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => V(...p)),
      false,
      'catmullrom',
      0.23,
    )
    const segments = Math.max(32, Math.round(curve.getLength() * 9))
    if (skin) {
      const glass = mesh(road, new T.TubeGeometry(curve, segments, r, 12), glassWall, 0, 0, 0, false)
      glass.renderOrder = 4
      const joints = group(road)
      for (let i = 0; i < points.length; i++) {
        const t = i / (points.length - 1)
        const a = curve.getPoint(t),
          dir = curve.getTangent(t)
        rod(
          joints,
          a
            .clone()
            .addScaledVector(dir, -r * 0.56)
            .toArray(),
          a
            .clone()
            .addScaledVector(dir, r * 0.56)
            .toArray(),
          r * 1.18,
          i % 2 ? red : metal,
          r * 1.18,
          16,
        )
      }
      bake(joints)
    }
    const g = new T.TubeGeometry(curve, segments, r * 0.922, 12)
    const slug = mesh(road, g, ribbon, 0, 0, 0, false)
    slug.visible = false
    routes.set(id, (tail, head) => {
      slug.visible = head > tail
      const at = Math.floor(tail * segments)
      g.setDrawRange(at * 72, (Math.ceil(head * segments) - at) * 72)
    })
  }
  function install(id) {
    if (id === 'pipe') {
      line(
        'header',
        [
          [13.91, 2.96, 6.4],
          [10, 2.874, 6.4],
          [6.35, 2.781, 6.4],
          [5.97, 2.74, 6.78],
          [5.92, 2.68, 11.47],
          [6.21, 2.59, 11.765],
          [7.841, 2.47, 11.815],
          [7.91, 2.239, 12.21],
          [7.91, 1.445, 12.84],
        ],
        0.09,
      )
      line(
        'vat',
        [
          [10.99, 0.222, 12.93],
          [12.24, 0.222, 12.93],
          [12.35, 2.57, 12.91],
          [12.35, 2.735, 12.63],
          [12.35, 2.878, 6.61],
          [12.35, 2.926, 6.4],
        ],
        0.077,
      )
      for (const key of ['twist', 'lever', 'mill']) {
        const { x, z } = location(key)
        line(
          key,
          [
            [x, 0.95, z],
            [x, 0.949, 6.51],
            [x, 1.17, 6.4],
            [x, 2.78 + (x - 6.35) * 0.024, 6.4],
          ],
          0.048,
        )
      }
    }
    if (id === 'engine' || id === 'giant') {
      const { x, z } = location(id)
      line(
        id,
        [
          [x, 1.12, z],
          [x, 1.139, 6.37],
          [x, 2.26, 6.29],
          [x, 2.91, 6.4],
        ],
        0.084,
      )
    }
    if (id === 'roller')
      line(
        'roller',
        [
          [-3.185, 0.024, -4.1],
          [-3.185, 0.024, 2.24],
          [-3.23, -0.18, 2.34],
          [5.92, -0.18, 6.78],
          [5.97, 2.74, 6.78],
        ],
        0.069,
      )
    if (id === 'tanker')
      line(
        'tanker',
        [
          [7.91, 0.42, 13.05],
          [7.87, 0.42, 13.52],
          [7.76, 0.225, 13.95],
          [7.67, 0.096, 14.97],
          [6.93, 0.085, 15.12],
          [4.319, 0.094, 15.13],
          [3.96, 0.365, 15.13],
          [3.81, 1.51, 15.18],
          [3.65, 1.53, 15.18],
        ],
        0.082,
      )
  }
  function pipes(truck) {
    const spans = {}
    function span(name, a, b) {
      if (b <= 0 || a >= 1 || a >= b) return
      const old = spans[name] || [1, 0]
      spans[name] = [Math.min(old[0], clamp(a)), Math.max(old[1], clamp(b))]
    }
    for (const { from, t } of s.pipeline) {
      const start =
        { giant: 0, engine: 0.105, vat: 0.075, mill: 0.189, lever: 0.28, twist: 0.329, roller: 0.467 }[
          from
        ] || 0
      span(from, (t - 0.27) / 0.31, t / 0.31)
      const f = (k) => start + (1 - start) * clamp((k - 0.31) / 0.69)
      span('header', f(t - 0.29), f(t))
    }
    if (truck) span('tanker', (truck - 0.44) / 0.56, truck / 0.56)
    for (const [id, show] of routes) show(...(spans[id] || [0, 0]))
  }
  function update(dt, id, p, job, truck, vatPulse) {
    register(dt, job?.type === 'deliver' ? job : null)
    pipes(truck)
    const draw = job?.type === 'fill',
      sale = job?.type === 'deliver'
    const mode = job?.id || carrier(s)
    const out = job?.p || 0
    const source =
      s.source ||
      (['twist', 'lever', 'mill'].includes(id)
        ? id
        : vatPulse
          ? 'vat'
          : processor(s) === 'chop'
            ? 'lever'
            : processor(s))
    bench.visible =
      has(s, 'twist') &&
      (!has(s, 'pipe') || !!s.drink) &&
      ['twist', 'lever', 'mill', 'vat'].includes(source)
    const origin = station(bench.visible ? source : 'twist')
    bench.position.copy(origin)
    const vat = source === 'vat'
    vatRiser.visible = vat
    const fast = !!carrier(s)
    fountain.visible = fast
    loose.visible = !fast
    rack.visible = carrier(s) === 'tray'
    hose.visible = draw && mode === 'barrel' && out <= 0.814
    hose.scale.x = source === 'mill' ? -1 : 1
    unload.visible = sale && mode === 'barrel'
    counterFlow(null, null, 0)
    const active = id === source && !job
    const double = source === 'twist' || source === 'lever'
    const phase = double ? (2 * p) % 1 : p
    const runoff = active
      ? ease((phase - 0.11) / 0.22) * ease((0.99 - phase) / 0.32)
      : vatPulse && vat
        ? Math.sin(PI * vatPulse)
        : 0
    const extracted = active
      ? available(s, id) *
        (double ? (Math.floor(2 * p) + ease((phase - 0.15) / 0.77)) * 0.5 : ease((phase - 0.16) / 0.76))
      : 0
    const n = draw ? job.n : 0
    const frac = draw ? (mode === 'tray' ? clamp((out - 0.16) / 0.65) : ease((out - 0.18) / 0.62)) : 0
    const amount =
      (s.drink + extracted - n * frac) * (vat && vatPulse && !draw ? ease((1 - vatPulse) * 1.24) : 1)
    const ratio = clamp(amount / size(carrier(s),s))
    const depth = fast ? Math.sqrt(ratio) : ratio
    if (bench.visible) {
      inflow(V(0.118, 1.02, 0), V(0.096, 0.672 + 0.275 * depth, 0.003), runoff * 1.64, s.elapsed)
      outflow(null, null, 0)
      if (fast) {
        level(depth)
        tap.rotation.x = 1.3 * ease((out - 0.07) / 0.123) * ease((0.888 - out) / 0.097) * (draw ? 1 : 0)
        if (draw && mode !== 'barrel') {
          const i = Math.min(n - 1, Math.floor(frac * n))
          const end =
            mode === 'tray'
              ? V(0, 0.344 + 0.14 * clamp((frac * n - i) * 1.49), 0.22)
              : V(0, 0.152 + (0.289 * frac * n) / 32, 0.266)
          outflow(
            V(0, 0.538, 0.22),
            end,
            mode === 'tray'
              ? 1.84 * ease((frac * n - i) * 7) * ease((0.74 - frac * n + i) * 9)
              : 2.12 * clamp(Math.sin(frac * PI) * 4),
            s.elapsed,
          )
        }
      } else {
        const j = n > 1 && out > 0.5 ? 1 : 0
        const u = draw ? out * (n || 1) - j : 0
        const lift = ease((u - 0.07) / 0.23) * ease((0.976 - u) / 0.207)
        const fill = ease((u - 0.29) / 0.489)
        const remaining = s.drink - j - fill
        const tilt = lift * (Math.atan2(0.293 - 0.278 * clamp(remaining * 0.5), 0.142) + 0.13 * fill)
        const x = cups[j].x
        jug.rotation.z = tilt
        jug.position.set(
          0.118 + lift * (x + 0.145 * Math.cos(tilt) + 0.305 * Math.sin(tilt) - 0.118),
          0.666 + 0.363 * lift,
          0.063 * lift,
        )
        hand.visible = draw
        if (draw) {
          hand.position.copy(jug.position).add(V(0.246, 0.167, 0).applyQuaternion(jug.quaternion))
          hand.position.addScaledVector(V(0.54, -0.046, 0.54), 1 - ease(out / 0.105))
          hand.position.z += 0.133 * ease((out - 0.963) / 0.037)
          hand.pour(tilt)
          const tip = V(-0.145, 0.305, 0).applyQuaternion(jug.quaternion).add(jug.position)
          outflow(
            tip,
            V(x, 0.691 + 0.161 * fill, 0.062),
            1.49 * clamp(Math.sin(fill * PI) * 2.5),
            s.elapsed,
          )
        }
        liquid(draw ? Math.max(0, remaining * 0.5) : ratio, tilt, runoff || draw ? s.elapsed : 0, {
          r: runoff,
          x: 0.396,
          z: -0.037,
        })
        cups.forEach(({ g, top }, i) => {
          g.visible = draw && i < n
          const f = i === j ? fill : i < j ? 1 : 0
          top.visible = f > 0
          top.position.y = 0.012 + 0.171 * f
          top.scale.setScalar(0.05 + 0.025 * f)
        })
      }
    }
    parkedCups.forEach((cup, i) => {
      cup.visible = !!s.parked && s.container === 'cups' && i < s.cargo
      if (cup.visible) cup.position.set(s.parked.x + (i - 0.5) * 0.19, s.parked.y, s.parked.z)
    })
    const tip = job?.type === 'tip'
    const pool = tip && job.source === 'vat'
    spill.visible = pool
    if (pool) {
      const at = location('vat')
      spill.position.set(at.x, 0.064, at.z)
      rolling.forEach((lemon, i) => {
        const u = clamp((out - 0.262 - i * 0.022) / 0.324)
        lemon.visible = i < s.load && u > 0 && u < 1
        const x = Math.cos(i * 2.4) * Math.sqrt(i / 18) * 0.88,
          z = Math.sin(i * 2.4) * Math.sqrt(i / 18) * 0.88
        lemon.position.set(
          -0.724 + (x + 0.724) * u,
          1.205 - 0.942 * u * u + 0.115 * Math.sin(PI * u),
          0.25 * Math.sin(10 * i) * (1 - u) + z * u,
        )
        lemon.rotation.z = -i - u * 5
      })
    }
    bin.visible = !pool && s.docked !== 'vat' && !!(s.docked || tip || (has(s,'pail') && !has(s,'barrow')))
    if (bin.visible) {
      const inlet = s.docked || (tip ? job.source : s.slices ? 'chop' : processor(s))
      const at = location(inlet)
      // Keep the back of the intake clear of the adjacent machine and
      // the right rim clear of both the dispenser and the sliding tray.
      const depth = inlet === 'giant' ? 1.14 : inlet === 'engine' ? 0.91 : 0.71
      bin.position.set(at.x + (inlet === 'chop' ? 0.075 : -0.927), 0.07, at.z + depth)
      const n = tip ? Math.min(job.n,falling.length) : 0
      let landed = s.intake
      falling.forEach((l,i) => {
        l.visible = false
        if (i>=n) return
        const t = (out-spillTime(i,n))/0.247
        if(t>=1) {landed++; return}
        if(t<0)return
        l.visible = true
        const slot = places[Math.min(s.intake + i, places.length - 1)]
        const small = job.id === 'pail'
        const x = small ? 0.212 : job.source === 'chop' ? 0.19 : -0.19
        const y = small ? 1.018 : 0.867
        const z = small ? 0.078 : 0.11 * Math.sin(i * 2.2)
        l.position.set(
          x + (slot.x - x) * t,
          y + (slot.y - y) * t * t + 0.033 * Math.sin(PI * t),
          z * (1 - t) + slot.z * t,
        )
        l.rotation.set(0.73*i*(1-t), 0.11*Math.sin(3*i), (i-4.2)*(1-t))
        l.scale.setScalar(0.67+0.07*t)
      })
      lemons.forEach((l, i) => {
        l.visible = i < landed
        l.position.y = places[i].y
        l.scale.setScalar(0.74)
        l.rotation.set(0, 0.11 * Math.sin(3*i), 0)
        if (tip && i >= s.intake) {
          const t = clamp((out - spillTime(i - s.intake, n) - 0.247) / 0.09)
          l.position.y += 0.014 * 4 * t * (1 - t)
        }
      })
    }
    if (sale) {
      if (mode === 'jug') {
        const a = ease((out - 0.126) / 0.245) * ease((0.916 - out) / 0.256)
        counterFlow(
          V(stand.x + 0.061, 1.726, stand.z + 0.593),
          V(stand.x + 0.16, 1.525, stand.z + 0.62),
          2 * ease((a - 0.89) / 0.11),
          s.elapsed,
        )
      }
      if (job.kind === 'tank' || (mode === 'jug' && out > 0.56) || mode === 'barrel') {
        const a =
          job.kind === 'tank'
            ? ease((out - 0.16) / 0.115) * ease((0.84 - out) / 0.117)
            : ease((out - 0.56) / 0.081) * ease((0.9 - out) / 0.09)
        counterFlow(
          V(stand.x - 0.09, 1.138, stand.z + 0.279),
          V(stand.x - 0.089, 0.987, stand.z + 0.283),
          1.7 * a,
          s.elapsed,
        )
      }
    }
  }
  function position(o, id, job) {
    const a = job.p,
      origin = station(job.source || 'twist')
    if (job.type === 'tip') {
      const tilt = ease((a - 0.04) / 0.36) * ease((0.969 - a) / 0.274)
      if (job.source === 'vat') {
        o.root.position.copy(spill.position).add(V(-1.62, 0.097 + 1.415 * tilt, -0.053))
        o.root.rotation.z = -tilt * 1.789
        return s.load * (1 - ease((a - 0.263) / 0.415))
      }
      // Roll the front rim up to the inlet. The outgoing fruit starts
      // just over this lip while the handles come up behind the tray.
      const pour = ease((a - 0.035) / 0.29) * ease((0.97 - a) / 0.285)
      const side = job.source === 'chop' ? 1 : -1
      o.root.rotation.set(-0.89 * pour, side * PI / 2, 0, 'YXZ')
      o.root.scale.setScalar(0.81)
      const edge = id === 'barrow' ? V(0, 0.996, -0.587) : V(0, 0.946, -0.55)
      edge.multiplyScalar(o.root.scale.x).applyQuaternion(o.root.quaternion)
      o.root.position.copy(bin.position).add(V(side * (0.77 - 0.564 * pour), 0.808, 0)).sub(edge)
      return s.load * (1 - clamp((a - 0.31) / 0.32))
    }
    if (job.type === 'fill') {
      o.root.position
        .copy(origin)
        .add(id === 'tray' ? V(0, 0.274, 0.22) : id === 'jug' ? V(0, 0.069, 0.267) : V(0, 0.067, barrelDock))
      if (id === 'barrel')
        o.root.rotation.y = (['mill','engine','giant'].includes(job.source) ? 1 : -1) * PI / 2
      const lift = ease((a - 0.814) / 0.186)
      if (id === 'tray') {
        const u = clamp((a - 0.16) / 0.65) * job.n
        const i = Math.min(job.n - 1, Math.floor(u)),
          j = Math.min(i + 1, job.n - 1)
        const slide = ease((u - i - 0.68) / 0.32),
          k = ease(a / 0.16) * (1 - lift)
        o.root.position.x -= k * 0.143 * (trayColumn(i) * (1 - slide) + trayColumn(j) * slide - 1.5)
        o.root.position.z -=
          k * 0.161 * (Math.floor(i / 4) * (1 - slide) + Math.floor(j / 4) * slide - 0.5)
        o.root.position.y += lift * 0.183
        o.root.position.z += lift * 0.247
        return i + clamp((u - i) * 1.49)
      }
      if (id !== 'barrel') {
        o.root.position.y += lift * 0.193
        o.root.position.z += lift * 0.247
      }
      return job.n * ease((a - 0.18) / 0.62)
    }
    const slide = ease(a / 0.326),
      lift = Math.sin(PI * slide)
    if (id === 'tray') {
      o.root.position.set(stand.x - 0.09 - (1 - slide) * 0.889, 0.905 + lift * 0.132, stand.z)
      o.root.rotation.y = -PI / 2
      return job.n * (1 - ease((a - 0.53) / 0.34))
    }
    if (id === 'jug') {
      const up = ease((a - 0.03) / 0.33) * ease((0.96 - a) / 0.292)
      o.root.position.set(stand.x - 0.7 + 0.387 * up, 1.14 + 0.767 * up, stand.z + 0.62)
      o.root.rotation.z = -up * 1.64
    }
    if (id === 'barrel') {
      o.root.position.set(stand.x - 1.037 - (1 - slide) * 0.59, 0.071, stand.z + 0.482)
      o.root.rotation.y = PI / 2
    }
    return job.n * (1 - ease((a - 0.32) / 0.421))
  }
  update(0, '', 0, null, 0, 0)
  function pickup() {
    return {
      centers: cups.map(({ g }) => g.getWorldPosition(V()).add(V(0, 0.114, 0))),
      palm: bench.localToWorld(V(0.323, 0.921, 0.078)),
    }
  }
  return { root, update, install, position, pickup, bin }
}
