// Replay the same hill with the real production functions and a 60 Hz clock.
// Ignore travel and shop time. An active operator holds the controls between batches.
import assert from 'node:assert/strict'
import {
  addons, advancePipe, bonus, buy, byId, catalogue, checkout, dragLimit, flow, has,
  hopperLimit, manualRate, maxLevel, prepare, setupDelivery, stock, total, tune,
} from '../src/progression.js'
import { runMotor, runWheel } from '../src/progression.js'
import { trade } from '../src/coop/trades.js'
import { awards, relevant } from '../src/stand.js'

export const allCosts = catalogue.reduce((n, item) => n + item.cost, 0) +
  addons.reduce((n, part) => n + part.prices.reduce((a, b) => a + b), 0)
export const oldCost = 300_947_781
export function checkpoint(sold = oldCost, beforePress = false) {
  const s = { sold, wallet: sold, hands: 0, cups: 0, stored: 0, plucked: 0, workshopVersion: 1, doorOpen: true }
  prepare(s)
  setupDelivery(s)
  for (const item of catalogue) if (item.id !== 'twin' && (!beforePress || item.id !== 'giant')) assert.ok(buy(s, item))
  for (const { i } of addons) for (let level = 0; level < maxLevel; level++) assert.ok(tune(s, i))
  return s
}

export function run({state = checkpoint(), mode = 'auto', hz = 60, skipTwin = false} = {}) {
  const s = structuredClone(state)
  const dt = 1 / hz, start = s.sold, coins = s.wallet
  const dig = mode === 'dig' || mode === 'pair'
  const press = mode === 'press' || mode === 'pair'
  const speed = mode === 'pair' ? dragLimit : 1
  let time = 0, belt = 0, truck = null, digStep = 0, stroke = 0, last = s.sold, twinAt, twinTime, bare
  const events = []
  for (let frame = 0; s.sold < total-1; frame++) {
    assert.ok(frame < hz * 3600, 'One-hour timeout in ' + mode)
    time = frame * dt
    if (!skipTwin && !has(s, 'twin') && s.wallet >= byId.twin.cost) {
      assert.ok(buy(s, byId.twin))
      twinAt = s.sold
      twinTime = time
      events.push(['Twin drive', Math.round(time)])
    }
    advancePipe(s, dt)
    if (s.tank) {
      truck ??= { n: s.tank, t: 0 }
      truck.t += dt * bonus(s,7) / 1.26
      if (truck.t >= 1) {
        assert.ok(checkout(s, 'tank', truck.n))
        truck = null
        for (const a of awards)
          if (last < a.at && a.at <= s.sold && relevant(s,a)) events.push([a.name, Math.round(time)])
        last = s.sold
      }
    }
    belt += dt
    if (belt >= 0.55) {
      s.hopper += Math.max(0, Math.min(Math.floor(flow(s) * belt), stock(s) - 1, hopperLimit(s) - s.hopper))
      belt = 0
    }
    runWheel(s, dt, stock(s), dig)
    runMotor(s, dt, stock(s), press, dig && stock(s) > 1 && s.hopper < hopperLimit(s))
    if (dig && stock(s) > 1 && s.hopper < hopperLimit(s)) {
      digStep += dt * manualRate(s, 'digger') * speed
      if (digStep >= 1) {
        assert.ok(trade(s, 'process', 'digger', null, stock(s)))
        digStep = 0
      }
    }
    if (press && s.hopper) {
      stroke += dt * manualRate(s, 'giant') * speed
      if (stroke >= 1) {
        assert.ok(trade(s, 'process', 'giant'))
        stroke = 0
      }
    }
    assert.ok(stock(s) >= 1)
    if (stock(s) === 1) bare ??= time
  }
  assert.equal(stock(s), 1)
  assert.equal(s.wallet, coins + s.sold - start - (twinAt === undefined ? 0 : byId.twin.cost))
  assert.ok(trade(s,'last',0,0,stock(s)) && trade(s,'cup') && trade(s,'sale','cups',1))
  assert.equal(s.sold,total)
  assert.equal(stock(s),0)
  return {time, bare, twinAt, twinTime, events}
}
