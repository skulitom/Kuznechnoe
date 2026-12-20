// OSM node 7760333325. Offsets in metres across and down the courtyard.
// The bordering beds, pots and parking bays are estimates from the two views.
export const fountain = [1262.52953, -173.58565],
  courtAngle = 0.36
const c = Math.cos(courtAngle),
  s = Math.sin(courtAngle)
export const courtPoint = (u, v) => [fountain[0] + c * u - s * v, fountain[1] + s * u + c * v]
const rect = (u, v, w, d) =>
  [
    [-1, -1],
    [-1, 1],
    [1, 1],
    [1, -1],
  ].map(([a, b]) => courtPoint(u + (a * w) / 2, v + (b * d) / 2))
export const basin = rect(0, 0, 4.14, 4.14)
export const pots = [
  [0, -5.66],
  [0, 5.66],
  [-10, 0],
  [10, 0],
  [-1, 16.55],
]
export const beds = [-1, 1].map((side) => rect(0, side * 10.95, 2.22, 9.1))
export const potRings = pots.map(([u, v]) =>
  Array.from({ length: 16 }, (_, i) =>
    courtPoint(u + 0.56 * Math.cos((i * Math.PI) / 8), v + 0.56 * Math.sin((i * Math.PI) / 8)),
  ),
)
export const courtPaving = [
  rect(0, 0, 21.9, 10.38),
  rect(-0.72, -13.52, 16.5, 16.7),
  rect(-0.2, 12.43, 15.1, 14.52),
  [
    [-7.75, 19.69],
    [-5, 31.7],
    [2.7, 31.7],
    [7.35, 19.69],
  ],
  [
    [-8.97, -21.87],
    [7.53, -21.87],
    [-1.9, -32],
    [-7, -32],
  ].reverse(),
].map((p, i) => (i < 3 ? p : p.map((q) => courtPoint(...q))))
export const fountainCars = [
  [...courtPoint(-51.36, -75.01), courtAngle + 0.088, 0xa43124, 'car'],
  [...courtPoint(-63.7, -75.19), courtAngle - 0.183, 0x393e44, 'suv'],
  [...courtPoint(-30.1, -75.41), courtAngle + 2.92, 0x232932, '4x4'],
  [...courtPoint(4.44, -16.98), courtAngle + 3.11, 0xb5b8bd, 'car'],
  [...courtPoint(-10.1, -44.7), courtAngle + 1.41, 0x303036, 'car'],
  [...courtPoint(-0.4, -58.1), courtAngle - 1.42, 0x422e36, 'suv'],
]
export function inCourt(x, z, pad) {
  const dx = x - fountain[0],
    dz = z - fountain[1]
  if (Math.abs(dx) > 24 || Math.abs(dz) > 37) return false
  const u = Math.abs(dx * c + dz * s),
    v = dz * c - dx * s
  return (u < 11 + pad && Math.abs(v) < 5.32 + pad) || (u < 8.2 + pad && v > -30 - pad && v < 31 + pad)
}
// Rejoin the mapped path between the lower planter and pool.
export function pastFountain(road) {
  const [line, ...attrs] = road
  if (line.length === 9 && line[1][0] === 1255.4 && line[1][1] === -162.2)
    return [[line[0], courtPoint(-4.46, 17), courtPoint(-4.61, 12), ...line.slice(2)], ...attrs]
  if (line.length !== 3 || line[1][0] !== 1266.5 || line[1][1] !== -155.1 || line[2][0] !== 1256.8)
    return road
  return [
    [line[0], line[1], courtPoint(3.1, 7.5), courtPoint(1.4, 4), courtPoint(-1.3, 4), line[2]],
    ...attrs,
  ]
}
