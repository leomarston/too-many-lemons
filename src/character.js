import { T, TAU, V, ease, canvas } from './core.js'
import {
  normalView,
  positionViewDirection,
  diffuseColor,
  output,
  vec3,
  vec4,
  mix,
  smoothstep,
} from 'three/tsl'
import { palette } from './coop/looks.js'
import { field, randomStream } from './surfaces.js'

// Only a bent joint casts a crease, and only on its inside. Use the
// bisector of the two bones to locate the fold in the resting mesh so
// its colour stays attached as the hand opens and closes.
function bends(digits) {
  const joints = []
  for (const line of digits) {
    for (let i = 2; i < line.length - 1; i++) {
      const [x, y, z, r] = line[i]
      const incoming = V(x, y, z)
        .sub(V(...line[i - 1]))
        .normalize()
      const outgoing = V(...line[i + 1])
        .sub(V(x, y, z))
        .normalize()
      const strength = ease((0.99 - incoming.dot(outgoing)) / 0.42)
      if (strength < 0.03 || r > 20) continue
      const along = outgoing.clone().add(incoming).normalize()
      const inward = outgoing.sub(incoming).normalize()
      joints.push({ x, y, z, r, along, inward, strength })
    }
  }
  return joints
}
const skin = new T.Color(0xffb688),
  blush = new T.Color(0xf77460),
  crease = new T.Color(0xb64941)
export function complexion(strokes, positions, ao) {
  const [, , wrist, palm] = strokes[0]
  const axis = V(...palm)
    .sub(V(...wrist))
    .normalize()
  const digits = strokes.filter((line) => line.length >= 5 && line.at(-1)[3] < 17)
  const tips = digits.map((line) => line.at(-1)),
    joints = bends(digits)
  const color = new T.Color(),
    data = new Float32Array(positions.length)
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] * 1000,
      y = positions[i + 1] * 1000,
      z = positions[i + 2] * 1000
    let warmth = 0
    for (const tip of tips) {
      const distance = (x - tip[0]) ** 2 + (y - tip[1]) ** 2 + (z - tip[2]) ** 2
      warmth = Math.max(warmth, 1 - distance / (tip[3] * 3.8) ** 2)
    }
    let fold = 0,
      knuckle = 0
    for (const j of joints) {
      const dx = x - j.x,
        dy = y - j.y,
        dz = z - j.z
      const d = (dx * dx + dy * dy + dz * dz) / (j.r * j.r)
      if (d > 2.35) continue
      const along = dx * j.along.x + dy * j.along.y + dz * j.along.z
      const side = (dx * j.inward.x + dy * j.inward.y + dz * j.inward.z) / j.r
      const local = j.strength * ease((2.35 - d) / 1.25)
      fold = Math.max(fold, local * ease((side + 0.18) / 0.94) * ease(1 - Math.abs(along) / 4))
      knuckle = Math.max(knuckle, local * ease(-side) * ease(1 - Math.abs(along) / 16))
    }
    const along = (x - wrist[0]) * axis.x + (y - wrist[1]) * axis.y + (z - wrist[2]) * axis.z
    const shade = ease((25 - along) / 49)
    color
      .copy(skin)
      .lerp(blush, 0.1 + 0.17 * ease(along / 105) + 0.32 * ease(warmth) + 0.19 * knuckle)
      .lerp(crease, 0.58 * ao[i / 3] + 0.24 * shade + 0.24 * fold)
      .toArray(data, i)
  }
  return new T.BufferAttribute(data, 3)
}

// The same three paint tones cross the wrist and cuff. Use actual scene
// light so the broad shadow shapes follow the sun, even during a squeeze.
// Leave continuous light in the mix to round the fingers between bands.
function painted(options, cloth = false) {
  const material = new T.MeshLambertNodeMaterial({ vertexColors: true, ...options })
  const light = output.r.div(diffuseColor.r.max(0.04))
  const sun = smoothstep(0.59, 0.76, light)
  const gold = cloth ? smoothstep(0.98, 1.125, light) : smoothstep(0.8, 1.28, light)
  const shade = cloth ? vec3(0.52, 0.38, 0.69) : vec3(0.64, 0.43, 0.55)
  const middle = mix(shade, vec3(0.93, 0.79, 0.76), sun)
  const tones = mix(middle, vec3(1.2, 1.16, 1.08), gold)
  const color = mix(output.rgb, diffuseColor.rgb.mul(tones), cloth ? 0.73 : 0.79)
  // A thin local-colour edge keeps the silhouette legible against the
  // white countertop, without a shiny rim or a separate outline mesh.
  const rim = smoothstep(0.09, 0.31, normalView.dot(positionViewDirection).abs()).oneMinus()
  const ink = cloth ? vec3(0.64, 0.48, 0.65) : vec3(0.76, 0.5, 0.5)
  material.outputNode = vec4(mix(color, color.mul(ink), rim), output.a)
  return material
}
export const handMat = painted({})

// A small tile of interlocking cotton loops. Mipmaps blend the yarn together
// at arm's length. Keep the pattern locked to the cloth as the wrist turns.
const cotton = canvas(256, 256, (ctx, w, h) => {
  const pixels = ctx.createImageData(w, h),
    noise = randomStream(7108),
    heather = field(19, 746)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = y / h,
        wale = Math.abs((x % 8) - 4)
      const loop = Math.cos((TAU * (y - 0.96 * wale)) / 8)
      const value = 244 + 6 * loop - 6 * Math.cos((TAU * x) / 4) + noise(-3, 3) + 5 * heather(u, v)
      const i = 4 * (y * w + x)
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value
      pixels.data[i + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
})
export const knit = painted({ map: cotton, side: T.DoubleSide }, true)

// Profile in millimetres, starting inside the cuff. Paired rows keep the
// contrast stripes crisp without a raised, reflective rim.
function sweatshirt({ arms, fold, stripe }) {
  // A touch of the seam colour in the stand red keeps the largest folds
  // from competing with the fruit when the arm is close to the camera.
  const wine = fold
  const scarlet = new T.Color(arms).lerp(new T.Color(wine), 0.23).getHex()
  const profile = [
    [0, 18, wine],
    [-1, 49, wine],
    [0, 54, scarlet],
    [3, 57, scarlet],
    [8, 58, scarlet],
    [8.5, 58, scarlet],
    [9, 58, stripe],
    [15, 58, stripe],
    [15.5, 58, scarlet],
    [20, 58, scarlet],
    [20.5, 58, stripe],
    [30, 58, stripe],
    [30.5, 58, scarlet],
    [36, 59, scarlet],
    [41, 58, scarlet],
    [44, 56, wine],
    [46, 57, wine],
    [49, 63, scarlet],
    [54, 68, scarlet],
    [61, 71, scarlet],
  ]
  for (let y = 65; y < 680; y += y < 195 ? 4 : y < 330 ? 8 : 22)
    profile.push([y, 66 + 0.092 * y, scarlet])
  // Continue the upper sleeve behind the near plane on long reaches.
  // Keep the cuff and rolled fabric at their original dimensions.
  for (const y of [715, 790, 880, 980, 1100]) profile.push([y, 128, scarlet])
  const segments = 144,
    rows = profile.length
  const g = new T.LatheGeometry(
    profile.map(([y, r]) => new T.Vector2(r, y)),
    segments,
  )
  const { position: p, uv } = g.attributes
  const colors = new Float32Array(3 * p.count),
    dye = new T.Color()
  const bell = (x, width) => Math.exp(-((x / width) ** 2))
  for (let i = 0; i <= segments; i++) {
    const u = i / segments,
      a = TAU * u
    const rib = Math.cos(24 * a)
    for (let k = 0; k < rows; k++) {
      const index = i * rows + k
      const [y, r, tint] = profile[k]
      const cuff = ease((47 - y) / 7),
        gather = ease((y - 45) / 23)
      const pleats = Math.sin(5 * a + y * 0.022) + 0.24 * Math.sin(9 * a - y * 0.033)
      // Stagger the folds around the forearm so they break up before
      // wrapping all the way around. Darken the fabric tucked beneath each roll.
      const tuck =
        bell(y - 84 - 14 * Math.sin(2 * a) - 9 * Math.cos(a), 9) * (0.58 + 0.42 * Math.cos(3 * a + 0.5))
      const diagonal = bell(y - 134 - 38 * Math.sin(a + 0.7), 13) * (0.5 - 0.5 * Math.cos(2 * a + 1))
      const elbow = bell(y - 237 - 55 * Math.cos(a - 1), 19) * (0.5 + 0.5 * Math.sin(2 * a))
      const valley = tuck + 0.92 * diagonal + 0.85 * elbow
      const roll = bell(y - 108 - 19 * Math.sin(a + 1), 24) * (0.55 + 0.45 * Math.sin(3 * a))
      const radius =
        r +
        cuff * 0.37 * rib +
        gather *
          (3.8 * pleats * bell(y - 61, 74) + 2.2 * Math.sin(a * 4 + y * 0.014) + 5 * roll - 8 * valley)
      const height = y + 1.8 * Math.sin(a * 2 + 0.36) + gather * 3 * Math.sin(a * 3)
      p.setXYZ(index, 0.001 * radius * Math.sin(a), 0.001 * height, 0.001 * radius * Math.cos(a))
      uv.setXY(index, u * 6, y / 62)
      dye
        .setHex(tint)
        .multiplyScalar(
          (1 + 0.092 * rib * cuff) * (1 - 0.32 * valley + 0.052 * pleats * gather * bell(y - 58, 90)),
        )
        .toArray(colors, index * 3)
    }
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  g.computeVertexNormals()
  const n = g.attributes.normal
  for (let k = 0; k < rows; k++) {
    const end = k + rows * segments
    const normal = V().fromBufferAttribute(n, k).add(V().fromBufferAttribute(n, end)).normalize()
    n.setXYZ(k, normal.x, normal.y, normal.z)
    n.setXYZ(end, normal.x, normal.y, normal.z)
  }
  return g
}
// Every pose and machine tool shares this buffer, including arms made
// before the wardrobe opens. Change only its vertex colors on confirmation.
export const sleeveGeometry = sweatshirt(palette(0, 0))
let currentSleeve = '0/0'
export function wearSleeves(style, shirt) {
  const key = style + '/' + shirt
  if (key === currentSleeve) return
  const next = sweatshirt(palette(style, shirt))
  const attr = sleeveGeometry.attributes.color
  attr.array.set(next.attributes.color.array)
  attr.needsUpdate = true
  next.dispose()
  currentSleeve = key
}
