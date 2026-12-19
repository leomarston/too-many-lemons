import { T, V, PI, TAU, damp, ease, clamp } from '../core.js'

const thighLength = 132,
  shinLength = 149
export const proportions = {
  thighLength,
  shinLength,
  rise: thighLength + shinLength - 201,
  upperLength: 130,
  foreLength: 117,
  unit: 1.73 / 836,
}

export function joint(parent, name, x, y, z) {
  const bone = new T.Bone()
  bone.name = name
  bone.position.set(x, y, z)
  parent.add(bone)
  return bone
}

// Keep the rest matrices: clothes can be tried on mid-stride, long after
// the initial bind. All garments use the same bone palette.
export function bindRig(model) {
  model.updateWorldMatrix(true, true)
  const bones = []
  model.traverse((b) => {
    if (b.isBone) bones.push(b)
  })
  const skeleton = new T.Skeleton(bones)
  const bind = new Map(bones.map((b) => [b, b.matrixWorld.clone()]))
  function skinBatch(group, a, b, y, width, c = b, y2 = Infinity, width2 = 1) {
    skinPanel(group, [a, b, c], (i, p, weights) => {
      const h = p.getY(i)
      const w = ease(0.5 + ((h - y) * (c === b ? -1 : 1)) / (2 * width))
      const v = ease(0.5 + (h - y2) / (2 * width2))
      weights.setXYZW(i, 1 - w, w * (1 - v), w * v, 0)
    })
  }
  function skinPanel(group, joints, paint) {
    const ids = joints.map((j) => bones.indexOf(j))
    for (const part of [...group.children]) {
      const g = part.geometry,
        p = g.attributes.position
      const index = new T.Uint16BufferAttribute(new Uint16Array(p.count * 4), 4)
      const weight = new T.Float32BufferAttribute(new Float32Array(p.count * 4), 4)
      for (let i = 0; i < p.count; i++) {
        index.setXYZW(i, ids[0], ids[1], ids[2], ids[3] ?? 0)
        paint(i, p, weight, index, ids)
      }
      g.setAttribute('skinIndex', index)
      g.setAttribute('skinWeight', weight)
      const cloth = new T.SkinnedMesh(g, part.material)
      cloth.castShadow = cloth.receiveShadow = true
      cloth.frustumCulled = false
      cloth.bind(skeleton, bind.get(group.parent))
      group.remove(part)
      group.add(cloth)
    }
  }
  return { skeleton, skinBatch, skinPanel }
}

// One step, from heel strike through toe-off and recovery. Cubic samples
// keep the planted foot moving backwards at roughly constant ground speed.
const step = [
  [63, 4, -0.18],
  [25, 0, 0],
  [-13, 0, 0],
  [-51, 3, 0.06],
  [-87, 23, 0.42],
  [-106, 62, 0.91],
  [-89, 99, 1.21],
  [-44, 105, 1.02],
  [11, 82, 0.64],
  [61, 55, 0.19],
  [93, 35, -0.2],
  [93, 16, -0.28],
]
const stroll = [
  [53, 10, -0.16],
  [40, 1, -0.02],
  [24, 0, 0],
  [7, 0, 0],
  [-10, 0, 0],
  [-27, 0, 0],
  [-44, 4, 0.04],
  [-57, 23, 0.26],
  [-47, 42, 0.47],
  [-15, 42, 0.36],
  [23, 31, 0.1],
  [51, 19, -0.18],
]
function cycle(phase, k, keys = step) {
  const n = keys.length,
    f = phase * n,
    i = Math.floor(f),
    u = f - i
  const a = keys[(i + n - 1) % n][k],
    b = keys[i % n][k],
    c = keys[(i + 1) % n][k],
    d = keys[(i + 2) % n][k]
  return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)))
}
const mix = T.MathUtils.lerp
const right = V(1, 0, 0)
// Right palm faces +X in hand space, thumb +Z and fingertips -Y.
// Present the palm toward +Z in the actor frame, thumb toward the face.
const palmForward = new T.Quaternion().setFromAxisAngle(V(1, 0, 1).normalize(), PI)
const wristTarget = new T.Quaternion()
function waveHand(hand, chain, amount, beat) {
  if (amount <= 0) return
  parentQ.identity()
  for (const bone of chain) parentQ.multiply(bone.quaternion)
  const tilt = 0.06 - 0.42 * Math.sin(beat - 1.07)
  const twist = -0.12 + 0.13 * Math.sin(beat + 0.31)
  wristTarget.setFromEuler(euler.set(-0.095, twist, tilt, 'ZXY')).multiply(palmForward)
  hand.quaternion.slerp(parentQ.invert().multiply(wristTarget), ease(amount))
}
const down = V(),
  axis = V(),
  pole = V(),
  basis = new T.Matrix4()
const q = new T.Quaternion(),
  parentQ = new T.Quaternion(),
  euler = new T.Euler()
// Two-bone IK in model space. Resolve the knee toward the toe, and cancel
// hip roll at the ankle so weight shifts don't slide or tilt the soles.
function plant(hips, { s, thigh, shin, foot }, x, y, z, roll, yaw) {
  down.copy(thigh.position).applyQuaternion(hips.quaternion).add(hips.position)
  down.set(x - down.x, y - down.y, z - down.z)
  const d = clamp(down.length(), shinLength - thighLength + 0.01, thighLength + shinLength - 0.01)
  down.normalize()
  pole.set(s * 0.17, 0, 1)
  axis.crossVectors(pole, down).normalize()
  pole.crossVectors(down, axis)
  const turn = Math.acos(
    clamp((thighLength ** 2 + d * d - shinLength ** 2) / (2 * thighLength * d), -1, 1),
  )
  const bend = Math.acos(
    clamp((d * d - thighLength ** 2 - shinLength ** 2) / (2 * thighLength * shinLength), -1, 1),
  )
  basis.makeBasis(axis, down.negate(), pole)
  thigh.quaternion
    .copy(hips.quaternion)
    .invert()
    .multiply(q.setFromRotationMatrix(basis))
    .multiply(q.setFromAxisAngle(right, -turn))
  shin.rotation.x = bend
  parentQ.copy(hips.quaternion).multiply(thigh.quaternion).multiply(shin.quaternion)
  foot.quaternion
    .copy(parentQ)
    .invert()
    .multiply(q.setFromEuler(euler.set(roll, yaw, 0, 'YXZ')))
}

// Targets are in metres in the actor's local frame. Solve both segments
// at their original lengths, with the elbow outside and below the wrist.
const origin = V(),
  goal = V(),
  elbow = V(),
  rest = V(0, -1, 0)
function reachFor(hips, limb, target) {
  const { upper, lower, hand, s, curl } = limb
  const { weight = 1, grip = 1, pitch = -PI / 2 } = target
  if (weight <= 0) return
  const model = hips.parent
  const { upperLength: a, foreLength: b } = proportions
  model.worldToLocal(upper.getWorldPosition(origin))
  goal.copy(target.point).divide(model.scale).sub(origin)
  const d = clamp(goal.length(), a - b + 0.01, a + b - 0.01)
  goal.normalize()
  pole.set(s * 0.54, -1, -0.44)
  pole.addScaledVector(goal, -pole.dot(goal)).normalize()
  const along = (a * a - b * b + d * d) / (2 * d)
  elbow
    .copy(goal)
    .multiplyScalar(along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)))
  goal.multiplyScalar(d).sub(elbow).normalize()
  parentQ.identity()
  for (let node = upper.parent; node !== model; node = node.parent) parentQ.premultiply(node.quaternion)
  q.setFromUnitVectors(rest, elbow.normalize()).premultiply(parentQ.clone().invert())
  upper.quaternion.slerp(q, weight)
  parentQ.multiply(upper.quaternion)
  q.setFromUnitVectors(rest, goal).premultiply(parentQ.clone().invert())
  lower.quaternion.slerp(q, weight)
  parentQ.multiply(lower.quaternion)
  q.setFromEuler(euler.set(pitch, 0, 0)).premultiply(parentQ.invert())
  hand.quaternion.slerp(q, weight)
  curl(grip * weight, 0)
}

// Separate closing, contact and opening intervals. Both eyes share a clock.
// The gaps vary, and each character starts at a different point in the cycle.
export function blinkAt(t) {
  const phase = t % 14.7
  for (const start of [2.38, 6.95, 10.04, 13.58]) {
    const u = phase - start
    if (u >= 0 && u < 0.208) return ease(u / 0.068) * (1 - ease((u - 0.098) / 0.11))
  }
  return 0
}

// The preview includes windup and recovery on either side of the flight.
// In live play the motion controller can supply lift directly from physics.
export function jumpCycle(elapsed) {
  const time = Math.max(0, elapsed) % 1.28
  const u = (time - 0.2) / 0.66
  return { motion: 'jump', lift: Math.max(0, 1.45 * u * (1 - u)), jumpPhase: time / 1.28 }
}

export function animator({ hips, spine, chest, neck, head, face, limbs, shadow, style, unit }) {
  // The character viewer can share a timeline across several rigs. Keep
  // bone transforms local, but preserve the stride, held props and blends.
  const own = {}
  return (time, options = {}, timeline = own) => {
    const { last, previous } = timeline
    const weights = (timeline.weights ??= {})
    const held = (timeline.held ??= [])
    let { altitude = 0, fall = 0 } = timeline
    const {
      motion = 'idle',
      look = 0,
      pitch = 0,
      stride,
      items = [],
      targets,
      pedal,
      sour = 0,
      smile = 0,
      sip = 0,
      lift: requested = 0,
      jumpPhase,
    } = options
    const still = motion === 'sheet'
    const dt =
      last === undefined || time < last || time - last > 0.5 || still || previous === 'sheet'
        ? 1
        : time - last
    if (previous !== motion) timeline.entered = time
    const elapsed = time - timeline.entered
    timeline.last = time
    timeline.previous = motion
    const blend = (key, goal, speed = 12) => {
      const w = dt === 1 ? goal : damp(weights[key] ?? 0, goal, speed, dt)
      weights[key] = Math.abs(w - goal) < 0.0001 ? goal : w
      return weights[key]
    }
    const t = still ? 0 : time + style * 1.57
    const run = blend('run', +(motion === 'run')),
      wave = blend('wave', +(motion === 'wave'), 9)
    const walk = blend('walk', +(motion === 'walk'))
    const move = walk + run
    timeline.cycleTime = (timeline.cycleTime ?? 0) + Math.min(0.08, dt) * mix(5.98, 10.15, run)
    if (motion === 'jump' || requested > 0 || dt === 1) {
      altitude = requested
      fall = 0
    } else {
      fall += 9.8 * dt
      altitude = Math.max(0, altitude - dt * fall)
    }
    timeline.altitude = altitude
    timeline.fall = fall
    const lift = altitude
    const check = blend('check', motion === 'check' ? 0.5 + 0.5 * Math.sin(1.8 * t) : 0, 9)
    const beat = TAU * (jumpPhase ?? 0)
    const air =
      motion !== 'jump'
        ? 0
        : jumpPhase === undefined
          ? clamp(lift / 0.24)
          : clamp((jumpPhase - 0.16) / 0.33) * (1 - ease((jumpPhase - 0.52) / 0.15))
    const anticipation = motion === 'jump' ? Math.exp(-(((beat - 0.64) / 0.42) ** 2)) : 0
    const land = motion === 'jump' ? Math.exp(-(((beat - 4.66) / 0.44) ** 2)) : 0
    const crouch = blend('crouch', anticipation * 0.83 + land, 41)
    const tuck = blend('air', air, 34)
    const launch = blend('launch', motion === 'jump' ? Math.exp(-(((beat - 1.69) / 0.97) ** 2)) : 0, 31)
    const gather = blend('gather', anticipation, 32)
    const relaxed = (1 - move) * (1 - tuck) * (1 - crouch) * (still ? 0 : 1)
    const shift = relaxed * (0.69 * Math.sin(t * 1.57) + 0.31 * Math.sin(t * 2.6))
    const breath = relaxed * Math.sin(t * 2.81)
    const glance = relaxed * Math.tanh(2.7 * Math.sin(0.91 * t))
    const phase = ((stride ?? timeline.cycleTime) / TAU + style * 0.17) % 1
    const swing = Math.cos(phase * TAU),
      bounce = Math.cos((phase - 0.115) * TAU * 2)
    const waveBeat = elapsed * (8.2 + style * 0.36) + style * 1.19
    const flourish = wave * (1 - ease((elapsed - 0.37) / 0.52))
    const waist = -(run + 0.55 * walk) * swing
    const height =
      mix(295 - 3 * shift * shift + breath * 1.6, 282 - 15 * bounce, run) - walk * (5 + 6 * bounce)
    hips.position.set(
      shift * 15 + wave * 8 + run * 6 * Math.sin(phase * TAU) - walk * 11 * Math.sin(phase * TAU),
      height + proportions.rise + lift / unit - crouch * 52,
      -crouch * 29 - 4 * check,
    )
    if (pedal != null) hips.position.set(0, 413, -36)
    hips.rotation.set(crouch * 0.16, -0.23 * waist + 0.045 * glance, -0.061 * shift + 0.052 * waist)
    spine.rotation.set(
      0.123 * run + 0.052 * walk + 0.27 * crouch - 0.122 * tuck + 0.011 * breath + 0.058 * check,
      0.23 * waist + 0.08 * glance,
      0.083 * shift + 0.081 * wave,
    )
    chest.rotation.set(
      0.07 * run + 0.048 * check + 0.024 * breath,
      0.29 * waist + 0.14 * check - 0.12 * wave,
      -0.073 * waist + 0.03 * breath + 0.05 * wave,
    )
    neck.rotation.set(-0.066 * run - 0.12 * crouch + 0.09 * check, 0.06 * glance, -0.048 * shift)
    head.rotation.set(
      clamp(pitch, -0.45, 0.48) +
        0.33 * check -
        0.1 * run +
        0.045 * run * bounce +
        0.043 * breath -
        0.14 * flourish +
        0.105 * tuck,
      clamp(look, -0.85, 0.85) + 0.163 * glance + 0.23 * check - 0.22 * waist - 0.13 * wave,
      0.042 * glance - 0.12 * check - 0.115 * wave - 0.053 * waist,
    )
    if (pedal != null) spine.rotation.x += 0.34
    head.rotation.z += sour * 0.2 + (options.manner ?? 0)
    if (options.recoil) {
      spine.rotation.x -= options.recoil * 0.083
      chest.rotation.z += options.recoil * 0.061
    }
    head.rotation.x += sip * 0.16 - sour * 0.23
    face.gaze(
      t,
      check,
      run,
      still ? 0 : Math.max(sour, blinkAt(t)),
      wave + smile,
      run * bounce + tuck - crouch,
      sour,
      sip,
    )
    const reaches = typeof targets === 'function' ? targets(head) : targets
    shadow.scale.setScalar(1 - 0.76 * lift)
    for (let j = 0; j < 2; j++) {
      const limb = limbs[j]
      const { s, shoulder, upper, lower, hand, curl, cup, lemon } = limb
      const sub = (phase + j * 0.5) % 1
      const strideAt = (k) =>
        (k === 0 ? 1.2 : 1) *
        (cycle(sub, k) * run + cycle(sub, k, stroll) * walk * (k === 0 ? (options.stepScale ?? 1) : 1))
      const roll = strideAt(2) + tuck * (0.38 - 0.18 * s)
      const forward = s * (still ? 0 : 9) * (1 - move) + strideAt(0) + tuck * s * 53
      const sole = (roll > 0 ? 95 : -61) * Math.sin(roll) - 51 * (1 - Math.cos(roll))
      const rise = Math.max(0, sole, strideAt(1) + tuck * (60 + s * 26))
      plant(
        hips,
        limb,
        s * (61 + 8 * crouch - 14 * run - 10 * walk),
        51 + lift / unit + rise,
        forward,
        roll,
        s * (0.135 - 0.09 * run),
      )
      if (pedal != null) {
        plant(hips, limb, 67 * s, 208 + s * 71 * Math.sin(pedal), 22 + s * 71 * Math.cos(pedal), 0, 0)
      }
      const carry = blend('hold' + j, +!!items[j], 14)
      if (items[j]) held[j] = items[j]
      lemon.visible = held[j] === 'fruit' && carry > 0.36
      cup.visible = held[j] === 'cup' && carry > 0.36
      const waving = j === 0 ? wave * (1 - carry) : 0
      const pump = Math.cos(TAU * sub - 0.15)
      const wristLag = Math.cos(TAU * sub - 0.55)
      const flick = Math.sin(waveBeat)
      curl(Math.max(carry, 0.93 * run, 0.09 * walk, 0.07 * (1 + breath) * (1 - waving)), ease(waving))
      shoulder.rotation.set(
        0,
        -s * (carry * 0.08 + run * pump * 0.04 + walk * pump * 0.02),
        s * (0.26 * waving + 0.08 * tuck + 0.041 * carry + 0.03 * breath),
      )
      upper.rotation.set(
        mix(
          0.056 * breath +
            (0.91 * run + 0.39 * walk) * pump -
            0.133 * wave +
            0.81 * gather -
            0.69 * launch -
            0.59 * crouch +
            0.26 * tuck +
            0.41 * s * tuck,
          -0.59 - 0.26 * check + 0.04 * breath,
          carry,
        ) +
          0.19 * waving,
        s * (0.075 * carry + 0.02 * run - 0.1 * tuck + 0.092 * shift),
        s *
          mix(
            still
              ? 0.59
              : 0.267 +
                  0.044 * breath +
                  0.028 * s * shift +
                  0.058 * move * (1 - pump * pump) +
                  0.026 * walk +
                  (0.64 - 0.12 * s) * tuck +
                  0.21 * crouch +
                  0.22 * launch,
            0.171,
            carry,
          ) +
          s * waving * (1.57 + 0.105 * flick + 0.13 * flourish),
      )
      lower.rotation.set(
        mix(
          still
            ? 0
            : -0.225 -
                0.08 * breath -
                0.97 * run -
                0.15 * walk +
                0.17 * move * wristLag -
                0.14 * crouch -
                0.37 * tuck -
                0.23 * launch,
          -1.04 - 0.32 * check - 0.04 * breath,
          carry,
        ),
        s * (0.05 * run + 0.056 * carry - 0.21 * waving),
        s *
          ((still ? -0.203 : -0.12) +
            0.008 * move +
            0.12 * tuck +
            waving * (1.09 + 0.22 * Math.sin(waveBeat - 0.64))),
      )
      hand.rotation.set(
        0.035 * breath +
          0.16 * run * wristLag +
          0.21 * tuck -
          0.15 * check * carry +
          0.067 * walk * wristLag,
        -s * ((still ? 0.39 : 0.19) - waving * 1.36 + 0.33 * check * carry),
        s * (0.06 * shift + 0.34 * waving * Math.sin(waveBeat - 1.24) - 0.07 * carry),
      )
      if (waving > 0) waveHand(hand, [hips, spine, chest, shoulder, upper, lower], waving, waveBeat)
      if (reaches?.[j]) reachFor(hips, limb, reaches[j])
      // A half-turn joint keeps the shoulder round when linear blending
      // alone would flatten the top of a lifted sleeve. Work in chest space
      // after solving reaches so the hand and elbow targets stay unchanged.
      const cap = limb.cap
      parentQ.copy(shoulder.quaternion).multiply(upper.quaternion)
      cap.quaternion.identity().slerp(parentQ, 0.42)
      cap.position.copy(upper.position).applyQuaternion(shoulder.quaternion).add(shoulder.position)
      const liftArm = clamp((s * parentQ.z - 0.22) / 0.65)
      limb.sleeveLift = ease((s * parentQ.z - 0.34) / 0.49)
      cap.position.x += s * liftArm * 15
      cap.position.y += liftArm * 17
      // Carry drinks vertically even when the shoulders counter-rotate.
      if (cup.visible) {
        cup.quaternion.identity()
        for (const bone of [hips, spine, chest, shoulder, upper, lower, hand])
          cup.quaternion.multiply(bone.quaternion)
        cup.quaternion.invert()
      }
    }
  }
}
