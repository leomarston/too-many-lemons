import {
  T,
  PI,
  clamp,
  scene,
  mesh,
  canvas,
  ease,
  group,
  bake,
  box,
  block,
  dark,
  white,
  label,
  plane,
  blob,
} from './core.js'
import { populate, settleHill, resizeSlope } from './slope.js'
const R = 64.3,
  cz = -72
export { nearHill } from './slope.js'
export { fruitGeometry, skin, fruit } from './citrus.js'
export let bites = [],
  pile,
  sign
// One-metre bins keep surface queries local as the session gets longer.
const bins = new Map()
function indexBite(b) {
  const [x, z, r] = b
  for (let i = Math.floor(x - r); i <= Math.floor(x + r); i++)
    for (let j = Math.floor(z - r); j <= Math.floor(z + r); j++) {
      const key = i * 512 + j
      if (!bins.has(key)) bins.set(key, [])
      const set = bins.get(key)
      if (!set.includes(b)) set.push(b)
    }
}
const empty = []
let factor = 1
const lip = -7.7
export function height(x, z) {
  if (!factor) return 0
  return factor * localHeight(x / factor, lip + (z - lip) / factor)
}
export function resizeHill(remaining) {
  if (!pile) return false
  const next = remaining <= 1 ? 0 : Math.max(0.009, Math.cbrt(remaining / 1e9))
  if (next === factor || (next > 0 && Math.abs(factor - next) < 0.004 * factor)) return false
  factor = next
  pile.visible = factor > 0
  pile.position.z = lip * (1 - factor)
  pile.scale.setScalar(factor)
  resizeSlope(factor, lip)
  return true
}
function localHeight(x, z) {
  const r = Math.hypot(x, z - cz)
  let h = (R - r) * 0.615
  if (h < -0.8) return 0
  // Broader uneven ridges beyond the playable apron interrupt the skyline.
  h +=
    ease((-z - 18) / 16) *
    (0.51 * Math.sin(0.31 * x + 0.11 * z) +
      0.24 * Math.sin(0.73 * z + 0.4 * x) +
      0.18 * Math.cos(0.69 * x - 0.38 * z)) *
    ease(h * 0.9)
  if (r > 44)
    h +=
      (Math.sin(x * 1.73 + z * 0.3) * 0.058 +
        Math.cos(z * 2.6 + x * 0.3) * 0.041 +
        0.078 * Math.sin(x * 0.69 + 1.5 * z)) *
      clamp(h * 2)
  if (h < 12)
    for (let b of bins.get(Math.floor(x) * 512 + Math.floor(z)) || empty) {
      let d = (x - b[0]) ** 2 + (z - b[1]) ** 2
      if (d < b[2] ** 2) h -= b[3] * (1 - d / b[2] ** 2) ** 1.66
    }
  return Math.max(0, h)
}
let tiles = []
// Vertex XZ coordinates never move. Bin once instead of scanning the entire
// 75k-vertex hill on every footfall, pickup and batch.
const vertexBins = new WeakMap()
function nearby(attr,u,w,r){
 let map=vertexBins.get(attr)
 if(!map){
   map=new Map()
   vertexBins.set(attr,map)
   for(let i=0;i<attr.count;i++){
     const key=Math.floor(attr.getX(i))*512+Math.floor(attr.getZ(i))
     if(!map.has(key))map.set(key,[])
     map.get(key).push(i)
   }
 }
 const result=[]
 for(let x=Math.floor(u-r);x<=Math.floor(u+r);x++)
 for(let z=Math.floor(w-r);z<=Math.floor(w+r);z++){
   const list=map.get(x*512+z)
   if(list)result.push(...list)
 }
 return result
}
let onBite,onChanged
export function watchBites(fn,changed){onBite=fn;onChanged=changed}
export function syncBite(index,data){
 let b=bites[index]
 if(b&&b.every((n,i)=>n===data[i]))return
 if(!b)b=bites[index]=[]
 Object.assign(b,data)
 indexBite(b)
 rebuild(b)
 return [b[0]*factor,lip+(b[1]-lip)*factor,b[2]*factor]
}
export function rebuild(change) {
  for (let o of tiles) {
    let g = o.geometry,
      a = g.attributes.position
    if (change) {
      const [u, w, r] = change,
        normal = g.attributes.normal
      let min = a.count,
        max = 0
      for (const i of nearby(a,u,w,r+0.38)) {
        const x = a.getX(i),
          z = a.getZ(i)
        if (Math.abs(x - u) > r + 0.38 || Math.abs(z - w) > r + 0.38) continue
        min = Math.min(i, min)
        max = Math.max(i, max)
        a.setY(i, localHeight(x, z) - 0.099)
        let dx = localHeight(x - 0.075, z) - localHeight(x + 0.075, z),
          dz = localHeight(x, z - 0.075) - localHeight(x, z + 0.075)
        let l = Math.hypot(dx, 0.15, dz)
        normal.setXYZ(i, dx / l, 0.15 / l, dz / l)
      }
      if (min <= max) {
        for (let attr of [a, normal]) {
          attr.addUpdateRange(3 * min, (max - min + 1) * 3)
          attr.needsUpdate = true
        }
      }
    } else {
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          z = a.getZ(i)
        a.setY(i, localHeight(x, z) - 0.099)
      }
      a.needsUpdate = true
      nearby(a,0,0,0) // Build the spatial index during loading, before the first pickup.
      g.computeVertexNormals()
      g.computeBoundingSphere()
    }
  }
  if (change) settleHill(localHeight, change)
}
export function dig(x, z, amount) {
  if (!factor) return
  if(onBite?.(x,z,amount)===false)return
  x /= factor
  z = lip + (z - lip) / factor
  let b = bites.find((b) => Math.hypot(b[0] - x, b[1] - z) < 0.26)
  if (b) {
    b[3] = Math.min(b[3] + amount, 10)
    b[2] = Math.min(b[2] + 0.036, 2)
  } else {
    b = [x, z, 0.29 + amount * 0.63, amount]
    bites.push(b)
  }
  onChanged?.(bites.indexOf(b),b)
  indexBite(b)
  rebuild(b)
  return [b[0] * factor, lip + (b[1] - lip) * factor, b[2] * factor]
}
export const hillside = group(scene)
export function hill(saved) {
  bites = saved
  bins.clear()
  bites.forEach(indexBite)
  const m = new T.MeshLambertMaterial({ color: 0xd89508, emissive: 0x341900 })
  // Concentrate vertices at the working edge, keeping the distant cone light.
  const rings = 156,
    segs = 480,
    g = new T.BufferGeometry(),
    v = [],
    ix = []
  for (let j = 0; j <= rings; j++) {
    let r = j < 56 ? (j / 56) * (R - 11) : R - 11 + (j - 56) * 0.1102
    for (let i = 0; i <= segs; i++) {
      let t = (i / segs) * 2 - 1,
        a = t * (0.5 + Math.abs(t) ** 1.87 * (PI - 0.5)),
        x = r * Math.sin(a),
        z = cz + r * Math.cos(a)
      v.push(x, 0, z)
      if (i < segs && j < rings) {
        let a = j * (segs + 1) + i,
          b = a + segs + 1
        ix.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(ix)
  pile = mesh(hillside, g, m, 0, 0, 0, false)
  tiles.push(pile)
  rebuild()
  populate(localHeight, R, cz, hillside)
  counter()
  bake(sign)
}
let numberTex, displayedCount
function counter() {
  sign = group(hillside, -2.7, 0, -6.93)
  sign.rotation.y = 0.28
  for (let x of [-0.96, 0.96]) {
    box(sign, x, 1.1, 0, 0.11, 2.2, 0.115, 0x88603d, 0.015)
    box(sign, x, 0.25, 0, 0.16, 0.5, 0.17, metalColor, 0.012)
    block(-2.7 + x, -6.93, 0.22, 0.23, 2)
  }
  box(sign, 0, 1.58, 0, 2.58, 0.99, 0.16, white, 0.058)
  box(sign, 0, 1.45, 0.084, 2.45, 0.61, 0.05, dark, 0.027)
  label(sign, 0, 1.924, 0.084, 2.27, 0.23, 'LEMONS TO SERVE', '#fff8e8', '#cb2628', 46)
  displayedCount = undefined
  numberTex = canvas(1024, 222, () => {})
  plane(sign, 0, 1.45, 0.114, 2.39, 0.524, new T.MeshBasicMaterial({ map: numberTex }))
  block(-2.7, -6.93, 2.53, 0.38, 2.12, 1.12)
  blob(sign, 0, 0.018, 0, 3, 0.55)
}
const metalColor = 0x93a0aa
// A replay can start after the hill has already been sold down. Only
// borrow the visual scale and sign while the simulation is stopped.
export function storyHill() {
  const count = displayedCount,
    scale = factor
  resizeHill(1e9)
  updateCounter(1e9)
  return () => {
    resizeHill(1e9 * scale ** 3)
    updateCounter(count)
    hillside.visible = true
  }
}
export function updateCounter(count) {
  if (displayedCount === count) return
  displayedCount = count
  const c = numberTex.image.getContext('2d')
  c.fillStyle = '#233044'
  c.fillRect(0, 0, 1024, 222)
  c.fillStyle = '#ffe46b'
  c.font = '800 164px "Baloo 2", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText(count.toLocaleString('en-US'), 512, 105, 984)
  numberTex.needsUpdate = true
}
