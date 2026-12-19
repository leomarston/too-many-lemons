// One save format for downloaded, hosted and localhost versions.
import {
  catalogue,
  total,
  byId,
  addons,
  maxLevel,
  missing,
  prepare,
  installedCount,
  setupDelivery,
  stock,
} from './progression.js'
export function decode(text) {
  const data = JSON.parse(text, (k, v) => {
    if (
      ['__proto__', 'prototype', 'constructor'].includes(k) ||
      (typeof v === 'number' && !Number.isFinite(v))
    )
      throw Error()
    return v
  })
  const s = data?.state
  const ok = (n, cap) => Number.isSafeInteger(n) && n >= 0 && n <= cap
  const tuple = (v, n, cap = 1e6) =>
    Array.isArray(v) && v.length === n && v.every((x) => Number.isFinite(x) && Math.abs(x) < cap)
  if (
    !s ||
    !ok(s.tier, catalogue.length) ||
    !ok(s.sold, total) ||
    !ok(s.wallet, Number.MAX_SAFE_INTEGER) ||
    (s.owned !== undefined &&
      (!Array.isArray(s.owned) ||
        s.owned.length !== s.tier ||
        new Set(s.owned).size !== s.tier ||
        s.owned.some(
          (id) => typeof id !== 'string' || !Object.hasOwn(byId, id) || missing(s, byId[id]).length,
        ))) ||
    !(tuple(s.mods, 4) || tuple(s.mods, addons.length)) ||
    !s.mods.every((v) => ok(v, maxLevel)) ||
    !tuple(data.pose, 5) ||
    !Array.isArray(data.loose) ||
    !data.loose.every((a) => tuple(a, 3)) ||
    !Array.isArray(data.bites) ||
    !data.bites.every((a) => tuple(a, 4) && a[2] > 0 && a[2] <= 2) ||
    !Array.isArray(s.rows) ||
    !s.rows.every((n) => ok(n, total)) ||
    !Array.isArray(s.pipeline) ||
    !s.pipeline.every((v) => ok(v.n, total) && v.n > 0 && Number.isFinite(v.t) && v.t >= 0 && v.t <= 1) ||
    !['source', 'docked'].every((k) => !s[k] || Object.hasOwn(byId, s[k])) ||
    ![
      'hands',
      'cups',
      'tank',
      'cargo',
      'hopper',
      'stored',
      'drink',
      'slices',
      'load',
      'spread',
      'scoop',
      'intake',
      'waiting',
    ].every((k) => ok(s[k] ?? 0, total)) ||
    !Array.isArray(data.workers ?? []) ||
    (data.workers || []).length > 3 ||
    ![s, ...(data.workers || [])].every(
      (p) =>
        ok(p.hands, 2) && ok(p.cups, 2) && p.hands + p.cups <= 2 && ok(p.load, total) && ok(p.cargo, total),
    )
  )
    throw Error()
  prepare(s)
  setupDelivery(s)
  // Installed capacity can grow. The inventory must still fit in the
  // original billion, including loose throws and disconnected operators.
  const crew = data.workers || []
  const offsite = crew.reduce((n, p) => n + p.hands + p.cups + p.load + p.cargo, data.loose.length)
  const remaining = stock(s) - offsite
  if (
    !Number.isSafeInteger(remaining) ||
    remaining < 0 ||
    (s.sold < total - 1 && remaining < 1) ||
    s.rows.reduce((sum, n) => sum + n, 0) !== s.spread ||
    (s.spread && s.rows.length !== 8) ||
    (s.intake && !s.docked) ||
    (s.drink && !s.source) ||
    (s.parked && (!s.cargo || ![s.parked.x, s.parked.y, s.parked.z, s.parked.yaw].every(Number.isFinite)))
  )
    throw Error()
  return data
}
export function transfers(key, crew, demo, suspendSave) {
  const $ = (id) => document.getElementById(id)
  const file = $('streetFile'),
    download = $('exportStreet'),
    upload = $('importStreet')
  if (demo || crew.guest) {
    $('saveTools').hidden = true
    return
  }
  // A Patch frame can select text and read a user-chosen file, but the
  // embedding page may block automatic downloads and native confirmations.
  const hosted = window.top !== window || !!window.patch
  const sheet = document.createElement('dialog')
  sheet.id = 'saveSheet'
  sheet.className = 'front'
  sheet.setAttribute('aria-labelledby','saveTitle')
  sheet.innerHTML = '<div class="awning"></div><section><h2 id="saveTitle"></h2>' +
    '<p id="saveNote" aria-live="polite"></p><textarea spellcheck="false" id="saveData" aria-label="Street save data" maxlength="4000000"></textarea>' +
    '<div><button id="cancelTransfer">Close</button><button id="chooseSave">Choose file</button>' +
    '<button id="acceptTransfer"></button></div></section>'
  document.body.append(sheet)
  sheet.addEventListener('keydown', e => e.stopPropagation())
  const box = $('saveData'), note = $('saveNote'), next = $('acceptTransfer')
  $('chooseSave').onclick = () => file.click()
  $('cancelTransfer').onclick = () => sheet.close()
  sheet.onclose = () => { box.value = ''; next.onclick = null }
  function show(title,text,label='',action=null) {
    $('saveTitle').textContent = title
    note.textContent = text
    $('cancelTransfer').textContent = label ? 'Cancel' : 'Close'
    $('chooseSave').hidden = true
    box.hidden = true
    next.hidden = !label
    next.textContent = label
    next.onclick = action
    if (!sheet.open) sheet.showModal()
  }
  const fail = () => show('Could not load street','Check the save file or copied text and the available storage. Your current save is unchanged.')
  download.onclick = () => {
    try {
      const text = localStorage.getItem(key)
      if (!text) return show('No street saved yet','Play a little first to create a save.')
      decode(text)
      if (hosted) {
        show('Export street','Copy this text and save it somewhere safe. Paste it into Import to restore your street.', 'Copy', async () => {
          box.select()
          try {
            await navigator.clipboard.writeText(text)
            next.textContent = 'Copied'
          } catch {
            note.textContent = 'The save is selected. Press Ctrl+C or ⌘C to copy it.'
          }
        })
        $('cancelTransfer').textContent = 'Close'
        box.hidden = false
        box.readOnly = true
        box.value = text
        box.select()
        return
      }
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
      a.download = 'Too Many Lemons - ' + new Date().toISOString().slice(0, 10) + '.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
    } catch {
      show('Could not export street','Your current progress is unchanged.')
    }
  }
  function preview(text) {
    if (crew.live) return
    try {
      if (!text || text.length > 4000000) throw Error()
      const {state:s} = decode(text)
      const previous = localStorage.getItem(key)
      const counts = s.sold.toLocaleString() + ' cups sold and ' + installedCount(s) + ' upgrades'
      show('Load this street?',counts + '.' + (previous?' This replaces the current save on this device.':''),'Load street',()=>{
        if(crew.live)return
        try{
          if(previous)localStorage.setItem(key+':before-import',previous)
          localStorage.setItem(key,text)
          suspendSave()
          location.reload()
        }catch{fail()}
      })
    } catch { fail() }
  }
  upload.onclick = () => {
    if (crew.live) return
    if (!hosted) return file.click()
    show('Import street','Choose a save file or paste your exported text below.','Review',()=>preview(box.value.trim()))
    $('chooseSave').hidden = false
    box.value = ''
    box.readOnly = false
    box.hidden = false
    box.focus()
  }
  file.onchange = async () => {
    const f = file.files[0]
    file.value = ''
    if (!f || crew.live) return
    try {
      if (f.size > 4000000) throw Error()
      preview(await f.text())
    } catch { fail() }
  }
}
