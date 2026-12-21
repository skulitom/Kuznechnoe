import { site } from './allotmentPlan.js'

// Кузнечное, центр (OSM 251054823). Local +u follows the road southwest,
// +v faces the carriageway. Keep the existing footpath through the platform.
export const centreStop = site(1042.6, 377.8, 3.84, 1.61, 2.27)
const { point, a } = centreStop
export const centrePad = site(...point(0, 1.6), 14.4, 5.6, a)
export const centreLift = 0.228
export const centrePole = site(...point(7.63, 0.21), 0.16, 0.16, a - Math.PI / 2)
export const centreBin = site(...point(-2.47, 0.53), 0.45, 0.45, a)
const kerb = [[-17, 7.9], [-7.2, 4.4], [7.2, 4.4], [16, 8.6]]
export const centreBay = kerb.slice(1).map(([u, v], i) => {
  const [from, edge] = kerb[i]
  return [point(from, edge), point(from, 8.5 + i), point(u, 9.5 + i), point(u, v)]
})
const c = Math.cos(a), s = Math.sin(a)
export function onCentreBay(x, z, pad = 0) {
  if (x < 1015 || x > 1065 || z < 350 || z > 400) return false
  const u = (x - centreStop.x) * c + (z - centreStop.z) * s
  const v = (z - centreStop.z) * c - (x - centreStop.x) * s
  return v < 11 + pad && Math.abs(u) < 17 + pad &&
    v > (Math.abs(u) < 7.2 + pad ? -1.2 : 4.4 + (Math.abs(u) - 7.2) * 0.35) - pad
}

// Ease the hillside into a level waiting area, retaining the bank below it.
export function centreGrade(raw) {
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  for (let x = 1020; x <= 1064; x += step)
    for (let z = 356; z <= 400; z += step) {
      const u = (x - centreStop.x) * c + (z - centreStop.z) * s
      const v = (z - centreStop.z) * c - (x - centreStop.x) * s
      const t = Math.max(0, Math.min(1, (17 - Math.abs(u)) / 7, (v + 13) / 9, (10 - v) / 4))
      const i = ((z + 2800) * n + x + 2800) / step
      raw[i] += Math.round((1940 - 1.5 * u + v - raw[i]) * t * t * (3 - 2 * t))
    }
}

export const centreMeadow = (x, z) =>
  x > 1004 && x < 1150 && z > 352 && z < 473 && z > 370 - (x - 1032) * 0.85 && z > 365 + (x - 1085) * 0.54

// Roof centres and axes from the local Microsoft footprint extract. The
// timber finishes, greenhouse pair, paths and plot boundaries follow the two views.
export const centreHuts = [
  [site(1045.47, 410.63, 3.26, 5.49, -0.82), 2.06, 0.92, 0x725548, 'hill'],
  [site(1052.85, 430.84, 3.74, 7.02, -0.81), 2.79, 2.21, 0x507062, 'veranda'],
  [site(1059.56, 426.73, 2.49, 5.94, 0.85), 1.96, 0.54, 0x837565, 'hill'],
  [site(1035.09, 450.05, 4.4, 10.94, -0.82), 2.51, 1.23, 0x887258, 'green'],
  [site(1084.6, 434.53, 2.54, 6.65, 0.8), 1.88, 0.39, 0x80776a, 'hill'],
  [site(1093.35, 455.44, 2.92, 4.04, -0.83), 1.83, 0.67, 0x737068, 'hill'],
  [site(1122.53, 412.87, 2.98, 4.29, 0.54), 2.1, 0.84, 0x65776b, 'green'],
]
export const leanTo = site(1049.08, 414.94, 2.64, 4.36, 0.85)
export const glasshouses = [
  site(1072.3, 389, 2.73, 6.42, -1.08),
  site(1080.2, 392, 2.58, 6.13, -1.04),
  site(1096.31, 431.17, 2.42, 5.38, -1.01),
]
export const plotFences = [
  [[1057, 372], [1065, 386], [1075, 398], [1082, 403.4]],
  [[1083.2, 406.72], [1091, 414], [1104, 430], [1109, 441]],
  [[1082, 403.4], [1101, 393], [1116, 384]],
  [[1091, 414], [1078, 425], [1060, 441]],
  [[1030, 396], [1043, 403.8], [1050, 409]],
  [[1052, 410.5], [1062, 418], [1071, 430]],
  [[1043, 403.8], [1028, 427], [1026, 452]],
]
export const centreFences = plotFences.flatMap(line => line.slice(1).map(([x, z], i) => {
  const [x0, z0] = line[i]
  return site((x + x0) / 2, (z + z0) / 2, Math.hypot(x - x0, z - z0), 0.055, Math.atan2(z - z0, x - x0))
}))
export const gardenPoles = [[1039, 400], [1054, 421]]
export const vergePole = { x: 1058.4, z: 351.02, a: 2.23 }
export const centreRoofs = [...centreHuts.map(([plot]) => plot), leanTo, ...glasshouses]
