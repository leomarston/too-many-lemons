// Printed props for the opening. Draw once at print resolution so the camera
// can move from the tabletop all the way in to the small print.
import { T, PI, TAU, canvas, box, group, plane, blob, scene, camera } from './core.js'
import { setback } from './floor.js'
const ink = '#292037',
  cream = '#fff7dc',
  yellow = '#ffda33',
  green = '#16634c',
  red = '#db3934'
function rect(c, x, y, w, h, r, col) {
  c.fillStyle = col
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function text(c, v, x, y, size, col = ink, align = 'center', max = 2000, font = '"Baloo 2"') {
  c.fillStyle = col
  c.font = '800 ' + size + 'px ' + font
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(v, x, y, max)
}
function lemon(c, x, y, k, angle) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(k, k)
  c.fillStyle = '#ea8d0d'
  c.beginPath()
  c.ellipse(0, 7, 89, 62, 0, 0, TAU)
  c.fill()
  c.fillStyle = yellow
  c.beginPath()
  c.ellipse(0, 0, 90, 62, 0, 0, TAU)
  c.fill()
  c.fillStyle = green
  c.beginPath()
  c.ellipse(63, -64, 52, 19, -0.75, 0, TAU)
  c.fill()
  c.strokeStyle = '#fff3a4'
  c.lineWidth = 12
  c.lineCap = 'round'
  c.beginPath()
  c.arc(-15, 12, 47, 3.8, 4.74)
  c.stroke()
  c.restore()
}
function logo(c, x, y, k) {
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  lemon(c, -177, 2, 0.38, -0.35)
  text(c, 'SUNNY GROVE', 38, 5, 58, green)
  c.restore()
}
function screen(mode) {
  return canvas(768, 1456, (c, w, h) => {
    rect(c, 0, 0, w, h, 66, mode === 'bank' ? '#e9f1fb' : cream)
    const ordered = mode === 'ordered'
    if (mode === 'bank') {
      rect(c, 0, 0, w, 620, 66, '#282047')
      text(c, 'Pocket Bank', 62, 193, 68, 'white', 'left')
      rect(c, 60, 295, 648, 441, 48, '#6e56ce')
      rect(c, 60, 300, 648, 412, 48, '#8d75ef')
      for (let i = 0; i < 6; i++) {
        c.strokeStyle = '#bfbaff55'
        c.lineWidth = 6
        c.beginPath()
        c.arc(644, 620, 36 + i * 18, 0, TAU)
        c.stroke()
      }
      text(c, 'Available balance', 107, 405, 49, '#f9eeff', 'left')
      text(c, '$0.00', 97, 544, 159, 'white', 'left')
      text(c, 'Checking     ••••  0137', 107, 654, 37, '#faf7ff', 'left')
      text(c, 'Recent activity', 56, 836, 58, ink, 'left')
      for (const [i, label, price] of [
        [0, 'Rent', '−$850.00'],
        [1, 'Groceries', '−$38.50'],
        [2, 'Last coffee', '−$3.25'],
      ]) {
        const y = 953 + i * 148
        rect(c, 57, y - 47, 654, 112, 28, 'white')
        text(c, label, 91, y + 10, 42, ink, 'left')
        text(c, price, 677, y + 10, 42, red, 'right')
      }
    } else {
      logo(c, w / 2, 186, 1.25)
      rect(c, 47, 265, 674, 507, 42, '#ffe592')
      c.fillStyle = '#f4b74b'
      c.beginPath()
      c.ellipse(388, 683, 245, 38, 0, 0, TAU)
      c.fill()
      for (let i = 0; i < 5; i++)
        lemon(c, 212 + 85 * i, 489 - 83 * Math.sin((i * PI) / 4), 1.03, (i % 2 ? 1 : -1) * 0.5)
      rect(c, 172, 492, 430, 186, 8, '#a65325')
      for (let i = 0; i < 3; i++) rect(c, 163, 490 + 63 * i, 447, 55, 5, '#da853e')
      for (const x of [181, 564]) rect(c, x, 479, 34, 208, 3, '#f5b35c')
      rect(c, 279, 516, 213, 130, 20, cream)
      lemon(c, 382, 582, 0.74, -0.33)
      text(c, ordered ? 'Order confirmed!' : 'Fresh lemons', 384, 867, 82, ink, 'center', 692)
      text(c, '1 box', 384, 968, 68, green)
      text(c, ordered ? 'Arriving today' : 'Buy now, pay later', 384, 1055, 46, ink)
      rect(c, 65, 1132, 638, 142, 70, ordered ? green : red)
      text(c, ordered ? 'On its way!' : 'Place order', 384, 1206, 63, 'white')
      text(c, 'Box contains 1,000,000,000 lemons.', 384, 1335, 38, ink, 'center', 642)
    }
    const fg = mode === 'bank' ? '#ffffff' : ink
    text(c, '9:41', 76, 77, 37, fg, 'left')
    rect(c, 616, 61, 64, 33, 10, fg)
    rect(c, 683, 70, 5, 14, 2, fg)
    for (let k = 0; k < 4; k++) rect(c, 533 + k * 15, 86 - k * 7, 10, 9 + k * 7, 3, fg)
    rect(c, 280, 1400, 208, 11, 6, ink)
  })
}

function sketch() {
  return canvas(1024, 1024, (c, w, h) => {
    c.fillStyle = '#ffdf62'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffed91'
    c.fillRect(0, 130, w, h)
    c.save()
    c.translate(512, 204)
    c.rotate(-0.05)
    text(c, 'PLAN B', 0, 0, 146, '#273870')
    c.restore()
    const line = (x, y, a, b, color = '#273870', d = 15) => {
      c.strokeStyle = color
      c.lineWidth = d
      c.lineCap = 'round'
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(a, b)
      c.stroke()
    }
    line(304, 282, 715, 261, red, 11)
    for (const x of [268, 765]) line(x, 453, x - 8, 854)
    for (let i = 0; i < 9; i++) {
      const x = 233 + 62 * i
      c.fillStyle = i % 2 ? '#fffdf0' : red
      c.beginPath()
      c.moveTo(x, 481)
      c.lineTo(x + 31, 330)
      c.lineTo(x + 88, 330)
      c.lineTo(x + 62, 481)
      c.arc(x + 31, 481, 31, 0, PI)
      c.fill()
    }
    line(261, 330, 809, 330)
    line(261, 330, 232, 481)
    line(809, 330, 790, 481)
    rect(c, 236, 635, 548, 184, 18, '#fff4ce')
    line(209, 635, 831, 631)
    line(248, 834, 809, 822)
    text(c, 'LEMUN AID', 515, 733, 91, '#273870')
    for (const x of [389, 476]) {
      line(x, 560, x + 6, 627, red, 38)
      line(x + 15, 525, x + 4, 585, '#273870', 9)
    }
    text(c, '$1', 662, 570, 90, green)
    line(152, 388, 92, 348)
    line(159, 467, 70, 464)
    line(851, 401, 915, 353)
    line(856, 475, 953, 475)
    text(c, 'SELL LEMONADE!', 512, 935, 86, '#273870')
  })
}
function receipt() {
  return canvas(1400, 944, (c, w, h) => {
    c.fillStyle = '#fffbed'
    c.fillRect(0, 0, w, h)
    for (let x = 30; x < w; x += 39) rect(c, x, 18, 23, 11, 5, '#dfceaf')
    logo(c, 322, 138, 1.22)
    text(c, 'INVOICE   № 0001', 1305, 137, 55, ink, 'right')
    rect(c, 84, 213, 1228, 5, 2, ink)
    text(c, 'Fresh lemons', 93, 317, 76, ink, 'left')
    text(c, '1 BOX', 1304, 317, 64, ink, 'right')
    text(c, '1,000,000,000  ×  $1.00', 93, 413, 53, green, 'left')
    for (let x = 88; x < 1310; x += 33) rect(c, x, 497, 21, 4, 2, '#afa186')
    text(c, 'TOTAL DUE', 700, 583, 58, red)
    text(c, '$1,000,000,000', 700, 735, 178, ink, 'center', 1250)
    rect(c, 84, 837, 1228, 6, 2, ink)
  })
}
export function printed(p, x, y, z, w, h, map, flat = false) {
  const m = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
  return plane(p, x, y, z, w, h, m, flat)
}
export function openingProps() {
  const desk = group(scene, 22.58 + setback, 0.738, 16.1)
  const phone = group(desk, -0.051, 0, -0.113)
  phone.rotation.y = 0.08
  blob(phone, 0, 0.001, 0, 0.318, 0.55)
  box(phone, 0, 0.01, 0, 0.189, 0.02, 0.357, 0x353546, 0.009)
  box(phone, 0, 0.019, 0, 0.183, 0.004, 0.351, 0x131420, 0.002)
  box(phone, -0.096, 0.012, -0.066, 0.005, 0.009, 0.044, 0xc7bcbc, 0.002)
  const screens = ['bank', 'shop', 'ordered'].map(screen)
  const face = printed(phone, 0, 0.0213, 0, 0.176, 0.341, screens[0], true)
  box(phone, 0, 0.0218, -0.15, 0.053, 0.002, 0.012, 0x151321, 0.001)
  const tap = printed(
    phone,
    0.052,
    0.024,
    0.111,
    1,
    1,
    canvas(128, 128, (c) => {
      c.strokeStyle = '#fff'
      c.lineWidth = 9
      c.beginPath()
      c.arc(64, 64, 57, 0, TAU)
      c.stroke()
    }),
    true,
  )
  tap.renderOrder = 2
  const note = group(desk, 0.224, 0, -0.064)
  note.rotation.y = -0.14
  blob(note, 0, 0.001, 0, 0.36, 0.36)
  box(note, 0, 0.004, 0, 0.284, 0.006, 0.284, 0xf7ca58, 0.002)
  printed(note, 0, 0.0074, 0, 0.284, 0.284, sketch(), true)
  const bill = group(camera)
  printed(bill, 0, 0, 0, 1, 944 / 1400, receipt())
  const stamp = printed(
    bill,
    0.309,
    0.018,
    0.003,
    0.355,
    0.117,
    canvas(730, 246, (c, w, h) => {
      c.strokeStyle = red
      c.lineWidth = 18
      c.beginPath()
      c.roundRect(13, 13, w - 26, h - 26, 30)
      c.stroke()
      text(c, 'UNPAID', 365, 134, 181, red)
    }),
  )
  stamp.rotation.z = 0.17
  return { desk, phone, face, screens, bill, stamp, tap }
}
export function truckPrint() {
  return canvas(1536, 768, (c, w, h) => {
    c.fillStyle = green
    c.fillRect(0, 0, w, h)
    for (let x = -150; x < w; x += 133) {
      c.fillStyle = '#217757'
      c.beginPath()
      c.moveTo(x, 0)
      c.lineTo(x + 60, 0)
      c.lineTo(x + 310, h)
      c.lineTo(x + 250, h)
      c.fill()
    }
    lemon(c, 350, 396, 2.93, -0.45)
    text(c, 'SUNNY', 1018, 280, 230, cream)
    text(c, 'GROVE', 1018, 486, 230, yellow)
    text(c, 'WHOLESALE  CITRUS', 1018, 633, 66, cream)
  })
}

export function packingLabel(side) {
  return canvas(512, 512, (c, w, h) => {
    c.fillStyle = cream
    c.fillRect(0, 0, w, h)
    c.strokeStyle = green
    c.lineWidth = 10
    c.strokeRect(16, 16, 480, 480)
    if (side < 0) {
      lemon(c, 255, 238, 1.61, -0.31)
      text(c, 'SUNNY GROVE', 256, 413, 61, green)
    } else {
      text(c, 'CONTENTS', 256, 96, 64, ink)
      text(c, '1 BOX', 256, 228, 153, red)
      rect(c, 56, 313, 400, 6, 1, ink)
      for (let x = 70; x < 443; x += 11) rect(c, x, 351, Math.sin(x) * 3 + 6, 81, 0, ink)
    }
  })
}
