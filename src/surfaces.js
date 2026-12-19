import { T, clamp } from './core.js'

// Stable streams for individual materials, independent of the layout and simulation.
export function randomStream(seed) {
  return (a = 0, b = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return a + ((b - a) * seed) / 4294967296
  }
}
export function field(n, seed) {
  const sample = randomStream(seed)
  const data = Float32Array.from({ length: n * n }, () => sample(-1, 1))
  return (u, v) => {
    u *= n
    v *= n
    let x = Math.floor(u),
      y = Math.floor(v)
    const a = ((x % n) + n) % n,
      b = (a + 1) % n,
      c = (((y % n) + n) % n) * n,
      d = (c + n) % (n * n)
    u -= x
    v -= y
    u = u * u * (3 - 2 * u)
    v = v * v * (3 - 2 * v)
    return (
      (data[a + c] * (1 - u) + data[b + c] * u) * (1 - v) + (data[a + d] * (1 - u) + data[b + d] * u) * v
    )
  }
}
export function dataMap(bytes, w, h, color = false) {
  const tex = new T.DataTexture(bytes, w, h, T.RGBAFormat)
  tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
export function relief(w, h, height, gain) {
  const data = new Uint8ClampedArray(4 * w * h)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x,
        j = i * 4
      const dx = (height[y * w + ((x + w - 1) % w)] - height[y * w + ((x + 1) % w)]) * gain
      const dy = (height[((y + h - 1) % h) * w + x] - height[((y + 1) % h) * w + x]) * gain
      const factor = 127 / Math.sqrt(1 + dx * dx + dy * dy)
      data[j] = 128 + factor * dx
      data[j + 1] = 128 + factor * dy
      data[j + 2] = 128 + factor
      data[j + 3] = 255
    }
  return dataMap(new Uint8Array(data.buffer), w, h)
}
