// The host deals each accent color once. Players can change their clothes
// without claiming a teammate's color or changing their own skin tone.
export const uniforms = [
  { dye: 0xff3827, seam: 0xd22423, skin: 0xffad74 },
  { dye: 0x15c479, seam: 0x009060, skin: 0xc87a4e },
  { dye: 0x318cf8, seam: 0x1655b9, skin: 0xf2ab75 },
  { dye: 0xffc019, seam: 0xe47510, skin: 0x995437 },
]

export function drawLook(players, random = Math.random) {
  const worn = new Set(Array.from(players, (p) => p.style))
  const pool = uniforms.map((_, id) => id).filter((id) => !worn.has(id))
  return pool.length ? pool[Math.floor(random() * pool.length)] : null
}

export const hats = ['Sun visor', 'Bucket hat', 'Paper cap', 'None']
export const glasses = ['Shades', 'Round', 'None']
export const shirts = [
  'Baseball',
  'Reverse',
  'Midnight',
  'Hoodie',
  'Varsity',
  'Sailor',
  'Overalls',
  'Track jacket',
]
export const cuts = ['Side sweep', 'Curls', 'Ponytail', 'Crop', 'Bob', 'Curtains', 'Twin puffs']
export const tints = [
  ['Chestnut', 0x673721],
  ['Espresso', 0x281c24],
  ['Honey', 0xf3b748],
  ['Copper', 0xc64b20],
  ['Silver', 0xc6c6d3],
  ['Plum', 0x834180],
  ['Ocean', 0x235a79],
]
export const pantsColors = [
  ['Denim', 0x386195],
  ['Ink', 0x26334d],
  ['Charcoal', 0x433f47],
  ['Khaki', 0xd79d65],
  ['Olive', 0x62744c],
  ['Sky', 0x79aede],
  ['Berry', 0x85364c],
]
export const defaults = { hat: 3, glasses: 2, shirt: 0, hair: 0, tint: 0, pants: 0 }
export function startingLook(style) {
  return {
    ...defaults,
    ...[
      {},
      { hair: 1, tint: 1, shirt: 4, pants: 3 },
      { hair: 2, tint: 3, shirt: 3, pants: 1 },
      { hair: 4, tint: 1, shirt: 6, pants: 0 },
    ][style],
  }
}
const choices = { hat: hats, glasses, shirt: shirts, hair: cuts, tint: tints, pants: pantsColors }
// Old saves and room clients may only include a hat and glasses.
export function validGear(gear) {
  if (!Number.isInteger(gear?.hat) || !Number.isInteger(gear?.glasses)) return false
  return Object.entries(choices).every(([key, list]) => {
    const value = gear[key]
    return value === undefined || (Number.isInteger(value) && value >= 0 && value < list.length)
  })
}
export function readGear(gear, fallback = defaults) {
  if (!validGear(gear)) return { ...fallback }
  return Object.fromEntries(Object.keys(choices).map((key) => [key, gear[key] ?? fallback[key]]))
}
export function palette(style, shirt) {
  const { dye, seam } = uniforms[style]
  const ivory = 0xfff4de,
    navy = 0x253454
  return [
    { body: ivory, arms: dye, stripe: ivory, fold: seam },
    { body: dye, arms: ivory, stripe: dye, fold: 0xdbba98 },
    { body: navy, arms: dye, stripe: navy, fold: seam },
    { body: 0x16a892, arms: 0x16a892, stripe: 0x0f7669, fold: 0x11786b },
    { body: dye, arms: ivory, stripe: navy, fold: 0xdeb893 },
    { body: ivory, arms: navy, stripe: ivory, fold: 0x161e31 },
    { body: 0xffbd30, arms: 0xffbd30, stripe: 0xda7128, fold: 0xe58818 },
    { body: 0xd0443a, arms: 0x834096, stripe: 0xffbe45, fold: 0x542268 },
  ][shirt]
}
