// From the head of Yubileynaya towards the recessed centre of the bathhouse.
// The two levels and split stair are visible from Molodyozhnaya in Aug 2013.
// Offsets and tread counts are estimates. A unit in either direction is 1 m.
export const bathId = 146972238
export const bathAxis = [943, -235.4, Math.atan2(-9.6, -26.2)]
const [x, z, a] = bathAxis
export const onBath = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v]
export const lower = 23.92,
  middle = 25.21,
  high = 26.87
export const bathFlights = [
  [0.57, 4.05, -4.89, 2.04, 8, lower, middle],
  [0.57, 4.05, 4.89, 2.04, 8, lower, middle],
  [7.12, 11.39, 0, 2.89, 10, middle, high],
]
export const bathCars = [
  [...onBath(-13.84, 3.015), a, 0x50524c, 'car', 0.115],
  [...onBath(-18.02, -9.66), a - Math.PI / 2, 0xbcc4c8, '4x4', 0.1],
]
export const bathTrees = [
  [2.54, -6.751, 11.12, 2, 1.02],
  [1.19, 6.84, 10.32, 2, 0.67],
  [6.88, 11.95, 12.29, 3, 1.95],
  [9.74, -11.66, 12.9, 3, 1.83],
  [7.47, -13.23, 9.36, 2, 0.96],
  [10.12, 16.4, 9.15, 2, 1.46],
  [-2.12, -6.93, 8.6, 2, 0.39],
  [-1.69, 8.91, 11.6, 3, 1.03],
].map(([u, v, ...rest]) => [...onBath(u, v), ...rest])
// Replace the thin generic paths by the slabs, stairs and retaining walls
// below. The two endpoints of the long hill path are left untouched.
const links = [
  [927, -241.7],
  [936.1, -231.9],
  [940.4, -244.3],
  [930.4, -240.3],
  [945.5, -242.5],
]
export const onBathSteps = ([x, z]) => links.some(([a, b]) => a === x && z === b)
export function bathObstacles(block) {
  block(2.34, 0, 3.37, 7.55)
  for (const s of [-1, 1]) {
    // The wall under the rail, the rail beside the stair and the planters. The terrace itself is open.
    block(7.25, s * 5.85, 0.35, 8.75)
    block(9.26, s * 1.44, 4.27, 0.08)
    block(10.15, s * 8.04, 1.06, 3.43)
    block(2.31, s * 5.91, 3.52, 0.07)
  }
}
export function bathSlabs(slab) {
  // u, v, length, width, top above datum
  slab(-0.58, 0, 2.3, 12.04, lower)
  slab(5.585, 0, 3.07, 12.04, middle)
  for (const [start, end, v, width, n, base, top] of bathFlights) {
    const tread = (end - start) / n
    for (let i = 0; i < n; i++)
      slab(start + (i + 0.5) * tread, v, tread, width, base + ((top - base) * (i + 1)) / n)
  }
  slab(13.755, 0, 4.73, 20.56, high)
  slab(18.51, 0, 4.78, 20.56, high + 0.013)
  slab(24.064, -0.95, 6.33, 23.92, high + 0.022)
}
