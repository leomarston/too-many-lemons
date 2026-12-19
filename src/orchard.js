import {
  T,
  V,
  TAU,
  clamp,
  still,
  scene,
  mesh,
  mat,
  canvas,
  group,
  box,
  ball,
  blob,
  block,
} from './core.js'
import { positionLocal, sin, vec3 } from 'three/tsl'
import { randomStream, field, relief } from './surfaces.js'
const rand = randomStream(7721),
  barkPattern = field(36, 276),
  sunward = V(-32, 29, 14).normalize()
const barkHeight = new Float32Array(256 * 512)
const bark = canvas(256, 512, (c, w, h) => {
  const d = c.createImageData(w, h),
    pix = d.data
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        flow = 0.009 * barkPattern(u * 0.13, v * 0.07) + 0.005 * Math.sin(v * TAU * 3 + u * 10)
      const n = barkPattern(u + flow, v / 8),
        patch = barkPattern(u * 0.28, v * 0.09)
      const groove = Math.pow(Math.max(0, n), 3) * 41,
        grain = rand(-4, 4) + 10 * n + 11 * patch - groove
      const i = y * w + x
      pix[4 * i] = 135 + grain * 0.76
      pix[4 * i + 1] = 84 + grain * 0.65
      pix[4 * i + 2] = 69 + grain * 0.44
      pix[4 * i + 3] = 255
      barkHeight[(h - y - 1) * w + x] = grain / 42
    }
  c.putImageData(d, 0, 0)
})
const wood = mat(0xffffff, { map: bark, normalMap: relief(256, 512, barkHeight, 0.5), roughness: 0.89 })
// Draw a small branch with alternating pairs of curved leaves. Use the same
// silhouette for the cutout and its sunlight so shadows stay finely broken up.
const sprig = canvas(512, 512, (c, w, h) => {
  // Leave a clear gutter around the cutout, even at the tips of the twigs.
  c.translate(w / 2, h / 2)
  c.scale(0.91, 0.91)
  c.translate(-w / 2, -h / 2)
  function leaf(x, y, angle, l, b, light) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    // A continuous silhouette under both halves avoids a transparent seam.
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-0.98 * b, -0.24 * l, -0.67 * b, -0.78 * l, 0.055 * l, -l)
    c.bezierCurveTo(0.67 * b, -0.78 * l, 0.98 * b, -0.24 * l, 0, 0)
    c.fillStyle = 'rgb(201,211,192)'
    c.fill()
    for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(b * 0.98 * side, -l * 0.24, b * 0.67 * side, -l * 0.78, l * 0.055, -l)
      c.quadraticCurveTo(-b * 0.05, -l * 0.36, 0, 0)
      const g = c.createLinearGradient(0, 0, 0, -l)
      const val = Math.min(255, light * (side > 0 ? 0.89 : 1))
      g.addColorStop(0, 'rgb(' + val * 0.8 + ',' + val * 0.84 + ',' + val * 0.8 + ')')
      g.addColorStop(0.74, 'rgb(' + val + ',' + val + ',' + val + ')')
      c.fillStyle = g
      c.fill()
    }
    c.beginPath()
    c.moveTo(0, 0)
    c.lineTo(0, -l * 0.74)
    c.lineWidth = 2
    c.strokeStyle = '#ffffed70'
    c.stroke()
    c.restore()
  }
  function twig(x, y, a, l) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-15, -l * 0.6, 0, -l)
    c.strokeStyle = '#97966a'
    c.lineWidth = 4
    c.stroke()
    for (let i = 0; i < 5; i++) {
      let t = (i + 0.5) / 5.4,
        s = i % 2 ? 1 : -1
      leaf(-5, -t * l, s * rand(0.76, 1.55), rand(88, 120), rand(55, 83), rand(212, 259))
    }
    leaf(0, -l, 0.04, 96, 61, 245)
    c.restore()
  }
  twig(248, 437, -0.75, 202)
  twig(253, 449, 0.76, 205)
  twig(273, 352, 0.54, 185)
  twig(227, 338, -0.57, 198)
  twig(258, 397, 0.016, 284)
  twig(255, 492, 0.075, 178)
})
sprig.wrapT = sprig.wrapS = T.ClampToEdgeWrapping
sprig.anisotropy = 8
// Filter colour separately from coverage. Otherwise the black RGB in
// transparent texels bleeds into leaf edges as the mip level changes.
export function foliageMaps(source, background) {
  const { width, height } = source.image
  const alphaMap = canvas(width, height, (ctx, w, h) => {
    ctx.drawImage(source.image, 0, 0)
    ctx.globalCompositeOperation = 'source-in'
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'destination-over'
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, w, h)
  })
  alphaMap.colorSpace = T.NoColorSpace
  const map = canvas(width, height, (ctx, w, h) => {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, w, h)
    ctx.drawImage(source.image, 0, 0)
  })
  for (const t of [map, alphaMap]) {
    t.wrapT = t.wrapS = T.ClampToEdgeWrapping
    t.anisotropy = source.anisotropy
  }
  return { map, alphaMap }
}
const coords = [],
  uv = [],
  colors = [],
  faces = []
const shaded = new T.Color(0x17524c),
  medium = new T.Color(0x47a34a),
  light = new T.Color(0xc0e653)
const shadeAt = (t) =>
  t < 0.56 ? shaded.clone().lerp(medium, t / 0.56) : medium.clone().lerp(light, (t - 0.56) / 0.44)
function spray(center, direction, spread, tone) {
  spread *= 1.21
  const up = direction
    .clone()
    .add(V(rand(-0.5, 0.5), rand(0.35, 1.02), rand(-0.55, 0.55)))
    .normalize()
  const right = V()
    .crossVectors(up, V(rand(-0.9, 0.9), rand(-0.85, 0.85), rand(-0.86, 0.86)))
    .normalize()
  const face = V().crossVectors(up, right).normalize()
  patch(center, up, right, face, spread, tone)
}
function patch(center, up, right, face, spread, tone) {
  const idx = coords.length / 3
  const color = shadeAt(clamp(tone))
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 3; i++) {
      let u = i / 2,
        v = j
      const p = center
        .clone()
        .addScaledVector(right, (u - 0.5) * spread)
        .addScaledVector(up, (v - 0.45) * spread)
        .addScaledVector(face, i === 1 ? spread * 0.106 : 0)
      coords.push(p.x, p.y, p.z)
      uv.push(u, v)
      const b = (j === 0 ? 0.6 : 1.13) * (i === 2 ? 0.93 : 1)
      colors.push(color.r * b, color.g * b, color.b * b)
    }
  faces.push(
    idx,
    idx + 1,
    idx + 3,
    idx + 3,
    idx + 1,
    idx + 4,
    idx + 1,
    idx + 2,
    idx + 4,
    idx + 4,
    idx + 2,
    idx + 5,
  )
}
// Local curvature and the side of the crown facing the sun both affect color.
export function tuft(p, r, size, base, n, isBush = false) {
  for (let j = 0; j < n; j++) {
    let a = j * 2.39996 + rand(-0.38, 0.38),
      y = rand(isBush ? -0.64 : -0.96, 1),
      h = Math.sqrt(1 - y * y)
    const normal = V(Math.cos(a) * h, y, Math.sin(a) * h)
    const dist = r * rand(0.59, 1.06)
    const at = V(p.x + normal.x * dist, p.y + y * dist * (isBush ? 0.87 : 0.91), p.z + normal.z * dist)
    let light = base + 0.24 * normal.dot(sunward) + 0.13 * y + rand(-0.15, 0.17)
    if (isBush) light = 0.4 + 0.19 * normal.dot(sunward) + 0.26 * y + rand(-0.14, 0.16)
    spray(at, normal, size * rand(0.72, 1.22), light)
  }
}
// Sweep a ribbed, tapering cross section along the trunk, roots and branches.
function limb(points, radii, sides = 9) {
  const p = [],
    u = [],
    ix = []
  let offset = 0
  for (let i = 0; i < points.length; i++) {
    const axis = points[Math.min(i + 1, points.length - 1)]
      .clone()
      .sub(points[Math.max(0, i - 1)])
      .normalize()
    const a = V()
        .crossVectors(axis, V(0.928, 0.024, 0.365))
        .normalize(),
      b = V().crossVectors(axis, a)
    if (i) offset += points[i].distanceTo(points[i - 1])
    for (let j = 0; j <= sides; j++) {
      const t = (j * TAU) / sides,
        r = radii[i] * (1 + 0.068 * Math.sin(t * 5 + i * 0.49) + 0.055 * Math.cos(t * 3))
      const x = points[i]
        .clone()
        .addScaledVector(a, r * Math.cos(t))
        .addScaledVector(b, r * Math.sin(t))
      p.push(x.x, x.y, x.z)
      u.push(j / sides, offset / 2.9)
      if (i > 0 && j > 0) {
        let v = i * (sides + 1) + j,
          k = v - sides - 1
        ix.push(k - 1, k, v, v, k - 1 + 1 * (sides + 1), k - 1)
      }
    }
  }
  let g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  mesh(still, g, wood)
}
export const trunks = []
const crownFill=[]
export function tree(x, z, k) {
  trunks.push([x, z, k])
  block(x, z, 0.42 * k, 0.42 * k, 3.65 * k)
  blob(still, x, 0.018, z, 4.68 * k, 4.68 * k)
  blob(still, x, 0.023, z, 1.48 * k, 1.48 * k)
  const base = V(x, 0, z),
    local = (a, b, c) => V(a, b, c).multiplyScalar(k).add(base)
  const lean = rand(-0.24, 0.24),
    slant = rand(-0.15, 0.15),
    angle = rand(0, TAU)
  const trunk = [
    local(0, -0.1, 0),
    local(0, 0.18, 0),
    local(lean * 0.23, 0.74, slant * 0.5),
    local(lean * 0.32, 1.57, slant),
    local(lean, 2.51, slant * 0.56),
    local(lean + 0.16, 3.52, slant),
    local(lean - 0.14, 4.42, slant),
  ]
  limb(
    trunk,
    [0.358, 0.247, 0.19, 0.178, 0.145, 0.095, 0.052].map((v) => v * k),
    18,
  )
  for (let j = 0; j < 6; j++) {
    const a = j * 1.047 + angle
    const root = (r, y) => local(Math.cos(a) * r, y, Math.sin(a) * r)
    limb(
      [root(0.081, 0.23), root(0.21, 0.08), root(0.426, 0.02), root(rand(0.56, 0.94), -0.056)],
      [0.111 * k, 0.112 * k, 0.065 * k, 0.016 * k],
      7,
    )
  }
  const distant = z > 28,
    spread = rand(0.86, 1.16),
    lift = rand(-0.15, 0.37),
    hue = rand(-0.11, 0.082)
  for (let j = 0; j < 12; j++) {
    const a = angle + j * 2.39996,
      dist = spread * (j < 6 ? rand(1.25, 1.83) : j < 10 ? rand(0.88, 1.22) : rand(0.27, 0.58))
    const h = lift + 3.17 + j * 0.24 + rand(-0.22, 0.24),
      X = dist * Math.cos(a),
      Z = dist * Math.sin(a)
    const fork = trunk[3 + Math.floor(j / 4)],
      bend = local(0.46 * X + lean, (fork.y / k + h) * 0.5 - 0.18, 0.46 * Z + slant),
      joint = local(0.8 * X + lean, h - 0.58, 0.8 * Z)
    const end = local(X, h, Z)
    limb([fork, bend, joint, end], [0.118 * k, 0.083 * k, 0.048 * k, 0.019 * k])
    for (let l = 0; l < 4; l++) {
      const b = a + l * 2.1,
        rr = l === 0 ? 0 : rand(0.38, 0.75)
      const tip = local(X + Math.cos(b) * rr, h + rand(-0.31, 0.44), Z + Math.sin(b) * rr)
      if (l)
        limb(
          [
            joint,
            joint
              .clone()
              .lerp(tip, 0.45)
              .add(V(0, -0.08, 0)),
            tip,
          ],
          [0.04 * k, 0.024 * k, 0.009 * k],
          6,
        )
      const r = rand(0.44, 0.72) * k
      const rel = tip.clone().sub(base)
      rel.y -= k * 4.47
      const tone = 0.44 + hue + 0.18 * rel.normalize().dot(sunward) + (h - 4.4) * 0.078
      const size=(z>51 ? 1.045 : .787)*k
      tuft(tip,r,size,tone,distant ? 10 : 24)
      if(distant && z<=51)crownFill.push([tip,r,size,tone])
    }
  }
}
export function shrub(x, z, r) {
  const root = V(x, r * 0.48, z)
  // Wrap the undergrowth around the shrub. This covers gaps between
  // the outward-pointing tips when viewed straight into the branches.
  const fill = randomStream(Math.floor((x + z) * 1709))
  const count = Math.floor(r * r * 190) + 36
  const axis = V(0, 1, 0)
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996,
      y = (1.66 * (i + 0.5)) / count - 0.66,
      h = Math.sqrt(1 - y * y)
    const n = V(Math.sin(a) * h, y, Math.cos(a) * h)
    const right = V().crossVectors(axis, n).normalize().applyAxisAngle(n, fill(-0.86, 0.86))
    const up = V().crossVectors(n, right)
    const center = root.clone().addScaledVector(n, r * fill(0.72, 0.91))
    center.y *= 0.91
    patch(
      center,
      up,
      right,
      n,
      fill(0.32, 0.486),
      0.31 + 0.145 * n.dot(sunward) + 0.24 * y + fill(-0.1, 0.12),
    )
  }
  ball(still, x, r * 0.42, z, r * 0.565, r * 0.5, r * 0.565, 0x296b42)
  tuft(root, r * 0.94, 0.36, 0.49, Math.floor(r * 160) + 48, true)
}
export function distantTree(x, z, h) {
  const base = V(x, h * 0.196, z)
  for (let i = 0; i < 5; i++) {
    const p = base.clone().add(V(rand(-1.2, 1.2), i * 0.41, rand(-1.2, 1.2)))
    ball(still, p.x, p.y, p.z, h * 0.203, h * 0.219, h * 0.203, 0x388352, false).castShadow = false
    tuft(p, h * 0.285, 1.46, 0.49 + i * 0.047, 26)
  }
}
export function finishTrees(time) {
  // Add the remaining sprays after layout to preserve every existing tree seed.
  for(const cluster of crownFill)tuft(...cluster,14)
  crownFill.length=0
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(faces)
  const m = new T.MeshBasicNodeMaterial({
    vertexColors: true,
    ...foliageMaps(sprig, '#c7cec4'),
    side: T.DoubleSide,
    alphaTest: 0.43,
  })
  const gust = sin(positionLocal.x.mul(1.37).add(positionLocal.z.mul(0.78)).add(time.mul(1.42))).mul(
    0.029,
  )
  const flick = sin(positionLocal.x.mul(3.85).add(positionLocal.y.mul(4.25)).add(time.mul(3.28))).mul(
    0.012,
  )
  const wind = gust.add(flick).mul(positionLocal.y.mul(0.5).clamp(0.16, 1))
  m.positionNode = positionLocal.add(vec3(wind, wind.mul(0.38), wind.mul(0.44)))
  mesh(scene, g, m, 0, 0, 0, true)
  coords.length = uv.length = colors.length = faces.length = 0
}

// The distant forest is outside the playable block. Draw its tiered crowns
// into cutouts, facing the street, with irregular edges against the sky.
function pineTexture(seed) {
  const rng = randomStream(seed)
  const tex = canvas(384, 640, (c, w, h) => {
    const mid = w * 0.5
    c.fillStyle = '#474537'
    c.fillRect(mid - 6, 40, 12, 600)
    for (let k = 0; k < 33; k++) {
      const t = 1 - k / 33
      for (let b = 0; b < 4; b++) {
        const dir = b % 2 ? -1 : 1
        const spread = rng(0.42, 1.085) * Math.pow(t, 0.68) * dir * (0.9 + 0.1 * Math.sin(28 * t + seed))
        const y = 18 + t * 490 + rng(-12, 9),
          hang = rng(0.33, 1.27) * t
        const light = 0.69 + 0.4 * (1 - t) + rng(-0.18, 0.17) - (dir === 1 ? 0.08 : 0)
        const x = mid + Math.sin(t * 13) * 4
        for (let l = 0; l < 21; l++) {
          const s = l / 21,
            X = x + 162 * spread * s,
            Y = y + 75 * hang * s - 19 * s ** 4 + Math.sin(s * 14 + seed) * 4
          const size = (20 + 38 * t) * (1 - s * 0.8) * rng(0.56, 1.12)
          const v = light * (0.73 + 0.45 * s) * rng(0.83, 1.1)
          c.fillStyle =
            'rgb(' + Math.floor(53 * v) + ',' + Math.floor(126 * v) + ',' + Math.floor(100 * v) + ')'
          c.beginPath()
          c.moveTo(X - dir * size * 0.34, Y + size * 0.6)
          c.lineTo(X - dir * size * 0.28, Y - size * 0.36)
          c.lineTo(X + dir * size * 0.53, Y - rng(0.03, 0.54) * size)
          c.lineTo(X + dir * size * 0.36, Y)
          c.lineTo(X + dir * size * 0.58, Y + size * 0.43)
          c.lineTo(X + dir * size * 0.12, Y + size * 0.3)
          c.lineTo(X, Y + size * 0.7)
          c.closePath()
          c.fill()
        }
      }
    }
  })
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping
  return tex
}
export const pineMaps = [pineTexture(7), pineTexture(72), pineTexture(31)]
const pines = pineMaps.map(
  (map) =>
    new T.MeshBasicMaterial({ ...foliageMaps(map, '#366e53'), alphaTest: 0.4, side: T.DoubleSide }),
)
let pineIndex = 0
export function pine(x, z, h) {
  const i = pineIndex++
  const m = pines[i % 3]
  const card = mesh(
    still,
    new T.PlaneGeometry(h * (0.63 + 0.085 * Math.sin(x)), h),
    m,
    x,
    h * 0.46,
    z,
    false,
  )
  card.rotation.y = Math.atan2(-x, 9 - z)
}
