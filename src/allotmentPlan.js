import roofs from './allotments.json' with { type: 'json' }

// The timber stores have a different doorway from the pale masonry lock-ups.
const paints = [0xad4133, 0x188e90, 0x7c6a66, null, 0x147f82]
export const garagePaint = ({ w, d, i }) => w >= 3.28 && d >= 2.42 && i % 3 !== 0 ? paints[i % 5] : null

// Microsoft Global ML Building Footprints, registered to local OSM
// controls by tools/allotments.py. Estimate glazed roofs from aspect
// ratio and the rows of pale tunnel roofs on the allotments.
export function site(x, z, w, d, a) {
  const c = Math.cos(a),
    s = Math.sin(a)
  const point = (u, v) => [x + u * c - v * s, z + u * s + v * c]
  const ring = [point(-w / 2, -d / 2), point(-w / 2, d / 2), point(w / 2, d / 2), point(w / 2, -d / 2)]
  const contains = (X, Z, margin = 0) =>
    Math.abs((X - x) * c + (Z - z) * s) < w / 2 + margin &&
    Math.abs((Z - z) * c - (X - x) * s) < d / 2 + margin
  // Test both local axes of each rectangle. Checking only corners
  // misses narrow fences crossing the middle of a planting bed.
  const outside = (other, pad) => {
    const co = Math.abs(Math.cos(other.a - a)),
      si = Math.abs(Math.sin(other.a - a))
    const dx = other.x - x,
      dz = other.z - z
    return (
      Math.abs(dx * c + dz * s) > (w + other.w * co + other.d * si) / 2 + pad ||
      Math.abs(dz * c - dx * s) > (d + other.d * co + other.w * si) / 2 + pad
    )
  }
  const rect = { x, z, w, d, a, point, ring, contains, outside }
  return { ...rect, overlaps: (other, pad = 0) => !outside(other, pad) && !other.outside(rect, pad) }
}

// Footprints for the walker. Fences and wickets have the same thickness.
export const squareRing = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export function fenceSegment([a, b], [c, d], height) {
  const halfWidth = .07, length = Math.hypot(c - a, d - b)
  const u = -(d - b) / length * halfWidth, v = (c - a) / length * halfWidth
  return { ring: [[a + u, b + v], [c + u, d + v], [c - u, d - v], [a - u, b - v]], height }
}
export const fenceSegments = ({ points, high }) => points.slice(1).map((p, i) => fenceSegment(points[i], p, high))
export const solidFences = fences => fences.flatMap(fence => fence.worn ? [] : fenceSegments(fence))

export const gardens = roofs.map(([x, z, w, d, a], i) => ({
  ...site(x, z, w, d, a),
  tunnel: w / d > 1.76 && d < 3.18,
  i,
}))

// Narrow access paths across the plots. Approximate ground wear only.
export const plotPaths = [
  [
    [702.4, -43.25],
    [708.75, -46.05],
    [722.34, -46.66],
    [738.93, -49.7],
  ],
  [
    [810.7, -0.5],
    [815.1, 6.3],
    [819.8, 10.3],
    [825.9, 21.5],
  ],
  [
    [786.21, 16.19],
    // Keep the line through the wicket, then pass west of the two
    // surveyed trunks before turning back towards the polytunnel.
    [787.52, 17.67],
    [788.43, 19.85],
    [789.02, 22.05],
    [789.96, 23.96],
    [791.64, 25.54],
    [796.1, 28.64],
    [801.6, 34.81],
  ],
]
export const pathBounds = plotPaths.flatMap((row) =>
  row.slice(1).map(([x, z], i) => {
    const [u, v] = row[i]
    return site((x + u) / 2, (z + v) / 2, Math.hypot(x - u, z - v), 1.31, Math.atan2(z - v, x - u))
  }),
)

// Estimated plot edges along the road. Gaps are deliberate. The
// two legs diverge either side of a little three-sided holding.
const rows = [
  [
    [846.7, -37.2],
    [839.4, -24.1],
    [828.2, -10.6],
    [812.7, -1.44],
  ],
  [
    [808.3, 1.3],
    [790.1, 15.4],
    [773.2, 21.9],
  ],
  [
    [838.95, -39.4],
    [831.76, -27.06],
    [821.67, -15.06],
    [807.12, -6.45],
    [793.32, -10.77],
  ],
  [
    [789.96, -11.81],
    [775.7, -16.59],
  ],
  [
    [796.92, 0.1],
    [784.83, 9.72],
    [765.13, 17.13],
    [743.59, 19.86],
  ],
  [
    [798.12, -1.08],
    [780.4, -6.75],
    [768.68, -10.24],
    [747.28, -20.96],
  ],
  [
    [744.82, -22.28],
    [726.5, -31.39],
    [713.65, -35.43],
  ],
  [
    [710.54, -36.48],
    [702.25, -38.45],
    [691.35, -46.73],
  ],
  [
    [688.47, -48.91],
    [667.3, -64.35],
  ],
  [
    [682.84, -62.71],
    [682.46, -75.44],
    [690.26, -89.82],
  ],
  [
    [690.94, -58.12],
    [701.84, -48.6],
  ],
  [
    [691.09, -62.27],
    [690.37, -74.65],
    [697.39, -87.11],
  ],
  [
    [692.05, -60.64],
    [712.3, -51.12],
    [722.41, -49.37],
    [734.48, -52.89],
  ],
  [
    [780.65, -7.05],
    [777.75, 4.44],
    [783.45, 10.21],
  ],
  [
    [763.82, -11.92],
    [756.44, 0.94],
    [753.82, 17.14],
  ],
  [
    [718.7, -33.79],
    [710.42, -18.64],
    [711.69, -5.43],
  ],
  [
    [830.27, -12.67],
    [841.76, -3.38],
    [851.38, 8.13],
  ],
  [
    [795.46, -11.28],
    [803.93, -29.38],
  ],
  [
    [831.49, -28.43],
    [814.65, -39.35],
  ],
  [
    [706.69, -44.98],
    [717.55, -43.24],
    [728.91, -40.58],
    [740.93, -35.51],
  ],
  [
    [813.19, -1.65],
    [818.5, 5.72],
    [823.71, 10.24],
    [831.01, 26.2],
    [842.32, 14.52],
    [852.09, 8.88],
  ],
  [
    [809.02, 1.14],
    [812.54, 5.05],
    [815.4, 11.83],
    [820.57, 20.44],
  ],
  [
    [789.34, 16.38],
    [793.6, 21.29],
    [802.21, 31.13],
    [808.88, 36.89],
  ],
  [
    [743.46, 19.56],
    [728.6, 20.99],
    [710.39, 28.24],
  ],
  [
    [744.66, -22.42],
    [734.96, -3.91],
    [737.44, 17.74],
  ],
  [
    [726.75, -31],
    [720.35, -21.88],
    [716.59, 1.56],
    [718.42, 21.74],
  ],
  [
    [776.97, -17.3],
    [782.42, -34.37],
    [762.05, -43.34],
  ],
  [
    [727.31, -50.91],
    [724.35, -69.46],
    [732.21, -83.13],
  ],
  [
    [703.83, -49.92],
    [709.79, -61.17],
    [712.71, -73.92],
    [720.54, -89.83],
  ],
  [
    [691.6, -45.79],
    [681.61, -32.89],
    [672.83, -13.51],
  ],
  [
    [845.27, -21.71],
    [858.16, -33.55],
    [867.24, -33.37],
  ],
]
export const panelHeight = i => 1.174 + (i % 4) * 0.087
export const gardenEdges = []
for (const [i, row] of rows.entries()) {
  for (let j = 1; j < row.length; j++) {
    const [x, z] = row[j - 1],
      dx = row[j][0] - x,
      dz = row[j][1] - z
    const length = Math.hypot(dx, dz),
      a = Math.atan2(dz, dx)
    // Keep the mesh and collision outline continuous except where
    // a roof extends into the inferred boundary.
    const n = Math.ceil(length / 0.24)
    let start
    for (let k = 0; k <= n; k++) {
      const t = (k + 0.5) / n
      const blocked =
        k === n ||
        pathBounds.some((p) => p.contains(x + t * dx, z + t * dz, 0.41)) ||
        gardens.some((g) => g.contains(x + t * dx, z + t * dz, 0.57))
      if (!blocked && start == null) start = k
      if (blocked && start != null) {
        const w = ((k - start) * length) / n,
          m = (k + start) / 2 / n
        if (w > 0.84) gardenEdges.push({ ...site(x + m * dx, z + m * dz, w, 0.099, a), i })
        start = undefined
      }
    }
  }
}
export const inGarden = (x, z, margin = 0) =>
  x > 666 && x < 861 && z > -117 && z < 53 && gardens.some((g) => g.contains(x, z, margin))
