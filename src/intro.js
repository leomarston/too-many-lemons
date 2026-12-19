import { camera, scene, clamp, ease, blob, V, PI } from './core.js'
import { openingTrack, ambience } from './sound.js'
import { openingProps } from './introArt.js'
import { paperCup } from './props.js'
import { delivery } from './delivery.js'
import { hillside, storyHill } from './hill.js'
const subtitles = [
  [0.48, 2.14, 'You had exactly…'],
  [2.23, 4.39, 'zero dollars.'],
  [4.5, 7.22, 'And one brilliant idea.'],
  [7.29, 9.42, 'Open a lemonade stand.'],
  [9.52, 11.23, 'A dollar a cup.'],
  [11.42, 13.31, 'How hard could it be?'],
  [13.49, 15.47, 'All you needed was a few lemons.'],
  [15.54, 18.48, 'So you ordered one box.'],
  [18.56, 21.39, 'You really should’ve read the fine print.'],
  [26.86, 30.29, 'One billion lemons.'],
  [30.55, 34.52, 'And now, you’re a billion dollars in debt.'],
  [34.59, 35.76, 'To break even,'],
  [35.76, 39.68, 'you’ll have to sell every last one.'],
  [40.02, 42.39, 'Better start squeezing.'],
]
const $ = (id) => document.getElementById(id)
const span = (t, a, b) => clamp((t - a) / (b - a))
const tween = (a, b, f) => a + (b - a) * f
const position = V(),
  aim = V()
export const duration = 43
export function makeIntro() {
  const props = openingProps(),
    van = delivery()
  const { desk, phone, face, screens, bill, stamp } = props
  const cup = paperCup(scene, 6.85, 0.907, 13.07),
    shadow = blob(scene, 6.85, 0.912, 13.07, 0.3, 0.3)
  const logo = $('logo').cloneNode(true)
  logo.removeAttribute('id')
  logo.className = 'openingTitle'
  $('film').append(logo)
  let restoreHill,
    old,
    track,
    paused = false,
    playing = false,
    time = 0,
    preview = false
  function shot(a, b, target, end, p, angle, roll = 0) {
    position.fromArray(a)
    aim.fromArray(target)
    if (b) position.lerp(V(...b), p)
    if (end) aim.lerp(V(...end), p)
    camera.position.copy(position)
    camera.lookAt(aim)
    camera.rotateZ(roll)
    const tall = Math.max(1, 1.23 / camera.aspect)
    camera.fov = Math.min(102, (2 * Math.atan(Math.tan((angle * PI) / 360) * tall) * 180) / PI)
    camera.updateProjectionMatrix()
  }
  function show(t) {
    hillside.visible = t >= 27.24
    const cut = t < 7.2 || (t >= 13.4 && t < 21.34)
    desk.visible = cut
    van.root.visible = t >= 21.34 && t < 27.24
    cup.visible = shadow.visible = (t >= 9.45 && t < 13.4) || (t >= 34.64 && t < 39.26)
    bill.visible = t >= 30.22 && t < 34.64
    logo.hidden = t < 39.33
    const u = (a, b) => span(t, a, b)
    const caption = subtitles.find(([a, b]) => a <= t && t < b)
    $('line').textContent = caption?.[2] || ''
    $('line').style.opacity = caption
      ? Math.min(u(caption[0], caption[0] + 0.09), 1 - u(caption[1] - 0.09, caption[1]))
      : 0
    $('shade').style.opacity = Math.max(
      1 - u(0, 0.48),
      0.96 * u(26.99, 27.24) * (1 - u(27.24, 27.48)),
      u(42.46, 43),
    )
    $('film').style.setProperty('--elapsed', (100 * t) / duration + '%')
    if (cut) {
      // Top-down dolly across the coffee table. Keep the camera just off
      // the vertical to give the paper and the edge of the phone depth.
      const order = t > 13
      const note = ease(u(4.44, 5.37))
      const zoom = ease(u(19.68, 20.32))
      const click = u(16.92, 17.22)
      phone.position.y = order
        ? -0.004 * Math.sin(PI * click)
        : 0.0015 * Math.sin(131 * t) * (1 - u(0.4, 0.74))
      props.tap.visible = t > 16.85 && t < 17.32
      if (props.tap.visible) {
        const r = u(16.85, 17.32)
        props.tap.scale.setScalar(0.014 + r * 0.069)
        props.tap.material.opacity = (1 - r) * 0.85
      }
      face.material.map = screens[order ? (t < 17.08 ? 1 : 2) : 0]
      const x = desk.position.x + (order ? -0.051 + zoom * 0.012 : tween(-0.053, 0.224, note))
      const z = desk.position.z + (order ? -0.102 + 0.126 * zoom : tween(-0.156, -0.044, note))
      const height = order
        ? 0.58 - 0.065 * u(13.4, 19.68) - 0.347 * zoom - 0.01 * u(20.32, 21.34)
        : 0.69 - 0.3 * u(0, 4.5) + 0.078 * note - 0.024 * u(5.4, 7.2)
      const roll = order ? 0.048 - 0.124 * u(13.4, 19.9) : -0.14 + 0.22 * u(0, 7.2)
      shot([x + 0.018, height + 0.761, z + height * 0.21], null, [x, 0.761, z], null, 0, 47, roll)
    } else if (t < 9.45) {
      const p = u(7.2, 9.45)
      shot([2.74, 1.24, 14.18], [3.78, 1.13, 13.59], [6.94, 1.25, 13.05], [6.94, 1.18, 13.05], p, 49)
    } else if (t < 13.4) {
      const p = ease(u(9.45, 13.4))
      const age = Math.max(0, t - 9.8)
      cup.position.y =
        0.909 +
        0.404 * (1 - u(9.45, 9.8) ** 2) +
        Math.abs(Math.sin(age * 21)) * 0.047 * Math.exp(-age * 7)
      cup.rotation.z = -0.1 * Math.sin(age * 19) * Math.exp(-age * 5)
      shot([5.9, 1.205, 13.79], [5.77, 1.14, 13.11], [6.78, 1.032, 13.49], [6.84, 1.06, 13.32], p, 36)
    } else if (van.root.visible) {
      van.animate(t)
      if (t < 23.52) {
        const p = ease(u(21.34, 23.52))
        shot(
          [-2.92, 0.57, 3.97],
          [-4.16, 1.46, 5.66],
          [1.51, 1.39, van.root.position.z - 0.5 + p * 0.67],
          null,
          p,
          46,
          -0.04 * (1 - p),
        )
      } else {
        const p = u(23.52, 27.24),
          j = Math.sin(46 * t) * 0.021 * ease(u(24.32, 24.72))
        shot(
          [1.5, 1.73, 9.53],
          [1.56, 0.37, 11.58],
          [1.5, 1.97 + j, 6.08],
          [1.5, 0.39 + j, 7.21],
          ease(p),
          44 + 14 * p,
        )
      }
    } else if (t < 34.64) {
      const rise = ease(u(27.92, 30.48))
      shot(
        [-1.64, 1.68, -3.6],
        [4.5, 12.4, 9.6],
        [-2.68, 1.48, -6.91],
        [0, 14, -42],
        rise,
        34 + 25 * rise,
        -0.035 * (1 - rise),
      )
      if (bill.visible) {
        const p = ease(u(30.22, 30.72)),
          age = Math.max(0, t - 33.13)
        const size = Math.tan((camera.fov * PI) / 360) * 2 * Math.min(1.02, camera.aspect * 0.85)
        bill.scale.setScalar(size)
        bill.position.set(0, (p - 1) * size * 1.3 + 0.028, -1)
        bill.rotation.set(
          -0.13 * (1 - p),
          0,
          0.034 + (1 - p) * 0.29 + 0.025 * Math.sin(t * 44) * Math.exp(-age * 12) * (age > 0),
        )
        stamp.visible = t > 33.02
        stamp.scale.setScalar(1 + 1.15 * (1 - ease(u(33.02, 33.13))))
      }
    } else if (t < 39.26) {
      const p = ease(u(34.64, 39.26))
      shot(
        [5.89, 1.06, 13.87],
        [3.62, 1.41, 15.84],
        [6.71, 1.04, 13.73],
        [6.84, 1.12, 13.03],
        p,
        29 + p * 24,
      )
    } else {
      const p = ease(u(39.26, 42.86))
      shot([2.5, 2.68, 16.1], [3.83, 1.59, 19.85], [2.1, 3.51, -7], [4.8, 3.98, -7], p, 55 + 8 * p)
      const age = Math.max(0, t - 39.33)
      logo.style.transform =
        'translate(-50%,-50%) rotate(-3deg) scale(' +
        (1 - 0.4 * Math.exp(-8 * age) * Math.cos(age * 15)) +
        ')'
    }
  }
  function finish() {
    restoreHill()
    track?.stop()
    desk.visible = van.root.visible = cup.visible = shadow.visible = bill.visible = false
    $('film').hidden = true
    playing = paused = false
    camera.position.copy(old.position)
    camera.quaternion.copy(old.rotation)
    camera.fov = old.fov
    camera.updateProjectionMatrix()
    ambience(false)
  }
  return {
    get playing() {
      return playing
    },
    get paused() {
      return paused
    },
    get preview() {
      return preview
    },
    get time() {
      return time
    },
    begin(replay) {
      old = { position: camera.position.clone(), rotation: camera.quaternion.clone(), fov: camera.fov }
      restoreHill = storyHill()
      preview = replay
      van.reset()
      playing = true
      time = 0
      $('film').hidden = false
      $('filmPause').hidden = true
      ambience('home')
      track = openingTrack()
      show(0)
    },
    pause(v) {
      paused = v
      $('filmPause').hidden = !v
    },
    advance(dt) {
      if (!paused) {
        time = track.time(dt)
        show(time)
      }
      return time >= duration
    },
    finish,
  }
}
