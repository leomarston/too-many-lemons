export const setback = 4
export function inBay({ x, z }) {
  return x >= 15.05 && x < 17.65 + setback && z > 6.4 && z < 12.3
}
export function inside({ x, z }) {
  return x >= 17.65 + setback && x <= 25.25 + setback && z >= 5.85 && z <= 18.25
}
export function floorAt(p) {
  return inside(p) || (p.x >= 15.5 + setback && p.x < 17.65 + setback && p.z >= 12.35 && p.z <= 18.35)
    ? 0.24
    : 0.064
}
export const frontDoor = { x: 17.65 + setback, z: 13.77, y: 1.57 }
export function restoreDriveway(x, z) {
  return x > 14.84 && x < 15.54 && z > 6.34 && z < 12.34 ? 14.67 : x
}
export function migrateHouse(save) {
  if (!save.state || save.state.workshopVersion) return
  for (const v of [save.pose, ...(save.loose || [])]) {
    if (!v) continue
    if (v[0] >= 17.65 || (v[0] >= 15.5 && v[2] > 12.35 && v[2] < 18.35)) v[0] += setback
    else if (v[0] > 14.84 && v[2] > 6.34 && v[2] < 12.34) v[0] = 14.67
  }
}
