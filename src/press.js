import { ribbon } from './lemonade.js'
import {
  T,
  V,
  PI,
  TAU,
  clamp,
  ease,
  rnd,
  pick,
  group,
  mesh,
  mat,
  ball,
  ring,
  canvas,
  cyl,
} from './core.js'
import { fruitGeometry, skin, calyx } from './citrus.js'
import { pressGrip } from './sculpt.js'
function cutSurface() {
  const map = canvas(512, 512, (c, w, h) => {
    c.translate(256, 256)
    let g = c.createRadialGradient(0, 0, 0, 0, 0, 256)
    g.addColorStop(0, '#fff4b4')
    g.addColorStop(0.82, '#fff8bd')
    g.addColorStop(0.93, '#fff5aa')
    g.addColorStop(1, '#ffd325')
    c.fillStyle = g
    c.fillRect(-256, -256, 512, 512)
    for (let j = 0; j < 10; j++) {
      c.rotate(TAU / 10)
      c.save()
      c.beginPath()
      c.moveTo(31, 4)
      c.lineTo(192, 5)
      c.quadraticCurveTo(230, 4, 221, 48)
      c.quadraticCurveTo(213, 141, 169, 114)
      c.lineTo(30, 17)
      c.closePath()
      c.fillStyle = pick(['#ffbb20', '#ffcd20', '#fec729', '#ffb81b'])
      c.fill()
      c.clip()
      for (let i = 0; i < 540; i++) {
        let a = rnd(0, 0.64),
          r = rnd(20, 235)
        c.fillStyle = pick(['#fff28584', '#fffdd9a0', '#ffd830a3', '#e6751124'])
        c.beginPath()
        c.ellipse(Math.cos(a) * r, Math.sin(a) * r, rnd(3, 22), rnd(0.5, 3.5), a, 0, TAU)
        c.fill()
      }
      c.restore()
      if (j === 2 || j === 6) {
        c.fillStyle = '#fff9cc'
        c.beginPath()
        c.ellipse(79, 27, 20, 9, 0.26, 0, TAU)
        c.fill()
      }
    }
  })
  return mat(0xffffff, { map, roughness: 0.28 })
}
const pulp = cutSurface()

// A shared lip between the dimpled peel and the segmented flesh keeps the
// two surfaces joined as the cut face cups in and the sides buckle.
export function half(parent, stem) {
  const root = group(parent),
    n = 64,
    depth = 12
  const rind = fruitGeometry(n, 26, true, stem).rotateZ(PI / 2)
  const cap = new T.BufferGeometry(),
    v = [],
    uv = [],
    idx = []
  const rim = rind.attributes.position
  for (let i = 0; i <= depth; i++)
    for (let j = 0; j <= n; j++) {
      const r = i / depth,
        a = (j * TAU) / n
      v.push(r * rim.getX(j), -0.0015 * (1 - r * r), r * rim.getZ(j))
      uv.push(0.5 + 0.5 * r * Math.cos(a), 0.5 + 0.5 * r * Math.sin(a))
      const k = i * (n + 1) + j
      if (i < depth && j < n) idx.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
    }
  cap.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  cap.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  cap.setIndex(idx)
  cap.computeVertexNormals()
  const stalk = group(root)
  if (stem) {
    stalk.rotation.z = -PI / 2
    calyx(stalk, false)
  }
  const deform = (g, m, isCap) => {
    const src = g.attributes.position,
      p = src.clone()
    for (let i = 0; i < p.count; i++) {
      const x = src.getX(i),
        y = src.getY(i),
        z = src.getZ(i),
        u = x / 0.073,
        w = z / 0.073
      const r = Math.min(1, Math.hypot(u, w))
      const fold = Math.cos(10 * u + 2 * w) * Math.exp(-((y - 0.009) ** 2) / 0.0017)
      const hollow = isCap ? 0.021 * (1 - r * r) : 0
      p.setXYZ(
        i,
        x * (0.783 + 0.052 * fold + 0.051 * clamp(y / 0.09)),
        y * 0.73 + 0.014 * u * u - 0.013 * w * w + 0.006 * r * fold + hollow,
        z * (0.48 + 0.09 * fold + 0.072 * u * u) - 0.009 * clamp(y / 0.1),
      )
    }
    const pressed = new T.BufferGeometry()
    pressed.setAttribute('position', p)
    pressed.setIndex(g.index)
    pressed.computeVertexNormals()
    g.morphAttributes.position = [p]
    g.morphAttributes.normal = [pressed.attributes.normal]
    return mesh(root, g, m)
  }
  // Contact shade tracks the opposing thumb and pads on the peel.
  const rindSkin = skin.clone()
  rindSkin.vertexColors = true
  const shade = new T.BufferAttribute(new Float32Array(rim.count * 3).fill(1), 3)
  rind.setAttribute('color', shade)
  const shell = deform(rind, rindSkin, false),
    face = deform(cap, pulp, true)
  shell.name = stem ? 'stem-rind' : 'tip-rind'
  return {
    root,
    flex(p, grip = 0) {
      if (grip || shell.userData.shaded) {
        for (let i = 0; i < rim.count; i++) {
          const x = -rim.getX(i),
            y = rim.getY(i),
            z = -rim.getZ(i)
          const thumb =
            ((x - 0.024 + 0.015 * p) / 0.051) ** 2 +
            ((y - 0.061) / 0.023) ** 2 +
            ((z - 0.059) / 0.034) ** 2
          const palm = ((x - 0.072) / 0.04) ** 2 + ((y - 0.03) / 0.063) ** 2
          const tips =
            ((x + 0.058) / 0.025) ** 2 + ((y - 0.043) / 0.055) ** 2 + ((z + 0.018) / 0.044) ** 2
          const ao = grip * (0.42 * Math.exp(-thumb) + 0.38 * Math.exp(-palm) + 0.35 * Math.exp(-tips))
          shade.setXYZ(i, 1 - 0.81 * ao, 1 - ao, 1 - ao)
        }
        shade.needsUpdate = true
        shell.userData.shaded = grip > 0
      }
      shell.morphTargetInfluences[0] = face.morphTargetInfluences[0] = p
      stalk.position.set(0, -0.028 * p, -0.009 * p)
    },
  }
}

// Trail the source in time, so a thread of juice keeps falling after the
// fingers release. Progress and flow reach the pitcher together.
function juice(parent) {
  const n = 22,
    sides = 9
  const g = new T.CylinderGeometry(1, 1, 1, sides, n, true),
    pos = g.attributes.position
  pos.setUsage(T.DynamicDrawUsage)
  const liquid = ribbon
  const strand = mesh(parent, g, liquid, 0, 0, 0, false)
  strand.frustumCulled = false
  strand.name = 'juice-thread'
  const splash = group(parent)
  const wave = ring(splash, 0, 0, 0, 0.025, 0.0018, 0xffe68a)
  const beads = Array.from({ length: 5 }, () => ball(splash, 0, 0, 0, 0.003, 0.005, 0.003, liquid))
  let history = [],
    time = 0
  function at(t) {
    let i = history.length - 1
    while (i > 0 && history[i].time > t) i--
    const a = history[i],
      b = history[i + 1] || a
    const w = clamp((t - a.time) / Math.max(0.0001, b.time - a.time))
    return {
      x: a.x + w * (b.x - a.x),
      y: a.y + w * (b.y - a.y),
      z: a.z + w * (b.z - a.z),
      r: a.r + w * (b.r - a.r),
      amount: a.amount + w * (b.amount - a.amount),
    }
  }
  return function (dt, source, strength, amount, base) {
    if (!source) {
      history.length = 0
      strand.visible = splash.visible = false
      return { amount, r: 0, x: 0.396, z: -0.037 }
    }
    time += dt
    history.push({ time, ...source, r: strength, amount })
    if (history.length === 1) history.unshift({ ...history[0], time: time - 0.5, r: 0, amount: 0 })
    while (history.length > 2 && history[1].time < time - 0.32) history.shift()
    const delay = 0.19 - 0.048 * base
    const hit = at(time - delay),
      level = 0.89 + 0.278 * (base + hit.amount * 0.45)
    let visible = false
    for (let i = 0; i <= n; i++) {
      const t = i / n,
        q = at(time - delay * t)
      const fall = 0.34 * t + 0.66 * t * t,
        arc = Math.sin(t * PI)
      const x = q.x + arc * 0.006 * Math.cos(time * 14 - 3 * t),
        z = q.z + 0.005 * arc
      const radius = 0.008 * q.r * (1 - 0.4 * t) * (1 + 0.1 * Math.sin(time * 48 - 15 * t))
      if (radius > 0.0003) visible = true
      for (let j = 0; j <= sides; j++) {
        const a = (TAU * j) / sides
        pos.setXYZ(
          i * (sides + 1) + j,
          x + Math.sin(a) * radius,
          q.y + (level - q.y) * fall,
          z + Math.cos(a) * radius,
        )
      }
    }
    strand.visible = visible
    if (visible) {
      pos.needsUpdate = true
      g.computeVertexNormals()
    }
    splash.visible = hit.r > 0.03
    if (splash.visible) {
      splash.position.set(hit.x, level + 0.001, hit.z)
      wave.scale.setScalar((0.86 + 0.23 * Math.sin(time * 33)) * hit.r)
      beads.forEach((b, i) => {
        const t = (time * 5 + i * 0.37) % 1
        b.position.set(
          Math.cos(2.4 * i) * 0.041 * t,
          0.025 * Math.sin(PI * t) * hit.r,
          Math.sin(2.4 * i) * 0.041 * t,
        )
        b.scale.set(0.003 * hit.r, 0.005 * hit.r, 0.003 * hit.r)
      })
    }
    return hit
  }
}

// The knife and open-palm poses share this release marker.
export const knifeRelease = 0.455
export const turnDuration = 0.155

export function pressStation(line) {
  const halves = [half(line, true), half(line, false)],
    hand = pressGrip(line, true),
    flow = juice(line)
  const bin = group(line, -0.172, 0.884, -0.358)
  cyl(bin, 0, 0.013, 0, 0.167, 0.143, 0.027, 0xfff5dc, 48)
  ring(bin, 0, 0.028, 0, 0.166, 0.006, 0xb12f28)
  // The same open palm travels from the pitcher to the next contact.
  // Use one waypoint on either side of the ready / lift boundary.
  const hover = V(0.087, 1.257, 0.151)
  const knifeReach = V(0.05, 1.155, 0.44)
  const releaseWrist = V(0.194, 1.196, 0.401)
  const openWrist = V(0.146, 0.052, 0.007)
  const releaseRotation = new T.Quaternion().setFromEuler(new T.Euler(-0.49, -1.36, 0.04, 'YXZ'))
  const openRotation = new T.Quaternion().setFromEuler(new T.Euler(-1.46, 0, 0, 'YXZ'))
  const jugReach = V(0.622, 1.091, 0.115)
  let tension = 0
  return function ({ phase, t, idx, dt, down, progress, spot, boardFruit, shadows }) {
    const lifting = phase === 'lift',
      wet = phase === 'squeeze',
      spent = phase === 'spent'
    const active = lifting || wet || spent,
      split = phase === 'split' ? ease(t / 0.376) : 1
    const lift = lifting ? ease((t - 0.145) / 0.43) : wet || spent ? 1 : 0
    const release = spent ? ease(t / 0.16) : 0
    const beat = wet ? progress : spent ? 1 : 0
    // Two press-and-relax strokes per half. Yield only moves forward,
    // while tension follows the player and can relax mid-stroke.
    const first = ease(beat / 0.36),
      second = ease((beat - 0.53) / 0.38)
    const yieldFraction = 0.57 * first + 0.43 * second
    const push = first * (1 - ease((beat - 0.325) / 0.19)) + second
    const load = down && wet ? 1 : spent ? 1 - release : 0
    tension += (load * push - tension) * (1 - Math.exp(-dt * 32))
    if (!active) tension = 0
    const compression = yieldFraction * 0.29 + 0.71 * tension
    const twist = -0.1 + 0.27 * tension + 0.13 * second
    const target = V(
      0.38 - 0.019 * tension + 0.021 * second,
      1.355 - 0.033 * tension,
      -0.039 + 0.021 * tension,
    )
    const rotation = -0.385 + 0.26 * tension
    const palm = hand.root
    const waiting = phase === 'ready' || (phase === 'split' && t >= knifeRelease)
    palm.visible = active || waiting
    if (waiting) {
      palm.position.copy(idx ? hover : knifeReach)
      // Rotate about the wrist as the fingers unfold. The palm origins
      // of the two models differ, but the sleeve stays at the same point.
      const turn = phase === 'split' ? ease((t - knifeRelease) / turnDuration) : 1
      palm.quaternion.copy(releaseRotation).slerp(openRotation, turn)
      if (turn < 1) {
        const origin = releaseWrist.clone().sub(openWrist.clone().applyQuaternion(palm.quaternion))
        palm.position.lerp(origin, 1 - turn)
      }
      hand.pose(0.74 * (1 - turn), turn)
    }
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1,
        { root: o, flex } = halves[i]
      const used = (phase === 'pour' || i < idx) && !boardFruit.visible && phase !== 'idle'
      o.visible = !boardFruit.visible && phase !== 'idle'
      o.position.copy(spot)
      o.position.x += side * 0.121 * split
      o.position.z -= side * 0.053 * split
      o.position.y += (i ? 0.039 : 0.035) * split + 0.028 * Math.sin(PI * split)
      o.rotation.set(0.67 * split, 0.35 * (1 - split), ((-side * PI) / 2) * (1 + split), 'YXZ')
      const a = active && idx === i
      if (!a && !used) flex(0)
      if (a) {
        o.position.lerp(target, lift)
        const arc = Math.sin(lift * PI)
        o.position.y += (i ? 0.15 : 0.103) * arc
        o.position.z += (i ? 0.152 : 0.087) * arc
        palm.position.copy(o.position)
        // Scoop the far edge before closing over the top.
        const scoop = 1 - ease(lift * 4)
        palm.position.y += 0.022 * scoop
        palm.position.z -= 0.012 * scoop
        const angle = -PI + 0.67 + (PI - 0.67 + rotation) * lift
        palm.rotation.set(angle, twist * lift, -0.04 * lift + 0.105 * tension, 'YXZ')
        o.quaternion.copy(palm.quaternion)
        o.rotateY(PI)
        const approach = lifting ? 1 - ease(t / 0.162) : 0
        if (approach) {
          if (i) palm.position.lerp(hover, approach)
          else {
            palm.position.lerp(knifeReach, approach)
            palm.position.y += 0.048 * Math.sin(PI * approach)
          }
          palm.rotation.x += (-1.46 - angle) * approach
        }
        const away = spent ? ease((t - 0.092) / 0.298) : 0
        if (away) {
          palm.position.lerp(i ? jugReach : hover, away)
          palm.position.y += 0.056 * Math.sin(PI * away)
          palm.rotation.set(angle + ((i ? -0.92 : -1.46) - angle) * away,
            twist * (1 - away), palm.rotation.z * (1 - away), 'YXZ')
        }
        flex(compression, 1 - Math.max(approach, release))
        palm.position.y -= 0.022 * (compression - tension)
        hand.pose(tension, Math.max(approach, release), i ? away : 0)
      }
      if (used || (a && spent && t > 0.09)) {
        const k = used ? 1 : clamp((t - 0.09) / 0.3)
        const destination = V(-0.172 + side * 0.071, 0.932, -0.358 + side * 0.012)
        o.position.lerp(destination, k)
        o.position.y += 0.758 * k * (1 - k)
        o.rotateZ(side * k * (TAU + 0.26))
        if (used) o.rotation.set(-0.58, 0.03, 0.035, 'YXZ')
        if (used) {
          o.rotateY(PI)
          o.rotateZ(side * 0.26)
        }
        flex(used ? 0.5 : compression + 0.21 * k)
      }
      const sh = shadows[i]
      sh.visible = (o.visible || boardFruit.visible) && !used && (!a || lift < 0.66)
      sh.position.x = o.visible ? o.position.x : boardFruit.position.x + side * 0.036
      sh.position.z = o.visible ? o.position.z : boardFruit.position.z
      sh.scale.setScalar(o.visible ? 1 - (a ? lift : 0) : 0.83)
    }
    if (!palm.visible) hand.pose(0, 0)
    const base = phase === 'idle' ? 0 : idx * 0.45
    const nozzle = wet || spent ? target.clone().add(V(0.002, 0.021, -0.008)) : null
    const rate =
      wet && down
        ? Math.sqrt(
            Math.max(0, Math.sin(PI * clamp(beat < 0.5 ? beat / 0.443 : (beat - 0.532) / 0.468))),
          )
        : 0
    const delivered = flow(dt, nozzle, rate * (beat < 0.5 ? 1.07 : 0.95), yieldFraction, base)
    return { fill: base + delivered.amount * 0.45, impact: delivered }
  }
}
