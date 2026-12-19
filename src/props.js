import { cupSurface, glassWall, ice } from './lemonade.js'
import {
  T,
  V,
  PI,
  TAU,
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
  rod,
  tube,
  ring,
  canvas,
  plane,
  blob,
  block,
  table,
  stand,
  basket,
  white,
  dark,
  red,
  metal,
  wood,
  steel,
  bake,
  label,
} from './core.js'
import { fluid } from './fluid.js'
import { fruit, fruitGeometry, skin } from './hill.js'
const iron = 0x525666,
  scarlet = 0xd62127
export function folding(p, w, d) {
  box(p, 0, 0.829, 0, w, 0.084, d, white, 0.027)
  box(p, 0, 0.778, 0, w - 0.074, 0.057, d - 0.066, iron, 0.016)
  for (let s of [-1, 1]) {
    for (let t of [-1, 1]) {
      let X = s * (w / 2 - 0.105),
        Z = t * (d / 2 - 0.082)
      rod(p, [X, 0.04, Z], [X - 0.065 * s, 0.78, Z], 0.022, iron)
      rod(p, [X, 0.29, Z], [X - 0.42 * s, 0.78, Z], 0.013, iron)
      cyl(p, X, 0.071, Z, 0.032, 0.032, 0.07, dark)
      blob(p, X, 0.071, Z, 0.3, 0.3)
    }
    rod(
      p,
      [s * (w / 2 - 0.137), 0.35, d / 2 - 0.086],
      [s * (w / 2 - 0.137), 0.35, -d / 2 + 0.086],
      0.018,
      iron,
    )
  }
  blob(p, 0, 0.067, 0, w * 1.6, d * 2.1)
}
function crate(p, x, y, z, c, full = false) {
  const g = group(p, x, y, z)
  box(g, 0, 0.023, 0, 0.59, 0.045, 0.39, c, 0.008)
  for (let i = 0; i < 4; i++) {
    for (let s of [-1, 1]) {
      box(g, 0, 0.074 + i * 0.067, 0.19 * s, 0.62, 0.05, 0.025, c, 0.004)
      box(g, 0.29 * s, 0.074 + i * 0.067, 0, 0.024, 0.051, 0.4, c, 0.004)
    }
  }
  for (let s of [-1, 1]) {
    for (let k = -3; k <= 3; k++) box(g, k * 0.092, 0.17, 0.192 * s, 0.019, 0.32, 0.032, c)
    for (let k = -2; k <= 2; k++) box(g, s * 0.293, 0.17, 0.09 * k, 0.044, 0.32, 0.025, c)
    box(g, 0, 0.328, 0.196 * s, 0.624, 0.033, 0.041, c)
    box(g, 0.298 * s, 0.328, 0, 0.041, 0.033, 0.41, c)
  }
  if (full)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 2; j++) {
        let a = mesh(g, fruitGeometry(9, 7), skin, (i - 1) * 0.17, rnd(0.293, 0.33), (j - 0.5) * 0.17)
        a.rotation.set(rnd(), rnd(0, 3), rnd(-0.45, 0.45))
      }
  blob(p, x, y + 0.006, z, 0.9, 0.66)
  return g
}
function canopy(p) {
  const width = 2.92,
    depth = 2.28,
    top = 2.86,
    hem = 2.182
  for (let s of [-1, 1])
    for (let t of [-1, 1]) {
      let X = s * (width * 0.5 - 0.06),
        Z = t * (depth * 0.5 - 0.06)
      cyl(p, X, 1.125, Z, 0.022, 0.026, 2.18, steel)
      for (let y of [0.17, 1.53, 1.92, 2.1]) cyl(p, X, y, Z, 0.035, 0.035, 0.079, iron)
      box(p, X, 0.079, Z, 0.17, 0.078, 0.17, metal, 0.016)
      rod(p, [X, 1.9, Z], [X - s * 0.49, 2.2, Z], 0.013, metal)
      rod(p, [X, 1.9, Z], [X, 2.2, Z - t * 0.49], 0.013, metal)
      rod(p, [X, 2.11, Z], [0, 2.82, 0], 0.018, steel)
      blob(p, X, 0.045, Z, 0.46, 0.46)
    }
  const fabric = [scarlet, white].map((c) => new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
  for (let side = 0; side < 4; side++) {
    let g = group(p)
    g.rotation.y = (side * PI) / 2
    let a = side % 2 ? depth : width,
      b = side % 2 ? width : depth,
      n = side % 2 ? 9 : 11
    for (let i = 0; i < n; i++) {
      const c = fabric[i % 2],
        v = [],
        idx = []
      for (let k = 0; k <= 7; k++) {
        let t = k / 7,
          h = hem + (top - hem) * t - 0.069 * Math.sin(t * PI)
        for (let j = 0; j <= 4; j++) {
          let u = j / 4
          v.push(
            a * ((i + u) / n - 0.5) * (1 - t),
            h + 0.018 * Math.sin(PI * u) * Math.sin(PI * t),
            b * 0.5 * (1 - t),
          )
          if (k < 7 && j < 4) {
            let q = k * 5 + j
            idx.push(q, q + 1, q + 5, q + 5, q + 1, q + 6)
          }
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      mesh(g, geo, c)
      let shape = new T.Shape(),
        w = a / n
      shape.moveTo(0, 0.009)
      shape.lineTo(w, 0.009)
      shape.lineTo(w, -0.135)
      shape.quadraticCurveTo(w * 0.5, -0.221, 0, -0.135)
      shape.closePath()
      mesh(
        g,
        new T.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 6 }),
        c,
        -a * 0.5 + i * w,
        hem,
        b / 2 - 0.007,
      )
    }
  }
  cyl(p, 0, top, 0.0, 0.047, 0.055, 0.068, red)
}
export function paperCup(p, x = 0, y = 0, z = 0, filled = true) {
  const cup = group(p, x, y, z)
  mesh(
    cup,
    new T.CylinderGeometry(0.079, 0.052, 0.19, 32, 1, true),
    new T.MeshLambertMaterial({ color: white, side: T.DoubleSide }),
    0,
    0.097,
    0,
  )
  ring(cup, 0, 0.193, 0, 0.078, 0.0055, white)
  cyl(cup, 0, 0.004, 0, 0.052, 0.052, 0.004, white, 32)
  ring(cup, 0, 0.009, 0, 0.052, 0.003, white)
  cyl(cup, 0, 0.083, 0, 0.0677, 0.061, 0.045, red, 32)
  if (filled) {
    cupSurface(cup, 0.189, 0.078)
    for (let i = 0; i < 4; i++)
      box(
        cup,
        Math.sin(i * 2) * 0.041,
        0.188,
        Math.cos(i * 2) * 0.041,
        0.032,
        0.026,
        0.035,
        ice,
        0.005,
      ).rotation.set(0.18 * Math.sin(i * 4), i, 0.29 * Math.cos(i * 4))
    rod(cup, [0.019, 0.131, 0], [0.064, 0.308, 0.023], 0.006, red)
    for (let i = 0; i < 4; i++)
      cyl(
        cup,
        0.041 + 0.006 * i,
        0.22 + i * 0.023,
        0.012 + 0.003 * i,
        0.0064,
        0.0064,
        0.012,
        white,
      ).rotation.z = -0.25
  }
  return cup
}
function banner(p) {
  const board = group(p, 0, 0.621, 0.422)
  board.rotation.z = 0.018
  box(board, 0, 0, 0, 1.52, 0.424, 0.043, red, 0.021)
  const tex = canvas(1024, 256, (c, w, h) => {
    c.fillStyle = '#fff5d7'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#dd2c2a'
    c.lineWidth = 6
    c.strokeRect(9, 9, w - 18, h - 18)
    c.fillStyle = '#db2a26'
    c.font = '650 153px Fredoka'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // A slightly wobbly hand-painted sign on the street side only.
    const letters = 'LEMUN AID'
    const tilt = [-5, 3, -2, 4, -5, 0, 4, -6, 3]
    c.save()
    c.translate(575, 121)
    const width = [...letters].reduce((n, ch) => n + c.measureText(ch).width + 5, 0)
    c.scale(792 / width, 1)
    let x = -width / 2
    for (const [i, ch] of [...letters].entries()) {
      const w = c.measureText(ch).width + 5
      c.save()
      c.translate(x + w / 2, tilt[i] * 1.25)
      c.rotate(tilt[i] * 0.018)
      c.fillText(ch, 0, 0)
      c.restore()
      x += w
    }
    c.restore()
    c.translate(96, 139)
    c.rotate(-0.7)
    c.fillStyle = '#f59610'
    c.beginPath()
    c.ellipse(0, 0, 74, 51, 0, 0, TAU)
    c.fill()
    c.fillStyle = '#ffda16'
    c.beginPath()
    c.ellipse(0, -6, 72, 46, 0, 0, TAU)
    c.fill()
    c.fillStyle = '#669528'
    c.beginPath()
    c.ellipse(53, -49, 32, 17, 0.88, 0, TAU)
    c.fill()
  })
  plane(board, 0, 0, 0.023, 1.48, 0.38, mat(white, { map: tex, roughness: 0.84 }))
}
function stall() {
  const p = group(still, stand.x, 0, stand.z)
  p.rotation.y = -PI / 2
  canopy(p)
  folding(p, 2.11, 0.813)
  banner(p)
  crate(p, -0.417, 0.042, -0.036, red, true)
  crate(p, 0.275, 0.042, -0.036, white, true)
  for (let i = 0; i < 3; i++) {
    let x = 0.951 - i * 0.018,
      z = -0.194 + 0.162 * i
    paperCup(p, x, 0.875, z, false)
    cyl(p, x, 1.077 + 0.008 * (7 - i * 2), z, 0.077, 0.075, 0.016 * (8 - i * 2), white, 24)
    for (let j = 1; j < 9 - i * 2; j++) ring(p, x, 1.067 + 0.016 * j, z, 0.078, 0.005, white)
    blob(p, x, 0.875, z, 0.3, 0.26)
  }
  const sign = group(p, 0.68, 1.036, 0.246)
  sign.rotation.set(-0.16, -0.14, 0.01)
  box(sign, 0, 0, 0, 0.388, 0.32, 0.035, wood, 0.014)
  label(sign, 0, 0, 0.019, 0.35, 0.278, '$1', '#273b3b', '#ffeb87', 294)
  const tray = group(p, 0, 0.885, 0.09)
  box(tray, 0, 0, 0, 0.694, 0.028, 0.385, red, 0.014)
  box(tray, 0, 0.013, 0, 0.658, 0.008, 0.354, 0xffe7c2, 0.004)
  block(stand.x, stand.z, 0.815, 2.12, 0.875)
  for (let x of [-1.08, 1.08])
    for (let z of [-1.4, 1.4]) block(stand.x + x, stand.z + z, 0.06, 0.06, 2.13)
}
function knifeModel(p) {
  const g = group(p)
  const sh = new T.Shape()
  sh.moveTo(-0.022, 0.153)
  sh.lineTo(-0.022, -0.158)
  sh.quadraticCurveTo(0.031, -0.108, 0.032, 0.001)
  sh.lineTo(0.032, 0.153)
  sh.closePath()
  let blade = mesh(
    g,
    new T.ExtrudeGeometry(sh, {
      depth: 0.006,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.002,
      bevelThickness: 0.002,
    }),
    steel,
  )
  blade.rotation.x = PI / 2
  blade.position.z = -0.055
  box(g, -0.0215, 0.002, -0.053, 0.004, 0.01, 0.312, 0x748598, 0.001)
  box(g, -0.004, 0, 0.177, 0.041, 0.036, 0.172, dark, 0.015)
  for (let z of [0.134, 0.222]) cyl(g, -0.004, 0, z, 0.004, 0.004, 0.037, metal)
  box(g, -0.003, 0, 0.104, 0.046, 0.04, 0.024, steel, 0.005)
  bake(g)
  return g
}
export function pitcher(p, x, y, z) {
  const jug = group(p, x, y, z)
  const glass = glassWall
  let m = mesh(jug, new T.CylinderGeometry(0.145, 0.119, 0.306, 48, 1, true), glass, 0, 0.157, 0)
  m.castShadow = false
  m.renderOrder = 4
  const trim = mat(0xfffefa, { roughness: 0.12, transparent: true, opacity: 0.77 })
  ring(jug, 0, 0.311, 0, 0.145, 0.006, trim)
  ring(jug, 0, 0.014, 0, 0.122, 0.009, trim)
  tube(
    jug,
    [
      [0.13, 0.258, 0],
      [0.229, 0.25, 0],
      [0.229, 0.087, 0],
      [0.127, 0.066, 0],
    ],
    0.017,
    trim,
  )
  for (let j = 0; j < 4; j++)
    box(
      jug,
      0.005,
      0.079 + j * 0.053,
      0.125 + j * 0.004,
      0.03 + (j % 2) * 0.018,
      0.004,
      0.006,
      white,
      0.001,
    )
  return { jug, liquid: fluid(jug) }
}
function worktop() {
  const p = group(still, table.x, 0, table.z)
  folding(p, 2.08, 0.97)
  block(table.x, table.z, 2.08, 0.97, 0.874)
  crate(p, -0.43, 0.077, 0, red)
  crate(p, 0.33, 0.077, 0, white)
  // End-grain board with a bevel, juice groove, finger slot and silicone feet.
  const board = group(p, -0.156, 0.907, 0.018)
  box(board, 0, -0.009, 0, 0.72, 0.052, 0.56, 0xae602c, 0.02)
  box(board, 0, 0.009, 0, 0.714, 0.043, 0.549, 0xe8a455, 0.017)
  for (let j = 0; j < 11; j++)
    box(
      board,
      0,
      0.03,
      (j - 5) * 0.047,
      0.691,
      0.002,
      0.0468,
      pick([0xe8a65b, 0xeaaa63, 0xefaf65]),
      0.0006,
    )
  for (let s of [-1, 1]) {
    box(board, 0, 0.0312, s * 0.236, 0.631, 0.001, 0.005, 0xca8242)
    box(board, 0.316 * s, 0.0312, 0, 0.005, 0.001, 0.474, 0xca8242)
  }
  box(board, -0.283, 0.032, 0, 0.026, 0.002, 0.132, 0x8b4c2c, 0.001)
  blob(p, -0.156, 0.874, 0.018, 1.05, 0.78)
  for (let j = 0; j < 3; j++)
    box(p, -0.802, 0.89 + j * 0.023, -0.156, 0.302, 0.026, 0.374, j === 1 ? red : white, 0.01)
  for (let j = 0; j < 4; j++) box(p, -0.9 + 0.016 * j, 0.95, -0.156, 0.007, 0.002, 0.349, red)
  // stack of ready-to-fill cups
  paperCup(p, 0.79, 0.875, -0.217, false)
  cyl(p, 0.79, 1.117, -0.217, 0.078, 0.075, 0.103, white, 24)
  for (let j = 1; j < 8; j++) ring(p, 0.79, 1.068 + j * 0.014, -0.217, 0.078, 0.005, white)
  blob(p, 0.79, 0.875, -0.217, 0.31, 0.34)
  blob(p, 0.396, 0.874, -0.037, 0.45, 0.45)
  const line = group(scene, table.x, 0, table.z)
  const knife = knifeModel(line)
  const { jug, liquid } = pitcher(line, 0.396, 0.876, -0.037)
  return { line, knife, jug, liquid }
}
function catcher() {
  const g = group(still, basket.x, 0, basket.z)
  crate(g, 0, 0.066, 0, 0xfff6db).scale.set(1.53, 0.93, 1.85)
  crate(g, 0, 0.376, 0, red).scale.set(1.54, 1.32, 1.86)
  for (let s of [-1, 1]) {
    const tag = group(g, 0, 0.61, s * 0.39)
    tag.rotation.y = s === 1 ? 0 : PI
    box(tag, 0, 0, 0, 0.414, 0.19, 0.028, white, 0.013)
    label(tag, 0, 0, 0.016, 0.39, 0.163, 'CATCH', '#fff8e8', '#d02924', 131)
  }
  blob(g, 0, 0.067, 0, 1.42, 1.15)
  block(basket.x, basket.z, 0.948, 0.78, 0.82)
  const stored = group(scene, basket.x, 0, basket.z)
  const stock = []
  for (let i = 0; i < 6; i++) {
    const o = fruit(
      stored,
      ((i % 3) - 1) * 0.252,
      0.708 + (i % 2) * 0.048,
      Math.floor(i / 3) * 0.29 - 0.156,
    )
    o.rotation.y = i * 1.61
    o.rotation.z = 0.39 * Math.sin(i)
    stock.push(o)
  }
  return (amount, delta) => {
    stock.forEach((o, i) => {
      o.visible = i < amount
      o.position.y = 0.703 + (i % 2) * 0.048 + Math.sin(Math.min(1, delta * 3.6) * PI) * 0.09
    })
  }
}
export function props() {
  stall()
  return { ...worktop(), showStock: catcher() }
}
