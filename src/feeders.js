import { V, group, box, rod, bake, clamp, ease, PI, white, metal, red, dark } from './core.js'
import { fruit } from './hill.js'
import { half } from './press.js'
import { cutSize, cutSeat } from './machining.js'
import { has, hopperLimit, slideTime, available } from './progression.js'

// The cutting lever and press share a slide. Both halves of each cut travel
// together, then the first and second strokes flatten alternate rows.
function slide(parent) {
  const root = group(parent)
  const bed = group(root, 8.116, 1.051, 7.37)
  bed.rotation.z = 0.078
  box(bed, 0, 0, 0, 0.884, 0.031, 0.204, metal, 0.01)
  for (const side of [-1, 1]) {
    box(bed, 0, 0.035, 0.104 * side, 0.898, 0.076, 0.016, red, 0.005)
    rod(bed, [0.324 * side, -0.147, 0], [0.324 * side, -0.013, 0], 0.014, dark)
  }
  bake(bed)
  const template = half(root, false).root
  template.getObjectByName('tip-rind').name = 'cut lemon'
  const pieces = Array.from({ length: 32 }, (_, i) => {
    const o = i ? template.clone() : template
    if (i) root.add(o)
    return o
  })
  // Paired halves across the centre line, cut side down on the red disc.
  // Omit the four outside corners from the larger grid to clear the rim.
  const seats = [2, 3].map((radius) => {
    const slots = []
    for (let col = 0.5; col < radius; col++)
      for (let row = 0.5; row < radius; row++) {
        if (radius === 3 && col === 2.5 && row === 2.5) continue
        for (const sign of [-1, 1]) slots.push([col, sign * row])
      }
    return slots.sort(([x, z], [u, v]) => x * x + z * z - u * u - v * v)
  })
  let elapsed = 2,
    prior = 0
  return (dt, n, press, p, cutting) => {
    if (n > prior) elapsed = 0
    prior = n
    elapsed += dt
    if (cutting) n = cutting
    const dense = n > 8,
      step = dense ? 0.056 : 0.077
    const size = dense ? 0.371 : 0.507
    const gap = 1.328 - 0.247 * Math.sin(2 * PI * p) ** 2 - 0.051 - 0.9905
    pieces.forEach((o, i) => {
      const j = i >> 1,
        side = i % 2
      const spent = press ? ease((p - 0.208 - side * 0.5) / 0.085) : 0
      o.visible = j < n && spent < 1
      if (!o.visible) return
      const [col, row] = seats[Number(dense)][j]
      const endX = 7.53 + step * col * (side ? 1 : -1)
      const endZ = 7.03 + step * row
      const lane = side ? 1 : -1
      const startX = 8.52 - ((n - 1 - j) * 0.808) / Math.max(10, n - 1)
      const startZ = 7.37 + lane * 0.041
      const deck = (x) => 1.067 + 0.078 * (x - 8.116)
      if (cutting) {
        const [cx, cy, cz] = cutSeat(j)
        const lift = ease((p - 0.62) / 0.38)
        const separate = 0.01 * ease((p - 0.4) / 0.13)
        o.position.set(
          (8.68 + cx + lane * separate) * (1 - lift) + startX * lift,
          (0.067 + cy) * (1 - lift) + deck(startX) * lift + 0.128 * Math.sin(PI * lift),
          (7.03 + cz) * (1 - lift) + startZ * lift,
        )
        o.rotation.set(0, j * 1.81 * lift, (-lane * (1 - lift) * PI) / 2)
        o.scale.setScalar(cutSize + (size - cutSize) * lift)
        return
      }
      const a = ease((elapsed - j * 0.005) / (slideTime + 0.055))
      const b = ease((a - 0.37) / 0.63)
      const x = startX + (endX - startX) * a
      o.position.set(x, deck(x) * (1 - b) + 1.058 * b + 0.096 * Math.sin(PI * b), startZ * (1 - b) + endZ * b)
      o.rotation.set(0, j * 1.81, 0)
      o.scale.set(size, Math.min(size, gap / 0.118) * (1 - spent), size)
    })
  }
}
function hopper(parent) {
  const root = group(parent, 12.26, 1.423, 6.448)
  const rack = group(root)
  box(rack, 0, 0.02, 0, 1.065, 0.06, 0.729, dark, 0.015)
  for (const side of [-1, 1]) {
    box(rack, side * 0.539, 0.132, 0, 0.042, 0.265, 0.792, red, 0.01)
    box(rack, 0, 0.179, side * 0.389, 1.13, 0.041, 0.042, white, 0.01)
  }
  // The belt end is lower than the feed bin. Cleats take the fruit up
  // the incline and release it over the lip.
  const lift = group(rack, -0.431, -0.259, -0.828)
  lift.rotation.order = 'YXZ'
  lift.rotation.y = 0.453
  lift.rotation.x = -0.603
  box(lift, 0, 0, 0, 0.769, 0.134, 1.469, dark)
  for (const side of [-1, 1]) box(lift, 0.39 * side, 0.051, 0, 0.053, 0.197, 1.487, metal, 0.015)
  bake(rack)
  const fruitRow = Array.from({ length: 18 }, (_, i) =>
    fruit(root, ((i % 6) - 2.5) * 0.166, 0.124 + 0.028 * Math.cos(i), (Math.floor(i / 6) - 1) * 0.184),
  )
  const climbers = Array.from({ length: 9 }, () => fruit(root))
  const start = V(-0.715, -0.513, -1.418),
    end = V(-0.086, 0.286, -0.159)
  return (s, t, feeding) => {
    const fill = s.hopper / hopperLimit(s)
    fruitRow.forEach((o, i) => {
      o.visible = i < Math.ceil(18 * Math.sqrt(fill))
      o.rotation.y = i * 1.746
    })
    climbers.forEach((o, i) => {
      o.visible = feeding
      if (!feeding) return
      const k = (t * 0.974 + Math.floor(i / 3) * 0.333 + (i % 3) * 0.052) % 1
      o.position.copy(start).lerp(end, clamp(k / 0.816))
      o.position.x += ((i % 3) - 1) * 0.198
      o.position.z += 0.235 * ease((k - 0.795) / 0.205)
      o.position.y -= 0.183 * ease((k - 0.827) / 0.173)
      o.rotation.x = PI * 2 * k
    })
  }
}
export function feeders(root, s) {
  let feed, cut
  return (dt, id, progress, time, feeding) => {
    if (has(s, 'chop')) {
      cut ??= slide(root)
      const cutting = id === 'chop' && progress >= 0.4 ? available(s, 'chop') : 0
      cut(dt, s.slices, id === 'lever', progress, cutting)
    }
    if (has(s, 'belt')) {
      feed ??= hopper(root)
      feed(s, time, feeding)
    }
  }
}
