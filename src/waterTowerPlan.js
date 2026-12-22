// The derelict brick water tower on the rock behind the school, from the street views of
// August 2019 and spring 2025. The map gives its round footprint. The heights come from
// angles in the two views. Leaves hide much of the foot, so the piers other than the
// front one, the slits in the shaft and the inside of the tank are estimates.
export const towerId = 1365566201
export const tower = {
  x: 1090.3, z: -453.1, facing: [-0.573, 0.819],
  foot: 30, pier: 35.2, shaft: 44.5, tank: 51.2, // metres above the sea
  shaftRadius: 2.6, tankRadius: 3,
}

// The rock ends in a ledge here, and the front of the tower stands five metres below its back.
// The survey smooths this into a slope.
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
export function gradeTower(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), { x: X, z: Z, facing: [c, s], foot } = tower
  const start = (v) => Math.ceil(v / grid) * grid
  for (let z = start(Z - 14); z <= Z + 26; z += grid)
    for (let x = start(X - 26); x <= X + 14; x += grid) {
      const a = (x - X) * c + (z - Z) * s, b = Math.abs((x - X) * s - (z - Z) * c)
      const k = Math.round(((z + 2800) * n * grid + (x + 2800) * grid) / grid / grid)
      const weight = ease((a - 0.6) / 0.9) * (1 - ease((b - 3.2) / 6)) * (1 - ease((a - 11) / 9))
      raw[k] = Math.round(Math.min(raw[k], raw[k] + (100 * (foot - 0.05 * Math.max(0, a - 6)) - raw[k]) * weight))
    }
}

// Bare rock on both sides of the foot: [x, z, lip, foot of the face].
const ledges = [
  [[1078.6, -458.6, 35.3, 33.6], [1081.4, -456.6, 35.6, 32.4], [1084.2, -454.6, 35.8, 30.8], [1087, -452.4, 35.8, 30]],
  [[1092.6, -449.4, 35.5, 30.1], [1095.4, -447.6, 35.4, 31.4], [1098.4, -445.6, 35, 32.8]],
]
export const ledgeFaces = ledges.map((line) => [-1, ...line.flat().map((v) => Math.round(v * 10))])

// The meadow between the school's lot and the tower, measured in the view of spring 2025.
// Poplars line the lot, pines stand in the grass, and the tower shows between them.
// Everything in the open part is placed here: [x, z, height, kind], where -4 is a pine.
const lot = [1049.35, -394.57]
export const lotTrees = [
  [1051.5, -408, 15.4, 3], [1052.7, -409.5, 13.9, 2], [1054, -408.3, 16.3, 3], [1057.3, -403.9, 16.8, 3], [1061.8, -401.7, 17.8, 3],
  [1063.2, -423.7, 17.1, -4], [1065.2, -424.2, 13.7, -4], [1066, -427.6, 14.4, -4], [1048.2, -422.7, 13.2, -4],
]
export function lotMeadow(x, z, ragged = 0) {
  const u = x - lot[0], v = lot[1] - z, d = Math.hypot(u, v)
  if (v < 0 || d < 3 || d > 66) return false
  const bearing = Math.atan2(u, v) * 180 / Math.PI
  return bearing > 21 && bearing < 42 + 2 * ragged || bearing > -24 && bearing < 60 && d < (bearing < 22 ? 36 : 17) + ragged
}

// Nothing tall grows against the walls or on the trodden ground in front.
export function byTower(x, z) {
  const u = x - tower.x, v = z - tower.z, a = u * tower.facing[0] + v * tower.facing[1], b = Math.abs(u * tower.facing[1] - v * tower.facing[0])
  return Math.hypot(u, v) < 5.4 || (a > 0 && a < 15 && b < 2.6 + 0.12 * a)
}
