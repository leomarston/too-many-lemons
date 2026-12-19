import { ground as bankHeight } from './foothills.js'
import { registerLawn } from './trapdoor.js'
import { T, TAU, scene, still, mesh, ball, clamp, ease } from './core.js'
import { positionLocal, sin, vec3 } from 'three/tsl'
import { field, randomStream, relief, dataMap } from './surfaces.js'

const rand = randomStream(18574)
const patch = field(67, 814),
  fleck = field(97, 634),
  vein = field(109, 4055)
function trail(x, z) {
  const center = 9.79 - 0.35 * Math.sin(z * 0.52) - 0.061 * Math.max(0, -z) ** 2 - 0.1 * Math.max(0, z)
  return (
    Math.max(z - 6.54, -8.4 - z, Math.abs(x - center) - 0.72) +
    0.18 * patch(x / 70, z / 70) +
    0.096 * fleck(x / 14, z / 14)
  )
}
// Filter the fine aggregate separately from the large patches in the lawn.
export function paving(kind) {
  const tar = kind === 'road',
    grass = kind === 'grass',
    n = 512,
    base = tar ? [93, 100, 123] : grass ? [233, 242, 219] : [227, 215, 202]
  const rgba = new Uint8ClampedArray(n * n * 4),
    height = new Float32Array(n * n)
  const a = field(5, 3818),
    b = field(15, 373),
    c = field(78, 428),
    d = field(235, 482)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n,
        h = j * n + i,
        fine = rand(-1, 1)
      const gravel = c(u, v) * 0.41 + d(u, v) * 0.72 + fine * 0.6
      const mix = a(u, v) * 0.69 + b(u, v) * 0.33
      const p =
        gravel * (tar ? 7 : grass ? 11 : 4) +
        mix * (grass ? 19 : 9) +
        (tar && fine > 0.98 ? 16 : !tar && fine < -0.987 ? -24 : 0)
      height[h] = gravel + mix
      for (let k = 0; k < 3; k++) rgba[h * 4 + k] = base[k] + p
      rgba[h * 4 + 3] = 255
    }
  return new T.MeshLambertMaterial({
    map: dataMap(new Uint8Array(rgba.buffer), n, n, true),
    normalMap: relief(n, n, height, tar ? 0.096 : grass ? 0.132 : 0.038),
  })
}

function terrain(trunks) {
  // Only the trail needs closely spaced vertices to keep its edge soft.
  const grid = (lo, hi) => {
    const axis = [lo]
    for (let x = lo; x < hi;) {
      x = Math.min(hi, x + (x > 4 && x < 12 ? 0.106 : 0.26))
      axis.push(x)
    }
    return axis
  }
  const xs = grid(-29, 29),
    zs = grid(-12, 53)
  const g = new T.PlaneGeometry(58, 65, xs.length - 1, zs.length - 1)
  const { position, uv } = g.attributes,
    colors = new Float32Array(position.count * 3)
  const green = new T.Color(0x4da257),
    straw = new T.Color(0xc2d951),
    soil = new T.Color(0xe4aa75),
    tone = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const x = xs[i % xs.length],
      z = zs[Math.floor(i / xs.length)],
      a = patch(x / 174, z / 174),
      b = fleck(x / 66, z / 66),
      c = vein(x / 28, z / 28)
    position.setXYZ(i, x, -0.012, z)
    g.attributes.normal.setXYZ(i, 0, 1, 0)
    const dirt = 1 - ease((trail(x, z) + 0.2) * 2.2)
    let root = 1
    for (const [tx, tz, s] of trunks) {
      const dx = x - tx,
        dz = z - tz
      root = Math.min(root, (dx * dx + dz * dz) / (s * s * 2.4))
    }
    const mixed = clamp(0.37 + 0.38 * a + 0.18 * b + 0.12 * c)
    tone.copy(green).lerp(straw, mixed).lerp(soil, dirt)
    if (root < 1) tone.lerp(soil, 0.53 * (1 - root))
    tone
      .multiplyScalar((0.93 + 0.12 * b + 0.14 * c + 0.05 * a) * (0.48 + 0.52 * ease(root)))
      .toArray(colors, i * 3)
    uv.setXY(i, x * 0.49, -z * 0.49)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  registerLawn(g)
  const m = paving('grass')
  m.vertexColors = true
  mesh(scene, g, m, 0, 0, 0, false)
  for (let i = 0; i < 600; i++) {
    const z = rand(-8, 6.43),
      x = rand(5.55, 11.5),
      edge = trail(x, z)
    if (edge > 0.25 || Math.hypot(x, z) < 9.34) continue
    const s = rand(0.014, 0.047) * (edge < -0.3 ? 0.66 : 1)
    const pebble = ball(
      still,
      x,
      -0.012,
      z,
      s,
      s * 0.36,
      s * rand(0.55, 1.1),
      [0xa27f5b, 0xeac594, 0x9e866a, 0xd5ac77][i % 4],
      true,
    )
    pebble.rotation.y = rand(0, TAU)
    pebble.castShadow = false
  }
}

// Each patch stores complete clumps in a stable, random order. Draw a shorter
// prefix in the distance so nearby yards can stay lush without drawing every
// blade down the street. No vertex buffers are rebuilt when walking.
const lawns=[]
const grassDensity = { Off: 0, Low: 0.23, Medium: 0.56, High: 1, Ultra: 1 }
const grassRange = { Off: 1, Low: 0.42, Medium: 0.7, High: 1, Ultra: 1.65 }
export function lawnDetail(eye, detail = 'High') {
  for (const { x, z, geometry, ends } of lawns) {
    const dx=Math.max(0, Math.abs(eye.x-x)-4)
    const dz=Math.max(0, Math.abs(eye.z-z)-4)
    const d=Math.hypot(dx,dz) / grassRange[detail]
    const density=grassDensity[detail]*(1-.88*ease((d-6)/16))*(1-ease((d-25)/16))
    const count=Math.round(ends.length*density)
    geometry.setDrawRange(0,count ? ends[count-1] : 0)
  }
}

// Retain the same seeded clumps near the stand. Fill in the rest of the lots
// using the driveway pitch and porch footprint from world.js.
function extraLawn(x,z) {
  const ax=Math.abs(x)
  const first=x<0?10.8:9.35
  const lot=Math.max(0,Math.min(3,Math.round((z-first)/15.5)))
  const driveway=first+lot*15.5
  if (z < -9 && ax<2.6) return false // delivery hatch
  if (z>=-9 && z<23 && ax<15.37 && z<=(x<0?23.3:21.86)) return false
  if (Math.abs(z-driveway)<3.05 && ax<15.6) return false
  if (ax>=15 && !(x>0 && z>12.48 && z<18.2 && x<19.35)) {
    for(let j=0;j<4;j++){
      const offset=(z-first-15.5*j)*Math.sign(x)
      if (offset>=-3.55 && offset<=9.05) return false
    }
  }
  return true
}

// Store blades in patches so the renderer can cull those outside the view.
function lawn(time) {
  const grass = new T.MeshLambertNodeMaterial({ vertexColors: true })
  const sway = sin(positionLocal.x.mul(2.3).add(positionLocal.z.mul(1.7)).add(time.mul(2.1)))
  const lean = sway.mul(positionLocal.y.max(0)).mul(0.14)
  grass.positionNode = positionLocal.add(vec3(lean, 0, lean.mul(0.44)))
  const mid = new T.Color(),
    dark = new T.Color(0x50a653),
    light = new T.Color(0xd1e66a)
  const plots=[]
  for (let X = -16; X < 16; X += 8)
    for (let Z = -9; Z < 23; Z += 8) plots.push([X,Z,false])
  for (let X = -24; X < 24; X += 8)
    for (let Z = -17; Z < 55; Z += 8) plots.push([X,Z,true])
  for (const [X, Z, extra] of plots) {
      const ends = [], heights = []
      const pos = [],
        col = [],
        norm = [],
        idx = []
      function point(x, y, z, tone, f) {
        pos.push(x, y, z)
        norm.push(0, 1, 0)
        col.push(tone.r * f, tone.g * f, tone.b * f)
      }
      function blade(x, z, h, w, a, b, tone) {
        const si = Math.sin(a),
          co = Math.cos(a),
          dx = co * w * 1.34,
          dz = si * w * 1.34,
          u = -si * b,
          v = co * b
        const k = pos.length / 3
        point(x - dx, -0.014, z - dz, tone, 0.39)
        point(x + dx, -0.014, z + dz, tone, 0.39)
        point(x + u * 0.28 - dx * 0.62, h * 0.6, z + v * 0.28 - dz * 0.62, tone, 0.98)
        point(x + u * 0.28 + dx * 0.62, h * 0.6, z + v * 0.28 + dz * 0.62, tone, 0.98)
        point(x + u, h, z + v, tone, 1.44)
        // Use upward-facing light normals on both sides of a thin translucent blade.
        idx.push(
          k,
          k + 1,
          k + 2,
          k + 2,
          k + 1,
          k + 3,
          k + 2,
          k + 3,
          k + 4,
          k + 2,
          k + 1,
          k,
          k + 3,
          k + 1,
          k + 2,
          k + 4,
          k + 3,
          k + 2,
        )
      }
      function daisy(x, y, z, s) {
        const petal = new T.Color(0xfff9db),
          heart = new T.Color(0xffb110)
        blade(x, z, y, 0.0024, 1.87, 0.002, dark)
        for (let j = 0; j < 7; j++) {
          const a = (j * TAU) / 7,
            dx = s * Math.sin(a),
            dz = s * Math.cos(a),
            i = pos.length / 3
          point(x, y, z, petal, 0.73)
          point(x + dx * 0.69 + dz * 0.27, y + 0.12 * s, z + dz * 0.69 - dx * 0.27, petal, 0.94)
          point(x + dx, y + 0.18 * s, z + dz, petal, 1)
          point(x + dx * 0.69 - dz * 0.27, y + 0.12 * s, z + dz * 0.69 + dx * 0.27, petal, 0.94)
          point(x, y + 0.24 * s, z, heart, 1.04)
          point(x + dx * 0.28 + dz * 0.15, y + 0.095 * s, z + dz * 0.28 - dx * 0.15, heart, 1)
          point(x + dx * 0.28 - dz * 0.15, y + 0.095 * s, z + dz * 0.28 + dx * 0.15, heart, 1)
          idx.push(i, i + 2, i + 1, i, i + 3, i + 2, i + 4, i + 6, i + 5)
        }
      }
      const attempts=extra ? (Z<7 ? 2510 : 1930) : (Z > 14 ? 1410 : 2640)
      for (let i = 0; i < attempts; i++) {
        const x = X + rand(0, 8),
          z = Z + rand(0, 8),
          ax = Math.abs(x),
          edge = trail(x, z)
        if (
          (ax < 5.69 && z > 0) ||
          (x > 9.54 && Math.abs(z - 13.77) < 0.9) ||
          Math.hypot(x, z) < 9.32 ||
          Math.hypot(x, z + 72) < 64.37 ||
          (!extra && ax > 15.37) ||
          edge < -0.14
        )
          continue
        if (extra) {
          if(!extraLawn(x,z))continue
          if(rand() < ease((ax-19)/5) || rand()<ease((z-46)/8))continue
        } else if (Math.abs(z - (x < 0 ? 10.8 : 9.35)) < 3 || z > (x < 0 ? 23.3 : 21.86)) continue
        const swath = patch(x / 95, z / 95),
          detail = vein(x / 53, z / 53)
        if (rand() > 0.93 + 0.21 * detail + 0.12 * swath || rand() > 0.28 + edge * 2.1) continue
        let h = rand(0.066, 0.145) * (1 + 0.31 * swath + 0.25 * detail) * (z > 11 ? 0.78 : 1)
        if (z > 12 && z < 14.8 && x > 5.5 && x < 8.25) h *= 0.45
        const t = 0.41 + patch(x / 174, z / 174) * 0.31 + rand(-0.23, 0.25)
        const yard = extra && z > 6
        if(yard)h*=.88+.16*swath
        let a = rand(0, TAU)
        for (let j = 0; j < (yard ? 6 : 7); j++) {
          a += 2.4
          const r = rand(0.006, 0.076)
          mid.copy(dark).lerp(light, clamp(t + rand(-0.17, 0.19)))
          blade(
            x - r * Math.sin(a),
            z + r * Math.cos(a),
            h * rand(0.52, 1.22),
            rand(0.006, 0.014),
            a + rand(-0.66, 0.66),
            rand(0.02, 0.089),
            mid,
          )
        }
        if (i % 41 === 0 && swath > -0.18 && h > 0.085) {
          for (let j = 0; j < 3; j++)
            daisy(
              x + rand(-0.088, 0.088),
              h + rand(0.014, 0.072),
              z + rand(-0.088, 0.088),
              rand(0.016, 0.033),
            )
        }
        ends.push(idx.length)
        if (extra && ax>18 && z<5) {
          const elevation=Math.max(0,bankHeight(x,z)+.012)
          if(elevation)heights.push([ends.length-1,elevation])
        }
      }
      if (!pos.length) continue
      const g = new T.BufferGeometry()
      for (const [name, data] of [
        ['position', pos],
        ['color', col],
        ['normal', norm],
      ])
        g.setAttribute(name, new T.Float32BufferAttribute(data, 3))
      g.setIndex(idx)
      // Bending and coloring use local blade height before fitting the
      // scattered clumps to the bank.
      const points=g.attributes.position
      for(const [j,dy] of heights) {
        // Clumps are disjoint. The first index of each is its first vertex.
        const start = j ? idx[ends[j-1]] : 0
        const end = j+1 < ends.length ? idx[ends[j]] : points.count
        for(let k=start;k<end;k++)points.setY(k,points.getY(k)+dy)
      }
      lawns.push({x:X+4,z:Z+4,geometry:g,ends})
      mesh(scene, g, grass, 0, 0, 0, false).name='Lawn clumps'
    }
}
export function meadow(time, trunks) {
  terrain(trunks)
  lawn(time)
}
