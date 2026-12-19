import { T, clamp, group, ball } from '../core.js'
import {
  output,
  diffuseColor,
  positionViewDirection,
  normalView,
  mix,
  vec3,
  vec4,
  smoothstep,
} from 'three/tsl'
import { stroke } from './tailor.js'

// A second treatment using ink-dark edges and a wider, flatter band of light.
// Keeping the scene's own lighting in the mix lets the ink pass under the canopy.
const rim = normalView.dot(positionViewDirection).abs()
const edge = smoothstep(0.11, 0.25, rim)
const band = smoothstep(0.24, 0.31, normalView.dot(vec3(-0.47, 0.72, 0.51)))
const paint = diffuseColor.rgb.mul(mix(vec3(0.59, 0.47, 0.55), vec3(1.14, 1.04, 0.97), band))
const shaded = mix(paint, output.rgb, 0.56)
const outline = mix(vec3(0.037, 0.012, 0.029), shaded, 0.16)
const printed = vec4(mix(outline, shaded, edge), output.a)

export function press(model) {
  model.traverse((o) => {
    if (!o.isMesh || !o.material.isMeshLambertMaterial || o.material.side === T.DoubleSide) return
    const { color, map, vertexColors } = o.material
    const ink = new T.MeshLambertNodeMaterial({ map, vertexColors })
    ink.color = color
    ink.outputNode = printed
    o.material = ink
  })
}

// An offset gleam and a single moving teardrop replace the full sclera.
// Move along the curvature of the head, keeping eye contact through the turn.
export function printEye(head, role, s, surface) {
  const root = group(head)
  const lid = group(head)
  const brow = group(head, s * 35, 25, 76)
  const color = 0x281627
  const high = role.stache ? 13 : 16
  ball(root, 0, 0, 0, 8.5, high, 3.8, color)
  ball(root, -2, high * 0.5, 3.4, 2.4, 2.9, 1.3, 0xfff6df)
  const x = s * (role.old ? 31 : 34)
  if (role.lashes)
    stroke(
      root,
      [
        [s * 4, 9, 0, 1.8],
        [s * 10, 11, 0, 1.7],
        [s * 14, 16, 0, 0.25],
      ],
      color,
    )
  stroke(
    lid,
    [
      [-13, -2, -1, 0.2],
      [-7, 1, 0, 1.9],
      [1, 3, 0, 2.5],
      [8, 1, 0, 1.9],
      [14, -2, -1, 0.2],
    ],
    color,
  )
  const arch = stroke(
    brow,
    [
      [-s * 15, -1, 2, 0.8],
      [-s * 7, 2, 3, 4.4],
      [s * 5, 4, 2, 4.1],
      [s * 17, 1, -1, 0.6],
    ],
    color,
  )
  arch.material = arch.material.clone()
  brow.rotation.y = s * 0.38
  lid.position.set(x, -9, surface(x, -9) + 2)
  lid.rotation.y = s * 0.36
  function update(blink, dx, dy, alert, grin, sour) {
    const px = x + dx * 1.32,
      py = -4 + dy + alert * 1.8
    root.position.set(px, py, surface(px, py) + 1.65)
    root.rotation.set(0, s * 0.38, s * (0.02 + 0.19 * role.lid))
    root.scale.y = clamp((1 - blink) * (1.04 - role.lid * 0.61 + alert * 0.14 - grin * 0.08))
    root.visible = blink < 0.79
    lid.visible = !root.visible
    lid.rotation.z = s * (sour * 0.27)
  }
  return { arch, brow, s, update }
}
