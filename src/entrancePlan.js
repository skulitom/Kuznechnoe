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
export function shelterObstacles(hut, pole) {
  const rect = (u, v, w, d) => site(...hut.point(u, v), w, d, hut.a).ring
  return [
    rect(0, -0.765, 3.84, 0.09),
    rect(-1.88, 0, 0.09, 1.61),
    rect(1.88, 0, 0.09, 1.61),
    rect(0, -0.32, 3.29, 0.47),
    pole.ring,
  ]
}
export function stopObstacles() {
  return [
    ...shelterObstacles(stopShelter, stopPole),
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
