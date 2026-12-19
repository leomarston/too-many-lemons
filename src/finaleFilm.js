import { serviceHatch } from './serviceHatch.js'
import { camera, scene, group, canvas, clamp, ease, PI } from './core.js'
import { openingProps } from './introArt.js'
import { delivery } from './delivery.js'
export const runCue = 23.1
const lines = [
  [0.23, 2.3, 'One billion lemons.'],
  [2.34, 4.28, 'One billion dollars.'],
  [4.32, 6.14, 'Paid in full!'],
  [6.29, 8.42, 'Finally, it was over.'],
  [9.42, 11.66, 'Or so you thought.'],
  [11.95, 15.22, 'Your monthly subscription has been renewed!'],
  [16, 18.47, 'Another billion lemons?!'],
  [19.02, 22.7, 'You’ve got ninety seconds to cancel that order.'],
  [runCue, 24.45, 'RUN!'],
]
const closeLines = [
  [0.48, 3.5, 'Subscription… cancelled.'],
  [3.73, 5.47, 'And that, my friend,'],
  [5.5, 9.15, 'is why you always read the fine print.'],
]
const credits = [
  [9.18, 11.75, 'TOO MANY LEMONS', 'The Final Delivery'],
  [11.75, 14.45, 'ORIGINAL MUSIC', 'One Box  ·  The Final Delivery'],
  [14.45, 16.95, 'NO MORE DELIVERIES', 'Thanks for playing!'],
]
export const hatchStart = 19.06
export function finaleFilm(course) {
  const { desk, phone, face, bill, stamp, tap } = openingProps()
  const convoy = group(scene),
    truck = delivery().root
  convoy.add(truck)
  const trucks = [truck, ...Array.from({ length: 5 }, () => truck.clone())]
  convoy.add(...trucks.slice(1))
  for (const t of trucks)
    t.traverse((o) => {
      if (o.isInstancedMesh) o.visible = false
    })
  const hatch = serviceHatch(course)
  const paid = canvas(730, 246, (c, w, h) => {
    c.strokeStyle = c.fillStyle = '#08734b'
    c.lineWidth = 18
    c.beginPath()
    c.roundRect(13, 13, w - 26, h - 26, 30)
    c.stroke()
    c.font = '800 121px "Baloo 2"'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('PAID IN FULL', 365, 135, 657)
  })
  const unpaid = stamp.material.map
  tap.visible = false
  const alert = canvas(768, 1456, (c, w, h) => {
    c.fillStyle = '#30244a'
    c.beginPath()
    c.roundRect(0, 0, w, h, 64)
    c.fill()
    c.fillStyle = '#fffadd'
    c.font = '800 166px "Baloo 2"'
    c.textAlign = 'center'
    c.fillText('9:42', 385, 392)
    c.fillStyle = '#fff6df'
    c.beginPath()
    c.roundRect(46, 516, 676, 275, 40)
    c.fill()
    c.fillStyle = '#147356'
    c.font = '800 61px "Baloo 2"'
    c.fillText('Sunny Grove', 380, 616)
    c.fillStyle = '#342642'
    c.font = '800 54px "Baloo 2"'
    c.fillText('Your next delivery', 380, 719)
    c.fillStyle = '#f04731'
    c.beginPath()
    c.arc(681, 522, 58, 0, PI * 2)
    c.fill()
    c.fillStyle = 'white'
    c.fillText('1', 681, 542)
  })
  const screens = [false, true].map((done) =>
    canvas(768, 1456, (c, w, h) => {
      c.fillStyle = '#fff9e4'
      c.beginPath()
      c.roundRect(0, 0, w, h, 64)
      c.fill()
      function text(s, y, size, col = '#273248') {
        c.fillStyle = col
        c.font = '800 ' + size + 'px "Baloo 2"'
        c.textAlign = 'center'
        c.fillText(s, 384, y, 704)
      }
      text('SUNNY GROVE', 238, 73, '#087451')
      c.fillStyle = done ? '#0d8261' : '#db3832'
      c.beginPath()
      c.arc(384, 480, 157, 0, PI * 2)
      c.fill()
      text(done ? '✓' : '!', 555, 232, 'white')
      text('Subscription', 785, 93)
      text(done ? 'cancelled' : 'renewed!', 884, 101, done ? '#0d8261' : '#db3832')
      text(done ? 'Next delivery' : 'Arriving today', 1041, 58)
      text(done ? 'Never' : '1,000,000,000', 1155, 93)
      text(done ? 'Enjoy your day.' : 'lemons', 1222, 66)
      text(done ? 'Balance due   $0.00' : 'Monthly delivery', 1365, 48, '#537367')
    }),
  )
  const overlay = document.getElementById('finale'),
    subtitle = document.getElementById('finalLine'),
    credit = document.getElementById('finalCredit'),
    fade = document.getElementById('finalShade')
  function clean() {
    desk.visible = bill.visible = convoy.visible = false
    hatch.hide()
    subtitle.textContent = credit.innerHTML = ''
    fade.style.opacity = 0
    overlay.style.removeProperty('--bars')
    overlay.style.removeProperty('--shade')
  }
  clean()
  function shot(x, y, z, a, b, c, fov, roll = 0) {
    camera.position.set(x, y, z)
    camera.lookAt(a, b, c)
    camera.rotateZ(roll)
    camera.fov = Math.min(
      100,
      (Math.atan(Math.tan((fov * PI) / 360) * Math.max(1, 1.32 / camera.aspect)) * 360) / PI,
    )
    camera.updateProjectionMatrix()
  }
  function frame(t, closing) {
    const u = (a, b) => clamp((t - a) / (b - a))
    const line = (closing ? closeLines : lines).find(([a, b]) => a <= t && t < b)
    subtitle.textContent = line?.[2] || ''
    const card = closing && credits.find(([a, b]) => a <= t && t < b)
    const title = card ? '<small>' + card[2] + '</small>' + card[3] : ''
    if (credit.innerHTML !== title) credit.innerHTML = title
    if (card) credit.style.opacity = Math.min(u(card[0], card[0] + 0.19), 1 - u(card[1] - 0.19, card[1]))
    fade.style.opacity = closing ? Math.max(1 - u(0, 0.32), u(16.59, 17)) : 1 - u(0, 0.4)
    if (!closing && t >= runCue) {
      const remaining = 1 - ease(u(23.3, 24.65))
      overlay.style.setProperty('--bars', remaining * 6.5 + 'vh')
      overlay.style.setProperty('--shade', remaining)
    }
    desk.visible = closing ? t < 3.59 : t >= 8.44 && t < 15.45
    convoy.visible = !closing && t >= 15.45 && t < hatchStart
    if (closing || t < hatchStart) hatch.hide()
    bill.visible = !closing && t >= 2.08 && t < 6.24
    if (desk.visible) {
      face.material.map = !closing && t < 11.95 ? alert : screens[+closing]
      const p = closing ? u(0, 3.56) : ease(u(8.44, 12.37))
      phone.position.x = -0.051 + 0.0038 * Math.sin(124 * t) * (1 - p)
      const x = desk.position.x - 0.051,
        z = desk.position.z - 0.089,
        h = 0.61 - 0.118 * p
      shot(x + 0.01, h + 0.761, z + 0.06, x, 0.761, z, 47, -0.16 + 0.09 * p)
    } else if (closing) {
      const p = ease(u(3.59, 16.95))
      shot(
        3.9 - 1.74 * p,
        1.54 + 2.35 * p,
        14.69 + 7.28 * p,
        5.9 - 5.2 * p,
        1.25 + 0.34 * p,
        12.9 - 16 * p,
        49 + 9 * p,
      )
    } else if (t < 6.24) {
      const p = ease(u(0, 5.6))
      shot(-1.38 + 3.3 * p, 1.59 + 2.8 * p, -3.6 + 7.7 * p, -2.7, 1.56, -6.9, 36 + 18 * p)
      const size = Math.tan((camera.fov * PI) / 360) * 2 * Math.min(1.01, camera.aspect * 0.83)
      const slide = ease(u(2.08, 2.57)),
        age = Math.max(0, t - 5.12)
      bill.scale.setScalar(size)
      bill.position.set(0, (slide - 1) * size * 1.43 + 0.025, -1)
      bill.rotation.z = -0.036 + 0.2 * (1 - slide) + 0.035 * Math.sin(age * 46) * Math.exp(-10 * age)
      stamp.visible = t < 4.53 || t >= 4.98
      stamp.material.map = t < 4.53 ? unpaid : paid
      stamp.scale.setScalar(t < 4.53 ? 1 : 1 + 1.25 * (1 - ease(u(4.98, 5.12))))
    } else if (t < 8.44) {
      shot(3.94 - 0.62 * u(6.24, 8.44), 1.44, 18.9, 3, 1.31, 6, 57)
    } else if (convoy.visible) {
      const p = u(15.45, hatchStart),
        z = 9.6 + 22 * (1 - p) ** 1.66
      trucks.forEach((truck, i) => {
        truck.position.set(i % 2 ? -1.64 : 1.62, 0, z + i * 6.75)
        for (const wheel of truck.children)
          if (wheel.userData.radius) wheel.rotation.x = z / wheel.userData.radius
      })
      shot(-3.42 + 1.52 * p, 0.61 + 0.56 * p, 5.7, 1.12, 1.52, z, 39 + 16 * p, 0.041 * (1 - p))
    } else {
      hatch.update(t - hatchStart)
    }
  }
  return {
    frame,
    clean,
    get belowHatch() {
      return hatch.belowHatch
    },
  }
}
