import { T, TAU, clamp, ease } from './core.js'
import { attribute, positionLocal, positionView, smoothstep, uniform, vec3 } from 'three/tsl'
import { fruitGeometry, skin } from './citrus.js'
import { randomStream, field } from './surfaces.js'

// One persistent population shared by all three levels. Each cell swaps only
// the geometry, so a lemon keeps its position, colour and pose at any range.
const cells = []
const dummy = new T.Object3D(),
  tint = new T.Color()
// Skip collapsed pole triangles and unneeded rings. Compensate for the
// smaller projected area of an inscribed hexagon at the farthest level.
function shape(n, rings, bands = Array.from({ length: rings + 1 }, (_, i) => i)) {
  const g = fruitGeometry(n, rings)
  const faces = []
  for (let j = 1; j < bands.length; j++)
    for (let k = 0; k < n; k++) {
      const a = bands[j - 1] * (n + 1) + k,
        b = bands[j] * (n + 1) + k
      if (j > 1) faces.push(a, b, a + 1)
      if (j < bands.length - 1) faces.push(a + 1, b, b + 1)
    }
  g.setIndex(faces)
  if (n === 6) g.scale(1.014, 1.072, 1.072)
  const pos = g.attributes.position,
    shade = []
  for (let i = 0; i < pos.count; i++) {
    const v = clamp((pos.getY(i) + 0.061) / 0.105)
    shade.push(0.69 + 0.31 * v, 0.43 + 0.57 * v, 0.16 + 0.84 * v)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(shade, 3))
  return g
}

const distant = shape(6, 6, [0, 2, 3, 4, 6])
const middle = shape(9, 8)
const detail = shape(14, 12)

// All levels share the same peel and bounce lighting. Only the mesh density
// changes at a cell boundary. Fade the fine glints before they become subpixel.
const peel = new T.MeshStandardNodeMaterial({
  map: skin.map,
  normalMap: skin.normalMap,
  vertexColors: true,
})
const far = smoothstep(2, 16, positionView.length())
peel.emissiveNode = vec3(0.105, 0.045, 0.0003).mul(far.mul(0.7).add(0.3))
peel.roughnessNode = far.mul(0.14).add(0.36)

// Keep individual silhouettes legible from the street. Perform this after
// instancing, in hill coordinates, so the matrices only change on excavation.
export const slopeFruit = new T.Group()
const eye = uniform(new T.Vector2())
const fruit = attribute('fruitCenter', 'vec4')
const range = eye.sub(fruit.xz).length()
const baseSize = smoothstep(16, 55, fruit.z.negate()).mul(2.38).add(1).mul(1.09)
const growth = range.mul(0.057).add(0.97).div(baseSize).sub(1).clamp(0, 1.46)
const boost = smoothstep(5, 24, range).mul(fruit.w).mul(growth)
peel.positionNode = positionLocal.add(positionLocal.sub(fruit.xyz).mul(boost))

// Cell-specific centres, shared vertex and index buffers across all cells.
function withCenters(shape, centers) {
  const geometry = new T.BufferGeometry()
  geometry.setIndex(shape.index)
  for (const [name, attr] of Object.entries(shape.attributes)) geometry.setAttribute(name, attr)
  geometry.setAttribute('fruitCenter', centers)
  return geometry
}

let lastX = Infinity,
  lastZ = Infinity
function settle(cell, height) {
  const { batch, lift, centers } = cell
  const a = batch.instanceMatrix.array
  for (let i = 0; i < batch.count; i++) {
    const h = height(a[16 * i + 12], a[16 * i + 14])
    if (cell.vacant?.has(i) && h <= cell.vacant.get(i)) cell.vacant.delete(i)
    a[16 * i + 13] = h > 0 && !cell.vacant?.has(i) ? h + lift[i] : -0.66
    centers.setY(i, a[16 * i + 13])
  }
  centers.needsUpdate = true
  batch.instanceMatrix.needsUpdate = true
  batch.computeBoundingSphere()
  batch.boundingSphere.radius += 0.8 // Allow for distant silhouette growth.
}

export function settleHill(height, bite) {
  for (const cell of cells) {
    const [x, z, r] = bite
    if (Math.abs(cell.x - x) > cell.size / 2 + r + 0.08 || Math.abs(cell.z - z) > cell.size / 2 + r + 0.08)
      continue
    settle(cell, height)
  }
}

export function populate(height, R, cz, parent) {
  parent.add(slopeFruit)
  const rand = randomStream(5603),
    clusters = new Map(),
    cloud = field(31, 155)
  // Use larger silhouettes in the inaccessible upper reaches. The street
  // and the entire playable slope retain the same scale as held fruit.
  for (let z = -7.67; z > cz - 8;) {
    const scale = 1 + 2.38 * ease((-z - 16) / 39)
    const limit = Math.sqrt(R * R - (z - cz) ** 2)
    const pitch = 0.148 * scale
    for (let x = -limit + rand(0, pitch); x <= limit; x += pitch) {
      const px = x + rand(-0.42, 0.42) * pitch,
        pz = z + rand(-0.05, 0.05) * scale
      if (Math.hypot(px, pz - cz) > R - 0.012) continue
      const size = pz > -26 && Math.abs(px) < 29 ? 3.9 : 13
      const ix = Math.floor(px / size),
        iz = Math.floor(pz / size),
        key = size + ':' + ix + ':' + iz
      if (!clusters.has(key))
        clusters.set(key, { x: (ix + 0.5) * size, z: (iz + 0.5) * size, size, points: [] })
      const seed = rand(),
        s = scale * rand(0.989, 1.19)
      const lift = s * (rand(0.003, 0.072) + 0.014 * seed)
      clusters
        .get(key)
        .points.push([px, lift, pz, rand(0.28, 0.82), rand(0, TAU), rand(-0.94, 0.94), s, seed])
    }
    z -= scale * 0.115
  }
  // A buried course breaks up the gaps where the slope rolls away from
  // the camera. It shares the height field, including each excavated bite.
  for (const chunk of [...clusters.values()]) {
    if (chunk.size > 4) continue
    const points = []
    for (const [x, y, z, rx, ry, rz, s, a] of chunk.points) {
      if (Math.hypot(x + 0.064, z + 0.055 - cz) > R - 0.1) continue
      points.push([x + 0.064, -0.073 + y * 0.36, z + 0.055, rx, ry + 1.9, rz * 0.58, s * 1.29, a * 0.58])
    }
    if (points.length) clusters.set('buried' + clusters.size, { ...chunk, points, buried: true })
  }
  for (const chunk of clusters.values()) {
    const { x, z, size, points } = chunk
    const centers = new T.InstancedBufferAttribute(new Float32Array(points.length * 4), 4)
    const shapes = [withCenters(distant, centers), withCenters(middle, centers)]
    if (!chunk.buried && size < 4) shapes.push(withCenters(detail, centers))
    const batch = new T.InstancedMesh(shapes[0], peel, points.length)
    batch.name = 'slope-lemons'
    batch.receiveShadow = z > -25
    const lift = new Float32Array(points.length)
    for (let i = 0; i < points.length; i++) {
      const [x, y, z, rx, ry, rz, s, a] = points[i]
      dummy.position.set(x, 0, z)
      lift[i] = y
      dummy.rotation.set(rx, ry, rz)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      batch.setMatrixAt(i, dummy.matrix)
      const bounce = cloud(x / 122, z / 122)
      batch.setColorAt(
        i,
        tint.setRGB(0.9 + 0.09 * a + 0.076 * bounce, 0.66 + 0.35 * a + 0.113 * bounce, 0.54 + 0.46 * a),
      )
      const weight = !chunk.buried && rand() < 0.26 ? rand(0.62, 1.23) : 0
      centers.setXYZW(i, x, 0, z, weight)
    }
    const cell = { x, z, size, batch, lift, buried: chunk.buried, centers, shapes, level: 0 }
    settle(cell, height)
    cells.push(cell)
    slopeFruit.add(batch)
  }
}

let scaleFactor = 1,
  offsetZ = 0
export function resizeSlope(f, lip) {
  scaleFactor = f
  offsetZ = lip * (1 - f)
  for (const { batch } of cells) {
    batch.visible = f > 0
    batch.position.z = offsetZ
    batch.scale.setScalar(f)
  }
  lastX = Infinity
}
export function nearHill(p) {
  if (!scaleFactor) return
  const x = p.x / scaleFactor,
    z = (p.z - offsetZ) / scaleFactor
  eye.value.set(x, z)
  if ((lastX - x) ** 2 + (lastZ - z) ** 2 < 0.12 ** 2) return
  lastX = x
  lastZ = z
  for (const cell of cells) {
    // Hysteresis keeps small movements near a boundary from toggling meshes.
    const d2 = (cell.x - x) ** 2 + (cell.z - z) ** 2
    const fine = cell.level === 2 ? 3.95 : 3.4
    const medium = (cell.buried ? 3.6 : 9.2) + (cell.level > 0 ? 0.8 : 0)
    const level = cell.shapes.length === 3 && d2 < fine * fine ? 2 : d2 < medium * medium ? 1 : 0
    if (cell.level !== level) {
      cell.level = level
      cell.batch.geometry = cell.shapes[level]
    }
  }
}

// Find actual rinds at the cursor only on a successful pull. The pile is
// stationary between digs, so it doesn't need a rigid body per instance.
export function liftSurface(target, maxNeighbors, locateOnly = false) {
  if (!scaleFactor) return []
  const near = [],
    f = scaleFactor
  const x = target.x / f,
    z = (target.z - offsetZ) / f
  const radius = Math.min(1.1, 0.63 / f)
  for (const cell of cells) {
    if (
      cell.buried ||
      Math.abs(x - cell.x) > cell.size * 0.5 + radius ||
      Math.abs(z - cell.z) > cell.size * 0.5 + radius
    )
      continue
    const a = cell.batch.instanceMatrix.array
    for (let i = 0; i < cell.batch.count; i++) {
      const k = i * 16,
        dx = a[k + 12] - x,
        dz = a[k + 14] - z
      if (dx * dx + dz * dz > radius * radius || a[k + 13] < 0) continue
      const dy = a[k + 13] - target.y / f
      const cost = dx * dx + dz * dz + dy * dy * 0.45 - cell.lift[i] * 0.14
      near.push({ cell, i, cost, px: a[k + 12], py: a[k + 13], pz: a[k + 14] })
    }
  }
  if (!near.length) return []
  near.sort((a, b) => a.cost - b.cost)
  const first = near[0],
    chosen = [first]
  if (locateOnly) {
    const a = first.cell.batch.instanceMatrix.array, k = first.i * 16
    return [new T.Vector3(first.px * f, first.py * f, first.pz * f + offsetZ),
      Math.hypot(a[k], a[k + 1], a[k + 2]) * f]
  }
  // Loosen the exposed fruit immediately uphill of the missing support.
  // No unrelated fruit are created at the player's aim point.
  if (f > 0.76 && maxNeighbors > 0)
    for (const c of near) {
      if (c === first || c.cell.lift[c.i] < 0.034 || c.pz > first.pz + 0.035 || c.py < first.py - 0.05)
        continue
      const r2 = (c.px - first.px) ** 2 + (c.pz - first.pz) ** 2
      if (r2 > 0.295 ** 2 || chosen.some((o) => (c.px - o.px) ** 2 + (c.pz - o.pz) ** 2 < 0.139 ** 2))
        continue
      chosen.push(c)
      if (chosen.length > maxNeighbors) break
    }
  const changed = new Set()
  const samples = chosen.map(({ cell, i, px, py, pz }) => {
    const { batch, centers } = cell
    const matrix = new T.Matrix4(),
      position = new T.Vector3(),
      rotation = new T.Quaternion(),
      scale = new T.Vector3()
    batch.getMatrixAt(i, matrix)
    matrix.decompose(position, rotation, scale)
    position.multiplyScalar(f)
    position.z += offsetZ
    // A deeper course is only exposed after the surrounding pile has sunk.
    cell.vacant ??= new Map()
    cell.vacant.set(i, py - cell.lift[i] - 0.17)
    batch.instanceMatrix.array[i * 16 + 13] = -0.66
    centers.setY(i, -0.66)
    changed.add(cell)
    return { position, rotation, size: scale.x * f, velocity: new T.Vector3(), spin: new T.Vector3() }
  })
  for (const cell of changed) {
    cell.centers.needsUpdate = cell.batch.instanceMatrix.needsUpdate = true
    cell.onFruitRemoved?.(cell)
  }
  return samples
}
