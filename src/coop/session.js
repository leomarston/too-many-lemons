// Room rules are independent of Three.js so the same code can run in a host
// browser and the multi-client test. Never accept balances or poses as actions.
import { total, stock, prepare, buy, catalogue, processLoad, has, duration } from '../progression.js'

import { drawLook, validGear, startingLook, readGear } from './looks.js'

export const gameId = 'a-billion-lemons'
export const version = 1
const sections = [0, 78, 152, 234, 325]
const handsFree = (p) => p.hands + p.cups < 2

// The caller owns the host's physics and animation clocks. allowed() must
// verify reach, cooldowns and completion of a stroke against that simulation.
export function createSession({ state, allowed, now = () => performance.now() }) {
  if (typeof allowed !== 'function') throw new Error('A host interaction validator is required')
  const business = structuredClone(state)
  prepare(business)
  const people = new Map(),
    loose = new Map(),
    stations = new Map()
  let revision = 0,
    nextFruit = 1,
    lastHolder = 0
  let phase = business.finished ? 'ready' : 'street',
    deadline = null,
    winner = null
  function join(id) {
    if (!Number.isSafeInteger(id) || id < 1 || people.has(id) || people.size >= 4) return false
    const style = drawLook(people.values())
    if (style === null) return false
    people.set(id, {
      style,
      gear: startingLook(style),
      hands: 0,
      cups: 0,
      load: 0,
      sequence: 0,
      gate: 0,
      retries: 0,
      question: 0,
    })
    revision++
    return true
  }
  join(1)
  // Move local inventory into the host's personal slots exactly once.
  for (const k of ['hands', 'cups', 'load']) {
    people.get(1)[k] = business[k] ?? 0
    business[k] = 0
  }
  if (business.lastHand) lastHolder = 1
  function supply() {
    let n = stock(business) - loose.size
    for (const p of people.values()) n -= p.hands + p.cups + p.load
    return n
  }
  function leave(id) {
    const p = people.get(id)
    if (id === 1 || !p) return false
    // Return held stock to the shared buffers. If the last lemon is dropped,
    // the original pickup becomes available at the foot of the hill again.
    if (lastHolder === id) {
      lastHolder = 0
      business.lastHand = false
      if(p.hands)p.hands--
      else p.cups--
    }
    business.stored += p.hands
    business.hopper += p.load
    business.drink += p.cups
    for (const [key, owner] of stations) if (owner === id) stations.delete(key)
    people.delete(id)
    revision++
    return true
  }
  function snapshot() {
    return structuredClone({
      version,
      revision,
      business,
      people: Object.fromEntries([...people].map(([id, { sequence, ...player }]) => [id, player])),
      loose: [...loose],
      stations: Object.fromEntries(stations),
      supply: supply(),
      phase,
      lastHolder,
      winner,
      remainingMs: deadline === null ? null : Math.max(0, deadline - now()),
    })
  }
  function expired() {
    if (phase !== 'run' || now() < deadline) return false
    // Only a team timeout resets the clock. One runner falling never adds time.
    for (const p of people.values()) {
      p.retries++
      p.question = 0
    }
    deadline = now() + 90000
    revision++
    return true
  }
  function action(id, p, op, key) {
    if (phase === 'ready' && op === 'start' && id === 1) {
      phase = 'run'
      deadline = now() + 90000
      return true
    }
    if (phase === 'run') {
      if (op === 'gate' && key === sections[p.gate + 1] && p.gate < sections.length - 1) {
        p.gate++
        return true
      }
      if (op === 'fall') {
        p.retries++
        p.question = 0
        return true
      }
      if (p.gate !== sections.length - 1) return false
      // Each runner can work through the desk independently.
      if ((op === 'press' && !p.question) || (op === 'confirm' && p.question === 1)) {
        p.question++
        return true
      }
      if ((op === 'back' && p.question === 1) || (op === 'discount' && p.question === 2)) {
        p.question = 0
        return true
      }
      if (op === 'cancel' && p.question === 2) {
        winner = id
        phase = 'credits'
        deadline = null
        business.celebrated = true
        return true
      }
      return false
    }
    if (phase !== 'street') return false
    if (op === 'dress' && validGear(key)) {
      p.gear = readGear(key, p.gear)
      return true
    }
    if (op === 'last') {
      if (business.sold !== total - 1 || lastHolder || supply() !== 1) return false
      lastHolder = id
      business.lastHand = true
      p.hands++
      return true
    }
    if (op === 'reserve') {
      if (typeof key !== 'string' || (lastHolder === id && key !== 'board')) return false
      if (
        (key !== 'board' && !Object.hasOwn(duration, key)) ||
        stations.has(key) ||
        [...stations.values()].includes(id)
      )
        return false
      if (key !== 'board' && !has(business, key)) return false
      stations.set(key, id)
      return true
    }
    if (op === 'release' && stations.get(key) === id) {
      stations.delete(key)
      return true
    }
    if (op === 'squeeze' && p.hands && stations.get('board') === id) {
      p.hands--
      stations.delete('board')
      p.cups++
      return true
    }
    if (lastHolder === id) {
      if (op !== 'sell' || !p.cups) return false
      p.cups--
      business.wallet++
      business.sold++
      business.finished = true
      business.lastHand = false
      lastHolder = 0
      phase = 'ready'
      return true
    }
    switch (op) {
      case 'pick':
        if (!handsFree(p) || !loose.delete(key)) return false
        p.hands++
        return true
      case 'store':
        if (!p.hands || business.stored >= 6) return false
        p.hands--
        business.stored++
        return true
      case 'take':
        if (!business.stored || !handsFree(p)) return false
        business.stored--
        p.hands++
        return true
      case 'serve':
        if (!p.cups) return false
        p.cups--
        business.drink++
        return true
      case 'collect':
        if (!business.drink || !handsFree(p)) return false
        p.cups++
        business.drink--
        return true
      case 'sell':
        if (!p.cups) return false
        p.cups--
        business.wallet++
        business.sold++
        return true
      case 'buy':
        return (
          Number.isInteger(key) && key >= 0 && key < catalogue.length && buy(business, catalogue[key])
        )
      case 'process': {
        if (
          stations.get(key) !== id ||
          !['twist', 'lever', 'chop', 'mill', 'engine', 'giant'].includes(key)
        )
          return false
        const job = { ...business, hands: p.hands, load: p.load }
        if (!processLoad(job, key)) return false
        p.hands = job.hands
        p.load = job.load
        for (const k of ['stored', 'hopper', 'slices', 'tank', 'drink']) business[k] = job[k]
        stations.delete(key)
        return true
      }
      default:
        return false
    }
  }
  function request(id, msg) {
    const p = people.get(id)
    if (!p || msg?.version !== version || !Number.isSafeInteger(msg.seq) || msg.seq !== p.sequence + 1)
      return false
    p.sequence = msg.seq
    if (expired() || !allowed(id, msg.op, msg.key)) return false
    const ok = action(id, p, msg.op, msg.key)
    if (ok) revision++
    return ok
  }
  // Only the host can detach a lemon from the hill. IDs are not reused.
  function detach(pos) {
    if (
      phase !== 'street' ||
      supply() <= 1 ||
      loose.size >= 96 ||
      !Array.isArray(pos) ||
      pos.length !== 3 ||
      !pos.every(Number.isFinite)
    )
      return null
    const id = nextFruit++
    loose.set(id, [...pos])
    business.plucked = (business.plucked || 0) + 1
    revision++
    return id
  }
  return { join, leave, detach, request, snapshot, tick: expired }
}
