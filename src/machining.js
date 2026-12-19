import { PI, TAU, group, box, cyl, rod, ring, tube, metal, white, bake, ease } from './core.js'
import { studs } from './finish.js'

const pair = [-1, 1],
  rubber = 0x202734,
  trim = 0x657587,
  bead = 0xe6edf1,
  oxblood = 0x83252b,
  brass = 0xeeb04d
export function radial(p, x, y, z, r, n, s, side = 0) {
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n,
      u = Math.cos(a) * r,
      v = Math.sin(a) * r
    if (side) rod(p, [x, y + u, z + v], [x + side * s, y + u, z + v], s, metal, s * 0.81, 6)
    else rod(p, [x + u, y + v, z], [x + u, y + v, z + s], s, metal, s * 0.81, 6)
  }
}
export function baseUnit(body, root, id, w, d, motion) {
  const front = d * 0.5
  box(body, 0, 0.403, front - 0.082, w - 0.163, 0.536, 0.055, 0x88212b, 0.024)
  box(body, 0, 0.755, 0, w - 0.045, 0.026, d - 0.029, bead, 0.009)
  box(body, 0, 0.135, 0, w - 0.115, 0.07, d - 0.113, trim, 0.013)
  for (const s of pair) {
    for (const j of pair) {
      const x = s * (w / 2 - 0.091),
        z = j * (d / 2 - 0.082)
      cyl(body, x, 0.118, z, 0.065, 0.064, 0.045, metal)
      cyl(body, x, 0.654, z, 0.058, 0.058, 0.085, oxblood)
      cyl(body, x, 0.693, z, 0.062, 0.062, 0.027, metal)
    }
    const side = group(body, s * (w / 2 - 0.064), 0.437, 0)
    side.rotation.y = (s * PI) / 2
    box(side, 0, 0, 0.005, d - 0.243, 0.434, 0.02, trim, 0.01)
    box(side, 0, 0.003, 0.014, d - 0.257, 0.42, 0.018, 0xe4dbc5, 0.009)
    for (let j = 0; j < 4; j++) {
      box(side, 0, 0.046 - j * 0.053, 0.026, (d - 0.28) * 0.58, 0.032, 0.012, 0x574f49, 0.006)
      box(side, 0, 0.064 - j * 0.053, 0.032, (d - 0.28) * 0.598, 0.023, 0.029, white, 0.008).rotation.x =
        -0.22
    }
    studs(side, 0, 0, 0.023, d - 0.326, 0.336, 0.012)
  }
  // Separate drains and a supported receiver, leaving the nameplate readable.
  box(body, 0, 0.854, d * 0.34, w - 0.137, 0.031, 0.125, trim, 0.009)
  for (let j = -5; j <= 5; j++)
    box(body, (j * (w - 0.232)) / 10, 0.871, d * 0.337, 0.018, 0.006, 0.094, rubber, 0.003)
}
const ironColor = 0x38424e
export function twistBowl(p) {
  const bowl = group(p, 0, 0, -0.042)
  for (const [y, r, t, c] of [
    [0.882, 0.249, 0.009, metal],
    [0.933, 0.244, 0.012, oxblood],
    [0.964, 0.233, 0.009, metal],
    [1.029, 0.291, 0.008, trim],
    [1.051, 0.283, 0.007, bead],
    [1.059, 0.154, 0.007, white],
  ])
    ring(bowl, 0, y, 0, r, t, c)
  for (let i = 0; i < 28; i++) {
    const a = (i * TAU) / 28
    rod(
      bowl,
      [Math.cos(a) * 0.174, 1.056, Math.sin(a) * 0.174],
      [Math.cos(a) * 0.216, 1.056, Math.sin(a) * 0.216],
      0.005,
      0xd17a1c,
    )
  }
  for (const s of pair)
    tube(
      bowl,
      [
        [0.265 * s, 1.03, -0.117],
        [0.346 * s, 1.027, -0.081],
        [0.347 * s, 1.027, 0.066],
        [0.265 * s, 1.03, 0.117],
      ],
      0.018,
      trim,
    )
}
// Whole fruit and cut halves share the same slots beneath the four knives.
export const cutSize = 0.746
export function cutSeat(i) {
  const row = [ -0.5, 0.5, -1.5, 1.5 ][Math.floor(i / 4)]
  return [((i % 4) - 1.5) * 0.195, 0.94 + 0.073 * cutSize, row * 0.111, 0]
}
export function leverDetails(body, head, lever, w, cut) {
  const dx = w * 0.5 - 0.107
  for (const s of pair) {
    const x = s * dx
    for (const y of [0.87, 1.463, 1.653]) cyl(body, x, y, -0.163, 0.06, 0.066, 0.062, trim)
    cyl(body, x, 0.917, -0.163, 0.049, 0.049, 0.033, brass)
    rod(body, [0.189 * s, 1.586, -0.158], [0.251 * s, 1.586, -0.158], 0.062, metal)
    rod(lever, [0.245 * s, 0.275, 0.519], [0.293 * s, 0.275, 0.519], 0.06, metal, 0.055, 24)
    rod(lever, [0.173 * s, 0.275, 0.519], [0.197 * s, 0.275, 0.519], 0.059, oxblood)
    const cx = cut ? x * 0.72 : x * 0.55
    cyl(head, cx, 0.151, -0.102, 0.024, 0.025, 0.367, metal, 16)
    cyl(body, cx, 1.51, -0.102, 0.044, 0.041, 0.091, trim)
    if (cut) box(head, s * 0.352, -0.016, 0, 0.042, 0.118, 0.421, trim, 0.008)
  }
  for (let j = -4; j <= 4; j++)
    rod(lever, [j * 0.036, 0.275, 0.519], [j * 0.036 + 0.007, 0.275, 0.519], 0.054, 0xa5262b, 0.054, 18)
  studs(body, 0, 1.593, -0.103, w - 0.166, 0.056, 0.014)
  if (!cut) {
    ring(body, 0, 0.991, 0, 0.218, 0.012, bead)
    ring(head, 0, -0.05, 0, 0.212, 0.014, trim)
    cyl(head, 0, 0.085, 0, 0.089, 0.114, 0.078, trim, 32)
  } else {
    for (let j = 0; j < 4; j++) box(body, (j - 1.5) * 0.195, 0.941, 0, 0.012, 0.005, 0.489, 0x86412d)
  }
}
export function millDetails(p, root, rotor, motion) {
  for (const s of pair) {
    box(p, 0, 1.642, -0.048 + s * 0.324, 0.914, 0.041, 0.041, trim, 0.012)
    box(p, s * 0.436, 1.642, -0.048, 0.045, 0.041, 0.686, trim, 0.012)
    rod(p, [s * 0.365, 1.184, 0], [s * 0.478, 1.184, 0], 0.119, trim, 0.092, 32)
    const wheel = group(root, 0, 1.41, -0.048 + s * 0.127)
    rod(wheel, [-0.395, 0, 0], [0.395, 0, 0], 0.121, metal, 0.121, 32)
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12
      box(wheel, 0, 0.121 * Math.sin(a), 0.121 * Math.cos(a), 0.779, 0.023, 0.024, trim).rotation.x = -a
    }
    bake(wheel)
    motion.push((p) => (wheel.rotation.x = s * p * TAU * 2))
  }
  studs(p, 0, 1.106, 0.213, 0.66, 0.33, 0.017)
  for (const y of [0.999, 1.067, 1.135, 1.203])
    box(p, 0, y + 0.016, 0.223, 0.515, 0.018, 0.04, 0xf85743, 0.005)
  rod(rotor, [0.05, 0, 0], [0.101, 0, 0], 0.093, brass, 0.085, 6)
  rod(rotor, [0.154, 0.302, 0], [0.19, 0.302, 0], 0.044, metal)
  for (let j = 0; j < 6; j++)
    rod(rotor, [0.038 + j * 0.019, 0.302, 0], [0.045 + j * 0.019, 0.302, 0], 0.04, trim)
}
export function hydraulic(p, head, w, h, d) {
  const r = w * 0.135
  // Nested sleeves span the head's full travel, including bottom dead centre.
  cyl(p, 0, h - 0.286, 0, r, r, 0.345, oxblood, 36)
  for (const y of [h - 0.463, h - 0.387, h + 0.398])
    cyl(p, 0, y, 0, r + 0.027, r + 0.027, 0.049, trim, 36)
  cyl(p, 0, h + 0.482, 0, r + 0.073, r + 0.077, 0.056, trim, 36)
  cyl(p, 0, h + 0.527, 0, r * 0.68, r * 0.73, 0.068, metal, 32)
  cyl(head, 0, 0.144, 0, r + 0.027, r + 0.065, 0.095, metal, 36)
  box(head, 0, -0.131, 0, w * 0.653, 0.044, d * 0.69, metal, 0.013)
  for (const s of pair) {
    const x = s * w * 0.367
    cyl(head, x, 0, 0.215, 0.078, 0.078, 0.228, trim, 28)
    box(head, s * w * 0.335, 0, 0.211, 0.162, 0.181, 0.155, trim, 0.016)
    for (const y of [0.927, h - 0.258]) {
      cyl(p, x, y, 0.215, 0.079, 0.079, 0.124, ironColor)
      cyl(p, x, y + 0.05, 0.215, 0.082, 0.082, 0.03, brass)
    }
    const right = s * w * 0.445
    tube(
      p,
      [
        [s * r, h + 0.31, 0],
        [right, h + 0.36, -0.14],
        [right, h + 0.142, -0.32],
        [right, 1.39, -0.32],
        [right, 0.955, -0.262],
        [right, 0.859, -0.214],
      ],
      0.034,
      rubber,
    )
    cyl(p, right, 0.905, -0.237, 0.054, 0.054, 0.095, metal)
    for (let i = 0; i < 3; i++)
      box(p, s * w * 0.437, 1.028 + i * 0.102, 0.221, 0.114, 0.043, 0.025, oxblood, 0.007)
    studs(p, s * w * 0.435, h - 0.091, d * 0.396, 0.108, 0.234, 0.017)
  }
  studs(p, 0, h + 0.022, d * 0.375, w * 0.739, 0.227, 0.018)
  for (let k = -3; k <= 3; k++)
    rod(p, [k * w * 0.086, 0.874, -d * 0.24], [k * w * 0.086, 0.874, d * 0.24], 0.024, trim)
}
