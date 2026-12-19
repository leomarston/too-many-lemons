import css from './menus.css'
import { touchDevice } from './touch.js'
import { presets, graphicsName, levels } from './graphics.js'
import { catalogue, cash, fmt, addons, has, missing, modCost, installedCount, upgradeCount } from './progression.js'
import { audioOn, fx, soundtrack } from './sound.js'
const $ = (id) => document.getElementById(id)
const style = document.createElement('style')
style.textContent = css
document.head.append(style)
const icons = {
  crew: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-3a7 6 0 0 1 14 0v3M16 4a4 4 0 0 1 0 7m3 3q3 1 3 5v2"/>',
  play: '<path fill="currentColor" d="M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z"/>',
  gear: '<path d="M9 4l1-2h4l1 2 2 1 2-.5 2.5 3.6-1.7 2.3v3.2l1.7 2.3-2.5 3.6-2-.5-2 1-1 2h-4l-1-2-2-1-2 .5-2.5-3.6 1.7-2.3v-3.2L2.5 8 5 4.5l2 .5Z"/><circle cx="12" cy="12" r="3.4"/>',
  pad: '<path d="M8 6h8c3 0 4 1.3 5 5l1.4 6q.5 5-4.2 2.3l-3-3.4H9l-3.1 3.4Q1.2 22 1.6 17L3 11Q4 6 8 6Z"/><path d="M6 11.5h4M8 9.5v4M15 12.5h.1M18 10.3h.1"/>',
  home: '<path d="M2 11 12 2l10 9m-17-2v12h5v-7h4v7h5V9"/>',
  volume: '<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  quiet: '<path d="M3 9h4l5-5v16l-5-5H3Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  expand: '<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
  shrink: '<path d="M8 3v6H2m20 0h-6V3m0 18v-6h6M2 15h6v6"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16M17 4v16M2 9h5m-5 6h5m10-6h5m-5 6h5"/>',
  restart: '<path d="M4 11a8 8 0 1 1 2 7M3 4v7h7"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="M20 12H4l7 7M4 12l7-7"/>',
  lemon:
    '<path stroke="#813812" fill="#ffcb22" d="M2 15q2-10 14-8 6 1 6 6l-2 2Q17 23 6 20l-2-2Z"/><path stroke="#206848" fill="#32944e" d="M14 6q1-5 7-4-2 5-7 4Z"/><path d="M6 14q1-3 4-3" stroke="#fff5cd"/>',
}
function icon(node, id) {
  node.querySelector('svg')?.remove()
  node.insertAdjacentHTML(
    'afterbegin',
    '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[id] + '</svg>',
  )
}

const pages = { settings: 'Settings', graphics: 'Graphics', help: 'How to play', confirmReset: 'Start over?' }
const book = $('book')
const shortcuts = [
  ['Move · sprint · jump', 'WASD', 'Shift', 'Space'],
  ['Use a station or pick up', 'Click', 'E'],
  ['Face your next stop', 'F'],
  ['Find the workshop or house', 'G', 'H'],
  ['Fill early or reclaim fruit', 'R'],
  ['Switch press motor on or off', 'T'],
  ['Put down a delivery or leave a tool', 'Q'],
  ['Co-op · pass item / wave', 'X', 'B'],
  ['Aim a throw', 'Hold Q'],
  ['Pause · toggle sound', 'Esc', 'M'],
]
export function menus(s, opt, saveOptions, demo, contactSupport) {
  document.querySelectorAll('.front [data-icon]').forEach((el) => icon(el, el.dataset.icon))
  const full = () => !!document.fullscreenElement
  const toggle = (id, on) => {
    $(id).textContent = on ? 'On' : 'Off'
    $(id).setAttribute('aria-pressed', on)
  }
  function sync() {
    for (const id of ['volume', 'music', 'speed']) {
      $(id).value = opt[id]
      $(id).nextElementSibling.textContent = opt[id] + (id === 'speed' ? '' : '%')
    }
    toggle('motion', opt.motion)
    toggle('pickupLean', opt.pickupLean)
    toggle('sound', !opt.muted)
    toggle('fullScreen', full())
    $('expand').hidden = $('screenOption').hidden = !document.fullscreenEnabled
    $('quality').textContent = opt.quality
    $('quality').ariaLabel = 'Graphics, ' + opt.quality
    $('customQuality').hidden = opt.quality !== 'Custom'
    for (const el of book.querySelectorAll('[data-preset]'))
      el.setAttribute('aria-pressed', el.dataset.preset === opt.quality)
    for (const key of ['grass','shadows']) $(key).textContent = opt.graphics[key]
    $('renderScale').value = opt.graphics.scale
    $('renderScale').nextElementSibling.textContent = opt.graphics.scale + '%'
    $('contactsRow').hidden = !contactSupport
    toggle('contacts', opt.graphics.contacts)
    icon($('expand'), full() ? 'shrink' : 'expand')
    $('expand').ariaLabel = full() ? 'Exit fullscreen' : 'Enter fullscreen'
    icon($('speaker'), opt.muted || !opt.volume ? 'quiet' : 'volume')
    $('speaker').ariaLabel = opt.muted || !opt.volume ? 'Enable sound' : 'Mute sound'
  }
  $('bindings').innerHTML = (
    demo
      ? [
          ['Run and steer', 'W', 'A', 'D'],
          ['Jump or skip film', 'Space'],
          ['Confirm at the desk', 'E'],
          ['Pause · toggle sound', 'P', 'M'],
        ]
      : shortcuts
  )
    .map(
      ([text, ...keys]) =>
        '<div><dt>' +
        text +
        '</dt><dd>' +
        keys.map((k) => '<kbd>' + k + '</kbd>').join('') +
        '</dd></div>',
    )
    .join('')
  if (demo)
    $('basics').textContent =
      'Run through the factory. Follow the green lanes and jump when the prompt appears. Checkpoints let you retry a section.'
  if (touchDevice) {
    $('speedLabel').textContent = 'Look speed'
    $('basics').textContent = demo
      ? 'Push the stick forward to start. Steer through the green lanes and tap Jump to clear gaps.'
      : 'Drag on the street to look around. Aim the dot at a lemon, tap Pick, then follow the arrow to the board. Hold the yellow button to squeeze and take your cup to the stand.'
    const gestures = [
      ['Move or steer', 'Left stick'],
      ['Sprint', 'Push all the way'],
      ['Face your next stop', 'Compass'],
      ['Find upgrades', 'Garage icon'],
      ['Work faster', 'Drag while holding'],
      ['Aim and throw', 'Hold Throw, then release'],
      ['Start the factory run', 'Push forward'],
    ]
    $('bindings').innerHTML = gestures.map(([name, move]) =>
      '<div><dt>' + name + '</dt><dd>' + move + '</dd></div>').join('')
  }
  function showPage(page) {
    const returning = book.open && page === 'settings' && !$('graphics').hidden
    for (const key in pages) $(key).hidden = key !== page
    $('pageTitle').textContent = pages[page]
    if (!book.open) book.showModal()
    book.scrollTop = 0
    const first = page === 'graphics'
      ? book.querySelector('[data-preset][aria-pressed="true"]') || $('renderScale')
      : returning ? $('quality') : $('closePage')
    first.focus({ preventScroll: true })
  }
  function backPage() {
    if (!$('graphics').hidden) showPage('settings')
    else book.close()
  }
  document.querySelectorAll('[data-page]').forEach(el => {
    el.onclick = () => showPage(el.dataset.page)
  })
  $('backPage').onclick = backPage
  $('closePage').onclick = () => book.close()
  function applyGraphics(changes) {
    Object.assign(opt.graphics, changes)
    opt.quality = graphicsName(opt.graphics)
    saveOptions(true)
  }
  for (const el of book.querySelectorAll('[data-preset]')) {
    el.onclick = () => applyGraphics(presets[el.dataset.preset])
  }
  function stepDetail(group, dir) {
    const key = group.dataset.level
    const i = levels.indexOf(opt.graphics[key])
    applyGraphics({ [key]: levels[(i + levels.length + dir) % levels.length] })
  }
  for (const el of book.querySelectorAll('[data-step]')) {
    el.onclick = () => stepDetail(el.parentElement, Number(el.dataset.step))
  }
  $('renderScale').oninput = (e) => applyGraphics({ scale: Number(e.target.value) })
  $('contacts').onclick = () => applyGraphics({ contacts: !opt.graphics.contacts })
  book.addEventListener('click', (e) => {
    if (e.target !== book) return
    const b = book.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      book.close()
  })
  $('speaker').onclick = $('sound').onclick = () => {
    if (!opt.volume) {
      opt.volume = 75
      opt.muted = false
    } else opt.muted = !opt.muted
    saveOptions()
  }
  $('music').oninput = (e) => {
    opt.music = +e.target.value
    saveOptions()
  }
  $('volume').oninput = (e) => {
    opt.volume = +e.target.value
    opt.muted = !opt.volume
    saveOptions()
  }
  $('pickupLean').onclick = () => {
    opt.pickupLean = !opt.pickupLean
    saveOptions()
  }
  $('motion').onclick = () => {
    opt.motion = !opt.motion
    saveOptions()
  }
  $('expand').onclick = $('fullScreen').onclick = async () => {
    try {
      if (full()) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      $('expand').hidden = $('screenOption').hidden = true
    }
  }
  document.addEventListener('fullscreenchange', sync)
  function menuMusic(e) {
    if ($('menu').hidden || e.target.closest?.('#play,#replay,#replayFinal')) return
    audioOn()
    soundtrack('menu')
  }
  $('menu').addEventListener('pointerdown', menuMusic)
  $('menu').addEventListener('keydown', menuMusic)
  for (const node of [$('menu'), book]) {
    node.addEventListener('pointerdown', (e) => {
      if (!e.target.closest('button,input') || $('menu').hidden) return
      fx('detent', 0.56)
    })
    node.addEventListener('pointerover', (e) => {
      if ($('menu').hidden) return
      const button = e.target.closest('button')
      if (button && !button.contains(e.relatedTarget)) fx('ratchet', 0.28)
    })
  }
  const paused = () => !$('pause').hidden
  function key(e, overlay) {
    const action = e.code
    if (book.open && action === 'Escape') {
      e.preventDefault()
      backPage()
      return
    }
    if (book.open && !$('graphics').hidden && ['ArrowLeft', 'ArrowRight'].includes(action)) {
      const direction = action === 'ArrowLeft' ? -1 : 1
      const group = e.target.closest?.('[data-level]')
      if (group) {
        e.preventDefault()
        stepDetail(group, direction)
      } else if (e.target.matches?.('[data-preset]')) {
        e.preventDefault()
        const list = [...book.querySelectorAll('[data-preset]')]
        const button = list[(list.indexOf(e.target) + list.length + direction) % list.length]
        button.focus()
        button.click()
      }
      return
    }
    if (!book.open && paused() && ['KeyP', 'Escape'].includes(action)) {
      e.preventDefault()
      $('resume').click()
      return
    }
    if (action === 'KeyM') {
      $('speaker').click()
      return
    }
    const host = overlay || (book.open ? book : paused() ? $('pause') : $('menu'))
    if (host.hidden) return
    if (action === 'ArrowUp' || action === 'ArrowDown') {
      e.preventDefault()
      const list = [...host.querySelectorAll(book.open ? 'input,button' : '.choices button')].filter(
        (el) => el.getClientRects().length,
      )
      if (!list.length) return
      const i = list.indexOf(document.activeElement)
      list[i < 0 ? 0 : (i + (action === 'ArrowDown' ? 1 : -1) + list.length) % list.length].focus()
    }
    if (['Space', 'Enter'].includes(action) && !e.target.closest?.('button,input') && !book.open) {
      e.preventDefault()
      host.querySelector('.start').click()
    }
  }
  function report(ok) {
    const mins = Math.floor(s.elapsed / 60)
    $('reportTime').textContent =
      mins >= 60
        ? Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm'
        : mins + 'm ' + Math.floor(s.elapsed % 60) + 's'
    $('reportCash').textContent = cash(s.wallet)
    $('reportSold').textContent = fmt(s.sold)
    $('reportTier').textContent = installedCount(s)+' / '+upgradeCount
    const costs = [...catalogue.filter(item=>!has(s,item.id)&&!missing(s,item).length).map(o=>o.cost),
      ...addons.filter(o=>!missing(s,o).length).map(o=>modCost(s,o.i))].filter(Number.isFinite)
    const n=costs.filter(cost=>cost<=s.wallet).length
    $('nextItem').innerHTML = s.finished?'Paid in full!': !costs.length?'All upgrades installed':
      '<small>Workshop</small>'+(n?n+' upgrade'+(n===1?'':'s')+' in budget':'Upgrades from '+cash(Math.min(...costs)))
    $('saveInfo').classList.toggle('warn', !ok)
    $('saveInfo').textContent = ok ? '✓  Saved on this device' : 'Could not save on this device'
  }
  return { sync, key, report }
}
