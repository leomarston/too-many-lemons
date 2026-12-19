import { inside } from './floor.js'
import { T, V, clamp, ease, scene, camera, basket } from './core.js'
import { spawn, obstructed } from './physics.js'
import { fx } from './sound.js'
// Closed form of gravity with linear drag, matched to Rapier's fixed step.
// Preview only while aiming. The actual throw is a colliding body the whole way.
const k = 0.64,
  g = 12.8,
  h = 1 / 90
const displacement = (t) => (1 - (1 + k * h) ** (-t / h)) / k
const drop = (t) => (g / k) * (t - displacement(t))
export function launcher() {
  const dots = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xfffbe5 }),
    22,
  )
  dots.frustumCulled = false
  dots.visible = false
  scene.add(dots)
  const from = V(),
    vel = V(),
    dest = V(basket.x, basket.y, basket.z),
    dummy = new T.Object3D()
  let time = 0,
    blocked = false,
    aim = false,
    match = false
  function aimAt(dt, walking, full) {
    if (!aim) return
    time += dt
    const dir = camera.getWorldDirection(V()),
      strength = ease((time - 0.13) / 0.55)
    const home = inside(camera.position)
    from.copy(camera.position).addScaledVector(dir, home ? 0.408 : 0.54)
    from.y -= 0.068
    blocked =
      (home || inside(from)) && obstructed(camera.position, from.clone().addScaledVector(dir, 0.105))
    vel
      .copy(dir)
      .multiplyScalar(10.2 + strength * 10.8)
      .add(V(0.12 * walking.x, 2.04 + strength * 4.7, 0.12 * walking.z))
    const delta = dest.clone().sub(from),
      d = delta.length()
    const within = delta.clone().normalize().dot(dir)
    match =
      !home && !full && time > 0.33 && d > 1.12 && d < 23.7 && within > Math.cos(0.143 + 0.29 / (1 + d))
    if (match) {
      const seconds = 0.414 + d * 0.052
      vel.copy(delta)
      vel.y += drop(seconds)
      vel.divideScalar(displacement(seconds))
    }
    dots.visible = !blocked && time > 0.18
    dots.material.color.setHex(match ? 0xffd41d : 0xfffbe5)
    if (!dots.visible) return
    let end = match ? 0.414 + d * 0.052 : 1.72
    const last = from.clone()
    dots.count = 22
    for (let i = 0; i < 22; i++) {
      let t = (end * (i + 1)) / 22
      dummy.position.copy(from).addScaledVector(vel, displacement(t))
      dummy.position.y -= drop(t)
      if (home && obstructed(last, dummy.position)) {
        dots.count = i
        break
      }
      last.copy(dummy.position)
      dummy.scale.setScalar((0.009 + 0.0018 * i) * (match ? 1.24 : 1))
      dummy.updateMatrix()
      dots.setMatrixAt(i, dummy.matrix)
    }
    dots.instanceMatrix.needsUpdate = true
  }
  function cancel() {
    aim = match = false
    time = 0
    dots.visible = false
  }
  function fire() {
    if (!aim) return false
    cancel()
    if (blocked) return false
    if (spawn(from, vel, true)) {
      fx('throw')
      return true
    }
    return false
  }
  return {
    aimAt,
    fire,
    cancel,
    begin() {
      aim = true
    },
    get time() {
      return time
    },
    get blocked() {
      return aim && blocked
    },
    get match() {
      return match
    },
    get aiming() {
      return aim
    },
  }
}
