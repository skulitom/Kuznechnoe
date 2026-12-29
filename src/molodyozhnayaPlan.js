// Molodyozhnaya Street from the dirt road by No. 8 up to the school, from eight street views of
// 29 August 2019. Positions are [s, off]: metres along the mapped centre line from its south
// end, and metres to its right (east) when walking to the school. They come from bearings in
// one to three views and are good to about a metre. The ground west of the street was checked
// against the view of July 2022, because the camera of 2019 was tilted there. Heights of trees,
// the depth of the hedges and the bars on the sports ground are estimates.
import { covers, patch as bounded } from './patches.js'
import { toLine } from './highway.js'
import { mix } from './lineGeometry.js'
import { run, streetLine, turnIn, turnOut } from './streetLine.js'

export const molodyozhnaya = 'Молодёжная улица'
export const roadWidth = 6.1
export const half = roadWidth / 2
// The same line as in the map, so that this module needs no map data.
export const route = [
  [964.7, -176.7], [977.8, -210.3], [981.3, -219.4], [998.3, -265.4], [1014.3, -307.2], [1022.2, -327.8],
  [1026.2, -340.1], [1026.9, -342.4], [1029.1, -348.2], [1039, -373.7], [1045.2, -389.6], [1047.4, -395.3],
]
const street = streetLine(route)
export const { length: streetLength, spot, along, beside } = street
const line = (points) => points.map(([s, off]) => spot(s, off).slice(0, 2))

// Broken dirt until Yubileynaya, asphalt from there.
export const asphaltFrom = 43.4
export const puddles = [[7.4, -.9, 1.3, .55], [16.2, 1.1, 1.7, .62], [23.1, .5, .8, .5], [27.5, -1.2, 2, .6], [35.8, .8, 1.2, .5], [40.6, -1.1, .9, .5]]

const edge = half + .1
// Kerbs turn into the drives. The apron of the sports ground and the drives stay open.
export const kerbs = [
  [[57.6, -4.95], [54.6, -4.28], [53, -3.92], [52.6, -3.65], [53.1, -3.37], [54.8, -3.2], ...run(57, 124, -edge), [126.4, -3.4], [128, -4.2], [129, -5.4]],
  [[140.6, -5.2], [141.2, -4], [142.6, -3.3], ...run(145, 168, -edge), [170.4, -3.5], [172, -4.6], [172.9, -6.6]],
  [[184.4, -6.8], [184.9, -4.9], [186, -3.6], ...run(188, 222, -edge), [225, -3.5], [227.7, -4.4]],
  [[48.6, 6], [49.3, 4.9], [50.4, 3.9], [51.6, 3.35], ...run(53.2, 89, edge), [91, 3.5], [91.9, 4.6], [92.2, 6]],
  [[98.3, 6], [98.6, 4.5], [99.6, 3.55], ...run(102, 133.2, edge), [135.1, 3.55], [136.2, 4.6], [136.6, 6.2]],
  [[142.9, 6.2], [143.2, 4.7], [144.2, 3.6], ...run(146.4, 173, edge), [175.6, 3.2]],
  [[185.4, 6.6], [185.6, 5.1], [186.3, 4.1], [187.3, 3.45], ...run(188.6, 222, edge), [225.7, 3.2], [227.3, 3.5], [228.7, 4.5]],
]
// The school drive on the west side is asphalt between its kerbs, the drives across from it are dirt.
export const schoolMouth = [turnOut(kerbs[1]), turnIn(kerbs[2])]
// The gravel in front of the sports ground widens to the kerbs in the same way.
export const gravelMouth = [turnOut(kerbs[0]), turnIn(kerbs[1])]
export const dirtMouths = [[turnIn(kerbs[4]), turnOut(kerbs[3])], [turnIn(kerbs[5]), turnOut(kerbs[4])]]
// Asphalt between the kerb of Pionerskaya and its lane.
const bend = turnIn(kerbs[6])
export const corner = [bend, bend.map(([, off]) => [183, off])]
// Where no kerb stands between them, the street runs into the yard of the bathhouse and the pavement.
export const flush = [[asphaltFrom, 52.8, -1], [52.2, 48.6, 1], [181.4, 175.4, 1]]
  .map(([a, b, side]) => [a, b].map((s) => [[s, 2.9 * side], [s, 3.65 * side]]))

// Asphalt pavement along the houses, open at the dirt drives, and behind the railing on
// the side of the school.
export const pavements = [
  { from: 48.6, to: 91.2, off: 4.05, wide: 1.65 },
  { from: 99.4, to: 135.4, off: 4.05, wide: 1.65 },
  { from: 143.4, to: 181.2, off: 4.05, wide: 1.65 },
  { from: 185.6, to: 227.6, off: -4.3, wide: 1.5 },
]
// Galvanised panels between the kerb and the pavement.
export const railings = [
  { from: 109.6, to: 117.6, off: 3.4 }, { from: 119, to: 131, off: 3.4 }, { from: 144.8, to: 174.8, off: 3.4 },
  { from: 186.6, to: 222.6, off: -3.5 },
]
export const railPanel = 2, railHigh = 1.02
export const zebras = [{ s: 179, long: 3.6 }, { s: 225.2, long: 3.6 }]
export const bump = { s: 162.2, wide: 5.4, deep: .9, high: .058 }

// Dark timber on whitewashed stubs, east of the road. The third one leans.
export const lamps = [[61.4, 5.15, .012], [89.1, 5.2, -.01], [130, 5.15, .07], [173.7, 6.7, -.012]]

// The way each sign faces, then its plates with their heights and widths. The two round signs
// were seen from behind only, so what they say is an estimate.
export const signs = [
  { s: 40.2, off: 4.4, faces: 'south', top: 2.6, plates: [['yield', 2.28, .9]] },
  { s: 52.8, off: 5.2, faces: 'south', top: 3, plates: [['noTrucks', 2.62, .7]] },
  { s: 59.3, off: -6.5, faces: 'north', top: 3.3, plates: [['priority', 2.96, .86], ['junction', 2.16, .74]] },
  { s: 68.6, off: 5.15, faces: 'south', top: 3.1, plates: [['children', 2.62, .92]] },
  { s: 106.1, off: 6.2, faces: 'south', top: 3.3, plates: [['advance', 2.98, .9], ['near150', 2.36, .72]] },
  { s: 109.2, off: -4.7, faces: 'north', top: 4.4, plates: [['advance', 4.06, .9], ['left', 3.46, .74], ['children', 2.84, .92], ['left', 2.18, .74]] },
  { s: 122.4, off: 5.2, faces: 'south', top: 3.96, plates: [['children', 3.48, .9], ['forty', 2.62, .66]] },
  { s: 160.5, off: -5.3, faces: 'north', top: 2.95, plates: [['cushion', 2.6, .72]] },
  { s: 163.4, off: 5.3, faces: 'south', top: 2.95, plates: [['cushion', 2.6, .72]] },
  { s: 169, off: 5.6, faces: 'south', top: 3.1, plates: [['forty', 2.74, .66], ['near150', 2.18, .64]] },
  { s: 175.8, off: 5.3, faces: 'south', top: 3.28, paired: true, plates: [['brightCrossing', 2.8, .98]] },
  { s: 185.2, off: -5.5, faces: 'north', top: 3.28, paired: true, plates: [['brightCrossing', 2.8, .98]] },
  { s: 180.5, off: -7.1, faces: 'east', top: 2.8, plates: [['closed', 2.46, .66]] },
  { s: 188.3, off: -5.6, faces: 'north', top: 3.1, plates: [['forty', 2.74, .66], ['near150', 2.18, .64]] },
  { s: 223.2, off: -5.5, faces: 'north', top: 3.2, paired: true, plates: [['crossing', 2.86, .72]] },
  { s: 224.8, off: 6, faces: 'south', top: 3.2, paired: true, plates: [['crossing', 2.86, .72]] },
]

// Poplars cut back to a few stubs behind the hedge: [s, off, height, thickness]. The big one by
// the corner and the leafy one next to it have whitewashed feet.
export const topped = [
  [62.8, -7.8, 8.6, .33, true], [69.2, -7.2, 8.2, .24], [71.4, -7.6, 7.7, .22], [73.6, -7, 8.4, .25], [76.4, -7.7, 7.6, .21], [80.8, -7.1, 8, .24],
]
// Trees from the views, drawn with the others of the school lane: the leafy poplar next to the
// topped one, maples by Nos. 3 and 5, and two birches before the crossing.
export const besideStreet = [[67.6, -9.4, 15.6, 3, 1.3], [161.4, 6.9, 7.6, 2, .5], [103, 6.7, 4.6, 2, .3], [152.5, -10.7, 13.8, 0, 1.6], [155.8, -7, 14.6, 1, 1.9]]
export const streetTrees = besideStreet.map(([s, off, ...rest]) => [...spot(s, off).slice(0, 2), ...rest])
// Tall poplars along the school fence: [s, off, height, kind].
export const poplars = [[183.8, -10.1, 17.4, 3], [200.5, -11.4, 18.8, 3], [205.9, -11.7, 17.9, 3]]
// Birch, aspen and willow have closed the verge between the meadow and the crossing.
export const thicket = []
{
  let seed = 29081961
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let s = 149.4; s < 170; s += 2 + 1.1 * rand())
    for (const off of [-7.6, -11.4]) {
      const t = s + 1.6 * (rand() - .5), o = off - 2 * rand()
      if (besideStreet.every(([a, b]) => Math.hypot(a - t, b - o) > 1.5)) thicket.push([t, o, (off < -10 ? 9.4 : 6.8) + 3.2 * rand(), Math.floor(4 * rand())])
    }
}
export const willow = { s: 90.6, off: 7, radius: 1.9, high: 5 }

// Hedges beside the pavementless west side: alder and bird cherry by No. 6, then dog rose.
export const hedge = { from: 65, to: 91.4, off: -6.4, deep: 1.6, high: 4.2 }
export const roses = { from: 95.4, to: 127, off: -5.1, deep: 2.1, high: 2.5 }
// Feet have worn a way through the gap between them to the sports ground.
export const gapPath = line([[92.6, -3], [93.5, -5.4], [95, -8.6], [96.6, -11.4]])

// The old sports ground, its gravel apron, and the last of the asphalt laid across that.
export const playground = [[989.4, -267.5], [999.3, -292.4], [976.6, -301.4], [966.6, -276.6]]
const side = (i, t) => { const a = playground[i], b = playground[(i + 1) % 4]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
export const apron = [spot(134.8, -2.6).slice(0, 2), spot(134.8, -5.4).slice(0, 2), [1002.6, -301.2], [995.6, -299.6], [989.4, -298.2]]
export const patch = [[1004.4, -302.4], [1002, -306], [994, -303], [996.9, -299.7]]
// Dark mesh three metres high, with a way in from the apron and another from the street.
export const mesh = [[side(0, .13), side(0, 1), side(1, .24)], [side(1, .4), side(1, 1)], [side(3, 0), side(3, .93)]]
export const slats = [side(2, 0), side(2, 1)]
export const meshHigh = 2.9
// Pull-up bars, a swing frame and a concrete bin: [x, z, turn].
export const bars = [979.6, -293.6, 1.19], swing = [975.4, -284.4, 1.19], bin = [989.2, -294.4]
export const pullBars = {
  at: bars.slice(0, 2), angle: bars[2],
  rails: [{ from: -1.9, to: 0, height: 2.3 }, { from: 0, to: 1.9, height: 1.95 }],
}

// The open meadow rises to old granite and the garden plots at the edge of the wood.
export const meadow = [
  [1012.4, -341.6], [1002, -344.4], [978, -351.8], [947, -362], [940.5, -344], [940.5, -316], [945, -308], [976, -303.4], [992, -305], [1001, -308.6], [1009, -311.6], [1013, -322],
]
// The far end of the smaller tread is inside the first plot. Estimate
// a break in the boards two bays from the corner, beyond the granite.
const top = [943.6, -291.8], cornerPost = [940.2, -300.4]
const opening = [mix(top, cornerPost, 8 / 12), mix(top, cornerPost, 10 / 12)]
export const plotFences = [[top, opening[0]], [opening[1], cornerPost, [928.8, -304]]]
export const trails = [
  [[1002.6, -305.8], [992, -306.4], [980, -305], [968, -304.6], [955.4, -305.8], [947.4, -308.6], [940.6, -313.8], [935.8, -321.4], [934.2, -331.6]],
  [[955.4, -305.8], [953.5, -304.9], [952.5, -303.6], [951.1, -302.2], [950.2, -300.9], [949, -300.3],
    [946.5, -300.1], [943.9, -299.4], [942.4, -298.8], mix(...opening, .5), [939.4, -298.3], [935, -300.4], [932.6, -300.8]],
]
export const trailWidths = [.9, .7]
// Signed distance to the edge of the nearest worn strip, including
// the part beyond the meadow where the short arm enters the garden.
export function trailEdge(x, z) {
  if (x < 930 || x > 1005 || z < -334 || z > -296) return Infinity
  return Math.min(toLine(trails[0], x, z) - trailWidths[0] / 2, toLine(trails[1], x, z) - trailWidths[1] / 2)
}
// Flat grey granite beside the trail: [x, z, width, height, turn, tint].
export const rocks = [
  [945.6, -303.6, 4.2, 1.1, .5, 0xa39d94], [941.8, -301.8, 3.1, .9, 1.4, 0x989289], [949, -302.1, 2.2, .7, 2.4, 0xada69b], [938.4, -304.6, 2.6, .8, .2, 0x9b958c],
  [951.2, -304.4, 1.3, .5, .9, 0xa39d94], [957, -309.6, 1.1, .45, 1.9, 0x928c84],
]
export const meadowTrees = [
  [948.6, -333, 18.6, 1], [945.8, -329.4, 16.2, 3], [951.4, -336.8, 15.4, 3], [944.6, -338.2, 14, 1], [953.2, -322.4, 14.8, 3], [957.4, -319.2, 10.6, 3],
  [948.2, -319.8, 13.2, 0], [961.8, -317.4, 6.8, 3], [955.4, -326.4, 9.2, 2], [943, -322.4, 15.6, -4], [951.8, -329, 12.4, 2],
]
// A greenhouse and a plank fence in the first garden: [x, z, turn].
export const greenhouse = [934.4, -293, .37]

// Green gates across the school drive, shut in 2019, with a wicket that stands open.
export const gate = [[1015.7, -342.8], [1017, -346.6]]
export const wicket = [[1017, -346.6], [1017.4, -347.7]]
// The open wicket is on the lawn side of the four metre drive. Follow
// the walked line from the paved forecourt back onto the drive inside.
export const wicketPath = [
  spot(178, -6.1).slice(0, 2), [1019.4, -346.4],
  [(wicket[0][0] + wicket[1][0]) / 2, (wicket[0][1] + wicket[1][1]) / 2],
  [1014, -349], [1011.2, -349.3], [1009, -348],
]
export const gateHigh = 2.05
export const schoolFence = [
  [[1017.4, -347.7], [1018.2, -351.2], [1021.1, -362.4], [1022.1, -368.7], [1023.6, -377.4], [1024.6, -384.9]],
  [[1015.7, -342.8], [1015.3, -341.6], [1002, -346.1], [992, -349.2], [977.2, -353], [968, -356.1], [929.4, -369.6], [908, -376.6]],
]
export const fenceHigh = 1.95
// One more lamp lights the drive beside the annexe.
export const driveLamp = [1000.8, -352.6, 2.8]

const inside = covers, area = ring => bounded([0, ring])
const mead = area(meadow), sports = area(playground)
export const onMeadow = (x, z) => x > 940 && x < 1013 && z > -362 && z < -303 && inside(mead, x, z)
const near = (x, z) => x > 930 && x < 1056 && z > -396 && z < -172
const court = area([[991.6, -264.8], [1001.8, -293], [976, -303.4], [964, -275.2]])
const yard = area([[1017, -348.5], [1022, -368], [1024.6, -384.4], [986, -397.2], [981, -372], [984.6, -354.4], [1002, -349.4]])
const forecourt = area([...schoolMouth[0], ...[...schoolMouth[1]].reverse()].map(([s, off]) => spot(s, off).slice(0, 2)))
const paved = area([[1011.4, -307.6], [1009.2, -295.4], [1004, -293.6], [994.4, -292.4], [986.4, -297.4], [992, -304], [1002, -306.6]])

// Everything that stands beside the street is placed here, so the surveyed crowns are left out.
export function onStreet(x, z) {
  if (!near(x, z)) return false
  const [s, off] = along(x, z)
  return (s > 46 && s < 231 && off > -15 && off < 8.6) || onMeadow(x, z) || inside(court, x, z) || inside(yard, x, z) || inside(paved, x, z) || trailEdge(x, z) < .65
}
// The hedge has grown out to the kerb, closer than bushes may stand to other roads.
export function inHedge(x, z) {
  if (x < 978 || x > 998 || z < -268 || z > -236) return false
  const [s, off] = along(x, z)
  return s > hedge.from - .5 && s < hedge.to + .8 && Math.abs(off - hedge.off) < 1.6
}
// No grass on what is paved or worn bare, nor on the sports ground.
export function trodden(x, z) {
  if (!near(x, z)) return false
  if (inside(paved, x, z) || inside(sports, x, z) || inside(forecourt, x, z)) return true
  if (trailEdge(x, z) < .04) return true
  if (x > 988 && x < 996 && z > -272 && z < -263 && toLine(gapPath, x, z) < .61) return true
  if (x > 1008 && x < 1023 && z > -351 && z < -344 && toLine(wicketPath, x, z) < .57) return true
  const [s, off] = along(x, z)
  return Math.abs(off) < half + .25 && s > 0 || pavements.some((p) => s > p.from - .2 && s < p.to + .2 && Math.abs(off - p.off) < p.wide / 2 + .1)
}
// The lawns by the houses are mown and the meadow stays open, so no young pines come up there.
export const streetLawn = (x, z) => near(x, z) && (onStreet(x, z) || (([s, off]) => s > 46 && s < 231 && off > 0 && off < 20)(along(x, z)))

export const trunks = [
  ...topped.map(([s, off, , r]) => [s, off, r]),
  ...[...poplars, ...thicket].filter(([, , h]) => h > 5).map(([s, off, h]) => [s, off, Math.max(.1, .017 * h)]),
]
export function streetObstacles() {
  const list = [], square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
  const wall = ([a, b], [c, d], height, r = .05) => {
    const l = Math.hypot(c - a, d - b), x = (d - b) / l * r, z = (a - c) / l * r
    list.push({ ring: [[a + x, b + z], [c + x, d + z], [c - x, d - z], [a - x, b - z]], height })
  }
  for (const { from, to, off } of railings) list.push(...street.wall(from, to, off, railHigh, Math.ceil((to - from) / 14)))
  for (const [x, z, w, h, turn] of rocks) if (h > .6) {
    const c = Math.cos(turn), t = Math.sin(turn), u = w * .4, v = w * .3
    list.push({ ring: [[-u, -v], [u, -v], [u, v], [-u, v]].map(([a, b]) => [x + a * c - b * t, z + a * t + b * c]), height: h * .62 })
  }
  for (const path of [...mesh, slats, ...schoolFence, ...plotFences]) for (let i = 1; i < path.length; i++) wall(path[i - 1], path[i], undefined)
  wall(...gate, undefined)
  list.push({ ring: square(bin[0], bin[1], .4), height: .7 })
  list.push({ ring: square(bars[0], bars[1], .07) })
  for (const [x, z, a, half] of [[...bars, 1.9], [...swing, 1.6]]) for (const side of [-1, 1])
    list.push({ ring: square(x + side * half * Math.cos(a), z + side * half * Math.sin(a), .07) })
  {
    const [x, z, a] = greenhouse, c = Math.cos(a), t = Math.sin(a)
    list.push({ ring: [[-2.1, -1.4], [2.1, -1.4], [2.1, 1.4], [-2.1, 1.4]].map(([u, v]) => [x + u * c - v * t, z + u * t + v * c]) })
  }
  return list
}
