// Looking uphill from Privokzalnaya, u runs right towards the station.
// Negative w follows the driveway to the fork behind No. 52. The yard
// boundaries and small roofs between mapped buildings are estimates.
const mouth = [745.3, 914.5]
const fork = [786.8, 892.8]
export const gardenAngle = Math.atan2(fork[0] - mouth[0], mouth[1] - fork[1])
const c = Math.cos(gardenAngle),
  s = Math.sin(gardenAngle)
export function gardenPoint(u, w) {
  return [mouth[0] + c * u - s * w, mouth[1] + s * u + c * w]
}
export const gardenStart = gardenPoint(1.2, -0.3)
export function gardenDrive(line) {
  return line[0][0] === fork[0] && line[0][1] === fork[1] && line.at(-1)[0] === mouth[0]
}
export function pastStationGardens(road) {
  const [line, , , ...tags] = road
  if (!gardenDrive(line)) return road
  return [
    [fork, gardenPoint(-0.49, -30), gardenPoint(0.04, -13), gardenPoint(0.24, -7), mouth],
    3.42,
    false,
    ...tags,
  ]
}

export function stationClearing(x, z) {
  if (x < 680 || x > 966 || z < 723 || z > 1065) return false
  const u = (x - mouth[0]) * c + (z - mouth[1]) * s
  const w = (z - mouth[1]) * c - (x - mouth[0]) * s
  // The footpath leaves the back drive diagonally and joins the pavement
  // at the bend. Leave room for the crowns of pines beside its upper end.
  if (w > -127 && w < -65 && u > -119 && u < -53 && Math.abs(u - w * 0.94 - 5) < 6.6) return true
  if (w < -129 && w > -188 && u > -64 && u < 26) return true
  if (u < -102 || u > 193 || w > 4 - u * 0.127) return false
  if (u < -65) return w < 12 && w > -68
  if (u < 32) return w > -129 && (u > -55 || w > -98)
  if (w > -68) return (u < 78 && w < -26) || (u > 142 && w < -39)
  return w > -130 && (u > 90 || w > -101)
}

// Each footprint, including the wire fences, is shared with the walker.
// Angles are relative to the drive. The doors face positive local depth.
function plot(u, w, width, depth, turn = 0) {
  const xz = gardenPoint(u, w),
    angle = gardenAngle + turn
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const point = (i, j) => [xz[0] + dx * i - dz * j, xz[1] + dz * i + dx * j]
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => point((a * width) / 2, (b * depth) / 2))
  return { xz, angle, width, depth, ring }
}
const sheds = [
  [-39, -44, 5.4, 4.6, -0.11],
  [-34, -41, 3.6, 5.6, -0.06],
  [-41, -35, 5, 4.7, 0.07],
  [-47, -32, 4.3, 6.8, -0.08],
  [-40, -27, 5.3, 5.8, -0.04],
  [-55, -86, 6.4, 5.7, 0.11],
  [-46, -79, 5, 4.3, -0.11],
  [-39, -79, 5.5, 4.2, -0.06],
  [-31, -81, 6.3, 5.7],
  [-21, -92, 5, 5.7, 0.12],
  [-15, -88, 5.2, 6, -0.03],
  [-10, -77, 4.6, 6, 0.04],
  [0.5, -70, 4.9, 5.3, -0.15],
  [10, -82, 6, 4.4, 0.09],
  [19, -84, 5.4, 7.8, -0.08],
  [-16, -119, 7, 8, 0.11],
  [22, -116, 4.3, 5.4],
  [107, -99, 5, 8, 0.06],
  [125, -102, 6.1, 11, -0.08],
  [162, -96, 5.4, 5.2, 0.03],
  [180, -99, 6.2, 5, 0.08],
]
const tunnels = [
  [-24, -40, 3.4, 8, -0.24],
  [-35, -29, 3.2, 7, -0.05],
  [-2, -96, 3.4, 9, 0.07],
  [19, -97, 3, 7.7, 0.09],
  [105, -113, 3.6, 7.2],
  [133, -113, 3.4, 12],
  [170, -96, 3.2, 7.2, 0.08],
]
export const gardenRoofs = [...sheds, ...tunnels].map((p, i) => {
  const tunnel = i >= sheds.length
  const roof = plot(...p)
  const eave = tunnel ? 0.82 : 2.27 + (i % 4) * 0.12
  const rise = tunnel ? roof.width / 2 : roof.width * 0.136
  // The sheds are cut into the bank. Set the sill from the two door-side
  // corners so the uphill wall does not lift it above the approach.
  const level = (H) => Math.max(H(...roof.ring[2]), H(...roof.ring[3])) + 0.03
  return { ...roof, eave, rise, tunnel, level }
})

export const gardenFences = []
// Open the near edge of each enclosure for a path to the sheds.
function fence(u, w, x, z) {
  gardenFences.push(plot((u + x) / 2, (w + z) / 2, Math.hypot(x - u, z - w), 0.085, Math.atan2(z - w, x - u)))
}
function allotment(u, w, x, z, gate) {
  fence(u, w, x, w)
  fence(u, w, u, z)
  fence(x, w, x, z)
  fence(u, z, gate - 1.4, z)
  fence(gate + 1.4, z, x, z)
}
allotment(-51, -48, -19, -21, -30)
fence(-19, -48, -14, -48)
fence(-14, -48, -14, -28)
fence(-19, -28, -14, -28)
allotment(-59, -95, -26, -74, -51)
allotment(-25, -103, -6, -73, -18)
allotment(-5, -103, 4, -65, -2)
allotment(6, -104, 25, -76, 14)
allotment(-24, -125, 1, -111, -8)
allotment(7, -124, 27, -108, 12)
allotment(98, -119, 113, -89, 101)
allotment(115, -122, 136, -89, 120)
allotment(158, -116, 188, -90, 166)
