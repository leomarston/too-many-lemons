import { T, V, camera, PI, scene, group, cyl, ring, blob, bake, metal, white, red, dark } from './core.js'
import {
  catalogue,
  addons,
  has,
  cash,
  fmt,
  buy,
  tune,
  modCost,
  byId,
  missing,
  installedCount, standReport,
  upgradeCount,
  maxLevel,
  capacity,
  flow,
  scoopLimit,
  tankLimit,
  batch,
  manualRate,
  industrialLoad, size,
} from './progression.js'
import { touchDevice, touchWords } from './touch.js'
import { sheet, cells } from './workshopSheet.js'
import { icon } from './workshopIcons.js'
import { sample } from './workshopParts.js'
import { fx } from './sound.js'
import css from './works.css'
const $ = (id) => document.getElementById(id)
export function showroom(s, commit, leave, install, crew, options) {
  const style = document.createElement('style')
  // Set the atlas once on the pseudo-element. Resolving a large inherited
  // data URL separately for each tile used to stall layout on every open.
  style.textContent = css.replace('var(--parts)', () => 'url("' + sheet + '")')
  document.head.append(style)
  const el = document.createElement('section')
  el.id = 'shop'
  el.hidden = true
  const sections = ['All', 'Collect', 'Press', 'Deliver', 'Automate', 'Player']
  const art = new Image()
  art.src = sheet
  art.decode?.().catch(() => {})
  el.innerHTML = `<div class="shopTitle"><h1>Workshop</h1></div>
  <div class="catalog">
    <header>
      <div class="imprint">
        <svg viewBox="0 0 56 47" aria-hidden="true">
          <path d="M13 20C21 11 30 10 38 12L44 10Q48 10 48 15L46 19C49 33 34 45 18 42L12 44Q6 44 7 38L9 34Q8 26 13 20Z" fill="currentColor" stroke="none"/>
          <path d="M16 30Q19 21 29 18M16 35l.05-.25" stroke="var(--paper)" stroke-width="3.5"/>
          <path d="M39 10Q38 1 19 3Q25 14 39 10M41 9Q41 0 55 1Q51 9 41 9" stroke="none" fill="currentColor"/>
        </svg>Parts Catalogue
      </div>
      <b class="purse" id="funds" aria-label="Balance"></b>
      <span id="installed" title="Upgrades installed"></span>
      <button class="keycap" id="records">${icon('records')} Records</button>
      <button class="keycap" id="depart" aria-label="Back to work" title="Back to work (Q)">${icon('close')}</button>
    </header>
    <nav aria-label="Upgrade categories">${sections.map((line) => '<button class="keycap">' + line + '</button>').join('')}</nav>
    <div class="drawer"><div id="pages"></div>
      <div class="browseRail" hidden><button id="earlier" class="keycap" aria-label="Previous rows">${icon('up')}</button>
      <span class="track"><i></i></span><button id="later" class="keycap" aria-label="More rows">${icon('up')}</button></div>
    </div>
    <div id="details"></div>
  </div>
  <div class="spinHint">${icon('turn')} Drag to rotate</div>
  <button id="shopKeys"><kbd>Q</kbd> Back to work</button>`
  document.body.append(el)
  const stage = group(scene, 18.862, 0, 8.46)
  stage.visible = false
  cyl(stage, 0, 0.206, 0, 0.736, 0.77, 0.248, dark, 48)
  cyl(stage, 0, 0.356, 0, 0.699, 0.733, 0.069, red, 48)
  cyl(stage, 0, 0.399, 0, 0.698, 0.698, 0.034, white, 48)
  ring(stage, 0, 0.424, 0, 0.594, 0.009, red)
  ring(stage, 0, 0.289, 0, 0.724, 0.017, metal)
  ring(stage, 0, 0.374, 0, 0.716, 0.012, metal)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    cyl(stage, 0.65 * Math.cos(a), 0.42, 0.65 * Math.sin(a), 0.014, 0.016, 0.009, dark, 6)
  }
  bake(stage)
  blob(stage, 0, 0.427, 0, 1.27, 1.31)
  const shelf = group(stage, 0, 0.423, 0),
    models = new Map()
  const items = [...catalogue, ...addons]
  const key = (item) => item.id || 'm' + item.i
  const deps = (item) => missing(s, item)
  const done = (item) => (item.id ? has(s, item.id) : s.mods[item.i] === maxLevel)
  const price = (item) => (item.id ? item.cost : modCost(s, item.i))
  const rank = (item) => (done(item) ? 3 : deps(item).length ? 2 : price(item) > s.wallet ? 1 : 0)
  const page = $('pages'),
    details = $('details')
  let open = false,
    selected = catalogue[0],
    tab = 0,
    angle = 0,
    drag = false,
    model,
    visible = [],
    records = false
  const nav = [...el.querySelectorAll('nav button')]
  const rail = el.querySelector('.browseRail'),
    thumb = rail.querySelector('i')
  function updateRail() {
    if (!open || el.hidden) return
    const max = page.scrollHeight - page.clientHeight
    rail.hidden = records || max < 4
    if (rail.hidden) return
    $('earlier').disabled = page.scrollTop < 2
    $('later').disabled = page.scrollTop >= max - 2
    thumb.style.height = (100 * page.clientHeight) / page.scrollHeight + '%'
    thumb.style.top = (100 * page.scrollTop) / page.scrollHeight + '%'
  }
  function scrollRows(dir) {
    fx('chip')
    const row =
      page.firstElementChild.getBoundingClientRect().height + parseFloat(getComputedStyle(page).rowGap)
    const jump = row * Math.max(1, Math.round(page.clientHeight / row))
    page.scrollBy({ top: dir * jump, behavior: options.motion ? 'smooth' : 'instant' })
  }
  $('earlier').onclick = () => scrollRows(-1)
  $('later').onclick = () => scrollRows(1)
  page.onscroll = updateRail
  const track = thumb.parentElement
  let grip = 0
  function scrub(e) {
    const bounds = track.getBoundingClientRect()
    page.scrollTop = ((e.clientY - bounds.top - grip) / bounds.height) * page.scrollHeight
  }
  track.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    const bounds = thumb.getBoundingClientRect()
    grip = e.target === thumb ? e.clientY - bounds.top : bounds.height / 2
    track.setPointerCapture(e.pointerId)
    page.style.scrollSnapType = 'none'
    scrub(e)
  }
  track.onpointermove = (e) => {
    if (track.hasPointerCapture(e.pointerId)) scrub(e)
  }
  track.onlostpointercapture = () => (page.style.scrollSnapType = '')
  new ResizeObserver(updateRail).observe(page)

  function prepareModel(id) {
    if (!models.has(id)) {
      const obj = sample(id, shelf)
      obj.root.removeFromParent()
      obj.animate?.(0, false, 1)
      const bounds = new T.Box3().setFromObject(obj.root, true),
        size = bounds.getSize(V()),
        mid = bounds.getCenter(V())
      const k = Math.min(1.48 / size.y, 1.33 / Math.max(size.x, size.z), 2.75)
      obj.root.scale.setScalar(k)
      obj.root.position.set(-mid.x * k, -bounds.min.y * k, -mid.z * k)
      obj.root.visible = false
      shelf.add(obj.root)
      models.set(id, obj)
    }
    return models.get(id)
  }
  function showModel(id) {
    if (model && model === models.get(id)) return
    if (model) model.root.visible = false
    model = prepareModel(id)
    model.root.visible = true
    if (options.motion) shelf.scale.setScalar(0.84)
  }
  const cards = new Map()
  function card(item) {
    const full = done(item),
      locked = deps(item).length > 0
    const state = full ? 'owned' : locked ? 'locked' : price(item) > s.wallet ? 'saving' : 'ready'
    const stamp = state + (item.id ? '' : s.mods[item.i])
    const prior = cards.get(item)
    if (prior?.stamp === stamp) {
      const pressed = String(item === selected)
      if (prior.node.getAttribute('aria-pressed') !== pressed) prior.node.setAttribute('aria-pressed', pressed)
      return prior.node
    }
    const level = item.id
      ? ''
      : `<span class="levels" aria-label="Level ${s.mods[item.i]} of 4">${item.prices.map((_, i) => (i < s.mods[item.i] ? '<i class="on"></i>' : '<i></i>')).join('')}</span>`
    const index = cells.indexOf(key(item))
    const badge = full
      ? icon('check') + (item.id ? 'Owned' : 'Max')
      : (locked ? icon('lock') : '') + cash(price(item))
    const holder = document.createElement('template')
    holder.innerHTML = `<button data-key="${key(item)}" class="shopPart ${state}" aria-pressed="${item === selected}" aria-label="${item.name}, ${full ? 'owned' : (locked ? 'locked, ' : '') + cash(price(item))}">
      <span class="art" aria-hidden="true" style="background-position:${(index % 6) * 20}% ${Math.floor(index / 6) * 20}%"></span>
      <span class="partName">${item.name}</span><span class="tag">${badge}</span>${level}</button>`
    const node = holder.content.firstElementChild
    cards.set(item, { node, stamp })
    return node
  }
  function spec(item) {
    if (!item.id) {
      const n = s.mods[item.i],
        stat = item.i === 7 && has(s, 'tanker') ? 'automatic sale speed' : item.stat
      return (
        (n === maxLevel
          ? '+' + n * item.percent + '%'
          : (n ? '+' + n * item.percent + '% → ' : '') + '+' + (n + 1) * item.percent + '%') +
        ' ' +
        stat
      )
    }
    if (['cart','barrow','pail'].includes(item.id)) {
      const preview={...s,owned:[...s.owned.filter(id=>!['cart','barrow','pail'].includes(id)),item.id]}
      return fmt(capacity(preview))+' lemons'
    }
    if (item.id === 'barrel') return fmt(size('barrel',s))+' cups'
    if (item.id === 'chop') return fmt(batch(s,'chop'))+' per row'
    if (item.id === 'mill') return fmt(batch(s,'mill'))+' per turn'
    if (item.id === 'vat') return fmt(batch(s,'vat'))+' per landing'
    if (item.id === 'digger') return fmt(industrialLoad(s)) + ' per cut'
    if (item.id === 'giant') return fmt(industrialLoad(s)) + ' per stroke'
    if (item.id === 'twin') return fmt(industrialLoad(s) * (has(s, 'twin') ? 1 : 2)) + ' per stroke'
    if (item.id === 'engine' || item.id === 'roller')
      return fmt(batch(s, item.id)) + (item.id === 'engine' ? ' per stroke' : ' per run')
    if (item.id === 'pipe' && !has(s, 'tanker')) return fmt(tankLimit(s)) + ' cup tank'
    if (item.id === 'lever' || item.id === 'twist')
      return (1 / manualRate(s, item.id)).toFixed(2) + ' s per cycle'
    if (item.id === 'loader') return fmt(scoopLimit(s)) + ' per scoop'
    if (item.id === 'belt') return fmt(flow(s)) + ' per second'
    return item.spec
  }
  function render() {
    $('funds').textContent = cash(s.wallet)
    $('installed').innerHTML = icon('wrench') + installedCount(s) + '/' + upgradeCount
    el.classList.toggle('report', records)
    nav.forEach((btn, i) => btn.setAttribute('aria-pressed', !records && tab === i))
    $('records').setAttribute('aria-pressed', records)
    details.hidden = records
    requestAnimationFrame(updateRail)
    page.dataset.count = visible.length
    if (records) {
      page.innerHTML =
        '<div class="ledger"><h2>Stand report</h2>' +
        [
          ['Cups sold', fmt(s.sold)],
          ...standReport(s),
          ['Time on the job', Math.floor(s.elapsed / 60) + ' min'],
        ]
          .map(([k, v]) => '<div>' + k + '<b>' + v + '</b></div>')
          .join('') +
        '</div>'
      return
    }
    const tiles = visible.map(card)
    if (tiles.length !== page.childElementCount || tiles.some((tile, i) => tile !== page.children[i])) {
      const focused = document.activeElement?.dataset.key
      page.replaceChildren(...tiles)
      if (focused) page.querySelector('[data-key="' + focused + '"]')?.focus({ preventScroll: true })
    }
    const item = selected,
      need = deps(item),
      full = done(item),
      cost = price(item)
    showModel(key(item))
    const label = full
      ? item.id
        ? 'Installed'
        : 'Max level'
      : need.length
        ? 'Locked'
        : s.wallet < cost
          ? cash(cost - s.wallet) + ' short'
          : 'Buy ' + cash(cost)
    const needs = need
      .map((id) => '<button data-need="' + id + '">' + byId[id].name + ' →</button>')
      .join(item.id ? ' and ' : ' or ')
    const warning = !need.length && !has(s,'tanker') && ['giant','digger'].includes(item.id)
      ? 'Manual tank capacity with this machine is ' + fmt(tankLimit({...s,owned:[...s.owned,item.id]})) +
        ' cups. The <button data-need="tanker">Road tanker</button> automates sales.' : ''
    details.innerHTML = `<div class="summary"><div><h2>${item.name}</h2><strong>${item.line} · ${spec(item)}</strong></div>
      <button id="order" class="keycap" ${full || need.length || s.wallet < cost ? 'disabled' : ''}>${label}</button></div>
      <p>${need.length ? 'Requires ' + needs : warning || touchWords(item.description)}</p>`
    $('order').onclick = () => {
      if (
        !open ||
        el.hidden ||
        item !== selected ||
        done(item) ||
        deps(item).length ||
        price(item) > s.wallet
      )
        return
      if (crew.guest) {
        crew.request(item.id ? 'buy' : 'tune', item.i, item.id ? undefined : s.mods[item.i])
        return
      }
      if (!(item.id ? buy(s, item) : tune(s, item.i))) return
      if (item.id) install(item)
      commit()
      fx(item.id ? 'sell' : 'chip')
      // Put newly unlocked choices together after the introductory purchase.
      if (item.id === 'twist') browse(0)
      else render()
    }
  }
  function select(item, focus = false, reveal = true) {
    selected = item
    angle = 0
    render()
    if (!reveal) return
    const btn = cards.get(item)?.node
    if (focus) btn?.focus({ preventScroll: true })
    btn?.scrollIntoView({ block: 'nearest' })
  }
  function listed(i) {
    return items.filter((o) => !i || o.line === sections[i]).sort((a, b) => rank(a) - rank(b) || Number(!!b.id) - Number(!!a.id) || price(a) - price(b))
  }
  function browse(i, item) {
    tab = i
    records = false
    visible = listed(i)
    select(item || visible[0], false, !!item)
    if (!item) page.scrollTop = 0
  }
  function warm() {
    if (open) return
    const first = listed(0)[0]
    items.forEach(card)
    prepareModel(key(first))
    return stage
  }
  const warmLater = () => window.requestIdleCallback ? window.requestIdleCallback(warm) : setTimeout(warm, 450)
  nav.forEach(
    (btn, i) =>
      (btn.onclick = () => {
        fx('chip')
        browse(i)
      }),
  )
  $('records').onclick = () => {
    records = !records
    fx('chip')
    render()
    if (!records) page.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest' })
  }
  details.onclick = (e) => {
    const item = byId[e.target.dataset.need]
    if (item) browse(sections.indexOf(item.line), item)
  }
  page.onclick = (e) => {
    const id = e.target.closest('.shopPart')?.dataset.key
    const item = visible.find((o) => key(o) === id)
    if (item && !records) {
      fx('chip')
      select(item, true)
    }
  }
  window.addEventListener('keydown', (e) => {
    if (!open || el.hidden || records || e.defaultPrevented) return
    if (e.code === 'PageDown' || e.code === 'PageUp') {
      e.preventDefault()
      if (!rail.hidden) scrollRows(e.code === 'PageDown' ? 1 : -1)
      return
    }
    const columns = getComputedStyle(page).gridTemplateColumns.split(' ').length
    const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.code]
    if (delta) {
      e.preventDefault()
      const next = visible[visible.indexOf(selected) + delta]
      if (next) select(next, true)
    } else if (
      e.code === 'Enter' &&
      (!e.target.closest?.('button') || e.target.closest?.('.shopPart')?.dataset.key === key(selected))
    ) {
      e.preventDefault()
      if (!e.repeat) $('order').click()
    }
  })
  function enter() {
    open = true
    stage.visible = true
    el.classList.toggle('still', !options.motion)
    browse(0)
    el.hidden = false
    requestAnimationFrame(() => {
      if (open && !records && tab === 0 && selected === visible[0]) page.scrollTop = 0
    })
    if (document.pointerLockElement) document.exitPointerLock()
  }
  function exit() {
    if (!open) return
    drag = false
    camera.clearViewOffset()
    open = false
    stage.visible = false
    el.hidden = true
    leave()
    warmLater()
  }
  $('depart').onclick = exit
  $('shopKeys').onclick = exit
  let dragX = 0
  el.onpointerdown = (e) => {
    if (e.target === el) {
      dragX = e.clientX
      drag = true
      el.setPointerCapture(e.pointerId)
    }
  }
  el.onpointermove = (e) => {
    if (drag) {
      angle += (e.clientX - dragX) * 0.012
      dragX = e.clientX
    }
  }
  el.onlostpointercapture = () => (drag = false)
  function update(dt) {
    const portrait = touchDevice ? innerHeight >= innerWidth : innerWidth <= 740
    if (!drag && options.motion) angle += dt * 0.28
    if (shelf.scale.x < 1) shelf.scale.setScalar(Math.min(1, shelf.scale.x + dt * 1.35))
    shelf.rotation.y = (['loader', 'roller', 'tanker', 'digger'].includes(selected.id) ? 1.04 : selected.id === 'barrow' ? -2.67 : -2.11) + angle
    // Center the turntable in the uncovered area, even on ultrawide screens.
    camera.position.set(16.044, 1.73, 8.46)
    camera.lookAt(18.862, 1.055, 8.46)
    const w = innerWidth,
      h = innerHeight
    const compact = w <= 930 || h <= 680
    const x = portrait ? w / 2 : compact ? w * 0.1875 : (w - Math.min(w * 0.58, 860) - w * 0.0275) / 2
    const offset = portrait ? 0.34 * h : -0.022 * h
    camera.fov = portrait ? 111 : (2 * Math.atan(Math.max(0.49, (0.197 * h) / x)) * 180) / PI
    camera.setViewOffset(w, h, w / 2 - x, offset, w, h)
    camera.updateMatrixWorld()
  }
  return {
    warm,
    sync(bought) {
      if (!open) return
      if (bought && !records && selected.id === 'twist' && s.tier === 1) browse(0)
      else render()
    },
    enter,
    exit,
    update,
    get open() {
      return open
    },
    show(v) {
      if (!v) camera.clearViewOffset()
      el.hidden = !open || !v
      stage.visible = open && v
    },
  }
}
