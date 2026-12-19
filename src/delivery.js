import {
  T,
  PI,
  box,
  group,
  bake,
  scene,
  red,
  white,
  metal,
  dark,
  rod,
  blob,
  clamp,
  ease,
} from './core.js'
import { fruitGeometry, skin } from './citrus.js'
import { randomStream } from './surfaces.js'
import { truckCab } from './vehicles.js'
import { wheel } from './equipment.js'
import { printed, truckPrint, packingLabel } from './introArt.js'

// The truck carries one enormous shipping crate. All movement is a function
// of shot time, so pausing never adds energy or advances the next impact.
export function delivery() {
  const root = group(scene, 1.5, 0, 3.8),
    body = group(root)
  const wheels = [],
    doors = [],
    brand = truckPrint()
  truckCab(body)
  box(body, 0, 0.764, 0, 1.891, 0.29, 4.863, dark, 0.066)
  box(body, 0, 1.459, -1.739, 1.911, 1.48, 1.46, red, 0.128)
  box(body, 0, 1.761, -1.739, 1.94, 0.651, 1.495, 0x354d62, 0.082)
  box(body, 0, 2.22, -1.739, 2.015, 0.161, 1.53, white, 0.066)
  box(body, 0, 0.97, 0.81, 2.23, 0.14, 3.45, metal, 0.035)
  box(body, 0, 2.02, -0.85, 2.19, 2.05, 0.12, dark)
  box(body, 0, 3.06, 0.81, 2.25, 0.13, 3.49, white, 0.04)
  box(body, 0, 0.69, 2.52, 2.16, 0.133, 0.14, metal, 0.03)
  blob(root, 0, 0.017, 0, 3.28, 7.04)
  for (const s of [-1, 1]) {
    for (const z of [-1.65, 0.914, 1.69]) wheels.push(wheel(root, s * 0.845, 0.37, z, 0.351))
    box(body, s * 0.917, 1.78, -1.655, 0.105, 0.742, 0.091, red)
    box(body, s * 1.081, 2, 0.82, 0.096, 2, 3.43, 0x14654a)
    printed(body, s * 1.131, 2.06, 0.82, 3.35, 1.68, brand).rotation.y = (s * PI) / 2
    for (const z of [-0.86, 2.5]) box(body, s * 1.11, 2.04, z, 0.092, 2.12, 0.108, white, 0.018)
    for (let i = 0; i < 7; i++) box(body, s * 1.136, 1.13, -0.54 + i * 0.45, 0.012, 0.06, 0.26, 0xffb90b)
    const door = group(root, s * 1.073, 2.024, 2.558)
    doors.push(door)
    for (let j = 0; j < 7; j++)
      box(door, -s * 0.535, (j - 3) * 0.284, 0, 1.066, 0.28, 0.079, j % 2 ? 0xe89d4c : 0xe7a759, 0.009)
    for (const x of [0.05, 1.005]) box(door, -s * x, 0, 0.049, 0.092, 1.99, 0.065, 0x97532d, 0.012)
    for (const y of [-0.89, 0.89]) box(door, -s * 0.53, y, 0.054, 1.063, 0.112, 0.071, 0xad6834, 0.01)
    for (const y of [-0.71, 0.71]) {
      box(door, -s * 0.086, y, 0.097, 0.225, 0.083, 0.042, dark, 0.013)
      rod(door, [0, y - 0.083, 0.092], [0, y + 0.083, 0.092], 0.042, metal)
    }
    rod(door, [-s * 0.907, -0.9, 0.126], [-s * 0.907, 0.9, 0.126], 0.029, metal)
    box(door, -s * 0.82, -0.31, 0.143, 0.221, 0.052, 0.052, dark, 0.02)
    bake(door)
    printed(door, -s * 0.488, 0.082, 0.047, 0.692, 0.692, packingLabel(s))
  }
  bake(body)

  const rand = randomStream(329)
  const cargo = Array.from({ length: 1180 }, (_, i) => {
    const x = ((i % 12) - 5.5) * 0.168 + rand(-0.022, 0.022),
      y = 1.125 + (Math.floor(i / 12) % 13) * 0.148 + rand(-0.022, 0.022)
    const layer = Math.floor(i / 156)
    return {
      x,
      y,
      z: 2.435 - layer * 0.171,
      delay: 0.104 * layer + rand(0, 0.22),
      vx: x * 1.55 + rand(-1.36, 1.36),
      vz: rand(2.3, 6.9),
      vy: rand(0.55, 2),
      spin: rand(-13, 13),
      size: rand(0.88, 1.18),
    }
  })
  const fruit = new T.InstancedMesh(fruitGeometry(16, 12), skin, cargo.length)
  root.add(fruit)
  fruit.frustumCulled = false
  fruit.castShadow = fruit.receiveShadow = true
  const dummy = new T.Object3D()
  function pour(time) {
    for (let i = 0; i < cargo.length; i++) {
      const f = cargo[i],
        t = Math.max(0, time - f.delay)
      let y = f.y,
        vy = f.vy,
        travel = 0,
        left = t,
        drag = 1
      const floor = 0.082 * f.size
      // Integrate each parabolic flight to its exact impact. Each bounce
      // loses both vertical and rolling speed.
      for (let k = 0; k < 6 && left > 0; k++) {
        const hit = (vy + Math.sqrt(vy * vy + 19.62 * Math.max(0, y - floor))) / 9.81
        const flight = Math.min(hit, left)
        travel += flight * drag
        y += flight * (vy - 4.905 * flight)
        left -= flight
        vy = (9.81 * flight - vy) * 0.48
        drag *= 0.67
      }
      dummy.position.set(f.x + travel * f.vx, Math.max(floor, y), f.z + travel * f.vz)
      dummy.rotation.set(i * 1.98 + travel * f.spin, i * 0.17 + travel * 5, 0.53 * Math.sin(i))
      dummy.scale.setScalar(f.size)
      dummy.updateMatrix()
      fruit.setMatrixAt(i, dummy.matrix)
    }
    fruit.instanceMatrix.needsUpdate = true
  }
  pour(0)
  function animate(t) {
    const distance = 21 * (1 - clamp((t - 21.25) / 1.99)) ** 2
    root.position.z = 3.8 + distance
    for (const w of wheels) w.rotation.x = distance / 0.351
    const brake = Math.max(0, t - 22.86)
    body.rotation.x = -0.04 * Math.sin(12 * brake) * Math.exp(-brake * 4)
    const open = ease((t - 24.09) / 0.61)
    doors[0].rotation.y = -open * 2.45
    doors[1].rotation.y = open * 2.45
    if (t > 23.69 && t < 24.09) for (const door of doors) door.rotation.y = 0.014 * Math.sin(t * 59)
    if (t >= 24.33) pour(t - 24.33)
  }
  return { root, animate, reset: () => pour(0) }
}
