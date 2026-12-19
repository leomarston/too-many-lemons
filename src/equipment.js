import { pailSlot, loadSlots, loadSlot, loadCount, cartPickup } from './picking.js'
import { wheelbarrow } from './implements.js'
import { tanker, cab, treads, bucket, drum, excavator } from './vehicles.js'
import { cupSurface } from './lemonade.js'
import { baseUnit, twistBowl, leverDetails, cutSeat, cutSize, millDetails, hydraulic } from './machining.js'
import { polish, studs } from './finish.js'
import {
  T,
  PI,
  TAU,
  group,
  box,
  rod,
  tube,
  cyl,
  ring,
  ball,
  bake,
  scene,
  mesh,
  metal,
  red,
  white,
  dark,
  clamp,
  ease,
} from './core.js'
import { pressGrip, handleGrip } from './sculpt.js'
import { plaque } from './workshop.js'
import { fruitGeometry, skin } from './citrus.js'
import { byId } from './progression.js'

const iron = 0x343a45,
  rubber = 0x202430,
  shade = 0x962627,
  brass = 0xf5ad32,
  juice = 0xffd342,
  blue = 0x429592
const pair = [-1, 1],
  lemon = fruitGeometry(12, 10)
export const docks = {
  twist: [6.47, 7.03],
  lever: [7.53, 7.03],
  chop: [8.68, 7.03],
  mill: [10, 7.03],
  engine: [11.69, 7.1],
  giant: [13.95, 7.33],
  vat: [10.99, 11.69],
  pipe: [7.91, 12.84],
  tanker: [2.84, 14.49],
  pail: [12.6, 11.13],
  barrow: [13.34, 11.63],
  cart: [14.42, 10.98],
  tray: [8.52, 11.5],
  jug: [9.14, 11.5],
  barrel: [9.14, 12.61],
  loader: [-4.84, -2.38],
  roller: [-1.85, 4.02],
  digger: [8.26, -6.43],
  belt: [5.81, -6.46],
}
export const trayColumn = (i) => i < 4 ? i : 7 - i
export const location = (id) => ({ x: docks[id][0], z: docks[id][1], y: id === 'vat' ? 0.39 : 1.08 })
function axle(p, x, y, z, r, len, c) {
  return rod(p, [x - len / 2, y, z], [x + len / 2, y, z], r, c, r, 24)
}
function gauge(p, x, y, z, s, anchor, motion, pressure = false) {
  const m = group(p, x, y, z)
  m.scale.setScalar(s)
  for (const [r, c, t] of [
    [0.123, iron, 0],
    [0.102, white, 0.015],
  ])
    rod(m, [0, 0, t], [0, 0, t + 0.027], r, c, r, 32)
  ring(m, 0, 0, 0.043, 0.11, 0.011, metal).rotation.x = 0
  for (let i = -10; i <= 10; i++) {
    const a = i * 0.216
    box(
      m,
      0.082 * Math.sin(a),
      0.082 * Math.cos(a),
      0.046,
      0.005,
      i % 2 ? 0.009 : 0.022,
      0.005,
      i > 6 ? red : dark,
    ).rotation.z = -a
  }
  const pivot = group(anchor, x, y, z + 0.05 * s)
  pivot.scale.setScalar(s)
  rod(pivot, [0, -0.022, 0], [0, 0.076, 0], 0.008, red, 0.002)
  rod(pivot, [0, 0, 0], [0, 0, 0.013], 0.014, iron)
  bake(pivot)
  motion.push((p, run, level) => {
    const amount = pressure ? (run ? ease(p * 1.85) * ease((1 - p) * 3) : 0) : level
    pivot.rotation.z = 2.11 - amount * 4.06
  })
}
function bolts(p, x, y, z, w) {
  for (let s of pair) rod(p, [x + s * w, y, z], [x + s * w, y, z + 0.017], 0.016, metal, 0.016, 6)
}
function band(p, x, y, z, r, h, color = red) {
  cyl(p, x, y, z, r, r, h, color, 32)
  for (let s of pair) ring(p, x, y + s * h * 0.491, z, r, 0.011, metal)
}
export function wheel(p, x, y, z, r) {
  const hub = group(p, x, y, z)
  axle(hub, 0, 0, 0, r, 0.54 * r, rubber)
  for (const side of pair) {
    axle(hub, side * r * 0.277, 0, 0, r * 0.676, r * 0.088, white)
    axle(hub, side * r * 0.336, 0, 0, r * 0.45, r * 0.095, red)
    axle(hub, side * r * 0.388, 0, 0, r * 0.155, r * 0.1, iron)
  }
  treads(hub, r)
  hub.userData.radius = r
  bake(hub)
  return hub
}
function fruitBank(p, n, point, size = 1) {
  const obj = new T.InstancedMesh(lemon, skin, n),
    m = new T.Object3D()
  for (let j = 0; j < n; j++) {
    const [x, y, z, yaw] = point(j)
    m.position.set(x, y, z)
    if (yaw != null) m.rotation.set(0, yaw, 0)
    else m.rotation.set(j * 1.7, j * 2.4, 0.43 * Math.sin(3.9 * j))
    m.scale.setScalar(size)
    m.updateMatrix()
    obj.setMatrixAt(j, m.matrix)
  }
  obj.castShadow = true
  obj.frustumCulled = false
  p.add(obj)
  return obj
}
// Clip to the existing button box on the right-hand upright.
export function motorSwitch(parent) {
  const root = group(parent)
  const casing = group(root)
  box(casing, 0, 0, 0, .257, .472, .153, iron, .029)
  box(casing, 0, 0, .072, .233, .438, .025, brass, .016)
  box(casing, 0, -.043, .085, .119, .264, .024, rubber, .019)
  bolts(casing, 0, -.187, .081, .084)
  rod(casing, [0,.145,.077], [0,.145,.103], .064, iron)
  bake(casing)
  const on = ball(root, 0, .145, .104, .049, .049, .026, 0x4af597)
  const off = ball(root, 0, .145, .104, .049, .049, .026, 0xdc372b)
  const handle = group(root, 0, -.043, .102)
  rod(handle, [0,0,0], [0,0,.14], .019, metal)
  axle(handle, 0, 0, .14, .045, .156, red)
  for (const x of pair) axle(handle, x * .069, 0, .14, .046, .012, white)
  bake(handle)
  return { root, set(enabled, dt) {
    on.visible = enabled
    off.visible = !enabled
    const target = enabled ? -.83 : .83
    handle.rotation.x += (target - handle.rotation.x) * (dt ? 1 - Math.exp(-18 * dt) : 1)
  } }
}

export function equipment(id, parent = scene) {
  const root = group(parent),
    body = group(root),
    wheels = [],
    motion = [],
    upgrades = [],
    grips = [],
    cups = []
  root.name = byId[id].name
  let fruits, fill, bed, bail, rotor, arms, lever, hub, scooper, pickup
  const small = ['twist', 'lever', 'chop', 'mill'].includes(id)
  if (small || ['engine', 'giant'].includes(id)) {
    const w = { twist: 0.83, lever: 0.94, chop: 1.13, mill: 1.19, engine: 1.53, giant: 2.18 }[id],
      d = small ? 0.76 : w * 0.75
    for (const s of pair)
      for (const q of pair) {
        box(body, s * (w / 2 - 0.091), 0.415, q * (d / 2 - 0.082), 0.08, 0.79, 0.08, iron, 0.01)
        cyl(body, s * (w / 2 - 0.091), 0.054, q * (d / 2 - 0.082), 0.073, 0.082, 0.08, rubber)
      }
    box(body, 0, 0.43, 0, w - 0.128, 0.608, d - 0.122, white, 0.041)
    box(body, 0, 0.443, d / 2 - 0.051, w - 0.224, 0.44, 0.035, red, 0.016)
    box(body, 0, 0.802, 0, w, 0.09, d, metal, 0.028)
    box(body, 0, 0.731, 0, w, 0.067, d, shade, 0.023)
    bolts(body, 0, 0.614, d / 2 - 0.026, w * 0.5 - 0.156)
    const width = id === 'chop' ? w - 0.28 : w * 0.645 - 0.125
    const offset = id === 'chop' ? 0 : -w * 0.116
    box(body, offset, 0.482, d * 0.5 - 0.025, width + 0.019, 0.143, 0.024, metal, 0.011)
    plaque(
      body,
      offset,
      0.482,
      d * 0.5 - 0.012,
      width,
      0.126,
      byId[id].name.toUpperCase(),
      '#233b41',
      '#fff6da',
      0.72,
    )
    for (let j = 0; j < 5; j++)
      box(body, offset + (j - 2) * 0.045, 0.303, d * 0.5 - 0.026, 0.018, 0.083, 0.014, shade, 0.004)
    baseUnit(body, root, id, w, d, motion)
    const head = group(root)
    if (id === 'twist') {
      twistBowl(body)
      band(body, 0, 0.904, -0.042, 0.24, 0.11, red)
      cyl(body, 0, 0.997, -0.042, 0.292, 0.216, 0.095, white, 36)
      ring(body, 0, 1.044, -0.042, 0.29, 0.013, metal)
      const runoff = cupSurface(root, 1.055, 0.256)
      runoff.position.z = -0.042
      cyl(body, 0, 1.132, -0.042, 0.034, 0.13, 0.178, white)
      for (let j = 0; j < 10; j++) {
        const a = (j * TAU) / 10
        rod(
          body,
          [0.135 * Math.cos(a), 1.064, -0.042 + 0.135 * Math.sin(a)],
          [0.034 * Math.cos(a), 1.215, -0.042 + 0.034 * Math.sin(a)],
          0.011,
          metal,
        )
      }
      head.position.z = -0.042
      const half = mesh(head, fruitGeometry(24, 18, true), skin)
      half.rotation.z = PI / 2
      half.scale.setScalar(1.52)
      // An overhand grip turns back and forth on the cone. The wrist
      // reverses with the fruit, while the forearm points toward the player.
      const wrist = group(root),
        hand = parent === scene ? pressGrip(wrist) : null
      wrist.scale.setScalar(1.53)
      if (hand) {
        hand.root.getObjectByName('squeezing-hand').name = 'juicer-hand'
      }
      motion.push((p, run) => {
        head.visible = wrist.visible = run
        // Enter and leave with the fruit, without sweeping back between halves.
        const away = hand ? 1 - ease(p / 0.104) * ease((1 - p) / 0.104) : 0
        head.position.x = 0.72 * away
        head.position.z = -0.042 + 0.905 * away
        p = (p * 2) % 1
        const load = ease(p * 5) * ease((1 - p) * 5)
        runoff.visible = run && load > 0.18
        runoff.scale.setScalar(0.133 + 0.13 * load)
        head.position.y =
          1.359 - 0.185 * load + 0.021 * Math.sin(p * PI * 4) + 0.105 * Math.sin(away * PI)
        head.rotation.y = -0.42 + load * 0.53 * Math.sin(p * TAU * 2)
        head.scale.y = 1 - load * 0.09
        wrist.position.copy(head.position)
        if (hand && run) {
          hand.root.rotation.y = head.rotation.y
          hand.pose(0.26 * load, 0.2 * (1 - load))
        }
      })
    } else if (id === 'lever' || id === 'chop') {
      const cut = id === 'chop'
      box(body, 0, 0.856, 0, w - 0.179, 0.045, 0.462, iron, 0.009)
      for (const s of pair) {
        const x = s * (w * 0.5 - 0.107)
        rod(body, [x, 0.847, -0.163], [x, 1.63, -0.163], 0.034, metal)
        box(body, x, 1.565, -0.163, 0.113, 0.177, 0.127, red, 0.03)
      }
      box(body, 0, 1.596, -0.163, w - 0.074, 0.114, 0.156, white, 0.026)
      box(body, 0, 0.898, 0, w - 0.119, 0.082, 0.516, cut ? 0xd19650 : white, 0.018)
      head.position.set(0, 1.281, 0)
      if (cut) {
        box(head, 0, 0, 0, w - 0.192, 0.106, 0.394, red, 0.026)
        for (let i = 0; i < 4; i++)
          box(head, (i - 1.5) * 0.195, -0.116, 0, 0.018, 0.167, 0.443, metal, 0.005)
      } else {
        cyl(body, 0, 0.958, 0, 0.246, 0.221, 0.065, red, 32)
        band(head, 0, 0, 0, 0.229, 0.102, white)
        cyl(head, 0, 0.188, 0, 0.063, 0.063, 0.35, metal)
      }
      lever = group(root, 0, 1.586, -0.158)
      for (let s of pair) rod(lever, [s * 0.204, 0, 0], [s * 0.204, 0.275, 0.519], 0.022, iron)
      axle(lever, 0, 0.275, 0.519, 0.052, 0.537, red)
      leverDetails(body, head, lever, w, cut)
      bake(lever)
      bake(head)
      fruits = fruitBank(
        root,
        cut ? 16 : 1,
        cut ? cutSeat : () => [0, 1.054, 0, 0],
        cut ? cutSize : 0.86,
      )
      motion.push((p, run) => {
        const a = run ? Math.sin(PI * (cut ? p : p * 2)) ** 2 : 0
        // Knife tips stop in the board slots. The press face compresses
        // the fruit against its fixed base only once it makes contact.
        head.position.y = 1.328 - (cut ? 0.187 : 0.247) * a
        if (!cut) {
          const plate = 0.9905
          const gap = head.position.y - 0.051 - plate
          const height = Math.min(clamp(gap / 0.126), run ? 1 - ease((p - 0.68) / 0.18) : 1)
          const width = 1 + 0.22 * (1 - height)
          fruits.scale.set(width, height, width)
          fruits.position.y = plate * (1 - height)
          fruits.visible = height > 0.01
        }
        lever.rotation.x = a * 1.157
      })
    } else if (id === 'mill') {
      box(body, 0, 1.108, -0.048, 0.79, 0.518, 0.52, red, 0.062)
      for (let j = 0; j < 4; j++) box(body, 0, 0.999 + j * 0.068, 0.223, 0.5, 0.024, 0.024, iron, 0.01)
      for (const s of pair) {
        box(body, 0, 1.485, -0.048 + s * 0.258, 0.864, 0.341, 0.035, white, 0.012).rotation.x = s * 0.411
        box(body, s * 0.421, 1.485, -0.048, 0.04, 0.341, 0.646, metal)
      }
      rotor = group(root, 0.493, 1.183, 0)
      const rim = ring(rotor, 0, 0, 0, 0.316, 0.03, red)
      rim.rotation.set(0, PI / 2, 0)
      for (let j = 0; j < 3; j++)
        rod(
          rotor,
          [0, 0, 0],
          [0, 0.307 * Math.sin((j * TAU) / 3), 0.307 * Math.cos((j * TAU) / 3)],
          0.021,
          iron,
        )
      axle(rotor, -0.034, 0, 0, 0.071, 0.202, metal)
      axle(rotor, 0.091, 0.302, 0, 0.037, 0.184, dark)
      millDetails(body, root, rotor, motion)
      bake(rotor)
      motion.push((p) => (rotor.rotation.x = p * TAU * 2))
      fruits = fruitBank(
        root,
        18,
        (i) => [((i % 5) - 2) * 0.15, 1.59 + Math.sin(i * 4) * 0.039, (Math.floor(i / 5) - 1.5) * 0.146],
        0.88,
      )
    } else {
      const h = id === 'giant' ? 3.78 : 2.45
      for (const s of pair) {
        box(body, s * w * 0.435, h / 2, 0, w * 0.12, h, 0.42, shade, 0.039)
        rod(body, [s * w * 0.367, 0.82, 0.215], [s * w * 0.367, h, 0.215], 0.051, metal)
        box(body, s * w * 0.433, h - 0.083, 0.011, w * 0.148, 0.402, d * 0.79, red, 0.058)
      }
      box(body, 0, h, 0, w, 0.377, d * 0.75, white, 0.048)
      box(body, 0, h - 0.144, 0, w, 0.113, d * 0.769, red, 0.029)
      for (let j = -4; j <= 4; j++)
        box(body, j * w * 0.071, h + 0.037, d * 0.38, w * 0.032, 0.142, 0.026, iron, 0.007).rotation.z =
          -0.33
      band(body, 0, h + 0.286, 0, w * 0.162, 0.34, red)
      hydraulic(body, head, w, h, d)
      const piston = cyl(root, 0, 0, 0, 0.131, 0.131, 1, metal, 32)
      box(head, 0, 0, 0, w * 0.681, 0.239, d * 0.735, iron, 0.03)
      box(head, 0, 0.016, d * 0.372, w * 0.678, 0.154, 0.023, brass)
      for (let i = -3; i <= 3; i++)
        box(head, i * w * 0.089, 0.016, d * 0.39, w * 0.04, 0.16, 0.025, dark).rotation.z = -0.3
      gauge(body, -w * 0.41, 1.588, 0.26, 1.13, root, motion, true)
      box(body, w * 0.434, 1.418, 0.239, 0.206, 0.451, 0.211, iron, 0.033)
      for (const s of pair)
        ball(body, w * 0.434, 1.418 + s * 0.094, 0.357, 0.054, 0.052, 0.041, s === 1 ? blue : red)
      for (const s of pair) box(body, 0, 0.969, s * d * 0.336, w * 0.723, 0.21, 0.069, metal, 0.02)
      bake(head)
      motion.push(
        (p) => (head.position.y = 1.134 + (h - 1.609) * (1 - ease(p * 1.72) * ease((1 - p) * 3.21))),
      )
      motion.push(() => {
        const bottom = head.position.y + 0.162
        piston.scale.y = Math.max(0.01, h - 0.292 - bottom)
        piston.position.y = bottom + piston.scale.y * 0.5
      })
      fruits = fruitBank(
        root,
        42,
        (i) => [
          ((i % 7) - 3) * w * 0.093,
          1.082 + 0.064 * Math.cos(i * 1.9),
          (Math.floor(i / 7) - 2.5) * d * 0.098,
        ],
        w * 0.534,
      )
    }
    for (let i = 0; i < 4; i++)
      upgrades.push(box(root, (i - 1.5) * 0.071, 0.162, d * 0.5 - 0.02, 0.052, 0.026, 0.014, brass))
  } else if (['pail', 'jug', 'tray', 'barrow', 'barrel', 'cart'].includes(id)) {
    const wheeled = ['barrow', 'cart', 'barrel'].includes(id)
    bed = group(root, 0, wheeled ? 0.55 : 0.023, 0)
    if (id === 'barrow') {
      wheelbarrow(body,bed)
      wheels.push(wheel(root,0,0.245,-0.526,0.236))
    } else if (wheeled) {
      for (const s of pair) {
        wheels.push(wheel(root, s * 0.395, 0.256, -0.12, 0.243))
        rod(body, [s * 0.277, 0.398, -0.552], [s * 0.277, 0.888, 0.889], 0.028, metal)
        rod(body, [s * 0.277, 0.835, 0.728], [s * 0.277, 0.901, 0.936], 0.039, rubber)
        rod(body, [s * 0.273, 0.571, 0.336], [s * 0.273, 0.045, 0.251], 0.031, iron)
      }
      axle(body, 0, 0.253, -0.12, 0.063, 0.853, iron)
      for (const a of pair) {
        box(body, a * 0.28, 0.461, -0.11, 0.073, 0.169, 0.655, iron, 0.009)
        rod(body, [a * 0.28, 0.254, -0.119], [a * 0.28, 0.521, -0.311], 0.03, shade)
        rod(body, [a * 0.28, 0.254, -0.119], [a * 0.28, 0.521, 0.128], 0.03, shade)
        box(body, a * 0.274, 0.021, 0.248, 0.116, 0.043, 0.157, rubber, 0.016)
        for (let i = 0; i < 5; i++)
          rod(
            body,
            [a * 0.277, 0.847 + 0.013 * i, 0.761 + 0.04 * i],
            [a * 0.277, 0.851 + 0.013 * i, 0.773 + 0.04 * i],
            0.041,
            0x50505a,
          )
      }
    }
    if (id === 'barrel') {
      band(bed, 0, 0.33, 0, 0.357, 0.748, white)
      band(bed, 0, 0.333, 0, 0.37, 0.266, red)
      gauge(body, 0, 0.89, 0.371, 0.938, root, motion)
      for (const side of pair) {
        box(body, side * 0.37, 0.891, 0, 0.03, 0.589, 0.081, iron, 0.01)
        const glass = box(root, side * 0.387, 0.621, 0, 0.009, 0.55, 0.053, juice)
        motion.push((p, run, level) => {
          glass.visible = level > 0
          glass.scale.y = 0.55 * level
          glass.position.y = 0.621 + 0.275 * level
        })
        for (let i = 0; i < 11; i++)
          box(body, side * 0.386, 0.621 + i * 0.055, 0.048, 0.009, 0.006, i % 5 ? 0.018 : 0.034, metal)
      }
      cyl(bed, 0, 0.728, 0, 0.156, 0.156, 0.061, iron)
      for (const y of [0.048, 0.622]) ring(bed, 0, y, 0, 0.363, 0.021, metal)
      box(bed, 0, 0.787, 0, 0.17, 0.059, 0.054, red, 0.015)
      rod(bed, [0, 0.123, 0.311], [0, 0.123, 0.453], 0.031, metal)
      cyl(bed, 0, 0.095, 0.449, 0.029, 0.031, 0.089, iron)
      box(bed, 0, 0.164, 0.419, 0.136, 0.021, 0.044, red, 0.009)
    } else if (id === 'tray') {
      box(bed, 0, 0, 0, 0.628, 0.042, 0.373, red, 0.017)
      box(bed, 0, 0.022, 0, 0.581, 0.012, 0.332, shade, 0.006)
      for (const a of pair) {
        box(bed, 0, 0.03, a * 0.181, 0.627, 0.03, 0.016, metal, 0.005)
        tube(
          bed,
          [
            [a * 0.302, 0.013, -0.124],
            [a * 0.358, 0.067, -0.104],
            [a * 0.359, 0.067, 0.104],
            [a * 0.302, 0.013, 0.124],
          ],
          0.011,
          metal,
        )
      }
      fill = group(root)
      for (let i = 0; i < 8; i++) {
        const x = (trayColumn(i) - 1.5) * 0.143,
          z = (Math.floor(i / 4) - 0.5) * 0.161
        const cup = group(fill, x, 0, z)
        mesh(
          cup,
          new T.CylinderGeometry(0.066, 0.049, 0.162, 24, 1, true),
          new T.MeshLambertMaterial({ color: white, side: T.DoubleSide }),
          0,
          0.134,
          0,
        )
        cyl(cup, 0, 0.054, 0, 0.049, 0.049, 0.004, white)
        ring(cup, 0, 0.215, 0, 0.065, 0.004, white)
        ring(cup, 0, 0.17, 0, 0.06, 0.003, shade)
        mesh(cup, new T.CylinderGeometry(0.063, 0.056, 0.061, 24, 1, true), red, 0, 0.145, 0)
        bake(cup)
        const top = cupSurface(cup, 0.204, 0.06)
        cups.push({ cup, top })
      }
    } else {
      const W = wheeled ? 0.897 : 0.467,
        D = wheeled ? 1.11 : 0.428,
        H = wheeled ? 0.404 : 0.37
      if (!wheeled) {
        const c = mesh(
          bed,
          new T.CylinderGeometry(0.235, 0.171, 0.364, 32, 1, true),
          id === 'jug' ? white : red,
          0,
          0.19,
          0,
        )
        c.material = c.material.clone()
        c.material.side = T.DoubleSide
        cyl(bed, 0, 0.01, 0, 0.172, 0.172, 0.02, iron)
        ring(bed, 0, 0.37, 0, 0.239, 0.018, metal)
        // The picking bucket turns on its rivets while the bail stays in hand.
        if (id === 'pail') bail = group(root, 0, 0.329, 0)
        const handle = bail ? group(bail, 0, -0.306, 0) : bed
        for (const s of pair) rod(handle, [s * 0.223, 0.306, 0], [s * 0.168, 0.51, 0.148], 0.013, metal)
        axle(handle, 0, 0.51, 0.148, 0.022, 0.35, rubber)
        for (const a of pair) {
          axle(bed, a * 0.228, 0.306, 0, 0.045, 0.022, iron)
          axle(bed, a * 0.244, 0.306, 0, 0.023, 0.022, metal)
          axle(handle, a * 0.166, 0.51, 0.148, 0.026, 0.032, metal)
        }
        if (bail) bake(bail)
        ring(bed, 0, 0.027, 0, 0.172, 0.012, metal)
        for (let j = 0; j < 2; j++)
          ring(bed, 0, 0.071 + j * 0.021, 0, 0.184 + 0.004 * j, 0.006, id === 'jug' ? red : white)
        for (let j = 0; j < 4; j++) {
          const y = 0.139 + 0.051 * j
          box(
            bed,
            0,
            y,
            0.173 + 0.17 * y,
            0.059 - 0.023 * (j % 2),
            0.009,
            0.016,
            id === 'jug' ? iron : white,
            0.004,
          )
        }
      } else if (id === 'cart') {
        box(bed, 0, 0.025, 0, 0.719, 0.11, 0.869, iron, 0.032)
        for (const s of pair) {
          box(bed, s * 0.39, 0.201, 0, 0.061, H, D, white, 0.016).rotation.z =
            -s * 0.266
          box(bed, 0, 0.201, s * 0.497, W, H, 0.039, red, 0.011).rotation.x = s * 0.29
        }
        for (const side of pair) {
          rod(bed, [side * 0.446, 0.396, -0.551], [side * 0.446, 0.396, 0.551], 0.024, metal)
          axle(bed, 0, 0.396, side * 0.55, 0.026, 0.917, metal)
          for (const x of [-0.269, 0, 0.269]) {
            box(bed, x, 0.209, side * 0.522, 0.033, 0.323, 0.028, shade, 0.009).rotation.x = side * 0.29
            rod(bed, [x, 0.33, side * 0.554], [x, 0.33, side * 0.581], 0.014, metal, 0.013, 6)
          }
          box(
            bed,
            0.424 * side,
            0.209,
            0,
            0.034,
            0.328,
            0.865,
            0xe1d9c8,
            0.013,
          ).rotation.z = -side * 0.266
          for (let j = -1; j <= 1; j++)
            box(
              bed,
              side * 0.45,
              0.226,
              j * 0.24,
              0.027,
              0.247,
              0.055,
              white,
              0.009,
            ).rotation.z = -side * 0.266
        }
        scooper = group(bed, 0.43, 1.17, -0.31)
        rod(scooper, [0, -0.941, 0.576], [0, 0.01, 0.003], 0.027, 0xb67839)
        box(scooper, 0, -0.999, 0.628, 0.283, 0.329, 0.055, metal, 0.02).rotation.x = -0.54
        axle(scooper, 0, 0, 0, 0.044, 0.21, iron)
        bake(scooper)
      }
      if (id === 'jug') fill = cupSurface(root, 0.36, 0.21)
      else
        fruits = fruitBank(
          bed,
          wheeled ? loadSlots : 16,
          wheeled ? (i) => loadSlot(i, id === 'cart' ? 0.08 : 0.06) : pailSlot,
          wheeled ? 0.94 : 0.85,
        )
      if (wheeled && parent === scene) pickup = cartPickup(bed,fruits)
      for (let i = 0; i < 4; i++) {
        const rim = id === 'barrow' ? [0.5,0.6] : [D/2,W]
        upgrades.push(box(root, 0, bed.position.y + 0.394 + i * 0.031, rim[0], rim[1], 0.029, 0.036, brass))
      }
    }
    if (['cart', 'barrow', 'pail'].includes(id)) {
      for (let i = 0; i < 4; i++) {
        const wrap = bail ? group(bail, 0, -0.329, 0) : group(root)
        if (wheeled)
          for (const side of pair)
            rod(
              wrap,
              [side * 0.277, 0.844 + 0.014 * i, 0.758 + 0.044 * i],
              [side * 0.277, 0.856 + 0.014 * i, 0.795 + 0.044 * i],
              0.043,
              brass,
            )
        else axle(wrap, (i - 1.5) * 0.072, 0.533, 0.148, 0.026, 0.059, brass)
        grips.push(wrap)
      }
    }
    if (fruits) fruits.removeFromParent()
    if (scooper) scooper.removeFromParent()
    bake(bed)
    if (fruits) bed.add(fruits)
    if (scooper) bed.add(scooper)
    motion.push((p, run) => (bed.rotation.x = run ? -1.04 * Math.sin(p * PI) : 0))
  } else if (id === 'vat') {
    cyl(body, 0, 0.086, 0, 1.157, 1.16, 0.158, red, 48)
    for (let j = 0; j < 3; j++) ring(body, 0, 0.161 + j * 0.131, 0, 1.126, 0.088, j === 1 ? white : red)
    fill = cupSurface(root, 0.18, 1.081)
    for (const y of [0.216, 0.356]) ring(body, 0, y, 0, 1.171, 0.008, shade)
    for (let i = 0; i < 4; i++) {
      const a = group(body)
      a.rotation.y = (i * PI) / 2
      tube(
        a,
        [
          [-0.17, 0.369, 1.196],
          [-0.128, 0.376, 1.276],
          [0.128, 0.376, 1.276],
          [0.17, 0.369, 1.196],
        ],
        0.026,
        iron,
      )
      for (const s of pair) box(a, s * 0.169, 0.369, 1.19, 0.081, 0.099, 0.041, shade, 0.017)
    }
    rod(body, [0, 0.151, 1.156], [0, 0.151, 1.234], 0.066, metal)
    rod(body, [0, 0.151, 1.226], [0, 0.151, 1.267], 0.049, iron, 0.046, 8)
    fruits = fruitBank(root, 152, (i) => [
      Math.cos(i * 2.4) * Math.sqrt(i / 153),
      0.256 + 0.071 * Math.cos(i * 8),
      Math.sin(i * 2.4) * Math.sqrt(i / 153),
    ])
  } else if (id === 'pipe' || id === 'tanker') {
    const truck = id === 'tanker'
    if (truck) {
      tanker(body)
      for (const s of pair)
        for (const z of [-1.65, 0.914, 1.69]) wheels.push(wheel(root, s * 0.845, 0.391, z, 0.351))
      box(body, 0, 0.764, 0, 1.891, 0.29, 4.863, iron, 0.066)
      box(body, 0, 1.459, -1.739, 1.911, 1.48, 1.46, red, 0.128)
      box(body, 0, 1.761, -1.739, 1.94, 0.651, 1.495, 0x354d62, 0.082)
      box(body, 0, 2.22, -1.739, 2.015, 0.161, 1.53, white, 0.066)
      for (const s of pair) {
        box(body, s * 0.645, 1.12, -2.478, 0.353, 0.142, 0.046, 0xffdd89, 0.019)
        box(body, s * 0.917, 1.78, -1.655, 0.105, 0.742, 0.091, red)
      }
      const drum = group(body, 0, 1.739, 0.802)
      drum.rotation.x = PI / 2
      band(drum, 0, 0, 0, 0.854, 2.998, white)
      for (const s of pair) band(drum, 0, s * 1.237, 0, 0.877, 0.222, red)
      for (const s of pair) ball(drum, 0, s * 1.482, 0, 0.858, 0.251, 0.855, white)
      for (const s of pair) {
        const decal = group(body, s * 0.869, 1.719, 0.757)
        decal.rotation.y = (s * PI) / 2
        plaque(decal, 0, 0, 0, 1.99, 0.467, 'LEMUN AID', '#b5221c')
      }
    } else {
      band(body, 0, 0.686, 0, 0.421, 1.246, white)
      band(body, 0, 0.773, 0, 0.433, 0.352, red)
      gauge(body, 0, 0.763, 0.423, 1, root, motion)
      for (const y of [0.104, 0.167, 1.19, 1.26]) ring(body, 0, y, 0, 0.422, 0.015, metal)
      cyl(body, 0, 1.361, 0, 0.188, 0.406, 0.107, metal, 36)
      ring(body, 0, 1.424, 0, 0.169, 0.019, iron)
      box(body, -0.227, 0.722, 0.386, 0.095, 1.054, 0.067, iron, 0.023)
      fill = box(root, -0.227, 0.74, 0.418, 0.054, 1, 0.023, juice)
      for (let i = 0; i < 11; i++)
        box(body, -0.169, 0.237 + i * 0.097, 0.409, i % 2 ? 0.038 : 0.062, 0.01, 0.012, iron)
      rod(body, [0.163, 0.38, 0.366], [0.163, 0.38, 0.624], 0.045, metal)
      ring(body, 0.163, 0.38, 0.63, 0.104, 0.017, red).rotation.x = 0
      for (const side of pair)
        rod(body, [0.163, 0.38, 0.63], [0.163 + 0.103 * side, 0.38, 0.63], 0.012, red)
    }
  } else if (id === 'loader' || id === 'roller') {
    const loader = id === 'loader'
    cab(body, loader)
    for (let i = 0; i < 4; i++)
      upgrades.push(box(root, (i - 1.5) * 0.136, 1.237, 1.333, 0.102, 0.05, 0.038, brass))
    box(body, 0, 0.674, 0, 1.441, 0.364, 2.769, red, 0.103)
    box(body, 0, 1.048, 0.813, 1.417, 0.514, 1.016, white, 0.088)
    for (let i = 0; i < 7; i++) box(body, (i - 3) * 0.143, 1.03, 1.324, 0.072, 0.288, 0.022, iron, 0.005)
    for (const s of pair) {
      for (const j of pair) {
        rod(body, [s * 0.618, 0.788, 0.541 * j], [s * 0.618, 2.205, 0.541 * j], 0.045, iron)
        if (j === 1 || loader) wheels.push(wheel(root, s * 0.788, 0.477, j * 0.815, 0.465))
      }
      box(body, s * 0.52, 2.241, -0.616, 0.183, 0.119, 0.044, 0xffda85)
      box(body, s * 0.564, 1.204, 1.33, 0.157, 0.092, 0.051, red)
    }
    box(body, 0, 2.264, 0, 1.525, 0.156, 1.362, white, 0.051)
    band(body, 0, 2.411, 0, 0.103, 0.147, brass)
    box(body, 0, 0.981, 0, 0.612, 0.247, 0.612, rubber, 0.074)
    box(body, 0, 1.316, 0.25, 0.651, 0.678, 0.172, iron, 0.069)
    rod(body, [0, 0.73, -0.56], [0, 1.292, -0.374], 0.052, iron)
    ring(body, 0, 1.294, -0.374, 0.203, 0.03, rubber).rotation.x = 1.064
    if (loader) {
      arms = group(root, 0, 1.028, -0.114)
      bucket(arms)
      for (let s of pair) {
        rod(arms, [s * 0.597, 0, 0], [s * 0.733, -0.471, -1.466], 0.082, red)
        rod(arms, [s * 0.618, -0.113, -0.179], [s * 0.721, -0.623, -1.377], 0.044, metal)
      }
      box(arms, 0, -0.529, -1.802, 1.837, 0.148, 0.924, dark)
      box(arms, 0, -0.232, -1.437, 1.821, 0.703, 0.115, red, 0.029)
      for (const s of pair) box(arms, s * 0.888, -0.256, -1.794, 0.072, 0.588, 0.874, red)
      for (let j = -4; j <= 4; j++) box(arms, 0.191 * j, -0.518, -2.269, 0.121, 0.092, 0.299, metal)
      bake(arms)
      fruits = fruitBank(arms, 42, (i) => [
        ((i % 9) - 4) * 0.183,
        -0.144 + 0.059 * Math.cos(i * 4),
        -1.837 + 0.161 * (Math.floor(i / 9) - 2),
      ])
      motion.push(
        (p, run, ratio) =>
          (arms.rotation.x = -0.162 + 0.41 * ratio + (run ? 0.83 * Math.sin(p * PI) : 0)),
      )
    } else {
      hub = group(root, 0, 0.626, -1.113)
      axle(hub, 0, 0, 0, 0.619, 1.986, metal)
      for (const s of pair) {
        axle(hub, s, 0.0, 0, 0.463, 0.11, iron)
        axle(hub, s * 1.059, 0, 0, 0.277, 0.122, red)
        rod(body, [s * 1.104, 0.619, -1.113], [s * 0.692, 0.893, -0.184], 0.091, red)
      }
      drum(body, hub)
      bake(hub)
      wheels.push(hub)
    }
  } else if (id === 'digger') {
    for (const s of pair) {
      box(body, s * 0.77, 0.427, 0, 0.641, 0.833, 3.27, rubber, 0.206)
      for (let j = -2; j <= 2; j++) axle(body, s * 1.103, 0.413, j * 0.552, 0.257, 0.1, metal)
    }
    band(body, 0, 0.989, 0, 1.068, 0.391, red)
    box(body, 0, 1.712, 0.446, 2.057, 1.097, 1.729, white, 0.09)
    box(body, 0, 2.506, 0.632, 1.665, 0.964, 1.271, 0x354c5d, 0.099)
    box(body, 0, 3.018, 0.581, 1.84, 0.155, 1.47, red, 0.061)
    for (const s of pair) {
      rod(body, [s * 0.615, 1.44, 0], [s * 0.615, 1.832, -3.014], 0.194, red)
      rod(body, [s * 0.648, 2.58, 0.15], [s * 0.649, 1.833, -3.01], 0.046, metal)
    }
    rotor = group(root, 0, 1.84, -3.02)
    excavator(body, rotor)
    axle(rotor, 0, 0, 0, 0.364, 1.654, metal)
    for (let j = 0; j < 10; j++) {
      const bucket = group(rotor)
      bucket.rotation.x = (j * TAU) / 10
      rod(bucket, [0, 0, 0], [0, 1.339, 0], 0.096, iron)
      box(bucket, 0, 1.31, -0.193, 1.154, 0.378, 0.125, red, 0.031)
      box(bucket, 0, 1.155, 0, 1.154, 0.087, 0.548, shade, 0.016)
      for (const s of pair) box(bucket, s * 0.533, 1.314, 0, 0.091, 0.389, 0.541, red, 0.021)
      for (let k = -2; k <= 2; k++) box(bucket, k * 0.226, 1.494, 0.44, 0.13, 0.089, 0.182, metal, 0.014)
      box(bucket, 0, 1.478, 0.145, 1.166, 0.125, 0.528, metal, 0.018)
    }
    bake(rotor)
    motion.push((p) => (rotor.rotation.x = -p * TAU * 2))
  } else if (id === 'belt') {
    const length = 14.57
    const belt = group(root)
    for (let i = 0; i < 9; i++) {
      const z = 0.294 + i * 1.739
      axle(body, 0, 0.49, z, 0.083, 0.827, metal)
      for (const s of pair) {
        box(body, s * 0.367, 0.037, z, 0.149, 0.074, 0.212, iron, 0.014)
        box(body, s * 0.444, 0.565, z, 0.052, 0.269, 0.146, shade, 0.012)
        axle(body, s * 0.486, 0.52, z, 0.049, 0.052, iron)
        axle(body, s * 0.514, 0.52, z, 0.027, 0.025, metal)
        rod(body, [s * 0.367, 0.124, z], [s * 0.367, 0.454, z + 0.459], 0.027, iron)
      }
    }
    for (const s of pair) {
      box(body, s * 0.414, 0.779, length / 2, 0.08, 0.027, length, metal)
      box(body, s * 0.79, 0.844, 0, 0.086, 0.116, 1.114, shade, 0.019)
      box(body, s * 0.79, 0.496, 0, 0.177, 0.732, 1.111, brass, 0.026)
      for (const j of pair) box(body, s * 0.797, 0.135, j * 0.441, 0.184, 0.155, 0.214, iron, 0.018)
      const panel = group(body, s * 0.886, 0.533, 0)
      panel.rotation.y = (s * PI) / 2
      box(panel, 0, 0, 0, 0.679, 0.379, 0.038, iron, 0.018)
      for (let i = -2; i <= 2; i++)
        box(panel, i * 0.1, 0, 0.024, 0.036, 0.264, 0.015, metal, 0.005).rotation.z = -0.33
      studs(panel, 0, 0, 0.021, 0.571, 0.304, 0.015)
    }
    for (let j = -3; j <= 3; j++) box(body, 0, 0.831, j * 0.105, 1.331, 0.034, 0.043, metal, 0.008)
    for (let j = 0; j < 43; j++) box(belt, 0, 0.615, 0.188 + j * 0.325, 0.763, 0.033, 0.027, metal)
    bake(belt)
    motion.push((p, run, ratio, travel) => (belt.position.z = (travel * 1.68) % 0.325))
    box(body, 0, 0.517, length / 2, 0.824, 0.18, length, iron)
    for (let s of pair) {
      box(body, s * 0.411, 0.667, length / 2, 0.067, 0.209, length, red)
      for (let i = 0; i < 9; i++) {
        box(body, s * 0.369, 0.237, 0.294 + i * 1.739, 0.067, 0.534, 0.076, metal)
        axle(body, s * 0.441, 0.52, 0.294 + i * 1.739, 0.064, 0.068, white)
      }
    }

    box(body, 0, 0.416, 0, 1.712, 0.766, 1.072, brass, 0.056)
    box(body, 0, 0.811, 0, 1.504, 0.037, 0.867, iron)
    plaque(body, 0, 0.472, 0.541, 1.348, 0.233, 'TIP HERE', '#352717')
    fruits = fruitBank(root, 129, (i) => [
      ((i % 3) - 1) * 0.199,
      0.721 + Math.cos(i) * 0.042,
      0.33 + Math.floor(i / 3) * 0.325,
    ])
  }
  bake(body)
  polish(root, parent !== scene)
  const animate = (
    p = 0,
    run = false,
    ratio = 0,
    travel = 0,
    mods = 0,
    padding = 0,
    dig = 0,
    staged = 0,
    capacity = 32,
  ) => {
    if (scooper) {
      const stroke = Math.sin(PI * dig)
      scooper.rotation.x = 1.32 * stroke
      scooper.position.y = 1.17 - 0.24 * stroke
    }
    grips.forEach((g, i) => (g.visible = i < padding))
    for (let i = 0; i < upgrades.length; i++) upgrades[i].visible = i < mods
    if (fruits) {
      fruits.count = id === 'barrow' || id === 'cart' ? loadCount(ratio,capacity) :
        id === 'pail' ? Math.round(clamp(ratio) * (8 + 2*mods)) :
        Math.ceil(clamp(ratio) * fruits.instanceMatrix.count)
      if (id === 'belt') fruits.position.z = (travel * 1.68) % 0.325
      if (id === 'mill' || id === 'engine' || id === 'giant')
        fruits.position.y = run ? -0.145 * ease(p * 1.72) : 0
    }
    if (fill) {
      if (id === 'tray')
        cups.forEach(({ cup, top }, i) => {
          cup.visible = i < Math.max(staged, Math.ceil(8 * ratio))
          const level = clamp(8 * ratio - i)
          top.visible = level > 0
          top.position.y = 0.066 + 0.14 * level
          top.scale.setScalar(0.046 + 0.016 * level)
        })
      else if (id === 'pipe') {
        fill.visible = ratio > 0
        fill.scale.y = Math.max(0.008, ratio)
        fill.position.y = 0.224 + ratio * 0.5
      } else {
        if (id === 'vat') fill.visible = run
        fill.position.y = (id === 'vat' ? 0.17 : 0.059) + ratio * (id === 'vat' ? 0.075 : 0.289)
        if (id === 'jug') {
          fill.visible = ratio > 0
          const r = 0.16 + ratio * 0.057
          fill.scale.set(r, r, 1)
        }
      }
    }
    for (const w of wheels) w.rotation.x = -travel / (w.userData.radius || 0.619)
    for (const fn of motion) fn(p, run, ratio, travel)
  }
  const handles = bail ? group(bail, 0, -0.329, 0) : group(root)
  if (parent === scene && ['tray', 'barrel', 'barrow', 'cart'].includes(id)) {
    for (const side of pair) {
      const palm = handleGrip(handles)
      palm.scale.x = side
      const tray = id === 'tray'
      palm.position.set(side * (tray ? 0.359 : 0.277), tray ? 0.098 : 0.892, tray ? 0.012 : 0.852)
      if (tray) palm.scale.multiplyScalar(0.83)
    }
  }
  handles.visible = false
  animate()
  return { root, animate, handles, bail, pickup }
}
