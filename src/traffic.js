import {
  V,
  PI,
  TAU,
  camera,
  group,
  box,
  ring,
  rod,
  blob,
  white,
  metal,
  bake,
  ease,
} from './core.js'
import { has } from './progression.js'

const rubber = 0x283144
const sides = [-1, 1]
function bicycle(rider) {
  const frame = group(rider.root)
  const red = 0xee5039
  const wheels = sides.map((s) => {
    const wheel = group(rider.root, 0, 0.32, s * 0.52)
    for (const [r, w, c] of [
      [0.294, 0.027, rubber],
      [0.275, 0.018, white],
      [0.254, 0.008, metal],
    ])
      ring(wheel, 0, 0, 0, r, w, c).rotation.set(0, PI / 2, 0)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 8
      const y = 0.26 * Math.sin(a),
        z = 0.26 * Math.cos(a)
      rod(wheel, [0, y, z], [0, -y, -z], 0.004, metal)
    }
    rod(wheel, [-0.068, 0, 0], [0.068, 0, 0], 0.025, white)
    bake(wheel)
    for (const x of sides) {
      rod(frame, [x * 0.05, 0.32, s * 0.52], [x * 0.045, 0.7, s === 1 ? 0.426 : -0.09], 0.015, red)
      if (s < 0) rod(frame, [x * 0.05, 0.32, -0.52], [x * 0.04, 0.33, 0.045], 0.016, red)
    }
    return wheel
  })
  rod(frame, [0, 0.33, 0.045], [0, 0.75, -0.09], 0.026, red)
  rod(frame, [0, 0.33, 0.045], [0, 0.66, 0.44], 0.029, red)
  rod(frame, [0, 0.57, -0.03], [0, 0.75, 0.41], 0.021, red)
  box(frame, 0, 0.743, -0.102, 0.17, 0.064, 0.24, rubber, 0.03)
  rod(frame, [0, 0.64, 0.442], [0, 1.012, 0.39], 0.024, metal)
  rod(frame, [-0.27, 1.01, 0.39], [0.27, 1.01, 0.39], 0.017, metal)
  for (const s of sides) rod(frame, [s * 0.16, 1.01, 0.39], [s * 0.28, 1.01, 0.39], 0.024, rubber)
  bake(frame)
  const crank = group(rider.root, 0, 0.33, 0.045)
  for (const s of sides) {
    rod(crank, [0.083 * s, 0, 0], [0.083 * s, 0, 0.147 * s], 0.018, metal)
    rod(crank, [0.083 * s, 0, 0.147 * s], [0.19 * s, 0, 0.147 * s], 0.026, rubber)
  }
  bake(crank)
  const targets = sides.map((s) => ({ point: V(s * 0.213, 1.04, 0.335) }))
  return (time, distance) => {
    const pedal = distance * 1.56
    crank.rotation.x = -pedal
    for (const wheel of wheels) wheel.rotation.x = distance / 0.32
    rider.pose(time, { pedal, targets, motion: 'idle' })
  }
}

// A two-tone estate car for trays and a tall panel van for wholesale orders.
function vehicle(parent, van) {
  const root = group(parent),
    body = group(root)
  const paint = van ? 0x2b98a5 : 0xeb5239
  const glass = 0x36556c
  const h = van ? 1.87 : 1.45
  box(body, 0, 0.637, 0, 1.76, 0.638, 3.92, paint, 0.143)
  box(body, 0, 1.09, 0.24, 1.63, h - 0.56, van ? 3.22 : 2.69, white, 0.156)
  box(body, 0, h - 0.042, van ? 0.23 : 0.25, 1.67, 0.144, van ? 3.25 : 2.76, white, 0.066)
  if (van) box(body, 0, 1.34, 0.53, 1.69, 1.03, 2.68, white, 0.107)
  for (const s of sides) {
    const panel = group(body, s * 0.814, 0, 0)
    panel.rotation.y = (s * PI) / 2
    const height = h - 1.025
    box(
      body,
      0,
      0.927 + height / 2,
      s < 0 ? (van ? -1.37 : -1.106) : van ? 1.866 : 1.594,
      1.455,
      height,
      0.052,
      glass,
      0.024,
    )
    box(body, 0, 0.41, s * 1.945, 1.707, 0.145, 0.131, metal, 0.049)
    box(body, 0, 0.6, s * 1.969, 0.499, 0.121, 0.02, white)
    for (const x of sides) {
      box(body, x * 0.61, 0.704, s * 1.959, 0.295, 0.174, 0.05, s < 0 ? 0xffefb0 : 0xb6202c, 0.025)
      box(body, x * 0.61, 0.568, s * 1.959, 0.29, 0.057, 0.05, 0xffb224)
    }
    box(panel, 0, 0.827, 0.068, 3.678, 0.042, 0.009, white)
    box(panel, s * 0.59, 0.928 + height / 2, 0.012, 0.89, height, 0.058, glass, 0.028)
    box(panel, s * 0.938, 1.021, 0.112, 0.151, 0.102, 0.211, paint, 0.041)
    if (van) {
      for (let i = 0; i < 3; i++)
        box(
          panel,
          -s * 0.844,
          1.31 - i * 0.112,
          0.036,
          1.81 - 0.28 * i,
          0.083,
          0.01,
          [paint, 0xf6b72b, 0xef693a][i],
        )
    } else {
      box(panel, -s * 0.71, 1.139, 0.009, 1.491, height, 0.046, glass, 0.021)
      box(panel, -s * 0.93, 1.139, 0.04, 0.057, height, 0.015, white)
    }
  }
  // Recessed grille, seals, vent slots and a split windscreen.
  box(body, 0, 0.712, -1.965, 0.804, 0.272, 0.039, rubber, 0.018)
  for (let j = 0; j < 4; j++) box(body, 0, 0.621 + j * 0.061, -1.991, 0.742, 0.019, 0.027, metal)
  box(body, 0, h / 2 + 0.416, van ? -1.401 : -1.135, 0.05, h - 1.025, 0.025, white)
  for (const s of sides) {
    for (const z of van ? [0.21] : [0.16, 1.12])
      box(body, s * 0.89, 0.759, z, 0.037, 0.046, 0.181, metal, 0.015)
    for (const z of [-1.22, 1.22])
      for (let i = 0; i < 9; i++) {
        const a = (i * PI) / 8
        box(
          body,
          s * 0.887,
          0.303 + 0.34 * Math.sin(a),
          z + 0.34 * Math.cos(a),
          0.059,
          0.043,
          0.15,
          rubber,
          0.012,
        ).rotation.x = a - PI / 2
      }
  }
  bake(body)
  blob(root, 0, 0.024, 0, 3.2, 5.55)
  const wheels = []
  for (const s of sides)
    for (const z of [-1.22, 1.22]) {
      const hub = group(root, s * 0.838, 0.313, z)
      rod(hub, [-0.109, 0, 0], [0.109, 0, 0], 0.315, rubber, 0.315, 24)
      rod(hub, [s * 0.1, 0, 0], [s * 0.119, 0, 0], 0.204, metal, 0.204, 24)
      rod(hub, [s * 0.11, 0, 0], [s * 0.125, 0, 0], 0.114, white)
      for (let j = 0; j < 5; j++) {
        const y = 0.158 * Math.cos((TAU * j) / 5),
          w = 0.158 * Math.sin((TAU * j) / 5)
        rod(hub, [s * 0.112, y, w], [s * 0.124, y, w], 0.026, rubber)
      }
      bake(hub)
      wheels.push(hub)
    }
  root.visible = false
  return { root, wheels }
}

// Follow the road into the cul-de-sac, turn on the round apron, then head
// back up the other lane. Stop the car alongside the queue until checkout.
export function streetTraffic(parent, rider, customers) {
  const cycle = bicycle(rider)
  const car = vehicle(parent, false),
    van = vehicle(parent, true)
  let drive = 0,
    ride = 28,
    parked = 0,
    loaded = false
  const stop = 47
  // Offset the bike loop so it passes clear of both the parked van and
  // the tanker. Both vehicles yield at the driveway crossing.
  const local = V()
  function road(root, d, bike) {
    const r = bike ? 1.95 : 2.08
    const lead = bike ? 65 : 59
    const arc = Math.max(0, Math.min(PI, (d - lead) / r))
    const z = 64 - lead + Math.max(0, lead - d) - r * Math.sin(arc) + Math.max(0, d - lead - PI * r)
    const offset = bike ? -1.77 : 0.91 * ease(1 - Math.abs(d - stop) / 10)
    root.position.set(r * Math.cos(arc) + offset, 0.012, z)
    root.rotation.y = (bike ? PI : 0) + arc
    root.worldToLocal(local.copy(camera.position))
    root.visible =
      d > 0 &&
      d < lead * 2 + PI * r &&
      (Math.abs(local.x) > (bike ? 0.37 : 1.05) || Math.abs(local.z) > (bike ? 0.59 : 2.05))
  }
  function yieldAtCrossing(root, bike) {
    const { x, z } = root.position
    const dz = (z - 10.46) * (x > (bike ? -1.77 : 0) ? 1 : -1)
    const gap = dz - (bike ? 1.85 : 3.38)
    if (gap < -0.05 || gap > 3) return 1
    for (const a of customers) {
      const p = a.root.position
      if (a.phase === 'drink' && Math.abs(p.z - 10.46) < 1.1 && p.x > x - 1.33 && p.x < x + 3.2)
        return ease(gap / 3)
    }
    return 1
  }
  return {
    load() {
      if (parked > 0) loaded = true
    },
    tick(dt, time, state) {
      if (has(state, 'twist')) {
        ride += dt * 3.84 * yieldAtCrossing(rider.root, true)
        if (ride > 148) ride = -15
        road(rider.root, ride, true)
        if (rider.root.visible) cycle(time, ride)
      }
      car.root.visible = van.root.visible = false
      if (!has(state, 'tray') || has(state, 'tanker')) return
      const { root, wheels } = has(state, 'jug') ? van : car
      if (drive === stop) {
        parked += dt
        if ((loaded && parked > 1.4) || parked > 14) drive += 0.001
      } else {
        const speed =
          (1.25 + 4.75 * ease(Math.abs(drive - stop) / 7)) * yieldAtCrossing(root, false)
        drive = drive < stop ? Math.min(stop, drive + dt * speed) : drive + dt * speed
      }
      if (drive > 140) {
        drive = -10
        parked = 0
        loaded = false
      }
      road(root, drive, false)
      for (const wheel of wheels) wheel.rotation.x = drive / 0.315
    },
  }
}
