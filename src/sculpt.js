import { T, V, PI, clamp, ease, mesh, group } from './core.js'

import { handMat, complexion, knit, sleeveGeometry } from './character.js'

// Preserve the straight lengths between joints. Bevel only a few mm on
// either side of a bend, leaving the pad fixed at the end of the finger.
function jointPath(line) {
  const path = [line[0]]
  for (let i = 1; i < line.length - 1; i++) {
    const pivot = line[i]
    for (const neighbour of [line[i - 1], line[i + 1]]) {
      const length = Math.hypot(...neighbour.slice(0, 3).map((v, k) => v - pivot[k]))
      const fraction = Math.min(0.18, 5 / length)
      path.push(pivot.map((v, k) => v + (neighbour[k] - v) * fraction))
    }
  }
  path.push(line.at(-1))
  return path
}

// Use the same neighbours to smooth the surface and soften the lighting
// normals. This runs at pose construction, never during the animation.
function soften(values, indices, passes) {
  const sums = new Float32Array(values.length)
  const weight = new Float32Array(values.length / 3)
  for (const index of indices) weight[index]++
  for (let i = 0; i < weight.length; i++) weight[i] = 0.54 / Math.max(1, weight[i])
  for (let pass = 0; pass < passes; pass++) {
    sums.fill(0)
    for (let j = 0; j < indices.length; j += 3) {
      const a = indices[j] * 3,
        b = indices[j + 1] * 3,
        c = indices[j + 2] * 3
      for (let k = 0; k < 3; k++) {
        sums[a + k] += values[b + k]
        sums[b + k] += values[c + k]
        sums[c + k] += values[a + k]
      }
    }
    for (let i = 0; i < values.length; i++) values[i] = values[i] * 0.46 + sums[i] * weight[(i / 3) | 0]
  }
}
function roundNormals(geometry) {
  geometry.computeVertexNormals()
  soften(geometry.attributes.normal.array, geometry.index.array, 7)
  geometry.normalizeNormals()
}

// Sample each stroke into a distance field in mm. A finger is one curved
// sweep. Blend it into the hand just once, so adjacent segments don't
// add a bump at every joint.
function sculpt(strokes, step = 2.6) {
  strokes = strokes.map(([soft, ...points]) => [
    soft,
    ...points.map(([x, y, z, r]) => [x, y, z, r + 1.95 * ease((22 - r) / 10)]),
  ])
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const [soft, ...line] of strokes)
    for (const p of line)
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], p[k] - p[3] - soft - 8)
        hi[k] = Math.max(hi[k], p[k] + p[3] + soft + 8)
      }
  const [X, Y, Z] = hi.map((v, k) => Math.ceil((v - lo[k]) / step) + 1)
  const D = [1, X, X * Y],
    count = X * Y * Z,
    field = new Float32Array(count).fill(90)
  const sweep = new Float32Array(count).fill(Infinity)
  const touched = new Uint32Array(count)
  for (const [soft, ...points] of strokes) {
    const line = points.length >= 4 ? jointPath(points) : points
    let used = 0
    for (let m = 1; m < line.length; m++) {
      const a = line[m - 1],
        b = line[m],
        r = Math.max(a[3], b[3]) + soft + 6
      const min = lo.map((v, k) => Math.max(0, Math.floor((Math.min(a[k], b[k]) - r - v) / step)))
      const max = lo.map((v, k) => Math.ceil((Math.max(a[k], b[k]) + r - v) / step))
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        dr = b[3] - a[3],
        lengthSq = Math.max(0.01, dx * dx + dy * dy + dz * dz),
        len = 1 / lengthSq,
        slope = dr / Math.sqrt(Math.max(0.01, lengthSq - dr * dr))
      for (let z = min[2]; z <= Math.min(Z - 1, max[2]); z++)
        for (let y = min[1]; y <= Math.min(Y - 1, max[1]); y++)
          for (let x = min[0]; x <= Math.min(X - 1, max[0]); x++) {
            const u = lo[0] + x * step - a[0],
              v = lo[1] + y * step - a[1],
              w = lo[2] + z * step - a[2]
            const f = (z * Y + y) * X + x
            // Closest point on a tapered segment includes the change in
            // radius, so the surface meets the rounded cap tangentially.
            const dot = u * dx + v * dy + w * dz
            const radialSq = Math.max(0, u * u + v * v + w * w - dot * dot * len)
            const t = clamp(dot * len + Math.sqrt(radialSq * len) * slope)
            const dist =
              Math.sqrt((u - t * dx) ** 2 + (v - t * dy) ** 2 + (w - t * dz) ** 2) - a[3] - t * dr
            if (dist >= sweep[f] || dist > soft + 10) continue
            if (sweep[f] === Infinity) touched[used++] = f
            sweep[f] = dist
          }
    }
    for (let i = 0; i < used; i++) {
      const f = touched[i],
        dist = sweep[f]
      const overlap = Math.max(0, soft - Math.abs(field[f] - dist))
      field[f] = Math.min(dist, field[f]) - (0.25 * overlap * overlap) / soft
      sweep[f] = Infinity
    }
  }
  const verts = [],
    indices = [],
    ao = [],
    lookup = new Int32Array(count),
    stride = [0, 1, X, X + 1, D[2], D[2] + 1, D[2] + X, D[2] + X + 1]
  for (let z = 1; z < Z - 1; z++)
    for (let y = 1; y < Y - 1; y++)
      for (let x = 1; x < X - 1; x++) {
        const f = (z * Y + y) * X + x,
          neg = field[f] < 0
        if (Math.abs(field[f]) > 2.1 * step) continue
        let cx = 0,
          cy = 0,
          cz = 0,
          n = 0
        for (let a = 0; a < 3; a++)
          for (let j = 0; j < 8; j++) {
            if (j & (1 << a)) continue
            const q = f + stride[j],
              u = field[q],
              v = field[q + D[a]]
            if (u < 0 === v < 0) continue
            const w = u / (u - v)
            cx += (j & 1) + (a === 0 ? w : 0)
            cy += ((j >> 1) & 1) + (a === 1 ? w : 0)
            cz += (j >> 2) + (a === 2 ? w : 0)
            n++
          }
        if (n === 0) continue
        lookup[f] = verts.length / 3
        verts.push(
          (lo[0] + (x + cx / n) * step) * 0.001,
          (lo[1] + (y + cy / n) * step) * 0.001,
          (lo[2] + (z + cz / n) * step) * 0.001,
        )
        let occ = 0
        for (let j = 0; j < 3; j++) {
          const s = 5 * D[j]
          if (f - s < 0 || f + s >= count) continue
          occ += clamp(0.54 - (field[f + s] + field[f - s] - 2 * field[f]) / (step * 10)) - 0.54
        }
        ao.push(clamp(occ * 1.16))
        for (let a = 0; a < 3; a++) {
          if (field[f + D[a]] < 0 === neg) continue
          let u = D[(a + 1) % 3],
            v = D[(a + 2) % 3]
          if (!neg) {
            let t = u
            u = v
            v = t
          }
          const i = lookup[f],
            j = lookup[f - u],
            k = lookup[f - u - v],
            l = lookup[f - v]
          indices.push(i, j, k, i, k, l)
        }
      }
  const p = new Float32Array(verts)
  soften(p, indices, 10)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(p, 3))
  geo.setAttribute('color', complexion(strokes, p, ao))
  geo.setIndex(indices)
  roundNormals(geo)
  return geo
}
function holdingPose() {
  const strokes = [
    [13, [187, -113, 146, 48], [140, -79, 86, 41], [112, -57, 44, 36]],
    [16, [118, -55, 37, 35], [87, -50, 5, 39], [70, -53, -23, 31]],
    [12, [110, -30, 26, 32], [111, 2, -9, 26], [94, 14, -38, 21]],
    [9, [110, -28, 13, 32], [93, -26, -38, 25]],
    [11, [85, -37, 45, 26], [105, -27, 27, 31]],
    [
      6,
      [99, 12, -29, 19],
      [69, 29, -58, 15],
      [21, 35, -72, 14],
      [-19, 37, -68, 13],
      [-40, 39, -54, 11.5],
    ],
    [5, [103, -10, -32, 18], [58, -1, -71, 15], [6, 1, -85, 14], [-39, 3, -73, 13], [-62, 8, -54, 12]],
    [
      5,
      [96, -34, -31, 18],
      [51, -32, -66, 15],
      [4, -32, -77, 13],
      [-36, -29, -67, 12],
      [-62, -29, -46, 11],
    ],
    [
      5,
      [81, -55, -18, 17],
      [42, -62, -40, 13],
      [4, -65, -52, 12],
      [-36, -63, -40, 11],
      [-55, -55, -21, 10.5],
    ],
    [12, [88, -52, 11, 27], [60, -60, 0, 21]],
    [15, [110, -40, 40, 33], [94, -29, 58, 25], [78, -21, 69, 21]],
    [6, [82, -24, 66, 21], [55, -10, 78, 17], [39, 3, 86, 15], [16, 4, 86, 13.9]],
  ]
  const g = sculpt(strokes)
  const p = g.attributes.position,
    morph = p.clone()
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const weight = clamp((0.091 - x) / 0.072) * clamp((z - 0.039) / 0.041) * clamp((y + 0.06) / 0.042)
    morph.setXYZ(i, x - 0.012 * weight, y - 0.018 * weight, z - 0.012 * weight)
  }
  const curled = new T.BufferGeometry()
  curled.setAttribute('position', morph)
  curled.setIndex(g.index)
  roundNormals(curled)
  g.morphAttributes.normal = [curled.attributes.normal]
  g.morphAttributes.position = [morph]
  return g
}
// Local Z follows the handle. The knuckles sit on the far side and the
// thumb and index oppose one another at the transition to the blade.
function toolPose() {
  const back = [
    [15, [62, 70, 178, 40], [44, 60, 124, 35], [30, 54, 82, 33]],
    [13, [40, 54, 97, 31], [29, 52, 47, 32], [19, 48, 11, 28], [10, 44, -20, 23]],
    [12, [41, 39, 72, 29], [43, 37, 21, 25], [38, 31, -16, 23], [29, 31, -47, 20]],
    [9, [15, 46, 54, 24], [3, 44, 18, 20], [-2, 42, -13, 18]],
    [11, [27, 22, 54, 21], [23, 22, 14, 21]],
  ]
  const index = [
    5,
    [29, 36, -39, 19],
    [20, 40, -67, 15],
    [13, 33, -85, 13],
    [12, 11, -91, 11.8],
    [13, 0, -80, 10.2],
  ]
  const middle = [
    4,
    [41, 30, -18, 16],
    [41, 5, -23, 13],
    [27, -18, -22, 12.5],
    [4, -27, -23, 11.5],
    [-17, -20, -22, 10.6],
    [-22, -7, -22, 10],
  ]
  const ring = [
    4,
    [43, 29, 11, 15],
    [43, 4, 6, 13],
    [28, -19, 6, 12],
    [4, -28, 5, 11],
    [-16, -21, 4, 10],
    [-23, -7, 4, 9.8],
  ]
  const little = [
    4,
    [44, 34, 38, 14],
    [42, 10, 33, 12],
    [32, -13, 32, 11],
    [15, -24, 31, 10],
    [-7, -24, 30, 9.5],
    [-19, -14, 29, 9],
  ]
  const thumb = [
    8,
    [8, 46, 18, 22],
    [-6, 45, -12, 19],
    [-16, 35, -42, 16.5],
    [-17, 24, -65, 14],
    [-16, 11, -79, 13],
    [-14, 5, -87, 11.5],
  ]
  return sculpt([...back, index, middle, ring, little, thumb], 1.95)
}
const palm = holdingPose(),
  fist = toolPose()
// Fit the nail to the actual thumb and retain the triangle weights through
// each morph. A rigid oval would disappear into the skin as the thumb bends.
function fitNail(hand, center, axis, along, length = 0.009, width = 0.007) {
  const origin = V(...center),
    out = V(...axis).normalize(),
    across = V()
      .crossVectors(out, V(...along))
      .normalize()
  const dir = V().crossVectors(across, out).normalize()
  const skin = hand.geometry,
    src = skin.attributes.position,
    ix = skin.index.array
  const local = []
  for (let i = 0; i < ix.length; i += 3) {
    const a = V().fromBufferAttribute(src, ix[i])
    if (a.distanceToSquared(origin) > 0.00093) continue
    local.push([
      ix[i],
      ix[i + 1],
      ix[i + 2],
      a,
      V().fromBufferAttribute(src, ix[i + 1]),
      V().fromBufferAttribute(src, ix[i + 2]),
    ])
  }
  const geo = new T.RingGeometry(0.00001, 1, 32, 6),
    q = geo.attributes.position
  const nailColor = new Float32Array(3 * q.count)
  const bed = new T.Color(0xf6ac96),
    edge = new T.Color(0xc57363),
    tip = new T.Color(0xffe1c3)
  const targets = [src, ...(skin.morphAttributes.position || [])],
    mapped = targets.map(() => q.clone())
  const ray = new T.Ray(V(), out.clone().negate()),
    at = V(),
    bary = V()
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i),
      y = q.getY(i)
    const rim = ease((x * x + y * y - 0.66) / 0.34)
    bed
      .clone()
      .lerp(edge, 0.52 * rim)
      .lerp(tip, 0.72 * ease((-x - 0.58) / 0.32))
      .toArray(nailColor, i * 3)
    ray.origin
      .copy(origin)
      .addScaledVector(out, 0.022)
      .addScaledVector(dir, x * length)
      .addScaledVector(across, y * width)
    let hit = null,
      near = Infinity
    for (const face of local)
      if (ray.intersectTriangle(face[3], face[4], face[5], false, at)) {
        const dist = ray.origin.distanceToSquared(at)
        if (dist < near) {
          hit = face
          near = dist
          T.Triangle.getBarycoord(at, face[3], face[4], face[5], bary)
        }
      }
    if (!hit) return
    for (let k = 0; k < mapped.length; k++) {
      const a = targets[k]
      const v = V()
        .fromBufferAttribute(a, hit[0])
        .multiplyScalar(bary.x)
        .addScaledVector(V().fromBufferAttribute(a, hit[1]), bary.y)
        .addScaledVector(V().fromBufferAttribute(a, hit[2]), bary.z)
        .addScaledVector(out, 0.00032 + 0.00054 * (1 - x * x - y * y))
      mapped[k].setXYZ(i, v.x, v.y, v.z)
    }
  }
  geo.setAttribute('position', mapped[0])
  geo.computeVertexNormals()
  if (mapped.length > 1) geo.morphAttributes.position = mapped.slice(1)
  geo.setAttribute('color', new T.BufferAttribute(nailColor, 3))
  const nail = mesh(hand, geo, handMat)
  nail.name = 'thumbnail'
  if (mapped.length > 1) nail.morphTargetInfluences = hand.morphTargetInfluences
}
function sleeve(p, tool = false, custom = false) {
  const origin = tool ? V(0.126, 0.002, 0.063) : V(0.146, -0.084, 0.095)
  const axis = tool ? V(0.52, -0.08, 0.43) : V(0.43, -0.32, 0.526)
  const shell = group(p, ...origin.toArray())
  shell.quaternion.setFromUnitVectors(V(0, 1, 0), axis.normalize())
  mesh(shell, sleeveGeometry, knit).name = 'cotton-sleeve'
  if (custom) return shell
}
export function grip(p, side) {
  const root = group(p),
    base = group(root)
  root.scale.x = side
  const hand = mesh(base, palm, handMat)
  sleeve(base)
  fitNail(hand, [0.023, 0.003, 0.099], [0.13, 0.12, 1], [1, -0.36, 0], 0.0103, 0.0076)
  root.traverse((o) => {
    o.castShadow = false
  })
  return {
    root,
    base,
    flex(amount) {
      hand.morphTargetInfluences[0] = amount
    },
  }
}
export function handleGrip(p) {
  const root = group(p)
  root.name = 'cutting-grip'
  fitNail(
    mesh(root, fist, handMat),
    [-0.028, 0.013, -0.078],
    [-1, 0.16, 0],
    [0, 0.63, 0.76],
    0.0102,
    0.008,
  )
  const cuff = sleeve(root, false, true)
  cuff.position.set(0.051, 0.064, 0.145)
  cuff.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.37, 0.18, 0.96).normalize())
  return root
}

// Upright handle. The index and thumb meet at the top, the heel of
// the palm is beside the little finger. The wrist travels with the jug.
export function jugGrip(p) {
  const root = group(p)
  root.name = 'pouring-grip'
  const strokes = [
    [15, [118, 2, 48, 32], [100, 1, 35, 34], [74, 2, 17, 32]],
    [13, [79, 8, 16, 30], [50, 17, 6, 29], [40, 27, -13, 22]],
    [12, [68, -12, 9, 27], [39, -26, -8, 23], [36, 0, -17, 21]],
    [7, [53, 17, 23, 22], [32, 32, 32, 17], [8, 44, 31, 14], [-12, 44, 24, 12.7], [-20, 42, 11, 11.7]],
  ]
  for (let i = 0; i < 4; i++) {
    const y = 34 - i * 23,
      r = 12.7 - i * 0.65
    strokes.push([
      4,
      [43, y, -8, 15],
      [22, y, -26, r + 0.8],
      [-3, y, -29, r],
      [-24, y, -16, r - 0.4],
      [-28, y - 1, 4, r - 1],
      [-17, y - 3, 20, r - 2],
      [1, y - 4, 24, r - 2.2],
    ])
  }
  fitNail(
    mesh(root, sculpt(strokes, 2), handMat),
    [-0.012, 0.044, 0.036],
    [-0.42, 0.32, 1],
    [1, 0.09, 0.6],
    0.0083,
    0.0066,
  )
  const cuff = sleeve(root, false, true)
  cuff.position.set(0.105, 0.002, 0.041)
  // Rotate the wrist with the handle while the elbow stays down by the player.
  root.pour = (tilt) => {
    root.rotation.z = tilt
    const axis = V(0.74, -0.19 - 0.051 * tilt, 0.69).normalize()
    cuff.quaternion.setFromUnitVectors(V(0, 1, 0), axis.applyAxisAngle(V(0, 0, 1), -tilt))
  }
  root.pour(0)
  return root
}
// A separate overhand grip around a cut half, local +Y towards the crown.
// The thumb pad bears on the near side, opposed by four staggered fingers.
function squeezingPose() {
  const strokes = [
    [14, [176, 46, 16, 40], [125, 55, 1, 35], [91, 70, -6, 33]],
    [13, [102, 65, -2, 31], [70, 95, -4, 26], [38, 112, 4, 20]],
    [10, [96, 59, -19, 29], [67, 76, -40, 23], [34, 88, -44, 17]],
    [12, [91, 70, 12, 31], [70, 76, 37, 23], [49, 71, 53, 20]],
    // Thumb crosses the near shoulder. The last segment turns into the rind.
    [7, [66, 74, 40, 21], [43, 71, 58, 18], [5, 61, 69, 15.4], [-26, 62, 60, 13.8]],
    // Each digit runs from the palm through the base knuckle, middle
    // joint, last joint and pad. Stagger the folds around the lemon.
    [
      4,
      [39, 108, 19, 18],
      [4, 117, 26, 15],
      [-43, 106, 32, 13.9],
      [-66, 70, 35, 12.4],
      [-71, 30, 34, 11.1],
    ],
    [4, [31, 114, -4, 17], [-7, 126, -5, 15], [-55, 109, -3, 14], [-80, 64, 1, 12.6], [-85, 17, 1, 11]],
    [
      4,
      [34, 104, -28, 16],
      [-7, 113, -30, 14.4],
      [-50, 95, -29, 13.5],
      [-76, 56, -22, 12.1],
      [-79, 14, -20, 10.5],
    ],
    [
      4,
      [39, 85, -45, 16],
      [2, 94, -53, 13.5],
      [-36, 80, -55, 12.2],
      [-59, 49, -51, 11.5],
      [-62, 17, -46, 9.7],
    ],
  ]
  const geo = sculpt(strokes, 2.15),
    src = geo.attributes.position
  function deform(x, y, z, press, open) {
    const tip = clamp((0.123 - x) / 0.127)
    const top = clamp((y - 0.023) / 0.092)
    const left = clamp((-x - 0.021) / 0.046)
    // Keep the pad round at full pressure. The thumb closes against the
    // peel independently from the fingers that roll down its far edge.
    const thumb = ease((z - 0.025) / 0.022) * ease((x + 0.064) / 0.024) * ease((0.103 - y) / 0.024)
    // Rotate the last segment around the knuckle. The nearer index
    // has a higher joint and stays farther out on the shoulder of the rind.
    const index = ease((z - 0.011) / 0.018)
    const jointX = -0.08 + 0.014 * index
    const jointY = 0.064 + 0.006 * index
    const dy = y - jointY,
      dx = x - jointX
    const curl = left * ease((0.077 - y) / 0.047)
    const angle = (0.15 * press - 0.23 * open) * ease((0.016 - dy) / 0.032) * left
    const c = Math.cos(angle) - 1,
      s = Math.sin(angle)
    return [
      x +
        0.005 * left +
        0.003 * curl +
        dx * c -
        dy * s +
        press * tip * (0.012 * left - 0.013 * thumb - 0.013 * clamp(x / 0.06)) -
        open * tip * 0.031,
      y -
        0.011 * top * tip +
        dx * s +
        dy * c +
        press * tip * (-0.024 * top - 0.004 + 0.004 * thumb + 0.005 * curl) +
        open * 0.029 * tip,
      z +
        press * tip * (0.005 * index * curl - 0.024 * thumb - (0.24 * z + 0.004) * (1 - thumb)) +
        open * tip * (thumb * 0.03 - 0.012),
    ]
  }
  geo.morphAttributes.position = []
  geo.morphAttributes.normal = []
  for (const [p, o] of [
    [1, 0],
    [0, 1],
  ]) {
    const m = src.clone()
    for (let i = 0; i < src.count; i++)
      m.setXYZ(i, ...deform(src.getX(i), src.getY(i), src.getZ(i), p, o))
    const g = new T.BufferGeometry()
    g.setAttribute('position', m)
    g.setIndex(geo.index)
    roundNormals(g)
    geo.morphAttributes.position.push(m)
    geo.morphAttributes.normal.push(g.attributes.normal)
  }
  return geo
}

// Share the curved surface across the two juicing tools. Each mesh still
// gets its own squeeze and release weights.
let pressGeometry
export function pressGrip(parent, board = false) {
  const root = group(parent)
  root.name = 'squeeze-grip'
  pressGeometry ??= squeezingPose()
  const hand = mesh(root, pressGeometry, handMat)
  hand.name = 'squeezing-hand'
  fitNail(hand, [-0.019, 0.062, 0.075], [-0.16, 0.1, 1], [1, 0, 0], 0.0105, 0.0078)
  const cuff = sleeve(parent, false, true)
  return {
    root,
    pose(press, open, jug = 0) {
      cuff.visible = root.visible
      if (!root.visible) return
      hand.morphTargetInfluences[0] = press
      hand.morphTargetInfluences[1] = open
      cuff.position.set(0.146, 0.052, 0.007).applyQuaternion(root.quaternion).add(root.position)
      // Reach across the front of the jug until the wrist clears its rim.
      const reach = clamp((1.34 - cuff.position.y) / 0.153)
      const axis = V(0.85 - 0.54 * reach, -0.22 + 0.38 * reach, 0.51 + 0.42 * reach).normalize()
      // Keep the right elbow beside the player while reaching to the left half.
      if (board) axis.lerp(V(0.48, 1.16, 0.89).sub(cuff.position).normalize(), reach).normalize()
      if (jug) axis.lerp(V(0.74, -0.19, 0.69).normalize(), jug).normalize()
      cuff.quaternion.setFromUnitVectors(V(0, 1, 0), axis)
    },
  }
}

// The supporting palm bridges the end of the lemon. Fingers reach over
// the crown in a staggered arc, with the opposing thumb low on the near side.
export function steadyGrip(parent) {
  const root = group(parent)
  root.name = 'steady-grip'
  const back = [
    [15, [-209, 76, 116, 39], [-172, 76, 82, 35], [-133, 79, 50, 32]],
    [14, [-144, 77, 53, 30], [-121, 86, 21, 28], [-95, 94, -10, 22]],
    [11, [-125, 84, 44, 26], [-102, 93, 29, 22], [-76, 100, 14, 18]],
    [12, [-144, 64, 36, 25], [-124, 69, 2, 23], [-108, 68, -30, 20]],
  ]
  const fingers = [
    [
      5,
      [-78, 97, 24, 17],
      [-54, 100, 18, 14.5],
      [-32, 91, 4, 12.9],
      [-27, 78, -11, 11.6],
      [-27, 67, -30, 10.8],
    ],
    [
      4,
      [-99, 91, 4, 16],
      [-79, 101, -14, 14.4],
      [-59, 95, -30, 13],
      [-50, 75, -42, 11.8],
      [-47, 47, -48, 11],
    ],
    [
      4,
      [-119, 82, -15, 16],
      [-98, 89, -35, 13],
      [-79, 77, -53, 12],
      [-71, 55, -58, 11],
      [-66, 34, -58, 10.4],
    ],
    [
      4,
      [-127, 67, -25, 14],
      [-116, 61, -46, 12],
      [-101, 48, -60, 11],
      [-91, 29, -63, 10],
      [-87, 15, -57, 9.5],
    ],
  ]
  const thumb = [
    9,
    [-130, 69, 66, 24],
    [-104, 57, 76, 21],
    [-80, 33, 77, 17],
    [-66, 12, 75, 15],
    [-53, -5, 69, 13.8],
    [-45, -15, 65, 12.1],
  ]
  fitNail(
    mesh(root, sculpt([...back, ...fingers, thumb], 2), handMat),
    [-0.052, -0.005, 0.082],
    [0.09, 0.13, 1],
    [0.64, -0.77, 0],
    0.0105,
    0.008,
  )
  const cuff = sleeve(root, false, true)
  cuff.position.set(-0.18, 0.076, 0.089)
  cuff.quaternion.setFromUnitVectors(V(0, 1, 0), V(-0.83, 0.04, 0.64).normalize())
  return root
}

// The local Y axis follows the fruit, from the blossom tip up to the stem.
// The palm supports the lower end and the pads turn towards the player (+Z).
// Sample the finger pads in grip space once. The carried fruit gets its own
// vertex colours so contact shade never appears on loose or board fruit.
function contactPeel(lemon, pads) {
  const geometry = lemon.geometry.clone()
  const pos = geometry.attributes.position
  const colors = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const v = V()
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyQuaternion(lemon.quaternion).multiplyScalar(1000)
    let distance = Infinity
    for (const [x, y, z, r] of pads) {
      distance = Math.min(distance, Math.hypot(x - v.x, y - v.y, z - v.z) - r)
    }
    const shade = 1 - ease(distance / 28)
    colors.setXYZ(i, 1 - 0.37 * shade, 1 - 0.55 * shade, 1 - 0.66 * shade)
  }
  geometry.setAttribute('color', colors)
  const material = lemon.material.clone()
  material.vertexColors = true
  return { geometry, material }
}
let cradleGeometry, heldPeel
export function fruitGrip(parent, lemon) {
  lemon.rotation.set(0.08, -1.36, -PI / 2, 'YXZ')
  const root = group(parent)
  root.name = 'fruit-grip'
  if (!cradleGeometry) {
    const palm = [
      [14, [47, -178, -93, 40], [40, -143, -72, 35], [31, -108, -57, 33]],
      [15, [31, -113, -56, 31], [12, -94, -55, 32], [-24, -77, -60, 24], [-47, -43, -52, 20]],
      [12, [42, -97, -38, 32], [30, -66, -60, 29], [7, -28, -79, 22], [-26, 6, -74, 18]],
      [11, [-41, -54, -50, 21], [-32, -19, -69, 21], [-20, 6, -74, 17]],
      [10, [43, -102, -38, 28], [61, -80, -24, 29], [60, -53, -22, 22]],
    ]
    // The thumb reaches up the near shoulder, opposing the curled fingers.
    const thumb = [
      8,
      [62, -82, -20, 26],
      [78, -54, 1, 22],
      [82, -22, 23, 18],
      [65, -2, 55, 15.8],
      [36, 10, 71, 13.7],
    ]
    const fingers = [
      [
        5,
        [-30, 6, -73, 17],
        [-58, 30, -51, 15],
        [-72, 45, -22, 13.6],
        [-70, 51, 5, 12.7],
        [-56, 55, 25, 11.9],
      ],
      [
        5,
        [-42, -10, -63, 17],
        [-69, 1, -41, 15],
        [-83, 12, -10, 14],
        [-81, 18, 14, 13],
        [-66, 22, 39, 12.4],
      ],
      [
        5,
        [-51, -33, -54, 16],
        [-72, -29, -32, 14],
        [-82, -25, -5, 13],
        [-78, -17, 19, 12.4],
        [-67, -12, 36, 11.8],
      ],
      [
        5,
        [-47, -62, -45, 15],
        [-64, -60, -26, 13],
        [-72, -54, -2, 12],
        [-69, -48, 17, 11],
        [-59, -50, 26, 10.3],
      ],
    ]
    heldPeel = contactPeel(
      lemon,
      [thumb, ...fingers].flatMap((stroke) => stroke.slice(1)),
    )
    cradleGeometry = sculpt([...palm, thumb, ...fingers], 2.15)
    const { position: src, color } = cradleGeometry.attributes,
      open = src.clone()
    // Spread the tips away from the peel on approach, keeping the wrist fixed.
    for (let i = 0; i < src.count; i++) {
      const x = src.getX(i),
        y = src.getY(i),
        z = src.getZ(i)
      // Warm contact shadow where the palm cups the peel.
      const proximity = ease((0.111 - Math.hypot(0.88 * x, y, z)) / 0.045)
      color.setXYZ(
        i,
        color.getX(i) * (1 - 0.24 * proximity),
        color.getY(i) * (1 - 0.39 * proximity),
        color.getZ(i) * (1 - 0.32 * proximity),
      )
      const reach = ease((y + 0.122) / 0.095) * ease((z + 0.081) / 0.106)
      open.setXYZ(i, x * (1 + 0.34 * reach), y - 0.009 * reach, z - 0.046 * reach)
    }
    const relaxed = new T.BufferGeometry()
    relaxed.setAttribute('position', open)
    relaxed.setIndex(cradleGeometry.index)
    roundNormals(relaxed)
    cradleGeometry.morphAttributes.position = [open]
    cradleGeometry.morphAttributes.normal = [relaxed.attributes.normal]
  }
  lemon.geometry = heldPeel.geometry
  lemon.material = heldPeel.material
  const hand = mesh(root, cradleGeometry, handMat)
  fitNail(hand, [0.044, 0.006, 0.08], [0.39, -0.21, 1], [-0.89, 0.4, 0], 0.0106, 0.008)
  const cuff = sleeve(root, false, true)
  cuff.position.set(0.041, -0.149, -0.077)
  cuff.quaternion.setFromUnitVectors(V(0, 1, 0), V(0.16, -0.83, -0.53).normalize())
  return (amount) => {
    hand.morphTargetInfluences[0] = amount
  }
}
