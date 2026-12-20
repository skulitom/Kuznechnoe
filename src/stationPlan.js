// Metres along the platform from the bottom of the northern stair, and
// across it toward the island. All five OSM platform segments share this frame.
export const bearing = Math.atan2(141.6, 99.9)
const c = Math.cos(bearing),
  s = Math.sin(bearing)
export function railPoint(u, w) {
  return [777.1 + c * u - s * w, 1066.1 + s * u + c * w]
}
export function railLocal(x, z) {
  return [(x - 777.1) * c + (z - 1066.1) * s, (z - 1066.1) * c - (x - 777.1) * s]
}
export const platformWays = new Set([106170762, 114641074, 178027728, 178027731, 1010803495])
export const depotBuildings = new Set([
  721857925, 138473109, 178027907, 585774707, 585774708, 460742177, 1302596894,
])
export const datum = 10.12 // fitted track bed in height.bin, metres
export const deck = 1.43,
  lower = 0.52,
  board = 0.315,
  island = 0.635
// Each stair starts at its lowest tread. The southern flight has nine
// mapped steps. Other risers and platform widths are photo estimates.
export const flights = [
  { u: 0, w: 0.04, dir: 0, n: 10, length: 4.33, width: 2.32, lo: 0.105, hi: deck },
  { u: 61.29, w: 0.04, dir: Math.PI, n: 9, length: 3.86, width: 2.84, lo: lower, hi: deck },
  { u: 16.7, w: -6.17, dir: Math.PI / 2, n: 9, length: 3.65, width: 2.92, lo: 0.114, hi: deck },
  { u: -1.81, w: 4.84, dir: Math.PI / 2, n: 3, length: 0.86, width: 1.93, lo: board, hi: island },
]
// The 0384 faces the high platform steps. Keep the blue unit at the
// lower platform and leave the pedestrian crossing at u = -1.81 clear.
export const express = { start: 7.5, end: 57.94, w: 3.79 }
export const cabStart = 76.8,
  carLength = 21.05,
  cars = 4
export const islandTrain = [
  { u: -40.6, w: 9.816, turn: 0.0043, length: 17.6, loco: true },
  ...[-19.15, 6.17, 31.49].map((u) => ({
    u,
    w: u < 4 ? 10 + (u - 4) * 0.0043 : 10 - (u - 4) * 0.00029,
    turn: u < 4 ? 0.0043 : -0.00029,
    length: 25.12,
  })),
]
export const wirePosts = [
  [4.8, -4.09],
  [27, -4.64],
  [54.1, -4.38],
  [79.45, -4.7],
  [105, -4.86],
]
export const nameBoards = [9.4, 51.05]
export const accessRamp = { base: flights[1], left: -2.49, right: -1.38, landing: 1.37 }
export const serviceWagons = [
  // wagon centres relative to the two buffer stops and main goods line
  ...Array.from({ length: 7 }, (_, i) => [
    3 + i * 13.89,
    15.72 + Math.abs(i * 13.89 - 41) * 0.0015,
    i < 3 ? -0.0025 : 0.0012,
  ]),
  [-12, -10.16, -0.0324],
  [-25.9, -9.7, -0.0324],
]
export function stationSurface(u, w) {
  const { base, left, right } = accessRamp
  if (w >= left && w <= right && u >= base.u - base.length && u <= base.u)
    return base.lo + ((base.u - u) / base.length) * (base.hi - base.lo)
  if (u >= base.u && u <= base.u + accessRamp.landing && w >= left && w < -2.06) return lower
  if (u >= 4.33 && u <= 57.43 && w >= -2.52 && w <= 1.9) return deck
  if (u >= 61.29 && u <= 175.63 && w >= -2.06 && w <= 1.85) return lower
  if (u >= -19.2 && u <= 18.66 && w >= 5.7 && w <= 7.63) return island
  if (u >= -2.9 && u <= -0.72 && w >= 1.45 && w <= 4.84) return board
  for (const a of flights) {
    const dx = u - a.u,
      dz = w - a.w,
      x = dx * Math.cos(a.dir) + dz * Math.sin(a.dir),
      z = dz * Math.cos(a.dir) - dx * Math.sin(a.dir)
    if (x >= 0 && x <= a.length && Math.abs(z) <= a.width / 2)
      return a.lo + ((a.hi - a.lo) * Math.min(a.n, 1 + Math.floor((x * a.n) / a.length))) / a.n
  }
  if (u >= -23 && u < 4.33 && w >= -2.55 && w < 1.5) return 0.105
  return 0
}
export function stationFloor(x, z, base) {
  if (x < 747 || x > 886 || z < 1046 || z > 1218) return base
  const h = stationSurface(...railLocal(x, z))
  return h ? datum + h : base
}
export function depotObstacles() {
  const shapes = []
  function rect(u, w, width, depth, a = 0) {
    shapes.push(
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([i, j]) =>
        railPoint(
          u + ((i * width) / 2) * Math.cos(a) - ((j * depth) / 2) * Math.sin(a),
          w + ((i * width) / 2) * Math.sin(a) + ((j * depth) / 2) * Math.cos(a),
        ),
      ),
    )
  }
  rect(cabStart + (carLength * cars) / 2, 3.8, carLength * cars, 3.46)
  rect((express.start + express.end) / 2, express.w, express.end - express.start, 3.47)
  for (const { u, w, length, turn } of islandTrain) rect(u, w, length, 3.15, turn)
  for (const [u, w] of wirePosts) rect(u, w, 0.24, 0.23)
  rect(wirePosts[2][0] - 1.43, wirePosts[2][1], 0.24, 0.23)
  for (const w of [accessRamp.left, accessRamp.right, 1.45]) rect(59.36, w, 3.86, 0.055)
  for (const [u, w, angle] of serviceWagons) rect(u, w, 13.46, 3.14, angle)
  rect(-3.8, -3.29, 1.25, 1.25)
  rect(31.45, -2.37, 3.36, 0.09)
  rect(31.45, -2.02, 2.87, 0.52)
  rect(-21.27, -55.24, 6.32, 4.75)
  for (const [u, w] of [
    [-39.36, -54.371],
    [-42.42, -54.79],
  ])
    rect(u, w, 4.21, 1.74, -Math.PI / 2 + 0.056)
  for (const u of [4.65, 6.03, 12.04, 13.48]) rect(u, -55.09, 1.357, 0.946)
  for (const u of [-17.91, -9.49]) rect(u, -32.883, 0.15, 22.04)
  // railing along the back of the platform, broken at the station steps
  for (const [lo, hi] of [
    [4.38, 15.17],
    [18.23, 57.36],
  ])
    rect((lo + hi) / 2, -2.5, hi - lo, 0.054)
  return shapes
}
export const seats = [
  [36.32, -2.04],
  [51.6, -2.02],
  [46.39, -6.43],
  [43.22, -6.1],
  [39.3, -5.93],
  [35.7, -6.02],
]

export function onForecourt(x, z) {
  if (x < 667 || x > 936 || z < 885 || z > 1161) return false
  const [u, w] = railLocal(x, z)
  return (u >= -50 && u <= 72 && w >= -99 && w <= 0) || (u < -50 && u >= -128 && w >= -70 && w <= -51)
}
