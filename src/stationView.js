import { V, PI, clamp, ease, stand, table } from './core.js'
import { location } from './equipment.js'
import { has } from './progression.js'
const arc = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const angle = (from, to) => Math.atan2(from.x - to.x, from.z - to.z)
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// One place to stand for the whole operation. The same position works when
// pouring, when waiting for the next input, and when walking away with a drink.
function spot(key, player, state) {
  const [action, source] = key.split(':')
  const machine = source || (key === 'row' || key === 'stroke' ? 'lever' : key === 'pump' ? 'vat' : key)
  const { x, z } = key === 'board' ? table : key === 'counter' ? stand : location(machine)
  const point = (dx, height, dz) => V(x + dx, height, z + dz)
  const here = point(player.x - x, 1.587, player.z - z)
  const dx = player.x - x,
    dz = player.z - z
  const front = (d, w = 0.16) => point(clamp(dx, -w, w), 1.587, clamp(dz, d, d + 0.09))
  const jug = has(state, 'tray')
  if (action === 'tray') return [point(0, 1.587, 1.45), point(0, 0.585, 0.63)]
  if (action === 'tip') {
    const cut = machine === 'chop'
    // Stay facing the chosen machine so a second tap works after unloading.
    const x = cut ? 0.11 : -0.414
    return [point(x, 1.587, 1.44), point(x, 0.78, 0.57)]
  }
  if (action === 'barrel') {
    // View the coupling, hose and fill gauge from the clear side of the cart.
    const pool = machine === 'vat'
    const side = ['mill', 'engine', 'giant'].includes(machine) ? 1 : -1
    const outlet = pool ? 1.36 : 0.568
    return [point(1.63 * side, 1.587, outlet + 1.4), point(0, 0.935, outlet + 0.453)]
  }
  switch (key) {
    case 'stroke':
      return [front(1.43), point(-0.075, 1.087, 0.155)]
    case 'row':
      return [point(0.565, 1.587, 1.42), point(0.554, 1.088, 0.148)]
    case 'board':
      return [point(0.048, 1.587, 0.857), point(0.065, 1.108, 0.01)]
    case 'counter': {
      const side = dx > 0 ? 1 : -1
      const barrel = state.container === 'barrel'
      const wide = barrel || state.container === 'jug'
      // Preserve the side of the counter the player approached.
      const eye = point(
        side * clamp(Math.abs(dx), wide ? 1.79 : 1.225, wide ? 2.08 : 1.58),
        1.587,
        clamp(dz, -0.49, 0.49),
      )
      if (!wide && side < 0) return [point(-1.21, 1.587, -1.06), point(-0.31, 1.18, 0.04)]
      if (barrel && side < 0) eye.z = z - 1.078
      return [eye, point(-0.06, wide ? 1.198 : 1.216, 0.02)]
    }
    case 'vat':
      return [point(0.94, 1.587, 0.4), point(-0.24, 0.584, 0)]
    case 'pump': {
      // Face the outlet from inside the pool after stomping.
      if (dz < 1.1) return [here, point(0, 0.91, 1.89)]
      return [point(-1.44, 1.587, 3.03), point(0, 0.861, 1.8)]
    }
    case 'engine':
      return [front(1.93, 0.59), point(0, 1.39, 0.11)]
    case 'giant':
      return [front(2.59, 0.73), point(0, 1.715, 0.22)]
    case 'digger':
      return [here, point(0, 1.37, 0)]
    case 'chop':
      return [front(1.26), point(-0.132, 1.086, 0.155)]
    default: {
      const mill = key === 'mill'
      // Leave room for the barrel cart between the operator and spout.
      if (has(state, 'barrel')) {
        const side = mill ? 1 : -1
        return [point(1.13 * side, 1.587, 1.464), point(0, 1.008, 0.509)]
      }
      const eye = front(mill ? 1.45 : jug ? 1.424 : 1.31)
      if (mill) eye.x = Math.max(eye.x, x + 0.083)
      else eye.z = Math.min(eye.z, z + 1.448) // clearance beside the catch crate
      return [eye, point(-0.027, jug ? 0.687 : 1.017, 0.281)]
    }
  }
}
export function workView(state) {
  let last = '',
    transition
  function frame(key, dt, player, yaw, pitch) {
    if (key && key !== last) {
      const [eye, at] = spot(key, player, state)
      const facing = angle(eye, at)
      const tilt = Math.atan2(at.y - eye.y, distance(eye, at))
      const from = player.clone()
      from.y += 1.523
      const start = angle(from, at),
        turn = arc(facing - start)
      const length = distance(from, eye)
      const duration = clamp(
        0.19 + length * 0.096 + Math.max(Math.abs(turn), Math.abs(arc(facing - yaw))) * 0.158,
        0.21,
        0.91,
      )
      transition = { key, elapsed: 0, duration, from, at, start, turn, off: arc(yaw - start), pitch }
      player.set(eye.x, eye.y - 1.523, eye.z)
      yaw = facing
      pitch = tilt
    }
    last = key
    const eye = V(player.x, player.y + 1.523, player.z)
    const view = { eye, yaw, pitch, angle: yaw, tilt: pitch }
    const t = transition
    if (!t) return view
    t.elapsed += dt
    const k = ease(t.elapsed / t.duration)
    if (k === 1) {
      transition = null
      return view
    }
    // Sweep around the rim on oblique approaches instead of crossing through the machine.
    if (Math.abs(t.turn) > 0.83) {
      const heading = t.start + t.turn * k
      const r = distance(t.from, t.at) * (1 - k) + distance(eye, t.at) * k
      const clear = Math.max(r, (t.key === 'board' ? 1.42 : 1.03) * Math.sin(k * PI))
      eye.x = t.at.x + clear * Math.sin(heading)
      eye.z = t.at.z + clear * Math.cos(heading)
      eye.y += 0.176 * Math.sin(PI * k)
    } else eye.lerp(t.from, 1 - k)
    view.angle = angle(eye, t.at) + t.off * (1 - k) + arc(yaw - t.start - t.turn) * k
    view.tilt = t.pitch + (pitch - t.pitch) * k
    return view
  }
  return {
    frame,
    // World-space grips are safe once the approach is nearly complete.
    get approaching() {
      return transition && transition.duration > 0.265 && transition.elapsed < transition.duration * 0.92
    },
    reset() {
      transition = null
      last = ''
    },
  }
}
