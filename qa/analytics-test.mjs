import assert from 'node:assert/strict'
import { reportProgress } from '../src/analytics.js'
import { total } from '../src/progression.js'

const solo = {live:false, guest:false, count:0}
const host = {live:true, guest:false, count:3}
const guest = {...host, guest:true}
const street = {finished:true, sold:total, elapsed:2980.6}
const result = {time:82, attempts:2}
const events = []
const patch = {track(name, props) { events.push({name, props}) }}
for (const state of [
  {...street, finished:false}, {...street, sold:total-1}, {...street, celebrated:true},
  {...street, elapsed:NaN}, {...street, elapsed:-1},
]) {
  assert.equal(reportProgress(state, solo, patch, result), false)
}
assert.equal(reportProgress(street, solo, patch, {...result, time:Infinity}), false)
assert.equal(reportProgress(street, solo, undefined, result), false)
assert.equal(reportProgress(street, solo, {track(){ throw Error() }}, result), false)
assert.equal(reportProgress(street, guest, patch), false)
assert.equal(reportProgress(street, guest, patch, result), false)
assert.deepEqual(events, [])

assert.ok(reportProgress(street, solo, patch))
assert.equal(street.finishReported, undefined)
const save = JSON.parse(JSON.stringify(street))
assert.ok(reportProgress(save, solo, patch, result))
assert.equal(reportProgress(JSON.parse(JSON.stringify(save)), solo, patch, result), false)
assert.deepEqual(events, [
  {name:'stand_completed', props:{mode:'solo', party_size:1, stand_seconds:2981}},
  {name:'game_completed', props:{mode:'solo', party_size:1, stand_seconds:2981,
    factory_seconds:82, factory_retries:2, total_seconds:3063}},
])
assert.ok(reportProgress(street, host, patch, result))
assert.equal(events[2].props.mode, 'coop')
assert.equal(events[2].props.party_size, 3)
console.log('Completion events match saved time, skip guest and replay wins, and tolerate missing analytics.')
