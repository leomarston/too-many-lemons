import { canvas, TAU } from './core.js'
import { strip, prizes } from './slots.js'

function oval(c, x, y, w, h, color, a = 0, outline = false) {
  c.beginPath()
  c.ellipse(x, y, w, h, a, 0, TAU)
  fill(c, color, outline)
}
function fill(c, color, outline = true) {
  c.fillStyle = color
  c.fill()
  if (outline) c.stroke()
}
function shine(c, x, y, scale) {
  oval(c, x, y, 13 * scale, 6 * scale, '#fffacd', -0.65)
  oval(c, x + 17 * scale, y - 7 * scale, 3 * scale, 3 * scale, '#ffffdb')
}
function gleam(c, x, y, r, color) {
  c.save()
  c.translate(x, y)
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    c.lineTo(0, i % 2 ? r * 0.28 : r)
    c.rotate(TAU / 8)
  }
  fill(c, color, false)
  c.restore()
}
// Original enamel-style illustrations, drawn at the same scale on the glass and drums.
export function fruit(c, type, x, y, s) {
  c.save()
  c.translate(x, y)
  c.scale(s, s)
  c.lineWidth = 5
  c.strokeStyle = '#4a201b'
  c.lineJoin = c.lineCap = 'round'
  if (type === 'cherry') {
    for (const side of [-1, 1]) {
      c.beginPath()
      c.moveTo(34 * side, 14)
      c.quadraticCurveTo(side * 23 + 15, -22, 7, -57)
      c.lineWidth = 10
      c.stroke()
      c.strokeStyle = '#658731'
      c.lineWidth = 4
      c.stroke()
      c.strokeStyle = '#4a201b'
      const X = side * 32,
        Y = side * 7 + 20
      oval(c, X, Y, 34, 33, '#a9142a', 0, true)
      oval(c, X - 3, Y - 7, 29, 23, '#f7392e')
      shine(c, X - 13, Y - 14, 0.85)
    }
    oval(c, -15, -45, 26, 11, '#63ad46', -0.41, true)
  } else if (type === 'orange') {
    oval(c, 0, 6, 54, 52, '#da471b', 0, true)
    oval(c, -3, -1, 49, 43, '#ff8811')
    oval(c, 15, -47, 25, 11, '#5e993b', -0.4, true)
    shine(c, -25, -19, 1.25)
    for (const [a, b] of [
      [16, 27],
      [26, 18],
      [33, 28],
    ])
      oval(c, a, b, 3, 3, '#d45516')
  } else {
    const gold = type === 'gold'
    if (gold) {
      oval(c, 0, 0, 73, 66, '#af361c', 0, true)
      oval(c, 0, 0, 67, 60, '#75211f')
    }
    c.rotate(-0.34)
    c.beginPath()
    c.moveTo(-74, 0)
    c.bezierCurveTo(-74, -10, -62, -6, -53, -23)
    c.bezierCurveTo(-25, -59, 34, -51, 54, -20)
    c.bezierCurveTo(67, -9, 74, -13, 74, 0)
    c.bezierCurveTo(74, 11, 62, 7, 53, 21)
    c.bezierCurveTo(34, 52, -27, 60, -52, 22)
    c.bezierCurveTo(-63, 7, -74, 13, -74, 0)
    const g = c.createLinearGradient(0, -44, 0, 43)
    g.addColorStop(0, '#fff299')
    g.addColorStop(0.5, gold ? '#ffae16' : '#ffe11c')
    g.addColorStop(0.78, gold ? '#e4780f' : '#ffcb12')
    g.addColorStop(1, '#ec8c13')
    fill(c, g)
    oval(c, 41, -35, 30, 13, gold ? '#ffc22c' : '#5fab3b', -0.23, true)
    shine(c, -32, -19, 1)
    if (gold) {
      c.rotate(0.34)
      gleam(c, 6, 0, 31, '#fffde0')
      gleam(c, -55, -42, 19, '#fff29b')
      gleam(c, 51, 42, 15, '#fff29b')
    }
  }
  c.restore()
}
export function reelArt() {
  return canvas(256, 256 * strip.length, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0)
    for (const [u, color] of [
      [0, '#aa7a46'],
      [0.045, '#f8dfad'],
      [0.26, '#fff8e3'],
      [0.81, '#fff9e6'],
      [1, '#e5be8c'],
    ])
      g.addColorStop(u, color)
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256 * strip.length)
    strip.forEach((type, i) => fruit(c, type, 128, 128 + 256 * i, 1.39))
  })
}
export function marquee() {
  return canvas(1600, 408, (c) => {
    c.fillStyle = '#123d34'
    c.fillRect(0, 0, 1600, 408)
    c.translate(800, 284)
    for (let i = 0; i < 42; i++) {
      c.rotate(TAU / 42)
      c.beginPath()
      c.moveTo(0, 0)
      c.lineTo(0, 950)
      c.lineTo(64, 950)
      fill(c, '#225442', false)
    }
    c.resetTransform()
    c.lineWidth = 6
    c.strokeStyle = '#e6ab4b'
    c.beginPath()
    c.roundRect(11, 11, 1578, 386, 32)
    c.stroke()
    for (let side of [-1, 1]) {
      const x = 800 + side * 624
      fruit(c, 'lemon', x, 219, 1.52)
      for (let j of [-1, 1]) gleam(c, x + j * 67, 93, 18, '#ffc04c')
      gleam(c, x, 72, 30, '#fff6b6')
    }
    c.textAlign = 'center'
    c.font = '700 189px Fredoka'
    c.lineJoin = 'round'
    c.save()
    c.transform(1, -0.035, -0.095, 1, 17, 15)
    c.lineWidth = 30
    c.strokeStyle = '#581c18'
    c.strokeText('Lucky Lemon', 800, 238, 1000)
    c.lineWidth = 19
    c.strokeStyle = '#da3926'
    c.strokeText('Lucky Lemon', 800, 229, 1000)
    c.fillStyle = '#ffdf68'
    c.fillText('Lucky Lemon', 800, 229, 1000)
    c.restore()
    c.font = '700 51px Fredoka'
    c.fillStyle = '#fff2bb'
    c.fillText('G O L D E N   J A C K P O T', 800, 342)
    for (let s of [-1, 1]) gleam(c, 800 + s * 370, 324, 25, '#ffc04c')
  })
}
export function payGlass() {
  return canvas(1600, 181, (c) => {
    c.fillStyle = '#451c1b'
    c.fillRect(0, 0, 1600, 181)
    const rows = [['lemon', 1], ...Object.entries(prizes)]
    for (const [i, [kind, m]] of rows.entries()) {
      const x = 160 + 320 * i
      c.fillStyle = '#d9984c'
      if (i) c.fillRect(x - 162, 22, 4, 137)
      const n = i === 0 ? 2 : 3
      for (let j = 0; j < n; j++) fruit(c, kind, x + 90 * (j - (n - 1) / 2), 54, 0.6)
      c.font = '800 66px "Baloo 2", sans-serif'
      c.textAlign = 'center'
      c.fillStyle = i === 4 ? '#ffd24a' : '#fff1c2'
      c.fillText(i === 0 ? 'BET BACK' : m + '×', x, 160)
    }
  })
}
