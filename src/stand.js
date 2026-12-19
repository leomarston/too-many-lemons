// Free improvements are keyed to lifetime sales. Spending, reloading or
// switching operators cannot remove them or award the same bonus twice.
export const awards = [
  [55, 'spout', 'Faster filling', 'Fill drinks 20% faster', 'twist'],
  [260, 'pour', 'Auto pour', 'Keep holding E after pressing to fill your drinks', 'twist'],
  [410, 'blade', 'Faster lever', 'Press whole lemons 30% faster or work rows of 16', 'lever'],
  [730, 'wheels', 'Faster deliveries', 'Drinks no longer slow you down', 'tray'],
  [1190, 'shovel', 'Bigger barrow', 'Wheelbarrows carry 48 lemons. Carts fill in 4 scoops.', 'barrow'],
  [1800, 'drum', '64 per turn', 'The mill crushes 64 lemons per turn', 'mill'],
  [3000, 'haul', 'Lighter loads', 'Halve the slowdown from carrying fruit', 'pail'],
  [4130, 'lining', '256 per barrel', 'Carry 256 cups per barrel', 'barrel'],
  [6300, 'stomp', '256 per stomp', 'Stomp 256 lemons per landing', 'vat'],
  [8140, 'coupler', 'Faster unloading', 'Tip loads and serve deliveries 25% faster', 'pail'],
  [11300, 'valve', 'Faster pipe', 'Juice travels twice as fast through the pipe', 'pipe'],
  [13000, 'spring', 'Bigger batches', 'Mill 128 per turn or stomp 512 per landing', 'mill'],
  [16900, 'tank', 'Bigger tank', 'Store 6,144 cups at the stand before the loader', 'pipe', 'loader'],
  [24600, 'cart', 'Quicker tipping', 'Tip fruit in half the time', 'pail'],
  [29500, 'stride', 'Full speed', 'Full loads of fruit move at top speed', 'pail'],
  [36900, 'drive', 'Faster press', 'The engine press cycles 15% faster', 'engine'],
  [51000, 'ramp', 'Larger hopper', 'Double the hopper space before the loader', 'belt', 'loader'],
  [97000, 'feed', 'Faster belt', 'The first conveyor moves 520 lemons per second', 'belt', 'loader'],
  [120000, 'tap', 'Faster sales', 'Empty the stand tank in half the time', 'pipe', 'tanker'],
  [300000, 'turbo', 'Faster hauling', 'Your conveyor and vehicles move fruit faster', 'belt'],
  [650000, 'piston', 'Bigger strokes', 'Your engine press now takes 8,192 per stroke', 'engine', 'tanker'],
  [
    1770000,
    'roller',
    'Faster belt',
    'Your conveyor moves at least 5,200 lemons per second',
    'belt',
    'tanker',
  ],
  [3600000, 'return', 'Larger hopper', 'The hopper now holds at least 1.5 million lemons', 'belt', 'digger'],
  [8350000, 'fuel', 'Faster belt', 'Conveyor speed doubles', 'belt', 'digger'],
  [13200000, 'bearings', 'Bigger loads', 'The hopper holds at least 8 million lemons', 'belt', 'digger'],
  [62000000, 'wheel', 'Faster belt', 'Move at least 200,000 lemons per second', 'belt'],
  [125000000, 'flywheel', 'Bigger strokes', 'Crush 300,000 lemons per engine stroke', 'engine', 'giant'],
  [200000000, 'ram', 'Faster pressing', 'More juice per minute at the press', 'engine'],
  [350000000, 'wide', 'Bigger loads', '25% larger batches and a faster conveyor', 'engine'],
  [490000000, 'gears', 'Faster belt', 'Your conveyor runs 14% faster', 'belt'],
  [650000000, 'final', 'Faster hauling', 'Fruit reaches the hopper faster', 'belt'],
  [820000000, 'deep', 'Bigger loads', 'Crush 20% more lemons per stroke', 'engine'],
].map(([at, id, name, detail, tools, until]) => ({ at, id, name, detail, tools: tools.split(' '), until }))
const thresholds = Object.fromEntries(awards.map((p) => [p.id, p.at]))
export const earned = (s, id) => s.sold >= thresholds[id]
// Savings apply automatically if a tool is bought late. Only point out
// changes to equipment that the player can use now.
export const relevant = (s, a) =>
  a.tools.some((id) => s.owned.includes(id)) && (!a.until || !s.owned.includes(a.until))
export function awardText(s, award) {
  const owns = (id) => s.owned.includes(id)
  if (award.id === 'blade' && !owns('chop')) return 'Press whole lemons 30% faster'
  if (award.id === 'shovel' && !owns('cart')) return 'Your wheelbarrow now carries 50% more lemons'
  if (award.id === 'spring' && !owns('vat')) return 'Mill 128 lemons per turn'
  if (award.id === 'turbo' && !owns('loader') && !owns('roller')) return 'Your conveyor runs faster'
  if (award.id === 'ram' && owns('giant')) return 'Your big press cycles 15% faster'
  if (award.id === 'wide' && owns('digger')) return '25% more per cut and stroke, with a faster belt'
  if (award.id === 'deep' && owns('digger')) return '20% more per cut and stroke'
  if (award.id === 'final' && owns('twin')) return 'The linked digger runs at 80% speed'
  return award.detail
}
export const scoopParts = (s) => (earned(s, 'shovel') ? 4 : 6)
export const handful = (s) => (earned(s, 'shovel') ? 8 : 6)
export const driveBoost = (s, id) =>
  (earned(s, 'fuel') ? 1.24 : earned(s, 'turbo') ? 1.12 : 1) *
  (id === 'roller' && earned(s, 'bearings') ? 1.2 : 1)
export const tipBoost = (s) => (earned(s, 'cart') ? 2 : 1)
export const serveBoost = (s) => (earned(s, 'coupler') ? 1.25 : 1)
export const tapBoost = (s) => (earned(s, 'tap') ? 2 : 1)
export const fillBoost = (s) => (earned(s, 'spout') ? 1.2 : 1)
export function cycleBoost(s, id) {
  if (id === 'lever' && !s.slices && earned(s, 'blade')) return 1.3
  if (id === 'digger' && earned(s, 'final')) return 1.5
  if (
    (id === 'engine' && earned(s, 'drive')) ||
    (id === 'giant' && earned(s, 'ram')) ||
    (id === 'digger' && earned(s, 'wheel'))
  )
    return 1.15
  return 1
}
