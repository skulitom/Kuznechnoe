import { site } from './allotmentPlan.js'

// Ровное, inbound platform (OSM node 257420179). The paving meets the
// mapped path on the south side of the shelter. The wrought sign is
// estimated from the 2013 photograph, east of today's pedestrian crossing.
export const stopPad = site(1534.75, -69.97, 14.4, 4.82, 0.015)
export const stopShelter = site(1534.75, -71.45, 3.84, 1.61, stopPad.a)
export const stopPole = site(...stopPad.point(6.67, 1.73), 0.16, 0.16, -1.31)
export const townSign = site(1567.7, -67.41, 2.76, 0.28, -1.015)
export const signLegs = [-0.54, 0, 0.54]
export const stopKerb = [
  [1505.18, -64.11],
  [1518.1, -64.63],
  [1527.55, -67.72],
  [1541.91, -67.46],
  [1552.2, -64.68],
  [1558.1, -64.65],
  [1560.1, -64.57],
  [1575.1, -63.71],
  [1576.14, -64.86],
  [1576.44, -68.92],
  [1575.93, -70.21],
]
export const stopBay = stopKerb.slice(1, 4).map(([x, z], i) => {
  const [east, north] = stopKerb[i + 2]
  return [
    [x, z],
    [x, -64.1],
    [east, -64.1],
    [east, north],
  ]
})
// The same twelve flat sheets make the arch on all four shelters.
const middle = .065, reach = 1.042, bay = reach / 6
export const arch = Array.from({ length: 13 }, (_, i) =>
  [2.315 + Math.sin(Math.PI * i / 12) * .38, middle + bay * (i - 6)])
export const sidePosts = [-1.88, 1.88], braces = [.755, 1.98, 2.264]
export const grille = Array.from({ length: 9 }, (_, i) => (i - 4) * .151)
export const stopPlate = [0, 2.805, .038, .711, 1.01, .043]

function archHeight(distance) {
  const section = Math.min(6, distance / bay), i = Math.min(5, Math.floor(section))
  return arch[6 + i][0] + (arch[7 + i][0] - arch[6 + i][0]) * (section - i)
}

export function shelterObstacles(hut, signs, terrain = () => 0, lift = .173, poleLift = lift) {
  const base = terrain(hut.x, hut.z) + lift, parts = []
  const c = Math.cos(hut.a), s = Math.sin(hut.a)
  const ring = (at, u, v, w, d) => site(...at.point(u, v), w, d, at.a).ring
  const wall = (u, v, w, d, top) => parts.push({ ring: ring(hut, u, v, w, d), from: -Infinity, to: base + top })
  const box = (u, h, v, w, height, d, at = hut, y = base) =>
    parts.push({ ring: ring(at, u, v, w, d), underside: y + h - height / 2, to: y + h + height / 2 })
  wall(0, -.765, 3.84, .09, 2.287)
  box(1.26, 1.57, -.7, .471, .548, .044)
  for (const u of sidePosts) {
    for (const v of [-.766, .76]) wall(u, v, .072, .072, 2.36)
    wall(u, 0, .049, 1.521, .7175)
    for (const h of braces) box(u, h, 0, .075, .049, 1.536)
    for (const v of grille) box(u, 1.389, v, .02, 1.24, .02)
  }
  for (const v of [-.967, 1.104]) box(0, 2.306, v, 4.062, .105, .065)
  parts.push({
    ring: ring(hut, 0, middle, 4, 2 * reach), to: base + arch[6][0] + .035,
    underside(x, z, feet, r) {
      // The outer edge of the head meets the arch first. A ball already
      // above even the higher edge flies clear, including near the eaves.
      const distance = Math.abs((z - hut.z) * c - (x - hut.x) * s - middle)
      if (feet > base + archHeight(Math.max(0, distance - r)) + .035) return Infinity
      return base + archHeight(distance + r) - .035
    },
  })
  for (const sign of signs) {
    const y = terrain(sign.x, sign.z) + poleLift
    parts.push({ ring: ring(sign, 0, 0, .18, .18), from: -Infinity, to: y + .0725 },
      { ring: ring(sign, 0, 0, .072, .072), from: -Infinity, to: y + 3.096 })
    box(...stopPlate, sign, y)
  }
  return parts
}
export function stopObstacles(terrain) {
  return [
    ...shelterObstacles(stopShelter, [stopPole], terrain),
    ...signLegs.map((u) => site(...townSign.point(u, 0), 0.132, 0.132, townSign.a).ring),
  ]
}
export function onStopIsland(x, z) {
  // Keep the sightline from the gravel shoulder across the crossing open.
  if (x > 1545 && x < 1591 && z > -57 && z < -46.1) return true
  return x >= 1511 && x < 1594 && z < -57 && z > -99 + (x - 1511) * 0.377
}
export function stopFloor(x, z, h) {
  if (x > 1526 && x < 1543 && stopPad.contains(x, z)) return h + 0.173
  return h
}
