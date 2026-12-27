import { site } from './allotmentPlan.js'
import { roadIndex } from './roads.js'
import { gateRun, splitGate } from './yardGate.js'
import detected from './novRoofs.json' with { type: 'json' }

// Three separate turnings off Novostroyek. Keep the mapped roads in
// place, including the lower lane that connects to the church.
export const yardLane = ([[x, z]]) =>
  (x === 1390.4 && z === 24.1) || (x === 1360.3 && z === 171.6) || (x === 1241.3 && z === 151)

// Inferred extensions and paths, drawn dashed on the map.
export const yardTracks = [
  [
    [
      [1378, 46],
      [1374.6, 53.5],
      [1370.6, 58.8],
    ],
    3.26,
  ],
  [
    [
      [1360.3, 171.6],
      [1366, 165],
      [1367.5, 154.4],
      [1372, 144.5],
      [1381, 139.2],
      [1386.6, 132.1],
      [1391.8, 122.4],
      [1398.2, 117.3],
      [1406.6, 112.6],
    ],
    3.05,
  ],
  [
    [
      [1334.3, 152],
      [1328.6, 154.2],
      [1319, 155.7],
      [1312.83, 160.7],
      [1312.39, 173.8],
    ],
    2.64,
  ],
  [
    [
      [1251.6, 222.5],
      [1259.6, 220.8],
      [1267.9, 218.2],
      [1271.6, 209.5],
      [1277.6, 206.9],
    ],
    1.74,
  ],
  [
    [
      [1274.8, 296.7],
      [1281.6, 299.4],
      [1289.7, 294.4],
      [1292.6, 289.3],
    ],
    1.61,
  ],
]
const route = roadIndex(yardTracks)
export const byYardPath = (x, z, r) => route.blocked(x, z, null, r)
const radians = (deg) => (deg * Math.PI) / 180
const long = detected.find(([, , w]) => w > 35)
// The two roofs at the top of the middle lane have a common axis and
// forecourt. Model the pair as a short row facing the turning area.
const linked = detected.filter(([x, z]) => x > 1393 && x < 1407 && z > 102 && z < 114)
const join = (k) => (linked[0][k] + linked[1][k]) / 2
// Front is positive local v. All small independent boxes and their
// door directions are estimates based on the neighbouring yards.
export const workshopRows = [
  [long[0], long[1], long[2], long[3], long[4] + 180, 10],
  [join(0), join(1), 17.35, 5.64, -33.6, 5],
  [1327.57, 163.01, 7.09, 8.96, 180, 2],
  [1352.5, 160.4, 3.77, 5.83, -14, 1],
  [1267.31, 246.0, 7.65, 5.42, 73, 2],
  [1245.24, 230.1, 3.84, 5.42, -106, 1],
  [1273.63, 274.45, 7.24, 5.78, 74, 2],
  [1264.33, 296.75, 7.6, 5.42, -109, 2],
].map(([x, z, w, d, a, bays], k) => ({ ...site(x, z, w, d, radians(a)), bays, k }))

// Small sheds, greenhouse tunnels and lean-tos within the cultivated
// patches between the surveyed roofs. These have no address or OSM id.
const infill = [
  [1399, 60, 4.3, 2.84, -61],
  [1404.1, 65.1, 4.17, 3.35, 27],
  [1411.5, 59.2, 4.9, 2.21, -67],
  [1403.7, 50.4, 5.83, 2.58, -62],
  [1414, 46.5, 4.85, 3.67, -45],
  [1422.5, 37, 3.97, 3.08, 49],
  [1403.6, 81, 3.63, 2.71, 55],
  [1391.41, 87.3, 4.63, 3.2, -38],
  [1408.4, 122.23, 4.39, 3.48, 68],
  [1399, 128, 5.44, 3.5, -23],
  [1421, 110, 5.7, 2.31, 60],
  [1426.8, 97.4, 4.86, 3.4, -43],
  [1383.7, 116.7, 5.28, 3.81, 55],
  [1425.6, 145.7, 4.52, 3.09, -45],
  [1343.61, 153.4, 6.15, 2.68, 88],
  [1275.7, 171.8, 5.5, 2.83, -61],
  [1279.5, 183.9, 4.49, 3.4, 24],
  [1254.4, 190, 4.6, 3.28, -3],
  [1261, 211.5, 4.42, 3.48, 43],
  [1277.6, 213.4, 6.89, 4.54, -48],
  [1274.1, 224, 4.66, 3.12, 41],
  [1284.5, 216.51, 5.8, 2.1, -47],
  [1275.31, 233.11, 6.03, 2.16, -27],
  [1275.58, 238.97, 4.27, 3.48, 57],
  [1241.26, 235.87, 6, 2.44, 77],
  [1247.32, 238.1, 4.2, 3.23, -17],
  [1241.95, 245, 7.04, 3.55, 76],
  [1251.56, 244.94, 5.62, 2.39, -20],
  [1250.21, 249.82, 4.3, 3.62, -14],
  [1244.61, 256.24, 6.92, 3.67, -17],
  [1251.42, 258.13, 4.91, 2.57, -23],
  [1254.06, 262.37, 5.94, 3.02, -19],
  [1249.3, 268.26, 6.61, 2.39, -18],
  [1245.6, 274.4, 5.84, 2.71, -19],
  [1255.7, 274.31, 6.2, 3.08, -21],
  [1262.97, 289.25, 5.34, 3.05, -26],
  [1254.67, 291.91, 4.71, 2.25, -28],
  [1253.77, 298.6, 5.71, 3.02, 52],
  [1237, 307.9, 3.83, 3.01, -25],
  [1235.65, 325, 4, 3.21, -64],
  [1232, 349, 7.9, 2.56, 15],
  [1238.4, 351.1, 3.91, 3.24, -76],
  [1264.9, 340.61, 4.2, 3.11, 23],
  [1256.54, 364, 5.89, 3.45, 15],
  [1273.89, 262.42, 6.43, 3.74, -16],
  [1282.3, 247.99, 6.38, 2.46, -10],
  [1284.19, 256.66, 6.84, 3.13, -17],
  [1291.73, 263.54, 7.09, 2.37, -18],
  [1288.2, 268.74, 4.3, 2.71, -17],
  [1282.51, 273.24, 5.37, 3.82, -13],
  [1288.96, 277.94, 8.2, 2.53, -15],
  [1279.92, 281.34, 5.84, 2.91, -16],
  [1284.68, 285.76, 5.53, 3.23, -20],
  [1294.71, 283.63, 5.53, 3.12, 72],
  [1298.51, 275.38, 4.87, 3.64, -31],
  [1281.53, 310.44, 5.64, 3.73, -19],
  [1285.67, 317.48, 5.52, 3.5, -20],
  [1291.87, 309.6, 7.11, 2.53, -17],
  [1293.81, 316.41, 6.53, 2.15, -17],
  [1297.86, 326.72, 5.91, 3.19, 65],
  [1306.69, 320.62, 6.81, 3.41, 66],
  [1307.34, 338.35, 6.25, 2.58, 72],
]
export const novSheds = []
for (const [i, row] of [...detected, ...infill].entries()) {
  const [x, z, w, d, angle] = row
  if (row === long || linked.includes(row) || x === 1327.57) continue
  const rect = site(x, z, w, d, radians(angle))
  const tunnel = w > 4.4 && d < 2.72 && i % 3 !== 0
  novSheds.push({
    ...rect,
    i: i + 157,
    tunnel,
    lean: !tunnel && (d < 3.3 || i % 4 === 0),
    mapped: i < detected.length,
  })
}

export const novBuildings = [...workshopRows, ...novSheds]
const drives = workshopRows.map(({ point, w, d, a }) => site(...point(0, d / 2 + 2.65), w, 5.3, a))
const cells = new Map()
const cell = (v) => Math.floor(v / 16)
for (const r of [...novBuildings, ...drives]) {
  const reach = Math.hypot(r.w, r.d) / 2 + 6
  for (let i = cell(r.x - reach); i <= cell(r.x + reach); i++)
    for (let j = cell(r.z - reach); j <= cell(r.z + reach); j++) {
      const key = i * 256 + j
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(r)
    }
}

export function byYard(x, z, margin = 0) {
  if (x < 1200 || x > 1464 || z < 6 || z > 390) return false
  return byYardPath(x, z, margin) || cells.get(cell(x) * 256 + cell(z))?.some((r) => r.contains(x, z, margin))
}

// Work on the same height grid used for both walking and rendering.
// Blend nearby terraces together before applying the change, preserving
// road samples and the climb between plots.
export function yardGrade(raw, H, roads) {
  const n = Math.sqrt(raw.length),
    step = 5600 / (n - 1)
  const weights = new Map()
  for (const r of novBuildings) {
    const level = r.bays ? H(...r.point(0, r.d / 2)) + 0.14 : H(r.x, r.z)
    const c = Math.cos(r.a),
      s = Math.sin(r.a)
    const reach = Math.hypot(r.w, r.d) / 2 + 7
    const start = (v) => Math.ceil((v - reach + 2800) / step)
    const end = (v) => Math.floor((v + reach + 2800) / step)
    for (let i = start(r.x); i <= end(r.x); i++)
      for (let j = start(r.z); j <= end(r.z); j++) {
        const x = i * step - 2800,
          z = j * step - 2800,
          dx = x - r.x,
          dz = z - r.z
        const gap = Math.max(Math.abs(dx * c + dz * s) - r.w / 2, Math.abs(dz * c - dx * s) - r.d / 2)
        if (gap >= 5 || roads.blocked(x, z, null, 0.46)) continue
        const amount = Math.min(1, (5 - gap) / 4.4) ** 2
        const key = j * n + i
        const blend = weights.get(key) || { height: 0, total: 0, peak: 0 }
        blend.height += amount * level
        blend.total += amount
        blend.peak = Math.max(blend.peak, amount)
        weights.set(key, blend)
      }
  }
  for (const [i, { height, total, peak }] of weights)
    raw[i] = Math.round(raw[i] + peak * ((100 * height) / total - raw[i]))
}

// Short, broken runs of wire and paling. Reserve the full door aprons
// as well as the access tracks, including the ends of every segment.
const layout = new WeakMap()
export function yardFences(data) {
  if (layout.has(data)) return layout.get(data)
  const obstacles = roadIndex(data.roads)
  const fences = []
  function run(x, z, X, Z) {
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 0.3)
    const dx = (X - x) / n,
      dz = (Z - z) / n
    let low = 0
    for (let i = 0; i <= n + 1; i++) {
      const u = x + i * dx,
        v = z + i * dz
      if (i <= n && !byYard(u, v, 1.12) && !obstacles.blocked(u, v, null, 1.36)) continue
      const length = (i - 1 - low) * Math.hypot(dx, dz)
      if (length > 2.58) {
        const t = (i - 1 + low) / 2
        fences.push({
          ...site(x + dx * t, z + dz * t, length, 0.115, Math.atan2(dz, dx)),
          i: fences.length + 40,
        })
      }
      low = i + 1
    }
  }
  for (const line of [
    [1249, 181, 1251, 191],
    gateRun,
    [1244, 207, 1246, 217],
    [1256, 224, 1260, 237],
    [1249, 228, 1252, 238],
    [1254, 244, 1258, 258],
    [1260, 262, 1266, 281],
    [1267, 285, 1270, 294],
    [1265, 252, 1268, 263],
    [1270, 266, 1275, 281],
    [1276, 284, 1279, 294],
    [1279, 299, 1274, 310],
    [1269, 316, 1299, 305],
    [1242, 312, 1250, 291],
    [1249, 320, 1231, 354],
    [1253, 323, 1239, 355],
    [1263, 327, 1252, 355],
    [1276, 330, 1265, 362],
    [1229, 356, 1266, 366],
    [1230, 342, 1264, 352],
    [1277, 307, 1310, 296],
    [1307, 295, 1319, 339],
    [1298, 259, 1307, 289],
    [1295, 254, 1286, 226],
    [1263, 219, 1283, 211],
    [1283, 216, 1291, 239],
    [1302, 157, 1301, 180],
    [1317, 159, 1318, 179],
    [1330, 185, 1311, 190],
    [1338, 165, 1357, 158],
    [1373, 136, 1384, 128],
    [1400, 125, 1415, 116],
    [1404, 74, 1384, 64],
    [1411, 46, 1401, 63],
    [1392, 64, 1402, 42],
    [1363, 47, 1341, 52],
  ])
    run(...line)
  const fixed = fences.flatMap(splitGate)
  layout.set(data, fixed)
  return fixed
}
