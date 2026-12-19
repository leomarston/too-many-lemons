import { T, V, PI, TAU, group, ball, box, rod, ring, mesh, bake, clamp } from '../core.js'
const cream = 0xfff1d9
export { loft, stroke, finish, bell, cutHair, accessories }
const pow = (a, k) => Math.sign(a) * Math.abs(a) ** k
function curve(points) {
  return new T.CatmullRomCurve3(
    points.map((a) => V(...a)),
    false,
    'catmullrom',
    0.43,
  )
}
// Sweep a soft cross section along the garment profile. Deform the surface
// before computing normals so seams and folds take light from either side.
function loft(p, rows, color, { round = 1, warp, steps = 3, segments = 32, focus = 0 } = {}) {
  const sides = segments,
    levels = (rows.length - 1) * steps,
    q = curve(rows.map(([y, x, z = x]) => [x, y, z]))
  const off = curve(rows.map(([y, x, z, a = 0, b = 0]) => [a, 0, b]))
  const xyz = [],
    ix = []
  for (let i = 0; i <= levels; i++) {
    const t = i / levels,
      r = q.getPoint(t),
      shift = off.getPoint(t)
    for (let j = 0; j < sides; j++) {
      const theta = (j * TAU) / sides,
        a = focus ? theta - focus * Math.sin(theta) : theta,
        u = i * sides + j,
        v = i * sides + ((j + 1) % sides)
      const pt = V(
        r.x * pow(Math.sin(a), round) + shift.x,
        r.y,
        r.z * pow(Math.cos(a), round) + shift.z,
      )
      if (warp) warp(pt, a, t)
      xyz.push(pt.x, pt.y, pt.z)
      if (i) ix.push(u - sides, v - sides, u, v - sides, v, u)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return mesh(p, geo, color)
}
// Tapered strokes with parallel-transport frames give hair, fingers and
// eyebrow arches smooth tips without bead joints.
function stroke(p, points, color, depth = 1) {
  const path = curve(points.map((a) => a.slice(0, 3))),
    n = (points.length - 1) * 5
  const g = new T.TubeGeometry(path, n, 1, 12, false),
    a = g.attributes.position
  for (let j = 0; j <= n; j++) {
    const c = path.getPointAt(j / n),
      t = path.getUtoTmapping(j / n) * (points.length - 1)
    const k = Math.min(points.length - 2, Math.floor(t))
    const r = T.MathUtils.lerp(points[k][3], points[k + 1][3], t - k)
    for (let i = 0; i <= 12; i++) {
      const h = 13 * j + i
      a.setXYZ(
        h,
        c.x + (a.getX(h) - c.x) * r,
        c.y + (a.getY(h) - c.y) * r,
        c.z + (a.getZ(h) - c.z) * r * depth,
      )
    }
  }
  g.computeVertexNormals()
  return mesh(p, g, color)
}
function finish(g, shade) {
  bake(g)
  if (shade)
    for (const part of g.children) {
      const { position: p, color: c } = part.geometry.attributes
      for (let i = 0; i < c.count; i++) {
        const k = shade(p.getX(i), p.getY(i), p.getZ(i))
        c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k)
      }
    }
}
const bell = (x, w) => Math.exp(-((x / w) ** 2))

function hairstyle(head, hair) {
  const base = group(head)
  ball(base, 0, 18, -31, 88, 92, 74, hair)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.41,
      s = Math.sin(a),
      c = Math.cos(a)
    stroke(
      base,
      [
        [s * 42, 80, -c * 50, 19],
        [s * 69, 37, -c * 76, 29],
        [s * 75, -9, -c * 82, 23],
        [s * 68, -47, -c * 70, 16],
        [s * 54, -74 + 3 * i * i, -c * 60, 2],
      ],
      hair,
    )
  }
  for (const s of [-1, 1]) {
    stroke(
      base,
      [
        [s * 42, 78, 6, 20],
        [s * 74, 54, 17, 20],
        [s * 80, 14, 22, 10],
        [s * 82, -12, 19, 1],
      ],
      hair,
    )
    for (let j = 0; j < 3; j++) {
      const x = (81 - j * 5) * s,
        z = 19 - j * 36
      stroke(
        base,
        [
          [16 * s, 91, -11, 14],
          [x * 0.78, 77, z, 21],
          [x, 54, z - 6, 21],
          [x * 1.13, 23, z - 15, 12],
          [x * 1.08, 5 + j * 4, z - 25, 1],
        ],
        hair,
      )
    }
  }
  finish(base)
  const top = group(head)
  ball(top, -14, 81, -9, 68, 50, 70, hair)
  for (let i = -2; i <= 2; i++) {
    const a = 0.54 * i
    stroke(
      top,
      [
        [0, 105, -9, 20],
        [52 * Math.sin(a), 98, -54 * Math.cos(a), 26],
        [81 * Math.sin(a), 70, -81 * Math.cos(a), 23],
        [85 * Math.sin(a), 33, -99 * Math.cos(a), 15],
        [90 * Math.sin(a), 15, -101 * Math.cos(a), 0.6],
      ],
      hair,
    )
  }
  const locks = [
    [
      [39, 82, 43, 9],
      [9, 110, 44, 23],
      [-31, 108, 52, 25],
      [-74, 94, 46, 14],
      [-104, 103, 44, 0.4],
    ],
    [
      [37, 79, 50, 10],
      [9, 102, 58, 20],
      [-35, 79, 71, 24],
      [-68, 66, 61, 15],
      [-95, 73, 52, 0.4],
    ],
    [
      [38, 78, 50, 7],
      [14, 95, 67, 16],
      [-14, 80, 78, 21],
      [-42, 57, 81, 15],
      [-73, 54, 73, 0.4],
    ],
    [
      [28, 77, 48, 11],
      [55, 78, 43, 19],
      [79, 60, 36, 18],
      [92, 42, 28, 10],
      [106, 41, 24, 0.4],
    ],
    [
      [37, 76, 48, 2],
      [28, 79, 79, 7],
      [14, 72, 92, 5],
      [7, 52, 99, 0.5],
    ],
  ]
  const shades = [1.13, 0.98, 1.09, 0.95, 0.83]
  locks.forEach((l, i) => stroke(top, l, new T.Color(hair).multiplyScalar(shades[i]), 0.84))
  finish(top, (x, y) => 0.68 + 0.34 * clamp((y - 40) / 49))
  return [base, top]
}
// Build a cut only when selected. All the locks are neutral so a dye change
// only updates two materials. The crown tucks under a hat. Tails stay out.
function cutHair(head, cut) {
  if (!cut) return hairstyle(head, 0xffffff)
  const base = group(head),
    crown = group(head),
    tails = group(head)
  const white = 0xffffff
  // Lower the hairline behind the ears, leaving the temples and eyes open.
  function cap(p, height, width, depth, bottom, color) {
    loft(
      p,
      [
        [0, 0],
        [0, width * 0.92, depth * 0.9],
        [0.06, width, depth],
        [0.44, width * 0.99, depth * 0.98],
        [0.73, width * 0.87, depth * 0.86],
        [0.93, width * 0.55, depth * 0.54],
        [1, 0],
      ],
      color,
      {
        segments: 48,
        steps: 4,
        warp: (v, a, t) => {
          const front = Math.max(0, Math.cos(a))
          const low = bottom + (53 - bottom) * front ** 2.1 - 8 * Math.max(0, -Math.cos(a))
          v.y = low + (height - low) * v.y
          v.z -= 10
          if (t < 0.58) {
            v.x *= 1 - 0.11 * clamp(-v.y / 66)
            v.z *= 1 - 0.12 * clamp(-v.y / 66)
          }
        },
      },
    )
  }
  for (const s of [-1, 1])
    stroke(
      base,
      [
        [s * 70, 48, 15, 18],
        [s * 82, 24, 14, 12],
        [s * 82, -4, 13, 6],
        [s * 82, -14, 13, 1],
      ],
      0xe8e8e8,
    )
  cap(
    base,
    cut === 3 ? 98 : 104,
    cut === 3 ? 86 : 90,
    cut === 3 ? 90 : 94,
    cut === 3 ? -39 : -55,
    0xeaeaea,
  )
  if (cut === 3) {
    // Close crop with a curved line-up and a short, darker fade.
    cap(crown, 105, 89, 94, -13, white)
    for (const s of [-1, 1])
      stroke(
        base,
        [
          [s * 63, 52, 36, 12],
          [s * 79, 32, 25, 9],
          [s * 82, 1, 17, 3],
        ],
        0xd2d2d2,
      )
  } else if (cut === 1) {
    // Nest the coils in offset rows, with less volume at the nape.
    ball(crown, 0, 75, -6, 93, 63, 95, 0xf6f6f6)
    for (const [row, count, r, y, size] of [
      [0, 14, 87, 53, 25],
      [1, 11, 76, 90, 30],
      [2, 7, 48, 121, 27],
      [3, 3, 16, 132, 22],
    ]) {
      for (let i = 0; i < count; i++) {
        const a = ((i + 0.43 * row) * TAU) / count,
          c = Math.cos(a)
        const h =
          y + 18 * Math.min(c, 0) + Math.sin(i * 7.7) * 5 + (row === 0 ? 14 * Math.max(0, c) : 0)
        const b = size + 2 * Math.cos(i * 3.6 + row)
        ball(
          crown,
          r * Math.sin(a),
          h,
          r * c - 6,
          b,
          b * 0.98,
          b,
          i % 3 === 0 ? white : i % 3 === 1 ? 0xf2f2f2 : 0xe6e6e6,
        )
      }
    }
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.38
      ball(
        base,
        76 * Math.sin(a),
        -18 + 24 * (1 - Math.cos(a)),
        -79 * Math.cos(a) - 8,
        21,
        29,
        20,
        0xe7e7e7,
      )
    }
  } else {
    const bob = cut === 4,
      loose = cut === 5
    if (bob) {
      // A tucked-under hem and two face-framing locks.
      loft(
        tails,
        [
          [-101, 0],
          [-98, 75, 43],
          [-88, 99, 57],
          [-64, 103, 62],
          [13, 98, 67],
          [68, 73, 47],
          [89, 0],
        ],
        0xe5e5e5,
        {
          warp: (v, a) => {
            v.z -= 48
            v.y += 6 * Math.cos(7 * a) * bell(v.y + 95, 22)
          },
        },
      )
    }
    if (cut === 2) {
      ball(tails, 0, 4, -108, 33, 32, 28, white)
      stroke(
        tails,
        [
          [0, 8, -105, 23],
          [0, 22, -135, 34],
          [0, 3, -156, 38],
          [0, -58, -163, 32],
          [0, -107, -177, 21],
          [0, -124, -205, 1],
        ],
        white,
      )
      stroke(
        tails,
        [
          [15, 19, -133, 13],
          [24, -27, -154, 18],
          [26, -76, -161, 13],
          [28, -104, -190, 1],
        ],
        0xe1e1e1,
      )
    }
    if (cut === 6) {
      for (const s of [-1, 1]) {
        ball(tails, 93 * s, 5, -62, 47, 46, 47, 0xf4f4f4)
        for (let j = 0; j < 9; j++) {
          const a = (TAU * j) / 9
          ball(
            tails,
            s * (96 + 35 * Math.sin(a)),
            5 + 35 * Math.cos(a),
            -61 + 11 * Math.sin(2 * a),
            20,
            22,
            22,
            j % 2 ? white : 0xe9e9e9,
          )
        }
      }
    }
    ball(crown, 0, 72, -10, 87, 44, 89, 0xf5f5f5)
    for (const s of [-1, 1]) {
      const part = loose ? -3 : 19
      for (let j = 0; j < 3; j++) {
        stroke(
          crown,
          [
            [part, 90, 17 - j * 21, 13],
            [part + 32 * s, 95 - j * 6, 46 - j * 26, 23],
            [s * 69, 76 - j * 7, 37 - j * 22, 23],
            [s * 85, 47 - j * 6, 19 - j * 19, 18],
            [s * 85, 26 - j * 8, -20 - j * 19, 1],
          ],
          j === 1 ? 0xececec : white,
        )
      }
      stroke(
        crown,
        [
          [part, 80, 57, 9],
          [part + s * 23, 86, 67, 20],
          [s * 56, 68, 67, 22],
          [s * 80, 47, 49, 16],
          [s * (loose ? 109 : 96), loose ? 47 : 29, 29, 1],
        ],
        white,
        0.84,
      )
      if (bob || loose) {
        stroke(
          base,
          [
            [s * 62, 55, 40, 13],
            [s * 80, 29, 44, 19],
            [s * 88, -15, 37, 19],
            [s * 91, -52, 31, loose ? 10 : 18],
            [s * (loose ? 105 : 74), loose ? -46 : -95, 26, 1],
          ],
          white,
        )
        if (bob)
          stroke(
            base,
            [
              [s * 70, 48, -7, 18],
              [s * 86, 4, -7, 22],
              [s * 86, -57, 1, 23],
              [s * 71, -92, 3, 5],
            ],
            0xf7f7f7,
          )
      } else
        stroke(
          base,
          [
            [s * 67, 48, 36, 12],
            [s * 83, 23, 32, 9],
            [s * 81, -14, 30, 6],
            [s * 88, -34, 32, 1],
          ],
          white,
        )
    }
  }
  finish(base, (x, y) => 0.73 + 0.27 * clamp((y + 68) / 111))
  finish(crown, (x, y) => 0.76 + 0.24 * clamp((y - 36) / 63))
  finish(tails, (x, y) => 0.71 + 0.29 * clamp((y + 112) / 104))
  return [base, crown, tails]
}

function accessories(head, dye, raised = false) {
  const visor = group(head),
    bucket = group(head),
    paper = group(head)
  loft(
    visor,
    [
      [30, 96, 97],
      [35, 99, 99],
      [56, 97, 96],
      [62, 93, 94],
    ],
    dye,
  )
  loft(
    visor,
    [
      [38, 99, 100],
      [43, 99, 100],
    ],
    cream,
  )
  ball(visor, 0, 30, 85, 91, 6, 60, dye).rotation.x = 0.115
  loft(
    bucket,
    [
      [23, 0],
      [23, 123, 125],
      [28, 129, 130],
      [56, 97, 98],
      [108, 85, 86],
      [117, 76, 77],
      [119, 0],
    ],
    0xffd897,
  )
  loft(
    bucket,
    [
      [61, 98, 99],
      [78, 94, 95],
    ],
    dye,
  )
  const band = group(paper, 0, 58, 0)
  band.rotation.z = 0.197
  loft(
    band,
    [
      [-12, 0],
      [-12, 94, 103],
      [-6, 95, 104],
      [41, 80, 95],
      [69, 38, 89],
      [73, 0, 85],
    ],
    cream,
    { round: 0.73 },
  )
  for (let y of [10, 21])
    loft(
      band,
      [
        [y, 94 - 0.32 * y, 105 - 0.18 * y],
        [y + 6, 92 - 0.32 * y, 104 - 0.18 * y],
      ],
      dye,
      { round: 0.73 },
    )
  const shades = group(head),
    specs = group(head)
  for (const glasses of [shades, specs]) {
    const c = glasses === shades ? 0x171f32 : 0x532920
    rod(glasses, [-16, 6, 109], [16, 6, 109], 3, c)
    for (const s of [-1, 1]) {
      rod(glasses, [s * 65, 10, 99], [s * 86, 3, -7], 3.8, c)
      const lens = group(glasses, s * 34, 0, 105)
      lens.rotation.y = s * 0.21
      if (glasses === shades) {
        box(lens, 0, 0, 0, 68, 50, 12, c, 6)
        box(lens, 0, 1, 5, 59, 41, 5, 0x233450, 2)
        box(lens, 12, 4, 8, 10, 26, 1, 0x6ca1c3).rotation.z = -0.66
      } else ring(lens, 0, 0, 0, 29, 3.4, c).rotation.x = 0
    }
  }
  if (raised) {
    visor.position.y = 14
    bucket.position.y = 18
    paper.position.y = 6
    specs.position.z = shades.position.z = 7
    specs.position.y = shades.position.y = -1
  }
  const hats = [visor, bucket, paper],
    eyewear = [shades, specs]
  for (const o of [...hats, ...eyewear]) finish(o)
  return ({ hat, glasses }) => {
    hats.forEach((o, i) => (o.visible = i === hat))
    eyewear.forEach((o, i) => (o.visible = i === glasses))
  }
}
