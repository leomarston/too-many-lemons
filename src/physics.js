import { liftSurface } from './slope.js'
import { setback, inBay, floorAt, inside, restoreDriveway } from './floor.js'
import R from '@dimforge/rapier3d-compat'
import { T, V, PI, clamp, rnd, scene, camera, blocks, table, stand, basket, blob } from './core.js'
import { height, dig, fruitGeometry, skin } from './hill.js'
import { fx } from './sound.js'
const terrain = new Map()
let physics,
  bodyMesh,
  shadowMesh,
  character,
  acc = 0
const temp = new T.Object3D(),
  rot = new T.Quaternion().setFromEuler(new T.Euler(0, 0, PI / 2)),
  limit = 96
export const loose = []
export async function initPhysics(saved) {
  await R.init()
  physics = new R.World({ x: 0, y: -12.8, z: 0 })
  physics.timestep = 1 / 90
  const solid = (x, y, z, w, h, d) =>
    physics.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setRestitution(0.36)
        .setFriction(0.83),
    )
  solid(0, -0.104, 0, 160, 0.22, 150)
  solid(21.45 + setback, 0.12, 12.05, 7.6, 0.24, 12.4)
  solid(16.55 + setback, 0.12, 15.35, 2.1, 0.24, 6)
  solid(21.45 + setback, 3.25, 12.05, 7.6, 0.2, 12.4)
  solid(16.55 + setback, 2.87, 15.35, 2.1, 0.18, 6)
  solid(21.42 + setback, 2.916, 12.4, 3.68, 0.47, 0.26)
  solid(17.74 + setback, 2.93, 13.77, 0.2, 0.5, 1.64)
  for (const o of blocks) if (o.x !== basket.x) linkBlock(o)
  solid(18.39, 0.03, 9.35, 6.5, 0.068, 5.36)
  solid(18.39, 2.74, 9.35, 6.5, 0.14, 5.36)
  solid(basket.x, 0.28, basket.z, 0.94, 0.57, 0.77)
  for (let s of [-1, 1]) {
    solid(basket.x + s * 0.46, 0.68, basket.z, 0.032, 0.27, 0.77)
    solid(basket.x, 0.68, basket.z + s * 0.365, 0.94, 0.27, 0.032)
  }
  for (let x of [-1, 1]) {
    solid(x === 1 ? 25.6 + setback : -24, 2, 0, 0.2, 8, 100)
    solid(x * 4.36, 0.049, 27, 0.21, 0.1, 40)
  }
  solid(0, 2, 47, 60, 8, 0.1)
  slopeCollider()
  character = physics.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(3.1, 1, 18.5))
  physics.createCollider(R.ColliderDesc.capsule(0.53, 0.254).setFriction(0.6).setRestitution(0.45), character)
  bodyMesh = new T.InstancedMesh(fruitGeometry(18, 16), skin, limit)
  bodyMesh.receiveShadow = true
  bodyMesh.castShadow = true
  bodyMesh.frustumCulled = false
  bodyMesh.count = 0
  scene.add(bodyMesh)
  let shadow = blob(scene, 0, 0, 0, 1, 1)
  shadow.removeFromParent()
  shadowMesh = new T.InstancedMesh(shadow.geometry, shadow.material, limit)
  shadowMesh.frustumCulled = false
  shadowMesh.count = 0
  scene.add(shadowMesh)
  // Build Rapier's spatial queries and warm a first contact before loading
  // player-owned fruit. Subsequent idle frames skip empty-world simulation.
  if (spawn(V(0, .083, 2), V())) {
    physics.step()
    remove(loose[0])
    physics.step()
  }
  for (let [x, y, z] of saved)
    spawn(V(restoreDriveway(x, z), Math.max(y, height(x, z) + 0.113), z), V(), true)
}
// An empty InstancedMesh can be skipped by the backend. Give the first
// loading draw one instance without spawning a rigid body or touching a save.
export function warmFruit() {
  const meshes = [bodyMesh, shadowMesh]
  const counts = meshes.map((m) => m.count)
  for (const m of meshes) m.count = 1
  return () =>
    meshes.forEach((m, i) => {
      m.count = counts[i]
    })
}
// Replace just the four-metre tiles that overlap a new bite. Shared tile edges
// sample the same world coordinates, so a rolling fruit can cross a seam.
export function slopeCollider(change) {
  for (let u = -6; u < 6; u++)
    for (let w = 0; w < 5; w++) {
      const ox = u * 4,
        oz = -5 - w * 4,
        key = u * 10 + w
      if (
        change &&
        (Math.abs(ox + 2 - change[0]) > change[2] + 2.05 || Math.abs(oz - 2 - change[1]) > change[2] + 2.05)
      )
        continue
      if (terrain.has(key)) physics.removeCollider(terrain.get(key), true)
      const n = 25,
        v = new Float32Array((n + 1) ** 2 * 3),
        t = new Uint32Array(n * n * 6)
      let point = 0,
        face = 0
      for (let j = 0; j <= n; j++)
        for (let i = 0; i <= n; i++) {
          const x = ox + (i * 4) / n,
            z = oz - (j * 4) / n
          v[point++] = x
          v[point++] = rollingSurface(x, z)
          v[point++] = z
          if (i < n && j < n) {
            let a = i + j * (n + 1),
              b = a + n + 1
            t[face++] = a
            t[face++] = a + 1
            t[face++] = b
            t[face++] = b
            t[face++] = a + 1
            t[face++] = b + 1
          }
        }
      terrain.set(key, physics.createCollider(R.ColliderDesc.trimesh(v, t).setFriction(0.48)))
    }
}
export function remove(f) {
  let i = loose.indexOf(f)
  if (i >= 0) {
    physics.removeRigidBody(f.body)
    loose.splice(i, 1)
  }
}
export function spawn(p, vel, owned = false, source = null) {
  if (loose.length >= limit) {
    const old = loose.find((f) => !f.owned)
    if (!old) return false
    remove(old)
  }
  const desc = R.RigidBodyDesc.dynamic()
    .setTranslation(p.x, p.y, p.z)
    .setLinvel(vel.x, vel.y, vel.z)
    .setAngvel(source ? V(vel.z / 0.073, 0, -vel.x / 0.073) : V(rnd(-9, 9), rnd(-12, 12), rnd(-9, 9)))
    // Loose neighbours roll through the peel on the slope. Hand throws
    // still use the original flight and bounce for the catch crate.
    .setLinearDamping(owned ? 0.64 : 2.65)
    .setAngularDamping(owned ? 1.35 : 4.25)
    .setCcdEnabled(true)
  if (source) desc.setRotation(source.rotation)
  let body = physics.createRigidBody(desc)
  physics.createCollider(
    R.ColliderDesc.capsule(0.023, 0.073)
      .setRotation(rot)
      .setDensity(70)
      .setRestitution(owned ? 0.36 : 0.1)
      .setFriction(0.84),
    body,
  )
  loose.push({
    body,
    owned,
    age: 0,
    last: vel.y,
    liftOffset: source ? source.position.y - p.y : 0,
    startSize: source?.size,
  })
  return true
}
function rollingSurface(x, z) {
  return Math.max(0.007, height(x, z) + 0.046)
}

// Snapshot the current pose before removing a body. Both hand and bucket
// start from that pose, including the roll and momentum of an airborne catch.
export function takeFruit(reach, bulk = false) {
  const f = reach.f
  if (f) {
    if (!loose.includes(f)) return null
    const position = V().copy(f.body.translation())
    if (f.liftOffset) position.y += f.liftOffset * (1 - smoothLift(f.age))
    const sample = {
      position,
      rotation: new T.Quaternion().copy(f.body.rotation()),
      velocity: V().copy(f.body.linvel()),
      spin: V().copy(f.body.angvel()),
      size: displaySize(f),
    }
    remove(f)
    return sample
  }
  const p = reach.pos
  const neighbors = Math.min(limit - loose.length, bulk ? 4 : 2)
  const [sample, ...released] = liftSurface(p, neighbors)
  if (!sample) return null
  dislodge(sample.position, released, bulk)
  return sample
}

// Footfalls act on the same physical surface, but don't collect the central
// fruit. Machinery takes the central fruit with its existing bulk inventory.
export function pluck(p, bulk) {
  const free = limit - loose.length
  if (free < 1) return
  const target = V(p.x, height(p.x, p.z) + 0.061, p.z)
  const samples = liftSurface(target, Math.min(4, free - 1))
  if (!samples.length) return
  const center = samples[0].position
  if (bulk) samples.shift()
  dislodge(center, samples, bulk)
}
function dislodge(position, released, bulk) {
  const { x, z } = position
  const change=dig(x, z, bulk ? 0.148 : 0.049)
  if(change)slopeCollider(change)
  for (const other of released) {
    const q = other.position
    const side = clamp((q.x - x) * 2.8, -0.65, 0.65)
    const pos = V(q.x, Math.max(q.y, rollingSurface(q.x, q.z) + 0.086), q.z)
    // Start tangent to the slope. Gravity and contact with the other
    // lemons do the rest, including the step down at the curb.
    const vx = 0.09 * side - (0.08 * x) / 64,
      vz = 0.12 + Math.min(0.13, Math.abs(q.z - z))
    if (!spawn(pos, V(vx, -0.08, vz), false, other)) break
  }
  if (released.length) fx('slide', bulk ? 0.52 : 0.29)
}
function smoothLift(t) {
  const u = clamp(t / 0.19)
  return u * u * (3 - 2 * u)
}
function displaySize(f) {
  return f.startSize ? 1 + (f.startSize - 1) * (1 - smoothLift(f.age)) : 1
}
export function obstructed(from, to) {
  const ray = new R.Ray(from, V().subVectors(to, from))
  return !!physics.castRay(ray, 1, true, R.QueryFilterFlags.ONLY_FIXED)
}
export function findPick(player) {
  const dir = camera.getWorldDirection(V()),
    origin = camera.position
  let score = 999,
    point = null
  for (let f of loose) {
    const pos = V().copy(f.body.translation())
    if (f.liftOffset) pos.y += f.liftOffset * (1 - smoothLift(f.age))
    const to = pos.clone().sub(origin),
      d = to.length(),
      cos = to.normalize().dot(dir)
    const miss = d * Math.sqrt(Math.max(0, 1 - cos * cos))
    if (d > 3.22 || cos < 0.87 || miss > 0.26 + 0.116 * d || (f.owned && f.age < 0.26)) continue
    if ((inside(player) || inside(pos)) && obstructed(origin, pos)) continue
    const cost = miss + 0.026 * d
    if (cost < score && cost < 1.33) {
      score = cost
      point = { pos, f }
    }
  }
  if (point && score < 0.23) return point
  const forward = V(dir.x, 0, dir.z).normalize()
  for (let t = 0.2; t < 2.88; t += 0.066) {
    let p = origin.clone().addScaledVector(dir, t)
    if (height(p.x, p.z) > 0.018 && height(p.x, p.z) + 0.08 > p.y) {
      p.y = height(p.x, p.z) + 0.07
      return { pos: p, onSlope: true }
    }
  }
  if (point) return point
  if (dir.y > 0.54 || dir.y < -0.6) return null
  for (let t = 0.52; t < 2.51; t += 0.076) {
    let p = origin.clone().addScaledVector(forward, t),
      h = height(p.x, p.z)
    if (h > 0.093 && h > player.y - 0.65) {
      p.y = h + 0.072
      return { pos: p }
    }
  }
  return null
}
export function step(dt, player, catchFruit) {
  // This world has no dynamic bodies besides fruit. Do not tick Rapier
  // against hundreds of fixed colliders while the street is at rest.
  if(!loose.length){
    bodyMesh.count=shadowMesh.count=0
    acc=0
    character.setTranslation({x:player.x,y:player.y+.803,z:player.z},true)
    return
  }
  acc += dt
  while (acc >= physics.timestep) {
    character.setNextKinematicTranslation({ x: player.x, y: player.y + 0.803, z: player.z })
    physics.step()
    acc -= physics.timestep
  }
  let count = 0
  for (let i = loose.length - 1; i >= 0; i--) {
    let f = loose[i],
      p = f.body.translation(),
      v = f.body.linvel()
    f.age += dt
    // A foot or a rebuilt hill collider can kick a neighbour out into the street.
    if (!f.owned && (v.x*v.x + v.z*v.z > 2.25 || v.y > 1.4)) {
      const k = 1.5 / Math.max(1.5, Math.hypot(v.x, v.z))
      f.body.setLinvel(V(v.x * k, Math.min(v.y, 1.4), v.z * k), true)
    }
    if (
      f.owned &&
      p.y < 0.89 &&
      p.y > 0.49 &&
      v.y < 1 &&
      Math.abs(p.x - basket.x) < 0.451 &&
      Math.abs(p.z - basket.z) < 0.359 &&
      catchFruit(f)
    ) {
      continue
    }
    if (p.y < -0.8 || p.z > 45 || p.z < -19 || (Math.abs(p.x) > 20.7 && !inside(p) && !inBay(p))) {
      if (f.owned) {
        f.body.setTranslation(V(3, 1, -6), true)
        f.body.setLinvel(V(), true)
      } else {
        remove(f)
        continue
      }
    }
    if (f.last < -1.7 && v.y > -0.12) {
      const distance = camera.position.distanceTo(p)
      if (distance < 9) {
        const m = camera.matrixWorld.elements
        const side = (p.x - m[12]) * m[0] + (p.z - m[14]) * m[2]
        fx(
          'bounce',
          clamp(-f.last * 0.24, 0.1, 1) * (1 - distance / 10),
          (side / Math.max(1, distance)) * 0.72,
        )
      }
    }
    f.last = v.y
    temp.position.copy(p)
    if (f.liftOffset) temp.position.y += f.liftOffset * (1 - smoothLift(f.age))
    temp.quaternion.copy(f.body.rotation())
    temp.scale.setScalar(displaySize(f))
    temp.updateMatrix()
    bodyMesh.setMatrixAt(count, temp.matrix)
    let h = floorAt(p) > 0.1 ? 0.253 : height(p.x, p.z) + 0.019
    if (h < 0.081 && Math.abs(p.x) > 4.3 && p.z > 6.7) h = 0.081
    if (inside(p)) {
      for (const o of blocks) {
        if (!o.disabled && o.h < p.y && Math.abs(p.x - o.x) < o.w / 2 && Math.abs(p.z - o.z) < o.d / 2)
          h = Math.max(h, o.h + 0.012)
      }
    }
    for (const t of [table, stand])
      if (
        Math.abs(p.x - t.x) < (t === table ? 1.05 : 0.41) &&
        Math.abs(p.z - t.z) < (t === table ? 0.49 : 1.06)
      )
        h = 0.875
    temp.rotation.set(-PI / 2, 0, 0)
    temp.position.y = h
    temp.scale.setScalar(0.306 * clamp(1.2 - (p.y - h)))
    temp.updateMatrix()
    shadowMesh.setMatrixAt(count++, temp.matrix)
  }
  bodyMesh.count = shadowMesh.count = count
  bodyMesh.instanceMatrix.needsUpdate = true
  shadowMesh.instanceMatrix.needsUpdate = true
}
export function savedDrops() {
  return loose
    .filter((f) => f.owned)
    .map((f) => {
      let { x, y, z } = f.body.translation()
      return [x, y, z]
    })
}

// Moving doors and newly delivered machines share player and rigid-body bounds.
export function linkBlock(o) {
  if (!physics) return
  const { x, z, w, d, h, b } = o
  const collider = physics.createCollider(
    R.ColliderDesc.cuboid(w / 2, (h - b) / 2, d / 2)
      .setTranslation(x, (h + b) / 2, z)
      .setRestitution(0.36)
      .setFriction(0.83),
  )
  o.place = (px, pz, a) => {
    o.x = px
    o.z = pz
    o.w = Math.abs(w * Math.cos(a)) + Math.abs(d * Math.sin(a))
    o.d = Math.abs(w * Math.sin(a)) + Math.abs(d * Math.cos(a))
    collider.setTranslation({ x: px, y: (h + b) / 2, z: pz })
    collider.setRotation({ x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) })
  }
  o.enable = (v) => {
    o.disabled = !v
    collider.setEnabled(v)
  }
  if (o.disabled) collider.setEnabled(false)
}

export function trackFruit(reach) {
  const f = reach.f
  if (!f) {
    const [position, size] = liftSurface(reach.pos, 0, true)
    return position ? Object.assign(() => position, { size }) : null
  }
  const position = V()
  return () => {
    if (!loose.includes(f)) return null
    position.copy(f.body.translation())
    if (f.liftOffset) position.y += f.liftOffset * (1 - smoothLift(f.age))
    return position
  }
}
