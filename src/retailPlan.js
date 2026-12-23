import { site } from './allotmentPlan.js'

// Distances along the south wall of Юбилейная, 1. Intersections of
// sightlines from the two panorama positions constrain the two kiosks,
// the blue car and the runs of windows between the stairways.
export const arcade = site(1280.6, -135.2, 72.12, 0, Math.atan2(26.7, 67))
const place = (u, v, w, d) => site(...arcade.point(u, v), w, d, arcade.a)
export const press = place(16.17, 17.28, 2.43, 3.19)
export const blueBooth = place(50.2, 11.43, 3.04, 4.31)
export const retailCar = [...arcade.point(20.64, 11.09), arcade.a - Math.PI / 2, 0x1476af, 'suv']
export const doorsAt = [24.28, 43.54]
// The shop windows between the doors, by the edges of their panes. A pane half
// as wide stands next to each door. Heights are over the pavement by the wall.
export const paneEdges = [
  [14.76, 15.59, 17.695, 19.8, 21.905, 22.91],
  [25.65, 26.655, 28.728, 30.801, 32.874, 34.946, 37.019, 39.092, 41.165, 42.17],
  [44.91, 45.915, 48.041, 50.168, 52.294, 54.42],
]
export const shopWindows = paneEdges.flatMap(edges => edges.slice(1).map((right, i) => ({ left: edges[i], right })))
export const glazing = { ledge: 1.2, low: 1.95, transom: 3.36, top: 3.75 }
export const stairs = doorsAt.flatMap((u) =>
  Array.from({ length: 5 }, (_, i) => ({
    ...place(u, (1.61 + i * 0.344) / 2, 6.44 + i * 0.124, 1.61 + i * 0.344),
    top: 17.024 - i * 0.15,
  })),
)
export const walks = [
  place(33.47, 3.44, 38.43, 6.88),
  place(21.69, 17.44, 7.69, 21.12),
  place(43.55, 15.94, 8.67, 18.12),
  place(32.375, 15.43, 13.68, 2.95),
  place(15.73, 18.66, 4.23, 5.42),
  place(48.71, 14.09, 3.01, 4.59),
  place(16.89, 24.685, 1.91, 6.63),
]
export const frontTrees = [
  [4.34, 9.01],
  [8.35, 16.43],
  [11.95, 18.17],
  [13.25, 8.66],
  [26.91, 13.22],
  [29.1, 9.64],
  [32.72, 12.3],
  [35.88, 12.9],
  [29.87, 19.16],
  [30.7, 20.21],
  [35.5, 19.78],
  [39, 7.89],
  [53.66, 8.45],
  [55.61, 15.71],
].map(([u, v]) => place(u, v, 0.34, 0.34))
export const seats = [place(27.98, 16.17, 2.27, 0.65), place(36.57, 14.57, 2.27, 0.65)]
export const bins = [place(29.64, 16.21, 0.51, 0.46), place(35.01, 14.57, 0.51, 0.46)]
const stairEdges = doorsAt.flatMap((u, i) =>
  [-1, 1].flatMap((s) => [
    place(u + s * 3.298, 1.589, 0.27, 3.204),
    ...(i ? [] : [place(u + s * 2.722, 2.215, 0.058, 1.55)]),
  ]),
)
export const shopObstacles = [press, blueBooth, ...frontTrees, ...seats, ...bins, ...stairEdges]
export function retailGround(x, z) {
  if (x < 1269 || x > 1349 || z < -137 || z > -94) return false
  const u = (x - arcade.x) * Math.cos(arcade.a) + (z - arcade.z) * Math.sin(arcade.a)
  const v = (z - arcade.z) * Math.cos(arcade.a) - (x - arcade.x) * Math.sin(arcade.a)
  return u > 1.5 && u < 65 && v > 0 && v < 28.5
}
export function retailFloor(x, z, h) {
  if (!retailGround(x, z)) return h
  for (const stair of stairs) if (stair.contains(x, z)) return stair.top
  return walks.some((path) => path.contains(x, z)) ? h + 0.076 : h
}
