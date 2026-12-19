import { gardens } from './gardens.js'
import { lawnBase } from './trapdoor.js'
import { setback } from './floor.js'
import { buildHome } from './home.js'
import { valley } from './valley.js'
import { meadow, paving } from './meadow.js'
import {
  T,
  V,
  TAU,
  PI,
  clamp,
  rnd,
  pick,
  scene,
  camera,
  still,
  group,
  mat,
  mesh,
  box,
  ball,
  cyl,
  tube,
  ring,
  canvas,
  plane,
  blob,
  block,
  table,
  stand,
  white,
  dark,
  red,
  wood,
  label,
} from './core.js'
import { positionLocal, uniform, sin, vec3 } from 'three/tsl'
export const breeze = uniform(0)
const greens = [0x79a337, 0x588633, 0xa2bb38, 0x426c2e, 0x8dab35],
  f = 0xfff4dc
export let sun, sky
export const skyStops = [
  [0, '#3374df'],
  [0.3, '#419ff6'],
  [0.4, '#67c6ff'],
  [0.465, '#adeaff'],
  [0.505, '#fff9dc'],
  [1, '#fff2c1'],
]
export function lighting() {
  scene.fog = new T.FogExp2(0xfff2e8, 0.0045)
  const tex = canvas(16, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    for (const [y, s] of skyStops) g.addColorStop(y, s)
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  tex.wrapT = T.ClampToEdgeWrapping
  sky = mesh(
    scene,
    new T.SphereGeometry(285, 48, 48),
    new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false }),
    0,
    0,
    0,
    false,
  )
  const hemi = new T.HemisphereLight(0xe0ebff, 0xffc8cd, 1.46)
  scene.add(hemi)
  sun = new T.DirectionalLight(0xffefd5, 2.79)
  sun.position.set(-28, 29, 20)
  sun.target.position.set(4, 0, 6)
  scene.add(sun, sun.target)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 0.5, far: 90 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.012
  sun.shadow.bias = -0.00019
  sun.shadow.radius = 2
  const rim = new T.DirectionalLight(0xb5deff, 0.56)
  rim.position.set(5, 4, -8)
  scene.add(rim)
  const cloud = canvas(1024, 256, (c, w, h) => {
    function puff(x, y, a, b, col) {
      c.fillStyle = col
      c.beginPath()
      c.ellipse(x, y, a, b, 0, 0, TAU)
      c.fill()
    }
    let parts = [
      [175, 181, 144, 34],
      [311, 151, 133, 67],
      [471, 125, 172, 99],
      [649, 150, 120, 62],
      [752, 164, 83, 40],
      [858, 189, 128, 19],
      [480, 193, 409, 35],
    ]
    for (let a of parts) puff(...a, '#fffaf2')
    c.save()
    c.globalCompositeOperation = 'source-atop'
    for (let [x, y, w, h] of parts) puff(x + 30, y + 33, w, h, '#d8e8ff')
    puff(500, 230, 600, 45, '#ebf3ff')
    c.restore()
  })
  const m = new T.MeshBasicMaterial({ map: cloud, alphaTest: 0.4, fog: false })
  for (let i = 0; i < 17; i++) {
    let a = i * 2.4,
      h = rnd(23, 90),
      w = rnd(30, 78)
    if (i < 4) {
      a = [-0.61, 0.67, -0.32, 0.38][i]
      h = [62, 66, 44, 35][i]
      w = [54, 60, 25, 21][i]
    }
    if (i >= 4 && Math.cos(a) > 0.59) continue
    let o = plane(
      sky,
      Math.sin(a) * 229,
      h * 1.38,
      -Math.cos(a) * 229,
      w * 1.38,
      w * 1.38 * rnd(0.255, 0.31),
      m,
    )
    o.lookAt(0, 0, 0)
  }
}
function grain(col, noise, kind) {
  const tex = canvas(512, 512, (c, w, h) => {
    c.fillStyle = col
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 1800; j++) {
      c.fillStyle = pick(['#ffdd9903', '#24234103'])
      c.beginPath()
      c.ellipse(rnd(0, w), rnd(0, w), rnd(2, 33), rnd(2, 22), 0, 0, TAU)
      c.fill()
    }
    if (kind === 1)
      for (let i = 0; i < 29000; i++) {
        c.fillStyle = pick(['#c8dc6140', '#e9f57a33', '#344c1f38', '#5a691933'])
        c.fillRect(rnd(0, 512), rnd(0, 512), rnd(1, 6), rnd(1, 5))
      }
    if (kind === 2)
      for (let j = 0; j < 12; j++)
        for (let i = -1; i < 7; i++) {
          const x = ((i + (j % 2) * 0.5) * 512) / 7,
            y = (j * 512) / 12
          c.fillStyle = pick(['#52596d', '#5b6372', '#495163', '#505769'])
          c.fillRect(x + 1, y + 2, 512 / 7 - 2, 512 / 12 - 3)
          c.fillStyle = '#b8b6ab77'
          c.fillRect(x, y + 1, 512 / 7, 1.5)
        }
    let pix = c.getImageData(0, 0, w, h),
      a = pix.data
    for (let i = 0; i < a.length; i += 4) {
      let v = rnd(-noise, noise)
      a[i] += v
      a[i + 1] += v
      a[i + 2] += v
    }
    c.putImageData(pix, 0, 0)
  })
  return new T.MeshLambertMaterial({ map: tex })
}
const grass = grain('#82b751', 6, 1),
  road = paving('road'),
  slab = paving('slab'),
  roof = grain('#272f43', 6, 2)
function surface(p, x, y, z, w, d, c, size = 3) {
  const o = plane(p, x, y, z, w, d, c, true),
    uv = o.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / size, (uv.getY(i) * d) / size)
  return o
}
function roadworks() {
  lawnBase(grass)
  surface(still, 0, 0.006, 35, 8.6, 70, road, 4)
  const circle = cyl(still, 0, -0.055, 0, 7.95, 7.95, 0.13, road, 96)
  circle.castShadow = false
  circle.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 4))
  for (let s of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      let z = 7.57 + i * 1.76
      box(still, s * 4.385, 0.028, z, 0.215, 0.112, 1.75, slab, 0.015)
      box(still, s * 5.075, 0.035, z, 1.16, 0.08, 1.74, slab, 0.012)
    }
    for (let i = 0; i < 35; i++) {
      const a = (i + 0.5) * 0.072,
        x = s * Math.sin(a) * 8.04,
        z = -Math.cos(a) * 8.04
      if (Math.abs(x) < 4.35 && z > 0) continue
      box(still, x, 0.028, z, 0.584, 0.108, 0.22, slab, 0.012).rotation.y = -s * a
      box(still, x * 1.086, 0.031, z * 1.086, 0.626, 0.078, 1.18, slab).rotation.y = -s * a
    }
    for (let j = 0; j < 4; j++) {
      let z = 9.35 + j * 15.5 + (s < 0 ? 1.45 : 0)
      for (let k = 0; k < 4; k++)
        for (let l = 0; l < 3; l++)
          box(still, s * (6.89 + k * 2.47), 0.023, z + (l - 1) * 1.98, 2.456, 0.08, 1.966, slab, 0.008)
      house(s, z, j)
    }
  }
  for (let s of [-1, 1]) {
    for (let z of [10.6, 29.46, 43.87]) {
      const x = s * 4.04
      box(still, x, 0.009, z, 0.42, 0.01, 0.716, 0x363b47)
      for (let j = 0; j < 10; j++)
        box(still, x, 0.018, z + (j - 4.5) * 0.068, 0.38, 0.009, 0.03, 0x6b7071)
    }
  }
}
function house(s, z, j) {
  let own = s === 1 && j === 0,
    base = group(still, s * 15.5 + (own ? setback : 0), 0, z)
  base.rotation.y = (-s * PI) / 2
  const siding = pick([0x96c4da, 0xeac3a3, 0xefcf9c, 0xb4c3e4, 0x99ceb9, 0xf8c196]),
    paint = own ? 0xf2cca1 : siding,
    trim = 0xfff7e8
  // Local X points down the street on the right side. The garage and porch face the road.
  const windowAt = (x, y, z, w, h, shutter = false) => {
    box(base, x, y, z, w + 0.15, h + 0.15, 0.12, trim)
    box(base, x, y, z + 0.07, w, h, 0.06, 0x345176)
    box(base, x, y + 0.22 * h, z + 0.105, w - 0.05, h * 0.45, 0.014, 0x72accd)
    box(base, x, y + 0.26, z + 0.114, w, 0.019, 0.025, 0x40556c)
    box(base, x, y, z + 0.12, 0.05, h, 0.055, trim)
    box(base, x, y, z + 0.12, w, 0.05, 0.052, trim)
    box(base, x, y - h / 2 - 0.06, z + 0.11, w + 0.24, 0.1, 0.19, trim)
    if (shutter)
      for (let s of [-1, 1])
        box(base, x + s * (w * 0.5 + 0.29), y, z + 0.04, 0.36, h + 0.16, 0.1, 0x516378)
  }
  function gable(x, y, z, w, d, h, body) {
    for (let sign of [-1, 1]) {
      let obj = group(base, x + (sign * w) / 4, y + h / 2, z)
      obj.rotation.z = -sign * Math.atan2(h, w / 2)
      const l = Math.hypot(w / 2, h)
      box(obj, 0, 0, 0, l, 0.18, d, dark)
      surface(obj, 0, 0.1, 0, l, d, roof, 3.4)
      box(obj, 0, 0, d / 2, l + 0.03, 0.22, 0.14, trim)
      box(obj, (sign * l) / 2, 0, 0, 0.14, 0.22, d, trim)
    }
    let sh = new T.Shape()
    sh.moveTo(-w * 0.5, -0.2)
    sh.lineTo(w * 0.5, -0.2)
    sh.lineTo(0, h)
    sh.closePath()
    mesh(base, new T.ShapeGeometry(sh), body, x, y, z + d / 2 - 0.12)
    box(base, x, y - 0.13, z, w * 0.93, 0.28, d - 0.12, body)
  }
  if (own) {
    box(base, 2.7, 4.61, -5.95, 12.4, 2.95, 7.6, paint)
  } else {
    box(base, 2.7, 3.045, -5.95, 12.4, 6.08, 7.6, paint)
    block(s * 21.45, z + s * 2.7, 7.6, 12.4)
    for (let i = 1; i < 17; i++) box(base, 2.7, i * 0.224, -2.125, 12.42, 0.019, 0.052, 0xb6aa99)
  }
  for (let x of [-3.45, 2.93, 8.86]) box(base, x, 3.04, -2.08, 0.16, 6.08, 0.17, trim)
  gable(2.7, 6.1, -5.9, 13.35, 8.85, 2.9, paint)
  for (let x of [-1.62, 0.87, 4.45, 7.35]) windowAt(x, 4.66, -2.04, 1.16, 1.78, true)
  windowAt(2.7, 7.12, -1.55, 1.01, 1.08)
  box(base, 8, 6.8, -6.5, 0.85, 2.8, 0.85, 0xa95d46)
  box(base, 8, 8.2, -6.5, 1, 0.2, 1, trim)
  if (!own) {
    box(base, 4.42, 1.35, -2.05, 1.48, 2.7, 0.22, trim)
    box(base, 4.42, 1.26, -1.92, 1.25, 2.48, 0.11, 0x37545c)
    windowAt(7.38, 1.6, -2.03, 1.73, 1.6)
    box(base, 4.42, 1.82, -1.85, 0.83, 0.73, 0.062, 0x587186)
    box(base, 4.42, 1.82, -1.81, 0.028, 0.73, 0.028, trim)
    box(base, 4.42, 1.82, -1.81, 0.83, 0.03, 0.028, trim)
    ball(base, 4.88, 1.14, -1.813, 0.061, 0.061, 0.061, 0xddad64)
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 2; k++)
        box(base, 4.165 + 0.505 * i, 0.6 + 0.525 * k, -1.844, 0.407, 0.458, 0.044, 0x304651)
  }
  // The exposed side has its own clapboards, eaves and windows.
  for (let i = own ? 15 : 1; i < 27; i++)
    box(base, -3.51, i * 0.224, -5.95, 0.044, 0.016, 7.63, 0xb2a698)
  for (let i of [-4.31, -7.66]) {
    for (let y of own ? [4.62] : [1.62, 4.62]) {
      box(base, -3.58, y, i, 0.136, 1.71, 1.48, trim)
      box(base, -3.667, y, i, 0.07, 1.56, 1.33, 0x50667e)
      box(base, -3.73, y, i, 0.056, 1.56, 0.06, trim)
      box(base, -3.73, y, i, 0.056, 0.061, 1.38, trim)
    }
  }
  for (let q = -1; q <= 1; q++) box(base, 2.7, 6.4 + 0.18 * q, -1.47, 0.54, 0.052, 0.076, 0x9e8c77)
  for (let x of [-3.48, 8.93]) box(base, x, 2.95, -9.72, 0.16, 5.95, 0.2, trim)
  for (let x of [3.36, 5.49, 8.52]) {
    box(base, x, 1.45, -0.41, 0.15, 2.9, 0.15, trim)
    box(base, x, 0.46, -0.41, 0.33, 0.88, 0.33, 0x918a84)
  }
  box(base, 5.99, 0.12, -1.08, 6.1, 0.24, 2.06, slab)
  if (!own) block(s * 16.55, z + s * 6, 2.1, 6)
  box(base, 5.95, 3, own ? -0.8 : -1, 6.5, 0.2, own ? 2.48 : 2.88, dark).rotation.x = 0.15
  box(base, 5.95, 2.81, 0.422, 6.54, 0.22, 0.12, trim)
  if (own) {
    const wing = group(still, 15.5, 0, z)
    wing.rotation.y = -PI / 2
    base = wing
  }
  // Build the forward wing separately so the two-car opening stays on the apron.
  gable(0, 2.93, own ? -0.786 - setback / 2 : -1.44, 6.98, own ? 2.74 + setback : 4.05, 1.39, paint)
  for (let l = -1; l <= 1; l++)
    box(base, 0, 3.63 + l * 0.105, 0.466, 0.64 - Math.max(l, 0) * 0.18, 0.05, 0.044, 0xa39c90)
  for (let x of [-2.97, 2.97]) {
    const depth = own ? setback : 0
    box(base, x, 1.5, -0.87 - depth / 2, 0.58, 3, 2.52 + depth, paint)
    if (own)
      for (let i = 1; i < 13; i++)
        box(base, x + Math.sign(x) * 0.292, i * 0.217, -2.87, 0.026, 0.022, 6.44, 0xbda28c)
    box(base, x, 1.445, 0.425, 0.43, 2.89, 0.1, trim)
    box(base, x, 1.98, 0.56, 0.19, 0.34, 0.23, dark)
    box(base, x, 1.98, 0.59, 0.145, 0.23, 0.22, 0xffdd98)
    block(16.39 * s + depth / 2, z + s * x, 2.6 + depth, 0.57)
  }
  box(base, 0, 2.84, 0.36, 6, 0.31, 0.22, trim)
  if (own) {
    const porch = group(base, 5.6, 1.89, -1.93 - setback)
    box(porch, 0, 0, 0, 0.32, 0.335, 0.122, dark, 0.018)
    label(porch, 0, 0, 0.064, 0.29, 0.284, '10', '#2d3944', '#fff8e8', 220)
  }
  if (!own) {
    block(s * 16.39, z, 2.52, 5.44)
    box(base, 0, 1.38, 0.224, 5.46, 2.72, 0.18, 0xaaa8a3)
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.33
      for (let k = 0; k < 5; k++) {
        const y = 0.31 + k * 0.525
        box(base, x, y, 0.33, 1.306, 0.502, 0.067, trim)
      }
    }
  }
  // Preserve scenery seeds formerly consumed by the sixteen front panels.
  if (own) for (let i = 0; i < 16; i++) rnd()
  blob(base, 2.13, 0.07, -0.07, 18, 3.4)
  if (!own) {
    post(s * 5.94, z + 3.75)
    tree(s * 8.5, z + 5.9, rnd(0.8, 1.22))
    tree(s * 12.14, z - 5.92, 0.89)
  }
  for (let i = 0; i < 6; i++)
    bush(s * rnd(11.8, 14.5), z + rnd(own ? 6.34 : 3.98, 8.74), rnd(0.45, 1.05))
}
function post(x, z) {
  block(x, z, 0.42, 0.44, 1.35)
  box(still, x, 0.57, z, 0.115, 1.14, 0.115, wood)
  box(still, x, 1.17, z, 0.62, 0.29, 0.33, 0x424b5c, 0.085)
  box(still, x, 1.29, z + 0.18, 0.065, 0.21, 0.032, red)
  box(still, x + 0.05, 1.39, z + 0.18, 0.166, 0.083, 0.03, red)
}

// Blossom petals share a single two-sided mesh.
const leaves = [],
  colors = [],
  norms = []
function tri(a, b, c, col, n) {
  leaves.push(...a, ...b, ...c)
  let color = new T.Color(col)
  for (let i = 0; i < 3; i++) {
    colors.push(color.r, color.g, color.b)
    norms.push(...n)
  }
}
import { tree, shrub, pine, distantTree, finishTrees, trunks } from './orchard.js'
function bush(x, z, r) {
  const y = r * 0.57
  shrub(x, z, r)
  blob(still, x, 0.082, z, r * 3.2, r * 3.2)
  const color = pick([0xfff6e3, 0xfffbed, 0xffcd46, 0xff9f68])
  for (let j = 0; j < r * 17; j++) {
    const a = rnd(0, TAU),
      h = rnd(-0.43, 1),
      d = Math.sqrt(1 - h * h),
      u = Math.sin(a) * d,
      v = Math.cos(a) * d,
      X = x + u * (r + 0.064),
      Y = y + h * 0.86 * (r + 0.064),
      Z = z + v * (r + 0.064)
    const n = V(u, h, v).normalize(),
      right = V(v, 0, -u).normalize(),
      up = V().crossVectors(n, right)
    for (let k = 0; k < 5; k++) {
      const ang = (k * TAU) / 5,
        dir = right.clone().multiplyScalar(Math.sin(ang)).addScaledVector(up, Math.cos(ang)),
        mid = V(X, Y, Z).addScaledVector(dir, 0.043),
        side = V().crossVectors(n, dir).multiplyScalar(0.029)
      tri(
        [X, Y, Z],
        mid.clone().add(side).toArray(),
        mid.clone().addScaledVector(dir, 0.033).toArray(),
        color,
        [u, 0.8, v],
      )
      tri(
        [X, Y, Z],
        mid.clone().sub(side).toArray(),
        mid.clone().addScaledVector(dir, 0.033).toArray(),
        color,
        [u, 0.8, v],
      )
    }
    ball(still, X, Y, Z, 0.026, 0.026, 0.026, 0xffb61e, true).castShadow = false
  }
}
function nature() {
  for (let [x, z, k] of [
    [-10.1, 2.1, 1.1],
    [11.64, 2.49, 1.12],
    [-6.57, 13.95, 1.16],
    [-11, -3.24, 0.83],
    [14.65, -1, 0.86],
    [-7.5, 17, 1.11],
    [9.3, 17.65, 1.21],
    [18, -4, 1.36],
    [-20, -5, 1.54],
  ])
    tree(x, z, k)
  for (let [x, z] of [
    [-7, 6],
    [-9, 5],
    [10.85, 4.92],
    [14, 4.93],
    [12.7, 4.66],
    [-8.75, 2.58],
    [-9, 1.59],
    [6.6, 16.3],
    [8.51, 15.9],
    [10.22, 15.62],
    [12.49, 1.89],
    [-10, -2],
    [-12, -4],
    [12.58, -3.43],
    [13, -4],
  ])
    bush(x, z, rnd(0.46, 0.82))
  for (let i = 0; i < 295; i++) {
    let a = rnd(0, TAU),
      x = Math.sin(a) * rnd(25, 60),
      z = Math.cos(a) * rnd(49, 77)
    if ((Math.abs(x) < 26 && z < 71) || Math.hypot(x, z + 72) < 68) continue
    if (z < -1 && Math.abs(x)<57) { rnd(); continue }
    pine(x > 24 && x < 35 && z > 0 && z < 24 ? x + 10 : x, z, rnd(5.4, 12.4))
  }
  for (let i = 0; i < 13; i++) pine((i - 6) * 2.64, 76 + Math.sin(i) * 3, 7 + Math.sin(i * 1.7) * 1.6)
  // Close the street with an orchard, leaving the last driveways clear.
  for (let i = -11; i <= 11; i++) {
    const x = i * 1.42
    distantTree(x, 67.8 + 1.01 * Math.cos(i * 4.1), 2.4 + Math.cos(3.9 * i) * 0.85)
    pine(x * 1.15, 69.7 + Math.cos(i) * 1.18, 6.3 + Math.sin(i * 2.4) * 1.8)
    if (Math.abs(i) >= 4 && Math.abs(i) < 10) bush(x, 64.32, 0.85 + Math.sin(i * 9.8) * 0.28)
  }
  for (let s of [-1, 1]) {
    for (const z of [48.02, 62.48]) {
      distantTree(8.76 * s, z, 3.17)
      bush(6.57 * s, z, 0.73)
    }
  }
  // Break the silhouettes beyond the houses with an irregular hedge and treeline.
  for (let side of [-1, 1]) {
    for (let i = 0; i < 19; i++) {
      const x = side * rnd(28, 30.5),
        z = -7 + i * 3,
        h = rnd(3, 6)
      if (z < 0 || heightAtEdge(x, z) || (side > 0 && z > 1 && z < 23)) continue
      distantTree(x, z, h)
    }
    for (let i = 0; i < 24; i++) {
      const z = 1.62 + i * 1.75
      if (z > 2 && z < 21 && side > 0) continue
      if (i % 9 < 3) bush(side * rnd(12.43, 14.5), z, rnd(0.44, 0.77))
    }
  }
  function heightAtEdge(x, z) {
    return Math.hypot(x, z + 72) < 66
  }
  gardens(tri,trunks)
  let g = new T.BufferGeometry()
  for (let [attr, a] of [
    ['position', leaves],
    ['color', colors],
    ['normal', norms],
  ])
    g.setAttribute(attr, new T.Float32BufferAttribute(a, 3))
  const plants = new T.MeshLambertNodeMaterial({ vertexColors: true, side: T.DoubleSide })
  // A small shared gust crosses grass and the outside leaves, rooted at the soil.
  const tip = positionLocal.y.mul(10).clamp(0, 1)
  const wave = sin(positionLocal.x.mul(1.92).add(positionLocal.z.mul(0.97)).add(breeze.mul(1.52)))
  const flutter = sin(positionLocal.z.mul(4.25).add(positionLocal.y.mul(3)).add(breeze.mul(3.91)))
  const offset = wave.mul(0.021).add(flutter.mul(0.008)).mul(tip)
  plants.positionNode = positionLocal.add(vec3(offset, offset.mul(0.2), offset.mul(0.42)))
  mesh(scene, g, plants, 0, 0, 0, true)
  leaves.length = colors.length = norms.length = 0
}
export function world() {
  lighting()
  roadworks()
  buildHome()
  nature()
  valley()
  finishTrees(breeze)
  meadow(breeze, trunks)
}
