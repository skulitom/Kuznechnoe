// Local rink axes, fitted to the twelve vertices of OSM way 37404126.
// u points toward the south-east goal. v points toward the public gates.
export const angle = Math.atan2(0.8049, 0.5934)
const c = Math.cos(angle),
  s = Math.sin(angle)
export const iceLevel = 22.17
export const rinkPoint = (u, v) => [104.8 + c * u - s * v, -74 + s * u + c * v]
export function onExercisePad(x, z) {
  return (
    x > 56 &&
    x < 86 &&
    z > -73 &&
    z < -41 &&
    Math.abs((x - 71.675) * 0.856 - (z + 57.125) * 0.517) < 6.36 &&
    Math.abs((x - 71.675) * 0.517 + (z + 57.125) * 0.856) < 10.49
  )
}
export function clearing(x, z) {
  if (x < 39 || z < -151 || x > 142 || z > -36) return false
  if (x > 56 && x < 86 && z > -73 && z < -41 && Math.abs((x - 71.675) * 0.856 - (z + 57.125) * 0.517) < 8.68)
    return true
  const u = (x - 104.8) * c + (z + 74) * s,
    v = (z + 74) * c - (x - 104.8) * s
  return u > -76 && u < 30 && v > -20.2 && v < 24
}
export function onRink(x, z) {
  if (x < 80 || x > 130 || z < -100 || z > -48) return false
  const u = Math.abs((x - 104.8) * c + (z + 74) * s),
    v = Math.abs((z + 74) * c - (x - 104.8) * s)
  return Math.hypot(Math.max(0, u - 17.35), Math.max(0, v - 8.35)) <= 6
}
export const centralFloor = (x, z, base) => onRink(x, z) ? iceLevel : base
export const gates = [-10, 13]
export const boards = []
function section(a, b, mesh = false, opening = false) {
  const length = Math.hypot(a[0] - b[0], a[1] - b[1])
  const count = Math.ceil(length / 2.42)
  const step = (i) => a.map((q, k) => q + ((b[k] - q) * i) / count)
  for (let i = 0; i < count; i++) boards.push({ a: step(i), b: step(i + 1), mesh, opening })
}
for (let i = 0; i < 4; i++) {
  const u = i === 0 || i === 3 ? 17.35 : -17.35,
    v = i < 2 ? 8.35 : -8.35
  const point = (k) => [
    u + 6 * Math.cos(((i + k / 6) * Math.PI) / 2),
    v + 6 * Math.sin(((i + k / 6) * Math.PI) / 2),
  ]
  for (let k = 0; k < 6; k++) section(point(k), point(k + 1), true)
  if (i === 0) {
    const breaks = [17.35, gates[1] + 1.14, gates[1] - 1.14, gates[0] + 1.14, gates[0] - 1.14, -17.35]
    for (let j = 0; j < 5; j++) section([breaks[j], 14.35], [breaks[j + 1], 14.35], false, j % 2 === 1)
  }
  if (i === 1) section([-23.35, 8.35], [-23.35, -8.35], true)
  if (i === 2) section([-17.35, -14.35], [17.35, -14.35])
  if (i === 3) section([23.35, -8.35], [23.35, 8.35], true)
}
export const powerPoles = [
  [-175.9, -481.3],
  [-159.6, -453.8],
  [-135.8, -424.9],
  // Between the shops and the garages the street views of 2019 and 2025 show where each one stands.
  // The third value says whether there is a lamp, the fourth how far an old wooden pole leans.
  [-121.6, -412.6, true],
  [-117.4, -384.2, false],
  [-97.2, -358],
  [-73, -326.6],
  [-48.6, -296.4, false, .55],
  [-25.6, -264.4],
  [-6.5, -238.6],
  [29.7, -202.6],
  [48.7, -177.5],
  [70, -151.6],
]
export const lights = [
  [94.2, -123.6],
  [108.6, -105.4],
  [123.7, -85.1],
  [137.2, -69.1],
]
// Two banks of lock-ups flank the lane. Leave its fork open, with the
// shorter transverse row on the far side of the junction. Estimated
// roof count and spacing from the overhead view at 61.12551, 29.85970.
export const lockers = [
  ...Array.from({ length: 10 }, (_, k) => [-10.45 + k * 2.068, -268 + k * 2.865, 0.946]),
  ...Array.from({ length: 6 }, (_, k) => [-5.36 + k * 2.068, -280.38 + k * 2.865, 0.946 + Math.PI]),
  ...Array.from({ length: 4 }, (_, k) => [-27.3 + k * 2.865, -288 - k * 2.068, Math.PI - 0.625]),
]
export const sheds = [
  ...lockers,
  [-148.6, -445.1, 0.87],
  [-145.7, -441.6, 0.87],
  [-141.8, -438.4, 0.87],
]
// OSM kindergarten perimeter 139743557. Break for pedestrian and
// service entrances by the two wings. Opening positions are estimates.
export const nurseryFence = [
  [
    [191.7, -109],
    [152.3, -74.7],
    [122.5, -110.25],
  ],
  [
    [119.1, -114.3],
    [104.2, -132.03],
  ],
  [
    [101.6, -135.12],
    [80.1, -160.8],
    [119.4, -195.3],
    [126.4, -187.5],
    [123.8, -185.2],
    [191.7, -109],
  ],
]
export const gymAngle = Math.atan2(17.05, 10.45)
export const gymPoint = (u, v) => [
  71.675 + u * Math.cos(gymAngle) - v * Math.sin(gymAngle),
  -57.125 + u * Math.sin(gymAngle) + v * Math.cos(gymAngle),
]
export const bars = [
  [-6.8, -3, 1.78, 2.47],
  [-5.02, -3, 1.78, 2.17],
  [-3.24, -3, 1.78, 1.52],
  [1.3, 1.4, 2.6, 1.17],
  [1.3, 2.02, 2.6, 1.17],
  [5.83, -3, 1.83, 2.26],
  [-4.8, 3.37, 2.44, 0.85],
]
export function centralObstacles() {
  const rings = []
  const rect = (point, x, z, w, d, surface) => {
    const ring = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => point(x + (i * w) / 2, z + (j * d) / 2))
    rings.push({ ring, ...surface })
  }
  for (const { a, b, opening, mesh } of boards)
    if (!opening) {
      const [u, v] = a,
        dx = b[0] - u,
        dz = b[1] - v,
        h = Math.hypot(dx, dz)
      const point = (i, j) => rinkPoint(u + (dx * i - dz * j) / h, v + (dx * j + dz * i) / h)
      rect(point, h / 2, 0, h, 0.18, { top: () => iceLevel + (mesh ? 3.62 : 1.164) })
    }
  for (const sign of [-1, 1]) rect(rinkPoint, 20.51 * sign, 0, 1.04, 1.89)
  for (const path of nurseryFence)
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z,
        len = Math.hypot(dx, dz)
      const point = (u, v) => [x + (u * dx - v * dz) / len, z + (u * dz + v * dx) / len]
      rect(point, len / 2, 0, len, 0.083, { height: 1.57 })
    }
  for (const [u, v, w, h] of bars) {
    if (h < 1.9) rect(gymPoint, u + w / 2, v, w, 0.09, { height: h })
    else for (const a of [u, u + w]) rect(gymPoint, a, v, 0.092, 0.092)
  }
  for (const [x, z, a] of sheds)
    rect(
      (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.cos(a) * v + Math.sin(a) * u],
      0,
      0,
      3.46,
      5.73,
    )
  for (const [x, z] of [...powerPoles, ...lights]) rect((a, b) => [a, b], x, z, 0.21, 0.21)
  return rings
}
