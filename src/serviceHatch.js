import { T, PI, scene, camera, group, mesh, plane, box, cyl, rod, bake, ease, clamp, V } from './core.js'
import { openGround, shaftZ } from './trapdoor.js'
import { fx } from './sound.js'
import { entry } from './distribution.js'

const surface = entry.roof + entry.shaftDepth
const changeSceneAt = -0.64
const takeoff = 3.28
const flight = Math.sqrt((5.29 + surface - entry.eye) / 4.905)

const sides = [-1, 1]
const ink = 0x202e3c,
  rail = 0x445968,
  steel = 0x99adba,
  teal = 0x137467,
  amber = 0xffb624
function bolt(g, x, y, z) {
  cyl(g, x, y, z, 0.057, 0.057, 0.019, ink, 12)
  cyl(g, x, y + 0.021, z, 0.042, 0.046, 0.034, steel, 6)
}
// Split enamel citrus seal, each half is fixed to its own door.
function badge(g, s) {
  const arc = (r, y, a, b, color, inner = 0) => {
    const part = mesh(g, new T.RingGeometry(inner, r, 40, 1, a, b - a), color, -s * 1.96, y, 0)
    part.rotation.x = -PI / 2
  }
  const start = s < 0 ? PI / 2 : -PI / 2
  const half = (r, y, c) => arc(r, y, start, start + PI, c)
  half(0.754, 0.168, ink)
  half(0.699, 0.173, 0x0c534c)
  // A whole lemon with a pinched end, rind highlight and leaf. Build each
  // side up to the seam so no part of the enamel bridges the moving doors.
  function enamel(y, color, path) {
    const shape = new T.Shape()
    path(shape)
    shape.closePath()
    const m = mesh(g, new T.ShapeGeometry(shape, 14), color, -s * 1.979, y, 0)
    m.rotation.x = -PI / 2
  }
  enamel(0.179, 0xffed20, (p) => {
    p.moveTo(0, 0.384)
    if (s < 0) {
      p.bezierCurveTo(-0.28, 0.38, -0.45, 0.18, -0.48, -0.035)
      p.bezierCurveTo(-0.49, -0.17, -0.594, -0.165, -0.548, -0.278)
      p.bezierCurveTo(-0.52, -0.352, -0.43, -0.303, -0.367, -0.363)
      p.quadraticCurveTo(-0.21, -0.484, 0, -0.412)
    } else {
      p.quadraticCurveTo(0.167, 0.401, 0.312, 0.304)
      p.bezierCurveTo(0.421, 0.219, 0.476, 0.329, 0.524, 0.221)
      p.bezierCurveTo(0.56, 0.136, 0.476, 0.118, 0.466, 0.013)
      p.bezierCurveTo(0.44, -0.217, 0.204, -0.368, 0, -0.412)
    }
  })
  if (s < 0) {
    enamel(0.184, 0xfffee4, (p) => {
      p.moveTo(-0.39, -0.037)
      p.bezierCurveTo(-0.36, 0.179, -0.115, 0.331, -0.086, 0.248)
      p.bezierCurveTo(-0.078, 0.195, -0.268, 0.18, -0.39, -0.037)
    })
  } else {
    enamel(0.186, 0x8be42b, (p) => {
      p.moveTo(0.356, 0.282)
      p.quadraticCurveTo(0.36, 0.573, 0.055, 0.584)
      p.quadraticCurveTo(0.1, 0.369, 0.356, 0.282)
    })
  }
  for (let i = 0; i < 5; i++) {
    const a = start + ((i + 0.5) * PI) / 5
    bolt(g, -s * 1.96 + 0.65 * Math.cos(a), 0.181, -0.65 * Math.sin(a))
  }
}
function buildDoor(g, s) {
  const x = -s
  box(g, x, 0, 0, 1.97, 0.205, 3.95, ink, 0.041)
  box(g, x, 0.063, 0, 1.93, 0.136, 3.9, teal, 0.047)
  box(g, x, 0.129, 0, 1.72, 0.033, 3.51, 0x0a4747, 0.015)
  box(g, x, 0.143, 0, 1.61, 0.038, 3.4, 0x148976, 0.018)
  for (const end of sides) {
    box(g, x, 0.142, end * 1.825, 1.78, 0.04, 0.129, ink, 0.018)
    for (let i = 0; i < 7; i++)
      box(g, x * (0.258 + i * 0.245), 0.166, end * 1.825, 0.134, 0.014, 0.143, amber, 0.005).rotation.y = 0.47
    for (const n of [0.19, 1.81]) bolt(g, x * n, 0.149, end * 1.61)
    for (let j = 0; j < 3; j++) {
      const z = end * (0.98 + j * 0.183)
      box(g, x * 0.96, 0.166, z, 0.94, 0.019, 0.088, 0x0c534c, 0.009)
      box(g, x * 0.96, 0.187, z - 0.029, 0.97, 0.046, 0.051, 0x32a38a, 0.015)
    }
    box(g, x * 0.29, 0.177, end * 1.12, 0.33, 0.084, 0.72, rail, 0.021)
    for (const dz of [-0.23, 0.23]) bolt(g, x * 0.29, 0.22, end * 1.12 + dz)
    for (const dz of [-0.22, 0.22])
      rod(g, [0, 0, end * 1.12 + dz], [x * 0.3, 0.18, end * 1.12 + dz], 0.053, steel)
  }
  for (const dist of [0.14, 1.86]) {
    box(g, x * dist, -0.113, 0, 0.18, 0.104, 3.79, rail, 0.018)
    box(g, x * dist, -0.168, 0, 0.1, 0.02, 3.74, steel)
  }
  for (const z of [-1.73, -0.84, 0, 0.84, 1.73]) {
    box(g, x, -0.119, z, 1.62, 0.11, 0.094, 0x627986, 0.02)
    for (const d of [0.33, 1.66]) cyl(g, x * d, -0.184, z, 0.039, 0.039, 0.028, steel, 6)
  }
  for (let i = 0; i < 4; i++) {
    const z = -1.275 + i * 0.85
    const a = i % 2 ? 0.29 : 1.71
    rod(g, [a * x, -0.12, z - 0.35], [(2 - a) * x, -0.12, z + 0.35], 0.046, rail)
  }
  badge(g, s)
  bake(g)
}
function surround(g) {
  const light = new T.MeshBasicMaterial({ color: 0xffcd55 })
  for (const s of sides) {
    box(g, 0, -0.11, s * 2.225, 4.98, 0.4, 0.56, 0x9da4a1, 0.045)
    box(g, s * 2.235, -0.11, 0, 0.58, 0.4, 3.94, 0x959fa2, 0.035)
    box(g, 0, 0.098, s * 2.174, 4.61, 0.145, 0.381, ink, 0.03)
    box(g, 0, 0.164, s * 2.16, 4.41, 0.043, 0.31, rail, 0.02)
    box(g, s * 2.202, 0.093, 0, 0.411, 0.127, 4, rail, 0.026)
    for (const n of [-1.95, -1.3, -0.53, 0.53, 1.3, 1.95]) bolt(g, n, 0.19, s * 2.16)
    for (const n of [-0.919, 0, 0.919]) {
      box(g, n, 0.193, s * 2.16, 0.61, 0.036, 0.154, ink, 0.014)
      box(g, n, 0.218, s * 2.16, 0.47, 0.032, 0.082, light, 0.013)
    }
    for (const e of sides) {
      const z = 1.12 * e
      for (const i of [-1, 0, 1]) {
        rod(
          g,
          [s * 2, 0.159, z + i * 0.254 - 0.116],
          [s * 2, 0.159, z + i * 0.254 + 0.116],
          0.135,
          i ? rail : steel,
          0.135,
          20,
        )
        if (i) box(g, s * 2.24, 0.18, z + i * 0.254, 0.398, 0.113, 0.234, ink, 0.025)
      }
      for (const sign of sides)
        rod(g, [s * 2, 0.159, z + sign * 0.37], [s * 2, 0.159, z + sign * 0.41], 0.087, amber)
      for (const dz of [-0.48, 0.48]) bolt(g, s * 2.235, 0.162, z + dz)
    }
    for (let i = 0; i < 7; i++) box(g, s * 2.225, 0.159, 0.14 * (i - 3), 0.221, 0.02, 0.066, ink, 0.009)
  }
  bake(g)
}
// The tunnel is below both layers of lawn. Bake its rigid detail once, including
// the falloff from each strip light, without adding lights to the outdoor scene.
function buildShaft(g) {
  const depth = entry.shaftDepth,
    pitch = 3,
    lamps = group(g),
    shell = group(g)
  const glow = new T.MeshBasicMaterial({ color: 0xffffff, fog: false })
  for (let i = 0; i < 4; i++) {
    const side = group(shell),
      light = group(lamps)
    side.rotation.y = light.rotation.y = (i * PI) / 2
    box(side, 0, -depth / 2, -2.115, 4.24, depth, 0.26, 0x273549)
    box(side, -1.87, -depth / 2, -1.87, 0.24, depth, 0.24, 0x687d8d)
    for (let level = 0; level < depth / pitch; level++) {
      const y = -level * pitch
      box(side, 0, y - 1.5, -1.976, 3.65, 2.87, 0.073, level % 2 ? 0x45566b : 0x40536a)
      box(side, 0, y - 0.17, -1.905, 3.98, 0.25, 0.229, 0x678295)
      box(side, 0, y - 0.065, -1.876, 3.95, 0.068, 0.31, 0xa4bac4)
      for (const sign of sides) {
        box(side, sign * 1.47, y - 0.59, -1.865, 0.131, 0.92, 0.127, rail).rotation.z = sign * 0.74
        box(side, sign * 0.99, y - 1.55, -1.92, 0.046, 2.69, 0.055, ink)
        box(side, sign * 1.41, y - 0.055, -1.85, 0.36, 0.055, 0.225, amber)
      }
      const lx = i === 0 || i === 3 ? 0.96 : 0
      box(side, lx, y - 0.099, -1.79, 0.981, 0.202, 0.294, ink, 0.025)
      box(light, lx, y + 0.005, -1.765, 0.761, 0.031, 0.154, glow)
      box(light, lx, y - 0.098, -1.64, 0.756, 0.091, 0.021, glow)
    }
    if (i === 0) {
      for (const s of sides) {
        for (let j = 0; j < depth; j += pitch)
          cyl(side, s * 0.398 - 0.24, -j - pitch / 2, -1.48, 0.051, 0.051, pitch, 0xffba30)
        for (let y = 0.15; y < depth; y += 1.5)
          box(side, s * 0.398 - 0.24, -y, -1.707, 0.096, 0.1, 0.477, rail)
      }
      for (let y = 0.23; y < depth; y += 0.376)
        rod(side, [-0.632, -y, -1.48], [0.15, -y, -1.48], 0.035, 0xffb031)
    } else {
      for (const [x, r, col] of i === 3
        ? [
            [-0.82, 0.206, 0xd05c27],
            [-0.32, 0.113, 0x9fb8c1],
          ]
        : [[0.84, 0.119, i === 1 ? 0x109695 : 0xa05e40]]) {
        for (let j = 0; j < depth; j += pitch)
          cyl(side, x, -j - pitch / 2 - 0.12, -1.696, r, r, pitch, col, 16)
        for (let y = 0.36; y < depth; y += 1.5) {
          cyl(side, x, -y, -1.696, r + 0.044, r + 0.044, 0.12, 0x9cadbf)
          box(side, x, -y, -1.861, r * 1.65, 0.226, 0.4, ink)
        }
      }
    }
  }
  bake(shell)
  bake(lamps)
  for (const o of [...shell.children, ...lamps.children]) {
    const { position: p, color: c, normal: n } = o.geometry.attributes
    const lamp = o.parent === lamps
    for (let i = 0; i < p.count; i++) {
      const d = Math.max(0, -p.getY(i))
      const fade = 1 - 0.32 * ease(d / depth)
      const direct = 0.077 + 0.591 * Math.exp(-d * 0.63)
      const l =
        direct * (0.72 + 0.47 * n.getY(i) + 0.21 * n.getX(i) + 0.12 * n.getZ(i)) +
        0.076 * Math.exp(-Math.abs(d - Math.round(d / pitch) * pitch) * 4)
      const t = lamp
        ? Math.round(d / pitch) % 3 === 1
          ? [1, 0.43, 0.056]
          : [0.48, 1, 0.99]
        : [l * 0.82, l, l * 1.15]
      c.setXYZ(i, ...t.map((k, j) => k * c.array[i * 3 + j] * fade))
    }
    o.material = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
    o.castShadow = o.receiveShadow = false
  }
}
export function serviceHatch(course) {
  const root = group(scene, 0, 0, shaftZ)
  root.visible = false
  surround(group(root))
  // Both scenes meet inside the shaft. Use the same meshes, lens, and moving
  // belt on each side so passing through the lawn doesn't require a cut.
  const tunnel = group(root)
  buildShaft(tunnel)
  const inside = tunnel.clone()
  inside.position.y = surface
  course.scene.add(inside)
  course.entryBelt.position.y -= surface
  root.add(course.entryBelt)
  plane(root, 0, -surface - 0.2, 0, 44, 48, new T.MeshBasicMaterial({ color: 0x273549, fog: false }), true)
  const pistons = []
  const up = V(0, 1, 0),
    tip = V(),
    span = V()
  const lids = sides.map((s) => {
    const lid = group(root, s * 2, 0.159, 0)
    buildDoor(lid, s)
    for (const e of sides) {
      const pivot = V(s * 1.68, -1.13, e * 1.346)
      const end = V(-s * 1.059, -0.147, e * 1.346)
      rod(root, [s * 1.967, -1.13, e * 1.346], pivot.toArray(), 0.115, rail)
      const housing = group(root, ...pivot.toArray())
      cyl(housing, 0, 0.408, 0, 0.085, 0.085, 0.816, amber)
      cyl(housing, 0, 0.813, 0, 0.104, 0.104, 0.104, ink)
      cyl(housing, 0, 0.744, 0, 0.092, 0.092, 0.039, steel)
      const shaft = cyl(housing, 0, 0, 0, 0.046, 0.046, 1, steel)
      const joint = cyl(housing, 0, 0, 0, 0.084, 0.084, 0.164, rail)
      joint.rotation.x = PI / 2
      pistons.push(() => {
        tip.copy(end).applyQuaternion(lid.quaternion).add(lid.position)
        span.subVectors(tip, pivot)
        joint.position.y = span.length()
        housing.quaternion.setFromUnitVectors(up, span.normalize())
        shaft.scale.y = joint.position.y - 0.8
        shaft.position.y = 0.8 + shaft.scale.y / 2
      })
    }
    return lid
  })
  let last = 0
  function hide() {
    if (root.visible) openGround(false)
    root.visible = false
    last = 0
  }
  function update(t) {
    if (!root.visible) openGround(true)
    root.visible = true
    if (last < 1.16 && t >= 1.16) fx('latch')
    if (last < 2.38 && t >= 2.38) fx('detent', 0.61)
    if (last < takeoff + flight && t >= takeoff + flight) fx('place')
    last = t
    lids.forEach((lid, i) => {
      const u = (t - 1.24 - i * 0.053) / 1.125
      const after = Math.max(0, u - 1)
      const angle = 1.811 * ease(u) + 0.032 * Math.sin(24 * after) * Math.exp(-10 * after)
      lid.rotation.z = -sides[i] * angle
    })
    for (const extend of pistons) extend()
    // Let the player see the first arrows below before looking up the belt.
    const a = ease(t / takeoff)
    const fall = Math.max(0, t - takeoff)
    const level = ease((fall - 1.19) / 0.98)
    const impact = Math.max(0, fall - flight)
    const dip = 0.23 * (impact / 0.076) * Math.exp(1 - impact / 0.076) * (1 - ease((impact - 0.25) / 0.21))
    const drift = 0.056 * Math.sin(fall * 2.15) * (1 - level)
    const x = 1.58 * (1 - a) ** 1.45 + drift
    const z = shaftZ + 7.14 * (1 - a) ** 1.33 + 0.09 * (1 - level)
    const h = 2.61 + 2.68 * a - 4.905 * Math.min(fall, flight) ** 2 - dip
    camera.position.set(x, h, z)
    if (a < 1) camera.lookAt(drift, h - (2.1 + 3.85 * a), shaftZ)
    else
      camera.rotation.set(
        -Math.atan2(5.95, 0.09) * (1 - level) + entry.pitch * level - dip * 0.19,
        0,
        0,
        'YXZ',
      )
    camera.rotateZ((0.028 - 0.04 * a + 0.045 * fall) * (1 - level))
    const wide = clamp(
      (2 *
        Math.atan(Math.tan(((52 + 9 * a + 5 * fall) * PI) / 360) * Math.max(1, 1.41 / camera.aspect)) *
        180) /
        PI,
      50,
      95,
    )
    camera.fov = wide + (entry.fov - wide) * level
    camera.updateProjectionMatrix()
    if (h < changeSceneAt) {
      const c = course.camera
      c.position.set(x, h + surface, z - shaftZ)
      c.quaternion.copy(camera.quaternion)
      c.aspect = camera.aspect
      c.fov = camera.fov
      c.updateProjectionMatrix()
    }
  }
  return {
    hide,
    update,
    get belowHatch() {
      return root.visible && camera.position.y < changeSceneAt
    },
  }
}
