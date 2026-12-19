// Countertop samples for upgrades that don't have a standalone machine.
// These same meshes are used for the inventory tiles and the turntable.
import {
  T,
  group,
  mesh,
  box,
  cyl,
  ring,
  tube,
  rod,
  ball,
  bake,
  red,
  white,
  metal,
  dark,
  PI,
  TAU,
} from './core.js'
import { quickScoop } from './implements.js'
import { fruit } from './citrus.js'
import { equipment, motorSwitch } from './equipment.js'
import { polish } from './finish.js'
import { bucket } from './vehicles.js'

const gold = 0xffad19,
  blue = 0x2384bc,
  ink = 0x172038,
  wine = 0x9a2121,
  jade = 0x178c7b
const axle = (p, x, y, z, r, len, c, n = 32) => rod(p, [x, y, z - len / 2], [x, y, z + len / 2], r, c, r, n)
// Use the same studio lighting as the other parts in the miniature.
const samplePeel = new T.MeshLambertMaterial({ color: 0xffcf18 })
function sampleFruit(parent, x, y, z) {
  const lemon = fruit(parent, x, y, z)
  lemon.material = samplePeel
  return lemon
}
function rim(p, r, t, c, z = 0) {
  ring(p, 0, 0, z, r, t, c).rotation.x = 0
}
function cog(p, x, y, z, r, c) {
  const g = group(p, x, y, z)
  g.scale.setScalar(r)
  axle(g, 0, 0, 0, 0.84, 0.29, c)
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10
    box(g, 0.89 * Math.sin(a), 0.89 * Math.cos(a), 0, 0.31, 0.32, 0.29, c, 0.035).rotation.z = -a
    if (i % 2 === 0) axle(g, 0.56 * Math.sin(a), 0.56 * Math.cos(a), 0, 0.118, 0.303, ink)
  }
  axle(g, 0, 0, 0, 0.36, 0.44, metal, 8)
  axle(g, 0, 0, 0, 0.205, 0.45, ink, 8)
}
function sneaker(root) {
  const g = group(root)
  // Cross sections along the last. The heel is narrow, the toe curls up.
  const rows = [
    [-0.56, 0.09, 0.33, 0.03],
    [-0.51, 0.166, 0.39, 0.005],
    [-0.37, 0.196, 0.38, 0],
    [-0.21, 0.18, 0.345, 0.01],
    [-0.09, 0.17, 0.41, 0.023],
    [0.06, 0.19, 0.31, 0.012],
    [0.2, 0.212, 0.237, 0],
    [0.4, 0.204, 0.206, 0.01],
    [0.52, 0.155, 0.178, 0.045],
    [0.57, 0.07, 0.145, 0.07],
  ]
  function layer(lo, hi, a, b, c) {
    const points = [],
      faces = []
    for (let i = 0; i < rows.length; i++) {
      const [x, w, h, y] = rows[i]
      points.push(x, y + lo, -w * a, x, y + lo, w * a, x, hi || h, w * b, x, hi || h, -w * b)
      if (!i) continue
      for (let j = 0; j < 4; j++) {
        const v = (i - 1) * 4 + j,
          u = (i - 1) * 4 + ((j + 1) % 4)
        faces.push(v, v + 4, u, u, v + 4, u + 4)
      }
    }
    const n = (rows.length - 1) * 4
    faces.push(0, 1, 2, 0, 2, 3, n, n + 2, n + 1, n, n + 3, n + 2)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(g, geo, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
  }
  layer(0, 0.075, 1.02, 1.07, wine)
  layer(0.036, 0.122, 1.08, 1.05, white)
  layer(0.071, 0, 1, 0.76, red)
  ball(g, -0.329, 0.363, 0, 0.167, 0.038, 0.119, ink)
  const cuff = ring(g, -0.328, 0.368, 0, 0.132, 0.034, white)
  cuff.scale.x = 1.32
  for (let i = 0; i < 4; i++) {
    const x = -0.07 + i * 0.075,
      y = 0.416 - i * 0.044
    tube(
      g,
      [
        [x, y - 0.048, -0.163],
        [x + 0.018, y, 0],
        [x, y - 0.048, 0.163],
      ],
      0.022,
      white,
    )
  }
  for (const side of [-1, 1]) {
    const z = side * 0.184
    for (let i = 0; i < 2; i++)
      box(g, -0.291 + i * 0.112, 0.222, z, 0.068, 0.185, 0.025, white, 0.012).rotation.z = -0.46
    axle(g, -0.42, 0.209, z, 0.058, 0.022, gold)
  }
  g.rotation.z = 0.15
}
export function sample(id, parent) {
  if (id === 'motor') {
    const unit = motorSwitch(parent)
    unit.set(true)
    return unit
  }
  if (id === 'twin') {
    const root = group(parent)
    box(root, 0, 0, -.135, 1.19, .67, .31, wine, .065)
    box(root, 0, -.335, -.1, 1.32, .102, .53, ink, .029)
    for (const side of [-1, 1]) {
      const shaft = group(root, side * .289, 0, .06)
      shaft.rotation.z = side < 0 ? 0 : PI / 12
      cog(shaft, 0, 0, 0, .276, side < 0 ? gold : metal)
    }
    bake(root)
    polish(root, true)
    return { root }
  }
  if (!/^m\d+$/.test(id)) return equipment(id, parent)
  const root = group(parent)
  switch (id) {
    case 'm0': {
      const p = equipment('pail', root)
      p.animate(0, false, 0.95, 0, 3)
      p.root.scale.y = 1.24
      for (const y of [0.16, 0.32]) ring(root, 0, y, 0, 0.172 + y * 0.15, 0.018, gold)
      return { root }
    }
    case 'm1': {
      const g = group(root)
      for (const z of [-0.05, 0.05]) {
        rim(g, 0.44, 0.066, metal, z)
        rim(g, 0.201, 0.05, blue, z)
      }
      rim(g, 0.32, 0.079, ink)
      for (let i = 0; i < 10; i++) {
        const a = (i * TAU) / 10
        ball(g, 0.317 * Math.cos(a), 0.317 * Math.sin(a), 0.061, 0.092, 0.092, 0.092, gold)
      }
      g.rotation.x = -0.2
      break
    }
    case 'm2': {
      for (const side of [-1, 1]) {
        const grip = group(root, 0, 0.138 * side, -0.11 * side)
        grip.rotation.z = 0.36
        rod(grip, [-0.51, 0, 0], [0.51, 0, 0], 0.092, metal, 0.092, 24)
        for (let j = -5; j <= 5; j++)
          rod(grip, [j * 0.07 - 0.031, 0, 0], [j * 0.07 + 0.031, 0, 0], 0.124, ink, 0.124, 20)
        for (const sign of [-1, 1]) {
          rod(grip, [sign * 0.365, 0, 0], [sign * 0.446, 0, 0], 0.153, red, 0.153, 24)
          rod(grip, [sign * 0.45, 0, 0], [sign * 0.468, 0, 0], 0.125, gold, 0.125, 24)
        }
      }
      break
    }
    case 'm3':
      cog(root, -0.16, 0.08, 0, 0.35, gold)
      cog(root, 0.255, -0.213, 0.07, 0.226, blue)
      break
    case 'm4':
      sneaker(root)
      break
    case 'm5':
      quickScoop(root, sampleFruit)
      break
    case 'm6': {
      axle(root, 0, 0, -0.18, 0.218, 0.13, gold, 8)
      tube(
        root,
        [
          [0, 0, -0.21],
          [0, 0, 0.11],
          [0, -0.025, 0.245],
          [0, -0.19, 0.3],
        ],
        0.11,
        gold,
      )
      cyl(root, 0, -0.198, 0.3, 0.147, 0.147, 0.082, metal, 24)
      cyl(root, 0, 0.13, 0, 0.054, 0.09, 0.23, metal)
      cyl(root, 0, 0.22, 0, 0.1, 0.1, 0.073, red)
      box(root, 0, 0.23, 0, 0.56, 0.083, 0.11, red, 0.033)
      for (const x of [-0.23, 0.23]) ball(root, x, 0.23, 0, 0.078, 0.067, 0.079, red)
      ball(root, 0, -0.347, 0.3, 0.058, 0.089, 0.058, 0xffc214)
      break
    }
    case 'm7': {
      cyl(root, 0, 0.41, 0, 0.33, 0.33, 0.74, jade, 32)
      ball(root, 0, 0.77, 0, 0.33, 0.103, 0.33, jade)
      for (const y of [0.075, 0.76]) ring(root, 0, y, 0, 0.33, 0.032, metal)
      cyl(root, 0, 0.869, 0, 0.158, 0.158, 0.064, red, 24)
      box(root, 0, 0.423, 0.335, 0.111, 0.52, 0.045, ink, 0.02)
      box(root, 0, 0.372, 0.36, 0.06, 0.359, 0.02, gold)
      for (let i = 0; i < 5; i++) box(root, 0.1, 0.238 + i * 0.092, 0.327, 0.063, 0.023, 0.04, white)
      break
    }
    case 'm8': {
      cyl(root, 0, 0.15, 0, 0.455, 0.21, 0.302, red, 4).rotation.y = PI / 4
      for (const i of [-1, 1]) {
        box(root, 0, 0.38, i * 0.301, 0.653, 0.22, 0.061, red)
        box(root, i * 0.301, 0.38, 0, 0.061, 0.22, 0.653, red)
        box(root, 0, 0.497, i * 0.31, 0.68, 0.048, 0.052, white, 0.01)
        box(root, i * 0.31, 0.497, 0, 0.052, 0.048, 0.68, white, 0.01)
      }
      for (let i = 0; i < 9; i++)
        sampleFruit(
          root,
          ((i % 3) - 1) * 0.173,
          0.463 + (i === 4 ? 0.128 : 0),
          (Math.floor(i / 3) - 1) * 0.171,
        ).rotation.y = i * 1.79
      break
    }
    case 'm9': {
      axle(root, 0, 0, 0, 0.272, 0.664, jade)
      for (let i = 0; i < 16; i++)
        box(
          root,
          0.27 * Math.sin((i * PI) / 8),
          0.27 * Math.cos((i * PI) / 8),
          0,
          0.032,
          0.08,
          0.463,
          jade,
          0.01,
        ).rotation.z = (-i * PI) / 8
      axle(root, 0, 0, 0.33, 0.241, 0.06, metal)
      axle(root, 0, 0, 0.38, 0.161, 0.113, red)
      axle(root, 0, 0, 0.51, 0.072, 0.216, metal)
      box(root, 0, 0.29, 0, 0.314, 0.171, 0.287, jade, 0.04)
      box(root, 0, -0.306, 0, 0.621, 0.075, 0.51, dark, 0.02)
      break
    }
    case 'm10': {
      const g = group(root)
      bucket(g)
      box(g, 0, -0.163, -1.428, 1.84, 0.53, 0.125, gold, 0.034)
      box(g, 0, -0.435, -1.807, 1.84, 0.086, 0.781, gold, 0.023)
      for (const side of [-1, 1]) box(g, side * 0.879, -0.197, -1.79, 0.104, 0.51, 0.799, gold, 0.019)
      g.rotation.y = PI
      break
    }
    case 'm11': {
      axle(root, 0, 0, 0, 0.312, 0.59, metal)
      for (const z of [-0.291, 0.291]) axle(root, 0, 0, z, 0.373, 0.109, gold, 8)
      axle(root, 0, 0, 0.35, 0.254, 0.034, ink)
      axle(root, 0, 0, 0.366, 0.174, 0.024, metal)
      for (const side of [-1, 1]) {
        const g = group(root, side * 0.293, 0, 0.106)
        g.rotation.x = 0.94
        box(g, 0, 0, -0.253, 0.113, 0.108, 0.599, red, 0.04)
        ball(g, 0, 0, 0, 0.092, 0.096, 0.092, red)
      }
      break
    }
  }
  bake(root)
  polish(root, true)
  return { root }
}
