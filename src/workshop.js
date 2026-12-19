import { maple, studs, floorFinish } from './finish.js'
import {
  T,
  PI,
  TAU,
  tube,
  group,
  box,
  rod,
  ring,
  cyl,
  ball,
  blob,
  scene,
  block,
  canvas,
  plane,
  bake,
  white,
  red,
  dark,
  metal,
  clamp,
  ease,
} from './core.js'
import { fx } from './sound.js'

const graphite = 0x34373e,
  enamel = 0xbc2825,
  pine = 0xd89855,
  butter = 0xffc44b
export const door = { x: 15.16, z: 9.35, y: 1.23 },
  bench = { x: 20.97, z: 9.35, y: 1.2 }
export function plaque(p, x, y, z, w, h, text, bg = '#234840', fg = '#fff4d9', scale = 0.72) {
  const t = canvas(768, Math.round((768 * h) / w), (c, W, H) => {
    c.fillStyle = bg
    c.fillRect(0, 0, W, H)
    c.strokeStyle = fg + 'ad'
    c.lineWidth = H * 0.026
    c.beginPath()
    c.roundRect(0.06 * H, 0.06 * H, W - 0.12 * H, 0.88 * H, 0.075 * H)
    c.stroke()
    c.fillStyle = fg
    c.textBaseline = 'middle'
    c.textAlign = 'center'
    c.font = '800 ' + Math.round(H * scale) + 'px "Baloo 2"'
    c.fillText(text, W / 2, H * 0.52, W * 0.94)
  })
  return plane(p, x, y, z, w, h, new T.MeshBasicMaterial({ map: t }))
}
export function garage(state) {
  const bay = group(scene, 18.4, 0, 9.35)
  bay.rotation.y = -PI / 2
  bay.name = 'No. 10 • Workshop'
  const gate = block(15.23, 9.35, 0.23, 5.4, 2.66)
  const panels = []
  let t = state.doorOpen ? 1 : 0
  gate.disabled = t === 1
  for (let j = 0; j < 5; j++) {
    const panel = group(scene, 15.23, 0, 9.35)
    panel.rotation.order = 'YXZ'
    panel.rotation.y = -PI / 2
    box(panel, 0, 0, 0, 5.368, 0.512, 0.071, 0xafa99c, 0.012)
    for (let i = 0; i < 4; i++) {
      const X = (i - 1.5) * 1.33
      box(panel, X, 0, 0.05, 1.313, 0.493, 0.052, white, 0.012)
      if (j === 4) {
        box(panel, X, 0, 0.079, 1.119, 0.321, 0.024, 0x425570, 0.012)
        box(panel, X, 0.061, 0.092, 1.085, 0.145, 0.009, 0x87aacc)
        box(panel, X, 0, 0.099, 0.036, 0.32, 0.026, white)
      } else {
        box(panel, X, 0, 0.079, 1.114, 0.337, 0.023, 0xc9c4bb, 0.011)
        box(panel, X, 0, 0.094, 1.062, 0.288, 0.018, 0xeeeae2, 0.01)
      }
      box(panel, X, 0, -0.048, 0.06, 0.491, 0.044, metal)
    }
    if (j === 1) {
      box(panel, 0, 0, 0.126, 0.51, 0.17, 0.066, graphite, 0.028)
      box(panel, 0, 0.025, 0.163, 0.38, 0.04, 0.026, metal, 0.012)
    }
    bake(panel)
    panels.push(panel)
  }
  function roll() {
    const lift = ease(t) * 2.72
    panels.forEach((p, j) => {
      const travel = 0.315 + 0.518 * j + lift
      const angle = (clamp((travel - 2.29) / 0.51) * PI) / 2
      p.position.y = Math.min(2.29, travel) + 0.323 * Math.sin(angle)
      p.position.x = 15.23 + 0.323 * (1 - Math.cos(angle)) + Math.max(0, travel - 2.8)
      p.rotation.x = -angle
    })
  }
  roll()
  box(bay, 0, 0.025, 0.006, 5.36, 0.078, 6.48, 0x958e80)
  floorFinish(bay)
  box(bay, 0, 2.758, 0.023, 5.42, 0.138, 6.5, 0xddd8c9)
  box(bay, 0, 1.399, -3.104, 5.37, 2.73, 0.135, 0xe6e4d8)
  box(bay, 0, 0.612, -3.016, 5.36, 1.1, 0.056, 0x465963)
  for (const s of [-1, 1]) {
    box(bay, 2.628 * s, 1.385, 0.046, 0.082, 2.63, 6.13, 0xece3ce)
    box(bay, 2.568 * s, 0.624, 0.02, 0.055, 1.11, 6.18, 0x445563)
    box(bay, 2.526 * s, 1.18, 0.02, 0.044, 0.076, 6.21, enamel)
    box(bay, 2.535 * s, 2.577, 1.608, 0.051, 0.102, 3.1, metal)
    box(bay, 2.536 * s, 1.3, 3.109, 0.051, 2.55, 0.06, metal)
    // Recessed channel and roller brackets.
    box(bay, 2.538 * s, 0.153, 0, 0.046, 0.168, 6.17, graphite)
    for (let j = 0; j < 3; j++) {
      const z = 2.89 - j * 1.32
      box(bay, 2.512 * s, 2.634, z, 0.144, 0.176, 0.076, graphite, 0.014)
      rod(bay, [2.41 * s, 2.58, z], [2.51 * s, 2.58, z], 0.03, metal)
    }
    for (let j = 0; j < 2; j++) {
      const z = -1.899 + j * 2.022
      box(bay, s * 1.2, 2.624, z, 1.362, 0.094, 0.29, graphite, 0.022)
      box(bay, s * 1.2, 2.56, z, 1.263, 0.043, 0.18, new T.MeshBasicMaterial({ color: 0xfff4d9 }), 0.017)
    }
    const X = s * 2.03
    box(bay, X, 0.123, -2.61, 0.827, 0.109, 0.669, graphite, 0.013)
    box(bay, X, 1.27, -2.242, 0.808, 2.204, 0.051, 0x57202a, 0.026)
    for (const y of [0.432, 1.952]) {
      box(bay, X + s * 0.384, y, -2.203, 0.038, 0.153, 0.044, metal, 0.012)
      box(bay, X + s * 0.384, y, -2.18, 0.026, 0.024, 0.019, graphite)
    }
    box(bay, X - 0.279 * s, 1.28, -2.201, 0.103, 0.332, 0.029, 0x762027, 0.014)
    rod(bay, [X - 0.279 * s, 1.057, -2.212], [X - 0.279 * s, 1.057, -2.175], 0.033, metal)
    box(bay, X - 0.279 * s, 1.057, -2.174, 0.007, 0.029, 0.008, dark)

    box(bay, X, 1.25, -2.605, 0.867, 2.36, 0.72, enamel, 0.052)
    box(bay, X, 1.27, -2.236, 0.78, 2.173, 0.05, red, 0.026)
    for (let i = 0; i < 5; i++)
      box(bay, X, 2.171 - i * 0.062, -2.203, 0.409, 0.026, 0.02, graphite, 0.007)
    box(bay, X - 0.279 * s, 1.28, -2.197, 0.062, 0.248, 0.065, metal, 0.017)
    block(21, 9.35 + X, 0.895, 0.961, 2.46)
    blob(bay, X, 0.075, -2.38, 2.18, 2.19)
  }
  for (const X of [-1.07, 1.07]) {
    box(bay, X, 0.495, -2.569, 0.843, 0.843, 0.792, enamel, 0.037)
    box(bay, X, 0.49, -2.177, 0.794, 0.779, 0.052, 0x501e26)
    box(bay, X, 0.109, -2.552, 0.827, 0.072, 0.841, graphite)
    for (let i = 0; i < 4; i++) {
      const y = 0.208 + i * 0.193
      box(bay, X, y, -2.153, 0.773, 0.164, 0.073, red, 0.015)
      box(bay, X, y + 0.03, -2.111, 0.638, 0.064, 0.022, 0x6c1c24, 0.009)
      box(bay, X, y + 0.045, -2.096, 0.616, 0.023, 0.053, metal, 0.007)
      for (const a of [-1, 1])
        box(bay, X + 0.31 * a, y + 0.04, -2.094, 0.027, 0.037, 0.055, graphite, 0.006)
      box(bay, X, y + 0.067, -2.113, 0.746, 0.009, 0.009, 0xfc6752)
    }
  }
  box(bay, 0, 0.254, -2.696, 1.36, 0.075, 0.426, graphite)
  box(bay, 0, 0.953, -2.535, 3.135, 0.108, 0.941, pine, 0.023)
  box(bay, 0, 0.896, -2.539, 3.093, 0.023, 0.864, graphite)
  maple(bay, 0, 1.0076, -2.535, 3.095, 0.898)
  for (const y of [0.936, 0.96]) box(bay, 0, y, -2.062, 3.08, 0.006, 0.005, 0x9c572c)
  block(20.95, 9.35, 1.04, 3.12, 1.03)
  blob(bay, 0, 0.075, -2.558, 5.13, 2.36)
  const holes = canvas(960, 320, (c) => {
    const light = c.createLinearGradient(0, 0, 0, 320)
    light.addColorStop(0, '#ffca84')
    light.addColorStop(0.39, '#ae6841')
    light.addColorStop(1, '#653628')
    c.fillStyle = light
    c.fillRect(0, 0, 960, 320)
    for (let i = 0; i < 48; i++)
      for (let j = 0; j < 16; j++) {
        c.fillStyle = '#33172599'
        c.beginPath()
        c.arc(i * 20 + 10, j * 20 + 10, 3.6, 0, TAU)
        c.fill()
      }
    // Short contact shadows below each peg, baked into the board.
    c.shadowColor = '#2b1513ca'
    c.shadowOffsetY = 10
    c.shadowBlur = 12
    c.lineWidth = 28
    c.strokeStyle = '#3518135a'
    c.beginPath()
    c.arc(480, 138, 91, 0, 2 * Math.PI)
    c.stroke()
    for (let i = 0; i < 6; i++) {
      const x = 51 + i * 48.33
      c.fillRect(x - 7, 73 + i * 8.46, 14, 187 - i * 8.46)
      c.beginPath()
      c.arc(x, 73 + i * 8.46, 19, 0, 2 * Math.PI)
      c.fill()
    }
    for (let i = 0; i < 3; i++) {
      const x = 696 + i * 96
      c.fillRect(x - 11, 62, 22, 209)
      c.fillRect(x - 39, 49, 78, 34)
    }
  })
  box(bay, 0, 1.706, -2.946, 3, 1.066, 0.064, graphite, 0.029)
  plane(bay, 0, 1.707, -2.91, 2.92, 0.98, new T.MeshBasicMaterial({ map: holes }))
  // Physical rim and warm strip inside the hood above the tools.
  for (const y of [1.206, 2.218]) box(bay, 0, y, -2.892, 3.03, 0.042, 0.067, graphite, 0.009)
  for (const side of [-1, 1]) box(bay, 1.49 * side, 1.71, -2.894, 0.045, 1.066, 0.059, graphite, 0.009)
  box(bay, 0, 2.303, -2.793, 3.061, 0.118, 0.401, 0x26343a, 0.022)
  box(bay, 0, 2.303, -2.58, 3.03, 0.073, 0.035, 0x4c6066, 0.01)
  box(bay, 0, 2.236, -2.652, 2.838, 0.026, 0.074, new T.MeshBasicMaterial({ color: 0xffefbd }), 0.009)
  for (const side of [-1, 1]) {
    box(bay, side * 1.436, 2.282, -2.767, 0.056, 0.164, 0.447, dark, 0.008)
    box(bay, side * 0.994, 1.512, -2.877, 0.964, 0.05, 0.059, 0x493026, 0.006)
    studs(bay, side * 0.994, 1.512, -2.848, 0.88, 0.016, 0.008)
  }
  for (let i = 0; i < 6; i++) {
    const x = -1.306 + i * 0.147,
      y = 1.974 - i * 0.026
    rod(bay, [x, y, -2.909], [x, y, -2.806], 0.017, graphite)
    rod(bay, [x, y, -2.816], [x, y + 0.043, -2.816], 0.015, metal)
    box(bay, x, 1.582, -2.861, 0.069, 0.038, 0.077, metal, 0.009)
    rod(bay, [x, y, -2.868], [x, 1.46, -2.868], 0.022, metal)
    ring(bay, x, y, -2.866, 0.047, 0.014, metal).rotation.x = 0
    box(bay, x, 1.476, -2.866, 0.064, 0.215, 0.066, i % 2 ? red : dark, 0.018)
  }
  for (let i = 0; i < 3; i++) {
    const x = 0.657 + i * 0.292
    box(bay, x, 1.726, -2.855, 0.049, 0.637, 0.044, pine, 0.011)
    box(bay, x, 1.432, -2.852, 0.069, 0.19, 0.067, red, 0.017)
    box(bay, x, 2.018, -2.849, 0.236, 0.105, 0.089, graphite, 0.017)
    for (let j = 0; j < 3; j++)
      box(bay, x, 1.387 + 0.041 * j, -2.852, 0.072, 0.011, 0.074, 0x962127, 0.004)
    box(bay, x, 1.929, -2.849, 0.067, 0.065, 0.068, metal, 0.006)
    box(bay, x - 0.114, 2.018, -2.849, 0.034, 0.112, 0.099, metal, 0.007)
    box(bay, x, 1.543, -2.851, 0.071, 0.034, 0.069, metal, 0.007)
  }
  // One looped air hose on the two existing hooks.
  for (let i = 0; i < 4; i++)
    ring(
      bay,
      0,
      1.793 - i * 0.009,
      -2.836 + i * 0.028,
      0.273 + i * 0.01,
      0.022,
      i % 2 ? enamel : 0x90232b,
    ).rotation.x = 0
  tube(
    bay,
    [
      [0.302, 1.835, -2.744],
      [0.311, 1.655, -2.713],
      [0.366, 1.558, -2.732],
      [0.372, 1.453, -2.751],
    ],
    0.021,
    enamel,
  )
  cyl(bay, 0.372, 1.444, -2.751, 0.033, 0.033, 0.067, metal, 8)
  cyl(bay, 0.372, 1.395, -2.751, 0.014, 0.017, 0.054, butter, 12)
  for (const x of [-0.315, 0.308]) box(bay, x, 1.788, -2.786, 0.072, 0.047, 0.149, graphite, 0.011)
  for (const s of [-1, 1]) {
    rod(bay, [s * 0.17, 2.019, -2.912], [s * 0.17, 2.019, -2.73], 0.015, metal)
    rod(bay, [s * 0.17, 2.019, -2.73], [s * 0.17, 2.1, -2.73], 0.016, graphite)
  }
  const book = group(bay, 0, 1.135, -2.322)
  book.rotation.x = -1.12
  box(book, 0, 0, -0.037, 0.737, 0.479, 0.024, 0x842624, 0.012)
  box(book, 0, 0, -0.009, 0.716, 0.456, 0.051, 0xffe9b8, 0.008)
  box(book, 0, 0, 0.021, 0.736, 0.476, 0.024, red, 0.011)
  for (let j = -4; j <= 4; j++)
    ring(book, -0.352, j * 0.045, -0.004, 0.053, 0.007, graphite).rotation.x = 0
  plaque(book, 0, 0, 0.034, 0.666, 0.403, 'CATALOGUE', '#fff0c7', '#b72a1f', 0.41)
  for (let i = 0; i < 3; i++) {
    const X = -1.224 + 0.177 * i
    cyl(bay, X, 1.079, -2.45, 0.076, 0.076, 0.072, [0x234b46, 0xb82c28, 0x234b46][i], 24)
    for (const y of [1.022, 1.263]) ring(bay, X, y, -2.45, 0.075, 0.005, metal)
    cyl(bay, X, 1.337, -2.45, 0.027, 0.027, 0.034, red)
    cyl(bay, -1.224 + 0.177 * i, 1.147, -2.45, 0.075, 0.075, 0.28, i === 1 ? white : butter)
    cyl(bay, -1.224 + 0.177 * i, 1.304, -2.45, 0.064, 0.075, 0.044, graphite)
  }
  // Bench vise with a threaded handle.
  box(bay, 1.009, 1.088, -2.23, 0.312, 0.159, 0.339, dark, 0.035)
  for (const z of [-2.345, -2.064]) box(bay, 1.009, 1.215, z, 0.271, 0.154, 0.091, 0x516670, 0.016)
  rod(bay, [1.009, 1.11, -2.23], [1.009, 1.11, -1.938], 0.035, metal)
  rod(bay, [0.972, 0.985, -1.938], [1.048, 1.273, -1.938], 0.013, metal)
  cyl(bay, 1.009, 1.035, -2.28, 0.177, 0.206, 0.052, graphite, 32)
  studs(bay, 1.009, 1.196, -2.018, 0.173, 0.049, 0.012)
  for (let i = 0; i < 7; i++)
    ring(bay, 1.009, 1.11, -2.019 + i * 0.011, 0.037, 0.003, graphite).rotation.x = 0
  rod(bay, [1.009, 1.11, -1.961], [1.009, 1.11, -1.921], 0.046, graphite)
  for (const z of [-2.345, -2.064]) box(bay, 1.009, 1.28, z, 0.288, 0.042, 0.094, metal, 0.006)
  for (const a of [-1, 1])
    ball(bay, 1.01 + 0.038 * a, 1.129 + 0.144 * a, -1.938, 0.028, 0.028, 0.028, metal)
  for (const s of [-1, 1]) {
    const wall = group(bay, 2.25 * s, 0, -0.426)
    wall.rotation.y = (-s * PI) / 2
    for (const i of [-1, 1])
      for (const j of [-1, 1]) box(wall, i * 1.197, 1.205, j * 0.232, 0.059, 2.279, 0.06, graphite)
    for (let j = 0; j < 5; j++) {
      const level = 0.213 + j * 0.497
      box(wall, 0, level, 0, 2.44, 0.057, 0.535, pine, 0.007)
      box(wall, 0, level - 0.039, 0.239, 2.394, 0.052, 0.044, graphite)
      box(wall, 0, level + 0.014, 0.27, 2.363, 0.012, 0.006, 0xffc47a)
      for (const side of [-1, 1]) {
        box(wall, side * 1.197, level, 0.266, 0.088, 0.142, 0.018, 0x515962, 0.006)
        for (const dy of [-0.046, 0.046])
          rod(
            wall,
            [side * 1.197, level + dy, 0.274],
            [side * 1.197, level + dy, 0.289],
            0.015,
            metal,
            0.013,
            6,
          )
      }
      for (let k = 0; k < 4; k++) {
        if (j === 4 || (j === 3 && (s === 1 ? k < 2 : k > 1))) continue
        const X = (k - 1.5) * 0.575,
          Y = 0.422 + j * 0.497
        if ((j + k + (s === 1 ? 0 : 1)) % 3 === 0) {
          for (let a of [-1, 1]) {
            cyl(wall, X + a * 0.133, Y, 0, 0.111, 0.111, 0.354, (j + k) % 2 ? red : white, 24)
            cyl(wall, X + a * 0.133, Y + 0.178, 0, 0.109, 0.115, 0.026, metal)
            ring(wall, X + a * 0.133, Y - 0.155, 0, 0.109, 0.01, metal)
            cyl(
              wall,
              X + a * 0.133,
              Y - 0.046,
              0,
              0.113,
              0.113,
              0.09,
              (j + k) % 2 ? 0xf6deac : 0x365b59,
              24,
            )
            ring(wall, X + a * 0.133, Y + 0.117, 0, 0.111, 0.007, metal)
          }
        } else {
          box(wall, X, Y, 0, 0.506, 0.334, 0.43, j % 2 ? 0x305954 : 0xb12d22, 0.031)
          box(wall, X, Y + 0.137, 0, 0.526, 0.055, 0.452, dark, 0.014)
          box(wall, X, Y - 0.018, 0.216, 0.197, 0.074, 0.024, graphite, 0.007)
          box(wall, X, Y + 0.006, 0.234, 0.178, 0.023, 0.029, metal, 0.006)
          for (const i of [-1, 1]) {
            box(wall, X + i * 0.179, Y + 0.113, 0.229, 0.044, 0.107, 0.029, metal, 0.007)
            box(wall, X + i * 0.179, Y + 0.093, 0.245, 0.026, 0.038, 0.012, graphite, 0.004)
          }
        }
      }
    }
    block(18.826, 9.35 + s * 2.25, 2.486, 0.607, 2.46)
  }
  // Occlusion under shelves and around the feet of the storage units.
  for (const x of [-2.18, 2.18]) blob(bay, x, 0.071, -0.44, 2.56, 4.46)
  blob(bay, 0, 1.009, -2.37, 1.28, 0.79)
  blob(bay, 1, 1.009, -2.32, 0.95, 0.666)
  blob(bay, -1.05, 1.009, -2.43, 1.04, 0.546)
  bake(bay)
  // Bake warm ceiling light into the interior. Preserve sun-facing exterior trim.
  for (const o of bay.children) {
    if (!o.material.isMeshLambertMaterial) continue
    const { color, normal, position } = o.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i)
      const shelf = clamp((Math.abs(x) - 1.72) * 3.1) * clamp((1.09 - z) * 5) * clamp((z + 1.795) * 6)
      const occlusion = 1 - 0.42 * shelf - 0.15 * clamp((1 - y) * 1.2)
      const beam = Math.exp(-(((y - 1.98) * 1.23) ** 2 + (0.55 * x) ** 2 + ((z + 2.73) * 1.69) ** 2))
      const f =
        occlusion *
          (0.5 +
            0.2 * clamp(1.5 * normal.getZ(i) + normal.getX(i) * 0.64) +
            0.28 * normal.getY(i) +
            0.122 * normal.getZ(i) +
            0.36 * clamp((z + 3) / 6) +
            0.14 * clamp(y / 2) -
            0.12 * clamp((Math.abs(x) - 1.9) * 1.2)) +
        0.56 * beam
      const sheen =
        0.036 *
        Math.pow(Math.max(0, normal.getY(i) * 0.74 + normal.getZ(i) * 0.55 - normal.getX(i) * 0.38), 9)
      color.setXYZ(
        i,
        color.getX(i) * f * 1.11 + sheen,
        color.getY(i) * f * 1.037 + sheen,
        color.getZ(i) * f + sheen,
      )
    }
    o.material = new T.MeshBasicMaterial({ vertexColors: true })
  }
  return {
    get open() {
      return t === 1
    },
    toggle(pos) {
      if (state.doorOpen && Math.abs(pos.x - door.x) < 0.74) {
        return false
      }
      state.doorOpen = !state.doorOpen
      if (!state.doorOpen) gate.enable(true)
      fx('latch')
      return true
    },
    update(dt) {
      if (t === Number(state.doorOpen)) return
      const old = t
      t = clamp(t + (state.doorOpen ? dt : -dt) / 1.32)
      if (Math.floor(old * 10) !== Math.floor(t * 10)) fx('ratchet')
      roll()
      if (t === 1 || t === 0) {
        gate.enable(t !== 1)
        fx('detent')
      }
    },
  }
}
