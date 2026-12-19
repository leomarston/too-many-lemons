// Visit each distinct set of gear once, then try every available purchase.
// Each set gets a save/reload and a last batch. Separate runs below use
// ordinary earnings from the start, with no staged balance.
import assert from 'node:assert/strict'
import {
  prepare,
  setupDelivery,
  catalogue,
  has,
  missing,
  stock,
  processor,
  capacity,
  scoopSize,
  outputRoom,
  runMotor,
  advancePipe,
  total,
  checkout,
  tankLimit,
  hopperLimit,
  flow,
  batch,
} from '../src/progression.js'
import { awards } from '../src/stand.js'
import { trade } from '../src/coop/trades.js'
import { decode } from '../src/save-file.js'
import { play, path } from './route.mjs'

const start = { sold: 0, wallet: total, stored: 0, hands: 0, cups: 0, plucked: 0 }
prepare(start)
setupDelivery(start)
const seen = new Set()
let purchases = 0
const reload = (state) => decode(JSON.stringify({ state, bites: [], loose: [], pose: [0, 0, 0, 0, 0] })).state

function finish(state) {
  const s = structuredClone(state)
  const wallet = s.wallet
  // A partial batch also exercises the motor's end-of-hill exception.
  const n = has(s, 'belt') ? 37 : Math.min(capacity(s), 37)
  s.sold = total - 1 - n
  if (has(s, 'belt')) {
    s.hopper = n
    if (s.motorOn) assert.equal(runMotor(s, 5, stock(s), false), n)
  } else {
    const bucket = has(s, 'pail')
    while (stock(s) > 1) {
      const q = Math.min(stock(s) - 1, scoopSize(s))
      assert.ok(trade(s, bucket ? 'scoop' : 'take', 0, q, stock(s)))
    }
    if (bucket) assert.ok(trade(s, 'tip', processor(s)))
  }
  const r = reload(s)
  for (let step = 0; r.sold < total - 1; step++) {
    assert.ok(step < 200, 'stalled at ' + r.owned.join(','))
    assert.equal(stock(r), 1)
    if (r.pipeline.length) advancePipe(r, 3)
    else if (r.tank) assert.ok(checkoutTank(r))
    else if (r.cups || r.cargo) {
      const key = r.cargo ? 'cargo' : 'cups'
      assert.ok(trade(r, 'sale', key, r[key]))
    } else if (r.drink && (!outputRoom(r) || !(r.hands + r.intake + r.slices))) assert.ok(trade(r, 'draw'))
    else if (!r.tier) assert.ok(trade(r, 'cup'))
    else assert.ok(trade(r, 'process', processor(r)), r.owned.join(','))
  }
  assert.equal(stock(r), 1)
  assert.ok(trade(r, 'last', 0, 0, stock(r)))
  assert.ok(trade(r, 'cup'))
  assert.ok(trade(r, 'sale', 'cups', 1))
  assert.equal(stock(r), 0)
  assert.equal(r.sold, total)
  assert.equal(r.wallet, wallet + n + 1)
}
// Even out-of-order tools should retain capacity across a sales threshold.
function checkThresholds(state) {
  const s = { ...state }
  const rates = () => [
    capacity(s),
    scoopSize(s),
    tankLimit(s),
    hopperLimit(s),
    flow(s),
    batch(s, processor(s)),
  ]
  let before = rates()
  for (const { at } of awards) {
    s.sold = at
    const after = rates()
    assert.ok(
      after.every((v, i) => v >= before[i]),
      'Lost capacity at ' + at + ' with ' + s.owned.join(','),
    )
    if (s.motorOn) {
      assert.ok(hopperLimit(s) >= batch(s, processor(s)), 'Motor cannot fill a stroke')
    }
    before = after
  }
}
function visit(s) {
  const key = [...s.owned].sort().join(',')
  if (seen.has(key)) return
  seen.add(key)
  const restored = reload(s)
  assert.deepEqual(restored, s)
  finish(restored)
  checkThresholds(restored)
  for (const item of catalogue) {
    const next = structuredClone(s)
    const legal = !has(s, item.id) && missing(s, item).length === 0
    assert.equal(trade(next, 'buy', item.i), legal)
    if (!legal) {
      assert.deepEqual(next, s)
      continue
    }
    purchases++
    assert.equal(next.wallet, s.wallet - item.cost)
    assert.equal(stock(next), stock(s))
    assert.ok(flow(next) >= flow(s))
    assert.ok(hopperLimit(next) >= hopperLimit(s))
    assert.ok(capacity(next) >= capacity(s))
    assert.ok(tankLimit(next) >= tankLimit(s))
    visit(next)
  }
}
function checkoutTank(s) {
  // A tanker automatically checks out when the shipment arrives.
  return has(s, 'tanker') ? checkout(s, 'tank', s.tank) : trade(s, 'sale', 'tank', s.tank)
}
visit(start)
assert.ok(seen.size >= 649 && purchases >= 2344)
console.log(
  seen.size + ' workshop combinations reached the last sale. ' + purchases + ' valid next purchases checked.',
)

const omit = (keys) => path.filter((id) => !keys.split(' ').includes(id))
const cases = [
  ['Skip vat', omit('vat')],
  ['Skip cart', omit('cart')],
  [
    'Tray first, skip chop, vat and roller',
    'twist tray lever pail jug barrow mill barrel cart pipe engine belt motor loader tanker digger giant twin'.split(
      ' ',
    ),
  ],
  [
    'Lever first, wheelbarrow and pipe',
    'twist lever pail tray barrow chop jug barrel mill pipe engine belt motor loader tanker digger giant twin'.split(
      ' ',
    ),
  ],
  ['Skip motor and twin drive', omit('motor twin')],
  ['Skip tanker and twin drive', omit('tanker twin')],
  ['Bypass seven tools', omit('chop cart vat motor roller tanker twin')],
  ['Conveyor and engine without heavy machinery', omit('loader roller digger giant twin')],
  [
    'Tanker before vehicles',
    'twist pail tray lever barrow chop jug barrel mill cart pipe engine belt motor tanker loader digger giant'.split(
      ' ',
    ),
  ],
]
for (const [label, route] of cases) {
  const { history, minutes, gap } = play({ route })
  assert.equal(history.at(-1).sold, total)
  assert.ok(minutes < 190, label + ' took ' + minutes + ' minutes')
  assert.ok(gap < 10, label + ' went ' + gap + ' minutes between upgrades')
  console.log(
    label +
      ' (' +
      route.length +
      ' tools) - ' +
      minutes.toFixed(1) +
      ' minutes, longest gap ' +
      gap.toFixed(1) +
      ' minutes',
  )
}
