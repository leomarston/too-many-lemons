// Garment topology in the rig's bind pose. The shirt and sleeves have
// different materials. Their shared edges must match in position, normal
// and skin weights even while the upper arm is rotating.
import { T, V, PI, TAU, group, mesh, cyl, box, tube, clamp, ease } from '../core.js'
import { loft, finish, bell } from './tailor.js'
import { proportions } from './motion.js'

const mix = T.MathUtils.lerp
const { upperLength, foreLength } = proportions
const columns = 58,
  steps = 6,
  first = 8 * steps,
  last = 12 * steps
const sides = (last - first) * 2

// Split each side of the torso into a front and a back edge. Spread the
// edges into oval armholes between the underarm and the collar.
export function shirtPanel(p, rows, color) {
  const panel = loft(p, rows, color, {
    segments: columns,
    steps,
    warp(v, a, t) {
      const j = Math.round((a * columns) / TAU)
      const row = Math.round(t * (rows.length - 1) * steps)
      const gap =
        row > first && row < last
          ? 0.82 * Math.sqrt(1 - (((row - first) / (last - first)) * 2 - 1) ** 2)
          : 0
      const forward = j <= 14 || j >= 44
      const f = forward ? (j <= 14 ? j : j - columns) / 14 : (29 - j) / 14
      const angle = f * (PI / 2 - gap)
      const x = Math.abs(Math.sin(a)) < 0.0001 ? 0 : (v.x / Math.sin(a)) * Math.sin(angle)
      const z = (v.z / Math.cos(a)) * Math.cos(angle) * (forward ? 1 : -1)
      a = forward ? angle : PI - angle
      v.x = x
      v.z = z
      v.y -= 14 * Math.max(0, Math.cos(a)) ** 2 * clamp((v.y - 208) / 22)
      v.y += 5 * Math.sin(a) ** 2 * bell(v.y, 38)
      v.z +=
        Math.cos(a) *
        (3 * Math.sin(0.17 * v.y + 0.067 * x) + 2 * Math.sin(0.1 * x + 0.066 * v.y)) *
        bell(v.y - 28, 30)
    },
  })
  const g = panel.geometry
  const indices = []
  for (let i = 0; i < (rows.length - 1) * steps; i++) {
    for (let j = 0; j < columns; j++) {
      if (j === 14 || j === 43) continue
      const a = i * columns + j,
        b = i * columns + ((j + 1) % columns)
      indices.push(a, b, a + columns, b, b + columns, a + columns)
    }
  }
  g.setIndex(indices)
  return panel
}

const yShoulder = 181,
  xShoulder = 89
function armhole(side, j) {
  const front = side > 0 ? 14 : 44
  const back = front + side
  const k = (sides / 4 + j * side + sides) % sides
  return (first + Math.min(k, sides - k)) * columns + (k <= sides / 2 ? front : back)
}

function average(n, i, m, j) {
  const normal = V().fromBufferAttribute(n, i).add(V().fromBufferAttribute(m, j)).normalize()
  n.setXYZ(i, normal.x, normal.y, normal.z)
  m.setXYZ(j, normal.x, normal.y, normal.z)
}

export function finishShirt(g) {
  g.computeVertexNormals()
  const { normal } = g.attributes
  for (let i = 0; i <= 13 * steps; i++) {
    if (i > first && i < last) continue
    for (const j of [14, 43]) average(normal, i * columns + j, normal, i * columns + j + 1)
  }
}

// One surface from the wrist through the elbow to the armhole. The outer
// shoulder rolls over the arm, while the inner edge ends in the armpit.
export function sleeve(upper, shirt, { arms, stripe, shirt: kind, role }) {
  const batch = group(upper),
    side = Math.sign(upper.position.x)
  const { position: body, normal: bodyNormal } = shirt.attributes
  const points = [],
    indices = [],
    blend = []
  const short = role?.shortSleeve
  const wrist = -upperLength - foreLength
  const rows = [
    [wrist - 2, 0],
    [wrist, 20],
    [wrist + 2, 22],
    [wrist + 26, 22],
    [wrist + 29, 21],
    [wrist + 32, 25],
    [wrist + 39, 27],
    [-192, 28],
    [-169, 29],
    [-150, 30],
    [-139, 30.5],
    [-130, 31],
    [-120, 31],
    [-105, 30.5],
    [-80, 30],
    [-60, 31],
  ]
  const start = short
    ? [
        [-131, 0],
        [-129, 32],
        [-126, 33],
        [-114, 33],
        [-84, 31],
        [-60, 31],
      ]
    : rows
  const profile = new T.CatmullRomCurve3(
    start.map(([y, r]) => V(r, y, 0)),
    false,
    'catmullrom',
    0.32,
  )
  const levels = (start.length - 1) * 2
  for (let i = 0; i <= levels; i++) {
    const { x: radius, y } = profile.getPoint(i / levels)
    for (let j = 0; j < sides; j++) {
      const a = (TAU * j) / sides
      const crease = short ? 0 : bell(y + 196, 16) * Math.sin(a * 2 + y * 0.11)
      const r = radius + 0.94 * crease
      points.push(r * Math.sin(a), y + 1.8 * crease, r * Math.cos(a))
      blend.push(1)
    }
  }
  const capSteps = 12
  for (let k = 1; k <= capSteps; k++) {
    const u = k / capSteps
    for (let j = 0; j < sides; j++) {
      const a = (TAU * j) / sides,
        out = side * Math.sin(a),
        front = Math.cos(a)
      const idx = armhole(side, j)
      const edge = V().fromBufferAttribute(body, idx)
      edge.x -= side * xShoulder
      edge.y -= yShoulder
      // Cubic cross sections turn the sleeve into the shoulder without a
      // round end cap. The final row uses the shirt's exact edge positions.
      const over = Math.max(0, out)
      const q = 1 - u,
        p0 = q ** 3,
        p1 = 3 * q * q * u,
        p2 = 3 * q * u * u,
        p3 = u ** 3
      const x =
        p0 * 31 * out + p1 * 33 * out + p2 * (edge.x * side + 17 + over * 33) + p3 * side * edge.x
      const y = -60 * p0 + p1 * (-25 + 27 * out) + p2 * (edge.y - 4 - 8 * over) + p3 * edge.y
      const z = (31 * p0 + 34 * p1 + 39 * p2) * front + p3 * edge.z
      points.push(side * x, y, z)
      blend.push(1 - ease(u))
    }
  }
  for (let i = 0; i < levels + capSteps; i++) {
    for (let j = 0; j < sides; j++) {
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides)
      indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  for (let j = 0; j < sides; j++) {
    const idx = armhole(side, j),
      n = (levels + capSteps) * sides + j
    average(bodyNormal, idx, g.attributes.normal, n)
    const row = Math.floor(idx / columns)
    if (row === first || row === last) bodyNormal.copyAt(idx + side, bodyNormal, idx)
  }
  mesh(batch, g, arms)
  if (short) {
    cyl(batch, 0, -120, 0, 33.4, 33.5, 13, stripe)
    loft(
      batch,
      [
        [-248, 0],
        [-244, 19],
        [-219, 21],
        [-182, 24],
        [-151, 28],
        [-121, 26],
        [-98, 0],
      ],
      role.skin,
    )
    if (role.id === 8 || role.id === 1) {
      cyl(batch, 0, -224, 0, 23, 23, 17, role.id === 8 ? stripe : 0x342736)
      if (role.id === 1) box(batch, 0, -224, 22, 17, 18, 7, 0xe6ac54, 2)
    }
  } else {
    for (const y of [wrist + 9, wrist + 20]) cyl(batch, 0, y, 0, 22.35, 22.35, 4, stripe, 32)
    if (role?.player && (kind < 3 || kind === 4))
      for (const y of [-63, -79]) cyl(batch, 0, y, 0, 31.6, 31.6, 9, stripe)
  }
  finish(batch)
  return { batch, blend, seam: levels * sides, capSteps }
}

// Each leg opens out into half of the seat. Above the inseam both panels
// terminate at x=0, where they follow the pelvis with identical normals.
export function denimPanel(parent, side, color) {
  const rings = [
    // height relative to hip, half-width, depth, front/back spread at center
    [-275, 0, 0],
    [-270, 30, 35],
    [-248, 31, 35],
    [-230, 33, 37],
    [-215, 32, 36],
    [-193, 34, 38],
    [-165, 33, 36],
    [-148, 34, 37],
    [-132, 35, 38],
    [-113, 35, 39],
    [-92, 37, 43],
    [-66, 39, 46],
    [-47, 38, 49],
    [-31, 39, 50],
    [-23, 40, 51, 0],
    [-21, 40, 51, 17],
    [-15, 40, 52, 33],
    [-3, 40, 53, 46],
    [13, 39, 54, 53],
    [29, 38, 54, 54],
    [43, 37, 51, 51],
    [55, 36, 47, 47],
  ]
  const segments = 24,
    stride = segments + 1
  const positions = [],
    index = [],
    edges = []
  for (const front of [1, -1]) {
    const start = positions.length / 3
    for (let i = 0; i < rings.length; i++) {
      const [y, width, depth, spread = 0] = rings[i]
      for (let j = 0; j <= segments; j++) {
        const u = j / segments,
          a = u * PI
        const waist = ease((y + 27) / 56)
        const x = mix(-width * Math.cos(a), width * 2 * Math.sin(a / 2) - 40, waist)
        const z = mix(
          depth * Math.sin(a) + spread * (1 - Math.sin(a)) * (u < 0.5 ? 1 : 0),
          depth * Math.cos(a / 2),
          waist,
        )
        const fold = bell(y + 205, 33) * Math.sin(y * 0.15 + 3 * a * front)
        const crease = bell(y + 124, 21) * Math.sin(0.16 * y + Math.cos(a) * 2)
        if (j === 0 && i >= 14) {
          edges.push(positions.length / 3)
          positions.push(-side * 40, y, front * mix(spread, depth, waist))
        } else {
          positions.push(
            side * (x - Math.cos(a) * fold * 1.1),
            y + 3 * Math.sin(a * 2) * bell(y + 204, 36),
            front * (z + Math.sin(a) * (1.2 * fold + 1.55 * crease)),
          )
        }
        if (i && j) {
          const v = start + i * stride + j
          const b = v - stride
          if (front * side > 0) index.push(b - 1, b, v - 1, v - 1, b, v)
          else index.push(b, b - 1, v - 1, b, v - 1, v)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  const normals = g.attributes.normal
  for (let i = 0; i < rings.length; i++) {
    const at = i * stride,
      opposite = at + rings.length * stride
    average(normals, at + segments, normals, opposite + segments)
    if (i <= 14) average(normals, at, normals, opposite)
  }
  for (const i of edges) {
    const n = V(0, normals.getY(i), normals.getZ(i)).normalize()
    normals.setXYZ(i, 0, n.y, n.z)
  }
  mesh(parent, g, color)
  // Follow the actual denim rows, including the curve around the seat.
  const stitch = (back, path) => {
    const points = path.map(([row, column]) => {
      const index = ((back ? rings.length : 0) + row) * stride + column
      return V()
        .fromBufferAttribute(g.attributes.position, index)
        .addScaledVector(V().fromBufferAttribute(normals, index), 0.55)
        .toArray()
    })
    tube(parent, points, 0.95, 0x937757)
  }
  stitch(false, [
    [19, 11],
    [18, 12],
    [17, 14],
    [16, 17],
    [16, 20],
    [17, 23],
  ])
  stitch(true, [
    [18, 5],
    [17, 6],
    [16, 7],
    [14, 8],
    [13, 9],
    [13, 12],
    [14, 16],
    [16, 17],
    [17, 17],
    [18, 16],
  ])
}

// At full reach the inside of the shoulder folds over itself with ordinary
// linear skinning. Fit a corrective shape once in the raised pose and map
// it back through the blended shoulder transform. Only the weight animates.
export function raisedSleeve({ batch, seam, capSteps }, side) {
  const part = batch.children[0],
    g = part.geometry
  const { position, normal, skinWeight } = g.attributes
  const target = position.clone(),
    shade = normal.clone()
  const raised = g.clone()
  const world = raised.attributes.position
  const angle = 2,
    cos = Math.cos(angle),
    sin = Math.sin(angle)
  const dx = Math.cos(0.26) * 65 + Math.sin(0.26) * 10 - 65
  const dy = Math.sin(0.26) * 65 - Math.cos(0.26) * 10 + 10
  function transform(i) {
    const a = skinWeight.getZ(i),
      b = skinWeight.getW(i)
    const c = 1 - a - b + a * cos + b * Math.cos(0.42 * angle)
    const s = a * sin + b * Math.sin(0.42 * angle)
    return { c, s, x: dx * (a + b) + 15 * b, y: dy * (a + b) + 17 * b }
  }
  for (let j = 0; j < sides; j++) {
    const first = seam + j,
      last = first + capSteps * sides
    const x = side * position.getX(first),
      y = position.getY(first)
    const x0 = cos * x - sin * y + dx,
      y0 = sin * x + cos * y + dy
    const x1 = position.getX(last) * side,
      y1 = position.getY(last)
    for (let k = 0; k <= capSteps; k++) {
      const i = first + k * sides
      const u = k / capSteps,
        v = 1 - u
      const px = mix(x0, x1, u)
      const inner = 0.5 - x / 62
      // Raise the inner fold toward the armpit, tapering at both ends.
      const py =
        mix(y0, y1, ease(u)) +
        3 * v * v * u * 28 * cos -
        3 * v * u * u * 5 +
        22 * inner * (u / 0.75) ** 3 * (v / 0.25)
      const t = transform(i)
      const det = t.c * t.c + t.s * t.s
      world.setXYZ(i, side * px, py, position.getZ(i))
      if (k === 0 || k === capSteps) continue
      target.setX(i, (side * ((px - t.x) * t.c + (py - t.y) * t.s)) / det)
      target.setY(i, (-(px - t.x) * t.s + (py - t.y) * t.c) / det)
    }
  }
  raised.computeVertexNormals()
  const n = raised.attributes.normal
  for (let i = seam + sides; i < seam + capSteps * sides; i++) {
    const t = transform(i),
      x = side * n.getX(i),
      y = n.getY(i)
    const d = t.c * t.c + t.s * t.s
    const dir = V(side * (t.c * x + t.s * y), t.c * y - t.s * x, n.getZ(i) * d).normalize()
    shade.setXYZ(i, dir.x, dir.y, dir.z)
  }
  g.morphAttributes.position = [target]
  g.morphAttributes.normal = [shade]
  part.updateMorphTargets()
  raised.dispose()
}
