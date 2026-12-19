import { T, V, PI, camera, ease, damp, clamp, group } from './core.js'
import { fruit } from './citrus.js'
import { handleGrip } from './sculpt.js'
import { fx } from './sound.js'

// Four interleaved layers. The carried instanced fruit and the moving
// pickup share the same resting places, including the deep-side upgrades.
export function pailSlot(i) {
  const layer = Math.floor(i / 4)
  const a = (i * PI) / 2 + 0.78 * layer
  const r = 0.106 + layer * 0.009
  return [r * Math.cos(a), 0.107 + 0.111 * layer + 0.009 * (i % 2), r * Math.sin(a)]
}
// Dense, interlocking rows. A partial load starts in the centre of the
// floor and fills outwards before resting the next row in the valleys.
const loads = []
for (const [across, height] of [[false,0.07],[true,0.187],[false,0.304],[true,0.421]]) {
  const layer = []
  for (let row=0;row<4;row++) for (let col=0;col<3;col++) {
    const x = (col - 1) * 0.208
    const z = (row - 1.5) * 0.142
    const phase = 5.2*col + 2.14*row + height*53
    const yaw = (across ? PI/2 : 0) + 0.52*Math.sin(phase) + ((col+row)%2)*PI
    layer.push([(across ? z : x)+0.009*Math.cos(phase),height,(across ? x : z)+0.009*Math.sin(phase),yaw])
  }
  layer.sort(([x,,z],[a,,b])=>x*x+z*z-a*a-b*b)
  loads.push(...layer)
}
export const loadSlots = loads.length
export function loadSlot(i, floor) {
  const [x,y,z,yaw] = loads[i]
  return [x,y+floor,z,yaw]
}
export const loadCount = (ratio,capacity) =>
  Math.max(0, Math.ceil(clamp(ratio) * Math.min(loadSlots,capacity) - 1e-6))

// Animate the actual load instances. Once settled, no extra meshes or
// transforms are required and reloading produces the same pile.
export function cartPickup(bed, bank) {
  const falls = []
  const item = new T.Object3D()
  const inverse = new T.Matrix4()
  return {
    catchAt(position, before, after, capacity) {
      const start = loadCount(before/capacity,capacity)
      const end = loadCount(after/capacity,capacity)
      for (let i=start; i<end; i++) {
        const rest = new T.Matrix4()
        bank.getMatrixAt(i,rest)
        falls.push({i, rest, from:position.clone(), age:-(i-start)*0.013, target: V().setFromMatrixPosition(rest)})
      }
    },
    settle(dt, carrying) {
      if (!falls.length) return
      bed.updateWorldMatrix(true,false)
      inverse.copy(bed.matrixWorld).invert()
      for (let k=falls.length-1;k>=0;k--) {
        const f=falls[k]
        f.age+=dt
        if (!carrying || f.age>=0.35 || f.i>=bank.count) {
          bank.setMatrixAt(f.i,f.rest)
          falls.splice(k,1)
          continue
        }
        const u=clamp(f.age/0.272), v=clamp((f.age-0.272)/0.078)
        f.rest.decompose(item.position,item.quaternion,item.scale)
        item.position.copy(f.from).applyMatrix4(inverse)
        item.position.x+=0.125*Math.sin(2.4*f.i)
        item.position.z+=0.096*Math.cos(2.4*f.i)
        const lift=Math.max(0.27,0.625-(item.position.y+f.target.y)*0.5)
        item.position.lerp(f.target,u)
        item.position.y+=4*lift*u*(1-u)+0.015*4*v*(1-v)
        item.rotateZ(2.4*(1-u))
        item.scale.multiplyScalar(ease((f.age+0.015)/0.067))
        item.updateMatrix()
        bank.setMatrixAt(f.i,item.matrix)
      }
      bank.instanceMatrix.needsUpdate=true
    }
  }
}
export const spillTime = (i, n) => 0.325 + (i / Math.max(1, n - 1)) * 0.29

export function pickingBucket(o, state) {
  const { root, handles, bail } = o
  const grip = handleGrip(handles)
  grip.position.set(0, 0.533, 0.148)
  grip.rotation.y = -PI / 2
  grip.scale.setScalar(1.56)
  grip.traverse((child) => {
    child.castShadow = false
  })
  const cuff = grip.children.find((child) => child.isGroup)
  const catches = group(root)
  const source = V()
  let scoopAge = 1,
    scoop = 0
  const flights = Array.from({ length: 5 }, () => {
    const lemon = fruit(catches)
    lemon.visible = false
    lemon.name = 'Bucket pickup'
    lemon.castShadow = false
    return { lemon, end: V(), elapsed: 1, sample: null, rest: new T.Quaternion() }
  })
  let lift = 0,
    swing = 0,
    swingSpeed = 0,
    dip = 0,
    dipSpeed = 0,
    weight = 0,
    previousYaw = null,
    lastWalk = 0
  const entry = V(),
    position = V(),
    anchor = V(),
    oldPivot = V(),
    pivot = V(0, 0.533, 0.148)
  const startQ = new T.Quaternion(),
    spinQ = new T.Quaternion(),
    spinAxis = V()
  const resting = new T.Euler()
  const bend = new T.Quaternion(),
    bendAngles = new T.Euler()
  const carried = new T.Quaternion(),
    tipped = new T.Quaternion()
  const aim = V(),
    up = V(0, 1, 0)
  return {
    get available() {
      return flights.some((f) => !f.sample)
    },
    catchAt(sample) {
      const f = flights.find((f) => !f.sample)
      scoopAge = 0
      f.sample = sample
      f.index = state.load - 1
      f.end.set(...pailSlot(f.index))
      f.end.y += 0.023
      f.rest.setFromEuler(resting.set(f.index * 1.7, f.index * 2.4, 0.43 * Math.sin(3.9 * f.index)))
      f.elapsed = 0
      f.hit = false
      swingSpeed -= 0.16
    },
    // Move with the camera while walking, then reach out to a fixed point
    // over the intake. Bank the rim left and withdraw the empty bucket.
    pose(dt, walking, travel, raised, job, bin) {
      const p = job?.p ?? 0
      const reach = job ? ease(p / 0.34) * ease((1 - p) / 0.27) : 0
      const tilt = ease((p - 0.13) / 0.218) * ease((0.89 - p) / 0.23)
      const hold = job ? 1 - ease((p - 0.76) / 0.24) : +raised
      lift = job ? hold : damp(lift, hold, 15, dt)
      // Loaded buckets hang lower. Resolve small disturbances around the
      // actual grip instead of rigidly locking the base to the view.
      const yaw = camera.rotation.y
      const delta = previousYaw === null ? 0 : yaw - previousYaw
      previousYaw = yaw
      weight = damp(weight, Math.min(1, state.load / 10), 8, dt)
      swingSpeed += clamp(Math.sin(delta) * 2.3, -0.3, 0.3) + (walking - lastWalk) * 0.31
      lastWalk = walking
      for (let left = dt; left > 0; left -= 0.008) {
        const h = Math.min(left, 0.008)
        swingSpeed -= h * (86 * swing + 9 * swingSpeed)
        swing = clamp(swing + swingSpeed * h, -0.126, 0.126)
        dipSpeed -= h * (265 * dip + 16 * dipSpeed)
        dip += h * dipSpeed
      }
      const sway = walking * Math.sin(2 * travel)
      const show = !!job || raised || lift > 0.006
      bail.rotation.x = tilt * 0.9
      grip.rotation.set(0.81 * tilt, -PI / 2 + 0.45 * tilt, 0)
      // One continuous sweep while holding collect. The lip banks into
      // the pile and the handle comes back up as the last lemon lands.
      scoopAge += dt
      const gathering = raised && !job && scoopAge < 0.23
      scoop = damp(scoop, +gathering, gathering ? 19 : 10, dt)
      const bank = scoop * (1 - reach)

      handles.visible = show
      if (!show) {
        for (const f of flights) {
          f.sample = null
          f.lemon.visible = false
        }
        return null
      }
      const load = state.load
      root.scale.setScalar(0.634 + 0.093 * reach)
      root.position
        .set(
          0.277 - 0.132 * bank + sway * 0.016,
          -0.369 +
            0.019 * bank -
            0.65 * (1 - lift) -
            0.021 * weight -
            dip +
            0.012 * walking * Math.sin(4 * travel),
          -0.702 - 0.126 * bank + dip * 0.36,
        )
        .applyQuaternion(camera.quaternion)
        .add(camera.position)
      carried
        .setFromEuler(
          new T.Euler(0.305 - 0.048 * bank + 0.55 * dip, PI / 2, 0.46 * bank + 0.035 * sway, 'ZXY'),
        )
        .premultiply(camera.quaternion)
      oldPivot.copy(pivot).applyQuaternion(carried)
      bend.setFromEuler(bendAngles.set(swing, 0, 0.019 * sway + dip * 0.48))
      carried.multiply(bend)
      anchor.copy(pivot).applyQuaternion(carried)
      root.position.addScaledVector(oldPivot.sub(anchor), root.scale.x)
      if (job) {
        aim.copy(bin.position).add(V(0.51, 1.084 + 0.037 * Math.sin(PI * reach), 0.043))
        root.position.lerp(aim, reach)
        tipped.setFromEuler(new T.Euler(0.18, PI / 2, 1.87 * tilt, 'ZXY'))
        carried.slerp(tipped, reach)
      }
      root.quaternion.copy(carried)
      // Keep the arm trailing the wrist as the handle turns.
      if (cuff) {
        const shoulder = V(0.43 + 0.14 * bank + 0.69 * reach, -0.27 + 1.12 * reach, 0.06)
          .applyQuaternion(camera.quaternion)
          .add(camera.position)
        const dir = grip.worldToLocal(shoulder).sub(cuff.position).normalize()
        cuff.quaternion.setFromUnitVectors(up, dir)
      }
      let shown = load
      for (const f of flights) {
        const sample = f.sample
        if (!sample) continue
        const t = (f.elapsed += dt)
        const lemon = f.lemon
        if (t >= 0.354) {
          f.sample = null
          lemon.visible = false
          continue
        }
        shown = Math.min(shown, f.index)
        lemon.visible = true
        // In bucket coordinates +Z points to the player's right. Cross
        // the low side of the rim before falling into an unoccupied slot.
        const coast = Math.min(t, 0.102)
        source.copy(sample.position).addScaledVector(sample.velocity, coast * (1 - coast / 0.204))
        camera.worldToLocal(source)
        const depth = Math.max(0.43, -source.z)
        const apparent = clamp((sample.size * 0.79) / depth, 0.075, 0.78)
        source.set(
          clamp(source.x / depth, -0.58, 0.58) * 0.79,
          clamp(source.y / depth, -0.49, 0.42) * 0.79,
          -0.79,
        )
        root.worldToLocal(camera.localToWorld(source))
        const arc = clamp(t / 0.157)
        const top = Math.max(0.51, f.end.y + 0.125)
        entry.set(f.end.x * 0.75, top, f.end.z * 0.39 - 0.112)
        if (t < 0.157) {
          position.copy(source).lerp(entry, ease(arc))
          position.y += 0.048 * 4 * arc * (1 - arc)
        } else {
          const fall = clamp((t - 0.157) / 0.122)
          position.copy(entry).lerp(f.end, ease(fall))
          position.y = top + (f.end.y - top) * fall * fall
          if (fall >= 1) {
            if (!f.hit) {
              f.hit = true
              dipSpeed += 0.37 - 0.09 * weight
              swingSpeed += (0.37 * f.end.z) / 0.13
              fx('bounce', 0.27, 0.18)
            }
            const bounce = clamp((t - 0.279) / 0.075)
            position.y += 0.021 * 4 * bounce * (1 - bounce)
          }
        }
        lemon.position.copy(position)
        const speed = sample.spin.length()
        startQ.copy(root.quaternion).invert()
        if (speed > 0.001) {
          spinAxis.copy(sample.spin).multiplyScalar(1 / speed)
          startQ.multiply(spinQ.setFromAxisAngle(spinAxis, Math.min(speed, 18) * coast))
        }
        lemon.quaternion
          .copy(startQ)
          .multiply(sample.rotation)
          .slerp(f.rest, ease(t / 0.32))
        lemon.rotateZ(0.48 * Math.sin(PI * clamp(t / 0.32)))
        lemon.scale.setScalar(0.85 + (apparent / root.scale.x - 0.85) * (1 - ease(arc)))
      }
      if (job)
        for (let i = 0; i < load; i++) if (p >= spillTime(i, load)) shown = Math.min(shown, load - i - 1)
      return shown
    },
  }
}
