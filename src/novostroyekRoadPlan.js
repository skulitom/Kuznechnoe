// Улица Новостроек from the eastern edge of the town to the turn by the railway. The road, its
// lines, the pavement, the poles and the growth beside it follow the street views of 4 September
// 2019, taken every 160 m in both directions. Poles hidden behind the trees are estimates, and so
// are the kinds and heights of the trees between those views.
import { onCentreBay, waysideCross } from './centrePlan.js'
import { vergePlanter } from './highway.js'
import { onEastSite } from './novostroyekPlan.js'
import { streetLine } from './streetLine.js'

const { PI, abs, floor, hypot } = Math

// The mapped centre line, from which points that lie within 12 cm of it are left out.
export const route = [
  [1919.8, -105.6], [1853.4, -84.8], [1778.7, -65], [1750.7, -60.5], [1679.3, -57.8], [1603.1, -58.1], [1559, -60.7], [1521.4, -60.6], [1511.8, -60.1], [1502.4, -59.1], [1490, -57.5],
  [1478.1, -55.4], [1466.5, -52.8], [1455.4, -49.5], [1446.5, -46.1], [1434.4, -40.6], [1410.3, -28.9], [1381.2, -13.8], [1352.8, 1.7], [1347.9, 4.8], [1345.3, 6.7], [1338, 13], [1331.3, 19.6],
  [1325.4, 26.3], [1319.8, 33.5], [1307.7, 51.5], [1299.9, 62.7], [1282.1, 90.2], [1258.7, 125.5], [1244.6, 146.4], [1207.1, 199.8], [1189.2, 222.5], [1167.2, 246.1], [1150, 261.7], [1113.1, 289.2],
  [1087, 309.6], [1077.4, 318], [1069.6, 325.9], [1057.3, 341.1], [1041.6, 361.3], [1033.9, 370.8], [1023.9, 380.5], [997.9, 401.8], [975, 417.5], [964, 422.1], [951.8, 425.4], [924.9, 431],
  [915.7, 434.8], [908.5, 440], [898.1, 450.5], [891.7, 460.8], [887.1, 472.7], [885.6, 484.8], [886.1, 497.1], [889.2, 516.7], [894.2, 538.2], [895.8, 553.7], [895.6, 576.7], [892.5, 606.6],
  [887.7, 640.4], [881.7, 692.8], [879.9, 704.4], [876.4, 713.5], [868, 724.1],
]
// Metres from the eastern end. Offsets are positive to the right of someone walking into town.
export const road = streetLine(route)
export const streetName = 'улица Новостроек'
export const roadsideShop = 197684472
// The shore road takes over in the middle of a straight, see lakeRoad.js.
export const shoreStart = 941
const marks = route.map(([x, z]) => road.along(x, z)[0])
export const stretch = (from, to) => [road.spot(from).slice(0, 2), ...route.filter((_, i) => marks[i] > from + .3 && marks[i] < to - .3), road.spot(to).slice(0, 2)]

// Smooth grey asphalt, laid a few years before the pictures. Strips of forest road in a colour with
// more blue than red get it.
export const freshTar = 0xdfe6ee
export const coatWidth = 8.2

// ----- White lines -----
// Solid ones: from, to, offset and width.
export const solidLines = [
  [0, 112, -3.42, .11], [196, 306, -3.42, .11], [306, 350, -3.36, .1], [312, 352, -3.7, .1], [350, 648, -3.42, .11], [690, 736, -3.42, .11], [788, 910, -3.42, .11], [930, shoreStart, -3.42, .11],
  [0, 138, 3.42, .11], [186, 304, 3.42, .11], [366, 430, 3.42, .11], [486, 604, 3.42, .11], [688, 726, 3.42, .11], [778, shoreStart, 3.42, .11],
  [336, 357, 0, .11], [366, 424, 0, .11], [490, 612, 0, .11], [694, 770, 0, .11], [796, shoreStart, 0, .11],
]
// Broken ones: from, to, offset, width, stroke and gap.
export const brokenLines = [
  [0, 336, 0, .11, 1.2, 2.2], [424, 490, 0, .11, 1, 1], [612, 694, 0, .11, 3, 1], [770, 796, 0, .11, 3, 1],
  [138, 186, 3.42, .11, 1, 1.4], [304, 356, 3.42, .13, 1, 1], [430, 486, 3.42, .11, 1, 1], [604, 688, 3.42, .11, 1, 1], [726, 778, 3.42, .11, 1, 1.4],
]
export const crossingAt = 361.4

// ----- Sandy shoulders: from, to, nearest and farthest offset -----
export const shoulders = [
  [0, 104, 3.5, 5.9], [104, 206, 3.5, 7.8], [206, 304, 3.5, 6], [476, 604, 3.5, 6.1], [686, 780, 3.5, 5.6],
  [0, 96, -3.5, -5.9], [96, 214, -3.5, -8.2], [214, 440, -3.5, -5.9], [440, 640, -3.5, -5.5], [640, 780, -3.5, -6], [780, shoreStart, -3.5, -5.5],
]

// Open sand by the garages, by the plots and between the shop and the first block, as rings of
// corners measured on a satellite view of June 2020.
export const sandLots = [
  [[1727, -88], [1737, -82.5], [1748, -74.5], [1735, -61], [1729, -66], [1723, -78]], [[1748, -74.5], [1762, -67.5], [1771, -64], [1765, -60], [1735, -60.5]],
  [[1757.2, -58.5], [1794, -66.5], [1793, -56], [1784, -45], [1771, -44.8]], [[1771, -44.8], [1784, -45], [1793, -56], [1797, -37], [1787, -32], [1774.6, -41]],
  // The grass between the drives stays clear.
  [[1293, 17], [1302, 17], [1301, 31], [1303.5, 39], [1299, 44], [1298.4, 36], [1295.6, 28.6]],
  [[1286, 47.9], [1293, 48.3], [1299, 44], [1303.5, 39], [1313, 37], [1305, 49], [1296, 62.5], [1288.4, 72], [1283, 60], [1279, 53]], [[1267, 43], [1273.3, 42], [1281.5, 44.6], [1286, 47.9], [1279, 53], [1272, 56.5], [1268, 50]],
]
// Where the asphalt of a side road spreads as it meets the street: the near edge and the far one.
export const mouths = [
  // By the forecourt, from the kerb of the island.
  [[[1575.1, -62.9], [1576.14, -62.9], [1576.5, -62.85], [1585, -62.4], [1596, -61.7], [1603, -61.3], [1613, -61.2], [1628, -61]], [[1575.1, -63.71], [1576.14, -64.86], [1576.44, -71.8], [1585, -70.4], [1596, -65.2], [1603, -63.4], [1613, -62.8], [1628, -61.9]]],
  // Yubileynaya, on the side of the thicket.
  [[[1451, -50.8], [1461, -54.2], [1467.8, -60.4], [1466.6, -68], [1461.2, -76], [1455.4, -83.6]], [[1447.4, -52], [1453, -55.4], [1456, -61.4], [1456, -68], [1454.4, -76], [1450.4, -84]]],
  // The road to the garages.
  [[[1732, -62.6], [1734.6, -66], [1731.4, -75]], [[1766, -65.4], [1750, -70.6], [1738.6, -78]]],
]
// The middle of the first one in the form of the town's roads. No line of the map runs there, and nothing grows on it.
export const forkMouth = [[[1580.9, -67.2], [1588, -65.8]], 8.4]

// ----- Poles: distance, offset, lean, kind. Timber on a concrete stub unless it says otherwise. -----
export const poles = [
  [513, -9.2, .01, 'lamp'], [553, -9, -.014, 'lamp'], [592, -7.4, .075, 'concrete'], [700, -9.6, .012, 'lamp'], [735.5, -9, -.01, 'lamp'],
  [793, -8.6, .014, 'lamp'], [819, -6.9, .06, 'concrete'], [860, -8.6, -.012], [901, -8.4, .016], [941, -7.6, -.01], [978, -5.9, .008, 'lamp'],
]
export const poleSpot = ([s, off]) => { const [x, z, a] = road.spot(s, off); return [x, z, a + PI] }

// ----- Signs. `ahead` faces people coming from the east. -----
export const crossingSigns = [[367, -6.6], [356.5, 6.9]].map(([s, off]) => { const [x, z, a] = road.spot(s, off); return { x, z, a: a + (off < 0 ? PI / 2 : -PI / 2) } })
export const prioritySigns = [[1447, 7.6, true], [367, 12.4, false]].map(([s, off, ahead]) => { const [x, z, a] = road.spot(s, off); return { x, z, a: a + (ahead ? PI / 2 : -PI / 2) } })
export const stopSign = (([x, z, a]) => ({ x, z, a: a + PI / 2 }))(road.spot(349, -8.2))

// ----- Growth -----
// Kinds: 0 and 1 birch, 2 alder, maple and willow, 3 aspen and poplar, -1 to -3 spruce, -4 pine.
const young = [-4, 0, 1, -2, -4, 3, 0], wood = [-4, -4, -2, 1, -1, 0], leafy = [2, 1, 3, 2, 0, 3], maple = [2, 2, 3, 1], alder = [2, 2, 1, 3], tall = [3, 1, 2, 0, -4], pines = [-4, -4, 1, -2]
// Side, distances, nearest and farthest offset, spacing, heights, kinds, and the share of the usual
// distance at which a tree is drawn in full.
export const rows = [
  // The young wood on both sides of the road in from the east.
  [1, 8, 126, 8, 13, 3.4, 4.5, 9, young, .7], [1, 8, 126, 13, 24, 3.6, 7, 13, wood, .5], [-1, 8, 118, 9.6, 14, 3.4, 4, 8, young, .7], [-1, 8, 118, 14, 25, 3.8, 7, 12, wood, .5],
  [1, 212, 256, 8.4, 16, 3.4, 6, 14, [-4, 0, -4, 1, -2], .8], [-1, 206, 290, 8, 13, 3.3, 4, 9, young, .7], [-1, 206, 290, 13, 24, 3.8, 7, 13, wood, .5],
  // The thicket opposite the forecourt and up to the supermarket.
  [-1, 340, 470, 7.6, 12, 3, 4, 8.5, leafy, .7], [-1, 340, 470, 12, 22, 3.6, 6, 11, leafy, .5],
  [1, 482, 596, 7.6, 12, 2.9, 5, 9.5, leafy, .8], [1, 482, 590, 12, 20, 3.6, 7, 12, leafy, .5], [-1, 478, 640, 7.6, 12, 2.9, 5, 10, leafy, .8], [-1, 478, 640, 12, 23, 3.6, 8, 14, [-4, 1, 3, -2, -4], .5],
  [-1, 640, 676, 8, 13, 2.6, 5, 10, leafy, .8], [-1, 640, 676, 13, 23, 3.4, 8, 13, leafy, .5], [-1, 672, 768, 8, 13, 3.2, 6, 11, leafy, .8], [-1, 672, 768, 13, 23, 3.8, 9, 15, [1, 3, -4, 2], .5],
  // The tall wood between the blocks and the church turn.
  [1, 782, 948, 8, 12, 4.6, 11, 17, tall, .9], [-1, 784, 908, 7.8, 12, 4.8, 11, 18, [1, -4, 3, 1, -4], .9], [1, 850, 950, 12, 22, 5, 14, 20, pines, .6], [1, 904, 962, 8.4, 15, 3.4, 11, 18, [-4, -4, 1, 2], .9],
  [1, 956, 1000, 13, 25, 3.8, 5, 9, leafy, .6], [-1, 934, 1000, 8.4, 14, 3.2, 4, 8, leafy, .8],
  // Birch, maple and aspen on the stony bank round the shore bend.
  [1, 1044, 1194, 8.8, 13, 3.3, 9, 15, [1, 2, 0, 3, 2], .9], [1, 1044, 1194, 13, 24, 4.4, 11, 17, [1, -4, 2, 0, -4], .5], [-1, 1140, 1204, 8.4, 13, 4, 4, 7.5, leafy, .7],
  [1, 1214, 1392, 8.8, 13, 3.3, 7, 13, maple, .8], [1, 1214, 1392, 13, 23, 4.4, 9, 14, leafy, .5], [-1, 1292, 1424, 8.6, 13, 3.3, 8, 14, maple, .9], [-1, 1292, 1424, 13, 23, 4.4, 10, 16, [2, -4, 3, 1], .5],
  [-1, 1441, 1478, 9, 15, 3, 7, 12, alder, .9], [1, 1410, 1500, 9, 15, 3.4, 4.5, 9, alder, .8],
]
// Willow, cherry and rowan right behind the shoulder: side, distances, offsets, spacing, heights.
export const thickets = [
  [1, 8, 126, 6.4, 9.5, 2, .8, 2.4], [-1, 8, 112, 6.6, 10.5, 1.7, 1, 2.8], [-1, 212, 290, 6.4, 9.6, 1.6, 1, 2.6], [-1, 338, 474, 6.2, 9.8, 1.15, 1.2, 3.2],
  [1, 480, 598, 6.4, 9.8, 1, 1.2, 3.4], [-1, 480, 640, 6, 9.6, 1.05, 1.2, 3.3], [-1, 640, 768, 6.4, 10, 1.1, 1.2, 3.2],
  [1, 784, 950, 7.4, 11, 2.2, .8, 2.4], [-1, 790, 908, 6, 9, 2.2, .7, 2.2], [1, 954, 1000, 9.6, 15, 1.4, 1, 2.6], [-1, 932, 1000, 6.4, 11, 1.2, 1.2, 3.4],
  [-1, 1086, 1122, 6.8, 11, 1.1, 1.5, 2.8], [1, 1044, 1194, 8, 11.5, 2.6, .6, 1.8], [1, 1214, 1392, 7.8, 11, 1.9, .9, 2.6], [-1, 1214, 1288, 6.4, 10, 1.3, 1.1, 2.6],
]
// Trees that stand out in the views: distance, offset, height and kind.
export const single = [
  // The pine and the great weeping birch by the turning to the plots, and pines by the garages.
  [177, -11, 14.5, -4], [188, -12.4, 15.5, 0], [226, 9.4, 10.5, -4], [231, 11.6, 9.4, -4],
  // Two pines past the gravel turning.
  [711.6, 11, 15.5, -4], [715, 14.4, 16.4, -4], [767, -9.4, 15.8, -4],
  // Two by a pole at the head of the lake, and the old birch across the road.
  [1134.4, -10.6, 8.6, -4], [1137.4, -12.4, 9.2, -4], [1141, 9.6, 14.6, 1],
  // The pine and the maple opposite the last gravel turning.
  [1405, -12.4, 15.4, -4], [1411, -10.4, 13.4, 2],
]

const marketSide = ([x, z]) => x > 1270 && x < 1360 && z > -50 && z < 60
// The view of the shop is kept open on its own side of the road only.
const acrossShop = (x, z) => x > 1290 && x < 1380 && z > -20 && z < 75 && road.along(x, z)[1] < -6
const beyondStop = (x, z) => x < 1579 && x > 1510 && z > -56 && z < -30
const clear = (x, z) => (!onEastSite(x, z) || acrossShop(x, z) || beyondStop(x, z)) && !onCentreBay(x, z, 1.4) && !waysideCross.contains(x, z, 3) && hypot(x - 998.1, z - 439.75) > 8.5
let grown
export function townGrowth(data) {
  if (grown?.data === data) return grown
  let seed = 41907
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const posts = [...poles.map(poleSpot), ...[...crossingSigns, ...prioritySigns, stopSign].map(p => [p.x, p.z])]
  const spots = vergePlanter({ buildings: data.buildings, roads: data.roads.filter(([, , , name]) => name !== streetName) }, { at: (s, off) => road.spot(s, off) }, random, [850, 1940, -150, 740], clear)
  const trees = single.map(([s, off, h, kind]) => { const [x, z] = road.spot(s, off); return [x, z, h, kind, 0, null, 1] }), bushes = []
  for (const [side, from, to, near, far, spacing, low, high, kinds, share] of rows)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => {
      // Offsets run together on the inside of a bend, so ask how far the road really is.
      if (abs(road.along(x, z)[1]) < near - .8 || marketSide([x, z]) && side > 0) return
      if (posts.some(([a, b]) => hypot(a - x, b - z) < 2.2) || trees.some(([a, b]) => hypot(a - x, b - z) < 1.8)) return
      trees.push([x, z, low + (high - low) * size, kinds[floor(pick * kinds.length)], 0, null, share])
    })
  for (const [side, from, to, near, far, spacing, low, high] of thickets)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => {
      const h = low + (high - low) * size
      if (abs(road.along(x, z)[1]) < near - .6 || posts.some(([a, b]) => hypot(a - x, b - z) < .5 + .3 * h)) return
      bushes.push([x, z, h, 4 + floor(pick * 4)])
    })
  return grown = { data, trees, bushes }
}

// Granite at the foot of the banks: from, to, nearest and farthest offset, how many, largest.
export const stonyBanks = [[126, 143, -10, -13.5, 7, .8], [792, 836, 8, 12, 12, .75], [938, 958, 8.6, 12, 6, .5], [1046, 1114, 8.1, 10.8, 26, .55], [1112, 1160, 8.2, 11.6, 20, .95]]
export function townBlocks(data) {
  const blocks = []
  if (!data.buildings.some(([id]) => id === roadsideShop)) return blocks
  let seed = 5381
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [from, to, near, far, n, largest] of stonyBanks)
    for (let i = 0; i < n; i++) {
      const [x, z] = road.spot(from + (to - from) * (i + random()) / n, near + (far - near) * random() ** 1.5), r = .2 + (largest - .2) * random() ** 1.7
      const block = { x, z, r, spin: 6.283 * random(), flat: .5 + .34 * random(), deep: .68 + .3 * random(), cut: 0 }
      if (clear(x, z) && blocks.every(b => hypot(b.x - x, b.z - z) > .72 * (b.r + r))) blocks.push(block)
    }
  return blocks
}

// Tall trees of the survey that crowd a pole or hide the view past the church turn.
export function townOpening(x, z, h) {
  if (x < 860 || x > 1440 || z < -30 || z > 730 || h < 3) return false
  const [s, off] = road.along(x, z)
  return s > 962 && s < 1002 && off > -15 && off < -4 && h > 8 || off < 0 && off > -13 && poles.some(p => abs(p[0] - s) < 2.4 && abs(p[1] - off) < 2.4)
}

const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export const townObstacles = data => [
  ...townGrowth(data).trees.filter(([, , h]) => h > 8).map(([x, z, h]) => ({ ring: square(x, z, .011 * h + .06) })),
  ...poles.map(p => ({ ring: square(...poleSpot(p).slice(0, 2), .17) })), ...[...prioritySigns, ...crossingSigns, stopSign].map(p => ({ ring: square(p.x, p.z, .07) })),
]
