import css from './touch.css'
import { powered, canTip, capacity } from './progression.js'

// Use the primary pointer instead of the screen width. Tablets can have a large
// viewport, and a narrow window on a desktop should keep mouse controls.
export const touchDevice = matchMedia('(pointer: coarse)').matches ||
  (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches)
if (touchDevice) document.documentElement.classList.add('touch-game')

export function touchWords(text) {
  if (!touchDevice || !text) return text
  return text
    .replace('T switches it off or on.', 'Tap Auto to switch it on or off.')
    .replace('WASD drive   ·   Q park', 'Steer with the stick')
    .replace('Space to stomp', 'Jump to stomp')
    .replace('press Space', 'tap Jump')
    .replace('Park with Q', 'Tap Park')
    .replace('Q  ·  Set down    F  ·  Face counter', 'Tap the compass to face the stand')
    .replace(/^[EF] +· +/, '')
    .replace(/\bR +(?:· +)?/g, '')
    .replace(/\b([Hh]old(?:ing)?) E\b/g, '$1 the action button')
    .replace('Hold the action button to work   ·   Drag to speed up', 'Hold to work · Drag for speed')
    .replace('Hold the action button  ·  ', 'Hold to work · ')
}

const shapes = {
  pause: '<path stroke-width="4" d="M8 5v14 M16 5v14"/>',
  aim: '<circle cx="12" cy="12" r="9"/><path fill="currentColor" stroke-width="1" d="m16 7-2 7-7 3 3-7Z"/>',
  garage: '<path d="m2 10 10-7 10 7 M4 9v12h16V9 M8 21V11h8v10 M8 15h8"/>',
  home: '<path d="M2 11 12 2l10 9M5 10v11h5v-7h4v7h5V10"/>',
  jump: '<path stroke-width="3" d="M12 17V4m-6 6 6-6 6 6M6 21h12"/>',
  hand: '<path fill="none" d="M8 12V5a1.6 1.6 0 0 1 3.2 0v5-6.6a1.6 1.6 0 0 1 3.2 0v6.5-4.6a1.6 1.6 0 0 1 3.2 0v6-3a1.6 1.6 0 0 1 3.2 0v5.4c0 5.6-3 8-7.2 8-3.6 0-5.5-1.8-7.6-4.4L2.7 13a2.1 2.1 0 0 1 3-2.8L8 12Z"/>',
}
const labels = {
  take:'Pick', scoop:'Hold', sell:'Sell', deliver:'Serve', cut:'Hold', garage:'Door', shop:'Shop',
  wardrobe:'Dress', playSlots:'Play', fill:'Fill', waiting:'Take', retrieve:'Lift', last:'Pick',
  loader:'Drive', roller:'Drive', digger:'Dig', vat:'Tip',
}

export function touchControls({ press, release, drag }) {
  const $ = id => document.getElementById(id)
  const style = document.createElement('style')
  style.textContent = css
  document.head.append(style)
  const root = document.createElement('div')
  root.id = 'touchPad'
  root.hidden = true
  document.body.append(root)
  const axis = { x: 0, y: 0 }
  const fingers = new Map()
  const buttons = {}
  let screen = '', stickId, lookId, radius = 40
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24">' + shapes[name] + '</svg>'
  function button(id, code, label, art) {
    return '<button type="button" hidden id="pad-' + id + '" data-code="' + code +
      '" aria-label="' + label + '">' + (art ? icon(art) : '') + '<span>' + label + '</span></button>'
  }
  root.innerHTML = `
    <div id="pad-look"></div>
    <div id="pad-stick" role="group" aria-label="Move and steer">
      <div id="pad-ring"><i></i><i></i><i></i><i></i><b></b></div>
    </div>
    <div id="pad-top">
      ${button('home','KeyH','Face home','home')}
      ${button('garage','KeyG','Face workshop','garage')}
      ${button('aim','KeyF','Face next stop','aim')}
      ${button('pause','KeyP','Pause','pause')}
    </div>
    <div id="pad-team">${button('pass','KeyX','Pass')}${button('wave','KeyB','Wave')}</div>
    <div id="pad-extra">
      ${button('motor','KeyT','Auto')}
      ${button('fill','KeyR','Fill')}
      ${button('exit','KeyQ','Exit')}
    </div>
    ${button('use','KeyE','Use','hand')}
    ${button('jump','Space','Jump','jump')}
    ${button('skip','Space','Skip')}
    <div id="pad-desk">
      ${button('stop','KeyE','Stop')}
      ${button('left','KeyA','Yes, cancel')}
      ${button('right','KeyD','Go back')}
    </div>`
  const stick = $('pad-stick'), ring = $('pad-ring'), knob = ring.querySelector('b')
  for (const b of root.querySelectorAll('button')) buttons[b.id.slice(4)] = b
  function show(id, visible, label) {
    const b = buttons[id]
    if (b.hidden === !!visible) b.hidden = !visible
    if (visible && label && b.getAttribute('aria-label') !== label) {
      b.setAttribute('aria-label', label)
      b.lastElementChild.textContent = label
    }
  }
  function steer(x, y) {
    const d = Math.hypot(x, y)
    const tilt = Math.min(1, d / radius)
    const scale = d ? Math.max(0, (tilt - 0.13) / 0.87) / d : 0
    axis.x = x * scale
    axis.y = y * scale
    const r = Math.min(1, radius / (d || 1))
    knob.style.transform = 'translate(' + x * r + 'px,' + y * r + 'px)'
  }
  function end(id, cancel) {
    const f = fingers.get(id)
    if (!f) return
    fingers.delete(id)
    if (id === stickId) {
      steer(0,0)
      stickId = undefined
      stick.classList.remove('pressed')
    } else if (id === lookId) lookId = undefined
    else if (f.button) {
      f.button.classList.remove('pressed')
      release(f.code, cancel)
    }
  }
  function reset() {
    for (const id of fingers.keys()) end(id, true)
  }
  // A pointer press can replace the HUD with a menu before the finger lifts.
  // Cancel native touch-to-click synthesis so the newly exposed Buy, Resume
  // or Leave button cannot receive a second action from that same finger.
  for (const name of ['touchstart', 'touchend'])
    root.addEventListener(name, e => { if (e.cancelable) e.preventDefault() }, { passive:false })
  root.addEventListener('pointerdown', e => {
    if (e.button !== 0 || root.hidden) return
    e.preventDefault()
    const b = e.target.closest('button')
    const f = { x:e.clientX, y:e.clientY, button:b, code:b?.dataset.code }
    if (b) {
      if (b.classList.contains('pressed')) return
      b.classList.add('pressed')
    } else if (stick.contains(e.target)) {
      if (stickId != null) return
      stickId = e.pointerId
      stick.classList.add('pressed')
      const rect = ring.getBoundingClientRect()
      radius = rect.width * .38
      f.x = rect.left + rect.width / 2
      f.y = rect.top + rect.height / 2
      steer(e.clientX - f.x, e.clientY - f.y)
    } else {
      if (lookId != null) return
      lookId = e.pointerId
    }
    root.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, f)
    if (b) {
      press(f.code)
      if (b === buttons.left || b === buttons.right) {
        press('KeyE')
        release('KeyE')
      }
    }
  })
  root.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId)
    if (!f) return
    const dx = e.clientX - f.x, dy = e.clientY - f.y
    if (e.pointerId === stickId) return steer(dx, dy)
    f.x = e.clientX
    f.y = e.clientY
    if (e.pointerId === lookId || f.code === 'KeyQ' || f.code === 'KeyE') {
      const speed = Math.min(4, 1600 / Math.min(innerHeight, innerWidth))
      drag(dx * speed, dy * speed, f.code === 'KeyE')
    }
  })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'])
    root.addEventListener(name, e => end(e.pointerId, name !== 'pointerup'))
  window.addEventListener('blur', reset)
  window.addEventListener('resize', reset)
  document.addEventListener('visibilitychange', reset)

  // Only the controls for the current scene can take a touch. In particular,
  // held fingers are released before the shop, a pause or a film takes over.
  function sync({active, story, finalRun, plant, tool, state:s, action, crew, aiming, home, garage}) {
    const mode = finalRun?.mode
    const scene = crew.dialog ? '' : mode
      ? finalRun.progress.paused ? '' : mode === 'renew' || mode === 'credits' ? 'film' : mode === 'desk' ? 'desk' : 'run'
      : story?.playing ? story.paused ? '' : 'intro'
      : active && !$('hud').hidden && !plant.ended ? 'street' : ''
    if (scene !== screen) {
      reset()
      screen = scene
      root.hidden = !scene
      root.dataset.scene = scene
    }
    if (!scene) return
    const street = scene === 'street', run = scene === 'run', desk = scene === 'desk'
    const busy = tool.working || plant.busy
    const car = plant.driving
    const free = street && !busy
    const face = free && !aiming
    const transfer = plant.transfer
    const job = tool.working || plant.operating
    const question = desk ? finalRun.progress.question : -1
    const choosing = question === 1 || question === 2
    const full = action === 'scoop' && s.load >= capacity(s)
    const stomp = action === 'vat' && !canTip(s,action)
    const aimOnly = !action || action === 'transport' || full || stomp ||
      (free && plant.cue(action)?.[2] === false)
    const useful = job || s.buried || car || !aimOnly
    const label = car ? plant.operator === 'loader' ? 'Tip' : 'Spread'
      : s.buried ? 'Dig' : job ? 'Hold' : aimOnly ? 'Use'
      : canTip(s,action) && !['shop','garage'].includes(action) ? 'Tip' : labels[action] || 'Hold'
    const steerable = run || (street && (!busy || car))
    if (stick.hidden === steerable) stick.hidden = !steerable
    if ($('pad-look').hidden === (street || run)) $('pad-look').hidden = !(street || run)
    show('pause', true)
    show('aim', free)
    show('garage', face && garage)
    show('home', face && home)
    show('pass', face && crew.canPass)
    show('wave', face && crew.live)
    show('use', street && !aiming, label)
    buttons.use.classList.toggle('ready', !!useful)
    show('jump', run || (face && !s.buried))
    buttons.jump.classList.toggle('stomp', street && stomp)
    show('skip', scene === 'film')
    show('exit', street && !transfer && (busy || aiming || (!s.lastHand && (s.hands || s.cups || (s.cargo && !s.parked)))),
      car ? 'Park' : busy ? 'Exit' : s.cups || s.cargo ? 'Drop' : 'Throw')
    show('motor', street && !transfer && powered(s,action), s.motorOn ? 'Auto on' : 'Auto off')
    show('fill', street && !transfer && !car && !tool.working && plant.canCollect && action !== 'fill', s.drink ? 'Fill' : 'Take back')
    if (desk && question < 3) {
      // Invisible tap targets track the physical controls, even across rotation.
      const points = finalRun.deskTargets()
      const spacing = (points.right.x - points.left.x) * innerWidth / 2
      for (const id of choosing ? ['left','right'] : ['stop']) {
        const style = buttons[id].style
        style.left = Math.round((points[id].x + 1) * innerWidth / 2) + 'px'
        style.top = Math.round((1 - points[id].y) * innerHeight / 2) + 'px'
        style.width = Math.round(spacing * (choosing ? .96 : .54)) + 'px'
        style.height = Math.max(50, Math.round(spacing * .31)) + 'px'
      }
    }
    show('stop', desk && question === 0)
    show('left', choosing, question === 1 ? 'Yes, cancel' : 'Take deal')
    show('right', choosing, question === 1 ? 'Go back' : 'NO!')
  }
  return { sync, reset, axis }
}
