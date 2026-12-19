import { slopeFruit } from './slope.js'
import { T, scene, camera } from './core.js'
import { ao } from 'three/addons/tsl/display/GTAONode.js'
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js'
import {
  dot,
  mix,
  texture,
  vec2,
  vec3,
  vec4,
  uniform,
  smoothstep,
  uv,
  PCFShadowFilter,
} from 'three/tsl'

// The preview controls use hundredths of an exposure stop and percentage points.
export const daylightSettings = Object.freeze({
  saturation: 108,
  exposure: 15,
  contrast: 0,
  warmth: -7,
  shadows: -3,
})

export function daylightLighting(sun) {
  const hemi = scene.children.find((c) => c.isHemisphereLight)
  const rim = scene.children.find((c) => c.isDirectionalLight && c !== sun)
  sun.position.set(-29, 24, 15)
  sun.intensity = 3.03
  hemi.intensity = 1.29
  rim.intensity = 0.61
}

// Share the preview shader with the game so highlights and shadows receive
// the same treatment, before the renderer converts linear RGB to the display.
export function colorGrade(shaded) {
  const luma = (c) => dot(c, vec3(0.2126, 0.7152, 0.0722))
  const saturation = uniform(1),
    exposure = uniform(1),
    contrast = uniform(1),
    warmth = uniform(0),
    shadows = uniform(0)
  const tint = vec3(warmth.add(1), 1, warmth.oneMinus())
  const shadowWeight = smoothstep(0.015, 0.38, luma(shaded)).oneMinus()
  const litColor = shaded.max(0).mul(exposure).mul(tint).mul(shadowWeight.mul(shadows).add(1))
  const curved = litColor.div(0.18).pow(contrast).mul(0.18)
  // Work in perceptual space to keep sunny yellow fruit from clipping too early.
  const perceptual = curved.sqrt()
  const adjusted = mix(vec3(luma(perceptual)), perceptual, saturation).max(0)
  return {
    rgb: adjusted.mul(adjusted),
    set(look) {
      saturation.value = look.saturation / 100
      exposure.value = 2 ** (look.exposure / 100)
      contrast.value = 1 + look.contrast / 100
      warmth.value = look.warmth / 100
      shadows.value = look.shadows / 100
    },
  }
}

// A separate, single-sample depth buffer keeps the visible scene antialiased.
// Resolve the ambient shadow mask once per view, never during a comparison wipe.
export function daylightContacts(realtime = false) {
  const depthOnly = realtime ? new T.MeshBasicNodeMaterial({ colorWrite: false }) : null
  const depth = new T.RenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1) })
  const mask = new T.RenderTarget(1, 1, { format: T.RedFormat, depthBuffer: false })
  const depthNode = texture(depth.depthTexture)
  const shadows = ao(depthNode, null, camera)
  shadows.samples.value = realtime ? 16 : 32
  shadows.resolutionScale = realtime ? 0.5 : 1
  shadows.radius.value = 0.36
  shadows.thickness.value = 0.3
  const smooth = denoise(shadows.getTextureNode(), depthNode, null, camera)
  smooth.radius.value = 3
  const material = new T.MeshBasicNodeMaterial()
  material.fragmentNode = vec4(mix(1, smooth.r, 0.59))
  material.depthTest = material.depthWrite = false
  const quad = new T.QuadMesh(material)
  return {
    mask: mask.texture,
    update(renderer, width, height) {
      if (realtime) {
        width = Math.round(width / 2)
        height = Math.round(height / 2)
      }
      depth.setSize(width, height)
      mask.setSize(width, height)
      renderer.setRenderTarget(depth)
      const previous = scene.overrideMaterial
      // The continuous hill underneath the fruit supplies the contact depth.
      // Sampling millions of tiny fruit at half resolution adds mottled shadows.
      const showFruit = slopeFruit.visible
      try {
        slopeFruit.visible = false
        if (depthOnly) scene.overrideMaterial = depthOnly
        renderer.render(scene, camera)
      } finally {
        slopeFruit.visible = showFruit
        scene.overrideMaterial = previous
      }
      renderer.setRenderTarget(mask)
      quad.render(renderer)
    },
  }
}

// A fixed disk of bilinearly filtered taps softens the penumbra without the
// stippling that the game's fast five-tap filter shows at larger radii.
export function daylightSun(sun, fixed = false) {
  const soft = uniform(false)
  const radius = 3.7 / sun.shadow.mapSize.x
  sun.shadow.filterNode = (inputs) => {
    const { depthTexture, shadowCoord } = inputs
    const sample = (offset) =>
      texture(depthTexture, shadowCoord.xy.add(offset)).compare(shadowCoord.z)
    let sum = sample(vec2(0)).mul(2)
    let weights = 2
    const count = 20
    for (let i = 0; i < count; i++) {
      const theta = i * 2.39996323
      const r = Math.sqrt((i + 0.5) / count)
      const weight = 1 - 0.72 * r * r
      const offset = vec2(Math.cos(theta) * r * radius, Math.sin(theta) * r * radius)
      sum = sum.add(sample(offset).mul(weight))
      weights += weight
    }
    return fixed ? sum.div(weights) : soft.select(sum.div(weights), PCFShadowFilter(inputs))
  }
  return (enabled) => {
    soft.value = enabled
  }
}

// Keep grading local to the outdoor world and its interiors. The wardrobe
// viewer and the underground finale render their own independent scenes.
export function streetRenderer(renderer, sun) {
  daylightLighting(sun)
  daylightSun(sun, true)
  // Only offer the additional depth and occlusion passes on WebGPU.
  const contacts = renderer.backend.isWebGPUBackend ? daylightContacts(true) : null
  const target = new T.RenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 })
  const useContacts = uniform(1)
  const color = texture(target.texture, uv()).rgb.max(0)
  const grade = colorGrade(
    contacts ? color.mul(mix(1, texture(contacts.mask, uv()).r, useContacts)) : color,
  )
  grade.set(daylightSettings)
  const material = new T.MeshBasicNodeMaterial()
  material.fragmentNode = vec4(grade.rgb, 1)
  material.depthTest = material.depthWrite = false
  const quad = new T.QuadMesh(material)
  return (quality, ambient = quality === 'High' || quality === 'Ultra') => {
    const { width, height } = renderer.domElement
    target.setSize(width, height)
    useContacts.value = +(contacts !== null && ambient)
    if (useContacts.value) contacts?.update(renderer, width, height)
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}
