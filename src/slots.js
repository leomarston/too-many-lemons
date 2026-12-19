// Each of the eight detents has the same probability, including repeated fruit.
export const strip = ['lemon', 'cherry', 'orange', 'lemon', 'gold', 'orange', 'cherry', 'lemon']
export const prizes = { lemon: 4, cherry: 8, orange: 10, gold: 100 }
export const stakes = [1, 5, 10, 100]
export function multiplier(stops) {
  const fruit = stops.map((i) => strip[i])
  if (fruit.every((x) => x === fruit[0])) return prizes[fruit[0]]
  return fruit.filter((x) => x === 'lemon').length === 2 ? 1 : 0
}
export function reserve(state, stake) {
  if (
    state.spin ||
    !stakes.includes(stake) ||
    stake > state.wallet ||
    !Number.isSafeInteger(state.wallet + stake * (prizes.gold - 1))
  )
    return false
  const stops = Array.from(crypto.getRandomValues(new Uint8Array(3)), (n) => n % strip.length)
  state.spin = { stake, stops }
  state.wallet -= stake
  return true
}
export function settle(state) {
  if (!state.spin) return
  const { stake, stops } = state.spin
  const payout = stake * multiplier(stops)
  state.wallet += payout
  state.spin = null
  return (state.lastPull = { stake, stops, payout })
}
// A previous build may have saved a debited single-zero wager before the ball landed.
export function recover(state) {
  delete state.history
  delete state.lastRound
  if (!state.spin) return
  if (state.spin.stops) return settle(state)
  const { pick, number: n, stake } = state.spin
  const red = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36].includes(n)
  if (pick === n) state.wallet += 36 * stake
  else if (
    n &&
    [red ? 'Red' : 'Black', n % 2 ? 'Odd' : 'Even', n <= 18 ? '1–18' : '19–36'].includes(pick)
  )
    state.wallet += 2 * stake
  state.spin = null
}
