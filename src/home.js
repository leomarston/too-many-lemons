import { plant } from './houseplants.js'
import { cabinetModel } from './wardrobe.js'
import { setback } from './floor.js'
import { blocks } from './core.js'
import { installCabinet } from './cabinet.js'
export let cabinet
import {
  T,
  PI,
  TAU,
  scene,
  still,
  group,
  box,
  ball,
  cyl,
  rod,
  ring,
  tube,
  canvas,
  plane,
  blob,
  bake,
  block,
  clamp,
  white,
  dark,
  metal,
} from './core.js'
import { randomStream } from './surfaces.js'

const oak = 0xa85c34,
  walnut = 0x643634,
  brass = 0xf1b44d,
  mint = 0x8ccab2,
  tile = 0xffebc9,
  poppy = 0xdb4837
const pair = [-1, 1]
const kitchenFinish = {
  plaster: 0xe7e5df,
  millwork: 0xc8c3bb,
  enamel: 0xfffdf7,
  inset: 0xe8e5de,
  oak: 0xa47858,
  iron: 0x414143,
  nickel: 0xbab9b7,
  stone: 0xf1eeea,
  floor: [0xd3cec6, 0xd9d4ce, 0xccc8c2, 0xd6d1cc],
  clay: 0xb85139,
}
function print(parent, x, y, z, w, h, tex, flat = false) {
  return plane(parent, x, y, z, w, h, new T.MeshBasicMaterial({ map: tex }), flat)
}

function shell(p) {
  const finish = kitchenFinish
  // Exterior runs are given in world coordinates. Frames and sills span the wall thickness.
  function wall(axis, at, start, end, windows, color) {
    const vertical = axis === 'x'
    const run = group(p, vertical ? at : 0, 0, vertical ? 0 : at)
    if (vertical) run.rotation.y = -PI / 2
    const inner = (vertical ? at > 21 : at < 11) ? 1 : -1
    function panel(a, b, low = 0, top = 3.14) {
      // Split the two long walls at the kitchen arch so both rooms can have their own paint.
      if (vertical && a < 12.4 && b > 12.4) {
        panel(a, 12.4, low, top)
        panel(12.4, b, low, top)
        return
      }
      const mid = (a + b) / 2
      const kitchenSide = vertical ? mid < 12.4 : at < 12.4
      box(run, mid, (low + top) / 2, 0, b - a, top - low, 0.18, 0xf2cca1)
      const n = Math.ceil((b - a) / 0.65)
      for (let i = 0; i < n; i++) {
        const x = a + ((i + 0.5) * (b - a)) / n
        box(
          run,
          x,
          (low + top) / 2,
          0.093 * inner,
          (b - a) / n,
          top - low,
          0.012,
          kitchenSide ? finish.plaster : color,
        )
        if (low === 0) {
          box(
            run,
            x,
            0.64,
            0.108 * inner,
            (b - a) / n - 0.004,
            0.8,
            0.022,
            kitchenSide ? finish.millwork : vertical && at > 21 ? 0x563428 : 0xedd4ab,
          )
          box(
            run,
            x,
            0.64,
            0.125 * inner,
            0.033,
            0.8,
            0.026,
            kitchenSide ? finish.inset : vertical && at > 21 ? 0x945531 : tile,
          )
        }
      }
      if (!low) {
        box(run, mid, 0.315, 0.137 * inner, b - a, 0.15, 0.072, white)
        box(run, mid, 1.04, 0.136 * inner, b - a, 0.066, 0.08, white)
      }
      if (top > 3) box(run, mid, 3.077, 0.14 * inner, b - a, 0.15, 0.12, tile)
      if (inner > 0)
        for (let i = 1; i <= 13; i++) {
          const y = i * 0.224
          if (y > low && y < top) box(run, mid, y, -0.099, b - a, 0.018, 0.04, 0xb6aa99)
        }
    }
    let cursor = start
    function collider(a, b) {
      if (vertical) block(at, (a + b) / 2, 0.18, b - a)
      else block((a + b) / 2, at, b - a, 0.18)
    }
    let solid = start
    for (const [mid, width, low = 1.15] of windows) {
      const a = mid - width / 2,
        b = mid + width / 2
      panel(cursor, a)
      if (low) panel(a, b, 0, low)
      else {
        collider(solid, a)
        solid = b
      }
      panel(a, b, 2.68, 3.14)
      for (const x of [a, b]) box(run, x, (low + 2.68) / 2, 0, 0.113, 2.68 - low, 0.33, white)
      box(run, mid, 2.72, 0, width + 0.22, 0.14, 0.34, white)
      if (low) {
        box(run, mid, low, 0, width + 0.27, 0.08, 0.51, white)
        box(run, mid, (2.68 + low) / 2, 0, 0.054, 2.68 - low, 0.09, white)
        box(run, mid, 2.16, 0, width, 0.052, 0.09, white)
        for (const s of pair) box(run, mid + s * width * 0.25, 2.42, 0, 0.031, 0.55, 0.071, white)
      }
      cursor = b
    }
    panel(cursor, end)
    collider(solid, end)
  }
  wall(
    'x',
    17.74,
    5.85,
    18.25,
    [
      [13.77, 1.64, 0],
      [16.49, 2.1],
    ],
    0xe5cfae,
  )
  wall(
    'x',
    25.16,
    5.85,
    18.25,
    [
      [9.73, 2.46],
      [13.84, 1.63],
    ],
    0x224b43,
  )
  wall('z', 5.94, 17.83, 25.07, [[21.28, 2.25, 1.38]], finish.plaster)
  wall('z', 18.16, 17.83, 25.07, [[20.78, 2.79]], 0xe4cdac)
  for (const [a, b] of [
    [17.83, 19.63],
    [23.2, 25.07],
  ]) {
    const x = (a + b) / 2
    box(p, x, 1.69, 12.4, b - a, 2.9, 0.21, 0xffdfae)
    box(p, x, 1.69, 12.29, b - a, 2.9, 0.012, finish.plaster)
    block(x, 12.4, b - a, 0.21)
    for (const y of [0.32, 1.04, 3.06]) box(p, x, y, 12.4, b - a, 0.122, 0.27, white)
    const edge = x < 21 ? b : a
    box(p, edge, 1.55, 12.4, 0.15, 2.44, 0.33, white)
    for (const y of [0.36, 2.59]) box(p, edge, y, 12.4, 0.235, 0.2, 0.4, tile)
  }
  box(p, 21.42, 2.94, 12.4, 3.68, 0.43, 0.26, tile)
  box(p, 21.42, 2.716, 12.4, 3.85, 0.105, 0.34, white)
  for (let x of [19.84, 22.99])
    box(p, x, 2.54, 12.4, 0.13, 0.59, 0.26, white).rotation.z = x < 21 ? -0.82 : 0.82
  // Stop the floor at the inside wall faces. A single oak threshold is
  // the only strip spanning the wall between the two rooms.
  const left = 17.845,
    right = 25.055,
    near = 6.045,
    far = 18.055
  const width = right - left,
    planks = (far - 12.52) / 23,
    tiles = (12.28 - near) / 14
  box(p, 21.45, 0.098, 12.05, width, 0.196, far - near, walnut)
  const rand = randomStream(131)
  for (let j = 0; j < 23; j++) {
    const shift = 0.47 * Math.sin(j * 2.4)
    for (let i = 0; i < 4; i++) {
      const seam = (k) => left + (width * k) / 4 + (k === 0 || k === 4 ? 0 : shift)
      const a = seam(i),
        b = seam(i + 1)
      box(
        p,
        (a + b) / 2,
        0.215,
        12.52 + (j + 0.5) * planks,
        b - a - 0.004,
        0.05,
        planks - 0.004,
        [0xd38e51, 0xe3a15f, 0xeaaa69, 0xd99557][Math.floor(rand(0, 4))],
      )
    }
  }
  for (let j = 0; j < 14; j++)
    for (let i = 0; i < 16; i++)
      box(
        p,
        left + ((i + 0.5) * width) / 16,
        0.215,
        near + (j + 0.5) * tiles,
        width / 16 - 0.003,
        0.05,
        tiles - 0.003,
        finish.floor[Math.floor(rand(0, finish.floor.length))],
      )
  box(p, 21.415, 0.216, 12.4, 3.393, 0.052, 0.238, finish.oak)
  // Painted rafters
  for (let j = 0; j < 24; j++)
    box(p, 21.45, 3.144, 6.12 + j * 0.515, 7.45, 0.03, 0.515, j < 12 ? finish.enamel : 0xffefcc)
  for (let i = 0; i < 6; i++)
    box(p, 21.45, 3.061, 6.28 + i * 2.29, 7.3, 0.135, 0.155, i < 3 ? finish.oak : 0xc48751)
}

function entrance(p) {
  for (const z of [12.71, 14.84, 17.87]) block(15.91, z, 0.28, 0.28)
  for (let j = 0; j < 12; j++)
    box(still, 10.06 + 0.825 * j, 0.053, 13.77, 0.8, 0.102, 1.58, 0xe6d4b7, 0.032)
  box(still, 15.38 + setback, 0.091, 13.77, 0.37, 0.182, 1.74, 0xd5c8b6, 0.027)
  box(p, 17.688, 0.222, 13.77, 0.312, 0.052, 1.53, oak)
  box(p, 18.63, 1.45, 12.985, 1.56, 2.42, 0.1, poppy, 0.029)
  block(18.63, 12.985, 1.56, 0.1)
  for (const s of pair) {
    for (let x of [18.29, 18.97])
      for (let y of [0.62, 1.23, 1.84, 2.34]) {
        box(p, x, y, 12.985 + 0.054 * s, 0.546, 0.48, 0.045, 0xff7b4c, 0.025)
        box(p, x, y, 12.985 + 0.064 * s, 0.503, 0.44, 0.059, 0xc53627, 0.024)
      }
    box(p, 19.27, 1.26, 12.985 + 0.076 * s, 0.114, 0.274, 0.048, brass, 0.024)
    ball(p, 19.27, 1.31, 12.985 + 0.148 * s, 0.067, 0.065, 0.075, brass)
  }
  box(still, 17.42 + setback, 2.34, 14.97, 0.23, 0.38, 0.21, dark, 0.034)
  box(still, 17.38 + setback, 2.34, 14.97, 0.23, 0.29, 0.18, 0xffdd8b)
  const welcome = canvas(512, 256, (c) => {
    c.fillStyle = '#a8532e'
    c.fillRect(0, 0, 512, 256)
    c.lineWidth = 9
    c.strokeStyle = '#f7c875'
    c.strokeRect(17, 17, 478, 222)
    c.fillStyle = '#fff4c0'
    c.font = '900 118px Fredoka, sans-serif'
    c.textAlign = 'center'
    c.fillText('HOME', 256, 166)
  })
  const mat = print(p, 16.96, 0.247, 13.77, 1.32, 0.684, welcome, true)
  mat.rotation.order = 'YXZ'
  mat.rotation.y = -PI / 2
  plant(p, 16.38, 0.245, 15.38, 0.64, 'geranium')
}

function pendant(p, x, z, shade, y = 2.43) {
  rod(p, [x, y, z], [x, 3.14, z], 0.017, walnut)
  cyl(p, x, 3.09, z, 0.102, 0.086, 0.088, walnut)
  cyl(p, x, y + 0.17, z, 0.068, 0.09, 0.16, brass)
  cyl(p, x, y, z, 0.112, 0.397, 0.26, shade, 32)
  ring(p, x, y - 0.13, z, 0.392, 0.017, brass)
  cyl(p, x, y - 0.136, z, 0.38, 0.38, 0.008, 0xffedab, 32)
  ball(p, x, y - 0.148, z, 0.106, 0.089, 0.106, 0xfff7ce)
}
function skyline(p) {
  const g = group(p, 24.897, 2.185, 16.32)
  g.rotation.y = -PI / 2
  box(g, 0, 0, 0, 2.14, 1.29, 0.092, 0x452821, 0.018)
  box(g, 0, 0, 0.045, 2.068, 1.227, 0.028, 0xe0aa57)
  const art = canvas(1200, 680, (c) => {
    const grad = c.createLinearGradient(0, 0, 0, 650)
    grad.addColorStop(0, '#b74c38')
    grad.addColorStop(0.6, '#f5a856')
    grad.addColorStop(1, '#ffe1a7')
    c.fillStyle = grad
    c.fillRect(0, 0, 1200, 680)
    c.fillStyle = '#ffe6a1'
    c.beginPath()
    c.arc(731, 260, 179, 0, TAU)
    c.fill()
    for (let i = 0; i < 7; i++) {
      c.fillStyle = '#ef9851'
      c.fillRect(535, 245 + i * 23, 390, 3 + i * 1.7)
    }
    for (let j = 0; j < 4; j++) {
      c.fillStyle = ['#bc5638', '#803536', '#285050', '#123331'][j]
      c.beginPath()
      c.moveTo(0, 680)
      for (let i = 0; i <= 1200; i += 8)
        c.lineTo(
          i,
          299 +
            j * 92 +
            Math.sin(0.008 * i + 1.7 * j) * 67 +
            Math.sin(0.019 * i + j) * 21 +
            Math.sin(0.054 * i + j) * 7,
        )
      c.lineTo(1200, 680)
      c.fill()
    }
    for (let i = 0; i < 87; i++) {
      const x = i * 14,
        y = 555 + Math.sin(x * 0.008 + 5.1) * 62,
        h = 23 + 59 * (0.5 + 0.5 * Math.sin(67 * i))
      for (let j = 0; j < 3; j++) {
        c.beginPath()
        c.moveTo(x - 17 + j * 3, y + 34 - j * h * 0.3)
        c.lineTo(x, y - j * h * 0.29 - h * 0.46)
        c.lineTo(x + 17 - j * 3, y + 34 - j * h * 0.3)
        c.fill()
      }
    }
    c.lineWidth = 5
    c.strokeStyle = '#ffe3a0'
    c.strokeRect(18, 18, 1164, 644)
  })
  print(g, 0, 0, 0.062, 2.024, 1.177, art)
}

function lounge(p) {
  // Soft seating below the framed print.
  skyline(p)
  const coral = 0x984626
  blob(p, 24.33, 0.259, 16.24, 3.15, 5.38)
  block(24.37, 16.25, 1.12, 2.98, 1.33)
  for (let s of pair) {
    for (let a of pair) cyl(p, 24.38 + 0.38 * a, 0.364, 16.25 + s * 1.29, 0.066, 0.049, 0.248, walnut)
    box(p, 24.33, 0.852, 16.25 + s * 1.38, 1.09, 0.57, 0.253, coral, 0.104)
  }
  box(p, 24.36, 0.56, 16.25, 1.12, 0.277, 2.97, 0x67301f, 0.091)
  box(p, 24.8, 1, 16.25, 0.283, 0.834, 2.76, coral, 0.11)
  for (let j = -1; j <= 1; j++) {
    box(p, 24.204, 0.754, 16.25 + 0.83 * j, 0.831, 0.224, 0.824, 0xc2713d, 0.092)
    for (const q of pair)
      ball(p, 24.455, 1.163, 16.25 + 0.83 * j + q * 0.19, 0.027, 0.031, 0.031, 0x813d26)
    box(p, 24.613, 1.142, 16.25 + 0.83 * j, 0.302, 0.68, 0.826, 0xb35e31, 0.12).rotation.z = -0.158
  }
  for (let s of pair) {
    const cushion = group(p, 24.268, 1.128, 16.25 + s * 0.944)
    cushion.rotation.set(s * 0.24, 0, -0.4)
    box(cushion, 0, 0, 0, 0.23, 0.509, 0.525, s === 1 ? 0xe3bd84 : 0x244e44, 0.111)
    for (const j of pair) box(cushion, -0.116, 0, 0.117 * j, 0.01, 0.382, 0.022, tile)
    ball(cushion, -0.112, 0, 0, 0.025, 0.041, 0.041, white)
  }
  // Tall lamp, shades and a sideboard of books
  const x = 24.59,
    z = 14.433
  cyl(p, x, 0.289, z, 0.202, 0.23, 0.088, walnut)
  cyl(p, x, 1.124, z, 0.023, 0.023, 1.607, brass)
  cyl(p, x, 1.883, z, 0.217, 0.358, 0.414, 0xffc364, 20)
  ring(p, x, 1.68, z, 0.357, 0.014, 0xf69240)
  ball(p, x, 1.719, z, 0.102, 0.088, 0.102, white)
  block(x, z, 0.31, 0.31, 2.1)
  plant(p, 19.88, 0.24, 17.375, 0.978, 'snake')
  block(19.88, 17.375, 0.466, 0.466, 1.31)
  const palette = [0xd84c35, 0xffb524, 0xf7e0ac, 0x36746d, 0x235069, 0xf09269]
  for (let j = 0; j < 4; j++) box(p, 18.97, 0.416 + 0.43 * j, 17.78, 1.7, 0.063, 0.479, oak)
  for (let s of pair) box(p, 18.97 + 0.803 * s, 1.06, 17.78, 0.073, 1.62, 0.473, walnut)
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 11; i++) {
      const h = 0.254 + 0.084 * Math.cos(i * 14 + j * 7),
        x = 18.34 + i * 0.116,
        y = 0.45 + j * 0.43
      if (j === 1 && i > 5) continue
      box(p, x, y + h * 0.5, 17.718, 0.108, h, 0.281, palette[(j + i * 5) % 6], 0.009)
      box(p, x, y + 0.054, 17.57, 0.103, 0.018, 0.015, brass)
    }
  box(p, 19.34, 1.02, 17.72, 0.6, 0.28, 0.312, mint, 0.014)
  box(p, 19.34, 1.049, 17.557, 0.15, 0.055, 0.019, white)
  block(18.97, 17.78, 1.71, 0.51, 1.87)
  plant(p, 18.46, 1.74, 17.71, 0.57, 'pothos')
  // The turntable sits on the low record cabinet.
  const stereo = group(p, 19.244, 1.747, 17.716)
  box(stereo, 0, 0.068, 0, 0.849, 0.136, 0.491, walnut, 0.024)
  box(stereo, 0, 0.135, 0, 0.818, 0.021, 0.462, 0x332a25)
  cyl(stereo, -0.12, 0.152, 0, 0.218, 0.218, 0.022, 0x181920, 48)
  for (const r of [0.087, 0.109, 0.155, 0.187, 0.21]) ring(stereo, -0.12, 0.167, 0, r, 0.002, 0x34323c)
  cyl(stereo, -0.12, 0.167, 0, 0.068, 0.068, 0.012, poppy, 32)
  cyl(stereo, -0.12, 0.18, 0, 0.011, 0.011, 0.027, brass)
  rod(stereo, [0.258, 0.185, 0.179], [0.172, 0.185, -0.15], 0.012, brass)
  box(stereo, 0.172, 0.185, -0.15, 0.063, 0.048, 0.086, 0x292527, 0.012)
  for (const s of pair) ball(stereo, 0.246 + s * 0.067, 0.068, -0.25, 0.032, 0.032, 0.011, brass)
  salon(p)
  cabinet = installCabinet(p)
}

function kitchen(p) {
  const f = kitchenFinish
  // Enamel icebox, inset cabinets, range and sink.
  const fridge = group(p, 18.606, 0.24, 6.73)
  block(18.606, 6.73, 1.25, 1.22, 2.54)
  box(fridge, 0, 1.12, 0, 1.23, 2.24, 1.09, 0x888b8e, 0.114)
  for (let [y, h] of [
    [0.766, 1.456],
    [1.897, 0.729],
  ]) {
    box(fridge, 0, y, 0.535, 1.225, h, 0.245, 0xd9dcdf, 0.103)
    box(fridge, -0.381, y + 0.102, 0.679, 0.091, 0.431, 0.11, f.iron, 0.044)
    for (let s of pair) cyl(fridge, -0.381, y + 0.102 + s * 0.176, 0.682, 0.059, 0.059, 0.02, f.nickel)
  }
  for (const [x, y, a, c] of [
    [0.182, 1.728, 0.22, 0xf2d7bb],
    [-0.13, 1.217, -0.15, white],
  ]) {
    const note = group(fridge, x, y, 0.663)
    note.rotation.z = a
    box(note, 0, 0, 0, 0.257, 0.308, 0.011, c)
    for (let i = 0; i < 4; i++)
      box(note, -0.015, 0.057 - 0.045 * i, 0.007, 0.16 - i * 0.018, 0.014, 0.004, 0xb38063)
    ball(note, 0, 0.128, 0.027, 0.042, 0.042, 0.022, f.clay)
  }
  for (let j = 0; j < 7; j++) {
    const x = 19.715 + j * 0.805
    box(p, x, 0.719, 6.483, 0.804, 0.919, 0.824, f.millwork)
    box(p, x, 0.756, 6.909, 0.779, 0.809, 0.064, f.enamel, 0.02)
    box(p, x, 0.736, 6.949, 0.644, 0.66, 0.028, f.inset, 0.011)
    box(p, x, 1.014, 6.993, 0.285, 0.042, 0.048, f.iron, 0.014)
  }
  block(22.14, 6.54, 5.635, 0.991, 1.263)
  box(p, 22.14, 1.209, 6.547, 5.682, 0.102, 1.011, f.stone, 0.024)
  box(p, 21.29, 1.266, 6.6, 1.305, 0.019, 0.705, metal, 0.01)
  box(p, 21.29, 1.277, 6.6, 1.19, 0.011, 0.612, 0x476174)
  tube(
    p,
    [
      [21.3, 1.264, 6.193],
      [21.3, 1.627, 6.198],
      [21.3, 1.74, 6.409],
      [21.3, 1.615, 6.553],
    ],
    0.032,
    f.nickel,
  )
  for (let s of pair) cyl(p, 21.3 + s * 0.19, 1.332, 6.193, 0.052, 0.048, 0.128, f.nickel)
  box(p, 23.838, 2.123, 6.255, 2.261, 1.219, 0.428, f.millwork)
  for (let j = 0; j < 3; j++) {
    box(p, 23.098 + j * 0.74, 2.124, 6.5, 0.72, 1.162, 0.062, f.enamel, 0.021)
    box(p, 23.098 + j * 0.74, 2.124, 6.536, 0.597, 1.053, 0.03, f.inset)
    ball(p, 22.877 + j * 0.74, 1.683, 6.591, 0.041, 0.041, 0.058, f.iron)
  }
  box(p, 23.27, 1.264, 6.595, 1.314, 0.039, 0.847, dark, 0.018)
  box(p, 23.27, 0.781, 7.011, 1.296, 0.859, 0.101, f.nickel, 0.042)
  box(p, 23.27, 0.706, 7.062, 1.104, 0.537, 0.031, dark, 0.03)
  box(p, 23.27, 0.931, 7.112, 1.174, 0.065, 0.092, f.nickel, 0.015)
  for (let s of pair)
    for (let j of pair) {
      ring(p, 23.27 + j * 0.322, 1.301, 6.586 + s * 0.185, 0.159, 0.021, metal)
      ball(p, 23.27 + j * (0.32 + s * 0.144), 1.105, 7.089, 0.065, 0.065, 0.055, dark)
    }
  ball(p, 23.549, 1.444, 6.769, 0.226, 0.198, 0.212, f.clay)
  cyl(p, 23.549, 1.636, 6.769, 0.102, 0.141, 0.066, f.nickel)
  tube(
    p,
    [
      [23.387, 1.545, 6.769],
      [23.34, 1.82, 6.769],
      [23.694, 1.82, 6.769],
      [23.704, 1.549, 6.769],
    ],
    0.026,
    walnut,
  )
  rod(p, [23.392, 1.415, 6.769], [23.195, 1.626, 6.769], 0.086, f.clay, 0.04)
  for (let i = 0; i < 3; i++) {
    const x = 19.543 + i * 0.219,
      h = 0.366 - 0.066 * i
    cyl(p, x, 1.26 + h / 2, 6.46, 0.104, 0.104, h, f.enamel)
    cyl(p, x, 1.28 + h, 6.46, 0.111, 0.111, 0.045, f.oak)
    cyl(p, x, 1.262 + h * 0.35, 6.46, 0.106, 0.106, 0.038, f.clay)
  }
  plant(p, 22.191, 1.26, 6.481, 0.418, 'basil')
  // Breakfast island and stools.
  block(21.483, 9.492, 2.996, 1.253, 1.225)
  blob(p, 21.483, 0.244, 9.492, 6.2, 3.57)
  box(p, 21.483, 0.69, 9.449, 2.702, 0.898, 1.002, 0x724e3b)
  for (let i = 0; i < 17; i++)
    box(
      p,
      20.217 + i * 0.158,
      0.706,
      9.963,
      0.148,
      0.827,
      0.028,
      [f.oak, 0x9e7050, 0xa97b5c, 0xa17555, 0x996e50][i % 5],
    )
  box(p, 21.483, 1.173, 9.492, 2.996, 0.126, 1.253, f.stone, 0.024)
  for (let s of pair) {
    const x = 21.483 + s * 0.81
    cyl(p, x, 0.863, 10.503, 0.317, 0.303, 0.103, f.oak, 24)
    cyl(p, x, 0.545, 10.503, 0.035, 0.035, 0.534, f.iron)
    cyl(p, x, 0.287, 10.503, 0.126, 0.278, 0.081, f.iron)
    ring(p, x, 0.479, 10.503, 0.219, 0.019, f.iron)
    for (let q of pair) rod(p, [x, 0.48, 10.503], [x + q * 0.211, 0.48, 10.503], 0.015, f.iron)
    blob(p, x, 0.247, 10.503, 1.352, 1.352)
    block(x, 10.503, 0.533, 0.533, 0.92)
    pendant(p, x, 9.492, f.clay)
  }
  const bowl = group(p, 21.412, 1.237, 9.566)
  cyl(bowl, 0, 0.099, 0, 0.349, 0.141, 0.198, f.enamel, 24)
  ring(bowl, 0, 0.194, 0, 0.349, 0.017, f.iron)
  for (let j = 0; j < 8; j++) {
    const a = j * 2.4,
      r = j < 5 ? 0.188 : 0.093
    ball(
      bowl,
      r * Math.cos(a),
      j < 5 ? 0.211 : 0.339,
      r * Math.sin(a),
      0.113,
      0.091,
      0.086,
      j % 2 ? 0xffc000 : 0xffdf1b,
    ).rotation.y = -a
  }
  ball(bowl, 0, 0.428, 0.06, 0.104, 0.02, 0.044, 0x458336).rotation.z = 0.39
  plant(p, 24.25, 0.24, 11.56, 1.31, 'citrus')
  block(24.25, 11.56, 0.51, 0.51, 1.55)
  // Wall clock
  const clock = group(p, 18, 2.071, 9.617)
  clock.rotation.y = PI / 2
  for (let [depth, r, c] of [
    [0, 0.534, f.clay],
    [0.058, 0.478, f.enamel],
  ]) {
    cyl(clock, 0, 0, depth, r, r, 0.103, c, 48).rotation.x = PI / 2
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    box(clock, 0.414 * Math.sin(a), 0.414 * Math.cos(a), 0.113, 0.029, 0.086, 0.019, walnut).rotation.z =
      -a
  }
  rod(clock, [0, 0, 0.131], [0.292, 0.23, 0.131], 0.018, dark)
  rod(clock, [0, 0, 0.131], [-0.19, 0.12, 0.131], 0.026, dark)
  ball(clock, 0, 0, 0.162, 0.041, 0.041, 0.034, f.nickel)
}

// Bake skylight and the warm bounce around the lamps once, without a
// separate shadow pass or a change to the exterior light setup on entry.
function lighting(p) {
  bake(p)
  const pools = [
    [21.73, 2.42, 15.715, 0.79],
    [24.73, 2.29, 15.013, 1.29],
    [24.73, 2.29, 17.626, 1.29],
    [24.59, 1.82, 14.433, 1.23],
    [20.673, 2.25, 9.492, 0.78],
    [22.293, 2.25, 9.492, 0.78],
  ]
  const windows = [
    [17.72, 13.77],
    [17.72, 16.49],
    [20.78, 18.16],
    [21.28, 5.94],
    [25.16, 9.73],
    [25.16, 13.84],
  ]
  for (const o of p.children) {
    if (!o.material.isMeshLambertMaterial) continue
    const { position, normal, color } = o.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const nx = normal.getX(i),
        ny = normal.getY(i),
        nz = normal.getZ(i)
      let ambient = 0.421 + 0.218 * ny - 0.133 * nx + 0.102 * nz
      let light = 0
      for (const [a, b, c, power] of pools) {
        const d2 = (x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2
        const dot = ((a - x) * nx + (b - y) * ny + (c - z) * nz) / Math.sqrt(0.08 + d2)
        light += (power * (0.28 + 0.72 * clamp(dot))) / (1 + 2 * d2)
      }
      for (const [a, b] of windows) {
        const d2 = (x - a) ** 2 + (z - b) ** 2 + (y - 1.96) ** 2
        ambient += 0.69 / (1 + 0.86 * d2)
      }
      const edge = Math.min(25.1 - x, x - 17.8, z - 6, 18.1 - z)
      const ao =
        x < 17.7 ? 0.98 : (0.655 + 0.345 * clamp((y - 0.24) * 2)) * (0.79 + 0.21 * clamp(edge * 1.89))
      color.setXYZ(
        i,
        color.getX(i) * ao * (ambient * 1.18 + light * 1.38),
        color.getY(i) * ao * (ambient * 1.076 + light * 0.916),
        color.getZ(i) * ao * (ambient * 1.136 + light * 0.554),
      )
    }
    o.material = new T.MeshBasicMaterial({ vertexColors: true, side: o.material.side })
    o.receiveShadow = false
  }
}

export function buildHome() {
  const p = group(scene)
  p.name = 'Home'
  const first = blocks.length
  shell(p)
  entrance(p)
  lounge(p)
  kitchen(p)
  cabinetModel(p)
  trim(p)
  lighting(p)
  p.position.x = setback
  for (const wall of blocks.slice(first)) wall.x += setback
}

let tally, lastTotal
export function recordSales(sold) {
  if (!tally || lastTotal === sold) return
  lastTotal = sold
  const c = tally.image.getContext('2d')
  c.fillStyle = '#323332'
  c.fillRect(0, 0, 512, 448)
  c.strokeStyle = '#c7b8a6'
  c.lineWidth = 3
  c.strokeRect(19, 19, 474, 410)
  c.textAlign = 'center'
  c.font = '800 57px "Baloo 2", sans-serif'
  c.fillStyle = '#ecd2b5'
  c.fillText('Lemonade', 256, 102)
  c.fillStyle = '#fff3db'
  c.font = '800 143px "Baloo 2", sans-serif'
  c.fillText(sold.toLocaleString(), 256, 267, 405)
  c.font = '800 36px "Baloo 2", sans-serif'
  c.fillText(sold === 1 ? 'C U P   S O L D' : 'C U P S   S O L D', 256, 353)
  tally.needsUpdate = true
}
function trim(p) {
  const chalk = group(p, 18.738, 1.952, 12.221)
  chalk.rotation.y = PI
  box(chalk, 0, 0, 0, 1.252, 1.11, 0.089, oak, 0.034)
  box(chalk, 0, -0.56, 0.031, 1.31, 0.054, 0.145, walnut)
  box(chalk, 0.326, -0.512, 0.075, 0.132, 0.034, 0.025, white)
  tally = canvas(512, 448, () => {})
  print(chalk, 0, 0, 0.05, 1.152, 1.008, tally)

  // Gathered curtains and brass rods at the sitting room windows.
  for (const [x, z, w, a] of [
    [20.78, 17.931, 2.79, PI],
    [18.026, 16.49, 2.1, PI / 2],
  ]) {
    const g = group(p, x, 0, z)
    g.rotation.y = a
    rod(g, [-w * 0.5 - 0.25, 2.82, 0], [w * 0.5 + 0.25, 2.82, 0], 0.021, brass)
    for (const s of pair) {
      ball(g, (w * 0.5 + 0.263) * s, 2.82, 0, 0.057, 0.055, 0.055, brass)
      for (let i = 0; i < 6; i++) {
        const r = (i - 2.5) * 0.068,
          dx = (w * 0.5 + 0.024) * s
        const mid = [dx + r * 0.43, 1.54, 0.08]
        rod(g, [dx + r, 2.815, 0], mid, 0.069, i % 2 ? 0x224d44 : 0x366854, 0.041)
        rod(g, mid, [dx + 0.91 * r, 1.12, 0.121], 0.041, i % 2 ? 0x224d44 : 0x366854, 0.065)
      }
      box(g, (w * 0.5 + 0.024) * s, 1.54, 0.08, 0.259, 0.063, 0.167, brass, 0.022)
    }
  }
  plant(p, 18.07, 1.191, 16.938, 0.388, 'daisy')
  plant(p, 24.893, 1.191, 10.408, 0.477, 'cactus')
  // Late sunlight through divided panes. It falls across the boards and the rug.
  const light = canvas(1024, 1536, (c) => {
    c.scale(1024 / 7.22, 1536 / 12)
    function shaft(x, z, w, h, skew, angle) {
      c.save()
      c.translate(x, z)
      c.rotate(angle)
      c.transform(1, skew, 0, 1, 0, 0)
      const glow = c.createLinearGradient(0, 0, w, 0)
      glow.addColorStop(0, '#fff1a470')
      glow.addColorStop(0.83, '#ffde7966')
      glow.addColorStop(1, '#fff7984a')
      c.fillStyle = glow
      for (let j = 0; j < 2; j++) {
        c.fillRect(0, (j * h) / 2, w * 0.64, h / 2 - 0.042)
        for (let k = 0; k < 2; k++)
          c.fillRect(0.663 * w, (j * h) / 2 + (k * h) / 4, w * 0.337, h / 4 - 0.032)
      }
      c.restore()
    }
    shaft(0.79, 9.838, 1.575, 2.076, -0.44, 0)
    shaft(0.048, 6.94, 2.31, 1.544, -0.42, 0)
    shaft(2.484, 11.982, 1.445, 2.19, 0.48, -PI / 2)
    function patch(x, z, w, d) {
      c.save()
      c.translate(x - 17.84, z - 6.05)
      c.scale(w, d)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, '#2710209e')
      g.addColorStop(0.58, '#260f1e70')
      g.addColorStop(1, '#240f2000')
      c.fillStyle = g
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    patch(21.12, 17.15, 1.24, 1.26)
    patch(23.94, 13.31, 1.19, 1.04)
    patch(22.58, 16.1, 1.09, 1.63)
    patch(24.35, 16.17, 0.921, 2.05)
    patch(21.52, 9.48, 2.1, 1.07)
    patch(21.4, 6.572, 5.04, 0.82)
    patch(18.5, 6.83, 1.16, 1.03)
    patch(18.95, 17.84, 1.24, 0.525)
  })
  const sun = plane(
    p,
    21.45,
    0.252,
    12.05,
    7.22,
    12,
    new T.MeshBasicMaterial({ map: light, transparent: true, depthWrite: false }),
    true,
  )
  sun.material.map.wrapS = sun.material.map.wrapT = T.ClampToEdgeWrapping
}

function salon(p) {
  // Woven wool with an ochre border, a repeating stepped diamond and knotted fringe.
  const rug = canvas(1536, 1360, (c) => {
    const rand = randomStream(39)
    c.translate(768, 680)
    for (const [m, color] of [
      [0, '#742f23'],
      [14, '#e1ac60'],
      [26, '#8d3d29'],
      [46, '#fae2a8'],
      [53, '#23463a'],
      [129, '#f6d083'],
      [136, '#813326'],
      [151, '#b75c39'],
    ]) {
      c.fillStyle = color
      c.fillRect(-752 + m, -675 + m, 1504 - 2 * m, 1350 - 2 * m)
    }
    const motif = (x, y, r, tint) => {
      c.fillStyle = tint
      for (let i = -4; i <= 4; i++)
        c.fillRect(x - (5 - Math.abs(i)) * r, y + (i - 0.5) * r, 2 * r * (5 - Math.abs(i)), r + 0.6)
    }
    for (const s of pair) {
      for (let i = -10; i <= 10; i++) motif(64 * i, s * 585, 5.8, i % 2 ? '#e7bc73' : '#cb7148')
      for (let i = -8; i <= 8; i++) motif(s * 662, i * 64, 5.8, i % 2 ? '#e7bc73' : '#cb7148')
    }
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        const x = i * 229,
          y = j * 201
        motif(x, y, 21, '#913d28')
        motif(x, y, 18, '#e9b464')
        motif(x, y, 15, (i + j) % 2 ? '#7a3725' : '#335246')
        motif(x, y, 9, '#c46b3e')
        motif(x, y, 6, '#f8da95')
      }
    for (let j = -672; j < 672; j += 4) {
      c.fillStyle = rand(0, 1) > 0.5 ? '#faf1bb18' : '#3d1a1a1d'
      c.fillRect(-752, j, 1504, 2)
    }
  })
  plane(p, 22.37, 0.248, 16.01, 4.12, 3.58, new T.MeshBasicMaterial({ map: rug, alphaTest: 0.4 }), true)
  for (let i = 0; i < 88; i++)
    for (const s of pair)
      box(p, 22.37 + s * 2.079, 0.246, 14.28 + i * 0.04, 0.14, 0.006, 0.021, 0xdab684)
  // Rounded walnut coffee table, brass feet, clothbound books and a tea mug.
  const x = 22.58,
    z = 16.1
  block(x, z, 0.93, 1.6, 0.736)
  const coffee = group(p, x, 0, z)
  for (const a of pair)
    for (const b of pair) {
      rod(coffee, [0.334 * a, 0.249, 0.645 * b], [0.271 * a, 0.66, 0.543 * b], 0.033, walnut, 0.056)
      cyl(coffee, 0.332 * a, 0.281, 0.64 * b, 0.037, 0.037, 0.059, brass)
    }
  box(coffee, 0, 0.604, 0, 0.771, 0.113, 1.42, walnut, 0.048)
  box(coffee, 0, 0.691, 0, 0.958, 0.09, 1.648, 0xa15a30, 0.044)
  box(coffee, 0, 0.665, 0, 0.955, 0.014, 1.635, brass, 0.007)
  plant(coffee, 0, 0.738, -0.429, 0.371, 'rosette')
  for (let i = 0; i < 2; i++) {
    const book = group(coffee, 0.085, 0.768 + i * 0.061, 0.301)
    book.rotation.y = 0.29 - i * 0.51
    const cover = i ? 0xd55532 : 0x215249
    for (const s of pair) box(book, 0, s * 0.026, 0, 0.353, 0.01, 0.264, cover, 0.004)
    box(book, 0, 0, 0, 0.341, 0.045, 0.25, tile)
    box(book, 0, 0, 0.127, 0.351, 0.056, 0.013, cover, 0.006)
    for (const s of pair) box(book, 0.144 * s, 0, 0.134, 0.009, 0.05, 0.004, brass)
    for (let j = 0; j < 3; j++)
      box(book, -0.058 + j * 0.041, 0.033, 0, 0.015, 0.003, 0.14 - j * 0.022, brass)
  }
  const mug = group(coffee, -0.231, 0.74, 0.052)
  cyl(mug, 0, 0.007, 0, 0.107, 0.098, 0.014, walnut, 32)
  cyl(mug, 0, 0.081, 0, 0.078, 0.064, 0.132, 0xffe3aa, 32)
  cyl(mug, 0, 0.148, 0, 0.071, 0.071, 0.004, 0x552419, 32)
  ring(mug, 0, 0.149, 0, 0.075, 0.005, tile)
  ring(mug, 0, 0.084, 0.081, 0.042, 0.012, tile).rotation.y = PI / 2
  // Wing chair angled in toward the sofa. Keep the door-to-kitchen path clear.
  const seat = group(p, 21.12, 0, 17.153)
  seat.rotation.y = 2.395
  block(21.12, 17.153, 1.063, 1.092, 1.482)
  for (const s of pair) {
    for (const j of pair)
      rod(seat, [s * 0.411, 0.246, j * 0.369], [s * 0.36, 0.546, j * 0.32], 0.032, oak, 0.048)
    box(seat, s * 0.461, 0.812, 0, 0.203, 0.547, 0.998, 0x265248, 0.092)
    box(seat, s * 0.463, 1.053, 0, 0.216, 0.121, 0.966, 0x437666, 0.055)
  }
  box(seat, 0, 0.57, 0, 1.024, 0.242, 0.925, 0x24453e, 0.103)
  box(seat, 0, 0.758, 0.079, 0.781, 0.243, 0.843, 0x568071, 0.101)
  box(seat, 0, 1.085, -0.369, 1.049, 0.999, 0.335, 0x326555, 0.143).rotation.x = -0.139
  for (let k = -2; k <= 2; k++)
    box(seat, k * 0.162, 1.227, -0.253, 0.155, 0.639, 0.183, 0x4d8067, 0.073).rotation.x = -0.139
  const pillow = group(seat, 0.036, 1.109, -0.079)
  pillow.rotation.set(-0.34, 0, -0.16)
  box(pillow, 0, 0, 0, 0.508, 0.506, 0.224, 0xffbc59, 0.103)
  for (let i = -1; i <= 1; i++) box(pillow, 0, i * 0.058, 0.113, 0.39, 0.022, 0.008, tile)
  // Striped throw draped across the sofa arm, with a short fringe.
  for (let i = 0; i < 21; i++) {
    const X = 23.902 + 0.024 * i
    const color = i % 7 < 2 ? 0xbc5f36 : i % 7 === 2 ? 0x7b3a28 : 0xffdfa1
    tube(
      p,
      [
        [X, 0.912, 17.246],
        [X, 1.149, 17.51],
        [X, 1.149, 17.718],
        [X, 0.98, 17.794],
        [X, 0.598 + 0.029 * Math.sin(i), 17.797],
      ],
      0.016,
      color,
    )
    if (i % 2) rod(p, [X, 0.606, 17.795], [X, 0.525, 17.8], 0.007, tile)
  }
  // Bookmatched timber and opal wall lights frame the sunset print.
  for (let i = 0; i < 26; i++) {
    const Z = 14.757 + 0.125 * i
    box(p, 25.006, 1.68, Z, 0.084, 2.85, 0.122, i % 3 ? 0x6f412c : 0x764730)
    box(p, 24.956, 1.68, Z, 0.036, 2.85, 0.023, 0x98623f)
  }
  for (const Z of [15.013, 17.626]) {
    box(p, 24.9, 2.26, Z, 0.086, 0.708, 0.204, walnut, 0.025)
    box(p, 24.841, 2.26, Z, 0.064, 0.63, 0.121, brass, 0.019)
    cyl(p, 24.738, 2.263, Z, 0.086, 0.086, 0.411, 0xffedbc, 24)
    for (const s of pair) {
      cyl(p, 24.738, 2.263 + s * 0.215, Z, 0.089, 0.089, 0.052, brass, 24)
      rod(p, [24.73, 2.263 + s * 0.215, Z], [24.858, 2.263 + s * 0.215, Z], 0.026, brass)
    }
  }
  for (const X of [18.24, 21.45, 24.66]) {
    box(p, X, 3.012, 15.26, 0.119, 0.137, 5.6, 0x7d4c30)
    box(p, X, 2.944, 15.26, 0.043, 0.009, 5.57, brass)
  }
}
