import { characterDesign, restyled } from './coop/portrait.js'
import { T, PI, group, scene, camera, box, cyl, ball, rod, tube, ring, block } from './core.js'
import { setback } from './floor.js'
import { crewMember } from './coop/crew.js'
import { wearSleeves } from './character.js'
import {
  hats,
  glasses,
  uniforms,
  readGear,
  shirts,
  cuts,
  tints,
  pantsColors,
  defaults,
} from './coop/looks.js'
import { fx } from './sound.js'
import css from './wardrobe.css'

export const closet = { x: 18.74 + setback, z: 11.94 }
export function cabinetModel(home) {
  const p = group(home, closet.x - setback, 0.24, closet.z)
  block(closet.x - setback, closet.z, 1.38, 0.63, 2.48)
  p.rotation.y = PI
  const oak = 0xa35932,
    dark = 0x653120,
    light = 0xcf8551,
    brass = 0xffbd5a
  for (const s of [-1, 1]) {
    for (const j of [-1, 1]) cyl(p, s * 0.55, 0.09, 0.185 * j, 0.05, 0.037, 0.18, dark)
    box(p, s * 0.605, 1.136, 0, 0.083, 1.96, 0.56, oak, 0.019)
    box(p, s * 0.602, 1.136, 0.277, 0.07, 1.96, 0.025, light, 0.009)
  }
  box(p, 0, 1.111, -0.245, 1.19, 1.97, 0.042, dark)
  for (const [y, w, d, h, c] of [
    [0.167, 1.342, 0.613, 0.103, oak],
    [0.224, 1.304, 0.594, 0.029, light],
    [0.496, 1.26, 0.559, 0.062, oak],
    [2.071, 1.33, 0.593, 0.065, dark],
    [2.13, 1.379, 0.634, 0.093, oak],
    [2.095, 1.362, 0.633, 0.015, brass],
  ])
    box(p, 0, y, 0, w, h, d, c, 0.012)
  for (const s of [-1, 1]) {
    box(p, s * 0.28, 0.351, 0.253, 0.553, 0.216, 0.074, oak, 0.016)
    box(p, s * 0.28, 0.355, 0.289, 0.477, 0.155, 0.018, light, 0.009)
    ball(p, s * 0.28, 0.355, 0.326, 0.034, 0.034, 0.032, brass)
  }
  // One inset panel and an open rail. The upper shelf holds folded uniforms.
  box(p, 0.326, 1.281, 0.246, 0.473, 1.501, 0.087, oak, 0.019)
  box(p, 0.326, 1.281, 0.291, 0.392, 1.404, 0.027, dark, 0.011)
  box(p, 0.326, 1.281, 0.305, 0.35, 1.358, 0.023, light, 0.009)
  for (let j = -2; j <= 2; j++) box(p, 0.326 + j * 0.066, 1.29, 0.32, 0.009, 1.273, 0.009, oak)
  rod(p, [0.137, 1.099, 0.369], [0.137, 1.358, 0.369], 0.014, brass)
  for (const y of [1.099, 1.358]) rod(p, [0.137, y, 0.284], [0.137, y, 0.37], 0.017, brass)
  box(p, -0.24, 1.73, 0, 0.676, 0.051, 0.523, light, 0.013)
  rod(p, [-0.59, 1.594, 0.041], [0.125, 1.594, 0.041], 0.014, brass)
  for (let j = 0; j < 4; j++) {
    const x = -0.465 + 0.15 * j
    const g = group(p, x, 1.528, 0.052)
    g.rotation.y = 1.345
    ring(g, 0, 0.034, 0, 0.037, 0.006, brass).rotation.x = 0
    for (const s of [-1, 1]) {
      rod(g, [0, 0, 0], [s * 0.207, -0.118, 0], 0.015, light)
      box(g, s * 0.184, -0.188, 0, 0.125, 0.182, 0.106, uniforms[j].dye, 0.041).rotation.z = s * 0.399
    }
    box(g, 0, -0.415, 0, 0.354, 0.682, 0.115, uniforms[j].dye, 0.046)
    box(g, 0, -0.098, 0, 0.162, 0.066, 0.107, 0xffeed6, 0.021)
  }
  for (let i = 0; i < 3; i++)
    box(
      p,
      -0.243,
      1.806 + i * 0.091,
      0.018,
      0.48,
      0.089,
      0.389,
      [0xffde9e, 0x6d8871, 0xf5ead1][i],
      0.041,
    )
  // Hanger inlay above the drawer.
  const hook = group(p, 0.327, 1.63, 0.344)
  ring(hook, 0, 0.053, 0, 0.025, 0.005, brass).rotation.x = 0
  tube(
    hook,
    [
      [0, 0.03, 0],
      [-0.101, -0.017, 0],
      [-0.113, -0.046, 0],
      [0, -0.052, 0],
      [0.113, -0.046, 0],
      [0.101, -0.017, 0],
      [0, 0.03, 0],
    ],
    0.007,
    brass,
  )
}

export function wardrobe(options, save, leave) {
  const sheet = document.createElement('style')
  sheet.textContent = css
  document.head.append(sheet)
  const ui = document.createElement('section')
  ui.id = 'wardrobe'
  ui.hidden = true
  ui.setAttribute('aria-label', 'Wardrobe')
  ui.innerHTML = `
    <div class="turnHint">Drag to turn</div>
    <div class="dresser">
      <header><h1>Wardrobe</h1><button class="shuffle" aria-label="Shuffle look" title="Shuffle look (R)"><svg viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M4 8H7C15 8 16 24 23 24H28M24 20L28 24L24 28M4 24H7Q10 24 13 19M19 12Q21 8 24 8H28M24 4L28 8L24 12"/>
      </svg></button></header>
      <div class="choices"></div>
      <footer><button class="wear">Wear it <kbd>E</kbd></button><button class="cancel">Cancel <kbd>Q</kbd></button></footer>
    </div>`
  document.body.append(ui)
  let actor,
    open = false,
    angle = 0,
    time = 0,
    pending,
    drag = null
  const view = new T.PerspectiveCamera(50, 1, 0.025, 380)
  const outfit = () => readGear(options.outfit)
  wearSleeves(0, outfit().shirt)
  const rows = [
    ['hair', 'Hair', cuts],
    ['tint', 'Hair color', tints, true],
    ['shirt', 'Outfit', shirts],
    ['pants', 'Pants', pantsColors, true],
    ['hat', 'Hat', hats],
    ['glasses', 'Glasses', glasses],
  ]
  function refresh() {
    actor.dress(pending)
    for (const [key, , list, swatches] of rows) {
      const row = ui.querySelector('.' + key)
      if (swatches) {
        row
          .querySelectorAll('button')
          .forEach((button, i) => button.setAttribute('aria-pressed', i === pending[key]))
        row.querySelector('span').textContent = list[pending[key]][0]
      } else row.querySelector('output').textContent = list[pending[key]]
    }
  }
  function cycle(key, step) {
    const list = rows.find((row) => row[0] === key)[2]
    pending[key] = (pending[key] + list.length + step) % list.length
    refresh()
    fx('chip')
  }
  function shuffle() {
    for (const [key, , list] of rows) pending[key] = Math.floor(Math.random() * list.length)
    if (Math.random() < 0.6) pending.hat = defaults.hat
    if (Math.random() < 0.6) pending.glasses = defaults.glasses
    refresh()
    fx('chip')
  }
  ui.querySelector('.shuffle').onclick = shuffle
  for (const [key, title, list, swatches] of rows) {
    const row = document.createElement('div')
    row.className = key
    row.innerHTML = '<label>' + title + (swatches ? '<span></span>' : '') + '</label>'
    const rack = document.createElement('div')
    row.append(rack)
    if (swatches) {
      rack.className = 'swatches'
      list.forEach(([name, color], i) => {
        const b = document.createElement('button')
        b.title = name
        b.setAttribute('aria-label', title + ' · ' + name)
        b.style.backgroundColor = '#' + color.toString(16).padStart(6, '0')
        b.onclick = () => cycle(key, i - pending[key])
        rack.append(b)
      })
    } else {
      rack.className = 'rail'
      rack.innerHTML =
        '<button aria-label="Previous ' +
        key +
        '">‹</button><output></output><button aria-label="Next ' +
        key +
        '">›</button>'
      rack.querySelectorAll('button').forEach((b, i) => (b.onclick = () => cycle(key, i ? 1 : -1)))
    }
    ui.querySelector('.choices').append(row)
  }
  function enter() {
    pending = outfit()
    if (!actor) {
      actor = crewMember(options.roomStyle||0, pending)
      scene.add(actor.root)
      actor.root.position.set(closet.x, 0.244, 10.89)
    }
    open = true
    actor.root.visible = true
    angle = 0.07
    refresh()
    fx('chip')
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function close(apply) {
    if (!open) return
    if (apply) {
      options.outfit = { ...pending }
      wearSleeves(options.roomStyle||0, pending.shirt)
      save()
    }
    actor.root.visible = false
    open = false
    drag = null
    ui.hidden = true
    leave()
  }
  ui.querySelector('.wear').onclick = () => close(true)
  ui.querySelector('.cancel').onclick = () => close(false)
  ui.onpointerdown = (e) => {
    if (e.target !== ui) return
    drag = e.clientX
    ui.setPointerCapture(e.pointerId)
  }
  ui.onlostpointercapture = () => (drag = null)
  ui.onpointermove = (e) => {
    if (drag === null) return
    angle += (e.clientX - drag) * 0.012
    drag = e.clientX
  }
  return {
    get open() {
      return open
    },
    enter,
    show(visible) {
      ui.hidden = !visible || !open
    },
    key(code) {
      if (code === 'KeyQ' || code === 'Escape') close(false)
      else if (code === 'KeyE') close(true)
      else if (code === 'KeyR') shuffle()
      else if (code === 'KeyH') cycle('hair', 1)
      else if (code === 'KeyC') cycle('tint', 1)
      else if (code === 'KeyB') cycle('pants', 1)
      else if (code === 'KeyA' || code === 'KeyD') cycle('shirt', code === 'KeyA' ? -1 : 1)
      else if (code === 'ArrowLeft' || code === 'ArrowRight') cycle('hat', code === 'ArrowLeft' ? -1 : 1)
      else if (code === 'ArrowUp' || code === 'ArrowDown') cycle('glasses', code === 'ArrowUp' ? -1 : 1)
      else return false
      return true
    },
    update(dt) {
      time += dt
      actor.root.rotation.y = PI + angle
      actor.pose(time)
      view.position.set(closet.x, 1.48, 8.54)
      view.lookAt(closet.x, restyled(characterDesign) ? 1.16 : 1.115, 10.89)
      const narrow = innerWidth < 700 && innerWidth < innerHeight
      view.fov = narrow ? 73 : restyled(characterDesign) ? 50 : 47
      view.setViewOffset(
        innerWidth,
        innerHeight,
        narrow ? 0 : innerWidth * 0.162,
        narrow ? innerHeight * 0.22 : 0,
        innerWidth,
        innerHeight,
      )
      view.updateProjectionMatrix()
    },
    render(renderer) {
      camera.visible = false
      try {
        renderer.render(scene, view)
      } finally {
        camera.visible = true
      }
    },
  }
}
