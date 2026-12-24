// Привокзальная улица and Заводская улица, the two roads that run south past the station.
// Privokzalnaya follows nine places seen on 29 August 2019, except round the station entrance,
// where the older views of August 2013 already shape forecourt.js. No street view covers
// Zavodskaya or the far end of Privokzalnaya. Their width, sandy edges, yards and crowns were
// measured on a satellite view of 6 September 2016. The kinds and heights of the trees, the walls
// of the garage and the shape of the machines there are estimates.
import { vergePlanter } from './highway.js'
import { sampler } from './paving.js'
import { railLocal } from './stationPlan.js'
import { streetLine } from './streetLine.js'

const { abs, atan2, floor, hypot, PI } = Math

export const stationStreet = 'Привокзальная улица', worksStreet = 'Заводская улица'
// From Novostroyek to the station, and on to the drives behind No. 9.
export const stationRoute = [
  [658.2, 789.4], [661.4, 793.9], [677.9, 817.3], [702.1, 851.4], [745.3, 914.5], [785.5, 970.8], [802.5, 993.3], [820.2, 1018.1], [833.3, 1037.8], [841.4, 1050.7], [873.4, 1095.7],
  [891.4, 1118.1], [902.5, 1128.2], [914.6, 1133.2], [919.2, 1141.7], [923, 1151.8], [931.6, 1165], [943.5, 1171.8], [964.7, 1173.8], [974.7, 1172.2],
]
// From the corner of Novostroyek to the yards of the quarry, and past them into the wood.
export const worksRoute = [
  [881.7, 692.8], [889.4, 703], [899.1, 716.5], [929, 779.8], [946.1, 820.3], [956.4, 866.4], [959.1, 911.7], [959.3, 926.7], [967.5, 958.6], [971.7, 1017.8], [976, 1030.2], [984.7, 1038.3],
  [1018.4, 1055.3], [1029.6, 1067.2], [1076.4, 1124.9], [1086.7, 1142.8], [1108.6, 1182], [1131.6, 1233.2], [1140.6, 1251],
]
// The lorries' road from the yards to the quarry. The view of 2016 shows the same pale coat on it.
export const haulRoute = [
  [1164.7, 1287.3], [1198.6, 1315.8], [1283.8, 1360.4], [1311, 1381.2], [1357.2, 1426.8], [1367, 1435.3], [1403.1, 1455], [1449.6, 1468.9], [1493.4, 1475.9], [1534.3, 1480.4], [1564.9, 1486.3], [1621.1, 1496.1], [1654.8, 1501.8], [1734.1, 1525.5], [1752.1, 1538.8], [1769.9, 1547.5], [1840.3, 1569.9], [1849.8, 1571.8], [1885, 1582.3], [1918.4, 1599], [1985.9, 1646.5], [2107.5, 1722.6], [2111.8, 1727.1], [2133.1, 1749.4],
]
worksRoute.push(...haulRoute.slice(0, 6))
// Metres from the northern end. Offsets are positive to the right of someone walking south.
export const station = streetLine(stationRoute), works = streetLine(worksRoute)
const marks = new Map([[station, stationRoute], [works, worksRoute]].map(([line, route]) => [line, route.map(([x, z]) => line.along(x, z)[0])]))
export function stretch(line, from, to) {
  const route = line === station ? stationRoute : worksRoute, at = marks.get(line)
  return [line.spot(from).slice(0, 2), ...route.filter((_, i) => at[i] > from + .3 && at[i] < to - .3), line.spot(to).slice(0, 2)]
}
// The ground model draws old banks and heaps right across the lorries' road. Give it a level bed
// that follows its own smoothed slope, and meet the banks again a few metres out. Beside the yards
// of the garage and the halls the bed is narrower and leaves their floors alone.
const haulLine = streetLine([...worksRoute, ...haulRoute.slice(6)])
export function haulGrade(raw) {
  const n = Math.sqrt(raw.length), cell = 5600 / (n - 1), H = sampler(raw), step = 4, first = 480, high = []
  const last = haulLine.along(...haulRoute.at(-1))[0]
  for (let s = first; s <= last + step; s += step) high.push(H(...xz(haulLine, Math.min(s, last), 0)))
  const bed = high.map((_, i) => {
    let sum = 0, weight = 0
    for (let k = -4; k <= 4; k++) if (i + k in high) { sum += high[i + k] * (5 - abs(k)); weight += 5 - abs(k) }
    return sum / weight
  })
  const smooth = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t)
  const done = new Set(), at = v => Math.round((v + 2800) / cell)
  for (let s = 504; s < last; s += 8) {
    const [x, z] = haulLine.spot(s)
    for (let j = at(z - 14); j <= at(z + 14); j++) for (let i = at(x - 14); i <= at(x + 14); i++) {
      const k = j * n + i
      if (done.has(k) || i < 0 || j < 0 || i >= n || j >= n) continue
      const [t, off] = haulLine.along(i * cell - 2800, j * cell - 2800), hold = smooth(((t < 640 ? 9 : 13) - abs(off)) / (t < 640 ? 3.5 : 6)) * smooth((t - 504) / 14) * smooth((last - t) / 14)
      if (!(hold > 0)) continue
      done.add(k)
      const f = (t - first) / step, q = floor(f), level = bed[q] + (bed[Math.min(q + 1, bed.length - 1)] - bed[q]) * (f - q)
      raw[k] = Math.round(raw[k] + hold * (100 * level - raw[k]))
    }
  }
}
const xz = (line, s, off) => line.spot(s, off).slice(0, 2)

// ----- Surfaces -----
// The old smooth coat, pale with dust, without lines. Privokzalnaya loses it by the turning at No. 7.
export const pavedTo = marks.get(station)[10]
export const stationWidth = 5.4, worksWidth = 7.6
// Sand beside the coat: from, to, nearest and farthest offset.
export const stationShoulders = [
  [4, 318, 2.4, 3.1], [318, pavedTo, 2.4, 4.2], [4, 318, -2.4, -3.1], [318, pavedTo, -2.4, -4.2],
]
export const worksShoulders = [
  [16, 150, 3.5, 6.7], [150, 226, 3.5, 5.6], [226, 292, 3.5, 4.8], [292, 350, 3.5, 5.6], [350, 486, 3.5, 4.8], [600, 640, 3.5, 5.6],
  [20, 150, -3.5, -6.4], [150, 262, -3.5, -4.9], [262, 345, -3.5, -5.8], [345, 486, -3.5, -4.7], [600, 640, -3.5, -6],
]
// Open sand as rings of corners.
export const sandLots = [
  // The yard of 51/1, trodden bare from the house to the road.
  [[658.6, 797.4], [663.2, 800.9], [673.9, 816.3], [686.6, 834.6], [687.4, 839.4], [681.4, 846.4], [674.6, 845.6], [668.4, 834.6], [661.4, 822], [655.4, 810.6], [653.8, 803.4]],
  // The place for the bins.
  [[146, 2.4], [152, 4.8], [160, 7.4], [163.2, 12.2], [176.6, 12.2], [178, 8.2], [181, 4.4], [200, 3.9], [206, 2.4]].map(p => xz(station, ...p)),
  // The way into the open yard by the round building.
  [...[[206, 2.4], [210, 5], [215, 8.4], [219, 11.6]].map(p => xz(station, ...p)), [780.6, 984.6], [772.6, 994], [764.4, 1000.4], [764.6, 1009], [772, 1017], [786, 1012], [794, 1009], [799, 1003.4], ...[[262, 2.4]].map(p => xz(station, ...p))],
  // The mouth of the lane by No. 7.
  [[867.6, 1086], [874.6, 1090.4], [879.6, 1089.4], [884.8, 1089.4], [880.9, 1094.2], [879.2, 1096.6], [879.9, 1099.6], [879.4, 1101.6], [873.4, 1097]],
  // The worn edge past the shop, where the lane from the platform comes out.
  [[262, 2.4], [263, 8], [270, 9.4], [278, 7.6], [286, 6.2], [298, 5.4], [310, 4.3], [318, 2.4]].map(p => xz(station, ...p)),
  // Round the garage of the quarry, and the two yards across the road.
  [[1080, 1146], [1088, 1158.5], [1090, 1172], [1090, 1184], [1084.6, 1187], [1088.4, 1199], [1088, 1209], [1091.5, 1216], [1099, 1232], [1106, 1245], [1108, 1253], [1116, 1250.5], [1122, 1255], [1129, 1252],
    [1135.5, 1259], [1142.4, 1254.6], [1131.6, 1233.2], [1108.6, 1182], [1086.7, 1142.8], [1080.6, 1132.2], [1076.4, 1138]],
  [[1086.7, 1142.8], [1090, 1141], [1106, 1153], [1118, 1160.5], [1128, 1157], [1134, 1153.4], [1138, 1167], [1112, 1179.6], [1108.6, 1182]],
  [[1108.6, 1182], [1112, 1179.6], [1138, 1167], [1146, 1180], [1149, 1192], [1146, 1207], [1148, 1221], [1146, 1233], [1149, 1252], [1140.6, 1251], [1131.6, 1233.2]],
]
export const within = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) hit = !hit
  }
  return hit
}
// Rain that stays by the open yard: distance, offset, half length and half width.
export const puddles = [[217, 5.2, 3.2, .5], [223, 4.5, 3.6, .36], [230, 3.7, 4, .28], [240, 3.5, 2.6, .24], [286.6, 4, 1.7, .8]]

// ----- Poles on the uphill side of Privokzalnaya: distance, offset, and whether a lamp hangs there -----
// Those from 230 to 383 were placed from the views of 2013, the others from 2019. The one at 58
// is hidden behind leaves and the two past the turning are estimates.
const roadside = [[58, -4.9], [103, -5], [139, -4.9], [171, -5.2], [204, -5.2]].map(([s, off]) => railLocal(...xz(station, s, off)))
const measured = [-67, -34.4, -5.3, 18.61, 51.4, 86.24].map(u => [u, -65.49 - u * .0042 - (u >= -67 && u <= -5 ? 1.6 : 0)])
const beyond = [[426, 5], [463, 5.4]].map(([s, off]) => railLocal(...xz(station, s, off)))
// No lamp shows on the poles at 103, 171, 204 and 260 in the views of 2019.
export const roadPoles = [...roadside, ...measured, ...beyond].map(([u, w], i) => [u, w, ![1, 3, 4, 6].includes(i)])
// The timber pole with its strut at the corner, one on the grass by the lane, and a thin concrete one behind it.
const [cornerX, cornerZ, cornerA] = station.spot(14.6, -6.3)
export const cornerPole = { x: cornerX, z: cornerZ, a: cornerA, high: 8.6 }
export const lanePoles = [{ x: 877.6, z: 1080.6, high: 7.4, timber: true }, { x: 909.3, z: 1068.4, high: 8.6 }]
// Faces the drivers who leave the street.
export const yieldSign = (([x, z, a]) => ({ x, z, a: a + PI / 2 }))(station.spot(11.4, -5.2))

// ----- Growth -----
// Kinds: 0 and 1 birch, 2 alder, maple and willow, 3 aspen and poplar, -1 to -3 spruce, -4 pine.
const willow = [2, 2, 0, 2, 3], leafy = [2, 1, 3, 2, 0, 3], aspen = [3, 3, 2, 1, 3], mixed = [2, 1, 3, -2, 2, 0, 3, -1]
// Street, side, distances, nearest and farthest offset, spacing, heights, kinds, and the share of
// the usual distance at which a tree is drawn in full.
export const rows = [
  [station, -1, 22, 60, 5.4, 9, 2.4, 5, 8, leafy, .8], [station, -1, 22, 62, 9, 18, 3.2, 7, 11, leafy, .5],
  [station, -1, 74, 146, 5.6, 10, 3.4, 3.6, 6, willow, .7], [station, -1, 78, 142, 10, 20, 4.2, 5, 8.5, leafy, .5],
  [station, -1, 158, 208, 5.8, 9.6, 2.5, 7.5, 11.5, aspen, .9], [station, -1, 156, 210, 9.6, 19, 3.2, 8, 12, leafy, .5],
  [station, 1, 48, 150, 5.4, 9.4, 2.8, 5, 9, leafy, .8], [station, 1, 50, 158, 9.4, 18, 3.6, 6, 10, leafy, .5],
  [station, 1, 199, 211, 5.6, 11, 2.1, 4.4, 7.4, leafy, .8], [station, 1, 178, 214, 11, 19, 3.6, 4, 7, willow, .5],
  // Zavodskaya: scrub on the grass bank first, then the wood closes in from both sides.
  [works, -1, 60, 98, 10, 20, 4.8, 4, 8, leafy, .7], [works, -1, 98, 152, 8.4, 13, 3.2, 5, 9, leafy, .8], [works, -1, 98, 152, 13, 25, 3.8, 7, 12, leafy, .5],
  [works, -1, 152, 348, 6.6, 11, 2.9, 7, 12, leafy, .9], [works, -1, 152, 348, 11, 24, 3.4, 9, 15, mixed, .5],
  [works, -1, 374, 470, 6.4, 11, 3, 6, 11, leafy, .8], [works, -1, 374, 470, 11, 23, 3.8, 8, 13, mixed, .5],
  [works, 1, 152, 252, 7, 12, 3, 6, 11, leafy, .9], [works, 1, 152, 250, 12, 24, 3.6, 8, 14, mixed, .5],
  [works, 1, 280, 350, 7, 12, 2.9, 7, 12, leafy, .9], [works, 1, 280, 350, 12, 22, 3.6, 8, 14, mixed, .5],
  [works, 1, 352, 482, 6.8, 11, 4.6, 8, 14, [2, -1, 3, -2, 1], .8],
  [works, 1, 492, 548, 13, 26, 3.2, 6, 11, leafy, .7],
  // Behind the yards.
  [works, 1, 546, 612, 34, 48, 4.4, 8, 14, mixed, .5], [works, -1, 566, 612, 27, 44, 4.4, 8, 14, mixed, .5],
  // The closed wood along the lorries' road, and the open waste ground across from it.
  [works, -1, 612, 726, 7, 14, 3, 7, 12, leafy, .9], [works, -1, 606, 726, 14, 40, 4, 9, 15, mixed, .5],
  [works, -1, 726, 934, 7.4, 15, 3.6, 7, 12, leafy, .7], [works, -1, 726, 934, 15, 36, 5, 9, 15, mixed, .4],
  [works, 1, 618, 716, 7, 14, 3, 7, 12, leafy, .9], [works, 1, 632, 708, 14, 40, 4, 9, 15, mixed, .5],
  [works, 1, 740, 812, 8, 13, 9, 3, 6, leafy, .5], [works, 1, 812, 934, 7.4, 20, 4.4, 6, 12, [-1, -2, 2, -1, 3, -3, 0], .5],
]
// Willow, alder and bird cherry against the road: street, side, distances, offsets, spacing, heights.
export const thickets = [
  [station, -1, 20, 62, 4.6, 8.6, .8, 1.6, 3.8], [station, -1, 74, 146, 4.7, 9.6, .62, 1.6, 3.9], [station, -1, 156, 212, 4.6, 8.8, .8, 1.4, 3.4],
  [station, 1, 48, 152, 4.8, 9, .8, 1.4, 3.6], [station, 1, 198, 209, 5, 10, .7, 1.8, 3.9],
  [works, -1, 58, 100, 8.6, 15, 1.4, .9, 2.4], [works, -1, 100, 152, 7.6, 12, 1.1, 1.2, 3], [works, -1, 152, 348, 5.8, 9.4, 1.3, 1, 2.8], [works, -1, 374, 478, 5.8, 9.4, 1.3, 1, 2.8],
  [works, 1, 40, 150, 11, 22, 3, .8, 2], [works, 1, 152, 252, 6.4, 10, 1.3, 1, 2.8], [works, 1, 252, 282, 8, 20, 2.4, .8, 1.8], [works, 1, 280, 482, 6.2, 10, 1.4, 1, 2.6],
  [works, -1, 616, 800, 6.4, 9.6, 1.5, 1, 2.8], [works, 1, 640, 716, 6.4, 9.6, 1.5, 1, 2.8], [works, 1, 736, 830, 7, 22, 3.6, .7, 2],
]
// Trees that stand out: street, distance, offset, height and kind.
export const single = [
  // The spruces across from No. 7.
  [station, 344, 6.6, 15.4, -1], [station, 350.4, 5.7, 16.2, -2], [station, 356.6, 6.4, 15.2, -1], [station, 361.8, 5.6, 13.2, -3],
  // Crowns on the meadow side of Zavodskaya, one by one along the edge of the sand.
  [works, 60, 10.4, 5.6, 2], [works, 80.4, 11.2, 6.4, 2], [works, 97.6, 11.4, 6.8, 2], [works, 112, 21.6, 5.4, 0], [works, 124, 14.4, 7.2, 2],
  // The spruces whose shadows lie across the bend.
  [works, 361, 9, 17, -1], [works, 386.4, 9, 18, -2], [works, 392, 11, 15, -1], [works, 408, 8.8, 17, -3], [works, 414, 10.6, 16, -1], [works, 432.6, 8.6, 15, -2],
]
// Willows clipped round by the wind, behind the bins: distance, offset, radius and height.
export const roundWillows = [[184.4, 8.4, 3.2, 4.6], [193, 7.8, 2.8, 4.1]]

// ----- The bins -----
// Sheets of corrugated iron on three sides of the containers that litterPlan.js lists.
export const shelter = { from: 163.8, to: 176, front: 8.5, back: 12, high: 2.2 }
export const shelterWalls = [
  [shelter.from, shelter.front, shelter.from, shelter.back], [shelter.from, shelter.back, shelter.to, shelter.back], [shelter.to, shelter.back, shelter.to, shelter.front],
].map(([s, off, S, Off]) => [xz(station, s, off), xz(station, S, Off)])

// ----- The yards of the quarry -----
const box = (x, z, w, d, a) => {
  const c = Math.cos(a), s = Math.sin(a)
  return { x, z, w, d, a, ring: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + c * i * w / 2 - s * j * d / 2, z + s * i * w / 2 + c * j * d / 2]) }
}
export const garageId = 852519972
// The long axis runs towards the road. The gates look south, over the yard.
export const garage = { ...box(1096.15, 1188.6, 16.7, 9.05, -.4127), north: 5.3, south: 4.1 }
export const yardWall = [[1111.6, 1180], [1137, 1168.8]]
export const lorries = [{ xz: [1105.8, 1214.6], angle: -1.42 }, { xz: [1112.8, 1214], angle: -1.5 }].map(l => ({ ...l, ring: box(...l.xz, 7.12, 2.43, l.angle).ring }))
export const diggers = [box(1127, 1195.6, 3.3, 2.5, .3), box(1131.6, 1206.4, 3.3, 2.5, -.15)]

// The grass by the lane is open as far as the garden of No. 5.
export const laneMeadow = [[853.6, 1052.4], [861, 1041], [868, 1046.4], [888, 1062], [897, 1068.4], [903, 1076], [891, 1084], [876, 1090], [866, 1084.4]]
const homeYard = sandLots[0], yards = sandLots.slice(5), bins = sandLots[1], openings = [sandLots[2], sandLots[4]]
const present = data => data.buildings.some(([id]) => id === garageId)
// Trees of the survey that would hide what the pictures leave open.
export function stationRoadsOpening(x, z, h = 99) {
  if (x < 640 || x > 1160 || z < 780 || z > 1262) return false
  if (x < 692 && z < 850) return within(x, z, homeYard)
  if (x > 1070) return z > 1120 && yards.some(ring => within(x, z, ring))
  if (x > 850 && x < 910 && z > 1038 && z < 1094) return h > 1.3 && within(x, z, laneMeadow)
  return x > 725 && x < 832 && z > 905 && z < 1052 && (within(x, z, bins) || openings.some(ring => within(x, z, ring)))
}

const posts = [...roadPoles.map(([u, w]) => [777.1 + .57647 * u - .81711 * w, 1066.1 + .81711 * u + .57647 * w]), cornerPole, ...lanePoles, yieldSign].map(p => Array.isArray(p) ? p : [p.x, p.z])
let grown
export function stationGrowth(data) {
  if (grown?.data === data) return grown
  let seed = 60117
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const planter = (line, name, area) => vergePlanter({ buildings: data.buildings, roads: data.roads.filter(r => r[3] !== name && !(line === works && r[1] === worksWidth)) },
    { at: (s, off) => line.spot(s, off) }, random, area, (x, z) => !stationRoadsOpening(x, z))
  const spots = new Map([[station, planter(station, stationStreet, [620, 1000, 770, 1200])], [works, planter(works, worksStreet, [860, 1420, 680, 1490])]])
  const trees = single.map(([line, s, off, h, kind]) => [...xz(line, s, off), h, kind, 0, null, 1]), bushes = []
  for (const [line, side, from, to, near, far, spacing, low, high, kinds, share] of rows)
    spots.get(line)(side, from, to, near, far, spacing, (x, z, size, pick) => {
      if (abs(line.along(x, z)[1]) < near - .8 || trees.some(([a, b]) => hypot(a - x, b - z) < 1.8) || posts.some(([a, b]) => hypot(a - x, b - z) < 1.7)) return
      trees.push([x, z, low + (high - low) * size, kinds[floor(pick * kinds.length)], 0, null, share])
    })
  for (const [line, side, from, to, near, far, spacing, low, high] of thickets)
    spots.get(line)(side, from, to, near, far, spacing, (x, z, size, pick) => {
      const h = low + (high - low) * size
      if (abs(line.along(x, z)[1]) < near - .5 || posts.some(([a, b]) => hypot(a - x, b - z) < .5 + .22 * h)) return
      bushes.push([x, z, h, 4 + floor(pick * 4)])
    })
  return grown = { data, trees, bushes }
}

// Rough granite between the road and the drive of 51/1.
export const cornerBlocks = data => present(data) ? [[660.6, 805.4, .72], [659.5, 804.1, .56], [661.6, 806.9, .48], [660.1, 806.2, .34]].map(([x, z, r], i) => ({ x, z, r, spin: 1.7 * i + .4, flat: .68, deep: .84, cut: 0 })) : []

const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
const slab = ([[a, b], [x, z]], thick) => box((a + x) / 2, (b + z) / 2, hypot(x - a, z - b), thick, atan2(z - b, x - a)).ring
export const stationRoadsObstacles = data => present(data) ? [
  ...stationGrowth(data).trees.filter(([, , h]) => h > 8).map(([x, z, h]) => ({ ring: square(x, z, .011 * h + .06) })),
  ...posts.map(([x, z]) => ({ ring: square(x, z, .14) })),
  ...shelterWalls.map(wall => ({ ring: slab(wall, .1), height: shelter.high })), { ring: slab(yardWall, .16), height: 2.3 },
  ...lorries.map(({ ring }) => ({ ring })), ...diggers.map(({ ring }) => ({ ring })),
] : []
