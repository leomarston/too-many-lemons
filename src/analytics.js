import { total } from './progression.js'

// Report one street, even when a guest sells the last cup or wins the race.
// Use the saved scorecard clocks so time offline never counts toward a finish.
export function reportProgress(state, crew, patch, factory) {
  if (crew.guest || !state.finished || state.sold !== total || state.celebrated || state.finishReported)
    return false
  if (!Number.isFinite(state.elapsed) || state.elapsed < 0) return false
  const props = {
    mode: crew.live ? 'coop' : 'solo',
    party_size: crew.live ? crew.count : 1,
    stand_seconds: Math.round(state.elapsed),
  }
  if (factory) {
    if (![factory.time, factory.attempts].every(n => Number.isSafeInteger(n) && n >= 0)) return false
    props.factory_seconds = factory.time
    props.factory_retries = factory.attempts
    props.total_seconds = props.stand_seconds + factory.time
  }
  try {
    if (typeof patch?.track !== 'function') return false
    patch.track(factory ? 'game_completed' : 'stand_completed', props)
    // Credits may be interrupted before the scorecard commits the final save.
    if (factory) state.finishReported = true
    return true
  } catch {
    // A missing or unavailable analytics bridge must never block the ending.
    return false
  }
}
