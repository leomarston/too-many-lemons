// Gloss follows the curved surfaces as the camera moves. The workshop preview
// uses the same paint and steel with a softer, overhead light.
import { T, canvas, plane, box, rod } from './core.js'
import {
  attribute,
  normalView,
  positionViewDirection,
  diffuseColor,
  output,
  smoothstep,
  vec3,
  vec4,
  mix,
} from 'three/tsl'
import { randomStream } from './surfaces.js'
const finishes = new Map()
function coating(side, preview) {
  const key = side + ':' + preview
  if (finishes.has(key)) return finishes.get(key)
  const m = new T.MeshLambertNodeMaterial({ vertexColors: true, side })
  const n = normalView,
    eye = positionViewDirection
  const face = n.dot(eye).abs()
  const spec = attribute('sheen', 'vec2')
  const steel = spec.x,
    gloss = spec.y
  const r = n.mul(face.mul(2)).sub(eye)
  const sky = smoothstep(-0.18, 0.39, r.y)
  const softbox = smoothstep(0.92, 0.997, r.dot(vec3(-0.46, 0.738, 0.49).normalize()))
  const line = smoothstep(0.018, 0.09, r.y.sub(r.x.mul(0.25)).sub(0.41).abs()).oneMinus()
  const glint = smoothstep(0.019, 0.13, r.x.add(0.62).abs())
    .oneMinus()
    .mul(smoothstep(-0.18, 0.3, r.y))
  const rim = smoothstep(0.08, 0.64, face).oneMinus()
  const color = diffuseColor.rgb
  const base = preview
    ? color.mul(
        mix(
          vec3(0.39, 0.39, 0.5),
          vec3(1.25, 1.19, 1.06),
          smoothstep(-0.62, 0.9, n.dot(vec3(-0.42, 0.74, 0.52))),
        ),
      )
    : output.rgb
  const metal = base
    .mul(sky.mul(0.64).add(0.46))
    .add(mix(vec3(0.041, 0.033, 0.031), vec3(0.12, 0.16, 0.21), sky))
  const enamel = mix(base, metal, steel)
  const white = softbox.mul(0.37).add(line.mul(0.29)).add(glint.mul(0.135))
  const shade = enamel
    .add(vec3(1, 0.957, 0.865).mul(white).mul(gloss))
    .add(vec3(0.11, 0.144, 0.184).mul(rim).mul(gloss))
  m.outputNode = vec4(shade, output.a)
  finishes.set(key, m)
  return m
}
export function polish(root, preview = false) {
  root.traverse((o) => {
    if (
      !o.isMesh ||
      !o.geometry.attributes.color ||
      !o.material.isMeshLambertMaterial ||
      o.material.isNodeMaterial ||
      o.material.map
    )
      return
    const g = o.geometry,
      { position: p, color: c, normal: n } = g.attributes
    const sheen = new Float32Array(2 * p.count)
    g.computeBoundingBox()
    const low = g.boundingBox.min.y,
      h = Math.max(0.001, g.boundingBox.max.y - low)
    for (let i = 0; i < p.count; i++) {
      const r = c.getX(i),
        v = c.getY(i),
        b = c.getZ(i)
      const steel = b > r * 1.09 && b > 0.17 && v > b * 0.68
      const rubber = b < 0.06 && r < 0.028
      const paint = r > v * 2.2 && r > 0.14
      const f = 0.8 + (0.2 * (p.getY(i) - low)) / h + 0.07 * n.getY(i)
      c.setXYZ(i, r * f, v * f, b * (f + 0.044))
      sheen[2 * i] = steel ? 0.91 : 0
      sheen[2 * i + 1] = steel ? 1 : rubber ? 0.06 : paint ? 0.39 : 0.225
    }
    g.setAttribute('sheen', new T.BufferAttribute(sheen, 2))
    o.material = coating(o.material.side, preview)
  })
}
// Brush grain follows the long edge of the laminated top.
export function maple(parent, x, y, z, w, d) {
  const rand = randomStream(379)
  const grain = canvas(1024, 256, (c, W, H) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = ['#ce8c50', '#dc9d59', '#e5a966', '#da9955'][i % 4]
      c.fillRect(0, i * 32, W, 32)
      for (let j = 0; j < 46; j++) {
        const v = i * 32 + rand() * 32,
          u = rand() * W
        c.strokeStyle = j % 3 ? '#732b0a24' : '#fff1aa49'
        c.lineWidth = rand() * 1.25
        c.beginPath()
        c.moveTo(u - 210, v)
        c.bezierCurveTo(u - 34, v + rand() * 6, u, v - 4, u + 240, v)
        c.stroke()
      }
    }
    const grad = c.createLinearGradient(0, 0, 0, H)
    grad.addColorStop(0, '#31122abc')
    grad.addColorStop(0.36, '#52242130')
    grad.addColorStop(0.9, '#ffdf7d29')
    grad.addColorStop(1, '#ffffce76')
    c.fillStyle = grad
    c.fillRect(0, 0, W, H)
  })
  plane(parent, x, y, z, w, d, new T.MeshBasicMaterial({ map: grain }), true)
}
export function studs(p, x, y, z, w, h, r = 0.012) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const X = x + (a * w) / 2,
        Y = y + (b * h) / 2
      rod(p, [X, Y, z], [X, Y, z + 0.003], r * 1.32, 0x41404a, r * 1.32, 12)
      rod(p, [X, Y, z + 0.003], [X, Y, z + r * 0.81], r, 0xc5cfd5, r * 0.87, 6)
    }
}
export function floorFinish(p) {
  const rand = randomStream(381)
  const surface = canvas(1024, 1280, (c, W, H) => {
    const base = c.createLinearGradient(0, 0, 0, H)
    for (const [a, b] of [
      [0, '#655554'],
      [0.2, '#9b8e7e'],
      [0.45, '#b4a797'],
      [0.7, '#bcb1a2'],
      [1, '#d5c9af'],
    ])
      base.addColorStop(a, b)
    c.fillStyle = base
    c.fillRect(0, 0, W, H)
    for (let i = 0; i < 98000; i++) {
      c.fillStyle = i % 2 ? '#3b27191b' : '#fff5c927'
      c.fillRect(rand() * W, rand() * H, rand() * 2.5, rand() * 3)
    }
    for (const x of [0, 1, 2, 3, 4])
      for (const z of [0, 1, 2, 3, 4]) {
        c.strokeStyle = '#5f555158'
        c.lineWidth = 2
        c.strokeRect(x * 256, z * 256, 256, 256)
        c.strokeStyle = '#eee1bb58'
        c.lineWidth = 1
        c.strokeRect(x * 256 + 2, z * 256 + 2, 252, 252)
      }
    const depth = c.createLinearGradient(0, 0, W, 0)
    for (const [t, a] of [
      [0, 0.87],
      [0.11, 0.6],
      [0.18, 0.26],
      [0.31, 0],
      [0.69, 0],
      [0.82, 0.26],
      [0.89, 0.6],
      [1, 0.87],
    ])
      depth.addColorStop(t, 'rgba(40,26,36,' + a + ')')
    c.fillStyle = depth
    c.fillRect(0, 0, W, H)
    for (const x of [115, 909]) {
      const g = c.createRadialGradient(x, 550, 10, x, 550, 213)
      g.addColorStop(0, '#201123b8')
      g.addColorStop(1, '#271c3300')
      c.save()
      c.scale(1, 1.37)
      c.translate(0, -178)
      c.fillStyle = g
      c.fillRect(0, 0, W, H)
      c.restore()
    }
    c.shadowColor = '#271b2ad4'
    c.shadowBlur = 42
    c.fillStyle = '#312431b3'
    c.fillRect(0, -60, W, 247)
    c.fillRect(0, 316, 114, 479)
    c.fillRect(W - 114, 316, 114, 479)
    c.shadowBlur = 0
    c.fillStyle = '#f9bd47'
    for (const s of [-1, 1]) {
      const x = W / 2 + s * 292
      c.fillRect(x - 4, 201, 8, 1030)
      for (let j = 0; j < 11; j++) {
        c.save()
        c.translate(x + s * 32, 240 + j * 94)
        c.rotate(s * 0.52)
        c.fillRect(-16, -4, 32, 8)
        c.restore()
      }
    }
  })
  plane(p, 0, 0.068, 0, 5.36, 6.47, new T.MeshBasicMaterial({ map: surface }), true)
  // A recessed rubber mat in front of the drawers.
  box(p, 0, 0.076, -1.502, 2.47, 0.017, 0.96, 0x292830, 0.008)
  for (let j = -12; j <= 12; j++) box(p, 0, 0.086, -1.5 + j * 0.034, 2.38, 0.005, 0.016, 0x41434a)
}
