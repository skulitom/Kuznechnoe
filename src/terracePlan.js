import { press } from './retailPlan.js'

// Each 121ЛО elevation has two long wings and a recessed four-bay centre.
// The short returns retain their mapped depth. Count loggias from the left
// when facing the apartments, not from world east.
export const terraces = new Map([
  [170846912, 0.367],
  [39472081, -1.2],
  [39472085, 1.91],
  [39472082, 0.48],
])
export function panelRun(id, angle, length, x, z) {
  const direction = terraces.get(id)
  if (direction == null || length < 1.25) return null
  const side = Math.cos(angle - direction)
  if (side < -0.9) return { face: 'entry' }
  if (side < 0.9) return { face: 'end' }
  if (length < 15) return { face: 'flats', first: 8, count: 4 }
  const left =
    id === 170846912 ? x < 1220 : id === 39472082 ? x < 1330 : id === 39472081 ? z > -155 : z < -200
  return { face: 'flats', first: left ? 0 : 12, count: 8 }
}
export const loggias = [0, 1, 4, 5, 8, 9, 10, 11, 14, 15, 18, 19]
export const recessed = (i) => loggias.includes(i)

// Parking court seen from both sides in 186270 and 186271. Positions are
// estimates. A single shared list drives the painted bodies and Walk bounds.
export const terraceCars = [
  [1311.57, -172.29, 2.97, 0xb3b2ac, 'suv'],
  [1312.36, -175.03, 3.12, 0x263a72, 'car'],
  [1313.12, -177.94, 0.16, 0x463a3c, 'car'],
  [1313.79, -180.86, 2.73, 0xe4e2d7, '4x4'],
  [1313.94, -184.05, 0.22, 0x292a2c, 'car'],
  [1312.28, -188.29, -0.69, 0xad4130, 'hatch'],
  [1310.96, -192.48, -0.82, 0xcbc8bd, 'car'],
  [1304.64, -153.04, 1.02, 0x3c3737, 'car'],
  [1307.37, -153.45, 0.89, 0xdedbd1, 'van'],
  [1363.27, -211.19, 0.75 + Math.PI, 0xb5b2a9, 'suv'],
  [1359.24, -214.88, -2.32, 0x27354a, 'wagon'],
  [1355.38, -219.51, 0.86, 0xe6e4df, 'hatch'],
  [1179.03, -138.34, 0.37, 0x434538, 'offroad', 0.03],
  [1200.85, -123.06, -2.84, 0x20232a, 'car'],
  [1210.14, -151.67, 0.32, 0x414047, 'suv', 0],
  [1228.15, -139.38, 0.33, 0x222729, 'car'],
  // Pionerskaya 3. The end bay leaves the walk across the lawn open.
  [1203.8, -370.96, 1.953, 0x34716c, 'car'],
  [1215.35, -377.42, 1.97, 0x283746, 'suv'],
  [1220.9, -375.22, -1.13, 0x726c66, 'car'],
  [1223.76, -374.2, 1.95, 0xa03c44, 'hatch'],
  [1226.48, -373.1, 2.06, 0x506073, 'car'],
]
export const terraceTrees = [
  [1350.64, -171.53, 11.41, 3, 0.25],
  [1372.2, -203.47, 13.61, 1, 1.23],
  [1354.8, -212.24, 14.32, 0, 2.33],
  [1338.8, -219.86, 10.99, 1, 0.11],
  [1325.6, -227.76, 12.9, 2, 1.42],
  [1234.97, -140.28, 12.19, 3, 0.48],
  [1281.47, -143.11, 8.82, 1, 0.37],
  [1305.6, -141.29, 9.45, 3, 0.45],
  [1318.3, -136.34, 9.19, 3, 0.79],
  [1274.5, -120.17, 9.1, 3, 0.28],
  [1184.15, -138.62, 9.1, 1, 0.68],
  [1215.9, -365.87, 4.66, 1, 1.43],
  [1225.8, -364.16, 5.97, 2, 0.82],
]
export const smallBooth = [press.x, press.z, press.a]
export const shopPad = [1241.4, -136.3, Math.atan2(3.2, 8.6)]
export const shopPorch = { door: 7.673, offset: .896, depth: 1.26, width: .07, thickness: .074 }
export const shopPlanters = [-1.07, 1.474, 4.018]
export const shopWallCaps = Array.from({ length: 10 }, (_, i) => -11.24 + (i + 1) * 1.143)
export const yardSeats = [
  [1325, -176, 2.02, 0x71442e],
  [1321.48, -154.43, 0.36, 0x774734],
  [1348.28, -204.99, 0.477, 0x3e757d],
  [1224.4, -166.7, 1.925, 0x477360],
]
export const courtPoles = [
  [1319.53, -173.42],
  [1303.42, -159.81],
  [1237.46, -130.62],
  [1233.67, -373.61],
  [1259.44, -363.56],
]
export const lawnFence = [
  [1303.07, -162.12],
  [1314.68, -160.52],
  [1317.79, -168.89],
  [1305.28, -170.72],
  [1303.07, -162.12],
]
export function courtEdges(fn) {
  for (let i = 1; i < lawnFence.length; i++) {
    const [x, z] = lawnFence[i - 1],
      [a, b] = lawnFence[i]
    fn(x, z, Math.atan2(b - z, a - x), Math.hypot(b - z, a - x))
  }
}
