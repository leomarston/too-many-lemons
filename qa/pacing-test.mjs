import assert from 'node:assert/strict'
import { play } from './route.mjs'
import { checkpoint, oldCost, allCosts, run } from './late-run.mjs'
import { decode } from '../src/save-file.js'
import {
  batch, buy, byId, cash, flow, has, hopperLimit, industrialLoad, standReport, stock, total,
} from '../src/progression.js'

const restore = state => decode(JSON.stringify({
  state, bites: [], loose: [], pose: [18.93, 0.067, 9.35, -Math.PI / 2, -0.17],
})).state
const spent = s => Object.fromEntries(standReport(s))['Workshop spending']
const press = checkpoint(oldCost, true)
assert.equal(press.wallet, byId.giant.cost)
const beltBefore = flow(press)
assert.ok(buy(press,byId.giant))
assert.equal(flow(press), Math.round(beltBefore * 1.15))
assert.equal(spent(restore(press)),cash(oldCost))
assert.equal(press.wallet, 0)
assert.ok(!buy(press,byId.twin))

const full = checkpoint(allCosts)
const prior = { load:industrialLoad(full), belt:flow(full) }
assert.ok(buy(full,byId.twin))
assert.equal(spent(restore(full)),cash(allCosts))
assert.equal(industrialLoad(full),2 * prior.load)
assert.equal(flow(full),2 * prior.belt)
assert.equal(batch(full,'giant'),2500000)
assert.equal(batch({...full,sold:820000000},'giant'),3000000)
assert.equal(full.wallet,0)
assert.ok(allCosts > 650000000 && allCosts < 750000000)

// No extra charge for installed tools from the 1.0.2 price list.
// Previously stocked hoppers, including partial presses, must still empty correctly.
const oldFull = { ...full, sold:oldCost, hopper:128000000, motorPhase:0.78 }
delete oldFull.equipmentSpent
const loaded = restore(oldFull)
assert.ok(has(loaded,'twin'))
assert.equal(loaded.hopper,128000000)
assert.equal(loaded.wallet,0)
assert.equal(stock(loaded),total-oldCost-128000000)
assert.equal(hopperLimit(loaded),loaded.hopper)
assert.equal(spent(loaded),cash(oldCost))
assert.deepEqual(restore(loaded),loaded)
assert.ok(run({state:loaded}).time > 240)
const oldPress = {...press, wallet:byId.twin.cost, sold:oldCost - 175000000 + byId.twin.cost}
delete oldPress.equipmentSpent
const mixed = restore(oldPress)
assert.equal(spent(mixed),cash(oldCost - 175000000))
assert.ok(buy(mixed,byId.twin))
assert.equal(spent(restore(mixed)),cash(oldPress.sold))
assert.equal(mixed.wallet,0)

for (const hz of [24,60,144]) {
  const auto=run({hz})
  assert.ok(auto.time >= 710 && auto.time < 755)
  assert.ok(auto.time - auto.twinTime > 160 && auto.time - auto.twinTime < 185)
  assert.ok(auto.time - auto.bare < 20)
  assert.equal(auto.twinAt,allCosts)
  const times = [0, ...auto.events.map(([name,time])=>time), auto.time]
  assert.ok(times.slice(1).every((v,i)=>v-times[i] < 210))
}
const auto = run(), digging = run({mode:'dig'}), pressing = run({mode:'press'}), pair = run({mode:'pair'})
assert.ok(pair.time > 300 && pair.time < digging.time)
assert.ok(digging.time + 60 < auto.time && pressing.time < auto.time)
assert.ok(run({skipTwin:true}).time > auto.time + 60)
console.log('About 699M remaining to one hand lemon at 60 Hz, seconds', {
  automatic:Math.round(auto.time), digger:Math.round(digging.time), press:Math.round(pressing.time),
  pair:Math.round(pair.time), afterTwin:Math.round(auto.time-auto.twinTime),
})

const fast = play({move:0.75,skilled:true,tuning:true})
assert.ok(fast.minutes >= 89 && fast.minutes < 91)
assert.ok(fast.gap < 4)
assert.ok(fast.history.at(-1).sold === total)
console.log('Fast route through hand sale',fast.minutes.toFixed(1),'min. Longest improvement gap',fast.gap.toFixed(1),'min.')
console.log('Original and mixed-price saves, full hopper and three simulation rates passed.')
