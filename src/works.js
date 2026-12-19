import { earned, driveBoost, serveBoost, tipBoost, tapBoost, fillBoost } from './stand.js'
import { pickingBucket } from './picking.js'
import { feeders } from './feeders.js'
import { deliveryRig, putDown } from './bottling.js'
import { polish } from './finish.js'
import {
  scene,
  camera,
  V,
  PI,
  group,
  box,
  ball,
  rod,
  ring,
  tube,
  blob,
  bake,
  block,
  red,
  white,
  dark,
  metal,
  clamp,
  damp,
  ease,
  table,
  stand,
} from './core.js'
import { inside, inBay } from './floor.js'
import {
  catalogue, bonus, scoopLimit, pipeTime, manualRate, dragLimit, powered, setMotor, runMotor, motorRate, runWheel, wheelRate, industrialLoad,
  byId,
  total,
  stock,
  has,
  capacity,
  scoopSize,
  collector,
  carrier,
  flight,
  flow,
  batch,
  processor,
  outputRoom,
  hopperLimit,
  available,
  processLoad,
  pressTransfer,
  setupDelivery,
  canTip,
  unload,
  retrieveLoad,
  draw,
  dispatch,
  advancePipe,hopperOnly,
  checkout,
  inFlight,
  size, fillDuration, slideTime, standReport,
  duration,
  cash,
  fmt,
} from './progression.js'
import { touchDevice, touchWords } from './touch.js'
import { equipment, docks, location, motorSwitch } from './equipment.js'
import { height, dig, resizeHill, fruit } from './hill.js'
import { linkBlock, loose, remove, takeFruit, pluck, slopeCollider } from './physics.js'
import { fx } from './sound.js'

const $ = (id) => document.getElementById(id)
const verbs = {
  twist: 'Twist the juicer',
  lever: 'Pull the press',
  chop: 'Chop a row',
  mill: 'Turn the crank',
  engine: 'Run the piston',
  giant: 'Lower the ram',
  digger: 'Excavate the slope',
  loader: 'Drive loader',
  roller: 'Drive steamroller',
  vat: 'Tip into the vat',
}
const hillTarget = { x: 3.8, y: 0.44, z: -8.59 }
const pad = { x: -1.85, z: -1 }
const finalSpot = { x: 0.65, y: 0.157, z: -7.76 }
const vehicles = ['roller', 'loader']
export function works(s, pos, refresh, save, beginFinale, liftCups, leanIntoBucket, crew) {
  setupDelivery(s)
  const rig = deliveryRig(s)
  const feed = feeders(rig.root, s)
  let switchBox, bucket,
    job = null,
    truck = null,
    vatPulse = 0,
    finalChime = 0
  const carrying = () => s.cargo && !s.parked
  const sourceReady = () => s.drink && (!available(s, s.source) || !outputRoom(s) || has(s, 'pipe'))
  const route = () => (s.slices ? 'lever' : s.docked || processor(s))
  const name = (id) => (id === 'cups' ? 'Cups' : byId[id]?.name)
  const fillVerb = () =>
    ({ tray: 'Fill the tray', jug: 'Fill the pail', barrel: 'Pump the barrel' })[carrier(s)] ||
    'Lift pitcher & pour'
  const attachments = new Set()
  const objects = new Map(),
    pending = [],
    supply = () => stock(s) - (crew?.reserved || 0) - loose.reduce((n,o)=>n+Number(o.owned),0)
  let working = '',
    progress = 0,
    hold = 0,
    sliding = 0,
    groundSweep = false,
    loadTime = 0,
    vatReady = s.docked === 'vat',
    travel = 0,
    car = '',
    speed = 0,
    beltTime = 0,
    beltCarry = 0,
    notice = 0,
    drag = 0,
    shake = 0,
    nextSave = 0,
    previous = 0,
    stamp = 0,
    head = 0,
    handOff = 0,
    ended = false
  const dist = (o) => Math.hypot(o.x - pos.x, o.z - pos.z)
  const floor = group(scene)
  floor.visible = false
  const extras = [floor, rig.root]
  const rows = []
  const last = fruit(scene, finalSpot.x, finalSpot.y, finalSpot.z)
  last.visible = false
  const hud = $('hud')
  hud.insertAdjacentHTML(
    'beforeend',
    '<div id="cargo" hidden></div><div id="milestone" role="status" hidden></div>',
  )
  const end = document.createElement('div')
  end.id = 'ending'
  end.hidden = true
  document.body.append(end)
  function clock(seconds) {
    const t = Math.max(0, Math.round(seconds))
    const hours = Math.floor(t / 3600)
    const mins = String(Math.floor(t / 60) % 60)
    return (hours ? hours + ':' + mins.padStart(2, '0') : mins) + ':' + String(t % 60).padStart(2, '0')
  }
  function ending(demo, record) {
    const results = demo ? [] : [...standReport(s), ['Stand time', clock(s.elapsed)]]
    if (record) {
      results.push(['Factory time', clock(record.time)],
        ['Factory retries', record.attempts ? fmt(record.attempts) : 'Clean run'])
      if (!demo) results.push(['Total time', clock(s.elapsed + record.time)])
    }
    end.innerHTML = `<section class="receipt" aria-labelledby="scoreTitle">
      <header><span>No. 10</span>Too Many Lemons</header>
      <h1 id="scoreTitle">Paid in full!</h1>
      <p>${fmt(s.sold)} ${demo ? 'lemons sold' : 'cups sold'}</p>
      <dl>${results.map(([label,value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <footer>Subscription cancelled</footer>
      <button class="primary">${demo ? 'Play again' : 'Look around'}</button>
    </section>`
    end.hidden = false
    ended = true
    hud.hidden = true
    // Leave the cleared hill and the zero on the original sign in view.
    camera.position.set(-1.22, 1.48, -2.67)
    camera.lookAt(-1.335, 1.084, -6.93)
    camera.fov = 56
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    end.querySelector('button').onclick = () => {
      end.hidden = true
      ended = false
      if (demo) return beginFinale(true)
      hud.hidden = false
      if (!touchDevice) document
        .querySelector('body > canvas')
        ?.requestPointerLock?.()
        ?.catch(() => {})
    }
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function say(text) {
    text = touchWords(text)
    notice = text.length>42 ? 4.6 : 3.1
    $('milestone').textContent = text
    $('milestone').hidden = false
  }
  function bounds(x, z, w, d, h, b = 0) {
    const o = block(x, z, w, d, h, b)
    linkBlock(o)
    return o
  }
  function attachMotor() {
    if (!has(s,'motor')) return
    const id = processor(s)
    const press = objects.get(id)
    if (!press) return
    switchBox ??= motorSwitch(press.root)
    if (switchBox.root.parent !== press.root) press.root.add(switchBox.root)
    switchBox.root.position.set((id === 'giant' ? 2.18 : 1.53) * .434, 1.418, .341)
    switchBox.set(s.motorOn)
  }
  function toggleMotor(id) {
    if (!powered(s,id) || s.sold >= total-1 || job || car || crew?.activity(id)) return
    const on = !s.motorOn
    if (!crew?.guest) setMotor(s,id,on)
    fx('latch')
    refresh('motor',id,on)
  }
  function install(item, restoring = false) {
    const id = item.id
    if (id === 'motor' || id === 'twin') {
      if (attachments.has(id)) return
      attachments.add(id)
      if (id === 'motor') attachMotor()
      if (!restoring) say(id === 'motor' ? 'Auto on · Your press now runs by itself' : s.motorOn ? 'Twin drive · Digger and press running' : 'Twin drive · Double loads and belt speed')
      return
    }
    if (objects.has(id)) return
    const o = equipment(id)
    if (id === 'pail') bucket = pickingBucket(o, s)
    const anchor = location(id)
    o.home = anchor
    o.ground = id === 'tanker' ? -0.009 : id === 'digger' ? -0.023 : vehicles.includes(id) ? 0.011 : 0.067
    o.root.position.set(anchor.x, o.ground, anchor.z)
    if (vehicles.includes(id) || id === 'tanker' || id === 'digger') {
      const truck = id === 'tanker'
      blob(o.root, 0, 0.016 - o.ground, 0, truck ? 3.67 : 3.38, truck ? 7.51 : 4.72)
    }
    objects.set(id, o)
    if (id === 'engine' || id === 'giant') attachMotor()
    rig.install(id)
    if (!restoring) {
      if (!vehicles.includes(id) && !['belt', 'pipe', 'tanker', 'digger'].includes(id))
        pending.push({ o, id, t: 0 })
      say(id==='cart' ? 'Shovel & cart ready · Hold E at the hill' : item.name + ' installed')
    }
    if (duration[id] && id !== 'digger') {
      const w = { twist: 0.83, lever: 0.94, chop: 1.13, mill: 1.19, engine: 1.53, giant: 2.18 }[id]
      bounds(
        anchor.x,
        anchor.z,
        w - 0.06,
        w > 1.2 ? w * 0.75 : 0.72,
        id === 'giant' ? 4 : id === 'engine' ? 2.86 : 1.63,
      )
      blob(o.root, 0, 0.012, 0, w * 1.87, w * 1.63)
    }
    if (id === 'pipe') {
      bounds(anchor.x, anchor.z, 0.8, 0.84, 1.45)
      const pipes = group(scene)
      // A raised header clears the route between the counter and the benches.
      for (const x of [6.46, 10, 11.66, 13.63]) {
        rod(pipes, [x, 0.07, 6.4], [x, 2.81 + (x - 6.46) * 0.021, 6.4], 0.043, red)
        ring(pipes, x, 2.81 + (x - 6.46) * 0.021, 6.4, 0.104, 0.022, red).rotation.set(0, PI / 2, 0)
      }
      for (const z of [7.22, 10.74]) {
        for (const dz of [-0.078, 0.078])
          rod(
            pipes,
            [5.92, 2.69 - (z - 7.22) * 0.019, z + dz - 0.015],
            [5.92, 2.69 - (z - 7.22) * 0.019, z + dz + 0.015],
            0.113,
            metal,
          )
        rod(
          pipes,
          [5.92, 2.69 - (z - 7.22) * 0.019, z - 0.078],
          [5.92, 2.69 - (z - 7.22) * 0.019, z + 0.078],
          0.109,
          red,
        )
      }
      bake(pipes)
      polish(pipes)
      extras.push(pipes)
    }
    if (id === 'tanker') bounds(anchor.x, anchor.z, 1.96, 4.97, 2.624)
    if (id === 'belt') {
      // Connect the physical intake at the toe of the hill to the driveway.
      o.root.rotation.y = 0.453
      const run = group(scene)
      for (let i = 0; i < 8; i++) {
        const d = i * 1.79 + 0.63
        bounds(anchor.x + Math.sin(0.453) * d, anchor.z + Math.cos(0.453) * d, 0.86, 1.52, 0.766)
      }
      const chute = group(run, 12.26, 0.084, 6.448)
      box(chute, 0, 0.669, 0, 1.29, 1.17, 0.927, red, 0.066)
      box(chute, 0, 1.238, 0, 1.342, 0.147, 0.957, white, 0.021)
      box(chute, 0, 1.32, 0, 1.108, 0.031, 0.748, dark)
      bake(run)
      polish(run)
      extras.push(run)
    }
    if (id === 'digger') {
      o.root.rotation.y = 0.64
      bounds(anchor.x, anchor.z, 2.351, 3.14, 3.01)
    }
    if (id === 'roller') {
      for (let j = 0; j < 8; j++) {
        const row = group(floor, pad.x, 0, pad.z + (j - 3.5) * 0.813)
        box(row, 0, 0.017, 0, 2.533, 0.012, 0.779, 0x494849)
        for (let side of [-1, 1]) box(row, side * 1.19, 0.027, 0, 0.053, 0.012, 0.553, 0xffcc43)
        const g = group(scene, row.position.x, 0.032, row.position.z)
        for (let i = 0; i < 30; i++) {
          const l = ball(
            g,
            ((i % 10) - 4.5) * 0.203,
            0.069 + 0.025 * Math.sin(i),
            0.259 * Math.floor(i / 10) - 0.259,
            0.103,
            0.078,
            0.083,
            0xffdc19,
          )
          l.rotation.y = i * 1.74
        }
        bake(g)
        rows.push(g)
      }
      bake(floor)
    }
    if (vehicles.includes(id)) {
      s[id] ??= { x: anchor.x, z: anchor.z, angle: 0 }
      o.root.position.set(s[id].x, o.ground, s[id].z)
      o.root.rotation.y = s[id].angle
      o.animate(0, false, id === 'loader' ? (s.scoop || 0) / scoopLimit(s) : 0, 0, s.mods[3])
      o.collider = bounds(s[id].x, s[id].z, 1.773, 2.614, 2.4)
      park(id)
    }
  }
  for (const item of catalogue.filter(item => has(s,item.id))) install(item, true)
  function park(id) {
    const v = s[id],
      o = objects.get(id)
    o.collider.place(v.x, v.z, v.angle)
    o.collider.enable(true)
  }
  function updateStock() {
    const n = Math.max(0, supply())
    if (resizeHill(n)) {
      slopeCollider()
      if (n <= 1) for (const f of [...loose]) if (!f.owned) remove(f)
    }
    last.visible = n === 1 && !s.finished
  }
  function settleSales() {
    if (s.sold === total && s.lastHand && !s.finished) {
      s.finished = true
      finalChime = 0.83
      s.lastHand = false
      last.visible = false
      return true
    }
    return false
  }
  function target() {
    if (s.finished) return null
    if (s.cups || carrying() || (s.waiting && !s.hands && !s.cargo)) return stand
    if (s.parked && !s.hands) return s.parked
    if (s.lastHand) return table
    if (s.stored && !s.hands && !s.load && !s.intake && !s.slices && !s.drink) return table
    // A full outlet blocks every processor. Empty it before routing to
    // an intake, even with another load in the player's hands.
    if (s.drink && (!outputRoom(s) || has(s,'pipe'))) return location(s.source)
    if (has(s,'pipe') && !has(s,'tanker') && !outputRoom(s)) return stand
    if (s.docked === 'chop' && outputRoom(s) && !s.slices) return location('chop')
    if (s.load && s.docked && !s.slices) return location(s.docked)
    if (s.drink) return location(s.source)
    if (!has(s,'tanker') && s.pipeline.length && !s.hopper && !s.load && !s.intake && !s.spread) return stand
    const onHand = s.load + s.intake + s.stored + s.hands + s.slices
    if (s.tank && !has(s, 'tanker') && (!outputRoom(s) || !(onHand + s.hopper + s.spread + s.scoop)))
      return stand
    if (s.spread) return s.roller
    if (s.scoop && s.hopper < hopperLimit(s)) return s.loader
    // A trickle from the belt should not send the player back to the press.
    if (!onHand && s.motorOn && has(s,'twin') && supply() > 1) return null
    if (!onHand && has(s,'belt') && supply() > 1 && outputRoom(s)) {
      const short = s.hopper < Math.min(batch(s,processor(s)),outputRoom(s))
      if (has(s,'digger') && (short || (s.motorOn && s.hopper < hopperLimit(s) - industrialLoad(s)))) return location('digger')
      if (s.motorOn) {
        if (s.tank && !has(s,'tanker')) return stand
        if (has(s,'loader') && !has(s,'digger') && s.hopper < hopperLimit(s) - scoopLimit(s)) return s.loader
        return null
      }
    }
    if (onHand || s.hopper) {
      return s.tier ? location(route()) : table
    }
    if (s.sold === total - 1) return supply() === 1 ? finalSpot : null
    const lost = loose.find((f) => f.owned)
    if (lost && supply() <= 1) return lost.body.translation()
    if (supply() <= 1) return null
    if (has(s, 'digger')) return location('digger')
    if (has(s, 'belt') && supply() > 1) return location(processor(s))
    return hillTarget
  }
  function guide() {
    const to = target()
    if (!to) return null
    if (to === s.parked) return [name(s.container), to, to.y + 0.45]
    if (to === stand) return [s.waiting && !s.cups && !s.cargo ? 'Collect spare cups' : 'Lemonade stand', stand, 1.67]
    if (to === table) return ['Cutting board', table, 1.36]
    if (to === finalSpot) return ['The last lemon', to, 0.54]
    if (to === hillTarget) return ['Lemon hill', to, 1.1]
    if (to === s.loader) return [s.scoop ? 'Loaded scoop' : 'Front loader', to, 1.6]
    if (to === s.roller) return ['Steamroller', to, 1.92]
    const id = Object.keys(docks).find((k) => docks[k][0] === to.x && docks[k][1] === to.z)
    if (id && id === s.source && sourceReady() && !canTip(s, id)) return [fillVerb(), to, 1.03]
    return [id ? byId[id].name : 'Dropped lemon', to, to.y || 1.12]
  }
  const tag = (id, msg) => {
    $(id).hidden = !msg
    if ($(id).textContent !== msg) $(id).textContent = msg
  }
  function hudUpdate() {
    const info = []
    // Personal carrying capacity stays with the wallet. Shared station
    // inventory belongs on the far side, even while carrying another load.
    const tool = collector(s)
    const idle = !s.hands && !s.cups && !s.cargo && !s.drink && !s.finished && s.sold < total - 1
    let carry = ''
    if (car === 'loader') {
      carry = 'Scoop ' + fmt(s.scoop) + ' / ' + fmt(scoopLimit(s)) + ' lemons'
    } else if (s.load || (idle && !has(s, 'belt'))) {
      const label = { pail: 'Bucket ', cart: 'Cart ', barrow: 'Wheelbarrow ' }[tool] || ''
      carry = label + fmt(s.load) + ' / ' + fmt(capacity(s)) + ' lemons'
    }
    tag('carry', carry)
    if (s.intake) info.push(name(s.docked) + ' · ' + fmt(s.intake) + (s.intake === 1 ? ' lemon' : ' lemons'))
    if (s.slices) info.push(s.slices + ' cut')
    if (s.drink) info.push((carrier(s) ? 'Dispenser ' : 'Pitcher ') + fmt(s.drink) + ' / ' + size(carrier(s),s))
    if (s.cargo)
      info.push(
        name(s.container) +
          (s.parked ? ' parked · ' : ' · ') +
          fmt(s.cargo) +
          (s.cargo === 1 ? ' cup' : ' cups'),
      )
    if (s.pipeline.length) info.push('In pipe ' + fmt(inFlight(s)))
    if (truck) info.push('Loading tanker ' + fmt(truck.n))
    if (has(s, 'belt') && !s.finished && !s.lastHand)
      info.push('Hopper ' + fmt(s.hopper) + ' / ' + fmt(hopperLimit(s)))
    if (s.tank && !has(s, 'tanker')) info.push('Stand tank ' + fmt(s.tank) + ' / ' + fmt(flight(s)))
    if (truck && truck.n < s.tank) info.push('Queued ' + fmt(s.tank - truck.n))
    if (s.spread) info.push('Road ' + fmt(s.spread))
    if (s.scoop && car !== 'loader') info.push('Parked scoop ' + fmt(s.scoop))
    if (s.sold === total - 1 && !s.finished)
      info.push(s.cups ? 'Serve the last cup' : s.lastHand ? 'Finish by hand' : supply() === 1 ? 'One lemon left' : 'Teammate has the last lemon')
    tag('cargo', info.join('   ·   '))
  }
  function aim(yaw, pitch) {
    if (job) return job.type
    if (s.parked && dist(s.parked) < 1.96 && !s.hands && !s.cups && !car && !working) {
      const front = -(s.parked.x - pos.x) * Math.sin(yaw) - (s.parked.z - pos.z) * Math.cos(yaw)
      if (front > dist(s.parked) * 0.35 || dist(s.parked) < 1.12) return 'retrieve'
    }
    if (s.finished || s.lastHand || inside(pos) || inBay(pos)) return ''
    if (car) return car
    if (working) return working
    if ((carrying() || (s.tank && !has(s, 'tanker'))) && dist(stand) < 2.45) return 'deliver'
    if (carrying() || (s.cups && !s.hands)) return 'transport'
    const nearTap = s.drink && dist(location(s.source)) < 2.29 && sourceReady() &&
      (!outputRoom(s) || !canTip(s, s.source)) &&
      !(s.docked === 'chop' && outputRoom(s) && !s.slices)
    if (nearTap && !outputRoom(s)) return 'fill'
    if (s.sold === total - 1) return supply()===1 && dist(finalSpot) < 2.55 ? 'last' : ''
    if ((s.hands || s.stored) && dist(table) < 2.43) {
      const facing = -(table.x - pos.x) * Math.sin(yaw) - (table.z - pos.z) * Math.cos(yaw)
      if (facing > dist(table) * 0.81) return nearTap ? 'fill' : ''
    }
    let best = 0.318,
      key = ''
    for (const id of [...Object.keys(duration), 'vat', ...vehicles]) {
      if (!has(s, id)) continue
      const to = vehicles.includes(id) ? s[id] : location(id)
      const d = dist(to)
      if (d > (vehicles.includes(id) || id === 'digger' ? 3.25 : id === 'giant' ? 2.85 : 2.29)) continue
      if (id === 'vat' && d < 1.09) {
        key = id
        break
      }
      const facing = (-(to.x - pos.x) * Math.sin(yaw) - (to.z - pos.z) * Math.cos(yaw)) / Math.max(d, 0.01)
      const weight = facing - 0.1 * d
      if (weight > best && pitch < 0.51) {
        key = id
        best = weight
      }
    }
    if (key === 'chop' || key === 'lever') {
      if (s.slices && outputRoom(s)) return 'lever'
      if (s.docked === 'chop' && outputRoom(s) && available(s,'chop')) return 'chop'
    }
    // An adjacent tap must not intercept E aimed at a usable replacement press.
    if (nearTap && !(key && (pressTransfer(s, key) || available(s, key)))) return 'fill'
    if (key && key === s.source && sourceReady() && !canTip(s, key) && !pressTransfer(s, key)) return 'fill'
    return key
  }
  function cue(action) {
    if (s.buried) return ['Clear the buried cart', 'Hold E to dig it out']
    if (s.sold === total - 1 && !s.lastHand && !s.finished && !action && supply()===1)
      return ['One lemon left', 'F  ·  Face the foot of the hill']
    if (car) {
      if (car === 'loader')
        return [
          s.scoop
            ? dist(location('belt')) < 4.31
              ? 'E  ·  Tip scoop'
              : 'Yellow intake  ·  ' + Math.round(dist(location('belt'))) + ' m'
            : 'Drive into the slope',
          'WASD drive   ·   Q park',
        ]
      return [s.spread ? 'Roll over the lemon rows' : 'E  ·  Spread a load', 'WASD drive   ·   Q park']
    }
    if (!action && !s.cups && dist(stand) < 2.45) {
      if (s.parked)
        return ['Your delivery is still on the ground', 'F  ·  Find ' + name(s.container).toLowerCase()]
      if (s.drink) return ['Lemonade waiting at the ' + name(s.source).toLowerCase(), 'F  ·  Face the outlet']
      if (s.pipeline.length) return ['Filling the stand tank', 'Watch the overhead pipe']
      if (truck) return ['Loading the tanker', cash(truck.n) + ' on delivery']
    }
    if (action === 'last') return ['Pick the last lemon', 'Back to the original table']
    if (job)
      return [
        job.type === 'tip'
          ? 'Tipping lemons'
          : job.type === 'fill'
            ? fillVerb()
            : job.kind === 'tank'
              ? 'Drawing from tank'
              : job.id === 'tray'
                ? 'Serving the tray'
                : 'Unloading lemonade',
        fmt(job.n) + (job.type === 'tip' ? ' lemons' : job.n === 1 ? ' cup' : ' cups'),
      ]
    if (action === 'retrieve')
      return ['Pick up ' + name(s.container).toLowerCase(), fmt(s.cargo) + (s.cargo === 1 ? ' cup' : ' cups')]
    if (action === 'transport') return ['Carry to the stand', 'Q  ·  Set down    F  ·  Face counter']
    if (action === 'fill')
      return [fillVerb(), fmt(s.drink) + (s.drink === 1 ? ' cup' : ' cups') + ' ready  ·  Take to the stand']
    if (action === 'deliver')
      return [
        (carrying()
          ? s.container === 'tray'
            ? 'Serve tray'
            : s.container === 'jug'
              ? 'Empty pail'
              : 'Connect hose'
          : 'Open tank tap') +
          '  ·  <b>' +
          cash(carrying() ? s.cargo : s.tank) +
          '</b>',
        '',
      ]
    if (action === 'scoop')
      return [
        s.load >= capacity(s)
          ? collector(s) === 'pail'
            ? 'Bucket full'
            : collector(s)==='cart' ? 'Cart full' : 'Wheelbarrow full'
          : collector(s)==='cart' ? 'Hold to shovel' : 'Hold to collect',
        s.load >= capacity(s) ? 'F  ·  Face the next station' : 'Release to leave with a partial load',
      ]
    if (!working && pressTransfer(s, action)) {
      if (crew && !crew.canSwitchPress()) return ['In use by a teammate', 'Wait for the current batch', false]
      return ['Switch to ' + name(action), 'Keep this batch · Hold E to keep working']
    }
    if (canTip(s, action))
      return [
        action === 'vat' ? 'Tip into the vat' : 'Load ' + name(action).toLowerCase(),
        action === 'chop' && outputRoom(s)
          ? 'Chop and press rows of ' + batch(s,'chop') + ' · Hold E to repeat'
          : outputRoom(s) && action !== 'vat' ? 'One stroke · Hold E to repeat' : 'Empty into the intake',
      ]
    if (action === 'vat' && vatReady && outputRoom(s))
      return [
        'Jump to stomp',
        s.drink ? 'Space to stomp   ·   R  ' + fillVerb() : 'Stand in the pool and press Space',
      ]
    if (verbs[action]) {
      if (['engine','giant'].includes(action) && !canTip(s,action) && !s.drink && !s.docked) {
        const amount = available(s,action)
        const ready = fmt(amount) + ' / ' + fmt(batch(s,action)) + ' ready'
        if (!outputRoom(s)) return ['Tank full', has(s,'tanker') ? 'Loading tanker' : 'Sell at the stand']
        if (powered(s,action)) {
          const mode = s.motorOn ? 'Auto on' : 'Auto off'
          if (!amount) return ['Waiting for lemons', mode + '  ·  ' + ready]
          return [working ? 'Pressing · +25% speed' : s.motorOn ? 'Hold to boost press' : verbs[action], mode + '  ·  ' + ready]
        }
        if (has(s,'belt')) return [verbs[action], ready + (amount ? '' : '  ·  Waiting for belt')]
      }
      if (!vehicles.includes(action) && action !== 'digger') {
        const parallel=hopperOnly(s,action)&&s.hopper>0
        if (!parallel && !has(s,'pipe') && s.drink && s.source !== action && action !== 'chop')
          return ['Juice at ' + name(s.source), 'F  ·  Face the dispenser', false]
        if (!parallel && s.docked && s.docked !== action && !(s.slices && action === 'lever'))
          return ['Lemons at ' + name(s.docked), 'F  ·  Face intake', false]
        if (!outputRoom(s)) {
          if (!has(s,'pipe')) return ['Dispenser full', 'R  ·  '+fillVerb(), false]
          return ['Tank full', has(s, 'tanker') ? 'Loading tanker' : 'Open the tap at the stand', false]
        }
        if (action === 'chop' && available(s,action))
          return ['Chop and press', 'Hold E  ·  ' + fmt(available(s,action)) + ' in this row']
        if (!working && s.docked === action && !s.drink && available(s, action))
          return [verbs[action], 'Hold E to work   ·   R  Take lemons back']
        if (!available(s, action))
          return [
            byId[action].name,
            action === 'chop' && s.slices
              ? 'Use the lever press on the left'
              : s.stored ? 'Crate lemons go to the cutting board' : 'Bring lemons from the hill',
            false,
          ]
      }
      if (action === 'digger' && s.hopper === hopperLimit(s))
        return ['Hopper full', 'Work the press to make room']
      if (action === 'digger' && supply() <= 1)
        return ['Slope cleared', 'Finish the lemons already collected']
      if (action === 'digger') {
        if (s.motorOn && has(s,'twin') && !working) return ['Hold to dig faster', 'Auto on  ·  Linked to big press']
        const helping = s.motorOn && working === 'digger' && !crew?.occupied(processor(s))
        return [verbs[action], fmt(industrialLoad(s)) + ' per cut' + (helping ? '  ·  Auto press +15%' : '')]
      }
      const spec = ['engine','mill','chop','giant'].includes(action) ? fmt(batch(s, action)) + ' per stroke' : byId[action].spec
      return [
        verbs[action],
        s.drink && s.source === action
          ? 'Hold E for more   ·   R  ' + fillVerb()
          : working
            ? 'Hold E to work   ·   Drag to speed up'
            : spec,
      ]
    }
  }
  function collect(reach) {
    const p = reach.pos
    if (carrying() || s.load >= capacity(s) || (!reach.f?.owned && supply() <= 1) || s.buried) return
    if (collector(s) === 'pail' && !bucket.available) return
    const single = !!reach.f || collector(s) === 'pail'
    const n = single
      ? 1
      : Math.min(supply() - 1, capacity(s) - s.load, scoopSize(s))
    if(!reach.f?.owned&&crew&&!crew.canPick(reach.pos))return
    const sample = takeFruit(reach, !single)
    if (!sample) return
    s.load += n
    if (collector(s) === 'pail') {
      bucket.catchAt(sample)
      leanIntoBucket(sample.position)
    } else objects.get(collector(s))?.pickup?.catchAt(sample.position, s.load - n, s.load, capacity(s))
    if (!reach.f) {
      s.plucked += n
      if (has(s, 'cart') && p.y > 1.63 && s.load === n && s.plucked - (s.slideAt || 0) > 1000) {
        s.buried = 1.74
        s.slideAt = s.plucked
        say('Slide! Hold E to free the cart.')
      }
    }
    fx('pick')
    refresh('scoop', reach.f?.netId || 0, n,sample.position)
  }
  function sell(kind, n) {
    if (!checkout(s, kind, n)) return
    fx('sell')
    refresh('sale', kind, n)
  }
  function fill() {
    if (!job && !s.drink && !car && !s.cargo && !s.cups && s.docked && dist(location(s.docked)) < 2.4) {
      stop()
      const locationId=s.docked
      if (!retrieveLoad(s)) {
        say('Carrier full')
        return true
      }
      vatReady = s.docked === 'vat'
      fx('lift')
      refresh('recover',locationId)
      return true
    }
    if (job || !s.drink || car || dist(location(s.source)) >= 2.4) return false
    if (s.cargo || s.cups || s.hands >= 2) {
      say(s.parked ? 'Retrieve your delivery first' : 'Free your hands at the stand or board')
      return false
    }
    stop()
    const id = carrier(s)
    const n = Math.min(s.drink, id ? size(id,s) : 2 - s.hands)
    job = {
      type: 'fill',
      source: s.source,
      n,
      id,
      p: 0,
      duration: fillDuration(id, n),
    }
    fx(id ? 'latch' : 'lift')
    return true
  }
  function setDown(yaw) {
    if (job || car || working || s.parked || s.lastHand || (!s.cups && !s.cargo)) return false
    const spot = putDown(pos, yaw, s.container === 'barrel')
    if (!spot) {
      say('Find a clear spot')
      return true
    }
    if (s.cups) {
      s.cargo = s.cups
      s.cups = 0
      s.container = 'cups'
    }
    s.parked = spot
    fx('place')
    refresh('park', spot)
    return true
  }
  function advanceJob(dt) {
    const j = job
    const old = j.p
    const rate = j.type === 'fill' ? bonus(s,6) * fillBoost(s)
      : bonus(s,11) * serveBoost(s) * (j.type === 'tip' ? tipBoost(s) : j.kind === 'tank' ? tapBoost(s) : 1)
    j.p = clamp(old + dt * rate / j.duration)
    const hit = (t) => old < t && j.p >= t
    if (j.type === 'tip') {
      if (hit(0.27)) fx('slide')
      if (hit(0.68)) fx('bounce')
    } else if (j.type === 'fill') {
      if (hit(0.19)) fx('pour')
      if (!j.id && j.n === 2 && hit(0.63)) fx('pour')
      if (
        j.id === 'tray' &&
        Math.floor(clamp((j.p - 0.16) / 0.65) * j.n) > Math.floor(clamp((old - 0.16) / 0.65) * j.n)
      )
        fx('drip')
      if (hit(0.865)) fx(j.id === 'barrel' ? 'latch' : 'cup')
    } else if (hit(0.29)) fx(j.id === 'tray' ? 'cup' : 'pour')
    if (j.type === 'deliver' && hit(0.865)) sell(j.kind, j.n)
    if (j.p < 1) return
    job = null
    if (j.type === 'tip') {
      if (unload(s, j.source)) {
        refresh('tip', j.source)
        // A tap commits one stroke, including the time spent emptying the carrier.
        if (j.source === 'vat' || available(s, j.source)) activate(j.source)
      }
    } else if (j.type === 'fill') {
      draw(s)
      if (s.cups) liftCups(rig.pickup())
      refresh('draw', j.source)
    }
  }
  function drive(id) {
    objects.get(id).collider.enable(false)
    car = id
    speed = 0
    head = s[id].angle
    pos.set(s[id].x, 0.067, s[id].z)
    fx('latch')
    if (id === 'roller' && !s.spread) spread()
  }
  function spread() {
    if (s.spread || !outputRoom(s)) return
    const n = processLoad(s, 'roller')
    if (!n) {
      say('Fill the hopper first')
      return
    }
    s.rows = Array.from({ length: 8 }, (_, i) => Math.floor(((i + 1) * n) / 8) - Math.floor((i * n) / 8))
    refresh('process','roller')
    fx('slide')
  }
  function activate(id, reach) {
    if (job || s.buried) return true
    if (id === 'fill') {
      fill()
      return true
    }
    if (id === 'transport') return true
    if (id === 'retrieve') {
      if (s.container === 'cups') {
        s.cups = s.cargo
        s.cargo = 0
        s.container = ''
        const { x, y, z } = s.parked
        liftCups({ centers: [-0.095, 0.095].map((dx) => V(x + dx, y + 0.114, z)) })
      }
      s.parked = null
      fx('lift')
      refresh('retrieve')
      return true
    }
    if (car === 'roller') {
      if (!outputRoom(s)) say('Tank full · sell at the stand')
      else spread()
      return true
    }
    if (car === 'loader') {
      if (!s.scoop) say(supply()>1 ? 'Drive the bucket into the yellow slope' : 'Slope cleared · Park with Q')
      else if (dist(location('belt')) < 4.31) {
        const n = Math.min(hopperLimit(s) - s.hopper, s.scoop)
        s.hopper += n
        s.scoop -= n
        handOff = 0.83
        fx('slide')
        refresh('dump')
        say(n ? 'Hopper +' + fmt(n) : 'Hopper full')
      } else say('Tip into the yellow intake at the foot of the conveyor')
      return true
    }
    if (id === 'deliver') {
      const kind = carrying() ? 'cargo' : 'tank'
      job = {
        type: 'deliver',
        kind,
        id: kind === 'tank' ? 'tank' : s.container,
        n: s[kind],
        p: 0,
        duration: s.container === 'tray' ? 1.09 : 1.41,
      }
      fx('latch')
      return true
    }
    if (id === 'last') return false
    if (!verbs[id] && id !== 'scoop') return false
    if (working) return true
    if (vehicles.includes(id)) {
      drive(id)
      return true
    }
    if (id === 'scoop') {
      if (!reach || s.load >= capacity(s)) return true
      groundSweep = reach.f ? camera.getWorldDirection(V()) : false
      collect(reach)
      loadTime = (collector(s) === 'pail' ? 0.175 : 0.313) / bonus(s,5)
      return true
    }
    const transfer = pressTransfer(s, id)
    if (transfer) {
      if (crew && !crew.canSwitchPress()) {
        say('In use by a teammate')
        return true
      }
      Object.assign(s, transfer)
      vatReady = s.docked === 'vat'
      refresh('switchPress', id)
    }
    if (canTip(s, id)) {
      job = {
        type: 'tip',
        source: id,
        id: collector(s),
        n: s.load,
        p: 0,
        duration: collector(s) === 'pail' ? 1.04 : 0.86,
      }
      fx('lift')
      return true
    }
    if (id === 'vat') {
      if (available(s, 'vat')) {
        vatReady = true
        fx('slide')
        say('Jump into the pool to stomp the lemons')
      }
      return true
    }
    if (id === 'digger') {
      if (supply() <= 1 || s.hopper >= hopperLimit(s)) {
        say(supply() <= 1 ? 'Slope cleared' : 'Hopper full · Work the press')
        return true
      }
    } else if (!available(s, id) && !awaitingFeed(id)) return true
    working = id
    progress = powered(s,id) && s.motorOn ? s.motorPhase : 0
    if (powered(s,id)) s.motorPhase = 0
    hold = 0.17
    fx('lever')
    return true
  }
  function stop() {
    if (job) return true
    if (car) {
      const v = s[car]
      const side = v.x > 0 ? -1 : 1
      pos.set(v.x + side * 2.07, 0.064, v.z)
      park(car)
      speed = 0
      car = ''
      save()
      fx('latch')
      return true
    }
    if (!working) return false
    working = ''
    sliding = 0
    progress = 0
    return true
  }
  function crush(n,i) {
    dispatch(s, n, 'roller')
    refresh('roll',i)
  }
  function driving(dt, keys, stick) {
    const v = s[car],
      o = objects.get(car)
    const throttle = clamp(Number(keys.has('KeyW')) - Number(keys.has('KeyS')) - (stick?.y || 0), -1, 1)
    const steering = clamp(Number(keys.has('KeyA')) - Number(keys.has('KeyD')) - (stick?.x || 0), -1, 1)
    speed = damp(
      speed,
      throttle * 5.8 * bonus(s,3) * driveBoost(s,car) * (car === 'loader' && s.scoop ? 0.71 : 1),
      3.47,
      dt,
    )
    head += steering * dt * (0.88 + Math.min(1, Math.abs(speed) * 0.25)) * (speed < -0.1 ? -1 : 1)
    const dx = -Math.sin(head),
      dz = -Math.cos(head)
    const x = v.x + dx * speed * dt,
      z = v.z + dz * speed * dt
    const r = Math.hypot(x, z)
    const other = s[car === 'loader' ? 'roller' : 'loader']
    const clear = !other || Math.hypot(x - other.x, z - other.z) > 2.48
    if (
      clear &&
      (r < 7.17 || (z < -4 && z > -9.18 && Math.abs(x) < 6.41)) &&
      Math.hypot(x + 2.7, z + 6.93) > 1.7 &&
      Math.hypot(x - 5.81, z + 6.46) > 1.76 &&
      z > -7.55
    ) {
      v.x = x
      v.z = z
    } else speed = 0
    v.angle = head
    pos.set(v.x, 0.065, v.z)
    o.root.position.copy(pos)
    o.root.position.y = o.ground
    o.root.rotation.y = head
    travel += dt * speed
    if (
      car === 'loader' &&
      !s.scoop &&
      speed > 0.2 &&
      supply() > 1 &&
      (height(v.x + dx * 2.39, v.z + dz * 2.39) > 0.04 || v.z < -7.32)
    ) {
      s.scoop = Math.min(scoopLimit(s), supply() - 1)
      pluck(V(v.x + dx * 1.86, 0, v.z + dz * 1.86), true)
      speed = 0
      refresh('load')
      fx('detent')
      say('Scoop full · reverse and tip at the conveyor')
    }
    if (car === 'roller' && s.spread) {
      for (let i = 0; i < 8; i++) {
        if (
          !s.rows[i] ||
          Math.abs(v.z + dz * 1.11 - rows[i].position.z) > 0.739 ||
          Math.abs(v.x + dx * 1.11 - pad.x) > 1.375
        )
          continue
        const n = Math.min(s.rows[i], outputRoom(s))
        if (!n) continue
        s.spread -= n
        s.rows[i] -= n
        crush(n,i)
        fx('squeeze')
        shake = 0.041
      }
    }
    if (Math.abs(speed) > 0.36 && Math.floor(travel * 1.8) !== stamp) {
      stamp = Math.floor(travel * 1.8)
      fx('ratchet', 0.48)
    }
    o.animate(1 - handOff / 0.83, handOff > 0, (s.scoop || 0) / scoopLimit(s), travel, s.mods[3])
    const pullback = dz > 0 ? clamp((v.z + 7.4) / dz, 1.1, 4.82) : 4.82
    const side = car === 'roller' ? 1.84 : 1.46
    camera.position.set(v.x - dx * pullback - dz * side, 4.74 + shake, v.z - dz * pullback + dx * side)
    camera.lookAt(v.x + dx * 1.73, 0.652, v.z + dz * 1.73)
    camera.fov = touchDevice && camera.aspect < 1 ? 90 : 64
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function pump(dt) {
    if (!has(s, 'belt') || s.finished || s.lastHand) return
    if (s.hopper < hopperLimit(s)) beltTime += dt * bonus(s,9)
    beltCarry += dt
    if (beltCarry < 0.55) return
    const n = Math.min(Math.floor(flow(s) * beltCarry), supply() - 1, hopperLimit(s) - s.hopper)
    beltCarry = 0
    if (n <= 0) return
    s.hopper += n
    if (s.elapsed - (s.lastBite || 0) > 17) {
      s.lastBite = s.elapsed
      const x = 4.7 + Math.sin(s.elapsed * 0.063) * 1.683
      slopeCollider(dig(x, -9.45 - 0.91 * Math.sin(s.elapsed * 0.039), 0.216))
    }
    refresh()
  }
  function awaitingFeed(id) {
    return (id === 'engine' || id === 'giant') && has(s,'belt') && !s.hopper &&
      outputRoom(s) > 0 && supply() > 1 && !s.drink && !s.docked
  }
  const digging = () => working === 'digger' || !!crew?.occupied('digger')
  function automate(dt){
    if (!crew?.guest && advancePipe(s, dt)) {
      if (!has(s, 'tanker')) fx('drip')
      refresh()
    }
    if (!crew?.guest && has(s, 'tanker') && s.tank) {
      if (!truck) {
        truck = { n: s.tank, p: 0 }
        fx('latch', 0.52)
      }
      truck.p += dt * bonus(s,7) / 1.26
      if (truck.p >= 1) {
        sell('tank', truck.n)
        truck = null
      }
    }
    if(!crew?.guest) {
      pump(dt)
      if (s.motorOn) {
        const id = processor(s)
        if (runWheel(s,dt,supply(),digging())) {
          pluck(V(4.6, 0.5, -9.742), true)
          refresh()
        }
        const occupied = working === id || job?.source === id || crew?.occupied(id)
        if (runMotor(s,dt,supply(),occupied,digging())) {
          if (dist(location(id)) < 5) fx('detent',.5)
          refresh()
        }
      }
    }
    else {
      if(has(s,'belt')&&s.hopper<hopperLimit(s))beltTime+=dt * bonus(s,9)
      for(const packet of s.pipeline)packet.t=Math.min(1,packet.t+dt/pipeTime(s))
    }
  }
  function tick(dt, down, keys, action, reach, moving, grounded, manual, approaching, stick) {
    const reaching =
      approaching &&
      (working === 'twist' || (job?.type === 'fill' && !job.id) || (job?.type === 'tip' && job.id === 'pail'))
    s.elapsed += dt
    // A stray throw can settle on an unreachable roof. Once the hill is
    // empty, move those lemons into the existing crate, six at a time.
    if (!crew?.guest && s.stored < 6 && supply() === 1 && loose.length) {
      const lost = loose.find(f=>f.owned && f.age>4)
      if (lost) {
        remove(lost)
        s.stored++
        say('Lost lemon returned to the cutting board')
        refresh()
      }
    }
    if (s.elapsed > nextSave) {
      nextSave = s.elapsed + 8
      save()
    }
    if (notice > 0 && !working) {
      notice -= dt
      if (notice <= 0) $('milestone').hidden = true
    }
    finalChime = Math.max(0, finalChime - dt)
    if (!finalChime && s.finished && !ended && !manual && !s.celebrated) {
      beginFinale()
      return
    }
    handOff = Math.max(0, handOff - dt)
    shake = damp(shake, 0, 12, dt)
    vatPulse = Math.max(0, vatPulse - dt * 1.57)
    automate(dt)
    if (job && !reaching) advanceJob(dt)

    if (car) driving(dt, keys, stick)
    else travel += moving * dt * 6
    if (s.buried && down) {
      s.buried = Math.max(0, s.buried - dt)
      if (!s.buried) {
        say('Cart freed')
        save()
      }
    }
    if (!manual && !car && !working && !job) {
      // A loose lemon in front of the pile can start the sweep. Continue
      // into the slope under the reticle, never into a fallback behind it.
      if (!down || reach?.onSlope || (groundSweep && camera.getWorldDirection(V()).dot(groundSweep) < 0.977))
        groundSweep = false
      if (action === 'scoop' && down && reach && (!groundSweep || reach.f) && s.load < capacity(s)) {
        loadTime -= dt
        if (loadTime <= 0) {
          collect(reach)
          loadTime += (collector(s) === 'pail' ? 0.175 : 0.225) / bonus(s,5)
        }
      }
      if ((vatReady || (crew?.live && s.docked==='vat')) && grounded && !previous && dist(location('vat')) < 1.24) {
        const n = processLoad(s, 'vat')
        if (n) {
          notice = 0
          $('milestone').hidden = true
          vatPulse = 1
          fx('squeeze')
          fx('pour')
          shake = 0.03
          refresh('process','vat')
        }
        vatReady = available(s, 'vat') > 0
      }
      previous = grounded
    }
    // The cut and the matching press are one action. Releasing prevents
    // another row. Stepping away still leaves the cut fruit for later.
    if (sliding) {
      if (!available(s,'lever')) stop()
      else sliding = Math.max(0, sliding - dt)
    } else if (working && !reaching && awaitingFeed(working) && !available(s,working)) {
      if (!down) stop()
    } else if (working && !reaching) {
      hold -= dt
      if (!down && hold <= 0 && ['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((k) => keys.has(k))) stop()
      if (working) {
        const id = working
        const before = progress
        progress = Math.min(
          1,
          progress + (dt + Math.min(dt * (dragLimit - 1), drag * 0.00066)) * manualRate(s, id),
        )
        if (Math.floor(progress * 9) > Math.floor(before * 9)) fx('ratchet', 0.74)
        if (!['twist', 'lever'].includes(id) && before < 0.45 && progress >= 0.45) {
          shake = id === 'giant' ? 0.126 : 0.021
          fx(id === 'chop' ? 'chop' : id === 'digger' ? 'slide' : 'squeeze')
          if (['giant', 'engine'].includes(id)) fx('latch')
        }
        if (['twist', 'lever'].includes(id) && before < 0.16 && progress >= 0.16) fx('squeeze', 0.92)
        if (['twist', 'lever'].includes(id) && before < 0.67 && progress >= 0.67) fx('squeeze')
        if (progress === 1) {
          if (id === 'digger') {
            const n = Math.max(0, Math.min(industrialLoad(s), supply() - 1, hopperLimit(s) - s.hopper))
            s.hopper += n
            if (n) pluck(V(4.6, 0.5, -9.742), true)
            say('Excavated ' + fmt(n))
          } else {
            processLoad(s, id)
            if (id === 'giant') shake = 0.123
          }
          refresh('process',id)
          fx('detent')
          const next = id === 'chop' && s.slices ? 'lever'
            : id === 'lever' && !s.slices && s.docked === 'chop' ? 'chop' : ''
          if ((down || id === 'chop') && next && outputRoom(s) && available(s,next) && (!crew || crew.reserve(next))) {
            working = next
            progress = 0
            if (next === 'lever') sliding = slideTime
          } else if (
            !down ||
            id === 'chop' ||
            (id === 'digger' ? s.hopper >= hopperLimit(s) || supply() <= 1 : !available(s, id) && !awaitingFeed(id))
          ) {
            stop()
            if (down && earned(s,'pour') && id === s.source && sourceReady() && !s.cargo && !s.cups &&
              !has(s,'pipe') && !s.hands && !(s.docked === 'chop' && outputRoom(s))) fill()
          } else progress = 0
        }
      }
    }
    drag = 0
    switchBox?.set(s.motorOn,dt)
    rig.update(dt, reaching ? null : working, progress, reaching ? null : job, truck?.p || 0, vatPulse)
    feed(dt, working, progress, beltTime, has(s, 'belt') && supply() > 1 && s.hopper < hopperLimit(s))
    const bulk = collector(s),
      liquid = s.container || carrier(s)
    for (const [id, o] of objects) {
      const remote=crew?.activity(id)
      const running = !reaching && working === id
      const wheel = id === 'digger' && !running && !remote && s.motorOn && s.digPhase > 0
      if (wheel && crew?.guest) s.digPhase = Math.min(1, s.digPhase + dt * wheelRate(s))
      const automatic = !running && !remote && s.motorOn && powered(s,id) && s.motorPhase > 0
      if (automatic && crew?.guest) s.motorPhase = Math.min(1, s.motorPhase + dt * motorRate(s,digging()))
      if (vehicles.includes(id)) {
        if (!car || car !== id) {
          o.root.position.set(s[id].x, o.ground, s[id].z)
          o.animate(0, false, id === 'loader' ? (s.scoop || 0) / scoopLimit(s) : 0, 0, s.mods[3])
        }
        continue
      }
      if (id === 'pail' && bulk === 'pail') {
        const tipping = job?.type === 'tip' && job.id === 'pail'
        const held =
          !working &&
          !manual &&
          !car &&
          !carrying() &&
          !s.cups &&
          !s.hands &&
          ((!job && (s.load > 0 || action === 'scoop')) || (tipping && reaching))
        const visible = bucket.pose(dt, moving, travel, held, tipping && !reaching ? job : null, rig.bin)
        if (visible !== null) {
          o.animate(0, false, visible / capacity(s), travel, s.mods[0], s.mods[2])
          continue
        }
      }
      if (id === 'pail') o.root.rotation.set(0, 0, 0)
      else if (o.pickup) o.root.rotation.set(0, 0, 0, 'YXZ')
      else o.root.rotation.z = 0
      const special = job && job.id === id && job.kind !== 'tank'
      const ride =
        ((id === bulk && id !== 'pail' && s.load > 0 && !carrying() && !s.cups) ||
          (id === liquid && carrying())) &&
        !job &&
        !manual &&
        !car &&
        !working
      o.handles.visible = !!ride
      if (ride) {
        const small = ['tray', 'pail', 'jug'].includes(id)
        const offset = small
          ? id === 'tray'
            ? V(0.09, -0.31, -0.674)
            : V(0.211, -0.364, -0.666)
          : V(0, -1.523, id === 'barrel' ? -1.347 : -1.021)
        if (small) {
          offset.applyQuaternion(camera.quaternion)
          o.root.position.copy(camera.position).add(offset)
          o.root.scale.setScalar(id === 'tray' ? 0.684 : 0.536)
          o.root.rotation.z = 0.025 * moving * Math.sin(2 * travel)
        } else {
          o.root.position.copy(pos).add(offset.applyAxisAngle(V(0, 1, 0), camera.rotation.y))
          if (id === 'barrel') o.root.scale.setScalar(0.887)
          o.root.position.y = pos.y + 0.036 - 0.23 * clamp(s.buried)
          if (o.pickup) {
            // Raise the front wheel at the foot of the pile, keeping the
            // rear grips by the player's hands as the tub follows the slope.
            const x = pos.x + 1.49*offset.x, z = pos.z + 1.49*offset.z
            const rise = Math.max(height(x + 0.3*offset.z, z - 0.3*offset.x),
              height(x - 0.3*offset.z, z + 0.3*offset.x)) - pos.y
            const tilt = clamp((rise - 0.235) * 0.65, 0, 0.32)
            o.root.rotation.x = tilt
            o.root.position.y += 0.85 * Math.sin(tilt)
          }
        }
        o.root.rotation.y = camera.rotation.y
        o.root.position.y += moving * 0.013 * Math.sin(4 * travel)
      } else {
        o.root.scale.setScalar(1)
        o.root.rotation.y = id === 'belt' ? 0.453 : id === 'digger' ? 0.64 : 0
        o.root.position.set(o.home.x, o.ground, o.home.z)
      }
      if (id === s.container && s.parked) {
        o.root.position.copy(s.parked)
        o.root.rotation.y = s.parked.yaw
      }
      let ratio = 0
      if (special) ratio = rig.position(o, id, job) / (id === bulk ? capacity(s) : size(id,s))
      else if (id === bulk) ratio = s.load / capacity(s)
      else if (id === liquid) ratio = s.cargo / size(id,s)
      else if (id === 'pipe') {
        const draining = truck || (job?.kind === 'tank' ? job : null)
        const left = s.tank - (draining ? draining.n * ease(draining.p) : 0)
        ratio = has(s, 'tanker') ? clamp(left / Math.max(1, s.tank)) : left / flight(s)
      } else if (id === 'belt') ratio = supply() > 1 ? 1 : 0
      else if (id === 'vat') {
        const loaded = vatReady || s.docked === 'vat'
        const entering = job?.type === 'tip' && job.source === 'vat'
        ratio = entering
          ? Math.min(1, (s.intake + s.load * ease((job.p - 0.525) / 0.432)) / 152)
          : loaded
            ? Math.min(1, (s.intake + s.hands) / 152)
            : 0
      } else if (batch(s, id))
        ratio =
          running ||
          s.docked === id ||
          (id === 'lever' && s.slices) ||
          ((id === 'engine' || id === 'giant') && s.hopper)
            ? Math.min(1, available(s, id) / batch(s,id))
            : 0
      if (id === 'lever' && s.slices) ratio = 0
      if (id === 'chop') {
        // Switch to the two moving halves exactly as the blades enter.
        if (running && progress >= 0.4) ratio = 0
        else ratio *= batch(s, id) / 16
      }
      const collecting = ride && id === bulk && action === 'scoop' && loadTime > 0 && down
      if (collecting && id === 'cart') o.root.position.y += 0.014 * Math.sin((loadTime / 0.225) * PI)
      o.animate(
        running ? progress : wheel ? s.digPhase : automatic ? s.motorPhase : remote?.amount || 0,
        running || wheel || automatic || !!remote || (id === 'vat' && vatPulse > 0),
        ratio,
        id === 'belt' ? beltTime : ride ? travel : 0,
        id === bulk ? s.mods[0] : s.mods[1],
        s.mods[2],
        collecting ? loadTime / 0.225 : 0,
        special && job.type === 'fill' ? job.n : 0,
        id === bulk ? capacity(s) : undefined,
      )
      o.pickup?.settle(dt,ride)
    }
    for (let i = pending.length - 1; i >= 0; i--) {
      const d = pending[i]
      d.t += dt
      const k = ease(d.t / 1.28)
      if (job?.id === d.id || job?.source === d.id || working === d.id || (d.id === bulk && s.load) || (d.id === liquid && s.drink)) {
        pending.splice(i, 1)
        continue
      }
      const at = d.o.root.position
      // Bring small orders through the door and down the clear aisle.
      const aisle = d.o.home.z < 8 ? 8.22 : 10.41
      at.x = 16.28 + (at.x - 16.28) * ease(k * 1.18)
      at.z = 9.35 + (aisle - 9.35) * ease(3 * k) + (at.z - aisle) * ease((k - 0.72) / 0.28)
      at.y += Math.sin(k * PI) * 0.093
      d.o.root.scale.setScalar(0.56 + 0.44 * ease((k - 0.54) / 0.46))
      if (k === 1) {
        pending.splice(i, 1)
        fx('place', 0.67)
      }
    }
    floor.visible = s.spread > 0
    rows.forEach((r, i) => (r.visible = !!s.rows[i]))
    hudUpdate()
  }
  return {
    install,
    ending,
    clearStreet() {
      // Keep the street clear for the delivery convoy and the final dolly.
      const visible = [...extras, ...rows, ...Array.from(objects.values(), (o) => o.root)].filter(
        (o) => o.visible,
      )
      for (const o of visible) o.visible = false
      return () => {
        for (const o of visible) o.visible = true
      }
    },
    fill,
    setDown,
    park,
    cancelJob(){job=null;stop()},
    get operator(){return car||working||job?.source|| (job?'counter':'')},
    get transfer() {
      return job?.type
    },
    guide,
    target,
    aim,
    cue,
    activate,
    toggleMotor,
    stop,
    tick,automate,
    updateStock,
    settleSales,
    supply,
    say,
    get busy() {
      return !!(working || car || job)
    },
    get canCollect() {
      if (job || car || s.cargo || s.cups) return false
      if (s.drink) return s.hands < 2 && dist(location(s.source)) < 2.4
      return s.docked && !s.slices && dist(location(s.docked)) < 2.4
    },
    get driving() {
      return !!car
    },
    get viewpoint() {
      if (job?.type === 'deliver') return 'counter'
      if (job?.type === 'fill' && job.id === 'barrel') return 'barrel:' + job.source
      if (job?.type === 'fill' && job.source === 'vat') return 'pump'
      if (job?.type === 'fill' && job.id === 'tray') return 'tray:' + job.source
      if (job?.type === 'tip' && ['twist','lever','mill','chop'].includes(job.source)) return 'tip:' + job.source
      if (job?.source === 'chop' || working === 'chop' ||
          (working === 'lever' && (s.slices || s.docked === 'chop'))) return 'row'
      if (working === 'lever') return 'stroke'
      return job?.source || working
    },
    get operating() {
      return working || job?.type
    },
    get amount() {
      return job?.p ?? progress
    },
    get ended() {
      return ended
    },
    drag(n) {
      drag += n
    },
    objects,
    get speed() {
      return (
        (s.load
          ? 1 - ((earned(s,'stride') ? 0 : earned(s,'haul') ? .145 : .29) * s.load) / capacity(s)
          : carrying() && !earned(s,'wheels')
            ? 1 - (0.18 * s.cargo) / size(s.container,s)
            : 1) * bonus(s,4) * (s.load || carrying() || s.cups || s.hands ? bonus(s,2) : 1)
      )
    },
  }
}
