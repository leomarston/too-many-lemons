import { camera, PI, V, T, ease, clamp } from './core.js'
import { stakes, recover, reserve, settle } from './slots.js'
import { fx } from './sound.js'
import { touchDevice } from './touch.js'
import css from './slots.css'
const cash = (n) => '$' + n.toLocaleString('en-US')
export function playSlots(machine, state, refresh, leave) {
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const ui = document.createElement('section')
  ui.id = 'slots'
  ui.hidden = true
  ui.setAttribute('aria-label', 'Lucky Lemon fruit machine')
  ui.innerHTML = `
    <div id="slot-wallet"></div>
    <button id="walk-away"><kbd>Q</kbd> Leave</button>
    <button id="grip" class="part" aria-label="Pull lever"></button>
    <div id="slot-info"><strong role="status"></strong><span></span></div>`
  document.body.append(ui)
  const grip = ui.querySelector('#grip'),
    wallet = ui.querySelector('#slot-wallet'),
    receipt = ui.querySelector('strong'),
    hint = ui.querySelector('span')
  const keys = stakes.map((n) => {
    const el = document.createElement('button')
    el.className = 'part'
    el.setAttribute('aria-label', 'Bet ' + cash(n))
    el.onclick = () => select(n)
    ui.append(el)
    return el
  })
  let open = false,
    stake = 1,
    drag = null,
    phase = 'idle',
    time = 0,
    travel = 0,
    origin = 0,
    focus = 0,
    result = null
  const from = V(),
    rotation = new T.Quaternion()
  const ready = () => open && !ui.hidden && phase === 'idle' && !drag
  recover(state)
  if (state.lastPull) machine.rest(state.lastPull.stops)
  function select(n) {
    if (!ready() || state.wallet < n) return
    stake = n
    result = null
    grip.focus({ preventScroll: true })
    fx('chip')
    render()
  }
  function render() {
    const busy = phase !== 'idle'
    if (!busy && state.wallet < stake) stake = 1
    keys.forEach((el, i) => {
      const selected = stake === stakes[i]
      el.disabled = busy || stakes[i] > state.wallet
      el.setAttribute('aria-pressed', selected)
      machine.keys[i].face.material.color.set(
        stakes[i] > state.wallet && !busy ? 0x928878 : selected ? 0xffb329 : 0xffffff,
      )
      machine.keys[i].cap.position.z = selected ? 0.352 : 0.379
    })
    grip.disabled = busy || state.wallet < stake
    wallet.textContent = cash(state.wallet)
    receipt.classList.toggle('win', !!result && result.payout > result.stake)
    receipt.textContent = result
      ? result.payout === 0
        ? 'Lost ' + cash(result.stake)
        : result.payout === result.stake
          ? 'Bet returned  ·  ' + cash(result.stake)
          : (result.payout === 100 * result.stake ? 'Jackpot!  ' : 'Paid  ') + cash(result.payout)
      : state.spin
        ? 'Bet  ' + cash(stake)
        : state.wallet
          ? 'Bet  ' + cash(stake)
          : 'No cash'
    hint.textContent = busy
      ? ''
      : !state.wallet
        ? 'Sell a cup of lemonade to play'
        : (touchDevice ? 'Pull the lever' : 'Pull the lever or press Space') + (result ? '  ·  ' + cash(stake) : '')
  }
  function start() {
    if (!ready() || !reserve(state, stake)) return
    origin = travel
    phase = 'pull'
    time = 0
    result = null
    refresh()
    render()
    fx('lever')
  }
  function finish() {
    if (!state.spin) return
    result = settle(state)
    machine.rest(result.stops)
    refresh()
  }
  function cancel() {
    drag = null
    if (phase === 'idle') {
      travel = 0
      machine.lever(0)
    }
  }
  grip.onpointerdown = (e) => {
    if (!ready() || e.button !== 0) return
    grip.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, y: e.clientY, distance: 0 }
  }
  grip.onpointermove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const d = e.clientY - drag.y
    drag.distance = Math.max(drag.distance, Math.abs(d))
    const a = clamp(d / (Math.min(innerHeight, innerWidth) * 0.41))
    if (Math.floor(a * 7) !== Math.floor(travel * 7)) fx('ratchet', 1, 0.36)
    travel = a
    machine.lever(a)
  }
  grip.onpointerup = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const commit = drag.distance < 6 || travel >= 0.62
    drag = null
    if (commit) start()
    else {
      phase = 'release'
      origin = travel
      time = 0
      render()
    }
  }
  grip.onpointercancel = cancel
  grip.onclick = (e) => {
    if (e.detail === 0) start()
  }
  function key(code) {
    if (code === 'Space' && ui.contains(document.activeElement) && document.activeElement !== grip)
      return false
    if (code === 'Space' || code === 'KeyE') start()
    else if (/^Digit[1-4]$/.test(code)) select(stakes[+code.at(-1) - 1])
    else return false
    return true
  }
  function exit() {
    if (!open) return
    finish()
    machine.clearTray()
    phase = 'idle'
    cancel()
    open = false
    ui.hidden = true
    leave()
  }
  ui.querySelector('#walk-away').onclick = exit
  function enter() {
    from.copy(camera.position)
    rotation.copy(camera.quaternion)
    open = true
    focus = 0
    ui.hidden = false
    stake = 1
    result = null
    render()
    if (document.pointerLockElement) document.exitPointerLock()
  }
  // Transparent accessible buttons follow the projected hardware, including the moving grip.
  function place(el, obj, w, h) {
    const v = obj.getWorldPosition(V()).project(camera)
    const size = Math.min(innerHeight, innerWidth)
    el.style.left = (v.x + 1) * 50 + '%'
    el.style.top = (1 - v.y) * 50 + '%'
    el.style.width = w * size + 'px'
    el.style.height = h * size + 'px'
  }
  function update(dt) {
    time += dt
    if (phase === 'release') {
      travel = origin * (1 - ease(time / 0.19))
      if (time >= 0.19) {
        phase = 'idle'
        render()
      }
    }
    if (phase === 'pull') {
      const t = clamp(time / (0.245 - 0.18 * origin))
      travel = origin + (1 - origin) * t * t
      if (t >= 1) {
        machine.launch(state.spin.stops)
        fx('latch')
        phase = 'spin'
        time = 0
      }
    } else if (phase === 'spin') {
      const a = Math.max(0, time - 0.075)
      travel = a > 0.52 ? 0 : Math.exp(-10 * a) * (Math.cos(12 * a) + 0.82 * Math.sin(12 * a))
      if (machine.wind(dt)) {
        finish()
        if (result.payout) {
          fx('payout', result.payout / result.stake)
          machine.pay(result.payout)
          phase = 'payout'
        } else phase = 'idle'
        render()
      }
    } else if (phase === 'payout' && !machine.cascade(dt)) {
      phase = 'idle'
      render()
    }
    machine.lever(travel)
    focus = clamp(focus + dt / 0.32)
    const t = ease(focus)
    const eye = machine.local(0.17, 1.77, 2.24)
    camera.position.copy(eye)
    camera.lookAt(machine.local(0.057, 1.48, 0.27))
    camera.quaternion.slerp(rotation, 1 - t)
    camera.position.lerp(from, 1 - t)
    camera.fov = 63 + ((2 * Math.atan(0.46 / Math.min(1, camera.aspect)) * 180) / PI - 63) * t
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    place(grip, machine.knob, 0.131, 0.145)
    keys.forEach((el, i) => place(el, machine.keys[i].face, 0.101, 0.071))
  }
  return {
    get open() {
      return open
    },
    enter,
    exit,
    key,
    update,
    show(v) {
      ui.hidden = !v || !open
      if (!v && open) cancel()
    },
  }
}
