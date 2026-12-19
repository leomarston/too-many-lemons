import { T, V, canvas, TAU, scene, group, mesh, ball, rod, bake, ease } from './core.js'
import { randomStream, field } from './surfaces.js'
import { tuft } from './orchard.js'

// Keep the playable apron, house foundations and the full original footprint
// of the shrinking pile flat. Both banks roll up into the valley beyond it.
const noise = field(72, 191)
const clearance = (x, z) => Math.hypot(x, z + 72) - 65
export function ground(x, z) {
  const u = Math.abs(x)
  const ramp =
    ease((u - 18) / 17) * ease(clearance(x, z) / (6 + 8 * ease((u - 33) / 29))) * ease((5 - z) / 11)
  const rolling =
    2.19 +
    1.04 * Math.sin(u * 0.17 + 0.085 * z) +
    0.76 * Math.sin(0.316 * z + 0.12 * u) +
    0.79 * noise(x / 662, z / 662) +
    0.22 * noise(x / 285, z / 285)
  const ridge = ease((u - 32) / 33) * (4.7 + 3.3 * Math.cos(u * 0.16 + z * 0.08))
  return -0.055 + ramp * (rolling + ridge)
}

// Near the playable edge, model the trunks, branches and understory in 3D.
// Beyond those crowns, use the valley's shared pine atlas and distance haze.
export function foothills(fir) {
  const rand = randomStream(526)
  const props = group(scene)
  const shadows = []
  function broadleaf(x, z, h) {
    const y = ground(x, z)
    const w = h * rand(0.26, 0.37)
    const start = rand(0, TAU),
      light = rand(0.22, 0.48)
    shadows.push([x + h * 0.19, z - h * 0.07, w + 1.12])
    rod(props, [x, y - 0.26, z], [x, y + h * 0.72, z], 0.037 * h, 0x704738, 0.014 * h, 8)
    for (let j = 0; j < 6; j++) {
      const a = j * 2.4 + start,
        spread = j === 5 ? 0 : w * rand(0.49, 0.79)
      const p = V(
        x + spread * Math.sin(a),
        y + h * (0.5 + j * 0.062 + rand(-0.05, 0.05)),
        z + spread * Math.cos(a),
      )
      const r = w * rand(0.55, 0.81)
      rod(props, [x, y + 0.29 * h, z], p.toArray(), 0.022 * h, 0x674234, 0.008 * h, 6)
      ball(props, p.x, p.y, p.z, r * 0.82, r * 0.8, r * 0.82, j > 3 ? 0x58983e : 0x2d7048)
      tuft(p, r, r * 0.88, light + j * 0.055, 43)
    }
  }
  function brush(x, z, r) {
    const center = V(x, ground(x, z) + r * 0.52, z)
    ball(props, x, center.y, z, r * 0.66, r * 0.59, r * 0.66, 0x357941)
    tuft(center, r, 0.77 * r, 0.43, 72, true)
    shadows.push([x, z, r + 0.48])
  }
  const spruce = new T.Color(0x235644),
    green = new T.Color(0x659b4e),
    haze = new T.Color(0x83b6be)
  const tone = new T.Color()
  for (const side of [-1, 1]) {
    // A broken edge of low saplings and brush hides the bases of the tall
    // trees without cutting into the garage wall or the playable grass.
    for (let i = 0; i < 50; i++) {
      const u = rand(21.5, 40),
        x = side * u,
        z = rand(-17, 2)
      if (clearance(x, z) < 1.25) continue
      brush(x, z, rand(0.5, 1.44))
    }
    for (let u = 24; u < 46; u += 3.9) {
      for (let v = 0; v > -23; v -= 3.75) {
        const x = side * (u + rand(-1.6, 1.6)),
          z = v + rand(-1.56, 1.56)
        if (clearance(x, z) < 2.3 || rand() < 0.23) continue
        broadleaf(x, z, rand(3.4, 6.4) * (0.76 + 0.31 * ease((u - 24) / 13)))
      }
    }
    // Stagger each stand on the actual hill surface. Vary the canopy in
    // patches so nearby trees share a colour but the skyline stays uneven.
    for (let u = 33; u < 98; u += 2.6) {
      for (let v = 2; v > -92; v -= 2.6) {
        const x = side * (u + rand(-1.16, 1.16)),
          z = v + rand(-1.16, 1.16)
        if (clearance(x, z) < 1.3 || Math.hypot(x, z) > 102) continue
        const patch = noise(x / 840, z / 840)
        const distance = ease((u - 33) / 55)
        const h =
          rand(5.1, 10.3) *
          (0.8 + 0.26 * Math.sin(x * 0.16 + z * 0.19) + 0.29 * patch + 0.26 * distance)
        tone
          .copy(spruce)
          .lerp(green, ease(0.37 + 0.48 * patch + rand(-0.32, 0.31)))
          .multiplyScalar(rand(0.72, 1.18))
          .lerp(haze, 0.61 * distance)
        fir(x, ground(x, z) - 0.14 * h, z, h, rand(0.27, 0.43), tone)
      }
    }
  }
  // Follow the curve of the pile into the distance. Fill the hollows
  // between the larger stands with young trees of different heights.
  for (const side of [-1, 1]) {
    for (let u = 22; u < 45; u += rand(0.68, 1.35)) {
      const z = Math.sqrt(65 ** 2 - u ** 2) - 72 + rand(1.45, 2.85)
      brush(u * side, z, rand(0.4, 1.06))
      if (rand() < 0.24) broadleaf(u * side, z + 1.45, rand(2.6, 4.58))
    }
    for (let i = 0; i < 18; i++) brush(side * rand(25, 36), rand(1.5, 3.95), rand(0.53, 1.32))
    for (let a = 0.65; a < 1.45; a += 0.023) {
      for (let r = 66.5; r < 80; r += 2.3) {
        const x = side * r * Math.sin(a) + rand(-0.65, 0.65)
        const z = r * Math.cos(a) - 72 + rand(-0.72, 0.72)
        const h = rand(3.3, 6.8)
        tone
          .copy(spruce)
          .lerp(green, rand(0.15, 0.85))
          .lerp(haze, ease((r - 66) / 24) * 0.46)
        fir(x, ground(x, z) - 0.12 * h, z, h, rand(0.31, 0.48), tone)
      }
    }
  }
  // Paint the forest floor and soft patches of shade into the banks.
  const pos = [],
    col = [],
    faces = [],
    uv = []
  const shade = new T.Color(0x407739),
    sunny = new T.Color(0xb4d652)
  for (const s of [-1, 1]) {
    const rows = 196,
      cols = 160
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) {
        const u = 17 + i * 0.5,
          x = s * u,
          z = 6 - j * 0.5,
          y = ground(x, z)
        const grain = noise(x / 86, z / 86) * 0.064 + noise(x / 284, z / 284) * 0.24
        const light =
          0.47 + 0.21 * Math.sin(x * 0.29 + 0.17 * z) + grain + 0.33 * (ground(x + 0.72, z) - y)
        tone.copy(shade).lerp(sunny, ease(light))
        tone.lerp(spruce, 0.76 * ease((u - 24) / 22))
        if (u < 51 && z > -27)
          for (const [tx, tz, r] of shadows) {
            const dx = (x - tx) / r,
              dz = (z - tz) / r
            if (Math.abs(dx) < 1.25 && Math.abs(dz) < 1)
              tone.multiplyScalar(1 - 0.52 * ease(1 - 0.61 * dx * dx - dz * dz))
          }
        tone.lerp(haze, ease((u - 44) / 46) * 0.82)
        const a = pos.length / 3,
          b = a + rows + 1
        pos.push(x, y, z)
        uv.push(x / 6, z / 6)
        col.push(tone.r, tone.g, tone.b)
        if (i < cols && j < rows) faces.push(a, b, a + 1, b, b + 1, a + 1)
      }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
  geo.setIndex(faces)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const map = canvas(512, 512, (c, w, h) => {
    c.fillStyle = '#fefefe'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 9800; i++) {
      c.fillStyle = i % 4 ? '#7c845437' : '#53624522'
      c.fillRect(rand(0, w), rand(0, h), rand(1, 4), rand(2, 8))
    }
  })
  mesh(
    scene,
    geo,
    new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }),
    0,
    0,
    0,
    false,
  ).name = 'Woodland banks'
  bake(props)
  props.traverse((o) => {
    o.castShadow = false
  })
}
