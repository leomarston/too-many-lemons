import assert from 'node:assert/strict'
import {
  byId,
  batch,
  flight,
  runMotor,
  runWheel,
  motorRate,
  industrialLoad,
  duration,
  checkout,
  prepare,
  setupDelivery,
  modCost,
  total,
  has,
  capacity,
  collector,
  carrier,
  processor,
  pressTransfer,
  stock,
  draw,
  processLoad,
  unload,
  advancePipe,
  catalogue,
  addons,
  upgradeCount,
  installedCount,
  tankLimit,
  hopperLimit,
  scoopLimit,
  flow,
} from '../src/progression.js'
import { inventory, emptyBag, pass, reclaim, trade } from '../src/coop/trades.js'
import { decode } from '../src/save-file.js'
import { awards, relevant } from '../src/stand.js'

const street = () => {
  const s = { sold: 0, wallet: 0, hands: 0, cups: 0, stored: 0, plucked: 0 }
  prepare(s)
  setupDelivery(s)
  return s
}
const save = (state) =>
  JSON.stringify({ state, pose: [2, 0, 0, 0, 0], bites: [], loose: [], workers: [emptyBag()] })
const reload = (s) => decode(save(s)).state
const purchase = (s, id) => trade(s, 'buy', byId[id].i)
const start = (...ids) => {
  const s = street()
  s.wallet = total
  for (const id of ids) assert.ok(purchase(s, id), id)
  return s
}
for (let tier = 0; tier <= catalogue.length; tier++) {
  const old = {
    ...street(),
    tier,
    owned: undefined,
    mods: [0, 1, 2, 0],
    ordersDone: 4,
    orderCups: 110,
    vouchers: 2,
  }
  const s = reload(old)
  assert.deepEqual(
    s.owned,
    catalogue.slice(0, tier).map((i) => i.id),
  )
  assert.deepEqual(s.mods.slice(0, 4), old.mods)
  assert.ok(!('ordersDone' in s || 'orderCups' in s || 'vouchers' in s))
  assert.deepEqual(reload(s), s)
}
assert.throws(() => decode('{}'))
for (const owned of [['twist', 'twist'], ['not-real'], ['twist', 'giant'], ['tray']])
  assert.throws(() => reload({ ...street(), tier: owned.length, owned }))

for (const id of ['pail', 'lever', 'tray']) {
  const s = start('twist')
  s.wallet = 15
  assert.ok(purchase(s, id))
  assert.equal(s.wallet, 15 - byId[id].cost)
  assert.deepEqual(reload(s).owned, ['twist', id])
  assert.equal(collector(s), id === 'pail' ? 'pail' : null)
  assert.equal(processor(s), id === 'lever' ? 'lever' : 'twist')
  assert.equal(carrier(s), id === 'tray' ? 'tray' : null)
  const n = id === 'pail' ? 8 : 2
  if (id === 'pail') {
    s.load = n
    assert.equal(unload(s, 'twist'), n)
  } else s.hands = n
  for (let i = 0; i < n; i += 2) {
    for (let j = 0; j < 2; j++) assert.equal(processLoad(s, processor(s)), 1)
    assert.equal(draw(s), 2)
    assert.ok(checkout(s, id === 'tray' ? 'cargo' : 'cups', 2))
  }
  assert.equal(s.sold, n)
  assert.equal(stock(s), total - n)
}
const shortcut = start(
  'twist',
  'tray',
  'jug',
  'barrel',
  'pipe',
  'lever',
  'mill',
  'engine',
  'belt',
  'tanker',
  'loader',
  'digger',
  'giant',
)
assert.equal(collector(shortcut), null)
assert.equal(processor(shortcut), 'giant')
assert.equal(has(shortcut, 'roller'), false)
assert.equal(has(shortcut, 'vat'), false)
shortcut.hopper = 1000000
assert.equal(processLoad(shortcut, 'giant'), 1000000)
assert.equal(advancePipe(shortcut, 2), 1000000)
assert.ok(checkout(shortcut, 'tank', 1000000))
assert.equal(stock(shortcut), total - 1000000)
assert.deepEqual(reload(shortcut), shortcut)

// Switching reconnects the existing intake and dispenser without selling,
// duplicating or discarding anything. The host calculates the transfer.
{
  const st = start('twist', 'pail', 'tray', 'jug', 'lever', 'mill')
  Object.assign(st, { intake:5, docked:'lever', load:8, drink:2, source:'twist', stored:3 })
  const left = stock(st)
  assert.equal(pressTransfer(st, 'chop'), null)
  assert.equal(trade(st, 'switchPress', 'jug'), false)
  assert.deepEqual(pressTransfer(st, 'mill'), {docked:'mill', source:'mill'})
  assert.deepEqual([st.docked, st.source], ['lever', 'twist'])
  assert.ok(trade(st, 'switchPress', 'mill'))
  assert.equal(trade(st, 'switchPress', 'mill'), false)
  assert.ok(trade(st, 'tip', 'mill'))
  const saved = reload(st)
  assert.equal(processLoad(saved, 'mill'), 13)
  assert.deepEqual([saved.drink, saved.source, saved.stored], [15, 'mill', 3])
  assert.equal(stock(saved), left)
  assert.equal(saved.sold, 0)
}
{
  const st = start('twist','pail','tray','lever','chop')
  Object.assign(st, {intake:9, docked:'twist', drink:6, source:'twist'})
  const left = stock(st)
  assert.ok(trade(st, 'switchPress', 'chop'))
  assert.equal(processLoad(st, 'chop'), 8)
  assert.equal(pressTransfer(st, 'lever'), null)
  assert.equal(processLoad(st, 'lever'), 2)
  assert.deepEqual([st.intake, st.slices, st.drink, st.docked, st.source], [1,6,8,'chop','lever'])
  assert.equal(pressTransfer(st, 'twist'), null)
  assert.equal(draw(st), 8)
  assert.equal(processLoad(st, 'lever'), 6)
  assert.equal(stock(st), left)
}
{
  const st = start('twist','pail','lever','mill','tray','jug','barrel','pipe','engine')
  Object.assign(st, {intake:5, docked:'mill', drink:2, source:'lever', hopper:40})
  const left = stock(st)
  assert.equal(pressTransfer(st, 'engine'), null)
  assert.equal(processLoad(st, 'engine'), 40)
  assert.equal(st.intake, 5)
  assert.ok(trade(st, 'switchPress', 'engine'))
  assert.equal(processLoad(st, 'engine'), 5)
  assert.deepEqual([st.drink, st.source], [2, 'lever'])
  assert.equal(advancePipe(st, 2), 45)
  assert.equal(stock(st), left)
}

// A press motor spends shared fruit only, including when another load is docked.
const auto = start('twist', 'tray', 'jug', 'barrel', 'pipe', 'lever', 'mill', 'engine', 'belt')
assert.equal(trade(auto, 'motor', 'engine', true), false)
assert.ok(purchase(auto, 'motor'))
assert.ok(auto.motorOn)
assert.equal(trade(auto, 'motor', 'giant', true), false)
assert.equal(trade(auto, 'motor', 'engine', 1), false)
Object.assign(auto, { hands: 1, hopper: 320, docked: 'mill', intake: 8 })
assert.equal(runMotor(auto, 2, stock(auto), false), 0)
auto.hopper = 1024
assert.equal(runMotor(auto, 2, stock(auto), true), 0)
assert.equal(runMotor(auto, 1, stock(auto), false), 0)
assert.deepEqual(reload(auto), auto)
const left = stock(auto)
assert.equal(runMotor(auto, 0.53, left, false), 1024)
assert.equal(stock(auto), left)
assert.deepEqual([auto.hands, auto.intake, auto.hopper, auto.pipeline[0].n], [1, 8, 0, 1024])
auto.tank = 3072
auto.hopper = 1024
assert.equal(runMotor(auto, 2, stock(auto), false), 0)
assert.equal(advancePipe(auto, 2), 1024)
assert.ok(checkout(auto, 'tank', 4096))
assert.ok(trade(auto, 'motor', 'engine', false))
assert.equal(runMotor(auto, 2, stock(auto), false), 0)
assert.equal(reload(auto).motorOn, false)
assert.ok(trade(auto, 'motor', 'engine', true))
assert.ok(purchase(auto, 'loader') && purchase(auto, 'digger') && purchase(auto, 'giant'))
assert.equal(trade(auto, 'motor', 'engine', false), false)
assert.ok(!purchase(auto, 'twin'))
assert.ok(purchase(auto, 'tanker') && purchase(auto, 'twin'))
assert.equal(industrialLoad(auto), 2000000)
assert.equal(motorRate(auto, true), 1.15 / duration.giant)
auto.hopper = 0
assert.equal(runWheel(auto, 6, stock(auto), true), 0)
assert.equal(runWheel(auto, 5, stock(auto), false), 0)
assert.deepEqual(reload(auto), auto)
assert.equal(runWheel(auto, 0.5, stock(auto), false), 2000000)
assert.equal(runWheel(auto, 6, 45, false), 44)
assert.equal(runWheel(auto, 6, 1, false), 0)
auto.hopper = 0
assert.ok(trade(auto, 'process', 'digger', null, stock(auto)))
// The assist should finish exactly one stroke after the full ram cycle.
const assistedStroke = duration.giant / 1.15
assert.equal(runMotor(auto, assistedStroke - 0.01, stock(auto), false, true), 0)
assert.equal(runMotor(auto, 0.02, stock(auto), false, true), 2000000)
assert.equal(advancePipe(auto, 2), 2000000)
assert.ok(checkout(auto, 'tank', 2000000))
Object.assign(auto, { hands: 0, intake: 0, docked: '', sold: total - 38, hopper: 37 })
assert.equal(runMotor(auto, 3, stock(auto), false), 37)
assert.equal(advancePipe(auto, 2), 37)
assert.ok(checkout(auto, 'tank', 37))
assert.equal(stock(auto), 1)
assert.equal(runMotor(auto, 3, 1, false), 0)
let s = start()
assert.ok(!purchase(s, 'pail'))
assert.ok(!trade(s, 'tune', 4, 0))
assert.ok(!trade(s, 'tune', -1, 0))
s.wallet = 2
assert.ok(!purchase(s, 'twist'))
assert.equal(s.wallet, 2)
s = start('twist')
const first = modCost(s, 1)
assert.ok(purchase(s, 'tray'))
assert.equal(modCost(s, 1), first)
assert.ok(!purchase(s, 'tray'))
assert.ok(!purchase(s, 'belt'))
assert.equal(s.wallet, total - 13)
s = start(...catalogue.map((o) => o.id))
for (const { i, prices } of addons) {
  for (let n = 0; n < 4; n++) {
    const before = s.wallet
    assert.equal(modCost(s, i), prices[n])
    assert.ok(trade(s, 'tune', i, n))
    assert.ok(!trade(s, 'tune', i, n))
    assert.equal(s.wallet, before - prices[n])
    s = reload(s)
  }
  assert.ok(!trade(s, 'tune', i, 4))
}
assert.equal(installedCount(s), upgradeCount)
assert.equal(upgradeCount, 69)
assert.equal(flow(s), 552000)
assert.equal(scoopLimit(s), 48000)
assert.equal(hopperLimit(s), 32000000)
assert.equal(capacity(s), 2048)
const roller = start('twist', 'lever', 'mill', 'tray', 'jug', 'barrel', 'pipe', 'engine', 'belt', 'roller')
assert.ok(trade(roller, 'tune', 3, 0))
assert.ok(!trade(roller, 'tune', 10, 0))
const tank = start('twist', 'tray', 'jug', 'barrel', 'pipe')
assert.ok(trade(tank, 'tune', 7, 0))
assert.equal(tankLimit(tank), 5120)
s = street()
const player = emptyBag()
player.hands = 1
assert.ok(pass(player, s))
assert.equal(player.hands, 0)
assert.ok(trade(s, 'cup'))
assert.ok(pass(s, player))
reclaim(s, player)
assert.equal(s.waiting, 1)
assert.equal(s.sold, 0)
assert.ok(trade(s, 'waiting'))
assert.ok(!trade(s, 'waiting'))
assert.ok(checkout(s, 'cups', 1))
assert.equal(s.sold, 1)
s.sold = total - 1
assert.ok(trade(s, 'last', 0, 0, 1))
assert.ok(!pass(s, emptyBag()))
assert.ok(trade(s, 'cup'))
assert.equal(s.sold, total - 1)
assert.ok(checkout(s, 'cups', 1))
assert.equal(s.sold, total)
s.tank = 1
assert.ok(!checkout(s, 'tank', 1))
assert.equal(inventory(s).cups, 0)
console.log(
  'All 69 purchases, alternative routes, legacy saves, replay protection, cup recovery and last sale passed.',
)

// A sale applies the new limits once. Spending and reloading retain them.
{
  const st = start('twist', 'pail', 'barrow', 'tray', 'jug', 'barrel', 'lever', 'mill')
  Object.assign(st, { wallet: 0, sold: 1189, cups: 1 })
  assert.equal(capacity(st), 32)
  assert.equal(batch(st, 'mill'), 32)
  assert.ok(trade(st, 'sale', 'cups', 1))
  assert.equal(capacity(st), 48)
  assert.equal(batch(st, 'mill'), 48)
  assert.equal(st.wallet, 1)
  assert.ok(!purchase(st, 'cart'))
  assert.ok(trade(st, 'scoop', 0, 8, stock(st)))
  assert.ok(!trade(st, 'scoop', 0, 9, stock(st)))
  st.wallet = 640
  assert.ok(purchase(st, 'cart'))
  const restored = reload(st)
  assert.equal(restored.wallet, 0)
  assert.equal(restored.load, 8)
  assert.equal(batch(restored, 'mill'), 48)
  assert.equal(capacity(restored), 256)
  assert.ok(!trade(restored, 'scoop', 0, 65, stock(restored)))
  assert.ok(trade(restored, 'scoop', 0, 64, stock(restored)))
  assert.equal(restored.load, 72)
  assert.equal(flight(restored), 160)
  restored.sold = 4130
  assert.equal(flight(restored), 256)
  assert.equal(batch(restored, 'mill'), 64)
}
{
  const st = start('twist', 'lever', 'mill')
  Object.assign(st, { wallet: 0, sold: 409 })
  assert.ok(
    relevant(
      st,
      awards.find((a) => a.id === 'blade'),
    ),
  )
  assert.ok(
    !relevant(
      st,
      awards.find((a) => a.id === 'stomp'),
    ),
  )
  assert.ok(
    relevant(
      st,
      awards.find((a) => a.id === 'drum'),
    ),
  )
  st.sold = total - 1
  assert.ok(trade(st, 'last', 0, 0, stock(st)))
  assert.equal(processLoad(st, 'mill'), 0)
  assert.equal(reload(st).hands, 1)
  assert.ok(trade(st, 'cup'))
  assert.ok(trade(st, 'sale', 'cups', 1))
  assert.equal(stock(reload(st)), 0)
}
{
  const st = street()
  for (const bad of [
    { pipeline: [{ n: 2, t: 1.1 }] },
    { spread: 1, rows: [] },
    { parked: { x: 0, y: 1, z: 2 } },
    { sold: total - 2, waiting: 2 },
    { intake: 1, docked: '' },
  ])
    assert.throws(() => reload({ ...st, ...bad }))
  const unclaimed = JSON.parse(save({ ...st, sold: total - 2, waiting: 1 }))
  assert.equal(stock(decode(JSON.stringify(unclaimed)).state), 1)
  unclaimed.workers[0].cups = 1
  assert.throws(() => decode(JSON.stringify(unclaimed)))
}
console.log(
  'Sales thresholds, alternate tool order, shared collection limits, saved stock and final cup passed.',
)
