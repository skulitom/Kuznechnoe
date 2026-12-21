import { site } from './allotmentPlan.js'

// Two different mapped links meet at the lane behind No. 4. The long one
// has a recorded count. The shorter count and rise are estimates from
// the top landing and the level of the parking court beyond the trees.
function staircase(x, z, dx, dz, width, count, low, rise) {
  const len = Math.hypot(dx, dz)
  const a = Math.atan2(dz, dx)
  const axis = site(x, z, 0, 0, a)
  const run = len / count
  const along = (X, Z) => ((X - x) * dx + (Z - z) * dz) / len
  const across = (X, Z) => ((Z - z) * dx - (X - x) * dz) / len
  return { ...axis, width, count, low, rise, len, run, along, across }
}
export const forty = staircase(1220.7, 9.4, -12.9, 33, 1.62, 40, 21.23, 0.15)
export const north = staircase(1233.1, -34.9, -3.3, 11.7, 1.72, 16, 17.32, 0.154)
export const ascents = [forty, north]
export const treads = ascents.flatMap(({ point, run, count, low, rise, width, a }) =>
  Array.from({ length: count }, (_, i) => ({
    ...site(...point(run * (i + 0.5), 0), run, width, a),
    top: low + rise * (i + 1),
  })),
)
export const paths = [
  [
    [-4.6, 0],
    [-3.05, -0.46],
    [-1.77, -1.18],
    [-0.18, -1.87],
    [1.65, -2.14],
    [5.4, -2.55],
    [8.8, -3.29],
    [12.1, -3.21],
    [18.6, -2.65],
    [24, -3.42],
    [29.7, -3.11],
    [35, -2.57],
    [37.8, -0.15],
  ],
  [
    [-3.9, 0],
    [-2.52, 0.61],
    [-1.19, 1.54],
    [0.32, 1.91],
    [2.2, 1.99],
    [6.8, 2.74],
    [12.3, 3.16],
    [16.6, 2.61],
    [23.1, 3.25],
    [27.6, 3.58],
    [33.1, 2.76],
    [37.2, 0.32],
  ],
].map((line) => line.map((pt) => forty.point(...pt)))

// The shortcut to the block leaves the right-hand tread below the
// whitewashed pole. The narrower uphill spur skirts the pole and pine.
const turn = forty.point(-.03, 3.24)
const sidePaths = [
  [paths[1][2], forty.point(-.51, 2.38), turn, [1215.61, 8.01], [1213.78, 6.4], [1208.36, 6.56]],
  [turn, forty.point(.28, 4.35), forty.point(1.43, 4.83), forty.point(3.75, 5.91),
    forty.point(5.06, 5.95), [1212.9, 14.7], [1203.4, 32.2], [1196.9, 40.8]],
]

// The approach and worn tracks are shared by the detailed map and the ground.
export const bankWalks = [
  [[north.point(north.len - .12, 0), [1229.7, -20.1], [1229.5, -14.3],
    [1225.1, -3], [1223.1, 2.8], forty.point(-3.9, 0), forty.point(0, 0)], 2.16],
  ...paths.map(line => [line, 1.19]),
  [sidePaths[0], 1.03],
  [sidePaths[1], .87],
]

// The original height grid smooths out the descent and the cut into the bank.
// Keep one shared surface under the concrete, service yard and footpaths.
export function gradeAscents(raw, rear) {
  const n = Math.sqrt(raw.length),
    step = 5600 / (n - 1)
  const clamp = (v) => Math.min(1, Math.max(0, v))
  for (let j = Math.ceil(2740 / step); j <= 2852 / step; j++) {
    for (let i = Math.ceil(3993 / step); i <= 4056 / step; i++) {
      const x = i * step - 2800,
        z = j * step - 2800,
        k = j * n + i
      let h = raw[k] / 100
      const blend = (target, distance, margin) => {
        h += (target - h) * clamp(1 - distance / margin)
      }
      // Give the parked cars and the foot of the steps a common level.
      const t = north.along(x, z),
        w = north.across(x, z)
      const upper = north.low + north.rise * north.count
      if (z < -15) {
        blend(north.low - 0.06 + 0.025 * Math.min(t, 0), Math.max(t, -t - 9, Math.abs(w) - 8), 9)
        const eased = north.low - 0.09 + (upper - north.low) * clamp(t / north.len)
        blend(
          eased - 0.156 * clamp(1 - Math.max(0, t - 1) / 4) + 0.116 * clamp((t - north.len + 2.5) / 3.1),
          Math.max(-t - 3, t - north.len - 2, Math.abs(w) - 3.8),
          4.8,
        )
      }
      // From the crossing to the first riser, leave the top of the drive
      // and the sides of the neighbouring building at their measured levels.
      const u = forty.along(x, z),
        v = forty.across(x, z)
      if (u < 0)
        blend(
          forty.low - 0.07 - 0.047 * Math.max(0, -u - 2),
          Math.max(Math.abs(v + 0.45) - 2.5, -u - 25),
          4.3,
        )
      const hill = forty.low - 0.076 + forty.rise * forty.count * clamp(u / forty.len)
      blend(
        hill - 0.19 * clamp(1 - Math.max(0, u - 0.5) / 4) + 0.092 * clamp((u - forty.len + 2) / 4),
        Math.max(-u, u - forty.len, Math.abs(v) - 2.14),
        2.3,
      )
      const dx = x - rear.x,
        dz = z - rear.z
      const r = dx * Math.cos(rear.a) + dz * Math.sin(rear.a),
        d = dz * Math.cos(rear.a) - dx * Math.sin(rear.a)
      blend(19.86 + 0.034 * r, Math.max(-r - 2, r - 13.45, -d - 1.4, d - 9.4), 3.5)
      raw[k] = Math.round(h * 100)
    }
  }
}
// Leave the final tread of the long stair clear of the upper drive.
export const railings = ascents.flatMap((s) => {
  const length = s.len - s.run * (s === forty ? 2 : 1)
  return [-1, 1].map((side) => ({
    ...site(...s.point((length + s.run) / 2, side * (s.width / 2 - 0.042)), length, 0.06, s.a),
    top: (x, z) => s.low + (s.along(x, z) / s.run + 0.5) * s.rise + 0.97,
  }))
})
export const utilityPoles = [
  [...forty.point(1.08, 3.74), 7.45],
  [1237.66, -16.61, 7.63],
]
export const slopeCars = [
  [1234.88, -17.24, 0.32, 0x26395e, 'car'],
  [1233.45, -7.56, 0.36, 0xa4a3a0, 'car'],
  [1240.46, -36.23, -1.31, 0x35465a, 'wagon'],
  [1237.81, -37.19, -1.24, 0x989388, 'car'],
  [1228.07, -40.24, 1.84, 0x383535, 'hatch'],
  [1210.79, 46.35, 0.37, 0x495766, 'car'],
]

export function ascentFloor(x, z, h) {
  for (const flight of ascents) {
    const u = flight.along(x, z)
    if (u < 0 || u >= flight.len || Math.abs(flight.across(x, z)) > flight.width / 2) continue
    return flight.low + flight.rise * (1 + Math.floor(u / flight.run))
  }
  return h
}

export function replacedLink([x, z]) {
  return (
    (x === forty.x && z === forty.z) ||
    (x === north.x && z === north.z) ||
    (x === 1229.7 && z === -20.1) ||
    (x === 1223.1 && z === 2.8)
  )
}
