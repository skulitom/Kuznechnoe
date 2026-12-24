// Local reconstruction in metres. U crosses the main dividing wall and V follows it.
// The original projection underestimates the scale. Keep the camera anchor
// and orientation, enlarging the bays by ~30% with player-wide concrete runs.
const c = Math.cos((-61 * Math.PI) / 180),
  s = Math.sin((-61 * Math.PI) / 180)
export const ruinsPoint = (u, v) => [1096 + c * u - s * v, 211 + s * u + c * v]
export const ruinsLocal = (x, z) => [c * (x - 1096) + s * (z - 211), c * (z - 211) - s * (x - 1096)]
const extent = 35
export const ruinsZone = (x, z) => Math.abs(x - 1096) < extent && Math.abs(z - 211) < extent
export const pit = { left: -20.5, right: 19.1, halfDepth: 14.25 }
export const pitEdge = (u, v) => Math.max(pit.left - u, u - pit.right, Math.abs(v) - pit.halfDepth)
const blockWidth = 1.16
export const wallTop = 28.04
const half = blockWidth / 2
const upright = (u, v, end) => [u, v, u, end, blockWidth]
const across = (v, u, end) => [u, v, end, v, blockWidth]
// Run the longitudinal walls through each junction. Terminate transverse
// blocks at their faces so there are no overlapping tops or clipped corners.
export const courses = [
  upright(0, -13.6 - half, -5.62),
  upright(0, -3.47, 3.24),
  upright(0, 5.69, 13.6 + half),
  across(0, -12.8 + half, -5.56 - half),
  across(0, -5.56 + half, -half),
  across(0, half, 5.37 - half),
  across(0, 5.37 + half, 12.06 - half),
  upright(-5.56, -10.76 + half, -6.79),
  upright(-5.56, -5.04, 3.99),
  upright(-5.56, 5.71, 13.6 - half),
  across(-10.76, -12.8 + half, -half),
  across(-13.6, half, 9.97),
  across(13.6, -12.8 + half, -half),
  across(13.6, half, 5.37 - half),
  upright(5.37, -13.6 + half, -5.89),
  upright(5.37, -3.69, half),
  upright(5.37, 2.83 - half, 13.6 + half),
  across(2.83, 1.38, 5.37 - half),
  across(8.2, 2.33, 5.37 - half),
  across(-2.42, 6.73, 12.06 - half),
  across(4.13, 5.37 + half, 12.06 - half),
  upright(12.06, -11.94 - half, -7.19),
  upright(12.06, -5.4, 0.36),
  upright(12.06, 2.48, 13.56),
  upright(-12.8, -11.94 - half, -7.23),
  upright(-12.8, -5.28, 13.6 + half),
  across(-11.94, -19.81 + half, -12.8 - half),
  across(-11.94, 12.06 + half, 18.38 - half),
  across(11.87, 12.06 + half, 18.38 - half),
  upright(-19.81, -11.94 - half, -7.41),
  upright(-19.81, -5.2, 2.34 + half),
  across(2.34, -19.81 + half, -12.8 - half),
  upright(18.38, -11.94 - half, -2.99 + half),
  upright(18.38, -0.71, 11.87 + half),
  across(-2.99, 12.06 + half, 18.38 - half),
  across(5.63, 12.06 + half, 16.07),
]
export const footprint = courses.map(([u, v, a, b, w]) => [[ruinsPoint(u, v), ruinsPoint(a, b)], w])
export const pitOutline = [
  ruinsPoint(pit.left, -pit.halfDepth), ruinsPoint(pit.right, -pit.halfDepth),
  ruinsPoint(pit.right, pit.halfDepth), ruinsPoint(pit.left, pit.halfDepth),
]
// Square ends leave the entire opening clear for walking.
const walls = courses.map(([x, z, a, b, w]) => ({ x, z, a, b, wide: x === a ? w / 2 : 0, deep: z === b ? w / 2 : 0 }))
export function wallDistance(u, v) {
  let d = Infinity
  for (const { x, z, a, b, wide, deep } of walls) {
    const dx = Math.max(x - u, u - a) - wide
    const dz = Math.max(z - v, v - b) - deep
    if (dx >= d || dz >= d) continue
    d = dx > 0 && dz > 0 ? Math.min(d, Math.sqrt(dx * dx + dz * dz)) : Math.max(dx, dz)
  }
  return d
}
const smooth = (low, high, a) => {
  const t = Math.max(0, Math.min(1, (a - low) / (high - low)))
  return t * t * (3 - 2 * t)
}
// Cut only the coarse terrain underneath the hand-shaped excavation.
// A finer ground mesh resolves the sand banks and access cuts.
export function cutExcavation(raw) {
  const n = Math.sqrt(raw.length),
    step = 5600 / (n - 1)
  for (let j = Math.ceil((211 - extent + 2800) / step); j * step < 211 + extent + 2800; j++)
    for (let i = Math.ceil((1096 - extent + 2800) / step); i * step < 1096 + extent + 2800; i++) {
      const [u, v] = ruinsLocal(i * step - 2800, j * step - 2800)
      const edge = pitEdge(u, v)
      if (edge < 4 && (edge < 2 || trackMargin(...ruinsPoint(u, v)) > 0))
        raw[j * n + i] = Math.min(raw[j * n + i], 2618)
    }
}
export function excavation(u, v, H) {
  const edge = pitEdge(u, v)
  const noise =
    Math.sin(2.84 * u + v) * 0.009 + Math.sin(3.77 * v - 1.4 * u) * 0.008 + Math.cos(u + v * 0.65) * 0.014
  const floor = 26.453 + noise + 0.004 * u + 0.0016 * v
  const lip = edge + 0.22 * Math.sin(u * 0.89) + 0.14 * Math.cos(v)
  const bank = smooth(-0.3, 2.79, lip)
  const cut = v < 0 ? smooth(0, 3.46, Math.abs(u - 10.74)) : smooth(0, 3.34, Math.abs(u + 3.32))
  const rim = 0.44 + cut * (0.82 + 0.18 * Math.cos(u * 1.26 + v * 0.3)) + 0.07 * Math.sin(u * 0.69 - v * 1.02)
  const surface = floor + bank * (rim + 0.066 * Math.sin(u * 2.51 + v * 0.47))
  // The spur and the trails follow the coarse terrain. Taper the wider
  // bank back down to that surface before it can cover their gravel.
  const approach = edge > 0 ? 1 - smooth(0.34, 1.95, trackMargin(...ruinsPoint(u, v))) : 0
  const blend = Math.max(smooth(3.3, 6.33, edge), smooth(0, 1.7, edge) * approach)
  return Math.max(H - 0.09, surface + (H - 0.106 - surface) * blend)
}

export const spur = [
  [1055.9, 167.5],
  [1076.2, 175.49],
  [1097.3, 183.8],
  [1133.7, 205.4],
]
export const isSpur = (line) => Math.abs(line[0][0] - 1055.9) < 0.1 && Math.abs(line.at(-1)[0] - 1133.7) < 0.1
// Approximate trail under tree cover. Keep separate from the OSM roads.
export const trail = [
  [1182.74, 110.47],
  [1181.45, 113.62],
  [1178.9, 117.38],
  [1174.1, 122.02],
  [1170, 128.2],
  [1166.08, 132.81],
  [1158.78, 137.16],
  [1155.18, 140.93],
  [1149.73, 144.63],
  [1143.62, 145.82],
  [1139.42, 149.51],
  [1138.91, 154.21],
  [1131.79, 156.18],
  [1129.1, 158.42],
  [1124.2, 162.82],
  [1118.04, 164.15],
  [1114.74, 166.28],
  [1111.37, 173.55],
  [1106.52, 177.35],
  [1097.3, 183.8],
  ruinsPoint(21.1, -16.45),
  ruinsPoint(16, -17.15),
  ruinsPoint(10.74, -18.32),
]
export const branch = [
  spur[1],
  [1077.72, 181.6],
  [1077.91, 188.12],
  [1080.31, 193.61],
  ruinsPoint(5.3, -19.24),
  trail.at(-1),
]
export const forestTracks = [
  [spur, 3.72],
  [branch, 2.87],
  [trail, 1.44],
]
export function trackMargin(x, z) {
  if (x < 1050 || x > 1190 || z < 106 || z > 211) return Infinity
  let d = Infinity
  for (const [line, w] of forestTracks)
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1],
        dx = line[i][0] - a,
        dz = line[i][1] - b
      const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
      const X = x - a - dx * t,
        Z = z - b - dz * t
      d = Math.min(d, Math.sqrt(X * X + Z * Z) - w * 0.5)
    }
  return d
}

export function ruinsFloor(x, z, base) {
  if (!ruinsZone(x, z)) return base
  const [u, v] = ruinsLocal(x, z)
  const surface = excavation(u, v, base)
  return Math.max(base, surface, wallDistance(u, v) < 0.076 ? wallTop - 0.016 : base)
}
export const ridge = { x: 1124, z: 153, angle: -0.32, rx: 20, rz: 9 }
// Elliptical lobes of the exposed granite. Shared by the atlas and the walk.
// Each entry gives the local centre, two radii and height above the bank.
export const ridgeCaps = [
  [-1, -0.48, 11.7, 3.86, 1.14],
  [-4.12, -1.64, 3.57, 2.2, 0.94],
  [4.38, 1.62, 4.4, 2.13, 0.93],
  [-9.38, 0.42, 4.03, 2.22, 1.5],
  [7.19, 0.24, 6.62, 3.45, 1.24],
  [12.31, -0.53, 3.28, 2.73, 1.32],
]
export const pines = [
  [-3.54, 3.53, 13.94, 0.239],
  [-13.14, 6.38, 14.5, 0.245],
  [12.84, 3.81, 16.82, 0.251],
  [16.96, 4.28, 15, 0.24],
  [1.27, -5.6, 8.74, 0.137],
]
export const ridgePoint = (u, v) => [
  ridge.x + Math.cos(ridge.angle) * u - Math.sin(ridge.angle) * v,
  ridge.z + Math.sin(ridge.angle) * u + Math.cos(ridge.angle) * v,
]
export const trunks = pines.map(([u, v, , r]) => [...ridgePoint(u, v), r])
