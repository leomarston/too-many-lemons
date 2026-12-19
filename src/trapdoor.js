import { T, mesh, scene } from './core.js'

export const shaftZ = -12
const layers = []
// Put the removable square at the end of each ground mesh's index buffer.
// Skipping the film just restores the draw range, without rebuilding terrain.
export function registerLawn(g) {
  const p = g.attributes.position,
    ix = g.index.array
  const lid = []
  let count = 0
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i],
      b = ix[i + 1],
      c = ix[i + 2]
    const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3
    const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3
    if (Math.abs(x) < 2.11 && Math.abs(z - shaftZ) < 2.11) lid.push(a, b, c)
    else {
      ix[count++] = a
      ix[count++] = b
      ix[count++] = c
    }
  }
  ix.set(lid, count)
  layers.push({ g, count })
}
export function lawnBase(material) {
  const g = new T.PlaneGeometry(340, 330, 3, 3)
  g.rotateX(-Math.PI / 2)
  const xs = [-170, -2.11, 2.11, 170],
    zs = [-165, shaftZ - 2.11, shaftZ + 2.11, 165]
  for (let i = 0; i < 16; i++) {
    const x = xs[i % 4],
      z = zs[Math.floor(i / 4)]
    g.attributes.position.setXYZ(i, x, -0.022, z)
    g.attributes.uv.setXY(i, (170 + x) / 5, (165 - z) / 5)
  }
  registerLawn(g)
  mesh(scene, g, material, 0, 0, 0, false)
}
export function openGround(show) {
  for (const { g, count } of layers) g.setDrawRange(0, show ? count : g.index.count)
}
