// Generate isolated offline copies from a clean build. Never ship a checkpoint in build/index.html.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'
import { byId, stock, total } from '../src/progression.js'
import { decode } from '../src/save-file.js'
import { checkpoint, oldCost } from './late-run.mjs'

const folder = resolve(process.argv[2] || 'playtest')
mkdirSync(folder, { recursive: true })
const html = readFileSync('build/index.html', 'utf8')
const state = checkpoint(oldCost, true)
assert.equal(stock(state), total - oldCost)
assert.equal(state.wallet, byId.giant.cost)
const data = { state, pose: [18.93, 0.067, 9.35, -Math.PI / 2, -0.17], bites: [], loose: [] }
const seed = JSON.stringify(data)
assert.deepEqual(decode(seed).state, state)
const fresh = html.replaceAll('billion-lemons', 'lemons-pacing-fresh')
writeFileSync(resolve(folder, 'From the beginning.html'), fresh)
const late = html.replaceAll('billion-lemons', 'lemons-pacing-late')
const key = 'lemons-pacing-late:street-1'
const bootstrap = '<script>try { if (localStorage.getItem("' + key + '") === null) ' +
  'localStorage.setItem("' + key + '", ' + JSON.stringify(seed) + ') } catch {}<\/script>'
const playtest = late.replace('</head>', () => bootstrap + '</head>')
assert.ok(playtest.includes(bootstrap) && !html.includes(bootstrap) && !playtest.includes('window.game='))
writeFileSync(resolve(folder, '700 million left.html'), playtest)
console.log('Playtest copies in ' + folder)
