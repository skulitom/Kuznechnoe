import { stopKerb } from './entrancePlan.js'
import { eastStore, storeRow, eastApron } from './eastStores.js'

// Single-storey rows across the two roads from the monument.
// The doors and stepped roof sections are inferred from May 2019.
export const garageRow = (id) => (id >= 621990889 && id <= 621990891) || eastStore(id)
const { sin, cos, PI, hypot, atan2 } = Math
export function eastJunction({
  garageBatches,
  frame,
  rod,
  H,
  strip,
  apron,
  gravel,
  asphalt,
  data,
  plants,
  cable,
  solid,
  roadLookup,
}) {
  const doors = [0x885e53, 0x984039, 0x635554, 0x3b807c, 0x686461, 0x855050, 0x644e47]
  const { stone, cover } = garageBatches
  eastApron({ H, frame, strip, gravel, rod, cable, solid, plants, roadLookup })
  for (const [id, ring] of data.buildings) {
    if (!garageRow(id)) continue
    if (eastStore(id)) {
      storeRow(id, ring, { H, frame, garageBatches, rod, strip, gravel })
      continue
    }
    const [[x, z], [X, Z]] = id === 621990891 ? ring.slice(3).concat(ring) : ring
    const len = hypot(X - x, Z - z),
      angle = atan2(Z - z, X - x)
    const n = Math.round(len / 3.51),
      w = len / n,
      d = id === 621990890 ? 8.27 : 7.36
    const { local: p, box } = frame(x, 0, z, angle)
    const g = (u, v) => {
      const q = p(u, 0, v)
      return H(q.x, q.z)
    }
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) * w,
        y = g(u, 0) + 0.124,
        h = y + 2.49
      box(u, y + 0.58, -d / 2, w, 3.78, d, 0x938980)
      box(u, h + 0.034, -d / 2, w - 0.005, 0.104, d + 0.514, 0x47433f)
      const l = u - w / 2,
        r = u + w / 2
      const edge = (t, v) => p(t, h + 0.196 + v * 0.012, v)
      cover(edge(l, -d - 0.32), edge(r, -d - 0.32), edge(l, 0.32), 0x817e7b)
      stone.face([p(l, y - 0.78, 0.008), p(r, y - 0.78, 0.008), p(r, h, 0.008), p(l, h, 0.008)], 0xe2dcd0, [
        0,
        0,
        w / 4.68,
        0,
        w / 4.68,
        1,
        0,
        1,
      ])
      box(u, h - 0.224, 0.011, w - 0.12, 0.118, 0.149, 0xa3978e)
      const metal = doors[(j + id) % doors.length]
      for (const sign of [-1, 1]) {
        box(u + sign * w * 0.209, y + 0.955, 0.031, w * 0.411, 2.37, 0.093, 0x3c342f)
        const leaf = (t, v) => p(u + sign * w * t, y + v, 0.081)
        garageBatches.metal.face(
          [leaf(0.004, -0.119), leaf(0.414, -0.119), leaf(0.414, 2.13), leaf(0.004, 2.13)],
          metal,
          [0.01, 0.01, 0.99, 0.01, 0.99, 0.99, 0.01, 0.99],
        )
        box(u + sign * w * 0.205, y + 2.103, 0.091, w * 0.412, 0.06, 0.041, 0x403938)
        for (let k of [0, 1])
          box(u + sign * w * 0.407, y + 0.264 + k * 1.48, 0.096, 0.074, 0.189, 0.054, 0x372e2c)
      }
      box(u, y + 0.79, 0.139, 0.221, 0.124, 0.114, 0x42403e)
      box(u - 0.379, y + 1.819, 0.096, 0.244, 0.127, 0.038, 0xbcb6a8)
    }
    const points = [0, len].map((t) => {
      const q = p(t, 0, 2.24)
      return [q.x, q.z]
    })
    strip(gravel, points, 5.27, 0.056, 0x938371, 5.24)
  }

  // Widen the junction mouth into the tarmac and carry a broken
  // black-and-white stone kerb around the inside of the bend.
  strip(
    asphalt,
    [
      [1453.6, -85.4],
      [1457.6, -90.11],
      [1460.1, -93.36],
    ],
    7.04,
    0.082,
    0x797877,
    5.79,
  )
  const edge = [
    [1459.38, -87.42],
    [1459.25, -85.92],
    [1459.84, -84.48],
    [1462.76, -80.65],
    [1465.32, -76.51],
    [1468.35, -72.12],
    [1470.27, -67.97],
    [1471.56, -62.75],
    [1472.18, -60.31],
    [1474.05, -59.04],
    [1477.45, -59.24],
    [1488.36, -61.48],
    ...stopKerb,
  ]
  let num = 0
  for (let i = 1; i < edge.length; i++) {
    const [x, z] = edge[i - 1],
      dx = edge[i][0] - x,
      dz = edge[i][1] - z
    const len = hypot(dx, dz),
      n = Math.ceil(len / 1.08)
    const theta = atan2(dz, dx)
    for (let j = 0; j < n; j++) {
      const u = x + (dx * (j + 0.5)) / n,
        v = z + (dz * (j + 0.5)) / n
      const { box } = frame(u, H(u, v), v, theta)
      if (u > 1558 && u < 1560.1) continue
      const tint = u > 1542 ? 0x9b968e : num++ % 4 < 2 ? 0x474446 : 0xb6b3ab
      box(0, 0.097, 0, len / n - 0.005, 0.194, 0.174, tint)
    }
  }
  const roadSign = (x, z, a, priority) => {
    const { local: p, box } = frame(x, H(x, z), z, a)
    rod(p(0, -0.145, 0), p(0, 2.93, 0), 0.037, 0x736f69)
    const diamond = (r, t, col) =>
      solid.face([p(-r, 2.95, t), p(0, 2.95 + r, t), p(r, 2.95, t), p(0, 2.95 - r, t)], col)
    diamond(0.545, 0.045, 0x858687)
    diamond(0.54, 0.07, 0xf7f7ee)
    diamond(0.502, 0.077, 0x363937)
    diamond(0.486, 0.082, 0xf7f7ee)
    diamond(0.395, 0.087, 0xe9b222)
    if (priority) {
      box(0, 2.035, 0.073, 0.736, 0.594, 0.042, 0xe1e1d9)
      box(0, 2.037, 0.106, 0.56, 0.051, 0.013, 0x494a49)
      box(-0.109, 1.925, 0.115, 0.094, 0.243, 0.028, 0x36383a)
    }
  }
  roadSign(1465.86, -77.38, 2.63, true)
  roadSign(1476.92, -59.86, 1.1, false)
  let last
  for (const [x, z] of [
    [1439.56, -33.96],
    [1469.28, -48.32],
    [1501.74, -53.31],
    [1531.37, -55.26],
  ]) {
    const { box, local: p } = frame(x, H(x, z), z, -0.133)
    rod(p(0, -0.3, 0), p(0, 8.65, 0), 0.106, 0x736c5b)
    box(0, 0.71, 0, 0.285, 1.6, 0.357, 0x998f7e)
    box(0, 8.23, 0, 0.12, 0.128, 1.763, 0x4b4940)
    const wire = [-0.72, 0, 0.72].map((v) => {
      box(0, 8.36, v, 0.127, 0.253, 0.125, 0x252526)
      return p(0, 8.464, v)
    })
    if (last)
      for (let j = 0; j < 3; j++) {
        let point = last[j]
        for (let k = 1; k <= 12; k++) {
          const v = last[j].clone().lerp(wire[j], k / 12)
          v.y -= 0.42 * sin((k * PI) / 12)
          cable(point, v)
          point = v
        }
      }
    last = wire
  }
  // Recess the garage roofs into the treeline. Keep the open verge at
  // the monument and the low planting in the island.
  for (const [x, z, h, k] of [
    [1481.2, -118.8, 14.1, -2],
    [1487.29, -115.82, 12, -1],
    [1491.73, -113.51, 10.39, 1],
    [1504.35, -107.59, 6.63, 3],
    [1510.5, -106.67, 6.74, -1],
    [1550.2, -93, 10.32, -3],
    [1554.78, -91.2, 12.34, -1],
    [1559.48, -89, 9.7, 2],
    [1563.67, -86.4, 10, -2],
    [1504.3, -92.4, 10.38, -2],
    [1511.22, -90.05, 9.65, -3],
    [1469.2, -39.9, 13.76, 1],
    [1474.6, -41.86, 11.84, -2],
    [1438.5, -56.43, 13.58, 1],
    [1433, -54.75, 12.5, 3],
    [1450.3, -67.73, 9.41, 1],
    [1309.64, 21.45, 11.81, -1],
    [1312.42, 20.1, 13.16, -2],
    [1348.55, -9.2, 5.03, 2],
  ]) {
    if (!roadLookup.blocked(x, z, null, 1.28)) plants.trees.push([x, z, h, k])
  }
  for (let k = 0; k < 2860; k++) {
    const a = k * 2.39996,
      d = Math.sqrt(k) * 0.433
    const x = 1481 + cos(a) * d,
      z = -83 + sin(a) * d * 0.78
    if (
      hypot(x - 1479.32, z + 90.79) < 6.03 ||
      z < -87.65 ||
      x < 1466 ||
      roadLookup.blocked(x, z, null, 0.58)
    )
      continue
    const y = H(x, z)
    plants.meadow.push(x, y - 0.04, z, 0.237 + 0.134 * sin(k * 0.25))
    if (k % 4 === 0) plants.flowers.push(x, y, z, 0.286 + 0.111 * sin(k * 0.93))
    if (k % 41 === 0 && d < 13.44)
      plants.shrubs.push(x, y - 0.14, z, 0.655 + 0.25 * sin(k), 6, 0.522, 0.313, 0.67)
  }
}
