import { T, TAU, canvas, mesh, mat } from './core.js'
import { randomStream, field } from './surfaces.js'
import {
  uv,
  normalView,
  positionViewDirection,
  vec3,
  vec2,
  float,
  texture,
  time,
  mix,
  sin,
  smoothstep,
  attribute,
} from 'three/tsl'

// Cloudy pressed juice: broad swirls under fine suspended pulp, with
// air trapped in clusters along the meniscus. Measurements are in metres.
function juiceMap(top) {
  const rand = randomStream(top ? 426 : 739)
  const clouds = field(5, 3427),
    mottle = field(22, 451)
  return canvas(512, 512, (c, w, h) => {
    const pixels = c.createImageData(w, h),
      a = pixels.data
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const u = x / w,
          v = y / h,
          i = (y * w + x) * 4
        const haze = clouds(u + 0.046 * mottle(u, v), v) * 0.7 + 0.23 * mottle(u, v) + rand(-0.09, 0.09)
        const radial = top ? Math.hypot(2 * u - 1, 2 * v - 1) : 0
        const light = top ? Math.pow(Math.min(1, radial), 6) * 22 : 0
        a[i] = 255 + 5 * haze
        a[i + 1] = (top ? 208 : 193) + 17 * haze + light
        a[i + 2] = (top ? 48 : 24) + 24 * haze + light * 2
        a[i + 3] = 255
      }
    c.putImageData(pixels, 0, 0)
    function oval(x, y, r, s, angle, color) {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, r, s, angle, 0, TAU)
      c.fill()
    }
    for (let i = 0; i < 1800; i++) {
      const r = rand(0.42, 1.6)
      oval(rand(0, w), rand(0, h), r * rand(1, 3.4), r, rand(0, TAU), i % 4 ? '#fffbd054' : '#d18b1440')
    }
    function bubble(x, y, r) {
      oval(x, y, r * 1.1, r * 1.1, 0, '#dc9e238f')
      oval(x, y, r, r, 0, '#fffad1')
      oval(x, y - 0.07 * r, r * 0.76, r * 0.76, 0, '#ffc43e')
      oval(x - 0.29 * r, y - 0.34 * r, r * 0.41, r * 0.25, -0.63, '#ffffff')
      oval(x + 0.25 * r, y + 0.48 * r, r * 0.46, r * 0.12, -0.41, '#ffffddb8')
    }
    if (top) {
      for (let i = 0; i < 59; i++) {
        const a = rand(0, TAU),
          r = rand(207, 251),
          size = rand(2.4, 8.2)
        for (let j = 0; j < rand(4, 19); j++) {
          const b = a + rand(-0.107, 0.107),
            dist = Math.min(250, r + rand(-7, 20))
          bubble(256 + dist * Math.cos(b), 256 + dist * Math.sin(b), j ? rand(1.3, 4.4) : size)
        }
      }
      for (let i = 0; i < 44; i++) {
        const b = rand(0, TAU),
          r = rand(40, 221)
        bubble(256 + r * Math.cos(b), 256 + r * Math.sin(b), rand(0.8, 3.5))
      }
    } else for (let i = 0; i < 92; i++) bubble(rand(0, w), rand(0, h), rand(0.6, 2.1))
  })
}
const cloudy = juiceMap(false),
  froth = juiceMap(true)
const n = normalView.normalize(),
  eye = positionViewDirection.normalize()
const grazing = float(1).sub(n.dot(eye).abs().clamp()).pow(3)
const flash = (x, c, w) => float(1).sub(smoothstep(float(w * 0.17), float(w), x.sub(c).abs()))
const pearl = vec3(1, 0.985, 0.85)
const softbox = flash(n.x, -0.52, 0.133)
  .mul(0.44)
  .add(flash(n.x, -0.38, 0.038).mul(0.56))
  .add(flash(n.x, 0.73, 0.1).mul(0.23))
function basic(color) {
  const m = new T.MeshBasicNodeMaterial()
  m.colorNode = color
  return m
}
export const glassWall = basic(vec3(0.88, 0.965, 1))
glassWall.transparent = true
glassWall.depthWrite = false
glassWall.opacityNode = grazing
  .mul(0.43)
  .add(0.032)
  .add(softbox.mul(0.65).mul(smoothstep(0.04, 0.24, uv().y)))
  .clamp(0, 0.74)

const dist = attribute('immersion', 'float')
const grain = texture(
  cloudy,
  uv()
    .mul(vec2(2, 1))
    .add(vec2(sin(time.mul(0.52)).mul(0.018), time.mul(-0.014))),
).rgb
const haze = mix(grain, vec3(1, 0.84, 0.15), grazing.mul(0.81).add(flash(dist, 0.01, 0.036).mul(0.52)))
export const bulk = basic(
  haze
    .mul(mix(vec3(1, 0.99, 0.98), vec3(0.84, 0.64, 0.36), smoothstep(0.025, 0.27, dist)))
    .add(softbox.mul(0.18))
    .add(vec3(0.105, 0.16, 0.045).mul(flash(uv().y, 0.089, 0.038))),
)
// Broad sky reflection, broken into shifting glints by the surface normals.
const radius = uv().sub(0.5).length().mul(2)
const swirl = sin(uv().y.mul(16).add(uv().x.mul(6)).add(time.mul(1.98))).mul(0.013)
const spec = flash(n.y.add(swirl), 0.91, 0.021)
  .mul(0.29)
  .add(flash(n.y.add(swirl), 0.81, 0.018).mul(0.17))
const base = texture(froth, uv()).rgb
const shine = spec
  .add(flash(radius, 0.978, 0.018).mul(0.55))
  .add(grazing.mul(0.35))
  .clamp()
export const surface = basic(mix(base, pearl, shine))
export const ribbon = basic(
  mix(
    vec3(1, 0.65, 0.044),
    pearl,
    flash(n.x, -0.46, 0.27)
      .mul(0.78)
      .add(flash(n.x, 0.58, 0.17).mul(0.34))
      .add(grazing.mul(0.74))
      .clamp(),
  ),
)
ribbon.side = T.DoubleSide
export const ice = mat(0xfffef1, {
  transparent: true,
  opacity: 0.69,
  roughness: 0.13,
  depthWrite: false,
  side: T.DoubleSide,
})
export function cupSurface(parent, y, r) {
  const top = mesh(parent, new T.CircleGeometry(1, 64), surface, 0, y, 0, false)
  top.rotation.x = -Math.PI / 2
  top.scale.set(r, r, 1)
  return top
}
