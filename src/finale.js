import './finaleStyle.js'
import { camera, clamp, damp, ease, PI } from './core.js'
import { factory, gates, gaps, drop, entry } from './distribution.js'
import { finaleFilm, hatchStart, runCue } from './finaleFilm.js'
import { fx, footsteps, openingTrack, silence, ambience } from './sound.js'
import renew from './audio/renew.mp3'
import chase from './audio/chase.mp3'
import cancelled from './audio/cancelled.mp3'

const $ = (id) => document.getElementById(id)
const floorTime = [90, 76, 59, 43, 17]
const markers = [0, 38, 78, 113, 152, 197, 234, 271, 307, 325]
const formatTime = (v) => Math.floor(v / 60) + ':' + String(Math.floor(v % 60)).padStart(2, '0')
export function finale({ save, lock, won, done, exit, crew, renderer, stick }) {
  const course = factory(),
    film = finaleFilm(course),
    held = new Set()
  const hud = $('finalHud'),
    overlay = $('finale'),
    pause = $('finalPause')
  let mode = '',
    time = 0,
    track,
    elapsed = 0,
    timer = 90,
    stage = 0,
    checkpoint = 0,
    tick = 90,
    lastLand = 0,
    death = 0,
    actionWait = 0,
    old,
    cleared = false
  let runner,
    attempts = 0,
    choice = 0,
    question = 0,
    jump = 0,
    behind = 0,
    yaw = 0,
    pitch = 0,
    tilt = 0,
    paused = false
  // Prepare the factory while the film plays, before its first visible frame.
  course.camera.position.set(0, entry.roof + 4, 0)
  course.camera.rotation.x = -1.15
  course.camera.aspect = camera.aspect
  course.camera.updateProjectionMatrix()
  renderer.compileAsync(course.scene, course.camera).catch((e) => console.warn('Factory preview', e))
  let animation = 0,
    buffered = false
  const hit = (k) =>
    held.has('Key' + k) || held.has('Arrow' + { A: 'Left', D: 'Right', W: 'Up', S: 'Down' }[k])
  function music(song, loop = false) {
    track?.stop()
    track = openingTrack(song, loop)
  }
  function enter(next) {
    mode = next
    time = 0
    const cut = mode === 'renew' || mode === 'credits'
    overlay.classList.toggle('cinema', cut)
    hud.hidden = cut
  }
  function reset(at) {
    runner = { s: at, x: 0, v: 0, dx: 0, y: 0, vy: 0, ground: true, coyote: 0.11 }
    jump = 0
    yaw = pitch = tilt = lastLand = 0
    stage = gates.filter((d) => d <= at).length - 1
    checkpoint = at
    behind = at >= 234 && at < 325 ? at - 17 : 0
    question = choice = 0
    course.display(0, 0)
    actionWait = 0
    death = 0
    buffered = false
    tick = Math.ceil(timer)
  }
  function start(state = {}, skipMovie = false) {
    old = {
      p: camera.position.clone(),
      q: camera.quaternion.clone(),
      fov: camera.fov,
      visible: camera.children.map((o) => [o, o.visible]),
    }
    for (const [o] of old.visible) o.visible = false
    held.clear()
    paused = cleared = false
    pause.hidden = true
    overlay.hidden = false
    time = animation = 0
    elapsed = state?.elapsed || 0
    attempts = state?.attempts || 0
    const at = markers.includes(state?.at) ? state.at : 0
    timer = at ? clamp(state.timer || floorTime[0], 12, 90) : 90
    reset(at)
    ambience('home')
    if (at || skipMovie) ready()
    else {
      enter('renew')
      music(renew)
      film.frame(0, false)
    }
  }
  function ready() {
    film.clean()
    enter('ready')
    track?.stop()
    track = null
    updateHUD()
    cameraRun(0)
  }
  function launch() {
    if (!crew.launch()) return
    enter(stage === 4 ? 'desk' : 'run')
    music(chase, true)
  }
  function score() {
    return { attempts, time: Math.round(elapsed) }
  }
  function finish() {
    track?.stop()
    film.clean()
    mode = ''
    overlay.hidden = true
    paused = false
    for (const [o, v] of old.visible) o.visible = v
    camera.position.copy(old.p)
    camera.quaternion.copy(old.q)
    camera.fov = old.fov
    camera.updateProjectionMatrix()
    held.clear()
    ambience(false)
    done(score())
  }
  function skip() {
    if (mode === 'renew') {
      const runningStart = hit('W') && !crew.live
      ready()
      if (runningStart) launch()
    } else if (mode === 'credits') finish()
  }
  function pauseRun(value) {
    if (value === paused || !mode) return
    paused = value
    pause.hidden = !paused
    held.clear()
    jump = 0
    silence(paused)
    if (paused && document.pointerLockElement) document.exitPointerLock()
    if (!paused) lock()
  }
  $('finalResume').onclick = () => pauseRun(false)
  $('finalExit').onclick = exit
  $('finalRestart').hidden = crew.live
  $('finalRestart').onclick = () => {
    pauseRun(false)
    timer = 90
    elapsed = attempts = animation = death = 0
    reset(0)
    save(null)
    ready()
  }
  // An early jump near a crate or gap is queued for the take-off mark.
  // Players can still jump freely outside the short approach window.
  function nextJump() {
    const s = runner.s
    const gap = gaps.find(([a]) => a > s - 0.33 && a - s <= 6.2)
    if (gap) return gap[0] - s - 1.54
    const barrier = course.barriers.find((b) => !b.side && b.s > s && b.s - s <= 6.5)
    return barrier ? barrier.s - s - 2.44 : null
  }
  function retry() {
    if (death) return
    attempts++
    death = 1.06
    fx('slide')
  }
  function restore() {
    const at = checkpoint
    if (!crew.live) timer = Math.max(timer, floorTime[stage] - (at - gates[stage]) * 0.13)
    reset(at)
    enter(stage === 4 ? 'desk' : 'run')
    save({ at, timer, attempts, elapsed })
  }
  function confirm() {
    if (actionWait > 0 || mode !== 'desk') return
    actionWait = 0.39
    fx('detent', 1.23)
    if (question === 0) question = 1
    else if (question === 1 && choice === 0) question = 2
    else if (question === 2 && choice === 1) {
      if (crew.cancel()) teamWin()
    } else {
      choice = question = 0
    }
    course.display(question, choice)
  }
  function teamWin() {
    if (cleared || !mode || mode === 'credits') return
    if (mode === 'renew') ready()
    if (paused) pauseRun(false)
    question = 3
    cleared = true
    death = 0
    track?.stop()
    fx('payout', 100)
    actionWait = 1.15
    course.display(question, choice)
    won(score())
  }
  function syncRace(retryAll) {
    if (!mode || cleared || mode === 'credits') return
    if (mode === 'renew') ready()
    if (mode === 'ready') launch()
    if (retryAll) retry()
    timer = crew.remaining
  }
  function key(code) {
    if (code === 'Escape' || code === 'KeyP') {
      pauseRun(!paused)
      return
    }
    const select = ['Space', 'Enter', 'KeyE'].includes(code)
    if (paused) {
      if (select) pauseRun(false)
      return
    }
    if (mode === 'renew' || mode === 'credits') {
      // A player who holds forward in response to "RUN!" shouldn't have to
      // release the key and press it again after touching down.
      if (!crew.live && mode === 'renew' && time >= runCue && (code === 'KeyW' || code === 'ArrowUp'))
        held.add(code)
      if (code === 'Space' || code === 'Enter') skip()
      return
    }
    if (death || cleared) return
    held.add(code)
    if (mode === 'ready' && ['KeyW', 'ArrowUp', 'Enter', 'KeyE', 'Space'].includes(code)) {
      launch()
      return
    }
    if (mode === 'desk') {
      if (question > 0 && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(code)) {
        choice = +(code === 'KeyD' || code === 'ArrowRight')
        fx('chip')
        course.display(question, choice)
      }
      if (select) confirm()
    } else if (code === 'Space' && mode === 'run') {
      buffered = runner.ground && runner.v > 2 && nextJump() > 0
      if (!buffered) jump = 0.145
    }
  }
  function look(x, y, s) {
    if (mode !== 'run' || paused || death) return
    yaw = clamp(yaw - x * s, -1.2, 1.2)
    pitch = clamp(pitch - y * s, -0.69, 0.65)
  }
  function updateHUD() {
    const clock = $('finalClock')
    const remaining = formatTime(Math.ceil(timer))
    if (clock.textContent !== remaining) clock.textContent = remaining
    clock.classList.toggle('urgent', timer <= 15 && !cleared)
    $('finalShade').style.opacity = death
      ? Math.sin((PI * death) / 1.06) * 0.75
      : cleared
        ? ease((0.39 - actionWait) / 0.39)
        : 0
    $('finalWarning').style.opacity =
      stage === 3 ? clamp((12 - runner.s + behind) / 10) * (0.5 + 0.5 * Math.sin(animation * 12)) : 0
  }
  function cameraRun(dt) {
    const r = runner,
      c = course.camera
    const t = mode === 'turn' ? time : 0
    const facing = mode === 'turn' ? ease(t / 0.47) * (1 - ease((t - 1.37) / 0.52)) : 0
    const auto = stage === 2
    const roll = stage === 3 ? clamp(1 - (r.s - behind) / 20) : 0
    const bob = r.ground && !auto ? 0.034 * Math.sin(r.s * 3.17) * clamp(r.v / 5) : 0
    const desk = mode === 'desk'
    c.aspect = camera.aspect
    c.fov = desk
      ? Math.max(60, Math.min(104, 99 / c.aspect))
      : mode === 'ready' && checkpoint
        ? 76
        : entry.fov + clamp(r.v / 10) * 6
    if (stick && c.aspect < 1) c.fov = desk
      ? Math.max(c.fov, Math.atan(.76 / c.aspect) * 360 / PI)
      : Math.min(102, c.fov + (1 - c.aspect) * 48)
    c.updateProjectionMatrix()
    tilt = damp(tilt, -r.dx * (auto ? 0.017 : 0.006), 11, dt)
    yaw = damp(yaw, 0, hit('W') ? 3 : 1.6, dt)
    pitch = damp(pitch, 0, 2.25, dt)
    c.position.set(
      r.x,
      drop(r.s) + entry.eye + r.y + bob - lastLand + 0.025 * Math.sin(animation * 46) * roll,
      -r.s,
    )
    c.rotation.set(
      pitch +
        (mode === 'ready' && checkpoint ? -0.075 : desk ? 0.15 : entry.pitch - (auto ? 0.232 : 0)) +
        0.275 * facing,
      yaw + PI * facing,
      tilt + 0.009 * roll * Math.sin(animation * 41),
      'YXZ',
    )
    if (desk) {
      const a = ease(time / 0.48)
      c.position.x *= 1 - a
      c.position.z = -325 - a * 0.99
      c.position.y = drop(325) + 1.66 + a * 0.39
      c.lookAt(0, drop(325) + 2.21, -330)
      const urge = question === 2 && !cleared
      if (urge) {
        c.rotation.z = 0.008 * Math.sin(animation * 23)
        if (Math.floor(animation * 4) !== Math.floor((animation - dt) * 4)) fx('bounce', 0.47)
      }
    }
    course.button.position.y = drop(330) + 1.18 - 0.235 * clamp(actionWait / 0.29)
    course.move(animation, r.s, behind, desk && !cleared ? question : 0)
  }
  function advance(dt) {
    const r = runner
    const auto = stage === 2 && r.s >= 154
    const dir = clamp(+hit('D') - hit('A') + (stick && Math.abs(stick.x) > .15 ? stick.x * 1.75 : 0), -1, 1)
    const fwd = clamp(+hit('W') - hit('S') - (stick && Math.abs(stick.y) > .2 ? Math.sign(stick.y) : 0), -1, 1)
    const target = auto ? 10.9 : stage === 3 ? 6.65 * fwd : 5.86 * fwd
    r.dx = damp(r.dx, dir * (auto ? 7.62 : 5.94), auto ? 10 : 14, dt)
    r.v = damp(r.v, target, auto ? 4 : 11, dt)
    r.x = clamp(r.x + r.dx * dt, -3.51, 3.51)
    const prev = r.s
    r.s = clamp(r.s + r.v * dt, checkpoint, 325)
    if (buffered) {
      const ahead = nextJump()
      if (ahead == null || r.v < 1) buffered = false
      else if (ahead <= 0) {
        jump = 0.145
        buffered = false
      }
    }
    if (jump > 0 && r.coyote > 0 && !auto) {
      r.vy = 8.34
      r.ground = false
      jump = r.coyote = 0
      fx('hop')
    }
    jump -= dt
    const gap = gaps.some(([a, b]) => r.s > a + 0.1 && r.s < b - 0.12)
    r.vy -= 21 * dt
    r.y += r.vy * dt
    if (!gap && r.y <= 0 && r.y > -0.23) {
      if (!r.ground && r.vy < -3) {
        lastLand = 0.14
        fx('place')
      }
      r.y = r.vy = 0
      r.ground = true
      r.coyote = 0.115
    } else {
      r.ground = false
      r.coyote -= dt
    }
    if (r.y < -1.6) {
      retry()
      return
    }
    if (r.ground && !auto && Math.floor(prev / 1.94) !== Math.floor(r.s / 1.94)) footsteps(0, 0, 0, 1.12)
    if (auto && Math.floor(prev / 6) !== Math.floor(r.s / 6)) fx('rind', 0.57)
    for (const b of course.barriers) {
      if (Math.abs(b.s - r.s) > 0.67) continue
      if (!b.side && r.y < 0.61) {
        retry()
        return
      }
      if (b.side && b.side * r.x > 3.68 - b.width) {
        retry()
        return
      }
    }
    for (const p of course.crushers) {
      if (Math.abs(p.s - r.s) < 1.28 && Math.abs(p.x - r.x) < 2.61 && r.y + 1.45 > p.height) {
        retry()
        return
      }
    }
    if (stage === 3) {
      behind += dt * 6.72
      if (behind + 2.61 > r.s) {
        retry()
        return
      }
    }
    for (const m of markers)
      if (m > checkpoint && r.s >= m) {
        checkpoint = m
        save({ at: m, timer, attempts, elapsed })
        fx('coin', 0.72)
        if (!gates.includes(m)) continue
        stage++
        if (stage === 3) {
          behind = r.s - 12.1
          enter('turn')
          fx('slide')
        } else if (stage === 4) {
          enter('desk')
          held.clear()
          r.v = r.dx = 0
          r.y = yaw = pitch = 0
          fx('latch')
        }
      }
  }
  function update(dt) {
    if (paused) return
    if (mode === 'renew' || mode === 'credits') {
      time = track.time(dt)
      film.frame(time, mode === 'credits')
      if (mode === 'renew' && time >= hatchStart) {
        animation = time - hatchStart
        course.move(animation, 0, 0, 0)
      }
      if (time >= (mode === 'credits' ? 17 : 25)) skip()
      return
    }
    if (mode === 'ready' && stick?.y < -.2) launch()
    const before = animation
    animation += dt
    time += dt
    actionWait -= dt
    if (stage === 3 && mode === 'run' && !death && Math.floor(before * 3) !== Math.floor(animation * 3))
      fx('bounce', 0.76)
    lastLand = damp(lastLand, 0, 12, dt)
    if (cleared && actionWait <= 0) {
      enter('credits')
      music(cancelled)
      film.frame(0, true)
      return
    }
    if (mode === 'turn') {
      behind += dt * 1.88
      if (time > 1.92) {
        enter('run')
      }
    } else if (death > 0) {
      death -= dt
      if (death <= 0) restore()
    } else if (mode !== 'ready' && !cleared) {
      elapsed += dt
      timer = crew.live ? crew.remaining : Math.max(0, timer - dt)
      if (!crew.live && timer <= 0) retry()
      else if (mode === 'run') {
        for (let left = dt; left > 0 && mode === 'run' && !death; left -= 1 / 120)
          advance(Math.min(left, 1 / 120))
      }
      if (Math.ceil(timer) !== tick) {
        tick = Math.ceil(timer)
        if (tick <= 10) fx('ratchet', 1.7)
        track?.speed(stage === 3 || tick <= 16 ? 1.16 : stage === 2 ? 1.08 : 1)
      }
    }
    cameraRun(dt)
    updateHUD()
  }
  return {
    start,
    teamWin,
    syncRace,
    stageScene: course.scene,
    deskTargets: course.deskTargets,
    key,
    look,
    update,
    release: (code) => held.delete(code),
    pause: () => pauseRun(true),
    get running() {
      return !!mode
    },
    get belowHatch() {
      return mode === 'renew' && film.belowHatch
    },
    get inside() {
      return !!mode && mode !== 'renew' && mode !== 'credits'
    },
    get mode() {
      return mode
    },
    get time() {
      return time
    },
    get progress() {
      return { timer, runner, attempts, stage, checkpoint, paused, choice, question, behind, death }
    },
    render(renderer) {
      renderer.render(course.scene, course.camera)
    },
  }
}
