// Simulate the actual machines including concurrent feed, pipe and deliveries.
// Seconds spent walking, aiming, jumping, steering and shopping are assumptions.
// No currency from the slot machine or test fixtures. The final hand sale is mandatory.
import { strict as assert } from 'node:assert'
import {
  total,
  prepare,
  setupDelivery,
  stock,
  byId,
  buy,
  has,
  bonus,
  tune,
  modCost,
  missing,
  addons,
  capacity,
  processor,
  processLoad,
  unload,
  available,
  outputRoom,
  draw,
  checkout,
  flow,
  hopperLimit,
  runWheel,
  runMotor,
  advancePipe,
  scoopSize,
  scoopLimit,
  industrialLoad,
  manualRate,
  fillDuration, carrier, slideTime,
} from '../src/progression.js'

import {
  earned,
  awards,
  driveBoost,
  fillBoost,
  tipBoost,
  serveBoost,
  tapBoost,
  relevant,
} from '../src/stand.js'
import { trade } from '../src/coop/trades.js'
// One reference route for the simulations only. The workshop has no prescribed order.
export const path =
  'twist pail tray lever barrow chop jug barrel mill cart vat pipe engine belt motor loader roller tanker digger giant twin'.split(
    ' ',
  )
export function play({
  route = path,
  move = 1,
  skilled = false,
  tuning = false,
  events = awards,
  log = false,
} = {}) {
  const s = { sold: 0, wallet: 0, hands: 0, cups: 0, stored: 0, plucked: 0 }
  prepare(s)
  setupDelivery(s)
  let time = 0,
    feed = 0,
    truck = null,
    trips = 0,
    presses = 0,
    cost = 0
  let previous = 0,
    lastEvent = 0,
    longest = 0,
    cursor = 0,
    elapsedSnapshot = 0
  const history = []
  const owns = (id) => has(s, id)
  function mark(name, purchase = false) {
    const gap = time - lastEvent
    longest = Math.max(longest, gap)
    lastEvent = time
    history.push({ name, time, gap, sold: s.sold, trips })
    if (log && (purchase || log === 'all'))
      console.log(
        [
          name.padEnd(23),
          (time / 60).toFixed(1).padStart(5),
          ((time - previous) / 60).toFixed(1).padStart(6),
          trips.toString().padStart(4),
          String(s.sold).padStart(12),
          (gap / 60).toFixed(1).padStart(5),
        ].join(' '),
      )
    if (purchase) {
      previous = time
      trips = 0
    }
  }
  function sell(k, n) {
    assert.ok(checkout(s, k, n))
    while (cursor < events.length && s.sold >= events[cursor].at) {
      const perk = events[cursor++]
      if (relevant(s, perk)) mark(perk.name)
    }
  }
  function advance(seconds, job = '') {
    if (!owns('pipe')) {
      time += seconds
      return
    }
    while (seconds > 1e-8) {
      const dt = Math.min(seconds, 1 / 30)
      seconds -= dt
      time += dt
      advancePipe(s, dt)
      if (owns('tanker') && s.tank) {
        truck ??= { n: s.tank, t: 0 }
        truck.t += dt * bonus(s, 7)
        if (truck.t >= 1.26) {
          sell('tank', truck.n)
          truck = null
        }
      }
      if (!owns('belt')) continue
      feed += dt
      if (feed >= 0.55) {
        s.hopper += Math.max(0, Math.min(Math.floor(flow(s) * feed), stock(s) - 1, hopperLimit(s) - s.hopper))
        feed = 0
      }
      if (s.motorOn) {
        runWheel(s, dt, stock(s), job === 'digger')
        runMotor(s, dt, stock(s), job === processor(s), job === 'digger')
      }
    }
  }
  const walk = (t) => advance((t * move) / bonus(s, 4))
  function serve() {
    if (s.drink) {
      const n = s.drink
      advance(fillDuration(carrier(s), n) / bonus(s, 6) / fillBoost(s))
      assert.ok(draw(s))
    }
    walk(3.4 + (s.cargo && !earned(s, 'wheels') ? 0.6 : 0))
    const k = s.cargo ? 'cargo' : s.cups ? 'cups' : 'tank'
    const n = s[k]
    if (n) {
      const duration = s.container === 'tray' ? 1.09 : 1.41
      advance(
        k === 'cups' ? 1.13 : duration / bonus(s, 11) / serveBoost(s) / (k === 'tank' ? tapBoost(s) : 1),
      )
      sell(k, n)
    }
    walk(2.4)
  }
  const work = (id) => {
    advance((skilled ? 0.82 : 1) / manualRate(s, id), id)
    presses++
  }
  function carry() {
    const n = Math.min(capacity(s), stock(s) - 1)
    // Allow for sighting a new patch, turning with the load and lining up the return.
    walk(
      11 +
        (owns('pail') ? 2.2 : 0) +
        (s.load || owns('pail') ? (earned(s, 'stride') ? 0 : earned(s, 'haul') ? 0.9 : 1.8) : 0),
    )
    advance(
      owns('pail')
        ? (0.4 + (owns('barrow') ? 0.225 : 0.175) * Math.ceil(n / scoopSize(s))) / bonus(s, 5)
        : 1.62,
    )
    while (s.load + s.hands < n) {
      const count = Math.min(n - s.load - s.hands, scoopSize(s))
      assert.ok(trade(s, owns('pail') ? 'scoop' : 'take', 0, count, stock(s)))
    }
    if (!s.tier) {
      advance(n * 7.6)
      while (s.hands) assert.ok(trade(s, 'cup'))
      serve()
      return
    }
    if (s.load) {
      advance((owns('barrow') ? 0.86 : 1.04) / bonus(s, 11) / tipBoost(s) / serveBoost(s))
      assert.ok(unload(s, processor(s)))
    }
    while (s.intake + s.slices + s.hands) {
      if (!outputRoom(s)) {
        serve()
        continue
      }
      const id = processor(s)
      if (id === 'vat') advance(1.22)
      else work(id)
      if (id === 'chop') advance(slideTime)
      assert.ok(processLoad(s, id) > 0, id)
    }
    if (!owns('pipe') || s.tank || s.pipeline.length) serve()
  }
  function factory() {
    const p = processor(s)
    if (!outputRoom(s) && !owns('tanker')) {
      serve()
      return
    }
    if (owns('digger') && stock(s) > 1 && s.hopper < hopperLimit(s) * 0.5 && !(s.motorOn && owns('twin'))) {
      walk(5)
      for (let i = 0; i < 4 && stock(s) > 1 && s.hopper < hopperLimit(s); i++) {
        work('digger')
        s.hopper += Math.min(industrialLoad(s), stock(s) - 1, hopperLimit(s) - s.hopper)
      }
      walk(5)
    } else if (!owns('digger') && owns('loader') && stock(s) > 1 && s.hopper < hopperLimit(s) * 0.5) {
      walk(5)
      for (let i = 0; i < (owns('roller') ? 3 : 2); i++) {
        advance((12 * move) / bonus(s, 3) / driveBoost(s, 'loader'))
        s.hopper += Math.min(scoopLimit(s), stock(s) - 1, hopperLimit(s) - s.hopper)
      }
      walk(5)
    } else advance(5)
    if (owns('roller') && !owns('digger') && available(s, 'roller')) {
      assert.ok(trade(s, 'process', 'roller'))
      // Reserve room for each row when the wheels reach it. The motor
      // can finish another batch between rows, filling the stand.
      for (let i = 0; i < 8; i++) {
        advance((5 * move) / 8 / bonus(s, 3) / driveBoost(s, 'roller'))
        while (s.rows[i]) {
          if (!outputRoom(s)) serve()
          assert.ok(trade(s, 'roll', i))
        }
      }
    } else if (!s.motorOn || (owns('giant') && !owns('twin'))) {
      const before = s.hopper
      let done = 0
      while (done < before && available(s, p)) {
        work(p)
        done += processLoad(s, p)
      }
    } else if (!owns('loader') && !owns('tanker')) {
      while (outputRoom(s) > 0 && stock(s) > 1) advance(0.5)
    }
    if (!owns('tanker') && s.tank) serve()
  }
  for (const id of [...route, 'last']) {
    const item = byId[id]
    assert.ok(item || id === 'last', id)
    const target = item ? item.cost : total - 1
    while ((item ? s.wallet : s.sold) < target) {
      if (!owns('belt')) carry()
      else factory()
      ++trips
      assert.ok(stock(s) >= 1 && trips < 50000 && time < 1500000, 'Stalled on ' + id)
      if (time - elapsedSnapshot > 57) {
        const copy = JSON.parse(JSON.stringify(s))
        prepare(copy)
        setupDelivery(copy)
        assert.deepEqual(copy, s)
        elapsedSnapshot = time
      }
    }
    if (item) {
      cost += item.cost
      assert.ok(buy(s, item))
      if (tuning)
        for (const part of addons) {
          while (!missing(s, part).length && modCost(s, part.i) <= s.wallet) {
            cost += modCost(s, part.i)
            assert.ok(tune(s, part.i))
          }
        }
      time += 17 * move // catalogue pauses solo production
    } else {
      assert.equal(stock(s), 1)
      assert.equal(s.sold, total - 1)
      time += 25 * move
      assert.ok(trade(s, 'last', 0, 0, stock(s)))
      assert.ok(trade(s, 'cup'))
      sell('cups', 1)
    }
    mark(item?.name || 'Final hand sale', true)
  }
  assert.equal(stock(s), 0)
  assert.equal(s.wallet, total - cost)
  return { history, minutes: time / 60, gap: longest / 60, presses }
}
