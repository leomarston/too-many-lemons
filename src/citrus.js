import { T, V, PI, TAU, clamp, mesh, mat, group, rod, ball, bake } from './core.js'
import { randomStream, field, relief, dataMap } from './surfaces.js'

// Measured along the fruit, from the little concavity at the calyx to the blossom tip.
const shape = [
  [-0.098, 0],
  [-0.102, 0.011],
  [-0.098, 0.019],
  [-0.091, 0.026],
  [-0.081, 0.038],
  [-0.067, 0.051],
  [-0.049, 0.063],
  [-0.026, 0.071],
  [0, 0.073],
  [0.025, 0.071],
  [0.048, 0.064],
  [0.068, 0.052],
  [0.083, 0.038],
  [0.094, 0.024],
  [0.107, 0.017],
  [0.115, 0.012],
  [0.118, 0],
]
export function fruitGeometry(n = 48, k = 40, half = false, stemEnd = false) {
  const v = [],
    uv = [],
    idx = []
  for (let j = 0; j <= k; j++) {
    const along = half ? (stemEnd ? 1 - j / k : 1 + j / k) * 0.5 : j / k
    const t = along * 16,
      i = Math.min(15, Math.floor(t)),
      s = t - i
    const at = (a) => {
      const p = shape[Math.max(0, i - 1)][a],
        q = shape[i][a],
        r = shape[i + 1][a],
        m = shape[Math.min(16, i + 2)][a]
      return q + 0.5 * s * (r - p + s * (2 * p - 5 * q + 4 * r - m + s * (3 * (q - r) + m - p)))
    }
    const x = at(0) * (stemEnd ? -1 : 1),
      rad = at(1)
    for (let a = 0; a <= n; a++) {
      const ang = (a * TAU) / n
      const lobes =
        0.018 * Math.sin(ang * 5 + along * 2) +
        0.013 * Math.sin(ang * 3 + along * 6) +
        0.006 * Math.cos(ang * 9 + along * 4)
      const r = rad * (1 + lobes * (0.27 + Math.abs(along - 0.5) * 3))
      const bend = 0.003 * Math.pow((along - 0.5) * 2, 2)
      v.push(x, Math.sin(ang) * r + bend, Math.cos(ang) * r * 0.99)
      uv.push(a / n, along)
      if (j < k && a < n) {
        const l = j * (n + 1) + a,
          b = l + n + 1
        idx.push(l, b, l + 1, l + 1, b, b + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  const norm = g.attributes.normal
  for (let j = 0; j <= k; j++) {
    const a = j * (n + 1),
      b = a + n
    const z = V().fromBufferAttribute(norm, a).add(V().fromBufferAttribute(norm, b)).normalize()
    norm.setXYZ(a, z.x, z.y, z.z)
    norm.setXYZ(b, z.x, z.y, z.z)
  }
  return g
}

function peel() {
  const w = 512,
    h = 384,
    rand = randomStream(17),
    macro = field(7, 9),
    grain = field(68, 321),
    fine = field(156, 26)
  const reliefMap = new Float32Array(w * h),
    pigment = new Float32Array(w * h),
    bytes = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < 8400; i++) {
    const x = rand(0, w),
      y = rand(0, h),
      size = rand(0.64, 2.2),
      shadow = rand(0.18, 0.94)
    for (let j = -3; j <= 3; j++)
      for (let k = -3; k <= 3; k++) {
        const X = Math.round(x) + k,
          Y = Math.round(y) + j,
          q = ((Y + h) % h) * w + ((X + w) % w)
        const d = ((x - X) ** 2 + (y - Y) ** 2) / (size * size)
        if (d > 3.5) continue
        const depth = Math.exp(-2 * d) * shadow
        reliefMap[q] += 0.12 * Math.exp(-3 * (d - 1) ** 2) - depth
        pigment[q] += depth
      }
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        j = 4 * i,
        u = x / w,
        v = y / h
      const m = macro(u, v),
        a = grain(u, v),
        b = fine(u, v),
        end = Math.pow(Math.abs(2 * v - 1), 3),
        fleck = pigment[i]
      const scar = Math.exp(-((v - 0.05) ** 2) * 340) * (0.8 + 0.18 * Math.sin(u * TAU * 5))
      bytes[j] = 254 + 3 * m + 5 * a + 3 * b - 12 * fleck - scar * 57
      bytes[j + 1] = 214 + 8 * m + 6 * a + 3 * b - 23 * fleck + end * 13 - 26 * scar
      bytes[j + 2] = 9 + 6 * m + 4 * a + 7 * b + 26 * end
      bytes[j + 3] = 255
      reliefMap[i] = 0.86 * reliefMap[i] + a * 0.14 + b * 0.085 + rand(-0.04, 0.04)
    }
  return mat(0xffffff, {
    map: dataMap(new Uint8Array(bytes.buffer), w, h, true),
    normalMap: relief(w, h, reliefMap, 0.35),
    roughness: 0.347,
  })
}
export const skin = peel(),
  fruitGeo = fruitGeometry()

// A creased, slightly rolled blade. Separate upper and lower vein paths follow the fold.
function citrusLeaf() {
  const leaf = new T.BufferGeometry(),
    points = [],
    colors = [],
    indices = []
  const vein = new T.Color(0xb5cb4e),
    mid = new T.Color(0x629824),
    edge = new T.Color(0x427717)
  function coord(t, s) {
    const width = 0.024 * Math.pow(Math.max(0, Math.sin(t * PI)), 0.84)
    const twist = 0.39 * Math.sin(t * 3.5)
    return [
      -0.109 + 0.044 * t + 0.64 * s * width,
      0.006 + 0.079 * t + 0.008 * Math.sin(t * PI) - 0.55 * s * width,
      0.006 +
        0.036 * t -
        0.019 * Math.sin(t * PI) +
        twist * s * width -
        0.007 * Math.abs(s) * Math.sin(t * PI),
    ]
  }
  for (let i = 0; i <= 20; i++)
    for (let j = 0; j <= 8; j++) {
      const t = i / 20,
        s = (j - 4) / 4
      points.push(...coord(t, s))
      const c = mid
        .clone()
        .lerp(edge, Math.abs(s) ** 2)
        .lerp(vein, j === 4 ? 0.74 : (i - Math.abs(j - 4)) % 5 === 0 ? 0.2 : 0)
        .multiplyScalar(0.7 + 0.5 * t + (s < 0 ? 0.24 : 0))
      colors.push(c.r, c.g, c.b)
      let k = i * 9 + j
      if (i < 20 && j < 8) indices.push(k, k + 9, k + 1, k + 1, k + 9, k + 10)
    }
  leaf.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  leaf.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  leaf.setIndex(indices)
  leaf.computeVertexNormals()
  return leaf
}
const blade = citrusLeaf(),
  leafMat = mat(0xffffff, { vertexColors: true, roughness: 0.55, side: T.DoubleSide })
export function calyx(parent, withLeaf) {
  const g = group(parent)
  rod(g, [-0.097, 0.002, 0], [-0.115, 0.009, 0.002], 0.0058, 0x718320, 0.0038)
  ball(g, -0.115, 0.009, 0.002, 0.0035, 0.0038, 0.0036, 0xa38a48)
  for (let j = 0; j < 5; j++) {
    const a = (TAU * j) / 5
    rod(
      g,
      [-0.104, 0.003, 0],
      [-0.097, 0.003 + 0.018 * Math.cos(a), 0.018 * Math.sin(a)],
      0.0061,
      0x629126,
      0.0006,
    )
  }
  bake(g)
  if (withLeaf) mesh(parent, blade, leafMat)
}
export function fruit(p, x = 0, y = 0, z = 0, leaf = false) {
  const lemon = mesh(p, fruitGeo, skin, x, y, z)
  calyx(lemon, leaf)
  return lemon
}
