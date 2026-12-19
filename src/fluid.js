import { T, V, TAU, mesh, clamp } from './core.js'
import { bulk, surface } from './lemonade.js'

// Clip the tapered pitcher to the free surface. Build separate vertices at
// the waterline so the wall and the gently curved meniscus can shade independently.
export function fluid(parent) {
  const n = 64,
    rings = 23
  function sheet(capacity, material) {
    const geo = new T.BufferGeometry()
    function channel(name, size) {
      const a = new T.BufferAttribute(new Float32Array(size * capacity), size).setUsage(
        T.DynamicDrawUsage,
      )
      geo.setAttribute(name, a)
      return a
    }
    const p = channel('position', 3),
      normal = channel('normal', 3),
      uv = channel('uv', 2)
    const part = mesh(parent, geo, material, 0, 0, 0, false)
    part.frustumCulled = false
    return {
      geo,
      p,
      normal,
      uv,
      channel,
      finish(count) {
        for (const a of Object.values(geo.attributes)) a.needsUpdate = true
        geo.setDrawRange(0, count)
      },
    }
  }
  const wall = sheet(12 * n, bulk),
    depth = wall.channel('immersion', 1)
  const top = sheet((n + 3) * (rings + 1), surface)
  const index = new T.BufferAttribute(new Uint16Array((n + 3) * rings * 6), 1).setUsage(
    T.DynamicDrawUsage,
  )
  top.geo.setIndex(index)
  const rim = [],
    floor = []
  for (let i = 0; i < n; i++) {
    const a = (i * TAU) / n,
      x = Math.cos(a),
      z = Math.sin(a)
    rim.push(V(0.142 * x, 0.309, 0.142 * z))
    floor.push(V(0.117 * x, 0.016, 0.117 * z))
  }
  let ripple = 0,
    last = -1,
    lastVolume = -1,
    lastAngle = -1
  return function update(volume, angle, t = 0, impact) {
    if (t === 0 && last === 0 && lastVolume === volume && lastAngle === angle) return
    lastAngle = angle
    lastVolume = volume
    if (!t) ripple = 0
    const dt = clamp(t - last, 0, 0.1)
    last = t
    if (volume <= 0.0001) {
      wall.geo.setDrawRange(0, 0)
      top.geo.setDrawRange(0, 0)
      return
    }
    ripple += ((impact?.r || 0) - ripple) * (1 - Math.exp(-dt * (impact?.r ? 28 : 7)))
    const up = V(Math.sin(angle), Math.cos(angle), 0)
    const h = Math.min((0.016 + volume * 0.278) * up.y, 0.309 * up.y - 0.142 * Math.abs(up.x))
    const edge = []
    let used = 0
    function clip(points, i) {
      const out = []
      for (let j = 0; j < points.length; j++) {
        const a = points[j],
          b = points[(j + 1) % points.length],
          da = a.dot(up) - h,
          db = b.dot(up) - h
        if (da <= 0) out.push(a)
        if (da <= 0 !== db <= 0) {
          const p = a.clone().lerp(b, da / (da - db))
          out.push(p)
          if (i >= 0 && !edge.some((q) => q.distanceToSquared(p) < 1e-12)) edge.push(p)
        }
      }
      for (let j = 2; j < out.length; j++)
        for (const p of [out[0], out[j - 1], out[j]]) {
          const a = Math.atan2(p.z, p.x),
            u = a / TAU
          wall.p.setXYZ(used, p.x, p.y, p.z)
          if (i < 0) wall.normal.setXYZ(used, 0, -1, 0)
          else wall.normal.setXYZ(used, Math.cos(a), -0.084, Math.sin(a))
          wall.uv.setXY(used, u + Math.round(i / n - u), p.y * 3.2)
          depth.setX(used++, Math.max(0, h - p.dot(up)))
        }
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      clip([floor[i], rim[i], rim[j], floor[j]], i)
    }
    clip(floor, -1)
    wall.finish(used)
    let count = 0
    if (edge.length > 2) {
      const mid = edge.reduce((s, p) => s.add(p), V()).divideScalar(edge.length)
      const angleAt = (p) => Math.atan2(mid.z - p.z, (p.x - mid.x) * up.y - (p.y - mid.y) * up.x)
      edge.sort((a, b) => angleAt(a) - angleAt(b))
      const m = edge.length
      const cx = impact ? impact.x - 0.396 : 0,
        cz = impact ? impact.z + 0.037 : 0
      for (let j = 0; j < m; j++) {
        const point = edge[j],
          a = angleAt(point)
        for (let k = 0; k <= rings; k++) {
          const r = k / rings,
            at = k * m + j
          const x = mid.x + r * (point.x - mid.x),
            y = mid.y + r * (point.y - mid.y),
            z = mid.z + r * (point.z - mid.z)
          const d = Math.hypot(x - cx, z - cz)
          const crest =
            ripple *
            (0.0024 * Math.cos(154 * d - 19 * t) * Math.exp(-14 * d) - 0.005 * Math.exp(-7500 * d * d))
          const chop = 0.00065 * Math.sin(64 * x + 22 * z + 2.7 * t) * Math.cos(54 * z - 2.2 * t)
          const dy = (crest + chop) * (1 - r ** 4) - 0.0024 * (1 - r ** 14)
          top.p.setXYZ(at, x + up.x * dy, y + up.y * dy, z)
          top.uv.setXY(at, 0.5 + 0.5 * r * Math.cos(a), 0.5 + 0.5 * r * Math.sin(a))
          if (k < rings) {
            const b = k * m + ((j + 1) % m)
            for (const v of [at, at + m, b + m, at, b + m, b]) index.setX(count++, v)
          }
        }
      }
      // Three computes normals over the whole allocation including unused indices.
      index.array.fill(0, count)
      index.needsUpdate = true
      top.geo.computeVertexNormals()
    }
    top.finish(count)
  }
}
