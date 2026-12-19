import { printEye } from './pulp.js'
import { T, V, TAU, PI, group, ball, canvas, mesh, clamp, ring, box } from '../core.js'
import { uniforms, tints } from './looks.js'
import { loft, stroke, finish, bell, cutHair, accessories } from './tailor.js'

// Only the separate demo can override the shipped proportions.
const isDemo = typeof document !== 'undefined' && !!document.querySelector('meta[name="cast-demo"]')
const design = isDemo ? new URLSearchParams(location.search).get('look') : null
const designs = ['original', 'proportions', 'plus', 'sunday', 'pulp']
export function selectDesign(name) {
  return name === 'original' ? false : designs.includes(name) ? name : 'proportions'
}
// Only these designs change the face, clothes or behavior.
export const restyled = (look) => !!look && look !== 'proportions'
export const characterDesign = isDemo ? selectDesign(design) : 'proportions'
export const defaultAmount = 70
export function readAmount(query) {
  const n = query.get('amount')
  return n && Number.isFinite(+n) ? clamp(Math.round(+n), 0, 100) : defaultAmount
}
export const gameAmount = isDemo ? readAmount(new URLSearchParams(location.search)) : defaultAmount
const cast = [
  // The crew. Keep bare eyes and a clear hair silhouette with every starter look.
  {
    jaw: 0.94,
    width: 0.96,
    length: 0.97,
    tilt: 0.13,
    smile: 0.34,
    lid: 0.18,
    freckles: true,
    tuft: true,
  },
  {
    jaw: 1.11,
    width: 1.01,
    build: 1.06,
    height: 0.99,
    length: 0.91,
    tilt: -0.07,
    smile: 0.17,
    stache: true,
    lid: 0.35,
    nose: 28,
  },
  {
    jaw: 0.88,
    width: 0.936,
    height: 1.045,
    build: 0.95,
    tilt: -0.12,
    smile: 0.47,
    lid: 0.12,
    freckles: true,
    lashes: true,
    nose: 16,
  },
  {
    jaw: 1.01,
    width: 0.965,
    height: 0.95,
    length: 0.934,
    tilt: 0.18,
    smile: 0.27,
    lashes: true,
    lid: 0.28,
    hoops: true,
  },
]
// Repeat visitors have their own bone scale, expression and silhouette.
// Skin and team colour remain independent of the character's proportions.
const locals = [
  {
    jaw: 0.84,
    skin: 0xf9a467,
    width: 0.96,
    length: 0.96,
    smile: 0.54,
    tilt: 0.09,
    freckles: true,
    lashes: true,
    headphones: true,
    nose: 17,
  },
  {
    jaw: 1.16,
    skin: 0xb76039,
    build: 1.11,
    width: 0.99,
    length: 0.94,
    tilt: -0.1,
    stache: true,
    lid: 0.42,
    nose: 29,
    smile: 0.11,
  },
  {
    jaw: 0.86,
    skin: 0xf5b687,
    build: 0.95,
    width: 1.02,
    length: 0.91,
    lashes: true,
    lid: 0.16,
    smile: 0.52,
    hoops: true,
    old: true,
    bun: true,
  },
  {
    jaw: 0.8,
    skin: 0x8c4935,
    build: 0.97,
    width: 1.03,
    smile: 0.43,
    lashes: true,
    freckles: true,
    hoops: true,
    bows: true,
    nose: 21,
  },
  {
    jaw: 1.07,
    skin: 0xee966a,
    width: 0.95,
    length: 1.02,
    tilt: 0.04,
    smile: 0.23,
    goatee: true,
    nose: 26,
    build: 0.93,
  },
  {
    jaw: 0.93,
    skin: 0xc07c50,
    width: 1.02,
    length: 0.92,
    tilt: -0.09,
    lid: 0.04,
    smile: 0.44,
    freckles: true,
    nose: 18,
  },
  {
    jaw: 1.1,
    skin: 0x934d2b,
    build: 1.04,
    width: 0.99,
    tilt: 0.13,
    smile: 0.28,
    old: true,
    lid: 0.26,
    stache: true,
    goatee: true,
  },
  {
    jaw: 0.89,
    skin: 0xe59452,
    width: 0.94,
    length: 0.95,
    tilt: 0.25,
    smile: 0.06,
    lid: 0.42,
    beanie: true,
    build: 0.93,
  },
  {
    jaw: 0.81,
    skin: 0xeda877,
    lashes: true,
    tilt: 0.09,
    smile: 0.49,
    headphones: true,
    build: 0.93,
  },
  { jaw: 1.05, skin: 0x874836, tilt: 0.19, smile: 0.24, freckles: true, stache: true },
]
export function casting(style, id, design) {
  const spec = id < 0 ? cast[style] : locals[id]
  const role = {
    ...uniforms[style],
    width: 0.98,
    length: 0.98,
    depth: 0.94,
    build: 1,
    height: 1,
    lid: 0,
    tilt: 0,
    nose: 22,
    ...spec,
    id,
    player: id < 0,
    style,
  }
  role.classic = design === 'plus'
  if (role.classic) {
    // Keep the four original silhouettes. Vary head size independently of
    // the overall scale, especially for the tall, narrow ponytail character.
    role.width = [0.903, 0.954, 0.868, 0.916][style]
    role.length = [0.914, 0.87, 0.932, 0.897][style]
    role.depth = 0.907
    role.build = role.player ? [0.952, 1.045, 0.902, 0.955][style] : role.build * 0.954
    role.height = role.player ? [1, 0.961, 1.052, 0.949][style] : role.height
    role.tuft = false
    if (role.player) {
      role.smile = [0.21, 0.11, 0.34, 0.17][style]
      role.tilt = [0.166, -0.12, -0.143, 0.132][style]
    }
  }
  role.print = design === 'pulp'
  if (role.print) {
    role.build *= 0.91
    role.width *= 1.15
    role.height *= 1.014
    role.depth *= 1.06
    role.length *= 0.99
    role.jaw = role.jaw * 0.85 + 0.23
    role.nose *= 1.27
    role.smile *= 0.81
  }
  role.center = 74 + (role.length - 0.86) * 77
  role.shortSleeve = [1, 4, 5, 8].includes(id)
  return role
}

export function costume(pal) {
  const id = pal.role.id
  if (id < 0) return
  const palettes = [
    [0x097a87, 0x13ae9e, 0xffdc79],
    [0xffdf9f, 0xc54224, 0xffd28b],
    [0xffefcf, 0xb23f53, 0xffe4ac],
    [0x9c4486, 0xffb23b, 0x48274b],
    [0x184c51, 0x184c51, 0xf5ae63],
    [0xffad30, 0xf7c74e, 0x9d4c25],
    [0x284172, 0x287a87, 0xffd976],
    [0x496593, 0x283451, 0xc7e6fc],
    [0xf65135, 0xffdfa9, 0x235571],
    [0xd4463a, 0x80337b, 0xffcf42],
  ]
  ;[pal.body, pal.arms, pal.stripe] = palettes[id]
}

const ink = 0x321923
const paper = 0xfff9ef
const mix = T.MathUtils.lerp
let iris
function irisPaint() {
  if (!iris) {
    iris = canvas(256, 256, (c) => {
      c.fillStyle = '#fff7de'
      c.fillRect(0, 0, 256, 256)
      const g = c.createLinearGradient(128, 90, 128, 168)
      g.addColorStop(0, '#241423')
      g.addColorStop(0.62, '#291725')
      g.addColorStop(1, '#79371f')
      c.fillStyle = g
      c.beginPath()
      c.ellipse(128, 128, 29, 42, 0, 0, TAU)
      c.fill()
      c.fillStyle = '#fffdf4'
      c.beginPath()
      c.ellipse(118, 107, 7, 8, 0.3, 0, TAU)
      c.fill()
    })
    iris.wrapS = iris.wrapT = T.ClampToEdgeWrapping
  }
  return iris
}

// Curved strips sit just above the face. Separate rows give the eyelids
// inked edges while the iris stays put as the eyelids cross it.
function ribbon(parent, count, colors, map = null) {
  const stride = colors.length,
    num = (count + 1) * stride
  const xyz = new T.Float32BufferAttribute(new Float32Array(num * 3), 3)
  const uv = new T.Float32BufferAttribute(new Float32Array(num * 2), 2)
  const rgb = [],
    index = []
  const palette = colors.map((c) => new T.Color(c))
  for (let j = 0; j <= count; j++) {
    for (let k = 0; k < stride; k++) {
      const i = j * stride + k
      rgb.push(...palette[k].toArray())
      if (j && k) index.push(i - stride - 1, i - 1, i, i - stride - 1, i, i - stride)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', xyz)
  geo.setAttribute('uv', uv)
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(index)
  const normals = new T.Float32BufferAttribute(new Float32Array(num * 3), 3)
  for (let i = 0; i < num; i++) normals.setXYZ(i, 0, 0, 1)
  geo.setAttribute('normal', normals)
  const m = mesh(
    parent,
    geo,
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, map }),
    0,
    0,
    0,
    false,
  )
  m.receiveShadow = true
  m.frustumCulled = false
  return { xyz, uv, m }
}
function newEye(head, role, s, surface) {
  const { lashes, lid } = role
  const eye = group(head)
  const classic = role.classic
  const offset = classic ? 31 : role.old ? 30 : 27
  const eyeWidth = classic ? (role.old ? 22 : 24.5) : role.old ? 19 : role.stache ? 24 : 22
  const N = 28
  const lens = ribbon(
    eye,
    N,
    [0xae7256, 0xae7256, paper, 0xffffff, 0xffffff, 0xd6b39e, ink, ink],
    irisPaint(),
  )
  const lidLine = ribbon(eye, N, [ink, ink])
  const brow = group(head, s * 31, 31, 77)
  brow.rotation.y = s * 0.32
  const weight = role.old ? 6.8 : lashes ? 4.3 : classic ? 6.7 : 6
  const arch = stroke(
    brow,
    [
      [-s * 22, -1, 4, 0.3],
      [-s * 17, 0, 4, weight],
      [s * 2, 3, 3, weight * 0.95],
      [s * 14, 4, 1, weight * 0.7],
      [s * 25, -1, -3, 0.2],
    ],
    ink,
    0.65,
  )
  arch.material = arch.material.clone()
  const spans = Array.from({ length: N + 1 }, (_, i) => {
    const angle = PI * (i / N - 0.5)
    return [Math.sin(angle), Math.max(0.0001, Math.cos(angle))]
  })
  const heights = new Float32Array(8)
  function update(blink, dx, dy, alert, grin, sour) {
    const open = 1 - blink
    // Original+ keeps the horizontal, slightly skeptical upper lid.
    // Reveal more sclera from below and let the brow lead a raised eyelid.
    const top = classic
      ? 13.4 - 17 * lid + 6.2 * alert + s * role.tilt * 12
      : 16 - lid * 27 + alert * 3
    const lower = classic ? -23 + grin * 4 : -19 + grin * 3
    lens.m.visible = open > 0.01
    for (let i = 0; i <= N; i++) {
      const [u, c] = spans[i]
      const x = eyeWidth * u
      const closed = -6 + (u * u - 0.4) * (6 - 15 * sour)
      const a = mix(closed, lower * c, open)
      const lidHeight = classic
        ? Math.min(top - 2.7 * u ** 2, (top + 8) * c)
        : top * c ** (1 + lid * 2)
      const b = mix(closed, lidHeight, open)
      const height = Math.max(0.01, b - a)
      const px = x + s * offset,
        py = -1 + s * x * (lashes ? 0.084 : -0.052)
      const bulge = (classic ? 7.7 : 3.5) * c * open

      const line = (lashes ? 3.55 : 2.85) * Math.pow(c, 0.49)
      heights[0] = a - 1.15 * c
      heights[1] = a
      heights[2] = a
      heights[3] = a + height * 0.22
      heights[4] = a + height * 0.76
      heights[5] = b
      heights[6] = b
      heights[7] = b + line
      for (let k = 0; k < 8; k++) {
        const y = heights[k],
          idx = i * 8 + k
        const arc = 1 - (classic ? 0.00145 : 0.0018) * y * y
        lens.xyz.setXYZ(idx, px, py + y, surface(px, py + y) + 1.23 + bulge * arc)
        if (classic) lens.uv.setXY(idx, 0.5 + (x - dx + s * 2.35) / 74, 0.5 + (y - dy + 2.9) / 70)
        else lens.uv.setXY(idx, 0.5 + (x - dx + s * 1.65) / 80, 0.5 + (y - dy + 1.3) / 80)
      }
      const y = closed + py
      lidLine.xyz.setXYZ(i * 2, px, y - line * 0.56, surface(px, y - line * 0.56) + 1.6)
      lidLine.xyz.setXYZ(i * 2 + 1, px, y + line * 0.79, surface(px, y + line * 0.79) + 1.6)
    }
    lidLine.m.visible = open <= 0.01
    lidLine.xyz.needsUpdate = lens.xyz.needsUpdate = lens.uv.needsUpdate = true
  }
  return { update, arch, brow, s }
}

function grin(head, role, surface) {
  const N = 32
  const lip = ribbon(head, N, [
    ink,
    ink,
    0xe56351,
    0xf97460,
    0x5a1a22,
    ink,
    0xffebc9,
    0xfff8e5,
    ink,
    ink,
  ])
  const rows = new Float32Array(10)
  const lineY = role.stache ? -62 : role.print ? -52 : -55
  const samples = Array.from({ length: N + 1 }, (_, i) => [
    Math.sin(PI * (i / N - 0.5)),
    Math.sin((PI * i) / N),
  ])
  const contact = V()
  // Attach the straw to the moving lower face, including the narrower jaws.
  head.parent.userData.straw = contact
  return (smile, sip, sour, surprise) => {
    const purse = Math.max(sip, sour)
    const width = mix((role.print ? 17 : 23) + 10 * smile, 9, purse)
    const opening = 1.9 + Math.max(0, smile - 0.36) * 23 + 8 * surprise + 8 * purse
    const skew = role.tilt * 24 + 1.85
    for (let i = 0; i <= N; i++) {
      const [u, c] = samples[i],
        x = u * width + 3 * smile
      const corner =
        (9 * smile + 1 - 3 * sour) * u * u + skew * u * (1 - purse) + 2.4 * u * u * u * smile
      const y = lineY + corner + 3 * sip
      const bottom = y - opening * c * 0.61 - 1.4 * c
      const top = y + opening * c * 0.39 + 1.4 * c
      const tooth = clamp((smile - 0.36) * 3.2) * 0.48 * (1 - purse)
      const tongue = clamp((opening - 10) * 0.2) * 0.24 * (1 - purse)
      rows[0] = bottom
      rows[1] = rows[2] = bottom + Math.min(2, opening * 0.5) * c
      rows[3] = rows[4] = rows[2] + tongue * opening * c * c
      rows[8] = rows[7] = top - 2 * c
      rows[6] = rows[5] = rows[7] - tooth * opening * c * (1 + 0.31 * u)
      rows[9] = top
      for (let k = 0; k < 10; k++) {
        const h = rows[k]
        const z = surface(x, h) + 1.42 + purse * 1.25
        lip.xyz.setXYZ(i * 10 + k, x, h, z)
        if (i === N / 2 && k === 5)
          contact
            .set(x, y, z + 1)
            .multiply(head.scale)
            .add(head.position)
      }
    }
    lip.xyz.needsUpdate = true
  }
}

// Sample the front of the actual sculpt once. The face is symmetric, with
// monotonically increasing X across the front quarter of each horizontal ring.
// Dynamic lid and lip strips can now follow the skin in profile without raycasts.
function facialSurface(geometry, sides) {
  const v = geometry.attributes.position
  const depth = new Float32Array(90 * 146)
  let row = 0
  for (let y = 0; y < 146; y++) {
    const py = y - 97
    while (v.getY(row + sides) < py) row += sides
    const t = (py - v.getY(row)) / (v.getY(row + sides) - v.getY(row))
    for (const start of [row, row + sides]) {
      let i = start
      for (let x = 0; x < 90; x++) {
        while (v.getX(i + 1) < x && v.getX(i + 1) > v.getX(i)) i++
        const amount = clamp((x - v.getX(i)) / Math.max(0.001, v.getX(i + 1) - v.getX(i)))
        depth[y * 90 + x] += mix(v.getZ(i), v.getZ(i + 1), amount) * (start === row ? 1 - t : t)
      }
    }
  }
  return (px, py) => {
    const x = Math.min(Math.abs(px), 88),
      y = clamp(py + 97, 0, 144)
    const i = Math.floor(y) * 90 + Math.floor(x)
    return mix(mix(depth[i], depth[i + 1], x % 1), mix(depth[i + 90], depth[i + 91], x % 1), y % 1)
  }
}
function complexion(head, role) {
  const { jaw, skin, nose } = role
  const shell = group(head)
  // A soft temple transitions into angular cheeks, with a continuous nose.
  const skull = loft(
    shell,
    [
      [-102, 0, 0, 0, 29],
      [-99, 30 * jaw, 34, 0, 24],
      [-91, 49 * jaw, 54, 0, 16],
      [-75, 62 * jaw, 72, 0, 8],
      [-53, 73 + 43 * (jaw - 1), 80, 0, 5],
      [-34, 81 + 18 * (jaw - 1), 84, 0, 2],
      [-20, 83, 86, 0, 1],
      [4, 83, 88],
      [35, 80, 85],
      [62, 69, 73],
      [82, 45, 49],
      [92, 0],
    ],
    skin,
    {
      round: 0.94,
      segments: 72,
      focus: 0.59,
      steps: 6,
      warp: (p) => {
        if (p.z < 30) return
        const x = Math.abs(p.x),
          y = p.y
        const h = y + (role.print ? 21 : 24)
        const bridge =
          bell(h, h < 0 ? (role.print ? 13 : 9) : 19) *
          bell(x, (role.print ? 15 : 12) + 0.18 * nose)
        p.z += nose * bridge - 3 * bell(x - 29, 23) * bell(y, 19)
        p.z += 0.9 * bell(x - 48, 16) * bell(y + 29, 13)
      },
    },
  )
  const surface = facialSurface(skull.geometry, 72)
  // Hand-smooth the light across the cheek planes and the bridge.
  const { position, normal } = skull.geometry.attributes
  const n = V(),
    base = V()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i),
      z = position.getZ(i)
    n.fromBufferAttribute(normal, i)
    base.set(x, y * 0.74, z).normalize()
    n.lerp(base, 0.49 * clamp(z / 55)).normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  for (const s of [-1, 1]) {
    const ear = group(shell, s * 83, -19, -5)
    ear.rotation.z = -s * 0.28
    ball(ear, 0, 0, 0, 19, 24, 14, skin)
    ball(ear, 2 * s, 1, 7, 13, 16, 8, new T.Color(skin).multiplyScalar(0.61))
    ball(ear, -3 * s, -6, 12, 7, 10, 4, skin)
    if (role.freckles)
      for (const [x, y, r] of [
        [40, -29, 2.45],
        [53, -26, 2.8],
        [48, -36, 2.4],
        [61, -34, 1.8],
      ]) {
        ball(shell, s * x, y, surface(x, y) + 0.1, r, r, r, new T.Color(skin).multiplyScalar(0.4))
      }
    if (role.old) {
      for (const off of [0, 5])
        stroke(
          shell,
          [
            [s * 51, -15, 73, 0.2],
            [s * 58, -14 - off, 67, 1.15],
            [s * 66, -11 - off * 2, 57, 0.15],
          ],
          new T.Color(skin).multiplyScalar(0.5),
        )
    }
  }
  finish(shell)
  const { position: pos, color: rgb } = shell.children[0].geometry.attributes
  for (let i = 0; i < pos.count; i++) {
    const x = Math.abs(pos.getX(i)),
      y = pos.getY(i),
      z = pos.getZ(i)
    const front = clamp((z - 18) / 25)
    const blush =
      bell(x - 53, 21) * bell(y + 33, 18) * front * 0.74 +
      0.94 * bell(x, 17) * bell(y + 24, 12) * front
    const ao =
      1 -
      0.2 * bell(y - 54, 20) -
      0.23 * bell(x - 28, 26) * bell(y - 1, 23) * front -
      0.18 * bell(y + 94, 13)
    const stubble =
      role.stache || role.tuft || role.goatee
        ? clamp((x * 0.53 - y - 69) / 14) * clamp((z + 12) / 25) * 0.22
        : 0
    const tone = ao - stubble
    rgb.setXYZ(
      i,
      rgb.getX(i) * (tone + 0.105 * blush),
      rgb.getY(i) * (tone - 0.41 * blush),
      rgb.getZ(i) * (tone - 0.36 * blush + 0.29 * stubble),
    )
  }
  return surface
}

function signature(head, r) {
  const detail = group(head),
    facial = group(head)
  if (r.stache)
    for (const s of [-1, 1]) {
      stroke(
        facial,
        [
          [0, -40, 86, 5],
          [s * 12, -39, 88, 11],
          [s * 27, -43, 84, 10],
          [s * 42, -46, 76, 6],
          [s * 53, -41, 66, 0.1],
        ],
        0xffffff,
        0.96,
      )
    }
  if (r.goatee) {
    loft(
      facial,
      [
        [-115, 0, 0, 0, 50],
        [-108, 14, 9, 0, 55],
        [-94, 26, 14, 0, 61],
        [-80, 25, 10, 0, 71],
        [-74, 13, 6, 0, 74],
        [-73, 0, 0, 0, 72],
      ],
      0xffffff,
    )
  }
  if (r.bun) {
    ball(facial, 0, 106, -76, 66, 59, 57, 0xffffff)
    ball(detail, 0, 95, -39, 58, 12, 59, 0xb4374c)
  }
  if (r.beanie) {
    loft(
      detail,
      [
        [36, 98, 99],
        [58, 100, 101],
        [90, 92, 96, 5, -2],
        [123, 71, 65, 17, -12],
        [139, 35, 34, 22, -23],
        [141, 0, 0, 24, -23],
      ],
      0xcf4521,
    )
    loft(
      detail,
      [
        [32, 90, 90],
        [33, 102, 103],
        [38, 105, 106],
        [62, 103, 105],
        [66, 97, 98],
      ],
      0xfb6b2e,
    )
    box(detail, 39, 48, 98, 25, 24, 4, 0xffe3a7, 2).rotation.y = 0.37
  }
  for (const s of [-1, 1]) {
    if (r.hoops) {
      ring(detail, s * 90, -48, 8, 13.5, 2.9, 0xffc33f).rotation.set(0, s * 0.52, 0)
      ball(detail, s * 90, -35, 9, 4, 4, 4, 0xffed9e)
    }
    if (r.bows) {
      ball(detail, s * 84, 52, 21, 23, 21, 21, 0xff9844)
      for (const j of [-1, 1])
        ball(detail, s * 83 + j * 17, 53 + j * s * 8, 30, 21, 15, 9, 0xffb52f).rotation.z = j * 0.34
    }
    if (r.headphones) {
      for (const [x, radius, c] of [
        [95, 37, 0x242337],
        [105, 33, 0xffb92d],
        [113, 25, 0xffe582],
        [118, 16, 0xe74917],
      ]) {
        ball(detail, x * s, -13, -6, 12, radius, radius * 0.96, c)
      }
    }
  }
  if (r.headphones)
    stroke(
      detail,
      [
        [-101, -9, -6, 7],
        [-97, 59, -6, 8],
        [-59, 107, -5, 8],
        [0, 120, -4, 8],
        [59, 107, -5, 8],
        [97, 59, -6, 8],
        [101, -9, -6, 7],
      ],
      0x252436,
      1.55,
    )
  finish(detail)
  finish(facial)
  return facial
}

export function portrait(head, role, originalGeometry) {
  const surface = originalGeometry ? facialSurface(originalGeometry, 104) : complexion(head, role)
  const eye = role.print ? printEye : newEye
  const eyes = [eye(head, role, -1, surface), eye(head, role, 1, surface)]
  const mouth = grin(head, role, surface)
  const trim = signature(head, role)
  const haircuts = new Map()
  const glasses = accessories(
    head,
    role.id === 1 ? 0xb52823 : role.id === 5 ? 0x667d35 : role.dye,
    true,
  )
  let current
  return {
    dress(gear) {
      if (!haircuts.has(gear.hair)) {
        const locks = cutHair(head, gear.hair)
        const [, crown] = locks
        // Keep strong specular-looking ribbons of colour in dark hair in shade.
        for (const g of locks)
          for (const part of g.children) {
            const { position: p, color: c } = part.geometry.attributes
            for (let i = 0; i < p.count; i++) {
              const y = p.getY(i),
                x = p.getX(i)
              const v = 0.89 + 0.28 * clamp(y / 104) + 0.27 * bell(y - 82 + 0.22 * x, 9)
              c.setXYZ(i, c.getX(i) * v, c.getY(i) * v, c.getZ(i) * v)
            }
          }
        if (role.tuft && gear.hair === 0) {
          stroke(
            crown,
            [
              [-18, 95, 34, 12],
              [-27, 122, 33, 10],
              [-50, 143, 25, 6],
              [-71, 138, 21, 0.1],
            ],
            0xffffff,
          )
          stroke(
            crown,
            [
              [-32, 98, 42, 16],
              [-54, 115, 45, 10],
              [-81, 121, 34, 5],
              [-93, 132, 29, 0.1],
            ],
            0xf8f8f8,
          )
          finish(crown)
        }
        haircuts.set(gear.hair, locks)
      }
      current = haircuts.get(gear.hair)
      for (const locks of haircuts.values()) for (const g of locks) g.visible = locks === current
      const [base, crown] = current
      const bare = gear.hat === 3 && !role.beanie
      const tint = tints[gear.tint][1]
      const tone = new T.Color(tint)
      if (gear.tint === 1) tone.setHex(0x38212b)
      for (const g of current) for (const m of g.children) m.material.color.copy(tone)
      for (const { arch } of eyes) arch.material.color.copy(tone).lerp(new T.Color(0x241327), 0.61)
      for (const m of trim.children)
        m.material.color.copy(tone).multiplyScalar(role.old ? 1.06 : 0.68)
      crown.visible = bare || gear.hat === 0
      crown.position.y = bare ? 5 : gear.hair === 1 ? 35 : 19
      crown.scale.setScalar(bare ? 1 : gear.hair === 1 ? 0.81 : 0.93)
      base.scale.set(bare ? 1 : 0.94, bare ? 1 : 0.83, bare ? 1 : 0.91)
      glasses(gear)
    },
    gaze(t, check, run, blink, wave, impact, sour = 0, sip = 0) {
      const smile =
        clamp(role.smile + wave * 0.51 - run * 0.22 + check * 0.11) * (1 - sour) * (1 - sip)
      const alert = check + 0.48 * wave + 0.33 * run
      const dart = Math.tanh(7 * Math.sin(t * 1.51 + 0.5 * role.id))
      const glance = role.classic
        ? (dart * 3.15 + check * 5) * (1 - sip)
        : dart * 2.24 * (1 - sip) + check * 4
      for (const { update, brow, s } of eyes) {
        const squeeze = role.old && s > 0 ? blink - 0.48 * sour : blink
        update(squeeze, glance, -4.6 * check + 0.86 * run - sip * 4.4, alert, smile, sour)
        brow.rotation.z = role.tilt + s * (check * 0.14 + run * 0.19 + 0.21 * sour)
        brow.position.y =
          (role.classic ? 28.5 : 27) -
          role.lid * 12 +
          s * (3.1 + role.tilt * 6) +
          Math.sin(t * 2) * 1.6 +
          check * (s > 0 ? 7 : -2) -
          blink * 4 -
          sour * 6 +
          wave * (s > 0 ? 8 : 2)
      }
      mouth(smile, sip, sour, run * 0.6)
      const [, crown, tails] = current
      crown.rotation.x = 0.044 * impact
      if (tails) {
        tails.rotation.x = 0.109 * impact + 0.017 * Math.sin(t * 3)
        tails.rotation.y = 0.068 * Math.sin(t * 3.2) * wave
      }
    },
  }
}
