import { earned, cycleBoost, scoopParts, handful } from './stand.js'
// Physical inventory is conserved across jobs. Currency (including slot money)
// is independent of the number of lemons sold.
export const total = 1_000_000_000
export const catalogue = [
  [
    'twist',
    'Hand juicer',
    3,
    'Press',
    'Twist both halves. Lift the pitcher and pour at the juicer.',
    '1 lemon per cycle',
  ],
  [
    'pail',
    'Picking bucket',
    9,
    'Collect',
    'Hold E at the hill to scoop eight. Tip at the juicer. A serving tray carries all eight drinks.',
    '8 lemons',
  ],
  [
    'tray',
    'Serving tray',
    10,
    'Deliver',
    'Pull the dispenser tap to fill up to eight cups. Carry the tray to the stand.',
    '8 cups',
  ],
  ['lever', 'Lever press', 12, 'Press', 'Pull the handle down twice, once per half.', 'Faster single press'],
  [
    'barrow',
    'Wheelbarrow',
    44,
    'Collect',
    'Carry more as sales grow. The pipe and engine press increase your load further.',
    '32 lemons',
  ],
  [
    'chop',
    'Chopping lever',
    58,
    'Press',
    'Chop and press a row in one go. Hold E to work through the load.',
    '8 per stroke',
  ],
  [
    'jug',
    'Lemonade pail',
    52,
    'Deliver',
    'Fill a pail at the tap and empty it into the stand dispenser.',
    '32 cups',
  ],
  [
    'barrel',
    'Barrel cart',
    320,
    'Deliver',
    'Pump a barrel full, then wheel it over and hook up the hose.',
    '160 cups',
  ],
  [
    'mill',
    'Crank mill',
    416,
    'Press',
    'Turn the handle to crush whole fruit between steel rollers.',
    '32 per turn',
  ],
  [
    'cart',
    'Shovel & cart',
    640,
    'Collect',
    'Hold E at the hill to shovel. The cart replaces your wheelbarrow and parks beside the garage.',
    '256 lemons',
  ],
  [
    'vat',
    'Stomping vat',
    3584,
    'Press',
    'Empty a load into the pool. Jump onto the fruit to juice it.',
    '160 per landing',
  ],
  [
    'pipe',
    'Gravity pipe',
    4608,
    'Automate',
    'Juice flows to the stand. Sell at the counter. Wheelbarrow holds 384 lemons, cart holds 512.',
    '4,096 cup tank',
  ],
  [
    'engine',
    'Engine press',
    10240,
    'Press',
    'Work the motorized piston. Wheelbarrow holds 768 lemons, cart holds 1,024.',
    '1,024 per stroke',
  ],
  [
    'belt',
    'Conveyor',
    24576,
    'Automate',
    'Feeds the press from the hill. Add a press motor to squeeze automatically.',
    '320 per second',
  ],
  [
    'loader',
    'Front loader',
    112000,
    'Collect',
    'Drive into the hill. Tip your scoop at the yellow intake on the belt.',
    '24,000 per scoop',
  ],
  [
    'roller',
    'Steamroller',
    800000,
    'Press',
    'Spread a hopper load across the turning circle. Roll over the marked rows.',
    '120,000 per run',
  ],
  [
    'tanker',
    'Road tanker',
    1480000,
    'Automate',
    'Automatically sell every drop from the pipe. Includes a faster belt.',
    'Continuous sales',
  ],
  [
    'digger',
    'Bucket-wheel digger',
    14800000,
    'Collect',
    'Work the excavator beside the hill to feed industrial loads into the line.',
    '1 million per cut',
  ],
  [
    'giant',
    'The big press',
    275000000,
    'Press',
    'Lower the ram to crush larger loads. Speeds up the belt by 15%. Squeeze the last lemon by hand.',
    '1 million per stroke',
  ],
  // Keep new equipment at the tail so saved tiers and network IDs stay stable.
  [
    'motor',
    'Press motor',
    30000,
    'Automate',
    'Your best press runs on its own. T switches it off or on. Hold E for 25% extra speed.',
    'Automatic pressing',
  ],
  [
    'twin',
    'Twin drive',
    400000000,
    'Automate',
    'Doubles loads and belt speed. With the press motor on, the digger runs by itself too.',
    '2 million per stroke',
  ],
].map(([id, name, cost, line, description, spec], i) => ({ id, name, cost, line, description, spec, i }))
export const byId = Object.fromEntries(catalogue.map((o) => [o.id, o]))
export const has = (s, id) => (s.owned ? s.owned.includes(id) : s.tier > byId[id].i)
export const fmt = (n) => Math.round(n).toLocaleString('en-US')
export const cash = (n) => '$' + fmt(n)
export const raw = (s) =>
  s.load + (s.intake || 0) + s.stored + s.hands + s.hopper + s.slices + s.spread + (s.scoop || 0)
export const inFlight = (s) => s.pipeline?.reduce((n, packet) => n + packet.n, 0) || 0
// A lemon counts towards the goal only once its lemonade has been sold.
// Physical stock also excludes fruit and juice currently being handled.
export const toServe = (s) => Math.max(0, total - s.sold)
export const stock = (s) =>
  total - s.sold - (s.waiting || 0) - s.cups - s.drink - s.tank - raw(s) - (s.cargo || 0) - inFlight(s)
export const fillDuration = (id, n) => id === 'tray' ? 0.78 + 0.245 * n : id ? 1.57 : 1.24 * n
export const slideTime = 0.26
export const size = (id, s) => ({ barrel: s && earned(s,'lining') ? 256 : 160, jug: 32, tray: 8 })[id] || 2
export function setupDelivery(s) {
  s.pipeline ??= []
  s.cargo ??= 0
  s.container ??= ''
  s.parked ??= null
  s.docked ??= ''
  s.source ??= s.drink ? (has(s, 'pipe') ? 'vat' : processor(s) === 'chop' ? 'lever' : processor(s)) : ''
  // In older saves a docked load was stored in the carrier's slot.
  if (s.intake == null) {
    s.intake = s.docked ? s.load : 0
    if (s.docked) s.load = 0
  }
  if (!s.intake) s.docked = ''
}
// The carrier and the machine each own their fruit. Commit transfers once,
// at the end of the tip, so interrupting the animation cannot duplicate fruit.
export function canTip(s, id) {
  return (
    !!s.load &&
    (!s.docked || s.docked === id) &&
    !s.slices &&
    (id === 'vat' || id === 'chop' || (id !== 'roller' && batch(s, id) > 0))
  )
}
export function unload(s, id) {
  if (!canTip(s, id)) return 0
  const n = s.load
  s.intake += n
  s.load = 0
  s.docked = id
  return n
}
export function retrieveLoad(s) {
  const n = Math.min(s.intake, capacity(s) - s.load)
  if (n <= 0) return 0
  s.intake -= n
  s.load += n
  if (!s.intake) s.docked = ''
  return n
}
// A pour is atomic. Until the vessel is lifted, reloading restores the juice to the spout.
export function draw(s) {
  if (!s.drink || s.cargo || s.cups) return 0
  const id = carrier(s)
  const n = Math.min(s.drink, id ? size(id,s) : 2 - s.hands)
  if (!n) return 0
  if (id) {
    s.cargo = n
    s.container = id
  } else s.cups += n
  s.drink -= n
  if (!s.drink) s.source = ''
  return n
}
export function dispatch(s, n, from) {
  if (!n) return
  if (s.pipeline) s.pipeline.push({ from, n, t: 0 })
  else s.tank += n
}
export function advancePipe(s, dt) {
  let arrived = 0
  for (const packet of s.pipeline) {
    packet.t += dt / pipeTime(s)
    if (packet.t >= 1) arrived += packet.n
  }
  if (arrived) {
    s.pipeline = s.pipeline.filter((packet) => packet.t < 1)
    s.tank += arrived
  }
  return arrived
}
export function checkout(s, kind, n) {
  if (
    !Number.isSafeInteger(n) ||
    n <= 0 ||
    s.sold + n > total - (s.lastHand && kind === 'cups' ? 0 : 1) ||
    !['cups', 'tank', 'cargo'].includes(kind) ||
    s[kind] < n ||
    (kind === 'cargo' && s.parked)
  )
    return false
  s[kind] -= n
  if (!s.cargo) s.container = ''
  s.wallet += n
  s.sold += n
  return true
}

export function prepare(s) {
  const defaults = {
    tier: 0,
    load: 0,
    scoop: 0,
    drink: 0,
    tank: 0,
    hopper: 0,
    slices: 0,
    spread: 0,
    elapsed: 0,
    mods: [],
    rows: [],
    buried: 0,
  }
  for (const [k, v] of Object.entries(defaults)) s[k] ??= v
  // Old streets bought an unbroken prefix of the original list.
  s.owned ??= catalogue.slice(0, s.tier).map((item) => item.id)
  s.tier = s.owned.length
  // Before equipment spending was saved, the two last machines had lower prices.
  // Keep the original scorecard accurate, including streets with only the big press.
  if (!Number.isSafeInteger(s.equipmentSpent) || s.equipmentSpent < 0 || s.equipmentSpent > total) {
    const oldPrices = { giant: 100000000, twin: 175000000 }
    s.equipmentSpent = catalogue.reduce((sum, item) =>
      sum + (has(s, item.id) ? oldPrices[item.id] ?? item.cost : 0), 0)
  }
  while (s.mods.length < addons.length) s.mods.push(0)
  s.motorOn = has(s, 'motor') && s.motorOn !== false
  if (!s.motorOn || !(s.motorPhase >= 0 && s.motorPhase < 1) || typeof s.motorPhase !== 'number') s.motorPhase = 0
  if (!s.motorOn || !has(s,'twin') || !Number.isFinite(s.digPhase) || s.digPhase < 0 || s.digPhase >= 1) s.digPhase = 0
  delete s.ordersDone
  delete s.orderCups
  delete s.vouchers
}
export const collector = (s) =>
  has(s, 'cart') ? 'cart' : has(s, 'barrow') ? 'barrow' : has(s, 'pail') ? 'pail' : null
export const carrier = (s) =>
  has(s, 'barrel') ? 'barrel' : has(s, 'jug') ? 'jug' : has(s, 'tray') ? 'tray' : null
// A wheelbarrow stays useful if the player skips the shovel. The cart
// holds more and fills in fewer scoops. Deep sides still applies to both.
function barrowSize(s) {
  if (has(s, 'engine')) return 768
  if (has(s, 'pipe')) return 384
  if (earned(s, 'lining') && has(s, 'barrel')) return 192
  if (earned(s, 'drum') && has(s, 'mill')) return 128
  return earned(s, 'shovel') ? 48 : 32
}
export function capacity(s) {
  const tool = collector(s)
  if (!tool) return 2
  const cartSize = has(s, 'engine') ? 1024 : has(s, 'pipe') ? 512 : 256
  return Math.round((tool === 'cart' ? cartSize : tool === 'barrow' ? barrowSize(s) : 8) * bonus(s, 0))
}
// Both the local picker and the host validate the same hill pickup.
export function scoopSize(s) {
  const tool = collector(s)
  if (tool === 'cart') return Math.ceil(capacity(s) / scoopParts(s))
  if (tool === 'barrow') return Math.max(handful(s), Math.ceil(barrowSize(s) / 6))
  return 1
}
export const flight = (s) => (has(s, 'pipe') ? tankLimit(s) : size(carrier(s),s))
// The roller and tanker unlock high throughput early. At the same
// sales milestones, a smaller line also gets room for bigger batches.
// Only the tanker itself can sell without a trip to the counter.
const largeLine = (s) => has(s, 'tanker') || earned(s, 'return')
const wideLine = (s) => has(s, 'roller') || earned(s, 'roller')
function beltSpeed(s) {
  if (earned(s, 'final')) return 380000
  if (earned(s, 'gears')) return 342000
  if (earned(s, 'wide')) return 300000
  if (earned(s, 'ram')) return 275000
  if (earned(s, 'flywheel')) return 240000
  if (earned(s, 'wheel')) return 200000
  if (has(s, 'digger') || earned(s, 'bearings')) return 120000
  if (earned(s, 'fuel')) return 48000
  if (largeLine(s)) return 24000
  if (earned(s, 'roller')) return 5200
  if (wideLine(s) || earned(s, 'piston')) return 2600
  if (earned(s, 'turbo')) return 1200
  if (has(s, 'loader')) return 840
  return earned(s, 'feed') ? 520 : 320
}
export const flow = (s) =>
  Math.round(beltSpeed(s) * bonus(s, 9) * (has(s, 'giant') ? 1.15 : 1) * (has(s, 'twin') ? 2 : 1))
export function tankLimit(s) {
  if (has(s, 'tanker')) return total
  const factor = bonus(s, 7)
  if (earned(s, 'ram')) return factor * 32000000
  if (has(s, 'digger') || earned(s, 'wheel')) return factor * 8000000
  if (largeLine(s)) return factor * 1500000
  if (wideLine(s)) return factor * 480000
  if (has(s, 'loader') || earned(s, 'turbo')) return factor * 96000
  return factor * (earned(s, 'tank') ? 6144 : 4096)
}
export function hopperLimit(s) {
  const factor = bonus(s, 8)
  // Older streets can have a larger stockpile. Let it drain without discarding fruit.
  if (has(s, 'digger') || earned(s, 'wheel'))
    return Math.max(s.hopper, factor * (has(s, 'twin') ? 16000000 : 14000000))
  if (earned(s, 'bearings')) return factor * 8000000
  if (largeLine(s)) return factor * (earned(s, 'return') ? 1500000 : 1200000)
  if (wideLine(s)) return factor * 360000
  if (has(s, 'loader') || earned(s, 'turbo')) return factor * 96000
  return factor * (earned(s, 'ramp') ? 16384 : 8192)
}
export const processor = (s) =>
  has(s, 'giant')
    ? 'giant'
    : has(s, 'engine')
      ? 'engine'
      : has(s, 'vat')
        ? 'vat'
        : has(s, 'mill')
          ? 'mill'
          : has(s, 'chop') && !s.slices
            ? 'chop'
            : has(s, 'lever')
              ? 'lever'
              : 'twist'
export const outputRoom = (s) => Math.max(0, flight(s) - (has(s, 'pipe') ? s.tank + inFlight(s) : s.drink))
function loadSize(s) {
  return earned(s, 'deep') ? 1500000 : earned(s, 'wide') ? 1250000 : 1000000
}
export const industrialLoad = (s) => loadSize(s) * (has(s, 'twin') ? 2 : 1)
export const powered = (s, id) => has(s, 'motor') && id === processor(s)
export const manualRate = (s, id) =>
  (bonus(s, 1) * (powered(s, id) ? 1.25 : 1) * cycleBoost(s, id)) / duration[id]
export const dragLimit = 1.38
export function setMotor(s, id, on) {
  if (!powered(s, id) || typeof on !== 'boolean' || s.sold >= total - 1) return false
  s.motorOn = on
  if (!on) s.motorPhase = s.digPhase = 0
  return true
}
// Twin drive couples the wheel to the motor. Hand control takes priority.
export const wheelRate = s => (earned(s,'final') ? .8 : .6) * bonus(s,1) / duration.digger
export function runWheel(s,dt,remaining,occupied) {
  if (!s.motorOn || !has(s,'twin') || occupied || remaining <= 1 || s.hopper >= hopperLimit(s)) {
    s.digPhase = 0
    return 0
  }
  s.digPhase += dt * wheelRate(s)
  if (s.digPhase < 1) return 0
  s.digPhase = 0
  const n = Math.min(industrialLoad(s),remaining-1,hopperLimit(s)-s.hopper)
  s.hopper += n
  return n
}
// Automatic strokes can only spend the shared hopper. A player may be
// carrying a load or using another station at the same time.
// One person feeding the line gets some of the benefit of a staffed press.
// An idle teammate never changes speed. A staffed press uses manual input instead.
export function motorRate(s, digging) {
  return bonus(s, 1) * cycleBoost(s,processor(s)) * (digging ? 1.15 : 1) / duration[processor(s)]
}
export function runMotor(s, dt, remaining, occupied, digging = false) {
  if (!s.motorOn || !has(s, 'motor') || s.sold >= total - 1) return 0
  if (occupied) { s.motorPhase = 0; return 0 }
  const id = processor(s)
  const limit = Math.min(outputRoom(s), batch(s, id))
  const n = Math.min(limit, s.hopper)
  if (!n || (n < limit && remaining > 1)) {
    s.motorPhase = 0
    return 0
  }
  s.motorPhase += dt * motorRate(s, digging)
  if (s.motorPhase < 1) return 0
  s.motorPhase = 0
  s.hopper -= n
  dispatch(s, n, id)
  return n
}
export const batch = (s, id) =>
  ({
    twist: 1,
    lever: s.slices ? (earned(s,'blade') ? 16 : 8) : 1,
    chop: earned(s,'blade') ? 16 : 8,
    mill: earned(s,'spring') ? 128 : earned(s,'drum') ? 64 : earned(s,'shovel') ? 48 : 32,
    vat: earned(s,'spring') ? 512 : earned(s,'stomp') ? 256 : 160,
    engine: earned(s, 'ram') ? loadSize(s) * 0.35
      : earned(s, 'flywheel') ? 300000
      : has(s, 'digger') || earned(s, 'bearings') ? 250000
      : earned(s, 'fuel') ? 128000
      : largeLine(s) ? 32000
      : earned(s, 'piston') ? 8192
      : has(s, 'loader') || earned(s, 'turbo') ? 4096
      : 1024,
    giant: industrialLoad(s),
    roller: has(s, 'digger') || earned(s, 'wheel') ? loadSize(s) * 2
      : earned(s, 'return') ? 1500000
      : has(s, 'tanker') ? 1200000
      : earned(s, 'roller') ? 240000 : 120000,
  })[id]
export const duration = {
  twist: 2.05,
  lever: 1.08,
  chop: 0.74,
  mill: 1.76,
  engine: 1.52,
  giant: 3.3,
  digger: 3.26,
}
// The street has one movable intake and one dispenser. Reconnect them only
// on an explicit use of an owned press. Looking, buying and the motor must
// never move a batch. The chopping lever feeds the lever press's outlet.
export function pressTransfer(s, id) {
  if (!Object.hasOwn(duration, id) || id === 'digger' || !has(s, id)) return null
  if (s.finished || s.lastHand || !outputRoom(s) || !(s.intake || s.hands || s.load || s.slices)) return null
  if (hopperOnly(s, id) && s.hopper && !s.load && !s.hands) return null
  const finishRow = id === 'lever' && s.slices && s.docked === 'chop'
  const docked = s.intake && !finishRow ? id : s.docked
  const outlet = id === 'chop' ? 'lever' : id
  const source = s.drink && !has(s, 'pipe') ? outlet : s.source
  return docked !== s.docked || source !== s.source ? { docked, source } : null
}
// The catalogue order is stable for old saves and co-op requests. Only
// these links gate purchases. A machine may have more than one input.
export const requires = {
  twist: [],
  pail: ['twist'],
  tray: ['twist'],
  lever: ['twist'],
  barrow: ['pail'],
  cart: ['barrow'],
  loader: ['belt'],
  digger: ['loader'],
  chop: ['lever'],
  mill: ['lever'],
  vat: ['mill', 'pail'],
  jug: ['tray'],
  barrel: ['jug'],
  pipe: ['barrel'],
  engine: ['mill', 'pipe'],
  belt: ['engine'],
  roller: ['belt'],
  tanker: ['belt'],
  giant: ['digger'],
  motor: ['belt'],
  twin: ['giant', 'tanker'],
}
export function missing(s, item) {
  if (item.id) return requires[item.id].filter((id) => !has(s, id))
  const choices = Array.isArray(item.req) ? item.req : [item.req]
  return choices.some((id) => has(s, id)) ? [] : choices
}
export const maxLevel = 4
// Stable slots 0–3 retain upgrades earned in the original workshop.
// Prices belong to a particular upgrade, so buying a different tool never
// makes an unpurchased level cost more.
export const addons = [
  [
    'Deep sides',
    'More room in the bucket, wheelbarrow and cart.',
    'pail',
    'Collect',
    25,
    'capacity',
    [5, 24, 95, 380],
  ],
  [
    'Bearings',
    'Speed up every timed press, cutter and excavator cycle.',
    'twist',
    'Press',
    20,
    'cycle speed',
    [6, 30, 220, 2100],
  ],
  [
    'Padded grips',
    'Move faster with fruit or drinks, even in your hands.',
    'twist',
    'Player',
    10,
    'loaded speed',
    [4, 18, 95, 620],
  ],
  [
    'Drive gears',
    'Raise the top speed of the loader and steamroller.',
    ['loader', 'roller'],
    'Player',
    15,
    'drive speed',
    [28000, 97000, 450000, 2400000],
  ],
  [
    'Running shoes',
    'Walk and sprint faster around the street.',
    'twist',
    'Player',
    8,
    'move speed',
    [5, 28, 175, 1450],
  ],
  [
    'Quick scoop',
    'Gather fruit faster while holding E with a bucket or cart.',
    'pail',
    'Collect',
    20,
    'picking speed',
    [7, 32, 140, 470],
  ],
  [
    'Wide spout',
    'Fill cups and containers faster. Also speeds up the gravity pipe.',
    'twist',
    'Deliver',
    20,
    'pour speed',
    [5, 25, 170, 850],
  ],
  [
    'Tank extension',
    'Store more juice between sales. After buying the tanker this speeds up automatic sales.',
    'pipe',
    'Deliver',
    25,
    'tank capacity',
    [930, 4800, 32000, 155000],
  ],
  [
    'Hopper walls',
    'Stockpile more lemons while the presses are idle.',
    'belt',
    'Automate',
    25,
    'hopper capacity',
    [5200, 24500, 140000, 780000],
  ],
  [
    'Belt motor',
    'Feed more fruit into the driveway hopper every second.',
    'belt',
    'Automate',
    25,
    'belt speed',
    [6500, 32000, 185000, 1100000],
  ],
  [
    'Loader scoop',
    'Carry more lemons in each front loader trip.',
    'loader',
    'Collect',
    25,
    'scoop size',
    [27000, 125000, 480000, 2600000],
  ],
  [
    'Quick release',
    'Tip carriers into presses faster and unload deliveries faster at the stand.',
    'tray',
    'Deliver',
    15,
    'transfer speed',
    [6, 29, 190, 1100],
  ],
].map(([name, description, req, line, percent, stat, prices], i) => ({
  name,
  description,
  req,
  line,
  percent,
  stat,
  prices,
  i,
}))
export const upgradeCount = catalogue.length + addons.length * maxLevel
export function standReport(s) {
  const equipment = catalogue.filter((item) => has(s, item.id))
  const levels = addons.reduce((n, item, i) => n + s.mods[i], 0)
  const parts = addons.reduce((n, item, i) =>
    n + item.prices.slice(0, s.mods[i]).reduce((sum, price) => sum + price, 0), 0)
  return [
    ['Sales revenue', cash(s.sold)],
    ['Workshop spending', cash(s.equipmentSpent + parts)],
    ['Coins left', cash(s.wallet)],
    ['Equipment', equipment.length + ' / ' + catalogue.length],
    ['Upgrade levels', levels + ' / ' + addons.length * maxLevel],
    ['Cups per minute', fmt((60 * s.sold) / Math.max(s.elapsed, 1))],
  ]
}
export const installedCount = (s) => s.tier + s.mods.reduce((a, b) => a + b, 0)
export const modCost = (s, i) => addons[i]?.prices[s.mods[i]] ?? Infinity
export const bonus = (s, i) => 1 + ((s.mods?.[i] || 0) * addons[i].percent) / 100
export const scoopLimit = (s) => Math.round(24000 * bonus(s, 10))
export const pipeTime = (s) => 1.65 / bonus(s, 6) / (earned(s,'valve') ? 2 : 1)
export function buy(s, item) {
  if (!item || byId[item.id] !== item || has(s, item.id) || missing(s, item).length || s.wallet < item.cost)
    return false
  s.wallet -= item.cost
  s.equipmentSpent += item.cost
  s.owned = [...s.owned, item.id]
  if (item.id === 'motor') s.motorOn = true
  if (['motor', 'giant', 'twin'].includes(item.id)) s.motorPhase = 0
  s.tier = s.owned.length
  return true
}
export function tune(s, i) {
  const cost = modCost(s, i)
  if (!addons[i] || s.mods[i] >= maxLevel || s.wallet < cost || missing(s, addons[i]).length) return false
  s.wallet -= cost
  s.mods[i]++
  return true
}
// A teammate can work an industrial line while another finishes a hand batch.
// Only the hopper feeds this stroke. Never drain the occupied station's intake.
export function hopperOnly(s, id) {
  return !!(
    s.pipeline &&
    has(s, 'pipe') &&
    ['engine', 'giant', 'roller'].includes(id) &&
    s.docked && id !== s.docked
  )
}
export function available(s, id) {
  if (s.lastHand || s.finished) return 0
  if (hopperOnly(s, id)) return Math.min(s.hopper, batch(s, id), outputRoom(s))
  if (s.pipeline && id !== 'roller') {
    if (s.docked && s.docked !== id && !(id === 'lever' && s.slices)) return 0
    // Juice left over from before the pipe was purchased stays at its tap.
    // New batches go through the pipe without touching that juice.
    if (!has(s, 'pipe') && s.drink && s.source !== id && id !== 'chop') return 0
    if (id === 'lever' && s.slices) return Math.min(s.slices, batch(s,id), outputRoom(s))
  }
  // Thrown fruit stays in the board crate. A remote press cannot consume it.
  const stored = s.pipeline ? 0 : s.stored
  const fruit = s.docked ? (s.docked === id ? s.intake : 0) : s.load
  if (id === 'chop') return Math.min(Math.max(0,batch(s,id) - s.slices), fruit + s.hands + stored)
  const source =
    fruit + s.hands + stored + s.slices + (['engine', 'giant', 'roller'].includes(id) ? s.hopper : 0)
  return Math.min(source, batch(s, id), outputRoom(s))
}
export function processLoad(s, id) {
  const n = available(s, id)
  if (!n) return 0
  let rest = n
  const input = s.docked ? 'intake' : 'load'
  for (const k of hopperOnly(s, id)
    ? ['hopper']
    : id === 'chop'
      ? [input, 'hands', 'stored']
      : ['slices', input, 'hands', 'stored', 'hopper']) {
    if (k === 'stored' && s.pipeline) continue
    if (k === 'intake' && s.docked !== id) continue
    const take = Math.min(rest, s[k])
    s[k] -= take
    rest -= take
  }
  if (id === 'chop') s.slices += n
  else if (id === 'roller') s.spread += n
  else if (has(s, 'pipe')) dispatch(s, n, id)
  else {
    s.drink += n
    if (s.pipeline) s.source = id
  }
  if (!s.intake && s.pipeline) s.docked = ''
  return n
}
