import { T, TAU, V, scene, group, box, rod, mesh, ease, canvas, bake } from './core.js'
import { foothills } from './foothills.js'
import { randomStream, field } from './surfaces.js'
import { pineMaps, foliageMaps } from './orchard.js'

// Three ridgelines with real parallax. Evaluate daylight, snow and atmospheric
// perspective at shared vertices so adjacent rock faces shade continuously.
export function valley() {
  const rand = randomStream(7094),
    noise = field(83, 167)
  const sun = V(-0.85, 0.58, 0.4).normalize()
  const positions = [],
    colors = [],
    indices = []
  const forest = { positions: [], colors: [], indices: [], uv: [] }

  // Use the same irregular boughs as the nearer pines. Keep just enough
  // of their original colour to show detail through the distance haze.
  const atlas = canvas(384 * pineMaps.length, 640, (c, w, h) => {
    for (let i = 0; i < pineMaps.length; i++) c.drawImage(pineMaps[i].image, 384 * i, 0)
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = 'rgba(255,255,255,.68)'
    c.fillRect(0, 0, w, h)
  })
  atlas.wrapT = atlas.wrapS = T.ClampToEdgeWrapping
  function fir(x, y, z, h, w, tone) {
    const a = Math.atan2(-x, 10 - z),
      half = w * h,
      dx = Math.cos(a) * half,
      dz = -Math.sin(a) * half
    const start = forest.positions.length / 3,
      k = Math.floor(rand(0, pineMaps.length))
    const u = (k + 0.005) / pineMaps.length,
      v = (k + 0.995) / pineMaps.length
    const lean = rand(-0.048, 0.048) * h
    forest.positions.push(
      x - dx,
      y,
      z - dz,
      x + dx,
      y,
      z + dz,
      x + dx + lean,
      y + h,
      z + dz,
      x - dx + lean,
      y + h,
      z - dz,
    )
    forest.uv.push(u, 0, v, 0, v, 1, u, 1)
    for (const scale of [0.68, 0.73, 1.27, 1.15])
      forest.colors.push(scale * tone.r, scale * tone.g, scale * tone.b)
    forest.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
  }
  function range(radius, depth, base, amp, phase, rock, light, mist, snow) {
    const rows = 32,
      n = 1344,
      stride = rows + 1,
      start = positions.length / 3
    const stone = new T.Color(rock),
      day = new T.Color(light),
      haze = new T.Color(mist)
    const points = new Array(n * stride)
    for (let j = 0; j < n; j++) {
      const a = (TAU * j) / n,
        u = Math.sin(a),
        v = Math.cos(a)
      const sample = (s) => noise(phase + (u * s) / 83, (v * s) / 83)
      const height =
        base +
        amp *
          (0.45 * Math.cos(a * 7 + phase) +
            0.29 * Math.sin(15 * a + phase) +
            0.35 * sample(6) +
            0.24 * sample(20) +
            0.1 * sample(51) +
            0.041 * sample(99) +
            0.014 * sample(182))
      const ridge = radius + sample(8) * depth * 0.28
      const bend = 0.055 * sample(4) + 0.023 * Math.sin(phase + a * 18)
      const spur = sample(13)
      for (let i = 0; i <= rows; i++) {
        const t = i / rows,
          r = ridge - depth * (1 - t)
        const a1 = a + (1 - t) * (bend + 0.009 * Math.sin(35 * a + 6 * t))
        const fold = noise(u * 0.115 + phase, v * 0.115 - 0.088 * t)
        const vein = noise(u * 0.49 + phase + 0.042 * t, v * 0.49 - 0.127 * t)
        const shale = noise(u * 1.63 + 0.19 * t, v * 1.63 + 0.26 * t)
        const y =
          -3 +
          (height + 3) * t +
          Math.sin(t * Math.PI) * amp * (0.41 * fold + 0.2 * spur + 0.063 * vein + 0.016 * shale)
        const p = V(Math.sin(a1) * r, y, Math.cos(a1) * r)
        points[j * stride + i] = p
        positions.push(p.x, p.y, p.z)
        if (i < rows) {
          const l = start + j * stride + i,
            r = start + ((j + 1) % n) * stride + i
          indices.push(l, r, l + 1, r, r + 1, l + 1)
        }
      }
    }
    const normal = V(),
      across = V(),
      up = V(),
      tint = new T.Color(),
      ice = new T.Color(),
      glow = new T.Color(0xfff9e8)
    const conifer = new T.Color(radius > 120 ? 0x598195 : 0x2d645a)
    for (let j = 0; j < n; j++) {
      for (let i = 0; i <= rows; i++) {
        const k = j * stride + i,
          p = points[k]
        across.subVectors(points[((j + 1) % n) * stride + i], points[((j + n - 1) % n) * stride + i])
        up.subVectors(points[i === rows ? k : k + 1], points[i === 0 ? k : k - 1])
        normal.crossVectors(across, up).normalize()
        if (normal.y < 0) normal.negate()
        const facing = ease(normal.dot(sun) * 1.09 + 0.085)
        const fleck = noise(p.x * 0.032 + p.y * 0.017, p.z * 0.032 - p.y * 0.022)
        tint.copy(stone).lerp(day, facing)
        if (snow) {
          const frost =
            (p.y - base) / amp +
            0.145 * noise(p.x * 0.008, p.z * 0.008) +
            0.072 * fleck +
            0.17 * (normal.y - 0.44)
          ice.setHex(0xb1d1e5).lerp(glow, facing)
          tint.lerp(ice, ease((frost - 0.39) * 4.9))
        }
        const fog = 0.9 * ease(1 - p.y / (base * 1.35))
        const grove = noise(p.x * 0.0024, p.z * 0.0024) + 0.29 * noise(p.x * 0.011, p.z * 0.011)
        if (!snow) tint.lerp(conifer, 0.4 * ease(0.45 + grove))
        tint.multiplyScalar(1 + 0.064 * fleck).lerp(haze, fog)
        colors.push(tint.r, tint.g, tint.b)
        if (snow || i < 11) continue
        // Group the trees into stands, with lighter clearings between them.
        const cover = ease(0.54 + grove)
        if (rand() > (0.012 + 0.38 * cover) * (i === rows ? 0.68 : 1)) continue
        const height = rand(1.15, 3.45) * (0.75 + 0.38 * cover)
        const tone = conifer
          .clone()
          .lerp(tint, 0.3)
          .lerp(haze, 0.7 * fog + (radius > 120 ? 0.13 : 0.02))
          .multiplyScalar(rand(0.87, 1.21) + facing * 0.24)
        fir(p.x, p.y - 0.23 * height, p.z, height, rand(0.23, 0.39), tone)
      }
    }
  }
  range(198, 60, 46, 23, 0.22, 0x819ac2, 0xffdeca, 0xc9e5ee, true)
  range(148, 45, 31, 16, 3.5, 0x5486ad, 0x8ebbb8, 0xb4dce5, false)
  range(103, 37, 18, 10, 1.1, 0x357981, 0xa5c97e, 0x8fbcab, false)
  const deep = new T.Color(0x24574e),
    leaf = new T.Color(0x63985e)
  for (let i = 0; i < 320; i++) {
    const a = rand(0, TAU),
      x = Math.sin(a) * rand(34, 59),
      z = Math.cos(a) * rand(55, 88)
    if ((Math.abs(x) < 26 && z < 82) || Math.hypot(x, z + 72) < 69) continue
    if (z < -1 && Math.abs(x)<58) continue
    fir(
      x > 24 && x < 35 && z > 0 && z < 24 ? x + 10 : x,
      -0.28,
      z,
      rand(4.6, 13),
      rand(0.23, 0.37),
      deep.clone().lerp(leaf, rand()),
    )
  }
  foothills(fir)
  function draw(name, data, options) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3))
    if (data.uv) geo.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
    geo.setIndex(data.indices)
    const material = new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      fog: false,
      ...options,
    })
    mesh(scene, geo, material, 0, 0, 0, false).name = name
  }
  draw('valley', { positions, colors, indices })
  draw('hillside forest', forest, { ...foliageMaps(atlas, '#bfc6c4'), alphaTest: 0.4 })
  const local = group(scene),
    cream = 0xffefcb,
    scarlet = 0xd34538
  for (let j = -10; j <= 10; j++) {
    box(local, j * 2.45, 0.63, 65, 0.16, 1.26, 0.16, cream, 0.035)
    if (j >= -2 && j < 2) {
      for (const side of [-1, 1])
        rod(
          local,
          [j * 2.45, 0.7 + side * 0.29, 64.965],
          [(j + 1) * 2.45, 0.7 - side * 0.29, 64.965],
          0.062,
          scarlet,
        )
    }
    for (let h of [0.43, 0.99]) box(local, j * 2.45, h, 65.05, 2.46, 0.15, 0.09, cream)
  }
  bake(local)
  local.traverse((o) => {
    o.castShadow = false
  })
}
