import { musicPlayer } from './music.js'
import opening from './audio/opening.flac'
import foley from './audio/foley.mp3'
import garden from './audio/garden.mp3'
import cues from './audio/cues.json'

let ac,
  master,
  bank,
  air,
  muted = false,
  ambienceMode = false
let masterLevel = 1.41,
  player,
  musicLevel = 0.65
export function soundtrack(zone) {
  player?.area(zone)
}
const airLevel = () => (ambienceMode === 'home' ? 0.028 : ambienceMode ? 0.064 : 0.116)
let foot = 1,
  nextImpact = 0
const last = new Map()
const motions = new Set()
let nextSlide=0
const range = (a, b) => a + Math.random() * (b - a)

// Decode ambience and effects on the first user gesture. The audio files are
// compiled into the page so this also works from a local file offline.
export function audioOn() {
  if (!window.AudioContext) return
  if (!ac) {
    ac = new AudioContext({ latencyHint: 'interactive' })
    master = ac.createGain()
    master.gain.value = muted ? 0 : masterLevel
    // Keep concurrent presses, pouring and payout transients under control.
    const limiter=ac.createDynamicsCompressor()
    limiter.threshold.value=-4
    limiter.knee.value=3
    limiter.ratio.value=15
    limiter.attack.value=.002
    limiter.release.value=.16
    master.connect(limiter).connect(ac.destination)
    player = musicPlayer(ac, master, musicLevel)
    ac.decodeAudioData(foley.slice().buffer)
      .then((buffer) => {
        bank = buffer
      })
      .catch((e) => console.warn('Could not decode game effects', e))
    ac.decodeAudioData(garden.slice().buffer)
      .then((buffer) => {
        const birds = ac.createBufferSource()
        birds.buffer = buffer
        // The crossfade is baked into the field recording. Skip the guard
        // samples on both sides so the loop does not include codec padding.
        birds.loop = true
        birds.loopStart = 0.25
        birds.loopEnd = 26.25
        air = ac.createGain()
        air.gain.value = 0
        air.gain.setTargetAtTime(airLevel(), ac.currentTime, 0.32)
        birds.connect(air).connect(master)
        birds.start(0, 0.25)
      })
      .catch((e) => console.warn('Could not decode neighbourhood', e))
  }
  ac.resume().catch(() => {})
}

export function mute(v, level = 1, music = 0.65) {
  musicLevel = music
  player?.volume(music)
  masterLevel = 1.41 * level
  muted = v
  if (master) master.gain.setTargetAtTime(v ? 0 : masterLevel, ac.currentTime, 0.012)
}
export function silence(v) {
  if (v) ac?.suspend().catch(() => {})
  else if (ac) audioOn()
}
export function ambience(mode) {
  if (ambienceMode === mode) return
  ambienceMode = mode
  if (air) air.gain.setTargetAtTime(airLevel(), ac.currentTime, 0.18)
}

// Choose a different take each time and play only its window in the bank.
function play(name, gain, rate = 1, pan = 0, delay = 0, moving = false) {
  if (!bank || muted) return
  const group = cues[name]
  let i = Math.floor(Math.random() * group.length)
  if (group.length > 1 && last.get(name) === i)
    i = (i + 1 + Math.floor(Math.random() * (group.length - 1))) % group.length
  last.set(name, i)
  const [offset, length] = group[i]
  const voice = ac.createBufferSource(),
    volume = ac.createGain()
  voice.buffer = bank
  voice.playbackRate.value = rate
  volume.gain.value = gain
  voice.connect(volume)
  if (pan) {
    const p = ac.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    volume.connect(p).connect(master)
  } else volume.connect(master)
  if (moving) {
    motions.add(volume)
    voice.onended = () => motions.delete(volume)
  }
  voice.start(ac.currentTime + delay, offset, length)
}

// Let the liquid already in the air land after the player lets go.
export function releaseGrip() {
  for (const g of motions) g.gain.setTargetAtTime(0, ac.currentTime, 0.012)
  motions.clear()
}

export function footsteps(x, z, h, strength) {
  if (!bank || muted) return
  foot *= -1
  const r = Math.hypot(x, z),
    side = Math.abs(x)
  const hill = h > 0.08
  const drive =
    side > 5.6 &&
    side < 16.9 &&
    [9.35, 24.85, 40.35].some((y) => Math.abs(z - y - (x < 0 ? 1.45 : 0)) < 2.97)
  const lawn = !drive && r > 9.34 && (side > 5.66 || z < 0)
  const rate = range(0.94, 1.055) * (strength > 1.3 ? 0.86 : 1)
  const pan = foot * 0.095
  if (hill) {
    play('bounce', 0.18 * strength, rate, pan)
    play('grab', 0.09 * strength, rate * 0.85, pan, 0.014)
  } else if (x >= 15.4 && z >= 5.85 && z <= 18.35) {
    play('step', (z > 12.35 ? 0.117 : 0.157) * strength, rate * (z > 12.35 ? 0.81 : 1.07), pan)
  } else if (lawn && !(x > 9.54 && Math.abs(z - 13.77) < 0.85)) {
    play('grass', 0.09 * strength, rate, pan)
    play('step', 0.083 * strength, rate * 0.88, pan, 0.032)
  } else play('step', 0.181 * strength, rate, pan)
}

// Short, inharmonic partials give the tray a metal ring after the impact.
function ping(hz, gain, pan, delay = 0) {
  for (const [ratio, amount, decay] of [
    [1, 1, 0.21],
    [2.38, 0.46, 0.097],
    [3.98, 0.22, 0.063],
  ]) {
    const t = ac.currentTime + delay
    const osc = ac.createOscillator(),
      env = ac.createGain(),
      side = ac.createStereoPanner()
    osc.frequency.value = hz * ratio
    side.pan.value = pan
    env.gain.setValueAtTime(0, t)
    env.gain.linearRampToValueAtTime(gain * amount, t + 0.002)
    env.gain.exponentialRampToValueAtTime(0.00001, t + decay)
    osc.connect(env).connect(side).connect(master)
    osc.start(t)
    osc.stop(t + decay)
  }
}

export function fx(type, strength = 1, pan = 0) {
  if (!bank || muted) return
  const r = range(0.948, 1.05)
  switch (type) {
    case 'pick':
      play('grab', 0.275, r, pan)
      play('palm', 0.32, r * 0.98, pan, 0.135)
      break
    case 'lift':
      play('grab', 0.157, r * 0.95, -0.08)
      break
    case 'throw':
      play('cloth', 0.36, r, 0.2)
      break
    case 'place':
      play('bounce', 0.31, r, -0.08)
      play('palm', 0.17, r, -0.08, 0.018)
      break
    case 'bounce':
      if (ac.currentTime < nextImpact) return
      nextImpact = ac.currentTime + 0.078
      play('bounce', 0.3 * strength, r * range(0.89, 1.19), pan)
      break
    case 'slide':
      if(ac.currentTime<nextSlide)return
      nextSlide=ac.currentTime+.31
      for (let i = 0; i < 5; i++)
        play('bounce', 0.118 - i * 0.012, range(0.8, 1.38), range(-0.58, 0.58), i * 0.086)
      play('grass', 0.078, 0.68)
      break
    case 'rind':
      play('rind', 0.51, r * strength, -0.1, 0, true)
      break
    case 'flesh':
      play('flesh', 0.205, r * strength, -0.11, 0, true)
      play('pulp', 0.245, r * 1.1 * strength, -0.11, 0.012, true)
      break
    case 'chop':
      play('board', 0.46, r * 0.93, -0.12)
      play('bounce', 0.24, r, -0.09, 0.006)
      break
    case 'squeeze':
      play('pulp', 0.46, r * strength, 0.06, 0, true)
      play('splash', 0.29, r * strength, 0.1, 0.136)
      break
    case 'drip':
      play('drop', 0.17, r * 1.06, 0.12)
      break
    case 'rindBin':
      play('bounce', 0.18, r * 1.22, -0.18)
      play('palm', 0.13, r * 1.23, -0.17, 0.017)
      break
    case 'pour':
      play('pour', 0.54, r, -0.05, 0, true)
      play('drop', 0.13, r, -0.05, 0.57)
      break
    case 'catch':
      play('bounce', 0.35, r)
      play('catch', 0.28, 1, 0, 0.055)
      break
    case 'sell':
      play('cup', 0.19, r)
      play('sale', 0.33, 1, 0, 0.082)
      break
    case 'paper':
      play('paper', 0.111, r)
      break
    case 'cup':
      play('cup', 0.25, r)
      break
    case 'chip':
      play('board', 0.14, r * 1.64)
      break
    case 'lever':
      play('grab', 0.115, r * 0.9, 0.35)
      play('board', 0.13, r * 1.17, 0.35)
      break
    case 'latch':
      play('board', 0.33, r * 0.77, 0.33)
      play('palm', 0.21, r * 0.89, 0.32, 0.013)
      ping(413, 0.026, 0.35)
      break
    case 'ratchet':
      play('board', 0.064 * strength, r * 2.31, pan)
      break
    case 'detent':
      play('board', 0.27, r * strength, pan)
      play('board', 0.095, r * 1.64, pan, 0.043)
      ping(635 * strength, 0.018, pan)
      break
    case 'coin':
      play('board', 0.09 * strength, r * 2.7, pan)
      ping(range(1290, 1900), 0.053 * strength, pan)
      break
    case 'payout':
      if (strength > 1) play('sale', 0.22, 1.08, 0, 0.045)
      if (strength === 100) [659, 831, 988, 1318].forEach((hz, i) => ping(hz, 0.063, 0, 0.14 * i))
      break
    case 'hop':
      play('cloth', 0.139, r * 0.9)
      break
  }
}

// Let the decoded soundtrack drive the camera cuts. AudioContext suspension
// freezes the clock on pause. A silent fallback keeps captions available if
// the device can't play audio.
const musicBuffers = new Map()
export function openingTrack(bytes = opening, loop = false) {
  let voice,
    gain,
    start,
    elapsed = 0,
    ready = false,
    stopped = false
  if (ac) {
    if (!musicBuffers.has(bytes))
      musicBuffers.set(
        bytes,
        ac.decodeAudioData(bytes.slice().buffer).catch(() => null),
      )
    const openingBuffer = musicBuffers.get(bytes)
    openingBuffer.then((buffer) => {
      if (stopped) return
      if (buffer && ac.state === 'running') {
        voice = ac.createBufferSource()
        voice.buffer = buffer
        voice.loop = loop
        gain = ac.createGain()
        gain.gain.value = loop ? 0.59 : 0.72
        voice.connect(gain).connect(loop ? player.bus : master)
        start = ac.currentTime
        voice.start(start)
      }
      ready = true
    })
  } else ready = true
  return {
    time(dt) {
      if (voice) return ac.currentTime - start
      if (ready) elapsed += dt
      return elapsed
    },
    speed(value) {
      if (voice) voice.playbackRate.setTargetAtTime(value, ac.currentTime, 0.31)
    },
    stop() {
      stopped = true
      if (!voice) return
      gain.gain.setTargetAtTime(0, ac.currentTime, 0.012)
      voice.stop(ac.currentTime + 0.075)
    },
  }
}
