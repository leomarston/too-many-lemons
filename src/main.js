import { touchDevice, touchControls, touchWords } from './touch.js'
import { awards, relevant, awardText } from './stand.js'
import { lawnDetail } from './meadow.js'
import { restoreGraphics, graphicsRatio, configureShadows } from './graphics.js'
import { transfers } from './save-file.js'
import { reportProgress } from './analytics.js'
import {teamwork} from './coop/live.js'
import {reclaim} from './coop/trades.js'
import { streetRenderer } from './daylight.js'
import { neighborhood } from './neighbors.js'
import { pickupLean } from './pickupLean.js'
import { workView } from './stationView.js'
import { menus } from './menus.js'
import { titleScene } from './title.js'
import { wardrobe, closet } from './wardrobe.js'
import { finale } from './finale.js'
import { makeIntro } from './intro.js'
import { works } from './works.js'
import { showroom } from './catalogue.js'
import { prepare, has, catalogue, capacity, toServe, powered, total } from './progression.js'
import { garage, door, bench } from './workshop.js'
import { playSlots } from './playSlots.js'
import { machineCenter } from './cabinet.js'
import { cabinet, recordSales } from './home.js'
import { migrateHouse, setback, inBay, inside, floorAt, frontDoor, restoreDriveway } from './floor.js'
import {
  T,
  V,
  PI,
  TAU,
  clamp,
  damp,
  scene,
  camera,
  still,
  bake,
  blocks,
  table,
  stand,
  basket,
} from './core.js'
import { world, sky, sun, breeze } from './world.js'
import { hill, hillside, nearHill, updateCounter, bites, height } from './hill.js'
import { props } from './props.js'
import { launcher } from './throw.js'
import { hands } from './hands.js'
import {
  initPhysics,
  warmFruit,
  step,
  findPick,
  remove,
  spawn,
  trackFruit,
  takeFruit,
  pluck,
  savedDrops,
  loose,
} from './physics.js'
import { audioOn, fx, footsteps, ambience, mute, silence, soundtrack } from './sound.js'
import { launchRoom } from './coop/link.js'
async function startStreet() {
const $ = (id) => document.getElementById(id),
  url = new URLSearchParams(location.search),
  debug = false
const namespace = document.querySelector('meta[name="cast-demo"]') ? 'lemons-cast' : 'billion-lemons'
const saveKey = namespace + ':street-1',
  optionKey = namespace + ':options-1'
// Show progress before expensive work. Yield between synchronous stages so the
// browser can paint, without waiting for animation frames in a background tab.
function loading(percent) {
  const bar = $('loadProgress')
  bar.style.setProperty('--loaded', percent + '%')
  bar.setAttribute('aria-valuenow', percent)
  if (percent < 100 && !document.hidden) return new Promise(resolve => setTimeout(resolve, 0))
}
function revealMenu() {
  loading(100)
  // Carry the same artwork into the live scene, even when the title stack
  // reflows for a narrow viewport or a returning player.
  const logo = $('logo')
  const from = logo.getBoundingClientRect()
  $('titleStack').prepend(logo)
  setScreen('menu')
  if ($('wait').classList.contains('still')) return
  const to = logo.getBoundingClientRect()
  if (!to.width || !from.width) return
  const x = from.left - to.left + (from.width - to.width) / 2
  const y = from.top - to.top + (from.height - to.height) / 2
  logo.animate([
    { transform: `translate(${x}px, ${y}px) rotate(-5deg) scale(${from.width / to.width})` },
    { transform: 'rotate(-5deg)' },
  ], { duration: 460, easing: 'cubic-bezier(.22,.92,.32,1.04)' })
  for (const controls of $('menu').querySelectorAll('.choices, .tools, .reels'))
    controls.animate([{ opacity: 0 }, { opacity: 1 }], 290)
}
let savedOK = true, importing=false
function load(k) {
  try {
    return JSON.parse(localStorage.getItem(k)) || {}
  } catch {
    return {}
  }
}
const demo = false
await loading(12)
const roomCode = await launchRoom()
const previous = roomCode ? {} : demo ? { state: { sold: 1e9, finished: true, tier: 19, wallet: 0 } } : load(saveKey),
  lean = pickupLean(),
  opt = {
    pickupLean: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume: 100,
    music: 65,
    motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
    muted: false,
    speed: 13,
    quality: touchDevice ? 'Low' : 'High',
    ...load(optionKey),
  }
restoreGraphics(opt)
$('wait').classList.toggle('still', !opt.motion || matchMedia('(prefers-reduced-motion: reduce)').matches)
// Ignore retired preview settings in older profiles, keeping other preferences.
delete opt.citrus
delete opt.citrusDefault
migrateHouse(previous)
const state = {
  doorOpen: false,
  workshopVersion: 1,
  stored: 0,
  sold: 0,
  hands: 0,
  cups: 0,
  plucked: 0,
  ...previous.state,
}
// Saves from before the wallet used lifetime sales as the balance.
state.wallet ??= state.sold
prepare(state)
delete opt.roomStyle
if(previous.workers){
 state.intake??=0
 state.drink??=0
 for(const bag of previous.workers)reclaim(state,bag)
}
const crew=teamwork({state,opt,debug,demo,code:roomCode,refresh,save,start:()=>start(true),pause,
 context:()=>({plant,tool,pos,vel,yaw,pitch,active,grounded,game,guests,shop,final:finalRun,
 busy:!!(tool.working||tool.reaching||plant.busy||sellDelay>0||shop.open||casino.open||dresser.open||launcherTool.aiming)})})
let front,
  guests,
  showcase,
  casino,
  dresser,
  bay,
  plant,
  shop,
  garageGuide = false
let active = false,
  started = false,
  locked = false,
  unlocked = false,
  since = 0,
  moveTime = 0,
  last = 0,
  held = false,
  mouse = false,
  turn = 0,
  impulse = 0,
  reach = null,
  action = '',
  hudMode = null,
  sellDelay = 0,
  steps = 0,
  bob = 0,
  land = 0,
  settingsDirty = false
const keys = new Set(),
  base = V(3.83, 0, 19.85),
  pos = base.clone(),
  vel = V()
let launcherTool,
  stock,
  arrival = 5,
  shotToast = 0,
  faceTime = 0,
  faceTarget = null
let yaw = -0.036,
  pitch = 0.089,
  grounded = true,
  game,
  renderer,
  tool
const view = workView(state)
function save() {
  if (!started || demo) return
  if(importing)return
  if(roomCode)return
  try {
    localStorage.setItem(
      saveKey,
      JSON.stringify({ state, workers:crew.live?crew.saveBags():undefined, bites, loose: savedDrops(), pose: [...pos.toArray(), yaw, pitch] }),
    )
    savedOK = true
  } catch {
    savedOK = false
  }
}
function refresh(event, kind, amount, spot) {
  crew.commit(event,kind,amount,spot)
  if (event === 'sale' && kind) guests.collect(state.sold - game.lastSold, true)
  if (event === 'sale'&&!crew.guest) plant?.settleSales()
  if (!demo && state.sold === total && game?.lastSold < total && (event === 'sale' || event === 'network'))
    reportProgress(state, crew, window.patch)
  // Offer directions once, without turning the camera or interrupting a sale.
  if (
    !state.tier &&
    !state.workshopSeen &&
    state.wallet >= catalogue[0].cost &&
    !state.hands &&
    !state.cups
  ) {
    state.workshopSeen = true
    garageGuide = true
  }
  // Sales (including the host's updates) only announce actual improvements.
  if (started && (event === 'sale' || event === 'network') && state.sold > game.lastSold && state.sold < total-1) {
    const earned = awards.findLast(a=>a.at>game.lastSold && a.at<=state.sold && relevant(state,a))
    if (earned) {
      plant.say(earned.name + '  ·  ' + awardText(state, earned))
      fx('chip')
    }
  }
  if(event==='network')game.lastSold=state.sold
  if(shop?.open && event==='sale')shop.sync()
  recordSales(state.sold)
  $('cash').textContent = state.wallet.toLocaleString()
  const n = state.cups + state.hands
  $('count').hidden = !n
  $('count').textContent = state.cups && state.hands
    ? '1 lemon · 1 cup'
    : n + ' / 2 ' + (state.cups ? 'cups' : 'lemons')
  plant.updateStock()
  updateCounter(toServe(state))
  if (event === 'sale') {
    let e = $('cashpop')
    e.textContent = '+$' + (state.sold - game.lastSold)
    game.lastSold = state.sold
    e.classList.remove('go')
    void e.offsetWidth
    e.classList.add('go')
  }
  save()
}
function options(graphicsChanged = false) {
  if (graphicsChanged) {
    configureShadows(sun, opt.graphics)
    resize()
  }
  front?.sync()
  mute(opt.muted, opt.volume / 100, opt.music / 100)
  settingsDirty = true
  try {
    if (!demo) localStorage.setItem(optionKey, JSON.stringify(opt))
  } catch {}
}
function resize() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight)
  const ratio = graphicsRatio(w,h,touchDevice ? Math.min(2.25, devicePixelRatio) : devicePixelRatio,opt.graphics.scale)
  const canvas = renderer.domElement
  if (renderer.getPixelRatio() !== ratio || canvas.style.width !== w + 'px' || canvas.style.height !== h + 'px') {
    renderer.setDrawingBufferSize(w,h,ratio)
    canvas.style.width = w + 'px'
    canvas.style.height = h + 'px'
  }
  $('renderSize').textContent = canvas.width + ' × ' + canvas.height
  camera.aspect = w / h
  camera.updateProjectionMatrix()
}
function look(x, y) {
  if (Math.abs(x) + Math.abs(y) > 2) faceTime = 0
  if (plant.busy) {
    plant.drag(Math.hypot(x, y))
    return
  }
  if (tool.working) {
    tool.drag(Math.hypot(x, y))
    return
  }
  const s = opt.speed * 0.000151
  yaw -= x * s
  pitch = clamp(pitch - y * s, -1.48, 1.39)
  turn = clamp(turn + x, -108, 108)
}
function setScreen(type) {
  touch?.reset()
  dresser?.show(type === 'hud')
  if (type === 'hud' && dresser?.open) type = 'wardrobe'
  shop?.show(type === 'hud')
  casino?.show(type === 'hud')
  if (type === 'hud' && shop?.open) type = 'shop'
  if (type === 'hud' && casino?.open) type = 'playSlots'
  for (let id of ['hud', 'menu', 'pause', 'wait']) $(id).hidden = id !== type
}
// Keep the opening outside the simulation. No autosave, production,
// movement or time-limited tutorial prompts run until control is handed over.
let story, finalRun, restoreStreet, touch
function beginFinale(replay = false) {
  if (finalRun?.running) return
  keys.clear()
  held = mouse = false
  setScreen('finale')
  audioOn()
  soundtrack('film')
  finalRun ??= finale({
    renderer,
    crew,
    stick: touch?.axis,
    lock: lockMouse,
    exit: crew.exit,
    save(checkpoint) {
      if (state.celebrated) return
      state.dispatch = checkpoint
      save()
    },
    won(result) {
      if (!demo && !replay && reportProgress(state, crew, window.patch, result)) save()
    },
    done(result) {
      restoreStreet()
      active = true
      if (!state.celebrated) {
        state.celebrated = true
        state.dispatch = null
        state.finalRun = result
        save()
      }
      plant.ending(demo, result)
      soundtrack('street')
    },
  })
  guests.root.visible = false
  restoreStreet = plant.clearStreet()
  if (demo && replay && !locked) lockMouse()
  finalRun.start(replay ? null : state.dispatch, demo && replay)
  last = performance.now()
}
const firstRun = !previous.state && (!debug || url.has('intro'))
function watch(replay) {
  if (active || story?.playing) return
  audioOn()
  soundtrack('film')
  showcase.hide(false)
  setScreen('film')
  story ??= makeIntro()
  story.begin(replay)
  last = performance.now()
  if (!replay) lockMouse()
}
function leaveFilm() {
  if (!story?.playing) return
  const replay = story.preview
  story.finish()
  settingsDirty = true
  if (replay) {
    setScreen('menu')
    silence(false)
    soundtrack('menu')
  } else {
    camera.position.set(3.83, 1.59, 19.85)
    camera.rotation.set(0.089, -0.036, 0, 'YXZ')
    start(true)
    save()
  }
}
function filmPause(value) {
  if (!story?.playing || story.paused === value) return
  story.pause(value)
  silence(value)
  if (value && document.pointerLockElement) document.exitPointerLock()
  if (!value && !story.preview) lockMouse()
  last = performance.now()
}
function pause() {
  if (finalRun?.running) return finalRun.pause()
  if (story?.playing) {
    filmPause(true)
    return
  }
  if (!active || plant.ended) return
  active = false
  launcherTool.cancel()
  keys.clear()
  mouse = held = false
  save()
  silence(true)
  front.report(savedOK)
  if(crew.guest)$('saveInfo').textContent='The host saves this street'
  setScreen('pause')
  if (document.pointerLockElement) document.exitPointerLock()
}
function start(afterFilm = false) {
  if (finalRun?.running) return
  if (active || story?.playing) return
  if (!afterFilm && !started && firstRun) return watch(false)
  if (!started) showcase.hide(true)
  if(!started&&crew.guest){pos.set(5.3,0.065,16.7);yaw=-.4;pitch=-.04}
  if (!started && previous.pose) {
    let [x, y, z, a, b] = previous.pose
    pos.set(restoreDriveway(x, z), y, z)
    // Move old saves safely out of the new cabinet on the kitchen side.
    if (Math.abs(pos.x - closet.x) < 0.91 && z > 11.4 && z < 12.3) pos.z = 11.36
    for (const v of [state.loader, state.roller]) if (v && dist(v) < 0.32) pos.x += 1.94
    yaw = a
    pitch = b
  }
  started = active = true
  if (previous.state?.spin && !state.spin) save()
  unlocked = false
  setScreen('hud')
  audioOn()
  last = performance.now()
  if (!casino.open && !dresser.open && !shop.open && !locked) {
    if (afterFilm && !crew.live) unlocked = true
    else lockMouse()
  }
}
function lockMouse() {
  if (touchDevice) return
  const el = renderer.domElement
  try {
    if (!el.requestPointerLock) unlocked = true
    else el.requestPointerLock()?.catch(() => (unlocked = true))
  } catch {
    unlocked = true
  }
}
function input() {
  $('play').onclick = $('resume').onclick = () => start()
  $('replayFinal').onclick = () => {
    if (!started) start()
    beginFinale(true)
  }
  $('replay').onclick = () => watch(true)
  $('skipPaused').onclick = $('skipFilm').onclick = () => {
    if (story?.paused && !story.preview) lockMouse()
    leaveFilm()
  }
  $('resumeFilm').onclick = () => filmPause(false)
  $('home').onclick = () => location.reload()
  $('speed').oninput = (e) => {
    opt.speed = +e.target.value
    options()
  }
  $('erase').onclick = () => {
    started = false
    try {
      if (!demo&&!roomCode&&!crew.live) localStorage.removeItem(saveKey)
    } catch {}
    location.reload()
  }
  document.addEventListener('pointerlockchange', () => {
    const was = locked
    locked = !!document.pointerLockElement
    if (was && !locked && !casino.open && !dresser.open && !shop.open && !plant.ended) pause()
  })
  document.addEventListener('pointerlockerror', () => (unlocked = true))
  window.addEventListener('blur', pause)
  window.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('resize', resize)
  window.addEventListener('contextmenu', (e) => e.preventDefault())
  window.addEventListener('keydown', (e) => {
    if (e.repeat||crew.dialog) return
    if (
      (story?.paused || finalRun?.progress.paused) &&
      ['ArrowUp', 'ArrowDown', 'Enter', 'Space'].includes(e.code)
    ) {
      front.key(e, story?.paused ? $('filmPause') : $('finalPause'))
      return
    }
    if (finalRun?.running) {
      if (e.code === 'KeyM') {
        opt.muted = !opt.muted
        options()
      } else {
        e.preventDefault()
        finalRun.key(e.code)
      }
      return
    }
    if (story?.playing) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault()
        if (story.paused) filmPause(false)
        else leaveFilm()
      }
      if (e.code === 'KeyP' || e.code === 'Escape') filmPause(!story.paused)
      if (e.code === 'KeyM') {
        opt.muted = !opt.muted
        options()
      }
      return
    }
    if (!active) {
      front.key(e)
      return
    }
    if (plant.ended) return
    if (dresser.open) {
      if (e.code === 'KeyP') pause()
      else if (dresser.key(e.code)) e.preventDefault()
      return
    }
    if (shop.open) {
      if (e.code === 'KeyQ' || e.code === 'Escape') {
        e.preventDefault()
        shop.exit()
      } else if (e.code === 'KeyP') pause()
      return
    }
    if (casino.open) {
      if (e.code === 'KeyQ' || e.code === 'Escape') {
        e.preventDefault()
        casino.exit()
      }
      if (e.code === 'KeyP') pause()
      if (casino.key(e.code)) e.preventDefault()
      if (e.code === 'KeyM') {
        opt.muted = !opt.muted
        options()
      }
      return
    }
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault()
    streetKey(e.code)
  })
  window.addEventListener('keyup', (e) => releaseKey(e.code))
  window.addEventListener('mousemove', (e) => {
    if (finalRun?.running) {
      if (locked || mouse) finalRun.look(e.movementX, e.movementY, opt.speed * 0.000151)
      return
    }
    if (active && !casino.open && !dresser.open && !shop.open && (locked || (unlocked && mouse)))
      look(e.movementX, e.movementY)
  })
  renderer.domElement.addEventListener('mousedown', (e) => {
    if (finalRun?.running) {
      if (e.button === 0 && !finalRun.progress.paused) {
        mouse = true
        if (finalRun.mode === 'desk') finalRun.key('KeyE')
        if (finalRun.mode === 'ready') finalRun.key('Enter')
      }
      return
    }
    if (!active || dresser.open || shop.open || casino.open || plant.ended) return
    if (e.button === 0) {
      mouse = true
      act()
    } else if (e.button === 2) readyThrow()
  })
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse = false
    if (e.button === 2) toss()
  })
}
function streetKey(code) {
  if(crew.live&&code==='KeyX')return crew.carry()
  if(crew.live&&code==='KeyB')return crew.wave()
  keys.add(code)
  if (code === 'Escape' || code === 'KeyP') pause()
  if (code === 'KeyM') {
    opt.muted = !opt.muted
    options()
  }
  if (code === 'KeyT' && !tool.working && !launcherTool.aiming) {
    aim()
    plant.toggleMotor(action)
  }
  if (code === 'KeyE') {
    held = true
    act()
  }
  if (
    code === 'KeyR' &&
    !tool.reaching &&
    !tool.working &&
    !launcherTool.aiming &&
    sellDelay <= 0 &&
    crew.reserve('fill') && plant.fill()
  ) {
    vel.set(0, 0, 0)
    faceTime = 0
  }
  if (code === 'KeyG' && !plant.busy && !tool.working) {
    faceTime = 0.46
    garageGuide = true
    faceTarget = bay.open && inBay(pos) ? bench : door
  }
  if (code === 'KeyF' && !tool.working && !plant.busy) {
    garageGuide = false
    faceTime = 0.39
    faceTarget = inside(pos)
      ? frontDoor
      : inBay(pos) && !launcherTool.aiming
        ? door
        : launcherTool.aiming
          ? basket
          : plant.target() || stand
  }
  if (code === 'KeyH' && !plant.busy && !tool.working && !launcherTool.aiming) {
    faceTime = 0.39
    garageGuide = false
    faceTarget = frontDoor
  }
  if (code === 'KeyQ') readyThrow()
  if (code === 'Space' && !plant.busy && !tool.working && grounded) {
    vel.y = 5.85
    grounded = false
    fx('hop')
  }
}
function releaseKey(code, cancelled = false) {
  finalRun?.release(code)
  const pressed = keys.delete(code)
  if (code === 'KeyE') held = false
  if (code === 'KeyQ' && pressed && !casino.open) {
    if (cancelled) launcherTool.cancel()
    else toss()
  }
}
function touchKey(code) {
  if (crew.dialog) return
  if (code === 'KeyP') return pause()
  if (finalRun?.running) return finalRun.key(code)
  if (active && !$('hud').hidden && !plant.ended) streetKey(code)
}
function touchDrag(dx, dy, onAction) {
  if (finalRun?.running) finalRun.look(dx, dy, opt.speed * 0.000151)
  else if (active && !$('hud').hidden && (!onAction || plant.busy || tool.working)) look(dx, dy)
}
function dist(o) {
  return Math.hypot(pos.x - o.x, pos.z - o.z)
}
function aim() {
  reach = null
  action = ''
  if (tool.working || tool.focus > 0.52 || sellDelay > 0) return
  if (plant.busy) {
    action = plant.aim(yaw, pitch)
    return
  }
  if (inside(pos) && pos.z < 11.96 && dist(closet) < 2.5 && !launcherTool.aiming) {
    const facing = -Math.sin(yaw) * (closet.x - pos.x) - Math.cos(yaw) * (closet.z - pos.z)
    if (facing > 0.7 * dist(closet) && pitch < 0.58) {
      action = 'wardrobe'
      return
    }
  }
  if (inside(pos) && pos.z > 12.65 && dist(machineCenter) < 2.68 && !launcherTool.aiming) {
    const dx = machineCenter.x - pos.x,
      dz = machineCenter.z - pos.z
    if (-Math.sin(yaw) * dx - Math.cos(yaw) * dz > dist(machineCenter) * 0.53 && pitch < 0.49) {
      action = 'playSlots'
      return
    }
  }
  if (!launcherTool.aiming && pos.z > 6.52 && pos.z < 12.19) {
    if (
      Math.abs(pos.x - door.x) < 2.4 &&
      (((!bay.open || pos.x < door.x - 0.73) && (door.x - pos.x) * -Math.sin(yaw) > 0.14) ||
        (pos.x > 15.96 && (door.x - pos.x) * -Math.sin(yaw) > 0.4))
    ) {
      action = 'garage'
      return
    }
    if (bay.open && dist(bench) < 2.62 && -Math.sin(yaw) > 0.25) {
      action = 'shop'
      return
    }
  }
  if(state.waiting && !state.cups && !state.hands && !state.cargo && dist(stand)<2.45){action='waiting';return}
  if (state.cups && dist(stand) < 2.45) {
    action = 'sell'
    return
  }
  if (!launcherTool.aiming && (action = plant.aim(yaw, pitch))) return
  if ((state.hands || (state.stored && !state.cups)) && dist(table) < 2.43) {
    action = 'cut'
    return
  }
  if (state.cups + state.hands >= 2) return
  reach = findPick(pos)
  if (reach) {
    if (!reach.f?.owned && plant.supply() <= 1) return
    action = has(state, 'pail') && !state.hands && !state.cups ? 'scoop' : 'take'
  }
}
function act() {
  if (tool.reaching) return
  if (launcherTool.aiming) return
  if (tool.working) {
    impulse = 0.175
    tool.drag(34)
    return
  }
  aim()
  if(!crew.reserve(action))return
  if(action==='waiting'){state.waiting--;state.cups++;refresh('waiting');return}
  if(crew.guest&&action==='playSlots'){plant.say('Only the host can spend shared cash here');return}
  if (action === 'garage') {
    if (!bay.toggle(pos)) plant.say('Step clear of the door')
    garageGuide = state.doorOpen
    refresh('garage',state.doorOpen)
    return
  }
  if (action === 'shop') {
    state.workshopSeen = true
    keys.clear()
    mouse = held = false
    garageGuide = false
    impulse = faceTime = 0
    vel.set(0, 0, 0)
    shop.enter()
    setScreen('hud')
    save()
    return
  }
  if (action === 'last') {
    const position = V(0.65, 0.157, -7.76)
    if (opt.pickupLean) lean.reach(camera, position)
    tool.reachFor(
      () => position,
      () => {
        if(plant.supply()!==1)return null
        state.lastHand = true
        state.hands = 1
        refresh('last')
        return { position, size: 1, rotation: new T.Quaternion() }
      },
    )
    return
  }
  if (plant.activate(action, reach)) {
    if (plant.busy) {
      vel.set(0, 0, 0)
      faceTime = 0
    }
    return
  }
  if (action === 'playSlots' || action === 'wardrobe') {
    keys.clear()
    mouse = held = false
    impulse = faceTime = 0
    vel.set(0, 0, 0)
    if (action === 'wardrobe') dresser.enter()
    else casino.enter()
    setScreen('hud')
    save()
    return
  }
  if (action === 'cut') {
    let qty = Math.min(2 - state.hands - state.cups, state.stored)
    state.stored -= qty
    state.hands += qty
    refresh(qty?'stock':null,qty)
    faceTime = 0
    tool.start()
    vel.set(0, 0, 0)
    return
  }
  if (action === 'sell') {
    faceTime = 0
    vel.set(0, 0, 0)
    tool.sell()
    sellDelay = 1.13
    return
  }
  if (action !== 'take') return
  garageGuide = false
  // Keep the real body, shadow and pile support until the fingers close.
  const target = reach,
    track = trackFruit(target)
  if (!track) return
  if (opt.pickupLean) lean.reach(camera, track())
  tool.reachFor(track, () => {
    if(!target.f?.owned&&plant.supply()<=1)return null
    if(!target.f?.owned&&!crew.canPick(target.pos))return null
    const sample = takeFruit(target)
    if (!sample) return null
    if (!target.f) state.plucked++
    state.hands++
    refresh('take',target.f?.netId||0,1,sample.position)
    return sample
  })
}
function readyThrow() {
  if (tool.reaching) return
  if (sellDelay > 0 || plant.stop()) return
  if (!tool.working && grounded && plant.setDown(yaw)) return
  if (state.lastHand && !tool.working) return
  if (tool.working) {
    tool.stop()
    return
  }
  if (!state.hands || tool.focus > 0.16) return
  launcherTool.begin()
  launcherTool.aimAt(0, vel, state.stored >= 6)
}
function toss() {
  if (!active || !launcherTool.aiming) return
  launcherTool.aimAt(0, vel, state.stored >= 6)
  if (launcherTool.fire()) {
    state.hands--
    const body=loose.at(-1).body
    refresh('throw',body.translation(),body.linvel())
  }
}
function catchFruit(f) {
  if (crew.guest||state.stored >= 6) return false
  remove(f)
  state.stored++
  arrival = 0
  shotToast = 1.7
  fx('catch')
  refresh()
  return true
}
function move(dt) {
  const key = (k) => Number(keys.has(k)),
    turning = key('ArrowLeft') - key('ArrowRight')
  yaw += turning * dt * 2.49
  pitch = clamp(pitch + (key('ArrowUp') - key('ArrowDown')) * 1.74 * dt, -1.48, 1.39)
  if (faceTime > 0 && faceTarget) {
    const dx = faceTarget.x - pos.x,
      dz = faceTarget.z - pos.z
    const want = Math.atan2(-dx, -dz),
      k = Math.min(1, dt * 14)
    yaw += Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)) * k
    pitch = damp(
      pitch,
      Math.atan2((faceTarget.y ?? 1.02) - pos.y - 1.52, Math.max(0.45, Math.hypot(dx, dz))),
      14,
      dt,
    )
    faceTime -= dt
  }
  const stick = touch?.axis
  const x = key('KeyD') - key('KeyA') + (stick?.x || 0),
    z = key('KeyS') - key('KeyW') + (stick?.y || 0),
    len = Math.max(1, Math.hypot(x, z))
  const speed = state.buried ? 0 : ((key('ShiftLeft') || key('ShiftRight') || (stick && Math.hypot(stick.x, stick.y) > 0.8) ? 7.24 : 4.42) * plant.speed) / len
  const accel = grounded ? 15 : 5.65
  vel.x = damp(vel.x, (Math.cos(yaw) * x + Math.sin(yaw) * z) * speed, accel, dt)
  vel.z = damp(vel.z, (-Math.sin(yaw) * x + Math.cos(yaw) * z) * speed, accel, dt)
  const oldY = pos.y
  pos.x = clamp(pos.x + vel.x * dt, -19.5, pos.z > 5.85 && pos.z < 18.25 ? 25.25 + setback : 19.5)
  pos.z = clamp(pos.z + vel.z * dt, -17.4, 44)
  for (let { x, z, w, d, h, b, disabled } of blocks) {
    if (disabled) continue
    const counter = x === stand.x && z === stand.z
    if ((!counter && pos.y >= h - 0.035) || pos.y + 1.64 < b) continue
    const dx = pos.x - x,
      dz = pos.z - z,
      px = w * 0.5 + 0.274 - Math.abs(dx),
      pz = d * 0.5 + 0.274 - Math.abs(dz)
    if (px > 0 && pz > 0) {
      if (px < pz) {
        pos.x += Math.sign(dx) * px
        vel.x = 0
      } else {
        pos.z += Math.sign(dz) * pz
        vel.z = 0
      }
    }
  }
  let ground = Math.max(height(pos.x, pos.z) + 0.064, floorAt(pos))
  for (let o of blocks)
    if (
      !o.disabled &&
      !(o.x === stand.x && o.z === stand.z) &&
      pos.y >= o.h - 0.035 &&
      Math.abs(pos.x - o.x) < o.w * 0.5 + 0.2 &&
      Math.abs(pos.z - o.z) < o.d * 0.5 + 0.2
    )
      ground = Math.max(ground, o.h)
  vel.y -= 16.5 * dt
  pos.y += vel.y * dt
  if (floorAt(pos) > 0.1 || inBay(pos)) {
    const headroom =
      Math.abs(pos.x - frontDoor.x) < 0.4 && pos.z < 14.7
        ? 0.95
        : inBay(pos) || pos.x < 17.65 + setback
          ? 1.03
          : Math.abs(pos.z - 12.4) < 0.32
            ? 0.98
            : 1.4
    if (pos.y > headroom && ground <= headroom) {
      pos.y = headroom
      vel.y = Math.min(vel.y, 0)
    }
  }
  // Keep the eye below the valance even when jumping toward a post.
  if (Math.abs(pos.x - stand.x) < 1.28 && Math.abs(pos.z - stand.z) < 1.61) {
    const clearance = 0.348
    if (pos.y > clearance) {
      pos.y = clearance
      vel.y = Math.min(vel.y, 0)
    }
  }
  if (pos.y <= ground || (grounded && pos.y - ground < 0.24)) {
    if (!grounded && vel.y < -2.5) {
      land = 0.097
      footsteps(pos.x, pos.z, height(pos.x, pos.z), 1.5)
      if (ground > 0.175 && height(pos.x, pos.z) > 0.15) {
        const p = V(pos.x, ground, pos.z - 0.46)
        pluck(p, false)
        save()
      }
    }
    pos.y = ground
    vel.y = 0
    grounded = true
  } else grounded = false
  const moving = grounded ? Math.hypot(vel.x, vel.z) : 0
  bob += moving * dt * 2.07
  if (Math.floor(bob / PI) > steps) {
    footsteps(pos.x, pos.z, height(pos.x, pos.z), moving > 5 ? 1.1 : 0.84)
    steps = Math.floor(bob / PI)
  }
  land = damp(land, 0, 12, dt)
  turn = damp(turn, 0, 13, dt)
  return moving / 6.4
}
function updateCamera(moving, dt) {
  const key = tool.working ? 'board' : sellDelay > 0 ? 'counter' : plant.viewpoint
  const pose = view.frame(key, dt, pos, yaw, pitch)
  yaw = pose.yaw
  pitch = pose.pitch
  camera.position.copy(pose.eye)
  camera.position.y += 0.027 * Math.sin(bob) * moving - land + tool.shake * 0.44
  camera.rotation.set(
    pose.tilt + 0.0024 * Math.cos(bob) * moving,
    pose.angle,
    -0.0023 * moving * Math.sin(bob * 0.5),
    'YXZ',
  )
  if (opt.pickupLean) lean.apply(camera, dt, moving, key || !grounded || launcherTool.aiming)
  else lean.reset()
  const goal = 63 + moving * 1.64 + (touchDevice ? clamp((1 - camera.aspect) * 54, 0, 36) : 0)
  if (Math.abs(camera.fov - goal) > 0.014) {
    camera.fov = goal
    camera.updateProjectionMatrix()
  }
  camera.updateMatrixWorld()
}
function guide(name, o, h) {
  const delta = V(o.x - camera.position.x, 0, o.z - camera.position.z),
    d = delta.length()
  const g = $('guide')
  g.classList.toggle('workshop-guide', o === door || o === bench)
  g.hidden = !name
  if (!name) return
  const diff = Math.atan2(
    Math.sin(Math.atan2(delta.x, -delta.z) + yaw),
    Math.cos(Math.atan2(delta.x, -delta.z) + yaw),
  )
  const project = V(o.x, h, o.z).project(camera)
  let x = project.x,
    y = project.y,
    ang = 0
  if (project.z > 1 || Math.abs(x) > 0.79) {
    x = Math.sign(diff || 1) * 0.8
    y = -0.045
    ang = -Math.sign(diff || 1) * 90
  } else if (y < -0.58 || y > 0.6) {
    ang = y > 0 ? 180 : 0
    y = clamp(y, -0.58, 0.6)
  }
  if (touch) {
    const margin = Math.min(.43, 168 / innerWidth)
    x = clamp(x, margin - 1, 1 - margin)
    if (Math.abs(x) > .44) y = Math.max(-.09, y)
  }
  g.style.left = 50 + 50 * x + '%'
  g.style.top = 50 - 50 * y + '%'
  $('arrow').style.transform = 'rotate(' + ang + 'deg)'
  const str = name + '  ·  ' + Math.max(1, Math.round(d)) + ' m'
  if ($('guideName').textContent !== str) $('guideName').textContent = str
}
function ui() {
  const work = tool.working,
    phase = tool.phase
  const closeUp =
    work ||
    !!plant.operating ||
    ['fill', 'transport', 'deliver', 'twist', 'lever', 'mill', 'retrieve', 'engine', 'giant'].includes(action)
  $('prompt').style.bottom = closeUp ? '4.8%' : '13.5%'
  // Keep the juice landing point and rising fill line clear.
  $('prompt').classList.toggle('at-board', closeUp)
  let message = '',
    extra = '',
    title = '',
    controls = '',
    destination = '',
    target,
    height
  const cue = plant.cue(action)
  if (cue && !work) {
    ;[message, extra] = cue
    controls = plant.busy ? '<span><kbd>Q</kbd> Step away</span>' : '<span><kbd>F</kbd> Face target</span>'
  } else if (work) {
    if (phase === 'cut') {
      message = 'Hold to <b>slice</b>'
      extra = 'Drag to cut faster'
    } else if (['ready', 'lift', 'squeeze'].includes(phase)) {
      message = 'Hold to <b>squeeze</b>'
      extra = tool.idx ? 'Second half' : 'First half  ·  Drag for speed'
    } else if (phase === 'pour') {
      message = 'Hold to lift & <b>pour</b>'
      extra = 'Fill the cup and carry it to the stand'
    }
    controls = '<span><kbd>Q</kbd> Step away</span>'
  } else {
    if (action === 'take') message = reach.f ? 'Grab lemon' : 'Pick a lemon'
    else if(action==='waiting')message='Collect a teammate’s cup'
    else if (action === 'sell')
      message = (state.lastHand ? 'Serve the last cup' : 'Serve lemonade') + '  ·  <b>$' + state.cups + '</b>'
    else if (action === 'garage') message = state.doorOpen ? 'Close workshop' : 'Open workshop'
    else if (action === 'shop') message = 'Browse upgrades'
    else if (action === 'wardrobe') message = 'Open wardrobe'
    else if (action === 'playSlots') message = 'Play Lucky Lemon'
    else if (action === 'cut') message = 'Use cutting board'
    if (state.cups) {
      if (action !== 'sell') {
        destination = 'Lemonade stand'
        target = stand
        height = 1.67
      }
    } else if (state.hands || state.stored) {
      if (action !== 'cut') {
        destination = state.stored ? 'Board • ' + state.stored + ' stored' : 'Cutting board'
        target = table
        height = 1.49
      }
    } else if (!message && sellDelay <= 0) {
      destination = 'Lemon hill'
      target = { x: 4.05, z: -8.3 }
      height = 1.22
    }
    if (state.hands && !state.cups) controls += '<span><kbd>Q</kbd> Hold to aim</span>'
    if (!action || state.hands || state.stored) controls += '<span><kbd>F</kbd> Face target</span>'
    if (since < 20 || unlocked) {
      controls +=
        '<span><kbd>WASD</kbd> Move</span><span><kbd>Shift</kbd> Sprint</span><span><kbd>Space</kbd> Jump</span>'
      if (unlocked) controls += '<span>Drag or arrows to look</span>'
    }
    if (state.hands === 1 && !state.cups && action === 'take') extra = 'One hand free'
    if (since < 5 && !state.hands && !state.cups && !state.sold) title = 'Turn every lemon into lemonade.'
  }
  if (inside(pos)) {
    controls = '<span><kbd>F</kbd> Face exit</span>'
    if (state.hands && !state.cups) controls += '<span><kbd>Q</kbd> Hold to aim</span>'
    title = destination = ''
  } else if (!work && !action && pos.x > 5 && pos.x < 15.6 && pos.z > 8 && pos.z < 17) {
    controls += '<span><kbd>H</kbd> Face home</span>'
  }
  if (sellDelay > 0) {
    controls = ''
    destination = ''
  }
  if (launcherTool.time > 0.18) {
    message = launcherTool.match ? 'Release to hit the <b>crate</b>' : 'Release to throw'
    if (launcherTool.blocked) message = 'Step back to throw'
    extra = inside(pos)
      ? ''
      : state.stored === 6
        ? 'Crate full'
        : launcherTool.match
          ? 'Throw lined up'
          : 'Aim at the red crate'
    title = ''
    destination = inside(pos) ? '' : 'Catch crate'
    target = basket
    height = 1.21
  }
  if (shotToast > 0 && state.stored) title = 'Nice throw!   ' + state.stored + ' / 6 in the crate'
  $('dot').hidden = plant.busy || work || tool.focus > 0.2 || sellDelay > 0
  if (
    !work &&
    !plant.busy &&
    !launcherTool.aiming &&
    !inside(pos) &&
    !inBay(pos) &&
    sellDelay <= 0 &&
    (state.tier || state.cups || state.parked || state.lastHand || state.finished || state.waiting || state.sold === total-1)
  ) {
    const g = plant.guide()
    destination = ''
    if (g && dist(g[1]) > (g[1] === state.parked ? 1.12 : 2.15)) {
      ;[destination, target, height] = g
    }
  }
  if (
    garageGuide &&
    !shop.open &&
    !work &&
    !plant.busy &&
    !launcherTool.aiming &&
    sellDelay <= 0 &&
    !inside(pos)
  ) {
    const atEntrance = bay.open && (inBay(pos) || dist(door) < 2.2)
    target = atEntrance ? bench : door
    destination = atEntrance ? 'Upgrade bench' : 'Workshop'
    height = atEntrance ? 1.25 : 2.03
    if (action === 'shop' || (action === 'garage' && !bay.open)) destination = ''
    if (action === 'garage' && state.doorOpen && !bay.open) message = ''
    if (!atEntrance && !state.tier && state.wallet >= catalogue[0].cost && !action)
      controls = '<span><kbd>G</kbd> Face workshop</span><span><kbd>F</kbd> Face hill</span>'
  }
  if (inBay(pos)) {
    if (!garageGuide) destination = ''
    controls = '<span><kbd>F</kbd> Face exit</span><span><kbd>G</kbd> Face workbench</span>'
  }
  if (action === 'transport') {
    message = extra = ''
    controls =
      (state.cups ? '' : '<span><kbd>Q</kbd> Set down</span>') + '<span><kbd>F</kbd> Face stand</span>'
  }
  if (powered(state,action) && !plant.transfer)
    controls += '<span><kbd>T</kbd> Turn auto ' + (state.motorOn ? 'off' : 'on') + '</span>'
  if (plant.transfer) controls = ''
  $('milestone').style.visibility = plant.operating && !plant.transfer ? 'hidden' : ''
  if (state.cups && !state.lastHand && !state.parked && !work && !plant.busy && sellDelay <= 0)
    controls += '<span><kbd>Q</kbd> Set down</span>'
  if (state.finished) destination = title = message = extra = ''
  if (plant.ended) return
  if (plant.busy) destination = title = ''
  guide(destination, target || table, height)
  const hasMeter = !!plant.operating || ['cut', 'squeeze', 'pour'].includes(phase)
  $('meter').hidden = !hasMeter
  if (hasMeter)
    $('fill').style.width = clamp((plant.operating ? plant.amount : tool.progress) * 100, 0, 100) + '%'
  if (touch) {
    if (title === 'Turn every lemon into lemonade.') title = crew.live ? '' : 'Drag to look around'
    message = touchWords(message)
    extra = touchWords(extra)
    controls = ''
  }
  let token = message + extra + controls + title + action
  if (hudMode !== token) {
    $('hint').textContent = title
    $('prompt').hidden = !message
    $('action').innerHTML =
      ((cue && !work && (!action || cue[2] === false)) ||
      plant.transfer ||
      action === 'transport' ||
      plant.driving ||
      (action === 'scoop' && state.load >= capacity(state))
        ? ''
        : action === 'vat' && message.startsWith('Jump')
          ? '<kbd>Space</kbd>'
          : launcherTool.aiming
            ? '<kbd>Q</kbd>'
            : '<kbd>E</kbd>') + message
    $('sub').textContent = extra
    $('controls').innerHTML = controls
    hudMode = token
  }
}
async function boot() {
  const useGL = url.has('gl')
  // Canvas labels are drawn once, so both fonts must be ready before building the street.
  await Promise.all([document.fonts.load('800 44px "Baloo 2"'), document.fonts.load('600 44px Fredoka')])
  await loading(22)
  renderer = new T.WebGPURenderer({
    antialias: !touchDevice,
    forceWebGL: useGL,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  await renderer.init()
  document.body.append(renderer.domElement)
  resize()
  await loading(34)
  world()
  const renderStreet = streetRenderer(renderer, sun)
  configureShadows(sun, opt.graphics)
  bay = garage(state)
  const board = props()
  await loading(49)
  hill(previous.bites || [])
  bake(still)
  await loading(60)
  await initPhysics(previous.loose || [])
  await loading(70)
  launcherTool = launcher()
  stock = board.showStock
  stock(state.stored, 5)
  plant = works(state, pos, refresh, save, beginFinale, (pickup) => tool.liftCups(pickup), (at) => {
    if (opt.pickupLean) lean.reach(camera, at, true)
  },crew)
  shop = showroom(
    state,
    refresh,
    () => {
      setScreen('hud')
      lockMouse()
      faceTime = 0.49
      faceTarget = door
    },
    plant.install,crew,opt,
  )
  dresser = wardrobe(opt, options, () => {
    setScreen('hud')
    lockMouse()
  })
  casino = playSlots(cabinet, state, refresh, () => {
    setScreen('hud')
    lockMouse()
  })
  guests = neighborhood(state)
  tool = hands(board, state, refresh, guests)
  tool.update(0, false, 0, 0, 0, 0)
  camera.position.set(3.83, 1.59, 19.85)
  camera.rotation.set(0.089, -0.036, 0, 'YXZ')
  // Warm both handed variants, including the skin morphs, held peel, cups and
  // instanced loose fruit. A compile of the board alone misses camera children.
  const restore = []
  const resetFruit = warmFruit()
  // Compile the first turntable sample in the existing loading pass.
  const warmRoots = [board.line, camera]
  if (!demo) warmRoots.push(shop.warm())
  for (const root of warmRoots)
    root.traverse((o) => {
      restore.push([o, o.visible, o.frustumCulled])
      o.visible = true
      o.frustumCulled = false
    })
  try {
    // The first full draw also warms all these meshes. Avoid a second
    // asynchronous compilation pass when joining a running street.
    lawnDetail(camera.position, opt.graphics.grass)
    await loading(81)
    if (!roomCode) await renderer.compileAsync(scene, camera)
    await loading(93)
    renderStreet(opt.quality, opt.graphics.contacts)
  } finally {
    resetFruit()
    for (const [o, visible, cull] of restore) {
      o.visible = visible
      o.frustumCulled = cull
    }
  }
  const times = []
  game = {
    crew,guests,
    camera,
    renderer,
    scene,
    sun,
    times,
    tool,
    launcherTool,
    state,
    pos,
    vel,
    loose,
    lastSold: state.sold,
    casino,
    bay,
    plant,
    shop,
    get finale() {
      return finalRun
    },
    get story() {
      return story
    },
    get action() {
      return action
    },
    get locked() {
      return locked
    },
    get active() {
      return active
    },
    get bites() {
      return bites
    },
    warp: (x, y, z, a, b, c) => {
      view.reset()
      lean.reset()
      sellDelay = 0
      camera.position.set(x, y, z)
      camera.lookAt(a, b, c)
      pos.set(x, y - 1.523, z)
      faceTime = 0
      yaw = camera.rotation.y
      pitch = camera.rotation.x
      vel.set(0, 0, 0)
    },
  }

  front = menus(state, opt, options, demo, !!renderer.backend.isWebGPUBackend)
  refresh()
  input()
  crew.setup()
  if (touchDevice) touch = touchControls({press:touchKey, release:releaseKey, drag:touchDrag})
  transfers(saveKey,crew,demo,()=>{importing=true})
  options()
  if (previous.state)
    $('playLabel').textContent = demo ? 'Play finale' : state.dispatch ? 'Resume finale' : 'Continue'
  if (demo) $('titlehint').hidden = false
  if (demo) $('titlehint').textContent = 'The Final Delivery  ·  Transition preview'
  $('replayFinal').hidden = !state.finished || !state.celebrated || demo
  $('replay').hidden = demo || !previous.state
  showcase = titleScene(plant)
  // Stay responsive when a second window shares the GPU. The simulation,
  // input and room keep ticking even when the device is still drawing.
  const gpuQueue = renderer.backend.device?.queue
  let framesInFlight = 0
  function submitted(){ framesInFlight-- }
  let previewAt = -100
  function frame(time) {
    let dt = clamp((time - last) / 1000, 0, 0.052)
    last = time
    if (crew.live && !crew.guest && started && !state.finished && (!active || shop.open || dresser.open || casino.open)) {
      state.elapsed+=dt
      plant.automate(dt)
    }
    if (active && !finalRun?.running) bay.update(dt)
    if (finalRun?.running) {
      finalRun.update(dt)
    } else if (story?.playing) {
      if (story.advance(dt)) leaveFilm()
    } else if (active && plant.ended) {
      keys.clear()
      held = mouse = false
    } else if (active && dresser.open) {
      dresser.update(dt)
    } else if (active && shop.open) {
      tool.update(0, false, 0, bob, 0, 0)
      shop.update(dt)
    } else if (active && casino.open) {
      tool.update(0, false, 0, bob, 0, 0)
      casino.update(dt)
      step(dt, pos, catchFruit)
    } else if (active) {
      let moving = tool.working || plant.busy || sellDelay > 0 ? 0 : move(dt)
      since += dt
      sellDelay -= dt
      impulse -= dt
      ambience(inside(pos) ? 'home' : tool.working)
      soundtrack(
        inside(pos)
          ? 'home'
          : inBay(pos)
            ? 'workshop'
            : plant.operating
              ? 'machine'
              : tool.working
                ? 'board'
                : 'street',
      )
      updateCamera(moving, dt)
      const was = tool.working
      tool.update(
        plant.busy ? 0 : dt,
        mouse || held || impulse > 0,
        moving,
        bob,
        turn,
        land,
        view.approaching,
      )
      if (was && !tool.working) {
        vel.set(0, 0, 0)
        save()
      }
      plant.tick(dt, held || mouse, keys, action, reach, moving, grounded, tool.working, view.approaching, touch?.axis)
      if (!finalRun?.running) {
        guests.tick(dt)
        step(dt, pos, catchFruit)
        launcherTool.aimAt(dt, vel, state.stored === 6)
        arrival += dt
        shotToast -= dt
        stock(state.stored, arrival)
        aim()
        ui()
      }
    }
    crew.tick(dt)
    touch?.sync({active, story, finalRun, plant, tool, state, action, crew,
      aiming: launcherTool.aiming, garage: !inside(pos),
      home: !inside(pos) && !inBay(pos) && !action && pos.x > 5 && pos.x < 15.6 && pos.z > 8 && pos.z < 17,
    })
    const menuView = !active && !story?.playing && !started
    const repaint = menuView && opt.motion && !document.hidden && time - previewAt >= 32
    if (framesInFlight < 2 && (active || debug || story?.playing || !times.length || settingsDirty || repaint)) {
      if (menuView) {
        showcase.show(Math.min(0.1, (time - previewAt) / 1000), opt.motion)
        previewAt = time
      }
      breeze.value = story?.playing ? story.time : menuView && opt.motion ? time * 0.001 : since
      sky.rotation.y = 0.025 * Math.sin(0.092 * since)
      sky.position.copy(camera.position)
      if (finalRun?.inside || finalRun?.belowHatch) finalRun.render(renderer)
      else if (dresser.open) dresser.render(renderer)
      else {
        lawnDetail(camera.position, opt.graphics.grass)
        nearHill(camera.position)
        renderStreet(opt.quality, opt.graphics.contacts)
      }
      if(gpuQueue && crew.live){
        framesInFlight++
        gpuQueue.onSubmittedWorkDone().then(submitted,submitted)
      }
      settingsDirty = false
      if (debug || times.length === 0) times.push(performance.now())
    }
    requestAnimationFrame(frame)
  }
  window.addEventListener('resize', () => (settingsDirty = true))
  frame(performance.now())
  revealMenu()
}
await boot()
}
startStreet().catch((e) => {
  console.error(e.stack)
  document.getElementById('wait').textContent =
    'Could not open the street. Try a current browser with hardware graphics enabled. ' +
    e.message
})
