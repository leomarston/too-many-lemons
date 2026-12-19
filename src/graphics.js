// 100% is the original High setting. Keep the same pixel budget on large
// displays and allow modest supersampling without scaling the HTML controls.
export const presets = {
  Low: { scale: 60, shadows: 'Off', grass: 'Low', contacts: false },
  Medium: { scale: 75, shadows: 'Medium', grass: 'Medium', contacts: false },
  High: { scale: 100, shadows: 'High', grass: 'High', contacts: true },
  Ultra: { scale: 125, shadows: 'Ultra', grass: 'Ultra', contacts: true },
}
export const levels = ['Off', 'Low', 'Medium', 'High', 'Ultra']
const shadowSize = { Off: 256, Low: 768, Medium: 1280, High: 2048, Ultra: 4096 }

export function graphicsName(settings) {
  return (
    Object.keys(presets).find((name) =>
      Object.keys(presets[name]).every((key) => settings[key] === presets[name][key]),
    ) || 'Custom'
  )
}

export function restoreGraphics(opt) {
  const old = opt.quality === 'Smooth' ? 'Medium' : opt.quality
  const base = Object.hasOwn(presets, old) ? presets[old] : presets.High
  const saved = opt.graphics || {}
  opt.graphics = {
    scale:
      Number.isInteger(saved.scale) && saved.scale >= 50 && saved.scale <= 140 && saved.scale % 5 === 0
        ? saved.scale
        : base.scale,
    shadows: levels.includes(saved.shadows) ? saved.shadows : base.shadows,
    grass: levels.includes(saved.grass) ? saved.grass : base.grass,
    contacts: typeof saved.contacts === 'boolean' ? saved.contacts : base.contacts,
  }
  opt.quality = graphicsName(opt.graphics)
}

export function graphicsRatio(width, height, dpr, scale) {
  const base = Math.min(dpr, Math.sqrt(2520000 / (width * height)))
  return Math.min(base * (scale / 100), 8192 / Math.max(width, height))
}

export function configureShadows(sun, settings) {
  const shadow = sun.shadow
  const side = shadowSize[settings.shadows]
  const enabled = settings.shadows !== 'Off'
  // Keep a valid, small map when disabled. Skipping subsequent shadow draws
  // avoids rebuilding every material when the player changes the setting.
  if (shadow.mapSize.x !== side || shadow.autoUpdate !== enabled) {
    shadow.mapSize.set(side, side)
    shadow.autoUpdate = enabled
    shadow.needsUpdate = true
  }
  shadow.intensity = enabled ? 1 : 0
}
