import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export { T }
export const V = (...a) => new T.Vector3(...a),
  PI = Math.PI,
  TAU = 2 * PI,
  clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x)),
  damp = (a, b, k, t) => a + (b - a) * (1 - Math.exp(-k * t))
let seed = 72732
export function rnd(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return a + ((b - a) * seed) / 4294967296
}
export const pick = (a) => a[Math.floor(rnd(0, a.length))]
export const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(63, 1, 0.024, 380),
  still = new T.Group()
scene.add(camera, still)
export function group(p = still, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  p.add(g)
  g.position.set(x, y, z)
  return g
}
const matCache = new Map()
export function mat(c, opts) {
  if (c?.isMaterial) return c
  if (opts) return new T.MeshStandardMaterial({ color: c, ...opts })
  if (!matCache.has(c)) matCache.set(c, new T.MeshLambertMaterial({ color: c }))
  return matCache.get(c)
}
export function mesh(p, g, c, x = 0, y = 0, z = 0, shadow = true) {
  const m = new T.Mesh(g, mat(c))
  m.position.set(x, y, z)
  m.castShadow = shadow
  m.receiveShadow = !m.material.isMeshBasicMaterial
  p.add(m)
  return m
}
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 16, 10),
  ico = new T.IcosahedronGeometry(1, 0),
  geoCache = new Map()
function geo(k, fn) {
  if (!geoCache.has(k)) geoCache.set(k, fn())
  return geoCache.get(k)
}
export function box(p, x, y, z, w, h, d, c, r = 0) {
  const m = mesh(
    p,
    r ? geo([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r)) : cube,
    c,
    x,
    y,
    z,
  )
  if (!r) m.scale.set(w, h, d)
  return m
}
export function ball(p, x, y, z, w, h, d, c, low = false) {
  let m = mesh(p, low ? ico : sphere, c, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function cyl(p, x, y, z, rt, rb, h, c, n = 16) {
  let m = mesh(
    p,
    geo('c' + n + ':' + rt / rb, () => new T.CylinderGeometry(rt / rb, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(rb, h, rb)
  return m
}
export function rod(p, a, b, r, c, r2 = r, n = 10) {
  let delta = V(...b).sub(V(...a)),
    mid = V(...a).addScaledVector(delta, 0.5),
    m = cyl(p, ...mid.toArray(), r2, r, delta.length(), c, n)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  return m
}
export function tube(p, pts, r, c) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => V(...a))), 24, r, 8), c)
}
export function ring(p, x, y, z, r, t, c) {
  let m = mesh(p, new T.TorusGeometry(r, t, 8, 32), c, x, y, z)
  m.rotation.x = PI / 2
  return m
}
export function canvas(w, h, fn) {
  let el = document.createElement('canvas')
  el.width = w
  el.height = h
  let ctx = el.getContext('2d')
  fn(ctx, w, h)
  let tex = new T.CanvasTexture(el)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}
export function plane(p, x, y, z, w, h, c, flat = false) {
  let m = mesh(p, new T.PlaneGeometry(w, h), c, x, y, z, false)
  if (flat) m.rotation.x = -PI / 2
  return m
}
export function label(p, x, y, z, w, h, str, bg, fg, fs = 75) {
  let tex = canvas(512, Math.round((512 * h) / w), (ctx, W, H) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = fg
    ctx.font = '600 ' + fs + 'px Fredoka'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(str, W / 2, H * 0.49, 480)
  })
  return plane(p, x, y, z, w, h, mat(0xffffff, { map: tex, roughness: 0.8 }))
}
const shadowMap = canvas(128, 128, (c) => {
  let g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, '#191529aa')
  g.addColorStop(0.45, '#26162661')
  g.addColorStop(1, '#34233000')
  c.fillStyle = g
  c.fillRect(0, 0, 128, 128)
})
const blobMat = new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false })
export function blob(p, x, y, z, w, d) {
  return plane(p, x, y, z, w, d, blobMat, true)
}
// Bake rigid detail into indexed, vertex-colored draw batches. Dynamic mechanisms stay separate.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  root.traverse((o) => {
    if (!o.isMesh) return
    let m = o.material,
      // The striped canopy and paper cups must retain their visible inside faces.
      key =
        (m.isMeshLambertMaterial && !m.map ? 'solid' + m.side : m.uuid) + o.castShadow + o.receiveShadow
    if (!sets.has(key)) sets.set(key, { list: [], v: 0, i: 0 })
    let s = sets.get(key),
      v = o.geometry.attributes.position.count
    s.list.push(o)
    s.v += v
    s.i += o.geometry.index?.count ?? v
  })
  root.clear()
  for (let { list, v, i } of sets.values()) {
    const f = list[0],
      p = new Float32Array(v * 3),
      n = new Float32Array(v * 3),
      col = new Float32Array(v * 3),
      uv = new Float32Array(v * 2),
      ind = new Uint32Array(i)
    let offset = 0,
      ii = 0,
      vec = V(),
      local = new T.Matrix4(),
      normal = new T.Matrix3()
    for (let o of list) {
      let g = o.geometry,
        a = g.attributes,
        count = a.position.count,
        c = o.material.color,
        tint = o.material.vertexColors && a.color
      local.multiplyMatrices(inv, o.matrixWorld)
      normal.getNormalMatrix(local)
      for (let j = 0; j < count; j++) {
        let k = 3 * (offset + j)
        vec.fromBufferAttribute(a.position, j).applyMatrix4(local).toArray(p, k)
        vec.fromBufferAttribute(a.normal, j).applyNormalMatrix(normal).toArray(n, k)
        col[k] = tint ? tint.getX(j) * c.r : c.r
        col[k + 1] = tint ? tint.getY(j) * c.g : c.g
        col[k + 2] = tint ? tint.getZ(j) * c.b : c.b
      }
      if (a.uv) uv.set(a.uv.array, offset * 2)
      if (g.index) {
        for (let j of g.index.array) ind[ii++] = offset + j
      } else for (let j = 0; j < count; j++) ind[ii++] = offset + j
      offset += count
    }
    let g = new T.BufferGeometry()
    for (let [key, arr, size] of [
      ['position', p, 3],
      ['normal', n, 3],
      ['color', col, 3],
      ['uv', uv, 2],
    ])
      g.setAttribute(key, new T.BufferAttribute(arr, size))
    g.setIndex(new T.BufferAttribute(ind, 1))
    let m = f.material.clone()
    m.vertexColors = true
    m.color.set(0xffffff)
    let o = mesh(root, g, m, 0, 0, 0, f.castShadow)
    o.receiveShadow = f.receiveShadow
  }
}
export const red = 0xe82b2f,
  white = 0xfff8e8,
  dark = 0x263144,
  metal = 0xa9b5c5,
  steel = mat(0xcbd5df, { roughness: 0.27, metalness: 0.24 }),
  wood = 0xc78348
export const blocks = []
export function block(x, z, w, d, h = 5, b = 0) {
  const o = { x, z, w, d, h, b }
  blocks.push(o)
  return o
}
export const table = { x: 8.65, z: 9.25 },
  stand = { x: 6.94, z: 13.05 },
  basket = { x: 7.075, z: 9.15, y: 0.83 }
