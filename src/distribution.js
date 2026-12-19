// The route uses distance along -Z. Obstacles and the simulation share the
// same dimensions so a sliding crate or press never has an invisible hitbox.
import { T, PI, clamp, ease, group, box, cyl, rod, ring, bake, canvas, plane, blob, label } from './core.js'
import { fruit, fruitGeometry, skin } from './citrus.js'
import { truckPrint } from './introArt.js'
import { fx } from './sound.js'

// Match the sightline of the last film frame to the first playable frame.
export const entry = { roof: 9, shaftDepth: 9, eye: 1.64, pitch: -0.187, fov: 72 }
export const gates = [0, 78, 152, 234, 325]
export const drop = (s) => -clamp(s - 154, 0, 76) * 0.245
export const gaps = [
  [16, 18.1],
  [33, 35.5],
  [53, 55.3],
  [68, 70.45],
  [265, 267.3],
  [302, 304.35],
]
const presses = [94, 107, 120, 132, 144]
const coal = 0x1e283e,
  steel = 0x61728a,
  silver = 0xa1b6bc,
  amber = 0xffb11b,
  ruby = 0xd53524,
  mint = 0x008977
const lit = (color) => new T.MeshBasicMaterial({ color })
const ivory = lit(0xfff6c4),
  lime = lit(0x70ffc0),
  coral = lit(0xff4836)
const mat = (map) => new T.MeshLambertMaterial({ map })
function beltTexture() {
  const map = canvas(512, 256, (c, w, h) => {
    c.fillStyle = '#22303c'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 8; i++) {
      c.fillStyle = '#445569'
      c.fillRect(0, i * 32, w, 29)
      c.fillStyle = '#617383'
      c.fillRect(0, i * 32, w, 2)
      for (let x of [12, w - 17]) {
        c.fillStyle = '#192433'
        c.fillRect(x, i * 32 + 9, 5, 11)
      }
    }
    for (let x of [31, w - 38]) {
      c.fillStyle = '#ffbe36'
      c.fillRect(x, 0, 7, h)
    }
    c.lineWidth = 16
    c.strokeStyle = '#acddd1'
    for (let y of [92, 151]) {
      c.beginPath()
      c.moveTo(177, y + 39)
      c.lineTo(256, y)
      c.lineTo(335, y + 39)
      c.stroke()
    }
  })
  return map
}
const hazard = mat(
  canvas(512, 64, (c, w, h) => {
    c.fillStyle = '#222337'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ffbd24'
    for (let i = -1; i < 8; i++) {
      c.beginPath()
      c.moveTo(i * 64, 64)
      c.lineTo(i * 64 + 35, 0)
      c.lineTo(i * 64 + 67, 0)
      c.lineTo(i * 64 + 32, 64)
      c.fill()
    }
  }),
)
function slats(p, w, h, z, y) {
  plane(p, 0, y, z, w, h, hazard)
}
function arch(p, s, color) {
  const g = group(p, 0, drop(s), -s)
  for (const a of [-1, 1]) {
    box(g, a * 4.13, 2.54, 0, 0.52, 5.24, 0.54, coal)
    box(g, a * 4.13, 2.7, 0.28, 0.23, 4.8, 0.05, color)
    box(g, a * 4.13, 2.56, 0.316, 0.065, 3.8, 0.019, ivory)
  }
  // A slim illuminated crossbeam keeps the gates legible without signboards.
  box(g, 0, 4.96, 0, 8.78, 0.5, 0.56, coal, 0.07)
  box(g, 0, 4.96, 0.28, 8.46, 0.17, 0.04, color)
  box(g, 0, 4.72, 0.28, 8.65, 0.064, 0.06, lime)
}
function crates(p, s, side, width, high) {
  const g = group(p, side * (3.8 - width / 2), drop(s), -s)
  if (s > 154 && s < 230) g.rotation.x = -Math.atan(0.245)
  const h = high ? 2.12 : 0.72
  box(g, 0, h / 2, 0, width, h, 1.03, 0x894221, 0.048)
  for (let j = 0; j < (high ? 6 : 2); j++)
    box(g, 0, j * 0.35 + 0.18, 0.53, width - 0.06, 0.328, 0.068, j % 2 ? 0xc27237 : 0xde8940, 0.018)
  for (const x of [-1, 1]) box(g, x * (width / 2 - 0.14), h / 2, 0.583, 0.21, h, 0.093, 0xf0af5d, 0.02)
  box(g, 0, h - 0.052, 0, width, 0.12, 1.15, 0xf7af50)
  slats(g, width, 0.18, 0.64, h - 0.135)
  if (high) label(g, 0, 1, 0.59, 1.72, 0.7, side < 0 ? '▶ ▶ ▶' : '◀ ◀ ◀', '#9d261c', '#fff8d8', 128)
}
export function factory() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(72, 1, 0.045, 130)
  scene.background = new T.Color(0x3a4058)
  scene.fog = new T.FogExp2(0x454864, 0.0225)
  scene.add(new T.HemisphereLight(0xfff7ee, 0xffceb8, 1.83))
  const sun = new T.DirectionalLight(0xffe9c1, 2.05)
  sun.position.set(-6, 10, 5)
  scene.add(sun)
  const rim = new T.DirectionalLight(0x8bdfff, 1.43)
  rim.position.set(6, 3, -6)
  scene.add(rim)
  const floor = group(scene),
    barriers = [],
    crushers = []
  const logo = mat(truckPrint())
  const texture = beltTexture(),
    rubber = mat(texture)
  const wall = mat(
    canvas(256, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      g.addColorStop(0, '#263c51')
      g.addColorStop(0.53, '#627b88')
      g.addColorStop(1, '#203341')
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#263744'
      c.fillRect(0, 0, 256, 4)
      c.fillRect(0, 0, 4, 256)
      for (const x of [10, 244]) for (const y of [11, 245]) c.fillRect(x, y, 4, 4)
    }),
  )
  const tunnel = (start, end, color) => {
    const len = Math.hypot(end - start, drop(end) - drop(start)),
      g = group(floor, 0, drop(start), -start)
    g.rotation.x = Math.atan2(drop(end) - drop(start), end - start)
    if (start < 0) {
      // The hatch opens over the first arrows, right where the runner spawns.
      box(floor, 0, entry.roof, (-start + 2) / 2, 23, 0.32, -start - 2, coal)
      box(floor, 0, entry.roof, -(end + 2) / 2, 23, 0.32, end - 2, coal)
      for (const side of [-1, 1]) {
        box(floor, side * 6.75, entry.roof, 0, 9.5, 0.32, 4, coal)
        box(floor, side * 2.08, entry.roof - 0.17, 0, 0.16, 0.15, 4.32, mint)
        box(floor, 0, entry.roof - 0.17, side * 2.08, 4, 0.15, 0.16, amber)
      }
    } else box(g, 0, entry.roof, -len / 2, 23, 0.32, len, coal)
    box(g, 0, -5.35, -len / 2, 23, 0.5, len, 0x302538)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++)
        rod(
          g,
          [side * (5.9 + i * 0.75), 7.64, 0],
          [side * (5.9 + i * 0.75), 7.64, -len],
          0.26,
          i === 1 ? color : steel,
        )
      box(g, side * 6.23, -0.39, -len / 2, 3.8, 0.53, len, coal)
      box(g, side * 6.23, -0.09, -len / 2, 3.7, 0.09, len, steel)
      box(g, side * 4.55, 0.015, -len / 2, 0.18, 0.24, len, amber)
      box(g, side * 8, 0.08, -len / 2, 0.19, 0.38, len, amber)
      box(g, side * 4.23, -2.3, -len / 2, 0.09, 0.055, len, coral)
      for (let h of [1.19, 1.57, 6.12])
        rod(g, [side * 8.95, h, 0], [side * 8.95, h, -len], 0.13, h > 6 ? amber : steel)
      box(g, side * 8.62, 5.83, -len / 2, 2.11, 0.18, len, steel)
      box(g, side * 7.68, 5.67, -len / 2, 0.11, 0.11, len, coal)
      box(g, side * 7.68, 6.73, -len / 2, 0.093, 0.09, len, amber)
      for (let j = 0; j < Math.ceil(len / 6); j++) {
        const z = (-(j + 0.5) * len) / Math.ceil(len / 6)
        plane(g, side * 10, 2.3, z, len / Math.ceil(len / 6) + 0.02, 14, wall).rotation.y = (-side * PI) / 2
        box(g, side * 8.64, 3.12, z, 0.58, 12, 0.51, color)
        for (let a of [-2, 0, 2]) box(g, side * 7.68, 6.27, z + a, 0.082, 1.04, 0.082, amber)
        box(g, side * 8.64, 3.18, z, 0.65, 1.05, 0.63, steel)
        box(g, side * 8.32, 3.18, z, 0.04, 0.7, 0.27, ivory)
        // Service galleries and ribbed intake vents along the outer walls.
        const vent = group(g, side * 9.42, 2.22, z + 1.39)
        box(vent, 0, 0, 0, 0.16, 2.93, 1.96, coal)
        for (let k = -3; k <= 3; k++)
          box(vent, -side * 0.14, k * 0.38, 0, 0.25, 0.115, 1.89, steel).rotation.z = -side * 0.28
        for (const dir of [-1, 1]) {
          rod(g, [side * 9.05, 4.85, z + dir * 1.5], [side * 9.05, 6.62, z + dir * 1.5], 0.19, steel)
          cyl(g, side * 9.05, 5.05, z + dir * 1.5, 0.255, 0.255, 0.145, silver)
          box(g, side * 4.82, 7.05, z + dir * 1.15, 0.1, 0.78, 1.72, coal)
          box(g, side * 4.75, 7.05, z + dir * 1.15, 0.07, 0.105, 1.57, ivory)
        }
        rod(g, [side * 8.51, 4.9, z], [side * 5.52, 8.45, z], 0.13, steel)
        if (j % 3 === 0) plane(g, side * 8.11, 4.2, z, 4.49, 2.245, logo).rotation.y = (-side * PI) / 2
      }
    }
    for (let j = 0; j < len; j += 6) {
      if (Math.abs(start + j) < 2.3) continue
      box(g, 0, 8.55, -j, 20, 0.4, 0.4, steel)
      for (let x of [-2.98, 2.98]) {
        box(g, x, 8.19, -j, 2.85, 0.34, 0.78, coal)
        box(g, x, 8, -j, 2.63, 0.11, 0.65, ivory)
      }
      box(g, 0, -3.31, -j, 16, 0.38, 0.34, steel)
    }
  }
  tunnel(-20, 78, mint)
  tunnel(78, 154, ruby)
  tunnel(154, 230, amber)
  tunnel(230, 340, 0x087786)
  for (const [i, color] of [mint, ruby, amber, mint, ruby].entries())
    arch(floor, i === 0 ? 11.3 : gates[i] + (i === 4 ? 5 : 0), color)
  // Floor panels are separate spans, including actual open pits.
  let entryBelt
  const stretch = (a, b) => {
    const len = Math.hypot(b - a, drop(b) - drop(a)),
      g = group(floor, 0, drop(a), -a)
    g.rotation.x = Math.atan2(drop(b) - drop(a), b - a)
    const slide = a === 154
    box(g, 0, -0.285, -len / 2, 7.8, 0.55, len, slide ? 0xc86516 : coal)
    for (const side of [-1, 1]) {
      box(
        g,
        side * 3.88,
        slide ? 0.51 : 0.04,
        -len / 2,
        0.18,
        slide ? 1.26 : 0.22,
        len,
        slide ? amber : steel,
      )
      box(g, side * 3.88, slide ? 1.16 : 0.155, -len / 2, 0.116, 0.047, len, slide ? ivory : lime)
    }
    if (slide) {
      box(g, 0, -0.042, -len / 2, 7.66, 0.08, len, 0xfdb638)
      for (let x of [-1, 1])
        for (let j = 0; j < len; j += 3.6) {
          box(g, x * 3.75, 0.64, -j, 0.04, 1.05, 0.17, 0xffe675)
          box(g, x * 3.755, 0.15, -j, 0.115, 0.14, 3.48, 0xea8218)
        }
      for (let j = 0; j < len - 2; j += 4)
        for (let x of [-1, 1]) {
          box(g, x * 0.56, 0.019, -j - 1, 1.38, 0.027, 0.27, 0xffed99).rotation.y = -x * 0.53
          box(g, x * 3.31, 0.019, -j - 1, 0.14, 0.027, 2.65, 0xfff0b8)
        }
    } else {
      const surf = plane(g, 0, 0, -len / 2, 7.73, len, rubber, true)
      const uv = surf.geometry.attributes.uv
      for (let i = 0; i < uv.count; i++) uv.setY(i, (uv.getY(i) * len) / 4.6)
      if (a < 0) {
        // Share geometry and the scrolling texture with the view down from the lawn.
        entryBelt = surf.clone()
        entryBelt.position.add(g.position)
        entryBelt.material = new T.MeshBasicMaterial({ map: texture, fog: false, color: 0xfff7ed })
      }
    }
    if (gaps.some((v) => v[0] === b)) {
      plane(g, 0, 0.015, -len + 0.44, 7.59, 0.85, hazard, true)
      box(g, 0, -0.21, -len, 7.64, 0.22, 0.1, coral)
    }
    if (gaps.some((v) => v[1] === a)) {
      slats(g, 7.7, 0.45, 0.013, -0.26)
      box(g, 0, 0.025, 0, 7.59, 0.046, 0.23, lime)
    }
  }
  for (const [a, b] of [
    [-20, 16],
    [18.1, 33],
    [35.5, 53],
    [55.3, 68],
    [70.45, 154],
    [154, 230],
    [230, 265],
    [267.3, 302],
    [304.35, 340],
  ])
    stretch(a, b)
  for (const [s, side, width] of [
    [26, 0, 7.64],
    [43, 0, 7.64],
    [86, 0, 7.64],
    [165, -1, 4.7],
    [179, 1, 4.8],
    [193, -1, 5],
    [207, 1, 5],
    [219, -1, 4.8],
    [249, 0, 7.64],
    [280, -1, 4.84],
    [291, 1, 4.7],
    [314, 0, 7.64],
  ]) {
    crates(floor, s, side, width, side !== 0)
    barriers.push({ s, side, width })
    const shade = blob(floor, side * (3.8 - width / 2), drop(s) + 0.03, -s, width * 1.5, 2.8)
    if (s > 154 && s < 230) shade.rotation.x -= Math.atan(0.245)
  }
  for (const [i, s] of presses.entries()) {
    const side = i % 2 === 0 ? -1 : 1,
      x = side * 1.24
    for (let side of [-1, 1]) {
      box(floor, 4.1 * side, 3.26, -s, 0.48, 6.62, 1.16, ruby, 0.045)
      box(floor, 4.1 * side, 1.44, -s + 0.63, 0.31, 2.2, 0.1, ivory)
    }
    box(floor, 0, 6.52, -s, 8.61, 0.84, 2.24, ruby, 0.065)
    const head = group(scene, x, 0, -s)
    for (const dx of [-1.4, 1.4]) {
      cyl(head, dx, 3, 0, 0.25, 0.25, 5.04, silver)
      cyl(floor, x + dx, 5.42, -s, 0.42, 0.42, 1.9, coal)
      cyl(floor, x + dx, 4.57, -s, 0.47, 0.47, 0.22, amber)
    }
    box(head, 0, 0.12, 0, 5.16, 0.24, 2.33, coal, 0.05)
    box(head, 0, 0.57, 0, 5.05, 0.75, 2.25, ruby, 0.07)
    for (let side of [-1, 1]) {
      cyl(head, side * 1.4, 0.97, 0, 0.53, 0.62, 0.14, coal)
      cyl(head, side * 1.4, 1.1, 0, 0.45, 0.45, 0.16, steel)
      for (let j = 0; j < 3; j++) cyl(head, side * 1.4, 1.25 + j * 0.14, 0, 0.35, 0.35, 0.065, coal)
      for (let i = 0; i < 6; i++)
        rod(
          head,
          [side * (0.26 + i * 0.387), 0.203, 1.12],
          [side * (0.26 + i * 0.387), 0.203, 1.164],
          0.052,
          silver,
          0.052,
          8,
        )
    }
    slats(head, 5, 0.31, 1.14, 0.49)
    bake(head)
    const glow = box(scene, x, 0.91, -s + 1.15, 4.47, 0.08, 0.08, coral)
    const shade = blob(scene, x, 0.039, -s, 7, 4)
    plane(floor, x, 0.012, -s, 5.11, 2.4, hazard, true)
    for (const dz of [2.6, 3.6, 4.6]) box(floor, -side * 2.63, 0.034, -s + dz, 1.43, 0.035, 0.38, lime)
    crushers.push({ s, x, head, glow, shade })
  }
  // A raised, illuminated stop button under a mechanical destination board.
  box(floor, 0, drop(335) + 3.5, -335, 20, 12, 2, coal)
  plane(floor, 0, drop(335) + 5.95, -333.94, 3.3, 1.65, logo)
  for (let side of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      box(floor, side * (3.88 + i * 0.56), drop(335) + 3.6, -333.8, 0.276, 9, 0.22, steel)
    for (let i = 0; i < 6; i++)
      box(floor, side * 3.53, drop(335) + 1.18 + i * 0.87, -333.7, 0.095, 0.55, 0.12, ivory)
  }
  const desk = group(floor, 0, drop(330), -330)
  box(desk, 0, 0.47, 0, 3.01, 0.96, 1.58, mint, 0.08)
  box(desk, 0, 0.95, 0, 3.23, 0.21, 1.68, silver, 0.06)
  cyl(desk, 0, 1.09, 0, 0.72, 0.76, 0.15, coal, 48)
  ring(desk, 0, 1.19, 0, 0.64, 0.057, ivory)
  const button = group(scene, 0, drop(330) + 1.18, -330)
  cyl(button, 0, 0.105, 0, 0.559, 0.567, 0.34, ruby, 48)
  cyl(button, 0, 0.28, 0, 0.505, 0.56, 0.075, 0xff5035, 48)
  label(button, 0, 0.32, 0, 0.82, 0.34, 'STOP', '#ff5035', '#ffffff', 173).rotation.x = -PI / 2
  box(desk, 0, 2.99, -0.99, 6.68, 2.6, 0.3, coal, 0.11)
  for (let x of [-1, 1]) box(desk, x * 1.23, 1.71, -0.99, 0.126, 2.75, 0.134, steel)
  for (let x of [-1, 1]) {
    for (let j = 0; j < 3; j++) box(desk, x * 1.31, 0.31 + j * 0.164, 0.8, 0.22, 0.079, 0.035, coal)
    for (let i = 0; i < 4; i++)
      cyl(desk, x * 1.12, 1.09, -0.34 + i * 0.197, 0.067, 0.067, 0.055, i < 3 ? lime : amber)
    for (let y of [2.05, 3.91]) rod(desk, [x * 3.28, y, -0.93], [x * 3.28, y, -0.79], 0.044, steel, 0.044, 8)
  }
  const board = canvas(1536, 560, () => {})
  plane(desk, 0, 2.99, -0.82, 6.45, 2.33, new T.MeshBasicMaterial({ map: board }))
  // Project the same red button and answer panels that are drawn on the desk.
  // Return device-independent coordinates, including the approach animation.
  function deskTargets() {
    camera.updateMatrixWorld()
    const project = (x, y, z) => new T.Vector3(x, y, z).project(camera)
    const stop = project(button.position.x, button.position.y + .17, button.position.z)
    const answer = side => project(side * 6.45 * 352.5 / 1536,
      desk.position.y + 2.99 - 2.33 * 144 / 560, desk.position.z - .82)
    return { stop, left:answer(-1), right:answer(1) }
  }
  let previous
  function display(step, choice) {
    if (previous === step * 2 + choice) return
    previous = step * 2 + choice
    const c = board.image.getContext('2d')
    c.fillStyle = '#113c39'
    c.fillRect(0, 0, 1536, 560)
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    const line = (str, y, size, color, x = 768) => {
      c.fillStyle = color
      c.font = '800 ' + size + 'px "Baloo 2"'
      c.fillText(str, x, y, 1450)
    }
    line('SUNNY GROVE   /   MONTHLY DELIVERY', 81, 58, '#86ebba')
    line(
      ['Cancel subscription', 'Are you sure?', 'How about 10% off?', 'Subscription cancelled'][step],
      239,
      135,
      '#fffae7',
    )
    if (step === 0 || step === 3)
      line(step === 0 ? 'PRESS THE RED BUTTON' : 'NO MORE DELIVERIES', 424, 81, '#ffdc4a')
    else
      for (let j = 0; j < 2; j++) {
        const x = 415 + 705 * j
        c.fillStyle = choice === j ? '#ffce39' : '#1e5c52'
        c.beginPath()
        c.roundRect(x - 323, 343, 646, 162, 58)
        c.fill()
        line(
          (step === 1 ? ['Yes, cancel', 'Go back'] : ['Take deal', 'NO!'])[j],
          435,
          85,
          choice === j ? '#35211a' : '#fff7dc',
          x,
        )
      }
    board.needsUpdate = true
  }
  display(0, 0)
  bake(floor)
  const big = group(scene)
  const giant = fruit(big, 0, 0, 0, true)
  giant.scale.setScalar(36)
  const sh = blob(scene, 0, 0, 0, 8, 6.4)
  const flowing = new T.InstancedMesh(fruitGeometry(12, 9), skin, 2048)
  flowing.frustumCulled = false
  scene.add(flowing)
  const dummy = new T.Object3D()
  // Overflow from the two delivery lines rains down beside the terminal.
  const overflow = new T.InstancedMesh(flowing.geometry, skin, 140)
  overflow.frustumCulled = false
  scene.add(overflow)
  function move(time, s, behind, pressure) {
    overflow.visible = pressure > 0
    if (overflow.visible) {
      const count = pressure === 1 ? 62 : 140
      overflow.count = count
      for (let j = 0; j < count; j++) {
        const age = (time + j * 0.457) % 1.76
        const side = j % 2 === 0 ? 1 : -1
        const z = -330 - 1.68 * Math.cos(j * 37.4)
        const x = side * (2.67 + 0.58 * Math.cos(j * 57) + 0.65 * age)
        const bounce = age - 1.17
        const h = bounce < 0 ? 7.02 - 4.905 * age * age : 0.305 + 2.87 * bounce - 4.905 * bounce * bounce
        dummy.position.set(x, drop(330) + h, z)
        dummy.rotation.set(time * 6 + j, j * 3 + time, age * 5)
        dummy.scale.setScalar(1.31 + 0.61 * Math.sin(j * 7.1))
        dummy.updateMatrix()
        overflow.setMatrixAt(j, dummy.matrix)
      }
      overflow.instanceMatrix.needsUpdate = true
    }
    texture.offset.y = -time * 0.44
    for (const [j, p] of crushers.entries()) {
      const u = (time * 0.38 + j * 0.32) % 1
      const h = 3.67 * (1 - ease((u - 0.45) / 0.12) + ease((u - 0.79) / 0.21))
      if (h < 0.02 && p.height > 0.02 && Math.abs(p.s - s) < 14) fx('detent', 1.35)
      p.height = h
      p.head.position.y = h
      p.glow.position.y = h + 0.86
      p.glow.material = u < 0.29 ? lime : coral
      p.shade.scale.setScalar(1 - h * 0.12)
    }
    sh.visible = big.visible = behind > 180
    if (big.visible) {
      big.position.set(0.2 * Math.sin(time * 4), drop(behind) + 2.58, -behind)
      big.rotation.x = -behind / 2.6
      sh.position.set(0, drop(behind) + 0.043, -behind)
    }
    let n = 0
    for (let side of [-1, 1])
      for (let j = 0; j < 128; j++) {
        const pos = s - 26 + ((j * 0.8 - time * 3.4 - s + 20480) % 102.4)
        for (let k = 0; k < 8; k++) {
          dummy.position.set(
            side * (4.93 + k * 0.389 + 0.11 * Math.sin(j * 23 + k)),
            drop(pos) + 0.163 + 0.018 * Math.sin(j + k + time * 3),
            -pos + 0.32 * Math.cos(j * 12 + k * 23),
          )
          dummy.rotation.set(time * 3 + k + j * 0.34, j * 7 + k, 0.03 * j)
          dummy.scale.setScalar(2.37 + 0.23 * Math.sin(j + k))
          dummy.updateMatrix()
          flowing.setMatrixAt(n++, dummy.matrix)
        }
      }
    flowing.instanceMatrix.needsUpdate = true
  }
  return { scene, camera, move, button, display, deskTargets, crushers, barriers, entryBelt }
}
