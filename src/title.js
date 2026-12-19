import { V, scene, camera, group, box, blob, bake, clamp, PI } from './core.js'
import { hillside, fruit } from './hill.js'
import { half } from './press.js'
import { paperCup } from './props.js'

// A little still life at the curb, in front of the player's stand.
function display() {
  const display = group(scene)
  const counter = group(display)
  for (let i = 0; i < 4; i++)
    box(counter, 0, -0.027, i * 0.21 - 0.19, 1.25, 0.05, 0.206, i % 2 ? 0xe79a50 : 0xf4af61, 0.009)
  paperCup(counter, 0.11, 0.001, -0.094).rotation.y = -0.13
  blob(counter, 0.11, 0.002, -0.094, 0.265, 0.24)
  bake(counter)
  for (const [x, z, yaw, roll] of [
    [-0.239, -0.068, -0.63, 0.25],
    [-0.115, 0.069, 0.44, -0.16],
    [0.276, -0.079, -0.52, 0.1],
    [0.15, 0.105, 0.61, -0.28],
  ]) {
    const l = fruit(display, x, 0.078, z, true)
    l.rotation.set(0.14, yaw, roll, 'YXZ')
    blob(display, x, 0.002, z, 0.32, 0.24)
  }
  const slice = half(display, false).root
  slice.getObjectByName('tip-rind').name = 'Title lemon'
  slice.position.set(-0.008, 0.071, 0.166)
  slice.rotation.set(-2.02, 0.24, 0.12)
  blob(display, -0.008, 0.002, 0.166, 0.227, 0.224)
  return display
}
export function titleScene(plant) {
  const prop = display()
  let restore = plant.clearStreet()
  const center = V(6.94, 1.355, 13.05)
  let time = 0
  function show(dt, motion) {
    hillside.visible = false
    const aspect = innerWidth / innerHeight
    if (motion) time += dt
    const a = Math.sin(time * 0.231),
      b = Math.sin(time * 0.324)
    const narrow = aspect <= 0.8
    const shift = narrow ? 0 : aspect <= 1.2 ? 0.256 : 0.214
    const height = narrow ? -0.21 : 0.012
    camera.fov = narrow ? 76 : clamp(55 + (1.58 - aspect) * 21, 47, 73)
    camera.position.set(2.39 + 0.068 * b, 1.32 + 0.021 * b, 14.16 + 0.172 * a)
    camera.lookAt(center)
    camera.setViewOffset(
      innerWidth,
      innerHeight,
      -shift * innerWidth,
      height * innerHeight,
      innerWidth,
      innerHeight,
    )
    const scale = Math.tan((camera.fov * PI) / 360)
    prop.visible = !narrow
    prop.position.set((0.865 - 0.5 - shift) * aspect * 2 * scale, -scale * 1.042, -1.014)
    prop.position.applyQuaternion(camera.quaternion).add(camera.position)
    prop.rotation.y = camera.rotation.y + 0.16 + 0.041 * a
    prop.scale.setScalar(scale / 0.52)
    camera.updateMatrixWorld()
  }
  function hide(play) {
    prop.visible = false
    hillside.visible = true
    camera.clearViewOffset()
    camera.position.set(3.83, 1.59, 19.85)
    camera.rotation.set(0.089, -0.036, 0, 'YXZ')
    camera.fov = 63
    camera.updateProjectionMatrix()
    if (play) {
      restore?.()
      restore = null
      prop.removeFromParent()
    }
  }
  return { show, hide }
}
