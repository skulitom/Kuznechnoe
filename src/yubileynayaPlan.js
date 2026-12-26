// Yubileynaya Street as it looked in twelve street views of 29 August 2019, and one of 2025 for
// the west end. Positions are [s, off]: metres along the mapped centre line from its west end,
// and metres to its right (south) when walking east. They come from bearings and the height of
// the camera, and are good to a metre or two. Heights of trees and bushes, the line of the
// kindergarten fence west of its gate and the hatch by No. 9 are estimates.
import { run, streetLine } from './streetLine.js'

export const yubileynaya = 'Юбилейная улица'
export const roadWidth = 5.8
export const half = roadWidth / 2
// The same line as in the map up to the turn at the east end.
export const route = [
  [943, -235.4], [969.2, -225.8], [981.3, -219.4], [986.1, -217.3], [990.8, -215.3], [1001.7, -211.3], [1014.5, -206.6], [1037.8, -198],
  [1055.7, -191.4], [1072.5, -185.1], [1084.1, -180.9], [1109.5, -171.5], [1123.9, -166.1], [1144, -158.3], [1147.1, -157], [1157.9, -153],
  [1163.4, -150.9], [1173.2, -147.2], [1201.8, -136.2], [1204.7, -135.1], [1208.2, -133.7], [1212.3, -132.2], [1264.3, -112.2],
  [1268.5, -110.7], [1282.2, -105.4], [1293.5, -101.5], [1309.8, -97.2], [1323.4, -95.2], [1337.6, -94.9], [1348.4, -94.4],
  [1356.3, -94.1], [1441.7, -89.7],
]
const street = streetLine(route)
export const { length: streetLength, spot, along, beside } = street

// The crossing by the kindergarten gate, and a rubber hump on either side of it.
export const crossing = 121
export const bumps = [{ s: 104, wide: 5.4, deep: .9, high: .058 }, { s: 139, wide: 5.4, deep: .9, high: .058 }]
// Worn white line: six metres on and two off. It breaks at junctions, humps and crossings.
export const dashes = []
for (const [from, to] of [[48, 102.5], [105.5, 117], [125, 137.5], [140.5, 147], [156, 215], [224, 279], [283, 357], [365.6, 488]])
  for (let s = from; s + 2 < to; s += 8) dashes.push([s, Math.min(s + 6, to)])

// South of the road the yard drive of No. 9 is asphalt up to a kerbed island. Where people
// cross to the kindergarten the island is open.
export const opening = [118.7, 123.5]
export const islandDeep = 6.9
const edge = half + .32
export const kerbs = [
  [[86.6, edge], [86.2, 4.6], [86.4, islandDeep], ...run(90, 117, islandDeep), [118, 6.4], [118.5, 5], [118.65, edge]],
  [[123.55, edge], [123.55, 4.8], [123.8, islandDeep], ...run(127, 144, islandDeep), [146, 6.2], [147, 4.6]],
]
// The long broken edge by the market has no kerb, only a gutter with standing water. By No. 7
// the ground is bare. All of these are on the south side: [from, to].
export const kerbless = [[78, 86.6], opening, [205.4, 226.4], [366, 424]]
export const hasKerb = (x, z) => {
  const [s, off] = along(x, z)
  return off < 0 || !kerbless.some(([from, to]) => s > from && s < to)
}
export const gutter = { from: 366.4, to: 423, off: 3.2 }
export const puddles = [[373.4, 3.2, 1.7, .24], [380.6, 3.3, .9, .2], [387.8, 3.15, 2.1, .27], [398, 3.25, 1.2, .22], [411.4, 3.2, 1.6, .24]]
export const apron = { from: 205.6, to: 226.2, near: half - .1, far: 7.4 }

// Low mesh round the kindergarten yard, with green posts and a gate that stands open.
export const fenceHigh = 1.6
export const gate = [118.5, 120.7]
export const fence = [[[86, -21], [85.4, -8.4], [gate[0], -8.1]], [[gate[1], -8.1], [154.7, -7.8]]]
// Painted concrete ring round a hatch in the yard drive: [s, off, radius, height].
export const hatch = [118.4, 12.5, 1.32, .72]

// `faces` tells which way the printed side looks.
export const signs = [
  { s: 53.2, off: -4.4, faces: 'west', top: 2.95, plates: [['cushion', 2.6, .72]] },
  { s: 101.6, off: 4.3, faces: 'west', top: 3.05, plates: [['cushion', 2.7, .72]] },
  { s: 108.4, off: -4.8, faces: 'east', top: 3.05, plates: [['cushion', 2.7, .72]] },
  { s: 137.8, off: 4.2, faces: 'west', top: 3.75, plates: [['priority', 3.3, .84], ['cushion', 2.42, .72]] },
  { s: 140.8, off: -4.6, faces: 'east', top: 3.75, plates: [['priority', 3.3, .84], ['cushion', 2.42, .72]] },
  { s: 228.6, off: 4.1, faces: 'west', top: 3.05, plates: [['cushion', 2.7, .72]] },
  { s: 292.8, off: -4.8, faces: 'east', top: 3.05, plates: [['forty', 2.7, .66], ['near150', 2.14, .64]] },
]

// Trees: [s, off, height, kind, whitewashed]. Maples and apple trees have closed the north
// side of the west end. Two larches lead the row by No. 9, limes follow.
export const larches = [[96.4, 5.1, 13.4], [102.6, 5, 12.2]]
export const appleTrees = [[87.6, -6.2, 4.6], [90.8, -5.6, 3.9], [98.2, -6.1, 4.8], [113.6, -6, 4.2], [129.6, -6.3, 4.4]]
export const trees = [
  [88.6, -10.6, 12.2, 2], [93.4, -9.8, 13.4, 3], [95.6, -6.9, 11.4, 2], [101.4, -10.4, 13.8, 2], [104.6, -6.8, 12.4, 3], [109.8, -9.9, 12.9, 2],
  [115, -10.6, 11.8, 3], [124.6, -10.4, 11.2, 2], [127.2, -9.9, 13.2, 3], [133.4, -10.6, 14.2, 2], [134.8, -6.4, 11.6, 2], [140.6, -10.2, 14.8, 3], [145.4, -6.3, 12.6, 2],
  [147.6, -10.4, 13.6, 2],
  [110.6, 5.1, 11.6, 2, true], [116.1, 5.2, 10.8, 3, true],
  // Old poplars by the post office and along No. 10.
  [221.6, -6.4, 16.2, 3, true], [226.9, -6.9, 15.4, 3, true], [243.2, -6.3, 17.6, 3, true], [247.4, -6.8, 18.4, 3, true], [252.2, -6.2, 17.2, 3, true],
  [257, -6.7, 18.8, 3, true], [262.1, -6.2, 17.9, 3, true], [267.4, -6.5, 16.8, 3, true],
]
// Two broad limes by the kiosk and one across the road: [s, off, height, reach].
export const limes = [[311.8, -8.4, 16.4, 3.5], [307.4, -16.6, 14.2, 3.2], [315.6, 6, 15.6, 3.7]]
// Three stems from one whitewashed foot.
export const triple = [127.6, 5.1, 9.6]
// Round bushes: [s, off, radius, height].
export const roses = [88.3, 5.2, 1.15, 1.9]
export const rounds = [[136.4, 5.6, 1.1, 1.75], [306.8, 5.5, 1.9, 3.3]]
export const fir = [90.2, 5.5, 3.3]
// Hedges: [from, to, off, depth, height].
export const hedges = [
  [84.4, 116.4, -5.3, 1.5, 2.3], [122.8, 151, -5.1, 1.4, 1.4], [88, 116, -9.8, 1.8, 3.1], [124, 150, -9.6, 1.6, 2.5], [293.6, 305.4, -6.1, 1.8, 2.2],
]

const near = (x, z) => x > 976 && x < 1360 && z > -240 && z < -84
const northWood = (s, off) => s > 80 && s < 152 && off < -3.2 && off > -15
// Trees and bushes on these stretches are placed here, so the surveyed crowns and the rows of
// the avenue are left out.
export function planted(x, z) {
  if (!near(x, z)) return false
  const [s, off] = along(x, z)
  if (off < 0) return northWood(s, off) || (s > 214 && s < 274 && off > -10.4) || (s > 292 && s < 320 && off > -10.6)
  return off < 7.2 && ((s > 84 && s < 149) || (s > 296 && s < 322))
}
// Asphalt, bare earth and the hatch, where nothing grows.
export function trodden(x, z) {
  if (!near(x, z)) return false
  const [s, off] = along(x, z)
  if (off < 0) return s > gate[0] - .2 && s < gate[1] + .2 && off > -10
  return (s > 84 && s < 149 && off > islandDeep - .1 && off < 12.8) || (s > opening[0] && s < opening[1] && off < 8) || (s > 78 && s < 86.6 && off < 8) ||
    (s > apron.from - .3 && s < apron.to + .3 && off < apron.far + .3) || (s > gutter.from - 1 && s < gutter.to + 1 && off < 5)
}

export const trunks = [
  ...trees.map(([s, off, h]) => [s, off, Math.max(.1, .017 * h)]),
  ...larches.map(([s, off]) => [s, off, .16]), ...limes.map(([s, off]) => [s, off, .22]), ...appleTrees.map(([s, off]) => [s, off, .11]), [triple[0], triple[1], .24],
]
export function yubileynayaObstacles() {
  const list = []
  for (const [s, off] of appleTrees) list.push({ ring: street.box(s, off, .2, .2) })
  const [s, off, r, height] = hatch
  list.push({ ring: Array.from({ length: 10 }, (_, i) => spot(s + r * Math.cos(i * Math.PI / 5), off + r * Math.sin(i * Math.PI / 5)).slice(0, 2)), height })
  for (const path of fence) for (let i = 1; i < path.length; i++) {
    const [a, b] = [spot(...path[i - 1]), spot(...path[i])], l = Math.hypot(b[0] - a[0], b[1] - a[1])
    const u = (b[1] - a[1]) / l * .05, v = (a[0] - b[0]) / l * .05
    list.push({ ring: [[a[0] + u, a[1] + v], [b[0] + u, b[1] + v], [b[0] - u, b[1] - v], [a[0] - u, a[1] - v]], height: fenceHigh })
  }
  return list
}
