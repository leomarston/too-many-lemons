import { T, PI, TAU, group, mesh, ball, blob, cyl, ring, rod } from './core.js'

// These get baked with the rest of the furniture, including the window light.
const leaves = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
const greens = [0x408652, 0x80b743, 0x25684a, 0x569e49, 0x9cc950]
const radial = (a, r, h) => [r * Math.cos(a), h, r * Math.sin(a)]

// Sweep a folded blade along an arch. The rim, midrib and dark leaf base
// are vertex colours so the whole room shares a single draw for foliage.
function blade(g, at, a, reach, rise, width, bow, color, edge = null, roundness = 0.74) {
  const xyz = [],
    rgb = [],
    faces = []
  const base = new T.Color(color),
    rim = edge && new T.Color(edge)
  const sections = edge ? [-1, -0.84, -0.09, 0, 0.09, 0.84, 1] : [-1, -0.09, 0, 0.09, 1]
  const stride = sections.length
  for (let j = 0; j <= 8; j++) {
    const t = j / 8,
      curve = 4 * t * (1 - t)
    const half = width * (0.012 + Math.sin(PI * t) ** roundness * (1.1 - 0.22 * t))
    for (let k = 0; k < stride; k++) {
      const s = sections[k],
        fold = Math.abs(s)
      xyz.push(
        reach * t + bow * curve * 0.24 - rise * half * fold * 0.32,
        rise * t + bow * curve + half * (fold * 0.34 + 0.24 * s * Math.sin(a * 3 + t * 3)),
        half * s,
      )
      const c = rim && fold === 1 ? rim : base
      const light = (0.48 + 0.59 * t) * (s === 0 ? 1.48 : s < 0 ? 0.89 : 1)
      rgb.push(c.r * light, c.g * light, c.b * light)
      if (j && k) {
        const i = j * stride + k
        faces.push(i - stride - 1, i, i - 1, i - stride - 1, i - stride, i)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  mesh(g, geo, leaves, ...at).rotation.y = -a
}

function pot(g, r, h, foot, body, trim) {
  blob(g, 0, 0.005, 0, foot * 6, foot * 6)
  cyl(g, 0, 0.025, 0, foot * 1.25, foot * 1.19, 0.05, trim, 24)
  cyl(g, 0, 0.5 * h + 0.02, 0, r, foot, h - 0.04, body, 24)
  cyl(g, 0, h - 0.03, 0, r + 0.012, r + 0.01, 0.054, trim, 24)
  ring(g, 0, h, 0, r, 0.013, body)
  cyl(g, 0, h, 0, r - 0.011, r - 0.011, 0.009, 0x4c2e23, 24)
  const soil = group(g, 0, h, 0)
  for (let i = 0; i < 22; i++) {
    const at = radial(i * 2.4, r * (0.24 + 0.61 * Math.sqrt(i / 22)), 0.004)
    const size = r * (0.067 + 0.024 * Math.sin(i * 8))
    ball(soil, ...at, size, size * 0.46, size * 0.78, i % 4 ? 0x714432 : 0xb88961, true)
  }
  return soil
}

function snake(g) {
  const soil = pot(g, 0.236, 0.385, 0.186, 0xca8956, 0x754331)
  for (let i = 0; i < 9; i++)
    ring(g, 0, 0.069 + i * 0.031, 0, 0.19 + i * 0.0048, 0.014, i % 4 === 0 ? 0xba7240 : 0xefba76)
  for (let i = 0; i < 17; i++) {
    const a = i * 2.4,
      t = i / 17
    blade(
      soil,
      radial(a, 0.024 + t * 0.144, 0),
      a,
      0.06 + 0.24 * t,
      1.06 - 0.64 * t + 0.13 * Math.cos(i * 8),
      0.066 + 0.017 * t,
      0.04,
      [0x489566, 0x327856, 0x639a52][i % 3],
      0xd7de6c,
      0.45,
    )
  }
}

function pothos(g) {
  const soil = pot(g, 0.25, 0.32, 0.192, 0xffedcd, 0x75ab95)
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4
    blade(
      soil,
      radial(a, 0.05, 0.002),
      a,
      0.16 + 0.017 * i,
      0.33 - i * 0.031,
      0.108,
      0.12,
      greens[i % 5],
      null,
      0.55,
    )
  }
  // The shelf faces -Z. Two shoots spill over the lip at different lengths.
  for (const side of [-1, 1]) {
    let last = [0, 0, 0]
    for (let i = 0; i < (side > 0 ? 7 : 10); i++) {
      const at = [
        side * (0.128 + 0.056 * Math.sin(i * 1.35)),
        0.066 - i * 0.146,
        -0.405 + 0.03 * Math.cos(i),
      ]
      if (!i) at[2] = -0.266
      rod(soil, last, at, 0.013, 0x60963e, 0.01, 6)
      blade(
        soil,
        at,
        i % 2 ? -0.43 : PI + 0.52,
        0.17,
        -0.191,
        0.106,
        0.052,
        greens[(i + side + 1) % 5],
        null,
        0.55,
      )
      last = at
    }
  }
}

function rosette(g) {
  const soil = pot(g, 0.308, 0.22, 0.18, 0x35857e, 0x94c7b8)
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4,
      t = i / 24
    blade(
      soil,
      [0, t * 0.095, 0],
      a,
      0.409 - 0.372 * t,
      0.062 + 0.253 * t,
      0.123 - 0.076 * t,
      -0.048,
      [0x428f83, 0x56b299, 0x96cf99][Math.floor(i / 8)],
      0xe9b491,
      0.55,
    )
  }
}

function basil(g) {
  const soil = pot(g, 0.237, 0.332, 0.16, 0xcc6240, 0xed9566)
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      h = 0.68 - i * 0.054
    const top = radial(a, 0.034 + 0.041 * i, h)
    rod(soil, [0, 0, 0], top, 0.015, 0x8da83c, 0.01, 6)
    for (let j = 0; j < 3; j++) {
      const at = top.map((v) => v * (0.5 + j * 0.25))
      for (const s of [0, PI])
        blade(
          soil,
          at,
          a + s + j * 1.55,
          0.277 - j * 0.05,
          j * 0.094 - 0.072,
          0.102 - j * 0.014,
          0.09,
          greens[(j + i) % 5],
          null,
          0.61,
        )
    }
  }
}

function citrus(g) {
  const soil = pot(g, 0.212, 0.352, 0.151, 0xf6dcb2, 0xbb6639)
  for (let i = 0; i < 3; i++)
    ring(g, 0, 0.22 + i * 0.024, 0, 0.187 + i * 0.005, 0.005, i === 1 ? 0xaf5634 : 0xeaa466)
  const trunk = [
    [-0.016, 0, 0],
    [0.03, 0.22, 0.018],
    [-0.04, 0.427, 0.01],
    [0.048, 0.66, -0.02],
    [0.014, 0.88, 0],
  ]
  for (let i = 1; i < trunk.length; i++)
    rod(soil, trunk[i - 1], trunk[i], 0.041 - i * 0.006, 0x754129, 0.035 - i * 0.006, 9)
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4,
      t = i / 11
    const fork = trunk[i < 4 ? 2 : 3]
    const branch = radial(a, 0.34 - 0.23 * t, 0.56 + t * 0.483 + 0.076 * Math.sin(i * 7))
    const joint = radial(a, 0.17 - 0.092 * t, branch[1] - 0.162)
    rod(soil, fork, joint, 0.018, 0x80462a, 0.012, 7)
    rod(soil, joint, branch, 0.013, 0x6d632f, 0.006, 7)
    for (let j = 0; j < 9; j++) {
      const at = branch.map((v, k) => v + (joint[k] - v) * (j % 3) * 0.31)
      blade(
        soil,
        at,
        a + 2.4 * j,
        0.188 + 0.062 * Math.cos(i + j),
        0.146 - 0.036 * j,
        0.065,
        0.046,
        greens[(j + i * 3) % 5],
      )
    }
    if (i % 3 !== 0) {
      const [x, y, z] = branch
      rod(soil, branch, [x, y - 0.094, z], 0.007, 0x497a35)
      ball(soil, x, y - 0.124, z, 0.067, 0.062, 0.067, i % 2 ? 0xff921b : 0xffb518)
    }
  }
}

function cactus(g) {
  const soil = pot(g, 0.264, 0.282, 0.18, 0x347685, 0xeab654)
  for (const [x, y, z, r, h, tilt] of [
    [0, 0.242, 0, 0.171, 0.309, 0],
    [0, 0.582, 0.134, 0.119, 0.2, -0.54],
    [0.015, 0.421, -0.173, 0.106, 0.171, 0.77],
    [-0.092, 0.129, -0.129, 0.108, 0.156, 0.37],
  ]) {
    const pad = group(soil, x, y, z)
    pad.rotation.x = -tilt
    ball(pad, 0, 0, 0, 0.08, h, r, 0x479568)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        const spot = ball(
          pad,
          -0.079 * Math.sqrt(1 - (k * k + j * j) * 0.18),
          j * h * 0.42,
          k * r * 0.42,
          0.013,
          0.018,
          0.013,
          0xdee998,
          true,
        )
        spot.rotation.x = 0.24
      }
    if (y > 0.4)
      for (let i = -1; i <= 1; i++)
        ball(pad, 0, h, i * 0.036, 0.031, 0.066, 0.03, 0xfc5860).rotation.x = i * 0.59
  }
}

const petal = new T.SphereGeometry(1, 10, 6)
function flowers(g, daisies) {
  const soil = daisies
    ? pot(g, 0.226, 0.364, 0.154, 0x638ca3, 0xffe4bc)
    : pot(g, 0.313, 0.366, 0.225, 0xc55536, 0xff9358)
  for (let i = 0; i < 16; i++) {
    const a = i * 2.4
    blade(
      soil,
      radial(a, 0.081, 0),
      a,
      0.195 + i * 0.012,
      0.37 - i * 0.028,
      daisies ? 0.048 : 0.121,
      0.116,
      greens[i % 5],
      null,
      daisies ? 0.82 : 0.46,
    )
  }
  for (let i = 0; i < (daisies ? 5 : 8); i++) {
    const a = i * 2.4,
      at = radial(a, 0.035 + 0.054 * i, 0.813 - 0.059 * i + 0.046 * Math.sin(i * 9))
    rod(soil, [0, 0, 0], at, 0.012, 0x639531, 0.01, 6)
    const flower = group(soil, ...at)
    flower.rotation.order = 'YXZ'
    flower.rotation.y = daisies ? 1.36 + Math.sin(a) * 0.88 : -2.1 + Math.sin(a) * 0.95
    flower.rotation.x = -0.69 + 0.3 * Math.cos(i)
    const count = daisies ? 10 : 6
    for (let j = 0; j < count; j++) {
      const angle = (j * TAU) / count
      const c = daisies ? (i % 2 ? 0xffc441 : 0xfff6da) : i % 2 ? 0xf63647 : 0xff735e
      const petalMesh = mesh(
        flower,
        petal,
        c,
        0.082 * Math.cos(angle),
        0.082 * Math.sin(angle),
        0.012,
      )
      petalMesh.scale.set(daisies ? 0.076 : 0.082, daisies ? 0.029 : 0.064, 0.025)
      petalMesh.rotation.z = angle
    }
    ball(flower, 0, 0, 0.023, 0.059, 0.059, 0.036, daisies ? 0xeb8b14 : 0xffbe31)
  }
}

const species = {
  snake,
  pothos,
  rosette,
  basil,
  citrus,
  cactus,
  daisy: (g) => flowers(g, true),
  geranium: (g) => flowers(g, false),
}
export function plant(parent, x, y, z, k, kind) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(k)
  species[kind](g)
}
