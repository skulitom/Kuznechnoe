// Zaozyornaya Street: the dirt lane below the hill, the northern lane past the Milka farm, and the
// farmsteads by the lake further south. No street view car has driven any of them. The three mouths
// on the highway follow the views of May 2025, with positions from bearings in one or two of them:
// the leaning willow, the concrete pole with the meter box, the two timber poles, the mint house in
// the meadow and the sign with the town's name. The plots follow a satellite view read in December
// 2026: places, sizes and roof colours, good to two or three metres. Walls, windows, porches,
// heights and the kinds of trees on the plots are estimates, because trees hide them from the road.
import { site } from './allotmentPlan.js'
import { crossSection, roadSections, sampler } from './paving.js'
import { streetLine } from './streetLine.js'
import { bySquares, covers, patch, strips } from './patches.js'

const { min, max, hypot, round, ceil, PI } = Math

export const zaozyornayaName = 'Заозёрная улица'
// The same lines as in the map, so that this module needs no map data.
export const lane = [
  [313.5, 1023.1], [332.1, 1041.4], [340.4, 1048], [359.1, 1058.5], [366.1, 1065.6], [374, 1073.7], [390.9, 1094.5], [396.8, 1115.2],
  [395.8, 1128.7], [396.1, 1144.7], [401.7, 1167.7], [430.6, 1219.8], [447.5, 1261.7], [451.6, 1274.6], [453, 1279], [463, 1336.6],
  [468.1, 1356.9], [468.7, 1365], [470.1, 1373], [468.3, 1379.9], [450.9, 1397.8], [431.1, 1408.1], [405.4, 1409.5], [387.1, 1412.3],
]
export const northLane = [
  [315.8, 1014], [304.7, 1002.7], [300.6, 995.7], [292.4, 950.4], [272.2, 857.9], [269.8, 831.5], [262.1, 782], [239.9, 770.1], [231.6, 747.4],
]
export const southLane = [
  [432.3, 1799.3], [454.4, 1811.5], [471.1, 1837], [486.6, 1850.4], [510, 1875.1], [520.8, 1890.6], [532.9, 1916.6], [540.9, 1927.3],
  [546.1, 1934.5], [561.1, 1936.7], [576.1, 1940.7], [588.1, 1946.9], [599.5, 1957.3], [619.3, 1986.6], [626.9, 1996.2], [637.3, 2004.8],
  [656.2, 2015.3], [666.4, 2018.3], [672.6, 2024.7], [692, 2029.7], [721.1, 2035.9], [731.7, 2034.5], [743.4, 2022.9], [754.6, 2016.6],
]
// The drive to the big house, which goes on as a trodden line, and the gravel to the long house.
export const farDrive = [
  [599.4, 1175.5], [523.3, 1144.8], [491.6, 1134], [483, 1126.9], [478.7, 1120.9], [476.5, 1116.7], [472.5, 1116], [424.9, 1121], [408.2, 1119.1], [396.8, 1115.2],
]
export const longDrive = [[451.6, 1274.6], [462.4, 1277.8], [489, 1270.6], [529.5, 1246.3]]
export const laneWidth = 5
export const { length: laneLength, spot, along } = streetLine(lane)
const north = streetLine(northLane), south = streetLine(southLane)
export const lanes = [{ line: lane, ...streetLine(lane) }, { line: northLane, ...north }, { line: southLane, ...south }]

// ----- The ground -----
// The survey still holds the tops of the pines beside the lane. In the views of 2025 the ground
// at both southern mouths is level with the highway and then falls a little. The rest of the lane
// keeps its surveyed level, and the wood beside it now climbs from there as a hillside does, not
// as a wall. Metres along the lane and height above the sea.
const laneLevels = [[362, 30.9], [391, 32.6], [400, 33], [407, 33.4], [432, 35], [454, 36.8], [470, 38], [482, 38.8], [498, 39.4]]
const southLevels = [[0, 35.2], [25, 34.3], [56, 33.5], [76, 32.9], [110, 31.2], [129, 29.2], [158, 26.2], [171, 25], [180, 23.4]]
const highway = [
  [[372, 950.4], [346.5, 976.3], [329.9, 996.6], [315.8, 1014], [313.5, 1023.1], [309.9, 1034.6], [306.5, 1046.8], [301.6, 1064.7], [299.4, 1136.4], [301.8, 1193.1], [313.1, 1255.7],
    [336.3, 1314], [377, 1391.3], [387.1, 1412.3], [394.5, 1428.3], [400.1, 1444.3], [410.8, 1476.1], [416.9, 1501.5]],
  [[436.8, 1667.3], [439.5, 1706], [438.6, 1735.9], [432.3, 1799.3], [426.1, 1868.6], [420.7, 1905]],
]
const between = (table, s) => {
  if (s <= table[0][0]) return table[0][1]
  for (let i = 1; i < table.length; i++) if (s <= table[i][0]) {
    const [a, h] = table[i - 1], [b, k] = table[i]
    return h + (k - h) * (s - a) / (b - a)
  }
  return table.at(-1)[1]
}
// How high the ground may stand at a distance from the edge of the lane.
export const hillside = d => .15 + .04 * d + .0022 * d * d
export function gradeZaozyornaya(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), survey = sampler(raw.slice())
  // The survey along the lane, smoothed over about twenty metres.
  const levels = (street, fixed, from, to) => {
    const table = []
    for (let s = 0; s <= street.length; s += 8) {
      if (s > from && s < to) { table.push([s, between(fixed, s)]); continue }
      let sum = 0
      for (const k of [-10, -5, 0, 5, 10]) sum += survey(...street.spot(max(0, min(street.length, s + k))).slice(0, 2))
      table.push([s, sum / 5])
    }
    return table
  }
  const parts = [
    { street: lanes[0], table: levels(lanes[0], laneLevels, 362, Infinity), box: [300, 545, 1024, 1480], road: streetLine(highway[0]), mouth: s => s > 362 },
    { street: lanes[2], table: levels(lanes[2], southLevels, -1, 180), box: [426, 620, 1730, 1945], road: streetLine(highway[1]), mouth: s => s < 180 },
  ]
  const smooth = t => { const k = max(0, min(1, t)); return k * k * (3 - 2 * k) }
  for (const { street, table, box: [x0, x1, z0, z1], road, mouth } of parts) {
    const crown = levels(road, null, 0, 0)
    for (let z = ceil(z0 / grid) * grid; z <= z1; z += grid) for (let x = ceil(x0 / grid) * grid; x <= x1; x += grid) {
      const [s, off] = street.along(x, z), d = max(0, Math.abs(off) - 3)
      if (d > 80) continue
      // The lanes leave the highway on its left side. Nothing changes on the road or across it.
      const [t, side] = road.along(x, z), away = -side
      if (away < 4) continue
      let cap = between(table, max(0, min(street.length, s))) + hillside(d), share = 1
      // At the southern mouths the crowns also stand right beside the road, so the verge takes its level.
      if (mouth(s)) cap += (between(crown, max(0, min(road.length, t))) + .1 - cap) * (1 - smooth((away - 4) / 14))
      else share = smooth((away - 5) / 9)
      const i = round(((z + 2800) * n + x + 2800) / grid), h = raw[i] / 100
      if (h > cap) raw[i] = round(100 * (h + share * (cap - h)))
    }
  }
}

// ----- The highway -----
// In the views of 2025 no lamp stands between the level crossing and the lake. The road runs in a
// corridor of young birch, alder and flowering bird cherry, with shoulders of red gravel.
const centre = [[555.7, 843.8], [533, 855.2], [518.7, 862.5], [462.1, 891.8], [429.9, 908.4], [400.1, 926.9], ...highway[0].slice(0, 12)]
export const corridor = streetLine(centre)
// The forest track by the railway has none either.
export const unlit = (x, z) => (z > 868 && x < 512) || z > 1000 || (x > 190 && x < 240 && z > 745)
// Carry both worn strips round every surveyed bend, including the short one between the two mouths.
function shoulder(side, from, to, width = 1.9) {
  const bends = centre.filter(p => { const [s] = corridor.along(...p); return s > from && s < to })
  const offset = 3.55 + width / 2
  const sections = roadSections([corridor.spot(from), ...bends, corridor.spot(to)], offset)
  return { side, width, points: sections.map(p => crossSection(p, side * offset)) }
}
// A tall tree in the survey leaves only a single tread between its roots and the asphalt.
const [trunk] = corridor.along(348.7, 981.7)
export const shoulders = [
  shoulder(-1, 46, trunk - 1.6), shoulder(-1, trunk - 1.6, trunk + 1.6, 1.05), shoulder(-1, trunk + 1.6, corridor.length - 60),
  shoulder(1, 46, corridor.length - 60),
]
// [x, z, height, kind]
export const corridorTrees = []
{
  const wave = i => { const v = Math.sin(i * 91.7 + 3.1) * 7919; return v - Math.floor(v) }
  let i = 0
  for (const side of [-1, 1]) for (let s = 52; s < corridor.length - 76; s += 2.1 + 1.6 * wave(i++)) {
    const [x, z] = corridor.spot(s, side * (6.9 + 5.4 * wave(i + 500) ** 1.4)), kind = [0, 2, 1, 2, 2, 1, 0][Math.floor(7 * wave(i + 900))]
    // Both lanes and the view over the meadow stay open.
    if (lanes.some(l => { const [t, off] = l.along(x, z); return t > 0 && t < l.length && Math.abs(off) < 4.4 }) || hypot(x - 316, z - 1014) < 17) continue
    corridorTrees.push([x, z, (kind === 2 ? 6.4 : 8.2) + 4.4 * wave(i + 1300), kind])
  }
}

// ----- Houses -----
// The wall with the porch, how far along it, width and depth of the porch, colours of the boards and
// the porch roof, height of the walls and rise of the roof, then the roof itself. `ridge` names the
// wall that the ridge runs beside, and `bays` is the number of windows in a gable.
export const mintId = 9201
export const lakeHouses = new Map([
  [554671575, [0, .52, 3.4, 1.5, 0xa0937a, 0x7c8274, 2.72, 2.3, { roof: 0x7d8875, chimneys: 1 }]],
  [554671574, [1, .36, 3.8, 1.7, 0xaab59f, 0x8297a4, 3.05, 3.1, { roof: 0x8fa2ae, chimneys: 2, ridge: 0 }]],
  [554671576, [0, .4, 2.8, 1.3, 0xb39a75, 0xb7a096, 2.42, 1.6, { roof: 0xcbb5aa, chimneys: 1, bays: 2 }]],
  [554671573, [3, .5, 2.9, 1.4, 0x92805f, 0xa9adab, 2.66, 2.5, { roof: 0xc3c7c6, chimneys: 1, ridge: 1 }]],
  [554671577, [3, .4, 3.6, 1.6, 0xc9c0ab, 0x7d8e9b, 2.8, 2, { roof: 0x8598a6, chimneys: 1, bays: 2 }]],
  [800847221, [1, .5, 2.5, 1.2, 0xb6a27d, 0x8da3b3, 2.6, 2.3, { roof: 0x91a9bb, chimneys: 1, ridge: 1, bays: 2 }]],
  [661962231, [2, .42, 3, 1.4, 0x8a7657, 0x6d5a4d, 2.7, 2, { roof: 0x7a665a, chimneys: 1, bays: 2 }]],
  [759253346, [2, .5, 2.8, 1.3, 0x8d7455, 0x74483a, 2.5, 1.9, { roof: 0x84513f, chimneys: 1, bays: 2 }]],
  [759253349, [1, .5, 2.2, 1.1, 0x7f7864, 0x74403a, 2.4, 1.9, { roof: 0x7c3d37, chimneys: 1, ridge: 0, bays: 2 }]],
  // Seen from above, but not on the map yet. The mint house with the burgundy roof also shows from the road.
  [mintId, [1, .3, 2.7, 1.4, 0x9fdfba, 0x74303a, 2.72, 3.45, { roof: 0x7c2c36, chimneys: 2, ridge: 1, bays: 2 }]],
  [9202, [0, .5, 2.6, 1.3, 0x9b815f, 0x777672, 2.6, 2.1, { roof: 0x8d8d88, chimneys: 1, ridge: 1, bays: 2 }]],
  [9203, [1, .62, 3, 1.4, 0x8f9280, 0x7d817f, 2.66, 2.5, { roof: 0x9ba1a1, chimneys: 1, ridge: 1 }]],
  [9204, [1, .36, 3.1, 1.4, 0x806d53, 0x868a88, 2.7, 2.5, { roof: 0xa4a8a7, chimneys: 1, ridge: 1 }]],
])
export const mintHouse = site(421.6, 1041, 9.4, 8.2, -.16)
export const lakeUnmapped = [
  [mintId, mintHouse.ring], [9202, site(411.4, 1142.6, 8, 7.4, -.05).ring], [9203, site(429.4, 1068, 9.6, 8.4, -.1).ring],
  [9204, site(469.4, 1185, 10, 8.4, -.05).ring],
  // The map draws this house with its wing as one outline. The wing is a building of its own below.
  [661962231, site(763.6, 1999.7, 5.4, 14.4, .212).ring],
]

// Yard buildings in the form the garden builder takes: the door is on the +v side.
const across = PI / 2, glass = { tunnel: true }
const yard = (x, z, w, d, a, eave, rise, paint, roofTint, more) => ({ ...site(x, z, w, d, a), eave, rise, paint, roofTint, tone: 1.65, ...more })
const doors = [0x6f6252, 0x5c6659, 0x7a6248, 0x66625a]
export const lakeSheds = [
  // Round the mint house: the plank shed under grey corrugated sheets, a hut behind it and the hoop
  // greenhouses in the meadow. By the lane stands a dark old shed.
  yard(409.6, 1031.6, 8.6, 5.4, -.16, 2.3, 1.7, 0x655847, 0x8b8d88), yard(425, 1026.4, 4.6, 4.2, -.16, 2.1, .8, 0x8a8576, 0xaab0ae),
  yard(366.2, 1034.6, 3.1, 5.2, -.16 + across, .82, 1.36, null, null, glass), yard(380.6, 1049.4, 3.2, 5.6, -.2 + across, .84, 1.4, null, null, glass),
  yard(370.6, 1048.4, 4.6, 6, -.36, 2.3, 1.2, 0x54493d, 0x4f4a43), yard(422.6, 1058, 2.9, 4.8, -.1 + across, .8, 1.3, null, null, glass),
  // The next plots down the lane.
  yard(413.4, 1069.2, 7.4, 6.8, .1, 2.4, 1.6, 0x9d927d, 0xc4bfb4), yard(395.4, 1078.6, 2.6, 4.6, .04 + across, .74, 1.1, null, null, glass),
  yard(448, 1053, 5.8, 8.4, -.12, 2.4, 1.6, 0x91775a, 0x9a6f52), yard(454.4, 1046.4, 4.2, 3.6, -.12, 2.06, .7, 0xb5a878, 0xd6cda9),
  yard(456.4, 1070, 3.1, 6.6, -.04 + across, .82, 1.36, null, null, glass), yard(466, 1031.6, 7.4, 5.4, .2, 2.2, 1.3, 0x5a4d41, 0x5c524a),
  // Along the drive to the big house.
  yard(405.6, 1108.6, 7.6, 6.6, -.02, 2.4, 1.9, 0x5f5042, 0x57493e), yard(421.4, 1105, 5.8, 4.8, .06, 2.2, .9, 0xa89a88, 0xd2c1b9),
  yard(449, 1110.2, 3.6, 2.6, .05, 2, .5, 0xaeaea6, 0xd5d8d6), yard(455, 1101, 2.8, 5.4, .06 + across, .78, 1.26, null, null, glass),
  yard(454.8, 1107.6, 3.8, 2.7, .04, 1.98, .5, 0x7b7466, 0x8d8f8b), yard(420.4, 1138.4, 2.8, 5, -.05, .8, 1.3, null, null, glass),
  yard(487.6, 1118.6, 7, 4.6, -.1, 2.3, 1, 0x9b7f62, 0xc9c0b4), yard(497.4, 1126.8, 5, 4, .1, 2.1, .7, 0x73695c, 0x8c908e),
  yard(480.4, 1136.4, 4.4, 3.2, .3, 2, .7, 0x8a5b49, 0xb4695a),
  // Across the lane, in the wood under the hill.
  yard(388.6, 1155.4, 5, 5.4, -1.35, 2.2, 1.2, 0xb0a48e, 0xcfc8ba), yard(475.6, 1171.4, 4.4, 3.8, 0, 2.1, .7, 0x7a7163, 0x92958f),
  yard(505.6, 1212.6, 6.6, 6.4, .3, 2.5, 1.7, 0x5e4a3b, 0x574237),
  // The long house at the end of the gravel, with the dark red barn and the baths below.
  yard(532.4, 1256, 3.9, 11.4, -.486, 2.4, 1.1, 0x6b4037, 0x6c3a37), yard(495.6, 1282, 5.4, 6.2, -.476, 2.4, 1.6, 0xa9966f, 0x8199ad),
  yard(522.6, 1263, 2.4, 4.2, -.54, .74, 1.1, null, null, glass), yard(549.8, 1263.4, 3.2, 5, -.5 + across, .82, 1.36, null, null, glass),
  yard(505.4, 1298, 6.4, 6, -.4, 2.3, 1.3, 0x725f4c, 0x8b9297), yard(464.4, 1302.6, 4.6, 10.4, -.38, 2.3, .9, 0x8f8d80, 0x94a9b8),
  yard(447, 1302.4, 2.9, 2.7, -1.5, 2, .6, 0x9b8576, 0xd0b7ab),
  // The northern lane: a grey hut on the map, a bright new one and a hoop greenhouse in the meadow.
  yard(286.2, 862.2, 5, 4.2, -.2, 2.1, .8, 0x85806f, 0x8c908c), yard(294, 867.4, 6, 8.2, -.16, 2.5, 1.2, 0xb7b4a8, 0xdadddb),
  yard(286.8, 854.6, 3, 7.4, -.22 + across, .8, 1.32, null, null, glass),
  // Under the trees by the railway. Nothing of it shows from above, so its whole look is a guess.
  yard(269.6, 694.2, 5.7, 7.2, .38, 2.4, 1.5, 0x6c5e4c, 0x7b7c74),
  // The farmsteads by the lake. The first is the wing of the long house.
  yard(756.4, 1998.3, 6, 8.2, .22 + across, 2.6, 1.8, 0x84704f, 0x6f6258), yard(728.5, 2070.6, 4.8, 3.4, .23, 2.1, .9, 0x7e7462, 0x7f9db4),
  yard(740.2, 2069.9, 4, 6.2, .17, 2.2, 1, 0x887d69, 0x8ba4b5), yard(767, 2066.6, 6.4, 7.2, .1, 2.3, 1.1, 0x8f8b7d, 0xb4bbb9),
  yard(756.6, 2058, 3.4, 3.2, .1, 2, .7, 0xa77d52, 0xd4b592), yard(684, 2037, 5, 4.8, .2, 2.2, 1, 0x7d6a55, 0xa48e7c),
].map((s, i) => ({ ...s, door: doors[i % 4], xz: [s.x, s.z], width: s.w, depth: s.d, angle: s.a, level: H => max(...s.ring.map(p => H(...p))) + .03 }))
// Small buildings of the map that the list above draws.
const smallIds = [1966310, 492646545, 759253347, 759253348]

const houseIds = new Set([...lakeHouses.keys(), ...smallIds])
export const isLakeHouse = id => houseIds.has(id)

// ----- By the mouth of the lane, from bearings in the views of May 2025 -----
export const meterPole = [324.5, 1017.1]
export const willow = { x: 326.8, z: 1027.6 }
export const grit = { x: 323.6, z: 1021.2, w: 3.6, d: 2, h: .44, a: .72 }
export const stump = [325.6, 1030.2]
// Two pale timber poles leaning together, then one across the lane and one with a brace.
export const timberPair = { pole: [315.1, 1005.7], brace: [312.2, 1002.5] }
export const farPole = [290.6, 967, 9.4]
// Then the power line of the map, which this street draws itself. Two of its points lie on the lane,
// so those poles move to its edge.
export const mappedWire = [[359, 730.8], [347.3, 757], [328.6, 789.7], [301.7, 834.8], [281.2, 883.9], [288.4, 925.3], [302.8, 986.9], [323.2, 1016.9]]
export const isLaneWire = line => line[0][0] === mappedWire[0][0] && line[0][1] === mappedWire[0][1]
export const northPoles = [
  [301.4, 972.6, 8], ...[5, 4].map(i => north.spot(north.along(...mappedWire[i])[0], 4.3).slice(0, 2)), ...mappedWire.slice(0, 4).reverse(),
]
export const cutBranches = { x: 318, z: 1001.6, w: 4, d: 1.7, a: -.9 }
// Timber poles go on along the lane. Only the wires that lead there show in the views, so where the
// poles stand and which of them carry a lamp are estimates.
export const lanePoles = [[62, -4.4], [103, -4.4], [139, 4.4], [179, 4.4], [220, 4.4], [261, 4.4], [300, 4.4], [341, 4.4], [382, 4.6], [424, 4.4], [463, 4.4]].map(([s, off]) => spot(s, off).slice(0, 2))
export const lampPoles = lanePoles.filter((_, i) => i % 2 === 1)
// The white board with the name stands 7 m from the place of the view, on the right going north.
export const nameBoard = { x: 382.6, z: 1389.9, a: -.446, wide: 1.2, high: .33 }

// The glazed frame against the plank shed, and a bare frame without glass on the lower plot.
export const glasshouses = [
  { ...site(402, 1033.6, 5.6, 2.7, -.16), eave: 1.5, rise: .7, panes: true },
  { ...site(468.4, 1054.6, 8, 5.6, .15), eave: 1.6, rise: 1, panes: false },
  { ...site(441.4, 1186.4, 5, 7.6, .1), eave: 1.5, rise: .9, panes: false },
]
// Raised beds between boards: middle, angle, length, width. The last value covers them with black film.
export const beds = [
  [391.6, 1040.4, -.16, 6.4, 1.2, true], [392, 1043, -.16, 6.4, 1.2, true], [399.4, 1046.4, -.16, 5.6, 1.1, false], [399.7, 1048.6, -.16, 5.6, 1.1, false],
  [406.8, 1050.4, -.16, 5, 1.1, true], [517.2, 1263.6, 1.05, 4.2, 1.1, false], [514.6, 1265.1, 1.05, 4.2, 1.1, false], [511.8, 1266.6, 1.05, 4.2, 1.1, false],
]
// Dug rows of potatoes south and east of the big house: middle, angle, length, rows.
export const rows = [[453.4, 1141.6, .03, 13, 9], [488, 1142.6, -.12, 11, 6], [434, 1053, -.1, 7, 4], [441, 1095.4, .03, 12, 4]]
export const woodpiles = [[409.6, 1151, -.05, 3.6, true], [443.6, 1108.6, 1.54, 3.2], [519.4, 1270.6, -.54, 3.2], [438.8, 1226, 1.05, 3], [283, 875.4, .2, 3.4]]
export const slabs = [[278.4, 820.2, -.03, 5.6, 1.5], [284.6, 820.6, -.05, 5.6, 1.5], [280.2, 822.5, .02, 5.6, 1.5]]
export const rubble = [
  [288.6, 878.6, 1.1, .5, .3], [290.2, 880, .8, .42, 1.2], [287.2, 880.4, .6, .34, 2.1], [281.4, 836.4, .9, .4, .6], [299, 836, .8, .36, 1.7],
  [436.4, 1255.4, .9, .5, .9], [435.2, 1257.4, .6, .36, 2.4], [437.8, 1257.6, .7, .4, .2],
]
// Trodden ground: the turning place by the lane, the yard of the big house and the one by the lake.
export const pads = [
  { points: [[353, 1055], [359, 1050], [365.4, 1044.6]], width: 5.2 }, { points: [[483, 1126.9], [489, 1127.2], [494.4, 1122.4]], width: 4.2 }, { points: [[483, 1126.9], [478.4, 1125]], width: 2.4 },
  { points: [[519, 1252.6], [528.4, 1247], [534, 1243.6]], width: 6.2 }, { points: [north.spot(184.5).slice(0, 2), [260, 838.2], [254, 837.8]], width: 3.2 },
]
export const track = [[365.4, 1044.6], [376, 1042], [392, 1037.6], [404, 1037.4], [414, 1036.4]]

// Fences: both ends, colour, wire or boards, height.
export const lakeFences = [
  [361.6, 1041.4, 372, 1039.6, 0x7a7262, true, 1.2], [386, 1025.6, 414, 1021.2, 0x74695a, false, 1.24], [430, 1024, 433.6, 1046, 0x74695a, false, 1.2],
  [398.8, 1100.6, 424, 1100.2, 0x5f5648, false, 1.44], [424, 1100.2, 452, 1097.4, 0x5f5648, false, 1.44], [401, 1101.6, 401.2, 1111.6, 0x665b4b, false, 1.4],
  [402.8, 1123.6, 424, 1125.2, 0x7d7462, false, 1.14], [424, 1125.2, 424, 1152, 0x67695e, true, 1.2], [401.6, 1153.6, 424, 1152, 0x67695e, true, 1.2],
  [420.6, 1190.6, 433.4, 1186.8, 0x6f6656, false, 1.3], [433.4, 1186.8, 430.6, 1171.4, 0x726757, false, 1.3],
  [485.6, 1275.4, 526.4, 1252.8, 0x4d453b, false, 1.52], [485.6, 1275.4, 496.6, 1297, 0x5b5347, false, 1.36], [511.6, 1289.6, 539, 1275.4, 0x67695e, true, 1.2],
  [282, 849, 300.3, 852.6, 0x67695e, true, 1.2], [300.3, 852.6, 301.6, 872.6, 0x67695e, true, 1.2],
]
// Rows of bushes that show as dark lines from above: ends, height and width.
export const hedges = [
  [[400, 1098.4], [452, 1095], 1.6, 1.3], [[489, 1254], [512.6, 1243], 1.5, 1.2], [[510.6, 1288.6], [538.4, 1274], 1.7, 1.3], [[382, 1022], [440, 1017], 2.2, 2.4],
  [[425, 1128], [425.4, 1150], 1.4, 1.2], [[462, 1148.4], [500, 1144], 1.5, 1.4],
]

// [x, z, height, kind]. 0 and 1 are birches, 2 is alder, willow, bird cherry or apple, 3 is aspen.
export const plotTrees = [
  // The clump of bird cherry behind the pole, and the thicket on the hill side of the lane.
  [329.6, 1019.4, 6.2, 2], [332.4, 1022.6, 7.2, 2], [319.2, 1036.4, 8.8, 2], [317.4, 1040.4, 9.4, 2], [322.8, 1037.4, 8, 2], [335.8, 1026.4, 6.6, 2], [331.2, 1025.4, 7.8, 1], [338.4, 1031, 7.4, 2], [342.6, 1036.4, 6.8, 2], [337, 1021.4, 5.4, 2], [345.6, 1040.4, 7.6, 1],
  [349.6, 1046.2, 6.4, 2], [321.4, 1040.2, 9.4, 1], [325.6, 1045.4, 11.2, 0], [330.8, 1050.4, 8.6, 2], [337.4, 1056.2, 10.4, 1], [344.4, 1060.4, 9.2, 2], [318.4, 1046.6, 8.8, 2],
  // Rounded willows and apple trees in the meadow. The view from the road to the house stays open.
  [377.6, 1016.4, 8.6, 2], [382.4, 1012.8, 7.8, 2], [386.4, 1018, 8.2, 2], [398, 1021.6, 5.6, 2], [354.6, 1009.8, 6.8, 2], [349.4, 1004.6, 7.6, 2], [343.4, 1000.4, 6.6, 1], [362.4, 1003.4, 7.2, 2], [370.4, 1005.6, 6.4, 1],
  [430.8, 1050.4, 4.6, 2], [437.4, 1043.2, 4.2, 2], [436, 1034.6, 4.8, 2], [403.4, 1055.8, 4.4, 2], [394.4, 1054.6, 4, 2], [387.4, 1061.4, 5.4, 2], [381.6, 1064.4, 6.2, 1], [442.4, 1066.4, 5.6, 2], [438.6, 1076.4, 6.8, 2],
  [420.6, 1078.4, 5.2, 2], [406.6, 1082, 6.6, 1], [458.6, 1060.6, 5.2, 2], [474.4, 1042.4, 6.6, 2], [455.4, 1035.4, 6.2, 1],
  // Round the houses by the drive.
  [427.4, 1098.2, 6.6, 2], [444.4, 1100.8, 5.4, 2], [426.4, 1116.2, 4.8, 2], [446.6, 1115, 5, 2], [413.4, 1123, 5, 2], [419.4, 1130, 5.6, 2], [402.6, 1148.4, 6, 2], [417.8, 1149.4, 4.6, 2],
  [456.6, 1127.6, 4.6, 2], [476.4, 1145.6, 8.2, 2], [470.8, 1147.4, 8.8, 0], [505.6, 1118.4, 7.4, 1], [503.4, 1132.6, 8.4, 2], [499.4, 1112.4, 7.8, 0],
  [428.6, 1171.2, 6.8, 2], [431.4, 1183.4, 7.2, 1], [404.2, 1184.8, 5.6, 2], [457.6, 1177.6, 6.4, 2], [461.4, 1194.6, 7.6, 1], [480.6, 1192, 6.2, 2], [483.4, 1178.6, 7.2, 2],
  // The long house: two dark spreading trees behind it and a clump by the drive.
  [535.6, 1226.6, 12.4, 2], [540.4, 1222.4, 11.6, 2], [519.6, 1232.4, 9.4, 2], [524.4, 1228.8, 8.8, 1], [514.4, 1236.8, 7.2, 2], [559.4, 1282.6, 11.4, 2], [554.6, 1287, 10.2, 2], [517.4, 1281.2, 5.8, 2], [524.4, 1284.2, 7.4, 1],
  [493.6, 1289.4, 5.4, 2], [561.8, 1243.4, 8.2, 1], [563.6, 1256.6, 7.4, 2],
  // The young birches, the hazel and the bird cherry at the start of the northern lane.
  [296, 1004.4, 9.2, 0], [292.4, 1000.6, 8.4, 0], [298.4, 1009.4, 5.2, 2], [286.8, 996.4, 7.6, 1], [289.4, 984.4, 5.8, 2], [284.2, 978.4, 6.4, 2], [281.2, 988.2, 9.6, 1],
  [322.4, 992.4, 6.2, 2], [318.2, 988.6, 6.8, 2], [325.8, 986.2, 7.2, 2], [313.4, 984.2, 5.6, 2], [330.6, 980.4, 6.8, 2], [309.8, 978.6, 6.4, 1], [321.2, 978.4, 7.6, 2], [336.8, 972.4, 7.2, 2],
  // Lone trees and bushes in the open field below the lane.
  [306.4, 893.4, 5.4, 2], [331.6, 868.4, 6.2, 2], [352.4, 846.4, 5.8, 1], [349.8, 893.6, 6.6, 2], [371.4, 872.6, 7.4, 2], [316.4, 925.4, 6.4, 1],
  // By the lake.
  [748.4, 2012.6, 7.4, 2], [776.4, 2008.4, 6.6, 2], [752.6, 2042.4, 9.6, 2], [757.4, 2046.2, 9, 2], [779.6, 2019.4, 9.8, 2], [784.4, 2023.6, 9.2, 2], [741.6, 2052.6, 5.6, 2], [721.4, 2059.6, 6.8, 1], [777.8, 2052.4, 8.2, 2], [781.4, 2064.4, 9.4, 1],
]

const homes = [...lakeUnmapped.map(([, ring]) => ring), site(435.3, 1109.2, 11, 8.4, -.04).ring, site(468.6, 1124.7, 11.2, 11.2, -.16).ring, site(406.8, 1130, 9.8, 5.6, -.05).ring,
  site(419.6, 1177.9, 9.5, 9.3, -.29).ring, site(545.1, 1248.7, 7.6, 13.9, -.486).ring, site(501.8, 1278.9, 7.2, 7.2, -.476).ring, site(765.9, 2029.5, 11.5, 6.1, .724).ring, site(750.8, 2067.6, 6, 7.2, .18).ring]
const homeRooms = homes.map(ring => {
  const [a, , c] = ring, w = hypot(ring[0][0] - ring[1][0], ring[0][1] - ring[1][1]), d = hypot(ring[1][0] - c[0], ring[1][1] - c[1])
  return [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, .5 * hypot(w, d)]
})
const onTrack = strips([{ points: track, reach: 1 }, ...pads.map(({ points, width }) => ({ points, reach: width / 2 - .1 }))])
// Houses with their porches, sheds, beds, frames and trodden ground, where no grass or bush may stand.
const onFloor = bySquares((x, z, margin) =>
  hypot(x - 324, z - 1021.3) < 2.6 + margin || onTrack(x, z, margin) || homeRooms.some(([a, b, r]) => hypot(x - a, z - b) < r + .4 + margin) || lakeSheds.some(s => s.contains(x, z, .3 + margin)) ||
    glasshouses.some(s => s.contains(x, z, .3 + margin)) || beds.some(([a, b, turn, long, wide]) => {
      const c = Math.cos(turn), s = Math.sin(turn), u = (x - a) * c + (z - b) * s, v = (z - b) * c - (x - a) * s
      return Math.abs(u) < long / 2 + .1 + margin && Math.abs(v) < wide / 2 + .1 + margin
    }))
export function onLakeFloor(x, z, margin = 0) {
  if (!(x > 250 && x < 570 && z > 680 && z < 1320) && !(x > 675 && x < 790 && z > 1985 && z < 2080)) return false
  return onFloor(x, z, margin)
}

// Garden plots and open meadow, where the only trees are the ones listed above.
const open = [
  [[315, 1009], [331, 1000], [345, 988], [380, 1000], [440, 1008], [482, 1024], [484, 1074], [440, 1086], [398, 1088], [378, 1070], [352, 1050], [330, 1034], [317, 1024]],
  [[396, 1092], [462, 1090], [512, 1104], [512, 1138], [484, 1150], [440, 1152], [402, 1156], [397, 1130]],
  [[405, 1168], [434, 1166], [480, 1158], [486, 1196], [436, 1198], [412, 1192]],
  [[440, 1150], [466, 1152], [470, 1178], [444, 1176]], [[489, 1216], [530, 1216], [556, 1228], [568, 1256], [548, 1284], [520, 1292], [500, 1304], [488, 1280], [462, 1284], [462, 1270], [505, 1246]],
  [[456, 1294], [470, 1294], [472, 1312], [458, 1312]], [[274, 838], [302, 824], [418, 768], [424, 870], [378, 922], [336, 962], [302, 966], [296, 930], [284, 880]],
  [[284, 1000], [300, 976], [316, 984], [312, 1004], [300, 1012]], [[742, 1984], [778, 1984], [792, 2010], [778, 2040], [776, 2076], [720, 2078], [712, 2044], [736, 2030]],
].map(ring => patch([0, ring]))
export function onLakePlots(x, z) {
  if (!(x > 272 && x < 570 && z > 766 && z < 1314) && !(x > 710 && x < 794 && z > 1982 && z < 2080)) return false
  return open.some(p => covers(p, x, z))
}

const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export const lakeThings = [
  ...lakeSheds.map(({ ring }) => ring), ...glasshouses.map(({ ring }) => ring), ...lakeUnmapped.map(([, ring]) => ring),
  square(willow.x, willow.z, .55), { ring: square(...stump, .15), height: .36 },
  site(nameBoard.x, nameBoard.z, nameBoard.wide, .12, nameBoard.a).ring,
  ...woodpiles.map(([x, z, a, w]) => site(x, z, w, .8, a).ring),
]
