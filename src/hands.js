import { checkout } from './progression.js'
import { ribbon, cupSurface } from './lemonade.js'
import {
  T,
  V,
  PI,
  TAU,
  clamp,
  ease,
  damp,
  scene,
  camera,
  group,
  mesh,
  mat,
  ball,
  cyl,
  blob,
  ring,
  canvas,
  bake,
  table,
  stand,
} from './core.js'
import { fruit } from './hill.js'
import { paperCup } from './props.js'
import { fx, releaseGrip } from './sound.js'
import { grip, handleGrip, steadyGrip, jugGrip, fruitGrip } from './sculpt.js'
import { pressStation, knifeRelease, turnDuration } from './press.js'
export function stream(parent) {
  const g = group(parent),
    liquid = ribbon,
    sides = 16,
    steps = 18,
    strand = mesh(g, new T.CylinderGeometry(1, 1, 1, sides, steps, true), liquid, 0, 0, 0, false),
    points = strand.geometry.attributes.position
  strand.frustumCulled = false
  const drops = Array.from({ length: 9 }, () => ball(g, 0, 0, 0, 1, 1, 1, liquid))
  return (a, b, r, t) => {
    g.visible = !!r
    if (!r) return
    // A sheet leaves the lip, draws into a narrower thread under gravity
    // and arcs towards the centre of the cup.
    for (let i = 0; i <= steps; i++) {
      const u = i / steps,
        fall = 0.28 * u + 0.72 * u * u
      const radius = r * (0.011 - 0.005 * u) * (1 + 0.06 * Math.sin(15 * u - 37 * t))
      for (let j = 0; j <= sides; j++) {
        const angle = (TAU * j) / sides
        points.setXYZ(
          i * (sides + 1) + j,
          a.x + (b.x - a.x) * u - 0.019 * Math.sin(PI * u) + Math.sin(angle) * radius,
          a.y + (b.y - a.y) * fall,
          a.z + (b.z - a.z) * u + Math.cos(angle) * radius * (1.52 - 0.59 * u),
        )
      }
    }
    points.needsUpdate = true
    strand.geometry.computeVertexNormals()
    drops.forEach((o, i) => {
      const k = (t * 3.6 + i * 0.481) % 1,
        arc = Math.sin(k * PI)
      o.position.copy(a).lerp(b, k * k)
      o.position.x += (Math.sin(44 * i) * 0.008 * r - 0.019) * arc
      o.position.z += Math.cos(32 * i) * arc * 0.017 * r
      o.scale.setScalar(0.006 * r * (1 + 0.26 * Math.cos(i)))
      if (i > 5) {
        o.position.copy(b)
        o.position.y += arc * 0.035
        o.position.x += k * 0.055 * Math.sin(i * 7)
        o.position.z += k * 0.055 * Math.cos(i * 3)
      }
    })
  }
}
const v = V
export function hands({ line, knife, jug, liquid }, state, onChange, guests) {
  const carry = [1, -1].map((s) => {
    const g = group(camera),
      hand = grip(g, s),
      cradle = group(g),
      lemon = fruit(cradle, 0, 0, 0, s === 1),
      openGrip = fruitGrip(cradle, lemon),
      cup = paperCup(g, 0, -0.114, 0, true)
    cradle.name = 'lemon-carry'
    cradle.scale.set(0.9 * s, 0.9, 0.9)
    bake(cup)
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = false
        o.receiveShadow = false
      }
    })
    const cuff = cradle.getObjectByName('cotton-sleeve').parent
    return {
      g,
      hand,
      cradle,
      lemon,
      openGrip,
      cup,
      s,
      age: 10,
      cuff,
      sleevePose: cuff.quaternion.clone(),
      sample: null,
      rest: lemon.quaternion.clone(),
      from: V(),
      reach: V(),
    }
  })
  const boardFruit = fruit(line, 0, 0, 0, false),
    press = pressStation(line),
    steady = steadyGrip(line),
    flow = stream(line),
    cup = paperCup(line, 0, 0, 0, false)
  const handle = handleGrip(line),
    pourHand = jugGrip(line)
  const cupFill = cupSurface(cup, 0.08, 0.071)
  const shadows = [blob(line, 0, 0.943, 0, 0.26, 0.2), blob(line, 0, 0.943, 0, 0.26, 0.2)]
  const sale = paperCup(scene, 0, 0, 0, true)
  bake(sale)
  sale.visible = false
  const other = sale.clone()
  scene.add(other)
  let pair = false,
    fromOther = V()
  const uprightSale = new T.Quaternion()
  function releaseCup(slot, model, point) {
    slot.cup.getWorldPosition(point)
    model.userData.releaseRotation = slot.cup.getWorldQuaternion(new T.Quaternion())
    model.userData.releaseScale = slot.cup.getWorldScale(V()).x
  }
  const coin = group(scene)
  cyl(coin, 0, 0, 0, 0.067, 0.067, 0.015, 0xf0a00f, 32).rotation.x = PI / 2
  for (let s of [-1, 1]) {
    ring(coin, 0, 0, s * 0.008, 0.059, 0.005, 0xffdc42).rotation.x = 0
    const emblem = group(coin, 0, 0, s * 0.009)
    if (s < 0) emblem.rotation.y = PI
    const text = canvas(128, 128, (c, w, h) => {
      c.fillStyle = '#ffbe19'
      c.fillRect(0, 0, w, h)
      c.font = '700 101px Fredoka'
      c.fillStyle = '#fff79b'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText('$', 64, 57)
    })
    mesh(emblem, new T.CircleGeometry(0.055, 32), new T.MeshBasicMaterial({ map: text }))
  }
  bake(coin)
  let phase = 'idle',
    t = 0,
    progress = 0,
    idx = 0,
    focus = 0,
    clock = 0,
    motion = 0,
    drag = 0,
    work = false,
    shake = 0,
    claimed = false,
    paying = false,
    saleT = 2,
    saleFrom = V()
  const lemonSpot = v(-0.143, 1.013, 0.013),
    defaultJug = v(0.396, 0.876, -0.037),
    defaultKnife = v(0.119, 0.961, 0.023)
  function enter(p) {
    phase = p
    t = 0
    progress = 0
    drag = 0
  }
  function start() {
    if (state.hands && state.cups + state.hands <= 2 && !work) {
      work = true
      idx = 0
      enter('idle')
      fx('paper')
    }
  }
  function stop() {
    releaseGrip()
    work = false
    enter('idle')
  }
  let pending = null
  const contactTime = 0.205
  function reachFor(track, finish) {
    const slot = carry[state.cups + state.hands]
    if (!slot || pending) return
    slot.age = 0
    slot.sample = null
    pending = { slot, track, finish }
  }
  function sell() {
    if (saleT < 0.46 || state.cups === 0) return
    const c = carry[state.cups - 1]
    pair = state.cups === 2
    if (pair) releaseCup(carry[0], other, fromOther)
    releaseCup(c, sale, saleFrom)
    claimed = false
    paying = guests.offer()
    saleT = 0
    fx('paper')
  }
  function updateCarry(dt, bob, turn, land, pickup = false) {
    const show = work && phase !== 'idle' ? 0 : 1 - focus
    carry.forEach(({ g, hand, cradle, lemon, openGrip, cup, from }, i) => {
      const isCup = i < state.cups
      const ready = !work && isCup && carry[i].age < 0.58
      g.visible =
        (dt > 0 || pickup) &&
        (saleT >= 0.44 || !isCup || saleT < 0.155 + (pair && i===0 ? 0.087 : 0)) &&
        (i < state.cups + state.hands || pending?.slot === carry[i]) &&
        (show > 0.01 || ready)
      if (!g.visible) return

      carry[i].age += dt
      const time = carry[i].age
      const reachTime = isCup && carry[i].reach.lengthSq() ? 0.245 : 0
      const slot = carry[i]
      if (time >= 0.464 || isCup) slot.sample = null
      slot.cuff.scale.y = 1
      slot.cuff.quaternion.copy(slot.sleevePose)
      let source = null
      if (pending?.slot === slot) {
        source = pending.track()
        if (time >= contactTime || !source) {
          const request = pending
          pending = null
          slot.sample = source && request.finish()
          if (!slot.sample) {
            g.visible = false
            return
          }
          slot.sample.grip = camera.worldToLocal(slot.sample.position.clone())
          fx('pick', 1, slot.s * 0.2)
        }
      }
      const sample = slot.sample
      const approaching = pending?.slot === slot
      lemon.visible = !approaching
      const a = isCup ? ease((time - reachTime) / 0.33) : 1
      lemon.quaternion.copy(slot.rest)
      lemon.scale.setScalar(1)
      // Pull the empty grip below frame as the cup leaves the fingers.
      const release = isCup && saleT < .44 ? saleT - (pair && i===0 ? .087 : 0) : -1
      cup.visible = isCup && release < 0
      cradle.visible = !isCup
      hand.root.visible = isCup
      hand.root.position.set(0, 0, 0)
      openGrip(approaching || sample ? 1 - ease((time - 0.133) / (contactTime - 0.133)) : 1 - ease((time - 0.125) / 0.105))
      const X = i === 0 ? 1 : -1,
        width = Math.min(1, camera.aspect * 0.78)
      // Models are right and left handed, respectively.
      g.scale.setScalar(0.38)
      g.position.set(
        X * ((cup.visible ? 0.257 : 0.274) * width + Math.sin(bob * 0.5) * 0.014 * motion) +
          clamp(turn * 0.00069, -0.046, 0.046),
        (cup.visible ? -0.194 : -0.209) +
          Math.sin(clock * 2.7 + i) * 0.006 +
          Math.cos(bob) * 0.013 * motion -
          land * 0.24 -
          (1 - show) * 0.62,
        -0.612 + 0.017 * Math.sin(bob * 0.5) * motion,
      )
      lemon.position.set(0, 0, 0)
      if (isCup && a < 1) {
        const source = camera.worldToLocal(from.clone())
        // Reach with the empty hand first. Hold the cup at its exact
        // station projection until the fingers close, then lift it.
        source.z = Math.min(source.z, -0.45)
        g.position.lerp(source, 1 - a)
        g.position.y += Math.sin(a * PI) * 0.098
        if (reachTime) {
          const reach = ease(time / reachTime)
          hand.root.position.copy(carry[i].reach).multiplyScalar(1 - reach)
          hand.root.position.y += 0.064 * Math.sin(reach * PI)
          hand.root.position.z += 0.147 * Math.sin(reach * PI)
        }
      }
      if (release >= 0) {
        const withdraw=ease(release/.155)
        g.position.set(X*.257*width,-.194-.39*withdraw,-.612-.063*Math.sin(PI*withdraw))
      }
      g.position.multiplyScalar(0.38)
      g.rotation.set(
        0.125 + Math.sin(clock * 3) * 0.019,
        0,
        -X * 0.084 + Math.cos(bob * 0.5) * motion * 0.058,
      )
      if (isCup && a < 1) {
        const upright = camera.quaternion.clone().invert()
        g.quaternion.slerp(upright, 1 - a)
      }
      cradle.rotation.set(
        -1.51 + 0.14 * (1 - a),
        -0.63 * X,
        (0.735 + i * 0.06 + Math.sin(clock * 2.2 + i) * 0.016) * X,
        'YXZ',
      )
      cradle.rotateY(-0.68 * X)
      if (approaching || sample) {
        // Align the open grip with the center of the visible peel. Limit
        // foreshortening on distant fruit so the cuff stays readable.
        const at = approaching ? camera.worldToLocal(source.clone()) : sample.grip
        const size = approaching ? pending.track.size ?? 1 : sample.size
        const depth = Math.max(0.34, -at.z)
        const natural = (0.38 * 0.9 * depth) / size
        const plane = clamp(natural, 0.228, 0.343)
        const sx = clamp(at.x / depth, -0.61, 0.61)
        const sy = clamp(at.y / depth, -0.54, 0.48)
        const reach = ease(time / 0.157)
        const lift = ease((time - contactTime - 0.012) / 0.226)
        const wrist = 1 - ease((time - contactTime - 0.025) / 0.229)
        const sweep = Math.sin(PI * reach)
        // Interpolate in the image plane so a distant target doesn't
        // pull the wrist across the screen on the first frame.
        const z = 1 / ((1 - reach) / 0.232 + reach / plane)
        const target = V(
          z * (sx * reach + X * (0.69 * width * (1 - reach) + 0.045 * sweep)),
          z * (sy * reach - 0.81 * (1 - reach) + 0.036 * sweep),
          -z,
        )
        const restDepth = -g.position.z
        const d = 1 / ((1 - lift) / z + lift / restDepth)
        g.position.multiplyScalar(lift / restDepth).addScaledVector(target, (1 - lift) / z).multiplyScalar(d)
        g.position.y += d * (0.092 * Math.sin(PI * lift) - 0.011 * Math.sin(PI * ease((time - 0.367) / 0.097)))
        g.rotation.x += 0.51 * wrist
        g.rotation.y += 0.86 * X * wrist
        g.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(V(0, 0, 1), -0.39 * X * wrist))
        cradle.rotateY(-2.09 * X * wrist)
        const elbow = V(X * 0.292 * width, -0.35, 0.02)
        const axis = cradle.worldToLocal(camera.localToWorld(elbow)).sub(slot.cuff.position)
        slot.cuff.scale.y = 1 + 0.16 * wrist
        slot.cuff.quaternion
          .setFromUnitVectors(V(0, 1, 0), axis.normalize())
          .slerp(slot.sleevePose, ease((time - 0.302) / 0.157))
        if (!approaching) {
          // Hold the peel steady between the fingers while resolving the
          // difference between world and view model scale on the lift.
          const apparent = clamp(plane / natural, 0.18, 1.1)
          lemon.scale.setScalar(apparent + (1 - apparent) * ease((time - contactTime) / 0.106))
          if (!sample.localGrip) {
            sample.localGrip = cradle.getWorldQuaternion(new T.Quaternion()).invert().multiply(sample.rotation)
            if (X < 0) {
              sample.localGrip.x *= -1
              sample.localGrip.w *= -1
            }
          }
          lemon.quaternion.copy(sample.localGrip).slerp(slot.rest, ease((time - contactTime - 0.03) / 0.209))
        }
      }
      const close = reachTime ? ease(time / reachTime) : a
      hand.flex((isCup ? 0.94 : 0.07) + 0.036 * Math.sin(clock * 3.4) - (1 - close) * 0.52)
    })
  }
  function update(dt, down, moving, bob, turn, land, approaching) {
    // Lower the carried fruit before bringing the two hands up at the board.
    if (work && phase === 'idle' && !approaching) enter('place')
    if (phase !== 'pour' || down || t >= 0.85) t += dt
    if (phase === 'pour') progress = clamp(t / 1.14)
    clock += dt
    shake = damp(shake, 0, 17, dt)
    motion = damp(motion, moving, 7, dt)
    focus = damp(focus, work ? 1 : 0, work ? 6.4 : 7.8, dt)
    // Trigger contact sounds as the animation crosses each marker. The
    // clock pauses with the player and dragging accelerates the stroke.
    const crossed = (at) => t >= at && t - dt < at
    if (phase === 'place' && crossed(0.535)) fx('place')
    if (phase === 'lift' && crossed(0.124)) fx('lift')
    if (phase === 'pour' && down && crossed(0.289)) fx('pour')
    if (phase === 'spent' && crossed(0.085)) fx('drip')
    if (!down && (phase === 'cut' || phase === 'squeeze')) releaseGrip()
    if (phase === 'place' && t > 0.62) {
      enter('cut')
    }
    if (phase === 'cut' && down) {
      const prev = progress
      progress += Math.min(dt * 3.1, dt * 1.65 + drag * 0.0028)
      const speed = Math.min(1.4, (progress - prev) / Math.max(0.001, 1.65 * dt))
      if (prev < 0.26 && progress >= 0.26) fx('rind', speed)
      if (prev < 0.47 && progress >= 0.47) fx('flesh', speed)
      if (prev < 0.86 && progress >= 0.86) fx('chop')
      if (progress >= 1) {
        enter('split')
        shake = 0.009
      }
    } else if (phase === 'split' && t >= knifeRelease + turnDuration) enter('ready')
    else if (phase === 'ready' && down) {
      enter('lift')
    } else if (phase === 'lift' && t >= 0.575) {
      enter('squeeze')
    } else if (phase === 'squeeze' && down) {
      const prev = progress
      progress += Math.min(dt * 1.87, dt * 1.09 + drag * 0.0017)
      if ((prev < 0.035 && progress >= 0.035) || (prev < 0.56 && progress >= 0.56))
        fx('squeeze', Math.min(1.31, (progress - prev) / Math.max(0.001, 1.09 * dt)))
      if (progress >= 1) enter('spent')
    } else if (phase === 'spent' && t >= 0.39) {
      fx('rindBin')
      if (idx === 0) {
        idx = 1
        enter('ready')
      } else {
        enter('pour')
        fx('paper')
      }
    } else if (phase === 'pour' && t > 1.14) {
      state.hands--
      state.cups++
      // The right hand releases the pitcher and picks up the newest cup.
      const c = carry[0]
      onChange('cup')
      fx('cup')
      c.age = 0
      c.from.set(table.x - 0.114, 1.054, table.z + 0.078)
      c.reach.set(0.721, 0.087, 0.076)
      // A finished cup stays parked while both hands work on another lemon.
      if (state.cups === 2) carry[1].age = 1
      if (state.hands) {
        idx = 0
        enter('place')
      } else stop()
    }
    drag = 0
    updateCarry(dt, bob, turn, land)
    saleT += dt
    coin.visible = saleT > (paying ? 0.32 : 0.4) && saleT < (paying ? 0.85 : 1.14)
    if (coin.visible) {
      const a = paying ? (saleT - 0.32) / 0.53 : (saleT - 0.4) / 0.74
      if (paying)
        coin.position.set(
          stand.x - 0.26 + 0.31 * a,
          1.16 + 0.24 * Math.sin(PI * a),
          stand.z - 0.225 - 0.424 * a,
        )
      else coin.position.set(stand.x - 0.085, 1.04 + 0.34 * Math.sin(PI * a) + a * 0.21, stand.z + 0.045)
      coin.rotation.set(
        -0.2,
        Math.atan2(camera.position.x - stand.x, camera.position.z - stand.z) + TAU * ease(a),
        0,
      )
      coin.scale.setScalar(ease(a * 6) * ease((1 - a) * 4))
    }
    sale.visible = !claimed && saleT < 0.93
    other.visible = sale.visible && pair
    if (sale.visible) {
      const drop = (o, from, offset, delay) => {
        o.visible = saleT >= delay
        if (!o.visible) return
        const a = ease((saleT - delay) / 0.35)
        o.quaternion.copy(o.userData.releaseRotation).slerp(uprightSale, ease(a*2))
        o.position.copy(from).lerp(v(stand.x - 0.186, 0.907, stand.z + offset), a)
        o.position.y += Math.sin(PI * a) * 0.16
        const start = o.userData.releaseScale
        o.scale.setScalar((start + (1-start)*a)*(1 - ease((saleT - 0.64 - delay) / 0.18)))
      }
      drop(sale, saleFrom, pair ? -0.129 : 0, 0)
      if (pair) drop(other, fromOther, 0.129, 0.087)
      if (saleT >= 0.34 && saleT - dt < 0.34) fx('cup')
      if (saleT >= 0.44 && saleT - dt < 0.44) {
        const count = state.cups
        if (checkout(state, 'cups', count)) {
          claimed = guests.collect(count)
          if (claimed) sale.visible = other.visible = false
          fx('sell')
          onChange('sale')
        }
      }
    }
    boardFruit.visible = phase === 'place' || phase === 'cut'
    boardFruit.position.copy(lemonSpot)
    boardFruit.rotation.set(0, 0.35, 0)
    if (phase === 'place') {
      let k = 1 - ease(t / 0.59)
      boardFruit.position.x -= k * 0.24 + 0.42 * k ** 5
      boardFruit.position.y += k * 0.14 + Math.sin(k * PI) * 0.063
      boardFruit.position.z += k * 0.29 + 0.21 * k ** 4
      boardFruit.rotation.z = k * 0.46
    }
    handle.visible = pourHand.visible = false
    knife.position.copy(defaultKnife)
    knife.rotation.set(0, 0.09, 0)
    const cutting = phase === 'place' || phase === 'cut' || phase === 'split'
    steady.visible = cutting
    if (cutting) {
      const up = phase === 'place' ? ease((t - 0.191) / 0.423) : phase === 'split' ? 1 - ease(t / 0.334) : 1
      const c = phase === 'cut' ? ease(progress) : phase === 'split' ? 1 : 0
      const retreat = phase === 'split' ? ease(t / 0.265) : 0
      steady.position.copy(boardFruit.position)
      steady.rotation.copy(boardFruit.rotation)
      steady.position.addScaledVector(v(-0.59, 0.11, 0.27), retreat)
      steady.position.y -= 0.004 * Math.sin(c * PI)
      const distance = 0.101 - 0.05 * c + 0.038 * Math.sin(c * PI * 2)
      knife.position.lerp(v(-0.14 + 0.343 * distance, 1.163 - 0.19 * c, 0.013 + 0.939 * distance), up)
      knife.position.y += 0.165 * Math.sin(up * PI)
      const pitch = (0.11 * (1 - c) + 0.035 * Math.sin(PI * c)) * up
      knife.rotation.set(pitch, 0.09 + 0.26 * up, -PI * 0.5 * up, 'YXZ')
      const reach =
        phase === 'place' ? ease(t / 0.216) : phase === 'split' ? ease((knifeRelease - t) / 0.13) : 1
      handle.visible = reach > 0
      handle.rotation.set(pitch, 0.09 + 0.26 * up, 0.06 * up + 0.69 * (1 - up), 'YXZ')
      handle.position.copy(knife.position).add(v(0, 0.002, 0.147).applyQuaternion(handle.quaternion))
      if (phase === 'split') {
        handle.position.lerp(v(0.182, 1.097, 0.262), 1 - reach)
      } else {
        handle.position.lerp(v(0.45, 1.009, 0.706), 1 - reach)
        handle.position.y += 0.072 * Math.sin(PI * reach)
      }
      handle.position.y += 0.017 * (1 - up) ** 4
    }
    jug.position.copy(defaultJug)
    jug.rotation.z = 0
    cup.visible = phase === 'pour'
    flow(null, null, 0)
    let { fill, impact } = press({
      phase,
      t,
      idx,
      dt,
      down,
      progress,
      spot: lemonSpot,
      boardFruit,
      shadows,
    })
    if (phase === 'pour') {
      let rise = ease((t - 0.126) / 0.211) * (1 - ease((t - 0.836) / 0.198)),
        amount = ease((t - 0.312) / 0.532),
        tilt = (0.42 + 0.903 * amount) * rise
      cup.position.set(-0.114, 0.94, 0.078)
      cup.scale.setScalar(ease(t / 0.205))
      cupFill.position.y = 0.012 + 0.168 * amount
      cupFill.scale.x = cupFill.scale.y = 0.051 + amount * 0.024
      cupFill.visible = amount > 0
      jug.position.set(
        0.396 * (1 - rise) + (-0.114 + 0.145 * Math.cos(tilt) + 0.305 * Math.sin(tilt)) * rise,
        0.876 + 0.354 * rise,
        -0.037 + 0.112 * rise,
      )
      jug.rotation.z = tilt
      fill = 0.9 * (1 - amount)
      const approach = 1 - ease(t / 0.126)
      const release = ease((t - 1.034) / 0.106)
      pourHand.visible = true
      pourHand.position.copy(jug.position).add(v(0.246, 0.167, 0).applyQuaternion(jug.quaternion))
      pourHand.position.addScaledVector(v(0.021, 0.036, 0.068), approach)
      pourHand.position.addScaledVector(v(0.006, 0.012, 0.138), release)
      pourHand.pour(tilt)
      const tip = v(-0.145, 0.305, 0).applyQuaternion(jug.quaternion).add(jug.position)
      flow(
        tip,
        v(-0.114, 0.959 + 0.166 * amount, 0.078),
        down ? 1.43 * clamp(Math.sin(amount * PI) * 2) : 0,
        clock,
      )
    }
    liquid(fill, jug.rotation.z + (work ? 0.013 * Math.sin(clock * 13) : 0), work ? clock : 0, impact)
  }
  return {
    start,
    stop,
    reachFor,
    get reaching() {
      return !!pending
    },
    liftCups({ centers, palm }) {
      for (let i = 0; i < state.cups; i++) {
        const c = carry[i]
        c.age = 0
        // The right hand takes the nearest cup when two have been filled.
        c.from.copy(centers[state.cups - 1 - i])
        c.reach.set(0, 0, 0)
        if (palm && i === 0) c.reach.copy(palm).sub(c.from)
        if (palm && i === 1) c.reach.set(-0.38, 0.073, 0.32)
      }
      // Machine jobs finish after the normal hand tick. Transfer the cup
      // now so there is no empty frame when the filling rig hides it.
      updateCarry(0, 0, 0, 0, true)
    },
    sell,
    update,
    drag(d) {
      drag += Math.min(Math.abs(d), 60)
    },
    get phase() {
      return phase
    },
    get working() {
      return work
    },
    get progress() {
      return progress
    },
    get focus() {
      return focus
    },
    get idx() {
      return idx
    },
    get shake() {
      return shake
    },
  }
}
