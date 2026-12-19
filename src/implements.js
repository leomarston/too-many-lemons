import { T, V, PI, mesh, group, tube, rod, box, ball, metal, white, red } from './core.js'

// Connect matching cross-sections with a continuous, open sheet of enamel.
function panel(parent, rows, color) {
  const g = new T.BufferGeometry(),
    triangles = []
  const n = rows[0].length
  for (let i = 1; i < rows.length; ++i) {
    for (let j = 1; j < n; ++j) {
      const k = i * n + j
      triangles.push(k - n - 1, k - 1, k, k - n - 1, k, k - n)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(rows.flat(2), 3))
  g.setIndex(triangles)
  g.computeVertexNormals()
  mesh(parent, g, new T.MeshLambertMaterial({ color, side: T.DoubleSide }))
}

export function quickScoop(root, sampleFruit) {
  const bowl = group(root)
  const marine = 0x1279ae,
    gold = 0xf4ad32
  // The back is tall enough for the tang. The cheeks taper down to a
  // shallow curved cutting edge at the mouth of the scoop.
  const profiles = [
    [-0.245, 0.186, 0.233],
    [-0.194, 0.194, 0.226],
    [0.03, 0.222, 0.19],
    [0.158, 0.235, 0.156],
    [0.256, 0.236, 0.095],
    [0.326, 0.229, 0.036],
  ].map(([z, w, h]) =>
    Array.from({ length: 25 }, (_, j) => {
      const t = (j - 12) / 12,
        a = t * 1.46
      return [w * Math.sin(a), h * (1 - Math.cos(a)) ** 1.32, z - 0.046 * t * t * Math.max(0, z / 0.326)]
    }),
  )
  const back = profiles[0]
  panel(bowl, profiles, marine)
  const cap = back.map(([x, y, z]) => [x, 0.211 + 0.024 * (1 - (x / 0.186) ** 2), z])
  panel(bowl, [back, cap], marine)
  tube(bowl, cap, 0.009, metal)
  tube(bowl, back, 0.009, metal)
  tube(bowl, profiles.at(-1), 0.0095, metal)
  for (const j of [0, 24]) {
    const edge = profiles.map((row) => row[j])
    tube(bowl, edge, 0.011, metal)
    tube(
      bowl,
      edge.slice(0, 5).map(([x, y, z]) => [x, y - 0.024, z]),
      0.005,
      white,
    )
  }
  for (const x of [-0.126, 0.126]) {
    rod(bowl, [x, 0.137, -0.258], [x, 0.137, -0.237], 0.014, metal)
    ball(bowl, x, 0.137, -0.236, 0.012, 0.012, 0.006, gold)
  }
  const handle = group(bowl, 0, 0.136, -0.242)
  handle.rotation.x = 0.21
  const grip = (from, to, r, rr, color) => rod(handle, [0, 0, -from], [0, 0, -to], r, color, rr, 32)
  grip(0, 0.061, 0.086, 0.043, metal)
  grip(0.049, 0.131, 0.045, 0.042, gold)
  grip(0.107, 0.152, 0.063, 0.057, 0x992326)
  grip(0.133, 0.331, 0.058, 0.062, red)
  grip(0.325, 0.367, 0.062, 0.067, red)
  grip(0.362, 0.388, 0.066, 0.04, 0xa12523)
  for (const z of [0.14, 0.32]) grip(z, z + 0.012, 0.062, 0.062, white)
  for (const [x, y, z, angle] of [
    [-0.082, 0.069, -0.13, 1.47],
    [0.081, 0.069, -0.134, 1.72],
    [-0.095, 0.069, 0.091, 1.34],
    [0.082, 0.068, 0.078, 1.87],
    [0, 0.157, -0.025, 0.21],
  ]) {
    const lemon = sampleFruit(bowl, x, y, z)
    lemon.rotation.y = angle
    lemon.scale.setScalar(0.93)
  }
  bowl.rotation.set(0.04, -0.49, -0.19)
}

export function wheelbarrow(body, bed) {
  const frame = 0x324155,
    axle = 0x172333,
    rubber = 0x212630
  // One central wheel between the two front forks and two rear skids.
  rod(body, [-0.16, 0.245, -0.526], [0.16, 0.245, -0.526], 0.033, metal)
  for (const side of [-1, 1]) {
    const x = side * 0.277
    const fork = [side * 0.137, 0.245, -0.526]
    const rear = [x, 0.6, 0.31]
    rod(body, fork, [side * 0.21, 0.535, -0.21], 0.031, frame)
    rod(body, fork, [side * 0.21, 0.545, 0.11], 0.024, metal)
    rod(body, [side * 0.21, 0.535, -0.31], rear, 0.036, frame)
    rod(body, rear, [x, 0.833, 0.728], 0.029, metal)
    rod(body, [x, 0.825, 0.69], [x, 0.907, 0.953], 0.038, rubber)
    for (let i = 0; i < 6; ++i)
      rod(
        body,
        [x, 0.837 + 0.012 * i, 0.733 + 0.038 * i],
        [x, 0.841 + 0.012 * i, 0.745 + 0.038 * i],
        0.041,
        0x444c54,
      )
    rod(body, [x, 0.898, 0.928], [x, 0.908, 0.961], 0.041, red)
    const foot = [side * 0.254, 0.04, 0.257]
    rod(body, rear, foot, 0.026, frame)
    rod(body, foot, [0.218 * side, 0.55, -0.12], 0.022, metal)
    box(body, ...foot, 0.107, 0.052, 0.168, axle, 0.023)
    rod(body, [side * 0.16, 0.245, -0.526], [side * 0.175, 0.245, -0.526], 0.04, 0xffba38, 0.04, 6)
  }
  for (const z of [-0.22, 0.22]) box(body, 0, 0.565, z, 0.625, 0.059, 0.078, frame, 0.016)
  rod(body, [-0.254, 0.198, 0.272], [0.254, 0.198, 0.272], 0.018, frame)

  // A rounded draw-formed tub, wider at the mouth, swept up over the tyre.
  const section = (w, front, rear, r, y, rise) => {
    const row = []
    for (let corner = 0; corner < 4; ++corner) {
      const x = (corner === 0 || corner === 3 ? 1 : -1) * (w - r)
      const z = corner < 2 ? rear - r : -front + r
      for (let j = 0; j <= 6; ++j) {
        const a = (PI / 2) * (corner + j / 6),
          depth = z + r * Math.sin(a)
        row.push([(x + r * Math.cos(a)) * (1 + 0.079 * depth), y + rise * Math.max(0, -depth / front), depth])
      }
    }
    return [...row, row[0]]
  }
  const rim = section(0.424, 0.587, 0.497, 0.119, 0.391, 0.055)
  const base = section(0.322, 0.359, 0.359, 0.073, 0.06, 0)
  const sides = [
    base,
    section(0.353, 0.393, 0.405, 0.092, 0.088, 0.006),
    section(0.413, 0.562, 0.491, 0.115, 0.362, 0.052),
    rim,
  ]
  panel(bed, sides, red)
  box(bed, 0, 0.04, 0, 0.644, 0.04, 0.718, 0xba3431, 0.018)
  const roll = new T.CatmullRomCurve3(
    rim.slice(0, -1).map((p) => V(...p)),
    true,
  )
  mesh(bed, new T.TubeGeometry(roll, 112, 0.019, 8, true), metal)
  for (const side of [-1, 1]) {
    for (const z of [-0.29, 0, 0.29]) {
      const outer = (x) => side * x * (1 + 0.079 * z)
      rod(bed, [outer(0.353), 0.092, z], [outer(0.414), 0.342, z], 0.012, 0xbe2827)
      rod(bed, [outer(0.406), 0.343, z], [outer(0.434), 0.343, z], 0.016, metal, 0.014, 8)
    }
    rod(bed, [side * 0.252, 0.329, 0.468], [side * 0.252, 0.329, 0.502], 0.016, metal)
  }
}
