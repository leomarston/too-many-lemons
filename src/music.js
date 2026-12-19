import curbside from './audio/curbside.mp3'
import pitcher from './audio/pitcher.mp3'
import sprinkler from './audio/sprinkler.mp3'
import porch from './audio/porch.mp3'
import change from './audio/change.mp3'

const rotation = [
  { audio: curbside, bpm: 108 },
  { audio: sprinkler, bpm: 116 },
  { audio: porch, bpm: 100 },
  { audio: change, bpm: 108 },
]
const stationKey = typeof document !== 'undefined' && document.querySelector('meta[name="cast-demo"]')
  ? 'lemons-cast:next-song'
  : 'billion-lemons:next-song'
const guard = 0.3
const mix = {
  menu: [0.36, 0.19, 18000],
  street: [0.265, 0.19, 18000],
  board: [0.21, 0.16, 16500],
  home: [0.185, 0, 5800],
  workshop: [0.265, 0.66, 18000],
  machine: [0.235, 0.84, 18000],
  film: [0, 0, 18000],
}
export function musicPlayer(ac, master, level) {
  const bus = ac.createGain(),
    band = ac.createGain(),
    kit = ac.createGain(),
    tone = ac.createBiquadFilter()
  bus.gain.value = level
  band.gain.value = kit.gain.value = 0
  tone.type = 'lowpass'
  tone.Q.value = -3
  kit.connect(band)
  band.connect(tone).connect(bus).connect(master)
  let zone, kitBuffer, index = 0, running = false
  const demo = document.querySelector('meta[name="finale-demo"]') ||
    false
  try {
    const saved = Number(localStorage.getItem(stationKey))
    if (!demo && Number.isInteger(saved) && rotation[saved]) index = saved
  } catch { /* Local files may have storage disabled. */ }

  // Keep only the current song decoded. The percussion ends during the
  // final chord, giving the next song time to decode while that chord rings.
  // Using the audio clock also freezes the handoff when the game pauses.
  async function start(when = 0, failures = 0) {
    if (!level || zone === 'film') {
      running = false
      return
    }
    running = true
    const { audio, bpm } = rotation[index]
    const decode = bytes => ac.decodeAudioData(bytes.slice().buffer)
    try {
      const [music, taps] = await Promise.all([decode(audio), kitBuffer || decode(pitcher)])
      kitBuffer = taps
      const at = Math.max(when, ac.currentTime + 0.05)
      const length = music.duration - 2 * guard
      const end = at + length
      const song = ac.createBufferSource()
      song.buffer = music
      song.connect(band)
      const rhythm = ac.createBufferSource()
      rhythm.buffer = taps
      rhythm.loop = true
      rhythm.loopStart = guard
      rhythm.loopEnd = guard + 8 * 240 / 108
      rhythm.playbackRate.value = bpm / 108
      const fade = ac.createGain()
      rhythm.connect(fade).connect(kit)
      fade.gain.setValueAtTime(1, end - 5)
      fade.gain.linearRampToValueAtTime(0, end - 3)
      rhythm.onended = () => {
        fade.disconnect()
        start(end - 1.35)
      }
      song.start(at, guard, length)
      rhythm.start(at, guard)
      rhythm.stop(end - 3)
      index = (index + 1) % rotation.length
      try {
        if (!demo) localStorage.setItem(stationKey, String(index))
      } catch { /* Still rotate during this session. */ }
    } catch (err) {
      console.warn('Could not play street music', err)
      index = (index + 1) % rotation.length
      if (failures + 1 < rotation.length) return start(when, failures + 1)
      running = false
    }
  }
  return {
    bus,
    volume(value) {
      level = value
      bus.gain.setTargetAtTime(value, ac.currentTime, 0.024)
      if (value && zone && zone !== 'film' && !running) start()
    },
    area(next) {
      if (next === zone) return
      zone = next
      if (!running && next !== 'film' && level > 0) start()
      const [gain, drums, freq] = mix[next]
      const now = ac.currentTime
      band.gain.setTargetAtTime(gain, now, next === 'film' ? 0.034 : 0.26)
      kit.gain.setTargetAtTime(drums, now, 0.41)
      tone.frequency.setTargetAtTime(freq, now, 0.4)
    },
  }
}
