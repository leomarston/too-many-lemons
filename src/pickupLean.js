import { V, ease } from './core.js'

// Only move the eye, never the player or the aim angles. Store the offset
// in world space so turning away cannot swing the view around the fruit.
export function pickupLean() {
  const offset = V(), goal = V(), velocity = V(), direction = V(), look = V()
  let hold = 0
  function reset() {
    offset.setScalar(0)
    goal.setScalar(0)
    velocity.setScalar(0)
    hold = 0
  }
  function reach(camera, at, bucket = false) {
    // Measure from standing, even if the second hand starts while bent.
    direction.copy(at).sub(camera.position).add(offset)
    const distance = direction.length()
    const low = ease((-direction.y - 0.39) / 1.1)
    direction.normalize()
    const steep = ease((-direction.y - 0.27) / 0.62)
    const travel = Math.min(Math.max(0, distance - 0.73), (0.17 + 0.34 * steep) * low)
    goal.copy(direction).multiplyScalar(travel * (bucket ? 0.45 : 1))
    hold = bucket ? 0.4 : 0.77
  }
  function apply(camera, dt, moving, leaving) {
    if (!hold && offset.lengthSq() < 1e-8) return
    hold = Math.max(0, hold - dt)
    if (leaving || moving > 0.19 || camera.getWorldDirection(look).dot(direction) < 0.74) hold = 0
    if (!hold) goal.setScalar(0)
    // Critically damped, with a slower return. Carry velocity across
    // successive grabs and changes of direction, even on a long frame.
    const k = hold ? 22 : 13
    const fade = Math.exp(-k * dt)
    for (const axis of ['x','y','z']) {
      const diff = offset[axis] - goal[axis]
      const step = (velocity[axis] + k * diff) * dt
      offset[axis] = goal[axis] + (diff + step) * fade
      velocity[axis] = (velocity[axis] - k * step) * fade
    }
    if (!hold && offset.lengthSq() < 1e-8) reset()
    camera.position.add(offset)
  }
  return { reset, reach, apply }
}
