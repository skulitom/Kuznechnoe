import { site } from './allotmentPlan.js'
import { roadSections, sampler } from './paving.js'

// Кузнечное, центр (OSM 251054823). Local +u follows the road southwest,
// +v faces the carriageway. Keep the existing footpath through the platform.
export const centreStop = site(1042.6, 377.8, 3.84, 1.61, 2.27)
const { point, a } = centreStop
export const centrePad = site(...point(0, 1.6), 14.4, 5.6, a)
export const centreLift = 0.228
export const centrePole = site(...point(7.63, 0.21), 0.16, 0.16, a - Math.PI / 2)
export const centreBin = site(...point(-2.47, 0.53), 0.45, 0.45, a)
// The return stop (OSM 257420177) is staggered uphill. On both sides
// the local +u axis points towards the marker and +v towards the bus.
export const forestStop = site(1061.43, 318.72, 3.84, 1.61, -0.845)
const forest = forestStop.point
export const forestPad = site(...forest(0, 1.6), 14.4, 5.6, forestStop.a)
export const forestPole = site(...forest(6.55, 3.86), 0.16, 0.16, forestStop.a + Math.PI / 2)
export const forestBin = site(...forest(2.53, 0.52), 0.45, 0.45, forestStop.a)
function bay(at, start, end) {
  // Extend the paving beneath the footway so no grass seam is left
  // between the tapered bay and the inside of its curved kerb.
  const edge = [start, [-7.2, 3.32], [7.2, 3.32], end]
  return edge.slice(1).map(([u, v], i) => {
    const [from, depth] = edge[i]
    return [at(from, depth), at(from, 9.5), at(u, 9.5), at(u, v)]
  })
}
export const centreBay = bay(point, [-18, 6.5], [16, 9])
export const forestBay = bay(forest, [-18, 7.16], [19, 7.9])
export const centrePlatforms = [
  { stop: centreStop, pad: centrePad, pole: centrePole, bin: centreBin, apron: centreBay },
  { stop: forestStop, pad: forestPad, pole: forestPole, bin: forestBin, apron: forestBay },
]

// OSM pedestrian crossing 12051526651 by the church entrance.
export const centreCrossing = site(1087, 309.6, 3.6, 7.5, -0.698)
const across = centreCrossing.point
export const crossingPosts = [-1, 1].map(side =>
  site(...across(-side * 2.75, side * 4.08), 0.09, 0.09, centreCrossing.a + side * Math.PI / 2))
// The roofed cross stands at the next lake-side turn uphill, where the
// small lane bends left into the gardens. Estimate its setback from the photo.
const gardenTurn = [1150, 261.7]
export const atGardenTurn = ([x, z]) => x === gardenTurn[0] && z === gardenTurn[1]
export const waysideCross = site(gardenTurn[0] + 0.64, gardenTurn[1] + 8.95, 1.57, 1.17, 2.97)
const churchMouth = site(1082.45, 321.91, 7.8, 8.05, 0.658)

// The paths meet the openings in the platform kerbs. Lower the outer
// ends at the two gravel drives. Each crossing landing opens to the road.
const [forestLanding, lakeLanding] = [-5.28, 5.28].map(v => [-2.05, 2.05].map(u => across(u, v)))
export const crossingLift = 0.105
export const centreWalks = [
  { line: [
    [1020.5, 377.2], [1025.45, 372.91], [1030.32, 367.5], [1037.8, 358.32],
    [1051.28, 340.8], forest(-19.3, 6.92), forest(-17.3, 6.44), forest(-15.9, 5.91),
    forest(-10.4, 3.06), forest(-9.2, 2.69), forest(-8.35, 2.56), forest(-7.2, 2.56),
  ] },
  { line: [
    forest(7.2, 2.56), forest(8.4, 2.56), forest(9.6, 2.74), forest(10.9, 3.24),
    forest(16.1, 6.05), forest(17.3, 6.62), forest(18.65, 6.99),
    ...forestLanding, [1098.6, 294.03], [1107.7, 286.89],
  ], lowerEnd: true },
  { line: [
    [1111.45, 283.95], [1147.4, 257.6], [1163.95, 242.62], [1185.45, 219.46],
    [1203.25, 196.92], [1233.9, 152.3],
  ], lowerStart: true, lowerEnd: true },
  { line: [
    point(-7.2, 2.56), point(-8.7, 2.56), point(-10.5, 3.1), [1052.43, 357.4],
    [1055.1, 353.3], [1062.2, 344.1], [1072.7, 330.83], [1079.78, 323.15],
  ], lake: true, lowerEnd: true },
  { line: [
    [1083.86, 319.4], ...lakeLanding, [1099, 306.5],
  ], lake: true, lowerStart: true, lowerEnd: true },
]

// Reuse this grade for the walking surface and its rendered edging.
export const centreLinks = centreWalks.flatMap(walk => {
  const sections = roadSections(walk.line, 1)
  let length = 0, zebra = Infinity
  const segments = walk.line.slice(1).map(([X, Z], i) => {
    const [x, z] = walk.line[i], size = Math.hypot(X - x, Z - z)
    const start = length
    if (walk.line[i] === forestLanding[0] || walk.line[i] === lakeLanding[0]) zebra = start + size / 2
    length += size
    return { x, z, dx: (X - x) / size, dz: (Z - z) / size, size, start }
  })
  const lift = d => {
    const ramp = Math.min(walk.lowerStart ? d : 3, walk.lowerEnd ? length - d : 3)
    // Drop both kerbs across the zebra, easing down over the final 1.25 m.
    const fromZebra = Math.max(0, Math.abs(d - zebra) - 2.05)
    const endLift = 0.069 + 0.125 * Math.min(1, Math.max(0, ramp / 2.4))
    return Math.min(endLift, crossingLift + (0.194 - crossingLift) * fromZebra / 1.25)
  }
  return segments.map((s, i) => ({
    ...s, a: sections[i], b: sections[i + 1], lift, lake: walk.lake,
  }))
})
export function centreWalkLift(x, z, pad = 0) {
  if (x < 1016 || x > 1241 || z < 145 || z > 384) return 0
  // Platform height is applied separately, including the shared end points.
  if (!pad && (centrePad.contains(x, z) || forestPad.contains(x, z))) return 0
  if (centreCrossing.contains(x, z, 0.6)) return crossingLift
  for (const s of centreLinks) {
    const dx = x - s.x, dz = z - s.z
    const u = dx * s.dx + dz * s.dz
    if (u < -pad - 0.15 || u > s.size + pad + 0.15) continue
    if (Math.abs(dz * s.dx - dx * s.dz) <= 0.995 + pad) return s.lift(s.start + u)
  }
  return 0
}
const c = Math.cos(a), s = Math.sin(a)
export function onCentreBay(x, z, pad = 0) {
  if (x < 1015 || x > 1241 || z < 145 || z > 400) return false
  if (centreWalkLift(x, z, pad) || waysideCross.contains(x, z, pad)) return true
  if (x > 1100) return false
  if (forestPad.contains(x, z, pad) || churchMouth.contains(x, z, pad) ||
      centreCrossing.contains(x, z, pad + 1.7)) return true
  if (z < 350) {
    const u = (x - forestStop.x) * Math.cos(forestStop.a) + (z - forestStop.z) * Math.sin(forestStop.a)
    const v = (z - forestStop.z) * Math.cos(forestStop.a) - (x - forestStop.x) * Math.sin(forestStop.a)
    return v < 10 + pad && Math.abs(u) < 19 + pad && v > 4.4 + Math.max(0, Math.abs(u) - 7.2) * 0.34 - pad
  }
  const u = (x - centreStop.x) * c + (z - centreStop.z) * s
  const v = (z - centreStop.z) * c - (x - centreStop.x) * s
  return v < 11 + pad && Math.abs(u) < 17 + pad &&
    v > (Math.abs(u) < 7.2 + pad ? -1.2 : 4.4 + (Math.abs(u) - 7.2) * 0.35) - pad
}

// Ease the hillside into a level waiting area, retaining the bank below it.
export function centreGrade(raw, roads) {
  const n = Math.sqrt(raw.length), step = 5600 / (n - 1)
  // The scanned slope starts at the asphalt edge. Widen the roadbed to
  // include the pavements. Read all centreline heights before changing it.
  const highway = roads.find(([line, w]) => w === 7.5 && line[0][0] === 1534.8)
  if (highway) {
    const H = sampler(raw), edits = new Map()
    const line = highway[0].filter(([x, z]) => x >= 1023 && x < 1250 && z > 140)
    for (let k = 1; k < line.length; k++) {
      const [x, z] = line[k - 1], [X, Z] = line[k]
      const length = Math.hypot(X - x, Z - z)
      const dx = (X - x) / length, dz = (Z - z) / length
      for (let u = Math.floor((X - 13) / step) * step; u <= x + 13; u += step)
        for (let v = Math.floor((z - 13) / step) * step; v <= Z + 13; v += step) {
          const along = Math.min(length, Math.max(0, (u - x) * dx + (v - z) * dz))
          const a = x + along * dx, b = z + along * dz
          const distance = Math.hypot(u - a, v - b)
          if (distance >= 13 || !centreWalkLift(u, v, 6)) continue
          const i = ((v + 2800) * n + u + 2800) / step
          if (distance >= (edits.get(i)?.distance ?? Infinity)) continue
          const t = Math.min(1, (13 - distance) / 5)
          const delta = 100 * H(a, b) - raw[i]
          edits.set(i, { distance, change: Math.round(delta * t * t * (3 - 2 * t)) })
        }
    }
    for (const [i, { distance, change }] of edits) if (distance >= 3.5) raw[i] += change
  }
  // Cut back the forest bank so there is room for the waiting area,
  // keeping a small fall towards the gutter and the footpath to the rear.
  const ca = Math.cos(forestStop.a), sa = Math.sin(forestStop.a)
  for (let x = 1036; x <= 1088; x += step)
    for (let z = 296; z <= 344; z += step) {
      const u = (x - forestStop.x) * ca + (z - forestStop.z) * sa
      const v = (z - forestStop.z) * ca - (x - forestStop.x) * sa
      const t = Math.max(0, Math.min(1, (22 - Math.abs(u)) / 11, (v + 11) / 7, (12 - v) / 5))
      const i = ((z + 2800) * n + x + 2800) / step
      raw[i] += Math.round((1907 - 3.7 * u - 0.8 * v - raw[i]) * t * t * (3 - 2 * t))
    }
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
