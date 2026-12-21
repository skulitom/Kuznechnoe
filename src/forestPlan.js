// Local reconstruction in metres. U crosses the main dividing wall and V follows it.
// Relative spacings are inferred from horizontal concrete caps with an
// assumed eye height of 1.77 m. The outer bays hidden by trees are estimates.
const c = Math.cos((-61 * Math.PI) / 180),
  s = Math.sin((-61 * Math.PI) / 180)
export const ruinsPoint = (u, v) => [1096 + c * u - s * v, 211 + s * u + c * v]
export const ruinsLocal = (x, z) => [c * (x - 1096) + s * (z - 211), c * (z - 211) - s * (x - 1096)]
export const ruinsZone = (x, z) => x > 1067 && x < 1125 && z > 184 && z < 239
const upright = (u, v, end, w = 0.38) => [u, v, u, end, w]
const across = (v, u, end, w = 0.38) => [u, v, end, v, w]
export const courses = [
  upright(0, -10.65, -4.32),
  upright(0, -2.67, 2.49),
  upright(0, 4.38, 10.55),
  across(0, -9.83, 0, 0.145),
  across(0, 0, 4.1, 0.25),
  across(0, 4.1, 9.14, 0.6),
  upright(-4.28, -8.28, -5.22),
  upright(-4.28, -3.88, 3.07),
  upright(-4.28, 4.39, 10.55),
  across(-8.28, -9.85, 0, 0.45),
  across(-10.47, 0, 7.67, 0.45),
  across(10.46, -9.85, 4.17, 0.46),
  upright(4.13, -10.47, -4.53),
  upright(4.13, -2.84, 0.31),
  upright(4.13, 1.84, 10.46),
  across(2.18, 1.06, 4.13, 0.35),
  across(6.31, 1.79, 4.13, 0.4),
  across(-1.86, 5.18, 9.28, 0.32),
  across(3.18, 4.13, 9.28, 0.32),
  upright(9.28, -10.47, -5.53),
  upright(9.28, -4.15, 0.28),
  upright(9.28, 1.91, 10.43),
  upright(-9.85, -8.28, -5.56),
  upright(-9.85, -4.06, 10.46),
  across(-9.19, -15.25, -9.85),
  across(-9.18, 9.28, 14.14),
  across(9.13, 9.28, 14.14),
  upright(-15.24, -9.19, -5.7),
  upright(-15.24, -4, 1.8),
  across(1.8, -15.24, -9.85),
  upright(14.14, -9.18, -2.3),
  upright(14.14, -0.55, 9.13),
  across(-2.3, 9.28, 14.14),
  across(4.33, 9.28, 12.36),
]
export const footprint = courses.map(([u, v, a, b, w]) => [[ruinsPoint(u, v), ruinsPoint(a, b)], w])
export const wallTop = 27.24
export function wallDistance(u, v) {
  let d = Infinity
  for (const [x, z, a, b, w] of courses) {
    const e = Math.max(x - u, u - a, 0),
      f = Math.max(z - v, v - b, 0)
    if (e > d + 0.31 || f > d + 0.31) continue
    d = Math.min(d, Math.sqrt(e * e + f * f) - w / 2)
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
  for (let j = Math.ceil((184 + 2800) / step); j * step < 3039; j++)
    for (let i = Math.ceil((1067 + 2800) / step); i * step < 3925; i++) {
      const [u, v] = ruinsLocal(i * step - 2800, j * step - 2800)
      if (Math.abs(u) < 19.6 && Math.abs(v) < 14.9) raw[j * n + i] = Math.min(raw[j * n + i], 2618)
    }
}
export function excavation(u, v, H) {
  const edge = Math.max(Math.abs(u + 0.5) - 15.1, Math.abs(v) - 10.58)
  const noise =
    Math.sin(2.84 * u + v) * 0.009 + Math.sin(3.77 * v - 1.4 * u) * 0.008 + Math.cos(u + v * 0.65) * 0.014
  const floor = 26.453 + noise + 0.004 * u + 0.0016 * v
  const lip = Math.max(
    Math.abs(v) - 10.44 + 0.32 * Math.sin(u * 0.89),
    Math.abs(u + 0.5) - 15.35 + 0.19 * Math.cos(v),
  )
  const bank = smooth(-0.36, 2.79, lip)
  const cut = v < 0 ? smooth(0, 3.46, Math.abs(u - 8.44)) : smooth(0, 3.34, Math.abs(u + 2.55))
  const rim = 0.44 + cut * (0.82 + 0.18 * Math.cos(u * 1.26 + v * 0.3)) + 0.07 * Math.sin(u * 0.69 - v * 1.02)
  const approach = v < -10 ? 1 - smooth(-0.16, 1.46, trackMargin(...ruinsPoint(u, v))) : 0
  const surface = floor + bank * (rim * (1 - 0.61 * approach) + 0.066 * Math.sin(u * 2.51 + v * 0.47))
  const blend = smooth(3.3, 6.33, edge)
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
  [1093.8, 186.37],
  [1091.53, 191.62],
  ruinsPoint(8.44, -14.76),
]
export const branch = [
  spur[1],
  [1077.72, 181.6],
  [1077.91, 188.12],
  [1080.31, 193.61],
  ruinsPoint(3.7, -15.52),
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
