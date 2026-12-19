import { characterDesign, restyled } from './coop/portrait.js'
import { T, PI, TAU, V, group, clamp, ease, scene, camera, stand, box, bake } from './core.js'
import { crewMember } from './coop/crew.js'
import { paperCup } from './props.js'
import { has } from './progression.js'
import { streetTraffic } from './traffic.js'

// Each neighbor keeps their own clothes, gait and reaction between visits.
// Style, top, trousers, haircut, tint, hat, glasses, height, pace.
const looks = [
  [2, 3, 1, 2, 3, 3, 2, 1.01, 1.18],
  [1, 0, 3, 1, 1, 0, 2, 1.05, 1.1],
  [0, 5, 6, 4, 4, 3, 1, 0.94, 0.95],
  [3, 4, 0, 6, 1, 3, 2, 0.9, 1.34],
  [0, 2, 2, 5, 0, 3, 0, 1.04, 1.27],
  [2, 6, 4, 0, 2, 1, 2, 0.98, 1.21],
  [1, 7, 1, 3, 4, 3, 1, 1.02, 1.39],
  [3, 1, 2, 1, 1, 3, 2, 1.03, 1.16],
  [0, 4, 0, 5, 2, 0, 2, 0.95, 1.32],
  [2, 7, 1, 0, 1, 3, 0, 0.97, 1.47],
]
const counter = V(stand.x - 0.71, 0.066, stand.z)
const street = 5.08
const turn = (from, to, dt) =>
  from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * (1 - Math.exp(-dt * 11))
const windowAt = (t, a, b, ramp) => ease((t - a) / ramp) * ease((b - t) / ramp)
const horizontal = (p, x, z) => Math.hypot(p.x - x, p.z - z)
const straw = V(0.064, 0.308, 0.023)
const drink = new T.Group()
paperCup(drink)
bake(drink)

export function neighbor(id, parent, design = characterDesign) {
  const revised = restyled(design)
  const [style, shirt, pants, hair, tint, hat, glasses, size, speed] = looks[id]
  const { root, pose, setProportions } = crewMember(
    style,
    { shirt: revised && id === 0 ? 7 : shirt, pants, hair, tint, hat, glasses },
    id,
    design,
  )
  parent.add(root)
  root.scale.setScalar(size)
  root.name = 'Neighbor ' + id
  const cups = [drink.clone(), drink.clone()]
  for (const cup of cups) {
    root.add(cup)
    cup.visible = false
  }
  const phone = group(root)
  box(phone, 0, 0, 0, 0.086, 0.153, 0.014, 0x263244, 0.006)
  box(phone, 0, 0, -0.007, 0.075, 0.137, 0.003, 0x8aceeb)
  box(phone, 0.025, 0.051, 0.008, 0.021, 0.031, 0.005, 0x15202a)
  bake(phone)
  phone.visible = false
  root.visible = false
  return {
    root,
    revised,
    setProportions,
    pose,
    id,
    size,
    speed,
    cups,
    phone,
    phase: 'home',
    route: [],
    wait: 0,
    stride: id,
    age: 0,
  }
}

// Walk to a waypoint with distance-driven footfalls. Avoid steering through
// the canopy poles by defining the turns on the pavement.
function walk(a, dt, x, z, speed, facing) {
  const p = a.root.position
  const dx = x - p.x, dz = z - p.z
  const d = Math.hypot(dx, dz)
  // A moving queue target may be only one frame's travel away. Use the
  // actual displacement for the gait and heading, even on a short step.
  const step = d > 0.001 ? Math.min(d, speed * dt) : 0
  if (step) {
    p.x += (dx * step) / d
    p.z += (dz * step) / d
    a.stride += (TAU * step) / ((speed > 1.8 ? 1.13 : 0.96) * a.size)
  }
  const yaw = step ? Math.atan2(dx, dz) : facing
  if (yaw != null) a.root.rotation.y = turn(a.root.rotation.y, yaw, dt)
  const ground =
    Math.abs(p.x) > 15.52
      ? 0.24
      : Math.abs(p.x) < 4.32
        ? 0.01
        : p.x > 5.66 && p.z > 12.32 && p.z < 14.5
          ? -0.016
          : 0.071
  p.y += (ground - p.y) * Math.min(1, dt * 14)
  return step
}

function follow(a, dt, speed) {
  const [x, z] = a.route[0]
  walk(a, dt, x, z, speed)
  if (horizontal(a.root.position, x, z) < 0.05) a.route.shift()
}

// Match both hands to the glasses. The cup bottom stays planted until the
// grip closes, then the straw meets the mouth even during a stride.
function carry(a, head, t, sip, targets) {
  const { root, count, cups } = a
  for (let j = 0; j < count; j++) {
    const s = j ? 1 : -1,
      cup = cups[j]
    const lift = ease((t - 0.13 - j * 0.085) / 0.37)
    const contact =
      lift < 1
        ? root.worldToLocal(V(stand.x - 0.186, 0.907, stand.z + s * 0.129 * (count - 1)))
        : null
    const rest = V(s * 0.179, 0.94 + 0.014 * Math.sin(a.stride + j), 0.365)
    cup.visible = true
    cup.rotation.x = j ? 0 : -0.36 * sip
    if (contact) cup.position.copy(contact).lerp(rest, lift)
    else cup.position.copy(rest)
    if (a.bulk && t < 0.32) cup.scale.setScalar(ease(t / 0.19))
    cup.position.y += Math.sin(lift * PI) * 0.086
    if (!j && sip > 0) {
      const lips = root.worldToLocal(
        head.localToWorld(head.userData.straw?.clone() ?? V(0, 24, 79)),
      )
      lips.sub(straw.clone().applyQuaternion(cup.quaternion))
      cup.position.lerp(lips, sip)
    }
    const point = V(s * 0.087, 0.102, -0.058)
      .applyQuaternion(cup.quaternion)
      .add(cup.position)
    targets[j] = {
      point,
      weight: a.bulk ? ease(t / 0.28) : 1,
      grip: ease((t + 0.04) / 0.19),
      pitch: -PI / 2 + cup.rotation.x,
    }
  }
}

export function animate(a, time, dt, motion, first) {
  const { root, id, phone } = a
  const p = root.position
  const dist = camera.position.distanceToSquared(p)
  root.visible =
    a.phase !== 'home' &&
    dist < 53 ** 2 &&
    horizontal(p, camera.position.x, camera.position.z) > 0.41
  if (!root.visible) return
  // Cull the whole skeleton and throttle distant expressions together.
  if (dist > 12 ** 2 && time - a.lastPose < (dist > 25 ** 2 ? 0.098 : 0.048)) return
  a.lastPose = time
  const t = a.age
  const drinking = a.phase === 'drink'
  const sip = drinking ? windowAt(t, 0.52, 1.83, 0.45) + windowAt(t, 5.5, 6.96, 0.43) : 0
  const sour = drinking && a.tart ? windowAt(t, 1.6, 2.49, 0.24) : 0
  const aftertaste = drinking && a.revised ? windowAt(t, 2.35, 3.55, 0.42) : 0
  const wait = a.wait
  const listening = a.revised && first && !drinking && !a.order
  const nod = listening ? windowAt((wait + id * 0.6) % 6.1, 2.1, 2.72, 0.27) : 0
  const check =
    !first && a.phase === 'line' && !a.order && wait > 0
      ? ease(wait / 0.4) * windowAt((wait + id * 2) % 13, 3, 7.8, 0.56)
      : 0
  const pay = a.order ? ease((time - a.order) / 0.38) : drinking && !a.bulk ? 1 - ease(t / 0.33) : 0
  phone.visible = check > 0.09
  const arms = []
  if (check) {
    phone.position.set(-0.097, 0.81 + check * 0.41, 0.357)
    phone.rotation.set(-0.49, -0.23, 0.12)
    arms[0] = { point: phone.position.clone().add(V(-0.054, -0.063, -0.073)), weight: check }
  }
  if (pay) arms[1] = { point: V(0.225, 1.08, 0.412), weight: pay }
  if (a.order)
    arms[0] = { point: V(-0.12, 0.951, 0.437), weight: ease((time - a.order - 0.1) / 0.34) }
  if (first && !drinking && !pay && wait > 0.35 && wait < 1.64) motion = 'wave'
  const glance = first && !drinking ? clamp((stand.z - camera.position.z) * 0.23, -0.47, 0.47) : 0
  const lean = pay ? pay : drinking ? windowAt(t, -0.31, 0.6, 0.3) : 0
  a.pose(time + id * 1.413, {
    motion,
    stepScale: 2.11,
    stride: a.stride,
    look: glance + check * 0.22,
    pitch: 0.38 * check + 0.3 * lean + nod * 0.132 - aftertaste * 0.061,
    smile: first
      ? a.revised
        ? 0.28 + nod * 0.34
        : 0.56
      : drinking
        ? (0.73 + aftertaste * 0.28) * (1 - sip) * (1 - sour)
        : 0.18,
    sip,
    sour,
    targets: drinking
      ? (head) => {
          carry(a, head, t, sip, arms)
          return arms
        }
      : arms,
  }, a.timeline)
}

export function neighborhood(state) {
  const root = group(scene)
  root.name = 'Sidewalk'
  const people = looks.map((_, i) => neighbor(i, root))
  const walker = people[8]
  const customers = people.slice(0, 8),
    walkers = people.slice(0, 9)
  const traffic = streetTraffic(root, people[9], customers)
  const line = [],
    pool = customers.slice()
  // Shuffle once per visit, without touching the game's scenery random stream.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  let time = 0,
    visits = 0,
    next = 2,
    reserved,
    counterFree = 0
  function joinLine(a) {
    line.push(a)
    a.phase = 'line'
  }
  const send = (a, x, z, route) => {
    a.root.position.set(x, x > 15.52 ? 0.24 : 0.075, z)
    a.root.rotation.y = x > 10 ? -PI / 2 : PI
    a.phase = 'arrive'
    a.route = route
    // The two customers already on the sidewalk start in physical order,
    // independent of the order in which the shuffled characters are ticked.
    if (!route.length) joinLine(a)
    a.wait = 0
    a.order = 0
    a.age = 0
    for (const cup of a.cups) {
      cup.visible = false
      cup.scale.setScalar(1)
    }
  }
  send(pool.shift(), street, state.cups ? 13.6 : 16.4, [])
  send(pool.shift(), street, 23.3, [])
  send(walker, -5.08, 26, [
    [-5.08, 6.8],
    [-13.7, 7.6],
    [-14.5, 6.38],
    [-17.12, 6.38],
  ])
  root.visible = false
  function ready() {
    const a = line[0]
    return time >= counterFree && a && horizontal(a.root.position, counter.x, counter.z) < 0.12
      ? a
      : null
  }
  function offer() {
    reserved = ready()
    if (reserved) reserved.order = time || 0.001
    return !!reserved
  }
  function collect(amount, bulk = false) {
    const a = bulk ? line[0] : reserved
    if (!bulk) reserved = null
    if (bulk) traffic.load()
    if (
      time < counterFree ||
      !a ||
      a !== line[0] ||
      (bulk && (a.order || horizontal(a.root.position, counter.x, counter.z) > 0.85))
    )
      return false
    line.shift()
    counterFree = time + 1.96
    a.phase = 'drink'
    a.bulk = bulk
    a.count = bulk ? 1 : Math.min(amount, 2)
    a.order = 0
    a.age = 0
    a.tart = visits++ % 3 === 0
    a.route = [
      [5.42, 12.48],
      [5, 11.3],
      [4.86, 10.46],
      [-4.98, 10.46],
      [-5.08, 21.38],
      [-13.86, 22.65],
      [-14.48, 21.9],
      [-17.14, 21.88],
    ]
    next = Math.min(next, time + 0.7)
    return true
  }
  function tick(dt) {
    root.visible = true
    time += dt
    const demand = has(state, 'pipe')
      ? 5
      : has(state, 'tray')
        ? 4
        : has(state, 'twist') || state.sold >= 2
          ? 3
          : 2
    const waiting = customers.filter((a) => a.phase === 'arrive').length
    if (pool.length && line.length + waiting < demand && time >= next) {
      send(pool.shift(), 17.13, 29.27, [
        [14.64, 29.27],
        [13.67, 26.3],
        [street, 26.22],
      ])
      next = time + 2.45
    }
    for (const a of walkers) {
      if (a.phase === 'home') continue
      a.age += dt
      if (a.phase === 'arrive' && !a.route.length) joinLine(a)
      let motion = 'idle'
      const first = a === line[0] && time >= counterFree
      if (a.phase === 'line') {
        const i = line.indexOf(a) + (time < counterFree ? 1 : 0)
        const clear = state.cargo > 0 && !state.parked && state.container !== 'cups'
        const x = first ? counter.x : i === 1 ? 5.39 : street + 0.083 * Math.cos(a.id * 5)
        const targetZ = first ? stand.z - (clear ? 0.51 : 0) : stand.z + 0.74 + 0.94 * (i - 1)
        const ahead = line[line.indexOf(a) - 1]
        const z = ahead ? Math.max(targetZ, ahead.root.position.z + 0.81) : targetZ
        const step = walk(a, dt, x, z, a.speed * 1.21, first ? PI / 2 : i === 1 ? 2.17 : 2.86)
        a.wait = step ? 0 : a.wait + dt
        if (step) motion = 'walk'
      } else if (a.phase === 'drink' && a.age < 1.62 && a.bulk) {
        if (walk(a, dt, counter.x, counter.z, 1.43, PI / 2)) motion = 'walk'
      } else if (a.phase === 'arrive' || a.age > 1.62) {
        const jog = a === walker
        follow(a, dt, jog ? 2.22 : a.speed)
        motion = jog ? 'run' : 'walk'
        if (a.phase === 'drink' && !a.route.length) {
          a.phase = 'home'
          pool.push(a)
        } else if (a === walker && !a.route.length) {
          const away = a.root.position.z > 15
          a.route = away
            ? [
                [-5.08, 7.1],
                [-14.32, 7.7],
                [-14.5, 6.38],
                [-17.12, 6.38],
              ]
            : [
                [-14.46, 6.38],
                [-5.08, 7.58],
                [-5.08, 37.52],
                [-14.26, 37.38],
                [-17.12, 37.38],
              ]
        }
      }
      animate(a, time, dt, motion, first)
    }
    traffic.tick(dt, time, state)
  }
  return { root, tick, offer, collect, line, people }
}
