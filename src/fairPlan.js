import { site } from './allotmentPlan.js'

export const magnitId = 1302596871
export const kioskId = 1302596872
export const fairDrive = (line) => line[0][0] === 1282.2 && line[0][1] === -105.4

// North and south edges of the apron, in metres. The north edge runs
// slightly under the kerb so there is no grass seam at either entrance.
const sections = [
  [1272.5, -106.8, -92.8],
  [1282.2, -103.4, -87.9],
  [1289.1, -101, -79.1],
  [1293.5, -99.4, -79.2],
  [1309.8, -95.1, -79.6],
  [1323.4, -93.1, -79.9],
  [1330, -92.9, -80.1],
  [1337.8, -92.8, -89.7],
]
export const fairPaving = sections.slice(1).map(([x, a, b], i) => {
  const [west, north, south] = sections[i]
  return [
    [west, north],
    [west, south],
    [x, b],
    [x, a],
  ]
})
export const pavingHeight = 0.068
export function onFairPaving(x, z) {
  if (x < sections[0][0] || x > sections.at(-1)[0] || z < -107 || z > -79) return false
  for (let i = 1; i < sections.length; i++) {
    const [east, a, b] = sections[i]
    if (x > east) continue
    const [west, c, d] = sections[i - 1]
    const t = (x - west) / (east - west)
    return z >= c + (a - c) * t && z <= d + (b - d) * t
  }
  return false
}

// A market day inferred from the resident's pin. Leave a passage behind
// the stalls as well as the full width of the shop drive on the street side.
export const counters = [
  site(1292.02, -85.85, 2.62, 0.91, Math.PI - 0.17),
  site(1296.45, -85.35, 2.55, 0.91, Math.PI + 0.04),
  site(1300.51, -84.93, 2.17, 0.91, Math.PI - 0.14),
  site(1304.59, -84.36, 2.72, 0.91, Math.PI + 0.08),
]
export const parasol = counters[2]
export const tentPosts = (stall) =>
  stall === parasol
    ? [[0, -0.64]]
    : [-1, 1].flatMap((side) => [
        [side * (stall.w / 2 + 0.045), 0.54],
        [side * (stall.w / 2 + 0.045), -1.52],
      ])
export const fairCars = [
  [1312.36, -83.24, 1.61, 0xbfc1c1, 'car'],
  [1315.42, -83.29, 1.53, 0x393b46, 'hatch'],
  [1318.28, -83.35, 1.57, 0xe1ded5, 'hatch'],
  [1321.14, -83.32, 1.6, 0x4a4e51, 'hatch'],
]
export const shopFront = site(1327.6, -80.5, 38.51, 7.87, Math.atan2(0.9, -38.5))
export const kioskFront = site(1290.6, -91.3, 15.32, 4.32, Math.atan2(-6, -14.1))
// The map has one retail outline, but there are three freestanding
// pavilions with narrow gaps. Take the offsets along the shared kerb.
export const pavilions = [
  [2.12, 4.24, 0, 3.03],
  [7.48, 4.99, 0.12, 3.24],
  [13.01, 4.35, -0.05, 3.07],
].map(([u, w, v, height]) => ({ ...site(...kioskFront.point(u, v - 2.095), w, 4.19, kioskFront.a), height }))
export const thresholds = pavilions.flatMap((p, i) =>
  (i === 1
    ? [
        [1.86, 1.22, 0.194],
        [1.48, 0.69, 0.33],
      ]
    : [[p.w, 0.98, 0.122]]
  ).map(([w, d, rise]) => ({
    ...site(...p.point(0, p.d / 2 + d / 2), w, d, p.a),
    top: 14.565 + rise,
  })),
)
// Cast steps at the two entrances. Keep risers level across the sloping apron.
export const shopFloor = 14.57
export const entranceSteps = [
  [2.45, 0.46, 4.63, 0.96, 0.085],
  [2.45, 1.14, 4.78, 0.41, -0.052],
  [2.45, 1.55, 4.84, 0.41, -0.19],
  [20.26, 0.46, 4.63, 0.96, 0.085],
  [20.26, 1.14, 4.78, 0.41, -0.022],
].map(([u, v, w, d, rise]) => ({
  ...site(...shopFront.point(u, v), w, d, shopFront.a),
  top: shopFloor + rise,
}))
export function fairLevel(x, z, ground) {
  if (!onFairPaving(x, z)) return ground
  const y = ground + pavingHeight
  let top = y
  for (const step of entranceSteps) if (step.contains(x, z, 0.001)) top = Math.max(top, step.top)
  for (const step of thresholds) if (step.contains(x, z, 0.001)) top = Math.max(top, step.top)
  return top
}
// Hinged outward in the close view of the bread kiosk.
const hinge = site(...pavilions[0].point(0.424, pavilions[0].d / 2 + 0.188), 0, 0, pavilions[0].a - 0.91)
export const breadDoor = site(...hinge.point(-0.42, 0), 0.856, 0.067, hinge.a)
export const porchPiers = [0.36, 4.54].map((u) => shopFront.point(u, 1.31))
export function fairObstacles() {
  const rings = [breadDoor.ring, ...pavilions.map((p) => p.ring)]
  for (const stall of counters) {
    rings.push(stall.ring)
    if (stall !== parasol) rings.push(site(...stall.point(0, -1.52), stall.w, 0.084, stall.a).ring)
    for (const [u, v] of tentPosts(stall)) rings.push(site(...stall.point(u, v), 0.07, 0.07, stall.a).ring)
  }
  for (const p of porchPiers) rings.push(site(...p, 0.32, 0.32, shopFront.a).ring)
  return rings
}
