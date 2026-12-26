// Shkolnaya and Kooperatsii, the two streets on the highway south of the town. Shkolnaya is the
// highway itself: a few houses where Kooperatsii turns off, and a second piece nine hundred metres
// further west. Places are metres of the map.
//
// Sources: the street views of May 2025 (no older ones exist here), an undated view from above that
// is older than them, and the map. No. 1 had burnt down by 2025. It stands here as the older view
// shows it, with the log walls and the brick stove that its ruins still have. The heights of all the
// houses, the colours of walls that no view shows and the places of the poles are estimates.
import { site, solidFences, squareRing } from './allotmentPlan.js'
import { streetLine } from './streetLine.js'
import { bySquares, covers, patch, strips } from './patches.js'

const { max, hypot, sin, abs, floor } = Math
export const shkolnaya = 'Школьная улица', kooperatsii = 'улица Кооперации'

// ----- Roads -----
export const highway = [
  [87.8, 2800], [92.8, 2796.8], [93.8, 2796.1], [138.7, 2765.8], [157.3, 2749.4], [170.5, 2737.6], [187.3, 2720.7], [194.9, 2712.5], [210, 2696.2], [239.5, 2658.5], [284.4, 2596], [304.7, 2558.1], [313, 2538.1], [318.6, 2521.5],
]
export const highwayNorth = [
  [318.6, 2521.5], [321.9, 2510.5], [327.5, 2484.2], [330.5, 2465.9], [332.1, 2447.8], [334.8, 2389.2], [337.8, 2331], [349.4, 2253.6], [371.9, 2155.2], [400, 2024.5], [408.9, 1984.4], [420.7, 1905], [426.1, 1868.6], [432.3, 1799.3],
]
export const highwayWest = [
  [-940.5, 2747.1], [-921.9, 2741.2], [-913.8, 2739.6], [-905.5, 2737.9], [-888.6, 2737.2], [-869.1, 2737.9], [-856, 2739.3], [-842.9, 2740.7], [-813.9, 2746.4], [-791.3, 2753.4], [-758.7, 2767.6], [-725.8, 2783.6], [-700, 2800],
]
export const highwayEnd = [[-1064.6, 2800], [-1018.8, 2779.3], [-957, 2753.2], [-940.5, 2747.1]]
export const lane = [[210, 2696.2], [216.9, 2712.3], [220.7, 2718.5], [253.4, 2761.5], [264.6, 2776.2], [272, 2786], [282.5, 2800]]
export const sideRoad = [[264.6, 2776.2], [279.9, 2773], [333, 2739.4], [338.5, 2737.4], [350.4, 2740.9], [368.3, 2746.4], [392.3, 2751.6], [407.1, 2767.2], [428.6, 2800]]
export const villageTrack = [[-813.9, 2746.4], [-805, 2720.4], [-803, 2703.1], [-805.8, 2693], [-812.2, 2676], [-821.2, 2664.7], [-839, 2649.7]]
export const roadWidth = 7
export const east = streetLine(highway), north = streetLine(highwayNorth), west = streetLine(highwayWest), coop = streetLine(lane)
const village = streetLine(villageTrack)
// Metres along each road where a side road, a track or a platform meets its shoulder: from, to, side.
const gap = (line, x, z, half, side) => { const s = line.along(x, z)[0]; return [s - half, s + half, side] }
export const mouths = {
  east: [gap(east, 214, 2706, 9, 1), gap(east, 164, 2740, 5, -1), gap(east, 156, 2742, 3.4, -1), [-1, 3, 0]], north: [gap(north, 330, 2514, 6, -1)],
  west: [gap(west, -811, 2738, 6, -1), gap(west, -813.4, 2754, 5, 1), gap(west, -882, 2742, 4, 1)],
}

// Tracks that the map leaves out: from the bus stop to the yard of No. 1, and the drives in the west.
export const tracks = [
  { points: [[166, 2742], [161.4, 2736.4], [158.6, 2729], [157.6, 2720], [152.4, 2709.4], [148.6, 2703.4], [148, 2699]], width: 3.4, tone: 0xb8a696 },
  { points: [[-814, 2747], [-812.8, 2757], [-809.6, 2766], [-804.8, 2774.6], [-801.4, 2781]], width: 3, tone: 0xb4a89b },
  { points: [village.spot(48).slice(0, 2), [-800, 2688], [-795.4, 2674], [-792.6, 2662]], width: 2.4, tone: 0xb09f8b },
]
// The sandy ground between the houses, and the wide gravel mouth of Kooperatsii.
export const yards = [
  { points: [east.spot(142).slice(0, 2), [207.4, 2711], [214.6, 2713.4], [221, 2720]], width: 5.4, tone: 0xb99a89 },
  { points: [[126, 2694.6], [137, 2698.2], [148, 2699], [160, 2699.4], [166, 2701.4]], width: 7.4, tone: 0xcdb79c },
  { points: [[222.4, 2718], [230.2, 2725.6], [241.6, 2740.2], [250.8, 2752.4], [259.4, 2766], [266, 2776.6]], width: 7.6, tone: 0xc7a28f },
]
// Raised asphalt behind a kerb, and between it and the road a bay with a yellow zigzag. `sign` is where
// the blue and white sign stands, metres along the platform and out from it.
export const platform = { x: 152.8, z: 2743.6, w: 10, d: 2.2, a: -.73, sign: [4.7, -1.3] }
export const farPlatform = { x: -882.4, z: 2745.4, w: 8, d: 2.2, a: .03 + Math.PI, sign: [3.6, -1.3] }
export const bays = [{ line: east, s: east.along(152.8, 2743.6)[0], side: -1, long: 21 }, { line: west, s: west.along(-882.4, 2745.4)[0], side: 1, long: 18 }]

// ----- Houses -----
// Middle, length along the ridge, depth, angle, then the height of the walls and the rise of the roof.
// `walls` is logs, planks or blocks. Openings are [from the middle, width, sill, head, kind] on the
// front (+w), the back, and the gables at the left and right end. villageHouses.js builds them.
const house = (id, x, z, w, d, a, rest) => ({ id, ...site(x, z, w, d, a), foot: .35, over: .5, ...rest })
export const schoolHouse = 170599751
export const houses = [
  // No. 1, an old log house with a wing towards the wood. The older view shows its red-brown roofs.
  house(schoolHouse, 176.4, 2688.4, 25, 13, -.139, {
    walls: 'logs', tint: 0x7c6a56, eave: 3.05, rise: 3.7, roof: 0x5f3a33, hip: 0, chimneys: [[-6.4, -.9], [5.6, .8]], trim: 0xd9d4c4, gable: 0x6d5a48,
    front: [-10.4, -7.6, -4.8, -2, 4.6, 7.4, 10.2].map(u => [u, 1.05, .95, 2.45, 'sash']).concat([[1.2, 1.1, .02, 2.15, 'door']]),
    left: [[-3.6, 1.05, .95, 2.45, 'sash'], [0, 1.05, .95, 2.45, 'sash'], [3.6, 1.05, .95, 2.45, 'sash']], right: [[-3.4, 1.05, .95, 2.45, 'sash'], [3.4, 1.05, .95, 2.45, 'sash']],
    back: [[-9, 1.05, .95, 2.45, 'sash'], [-5, 1.05, .95, 2.45, 'sash']],
  }),
  house(schoolHouse, 182.2, 2671.6, 20, 11, 1.4318, {
    walls: 'logs', tint: 0x776551, eave: 2.95, rise: 3.1, roof: 0x5a3832, hip: 1.1, chimneys: [[2.4, .7]], trim: 0xd9d4c4, gable: 0x6d5a48,
    front: [-7.6, -4.4, -1.2, 2].map(u => [u, 1.05, .95, 2.4, 'sash']), back: [-7.6, -4.4, 1.6].map(u => [u, 1.05, .95, 2.4, 'sash']).concat([[-1.4, 1, .02, 2.1, 'door']]),
    left: [[-2.6, 1.05, .95, 2.4, 'sash'], [2.6, 1.05, .95, 2.4, 'sash']], right: [],
  }),
  // Behind it: brown planks under a tall broken roof of pale sheets with two skylights.
  house(448415757, 146, 2682, 9.2, 6.6, -.24, {
    walls: 'planks', tint: 0x8b6a4c, eave: 2.5, rise: 3.9, knee: [.95, 2.7], roof: 0xc3cfd8, chimneys: [[-2.4, .5]], trim: 0xcfc8b6, gable: 0x74553b,
    front: [[-2.6, 1.1, .9, 2.1, 'plain'], [2.4, 1.1, .9, 2.1, 'plain']], left: [], right: [[0, 1.1, 3.1, 4.2, 'plain'], [-1.7, .9, .02, 2, 'door']], back: [], lights: [-2, 1.6],
  }),
  house(448415757, 127.6, 2685.8, 7.2, 6, -.24, {
    walls: 'planks', tint: 0xa58f70, eave: 2.6, rise: 2.1, roof: 0xd8b9a4, chimneys: [[1.6, .4]], trim: 0xe4e0d2, gable: 0xa58f70,
    front: [[-1.8, 1.1, .85, 2.05, 'plain'], [1.6, 1, .02, 2.05, 'door']], left: [[0, 1.1, .85, 2.05, 'plain']], right: [[0, 1.1, .85, 2.05, 'plain']], back: [],
  }),
  // The low hut of round logs that shows from the bus stop, with an open porch.
  house(1, 137.9, 2691.6, 4.2, 3, -.1, { walls: 'logs', tint: 0x8d7355, eave: 1.75, rise: .85, roof: 0x7a4d43, foot: .12, over: .7, trim: 0x6d5b47, gable: 0x7a6248, front: [[.9, .8, .05, 1.6, 'dark']], back: [], left: [], right: [] }),
  house(2, 159.4, 2667.8, 4.2, 3.4, -.14, { walls: 'planks', tint: 0x74685a, eave: 2, rise: .9, roof: 0x55423a, foot: .12, over: .3, trim: 0x5b5145, gable: 0x74685a, front: [[0, .9, .05, 1.8, 'dark']], back: [], left: [], right: [] }),
  house(3, 144.2, 2663.2, 5.4, 4, -.24, { walls: 'planks', tint: 0x80735f, eave: 2.1, rise: 1, roof: 0xb99a8e, foot: .12, over: .3, trim: 0x63594b, gable: 0x80735f, front: [[-1, 1.8, .05, 1.9, 'dark']], back: [], left: [], right: [] }),
  // The last house of Kooperatsii that the map still holds, small and of logs.
  house(1426382151, 323.9, 2719.7, 9.6, 8.1, -.44, {
    walls: 'logs', tint: 0x9a7a55, eave: 2.7, rise: 2.8, roof: 0x8a4c3c, chimneys: [[1.8, .5]], trim: 0xe4e0d2, gable: 0x8d6f4e,
    front: [[-3, 1.05, .9, 2.2, 'sash'], [0, 1.05, .9, 2.2, 'sash'], [3, 1, .02, 2.1, 'door']], left: [[-1.8, 1.05, .9, 2.2, 'sash'], [1.8, 1.05, .9, 2.2, 'sash']], right: [[0, 1.05, .9, 2.2, 'sash']], back: [],
  }),
  // The western piece. Honey-coloured timber, a dark roof and white frames, in the hollow below the road.
  house(448873397, -809.6, 2789.2, 8.8, 8, .325, {
    walls: 'timber', tint: 0xb87a3c, eave: 2.55, rise: 1.75, roof: 0x4c4744, shingle: true, over: .75, chimneys: [[-.6, .3]], soot: true, trim: 0xf0efe8, gable: 0xb3753a, white: true,
    front: [[-2.4, 1.4, .8, 2.1, 'plain'], [1.8, 1, .02, 2.1, 'door']], back: [], left: [[-1.7, 1, .75, 2.15, 'cross'], [1.7, 1, .75, 2.15, 'cross']], right: [[0, 1, .75, 2.15, 'cross']],
  }),
  house(448873398, -793.4, 2794, 6, 5, -.75, {
    walls: 'timber', tint: 0x8f5f38, eave: 2.2, rise: 1.7, roof: 0xb9bcbd, chimneys: [[1.4, .3]], trim: 0xd8cfbe, gable: 0x8a5a35,
    front: [], back: [], left: [], right: [[0, 1.1, .7, 1.8, 'plain']],
  }),
  // The shed on the left with two grey-green doors under a brown gable, and a hut with a pale roof.
  house(4, -798.4, 2774.6, 6.2, 4.2, .28, {
    walls: 'planks', tint: 0x5c4a3b, eave: 2.15, rise: 1.15, roof: 0x4a4644, foot: .15, over: .6, chimneys: [[1.6, -.3]], trim: 0x4c3f34, gable: 0x7a4a30,
    front: [], back: [], left: [[-1, 1.5, .05, 1.95, 'green'], [1, 1.5, .05, 1.95, 'green']], right: [],
  }),
  house(5, -783.4, 2789.4, 4, 3, .4, { walls: 'planks', tint: 0x7b7468, eave: 2, rise: .7, roof: 0xd4d6d3, foot: .12, over: .25, trim: 0x68604f, gable: 0x7b7468, front: [], back: [[0, .8, .05, 1.8, 'dark']], left: [], right: [] }),
  // The blue village house looks down the track to the road, three windows in its boarded gable.
  house(258307903, -786.9, 2640, 12.7, 9.1, 2.017, {
    walls: 'planks', tint: 0x6f9cbf, eave: 2.75, rise: 2.7, roof: 0xb4bfc7, chimneys: [[1.6, .5], [-3.2, -.6]], trim: 0xf2f1ea, gable: 0x5f93bd, corner: 0xd5b45c, white: true,
    front: [[-4, 1, .85, 2.15, 'sash'], [-1, 1, .85, 2.15, 'sash']], back: [[2.4, 1, .85, 2.15, 'sash'], [-3.4, 1, .02, 2.05, 'door']],
    left: [], right: [[-2.6, 1, .85, 2.15, 'sash'], [0, 1, .85, 2.15, 'sash'], [2.6, 1, .85, 2.15, 'sash']],
  }),
  house(6, -793.6, 2634.6, 5, 3.6, 2.017, { walls: 'planks', tint: 0x7d8a90, eave: 2.1, rise: .7, roof: 0xdcdfde, foot: .2, over: .3, trim: 0xcfd2cd, gable: 0x7d8a90, front: [], back: [[0, .8, .05, 1.8, 'dark']], left: [], right: [] }),
  // Black planks and a patched rusty roof below the garden.
  house(7, -783.4, 2667.6, 6, 3.6, .14, { walls: 'planks', tint: 0x3d3833, eave: 2, rise: .55, roof: 0x8e6b57, foot: .1, over: .3, trim: 0x57493b, gable: 0x3d3833, front: [[-1.5, 1, .05, 1.8, 'dark'], [1.2, 1.4, .05, 1.8, 'dark']], back: [], left: [], right: [] }),
  house(8, -815.4, 2642.4, 3.8, 3, .3, { walls: 'planks', tint: 0x857c6c, eave: 2, rise: .8, roof: 0xd9dbd8, foot: .12, over: .25, trim: 0x68604f, gable: 0x857c6c, front: [[0, .8, .05, 1.8, 'dark']], back: [], left: [], right: [] }),
  house(9, -760.4, 2640.2, 5, 3.8, .2, { walls: 'planks', tint: 0x7a6d5a, eave: 2.1, rise: 1, roof: 0x9a5f4d, foot: .12, over: .3, trim: 0x63594b, gable: 0x7a6d5a, front: [[0, .9, .05, 1.8, 'dark']], back: [], left: [], right: [] }),
]
// The unfinished house by the bus stop: walls of pale blocks, one empty window and a single slope. It is
// cut into the bank. In the views of 2025 it stands some six metres further west than on the map, which
// leaves room for the track.
export const shell = {
  id: 448415756, high: 2.9, fall: .7,
  parts: [{ ...site(141.7, 2728.9, 15, 7.2, .814) }, { ...site(134.1, 2729.7, 5.7, 5.1, .814) }],
}
const drawn = new Set([...houses.map(h => h.id), shell.id])
export const isShkolnayaHouse = id => id > 1000 && drawn.has(id)

// ----- Fences: points, kind, height -----
export const fences = [
  { points: [[250.3, 2780.7], [260.8, 2783.7], [267.2, 2791.9], [273.4, 2799.4]], kind: 'pillars', high: 1.75 },
  { points: [[250.3, 2780.7], [243.6, 2778.9], [238, 2778]], kind: 'planks', high: 1.15, tone: 0x5b4c40 },
  { points: [[236.6, 2778], [231.6, 2774.6], [229.6, 2773.2]], kind: 'planks', high: 1.1, tone: 0x5b4c40 },
  // What is left of the low pickets along the track by the bus stop.
  { points: [[160.4, 2723.6], [162, 2728], [164.8, 2731.2], [167.8, 2732.8]], kind: 'pickets', high: .62, tone: 0x8d8474, worn: true },
  { points: [[140.8, 2737.8], [144.2, 2734.7]], kind: 'sheets', high: 1.9, tone: 0x9fb0bb },
  // Round the yard of No. 1.
  { points: [[197.2, 2693.6], [193, 2682], [193.6, 2664]], kind: 'planks', high: 1.3, tone: 0x867a68 },
  // In the west: dark posts with wire round the lawn, and an old timber fence on the right of the gate.
  { points: [[-806, 2777.8], [-810.4, 2779.4], [-816.6, 2781.6], [-822.6, 2783.6]], kind: 'wire', high: 1.35, tone: 0x33383a },
  { points: [[-817.4, 2755], [-820.6, 2760.6], [-824, 2767.4], [-829.6, 2776]], kind: 'planks', high: 1.05, tone: 0x6f6555 },
  { points: [[-809.6, 2755.4], [-802.6, 2758.6], [-795.4, 2763.4]], kind: 'wire', high: 1.3, tone: 0x33383a },
  { points: [[-802.4, 2657.6], [-795, 2658.6], [-787.4, 2657.4], [-778.6, 2654.6]], kind: 'pickets', high: .95, tone: 0xb4663d },
  { points: [[-778.6, 2654.6], [-771.6, 2642], [-768.4, 2628]], kind: 'pickets', high: .95, tone: 0xa5623f },
]
// Two brick posts with pointed caps where the drive to the timber house begins.
export const gateposts = [[-815.8, 2754.3], [-811, 2754.9]]
export const shelter = { x: 260.4, z: 2757, w: 4.2, d: 1.9, a: .92 }
export const footing = { x: 274, z: 2754.4, w: 5.4, d: 4, a: .42 }
export const beds = [[-776.6, 2664, .1, 7, 1.2], [-776.2, 2666.4, .1, 7, 1.2], [-775.8, 2668.8, .1, 7, 1.2], [-768, 2661.6, .1, 5, 1.2], [-767.6, 2664, .1, 5, 1.2]]
export const flowers = { x: -814.6, z: 2777.4, r: 1.15 }

// ----- Poles -----
// Timber poles with one cross-arm run along the highway and down Kooperatsii: [x, z, height].
const along = (line, from, to, step, off) => Array.from({ length: floor((to - from) / step) + 1 }, (_, i) => line.spot(from + i * step, off).slice(0, 2))
export const poleRuns = [
  along(east, 26, 300, 45.6, -9.2), along(coop, 34, 128, 31, -11), along(west, 16, 236, 44, 9.6),
  [[-806.4, 2736.2], [-798.4, 2710], [-792.8, 2682], [-783.6, 2657]],
]
export const lampPoles = [[2, 0], [4, 0], [0, 1], [3, 1], [1, 2], [3, 2]]
export const post = [163.4, 2727.6]
// A white board on a striped post by the track to the blue house. Its text cannot be read in the views.
export const notice = { x: -814.9, z: 2738.3, a: -.12 }
// An old pine at the corner that has lost its top. Thick bare limbs are left.
export const snag = { x: 215.1, z: 2729.3, high: 7.4 }

// ----- Signs -----
export const crossings = [{ line: east, s: east.along(187.3, 2720.7)[0], long: 4 }, { line: west, s: west.along(-869.1, 2737.9)[0], long: 4 }]
const crossingPosts = crossings.flatMap(({ line, s }) => [-1, 1].map(side => ({ line, side, s: s + side * 2.6 })))
// The grit narrows against the crossing posts and the pair of trees opposite Kooperatsii.
export const narrowVerge = [
  ...crossingPosts.map(({ line, side, s }) => ({ line, side, from: s - 1.5, to: s + 1.5 })),
  { line: east, side: -1, from: 149.5, to: 154.6 },
]
// In the west the tread goes behind the no-overtaking sign, between its post and a young pine.
// It widens again behind the marker at the mouth of the village track. Metres along and out.
function westVerge(width, run) {
  const points = run.map(([s, off]) => west.spot(s, -off).slice(0, 2))
  return { line: west, side: -1, from: run[0][0], to: run.at(-1)[0], width, points }
}
export const villageVerge = [
  westVerge(1.15, [[110, 4.22], [111.5, 4.53], [113.6, 5.35], [114.3, 5.36], [116.1, 4.75], [117.4, 4.6]]),
  westVerge(1.6, [[117.4, 4.6], [119.8, 5.02], [120.8, 5.02], [mouths.west[0][0], 4.22]]),
]
// [x, z, the way the plate faces, plates]
export const signs = [
  ...crossingPosts.map(({ line, side, s }) => { const [x, z, a] = line.spot(s, side * 5); return [x, z, a - side * Math.PI / 2, 'crossing'] }),
  [-812.9, 2735.4, Math.PI + .33, 'yield'], [-827.2, 2739.4, west.spot(112)[2] - Math.PI / 2, 'pass'],
]
export const markers = [[-806.6, 2740.4], [-799, 2745.6], [-821.4, 2741], [206.4, 2707.6]]

// ----- Trees: [x, z, height, kind] -----
// The lime-washed maples along the road, the bird cherry in blossom and the pines round the yard.
export const maples = [[182.6, 2714.2], [185.4, 2711.4], [188.2, 2708.6], [191, 2705.4], [193.8, 2702.4], [176.8, 2719.4], [172.6, 2723.6]].map(([x, z], i) => [x, z, 4.6 + .8 * sin(3 * i + 1), 2])
export const yardTrees = [
  [199.4, 2700.2, 8.2, 2], [201, 2698.6, 7.4, 2], [198, 2698, 10.6, -4], [195.4, 2699.6, 3.2, -1], [203.6, 2688.4, 12.4, -4], [206, 2685.6, 13.2, -4], [201.6, 2684.4, 11.8, -4], [208.4, 2688.8, 12.6, -4],
  [161.8, 2712.6, 11.6, -4], [149.2, 2711.2, 5.6, -4], [161.8, 2722.6, 6.4, 1], [165, 2725, 12.8, 0], [167.4, 2722.8, 11.4, 1], [150.4, 2738, 4.6, 2], [146.8, 2739.2, 5.4, 2], [143.4, 2741.8, 6.2, 2], [138.4, 2745.4, 7.4, 2],
  [132.6, 2704.6, 4.6, 2], [170.4, 2707, 5.2, 2], [165.8, 2711, 4.8, 2],
  // Willows and pines at the mouth of Kooperatsii.
  [271.4, 2763.8, 8.4, 2], [274.2, 2766, 7.6, 2], [268.6, 2761.4, 6.8, 2], [237.2, 2764.4, 11.4, -4], [235, 2761, 12.6, -4], [238.4, 2757, 12, -4], [231.4, 2756.4, 11.6, -4], [255.2, 2747.2, 10.4, -4], [257, 2743.6, 11.2, -4],
  // By the timber house: the round willow right of the gate, the young pines on the left and apple trees.
  [-819.8, 2762.6, 8.6, 2], [-821.6, 2765.4, 7.6, 2], [-800.6, 2771, 5.6, -4], [-805.2, 2783.4, 3.6, -4], [-829, 2784, 4.2, 2], [-832, 2790.4, 4.8, 2], [-822.4, 2794.8, 4, 2], [-776, 2781.6, 5.4, 2],
  // Round the blue house.
  [-806.4, 2640.6, 6.6, 2], [-800.4, 2630.4, 7.2, 2], [-773.6, 2634.6, 5.2, 2], [-769.4, 2650.4, 5, 2], [-806.4, 2737.4, 10.4, -4], [-804.4, 2739.8, 8.8, -4], [-824.6, 2737, 10.6, 2], [-828.4, 2734.6, 11.4, 2], [-820.6, 2734, 9.4, 2],
]
// The wood goes on past the end of the ground, where the roads leave the map.
export const endTrees = []
// In the views of 2025 trees stand close to the shoulders all along the western piece and south of the
// crossing, where the survey saw only low growth.
export const beltTrees = []
{
  const wave = i => { const v = sin(i * 71.3 + 1.7) * 6151; return v - floor(v) }
  let i = 0
  for (const [from, to] of [[20, 440], [-1030, -630]]) for (let x = from; x < to; x += .42 + .4 * wave(i++)) {
    const z = 2796 + 46 * wave(i + 4000) ** 1.3, kind = [-4, 0, 1, -4, 2, 1, 0][floor(7 * wave(i + 8000))]
    if ((x > 262 && x < 292 || x > -716 && x < -690 || x > 76 && x < 104) && z < 2809) continue
    if (x > -836 && x < -770 && z < 2801) continue
    endTrees.push([x, z, (kind === 2 ? 7 : 9.5) + 4.5 * wave(i + 12000), kind])
  }
  // [road, from, to, side, metres apart, share of pine]. Alder closes the north side in the west, pine the
  // road south of the bus stop, and birch with pine fills the corner between the two streets.
  for (const [line, from, to, side, step, pine] of [
    [west, -30, 118, -1, .8, .1], [west, 142, 262, -1, 1.4, .3], [west, 78, 116, 1, 5, .5], [west, -30, 46, 1, 2.8, .3], [west, 172, 262, 1, 1.5, .5],
    [east, 8, 78, -1, 1.1, .75], [east, 8, 133, 1, 1, .6], [east, 190, 300, 1, 1.5, .4], [east, 196, 300, -1, 1.5, .5], [village, 12, 74, -1, .6, .04], [coop, 24, 62, 1, .6, .45], [coop, 78, 128, -1, 2.4, .3],
  ]) for (let s = from; s < to; s += step * (.6 + .8 * wave(i++))) {
    const off = 6.4 + 12 * wave(i + 300) ** 1.4, [x, z] = line.spot(s, side * off), kind = wave(i + 700) < pine ? -4 : [2, 0, 2, 1, 2, 0][floor(6 * wave(i + 900))]
    beltTrees.push([x, z, (kind === 2 ? 6 : kind < 0 ? 9.5 : 8) + 4.4 * wave(i + 1100), kind])
  }
}

// ----- Ground that stays clear -----
// Short walk from the dirt yard to the step of the hut by the bus stop.
const hut = houses.find(h => h.id === 1)
const hutEntry = site(...hut.point(hut.front[0][0], hut.d / 2 + 1.15), 1.42, 2.3, hut.a)
const onTrack = strips([...tracks, ...yards].map(({ points, width }) => ({ points, reach: width / 2 - .15 })))
const here = (x, z) => z > 2615 && (x > 110 && x < 345 || x > -850 && x < -745)
const onFloor = bySquares((x, z, margin) =>
  houses.some(h => h.contains(x, z, .25 + margin)) || shell.parts.some(p => p.contains(x, z, .1 + margin)) ||
  hutEntry.contains(x, z, margin) || onTrack(x, z, margin) ||
  [platform, shelter, footing].some(p => hypot(x - p.x, z - p.z) < max(p.w, p.d) / 2 + .2 + margin) ||
  beds.some(([a, b, , w]) => abs(x - a) < w / 2 + margin && abs(z - b) < .75 + margin))
export const onShkolnayaFloor = (x, z, margin = 0) => here(x, z) && onFloor(x, z, margin)
// Yards and gardens. The only trees there are the ones above.
const open = [
  [[118, 2660], [138, 2656], [164, 2660], [174, 2656], [194, 2656], [198, 2684], [204, 2698], [184, 2719], [170, 2732], [156, 2745], [138, 2750], [130, 2728], [122, 2704]],
  [[222, 2711], [232, 2716], [256, 2746], [270, 2748], [282, 2752], [276, 2768], [264, 2774], [250, 2756], [226, 2724]],
  [[-826, 2752], [-790, 2758], [-770, 2776], [-770, 2800], [-836, 2800], [-834, 2772]],
  [[-822, 2636], [-806, 2624], [-762, 2624], [-748, 2640], [-752, 2672], [-772, 2688], [-792, 2716], [-800, 2742], [-811, 2742], [-808, 2722], [-806, 2704], [-808.6, 2692], [-815, 2676], [-822, 2666]],
  [[310, 2708], [330, 2704], [338, 2726], [320, 2734]],
]
const openings = open.map(points => patch([0, points]))
export const onShkolnayaPlots = (x, z) => here(x, z) && openings.some(p => covers(p, x, z))

// What a visitor cannot walk through. Outlines of the houses and fences with their heights.
export function shkolnayaObstacles() {
  return [
    ...[...houses, ...shell.parts].map(h => h.ring), squareRing(notice.x, notice.z, .08), ...gateposts.map(([x, z]) => squareRing(x, z, .27)), site(shelter.x, shelter.z, shelter.w, shelter.d, shelter.a).ring,
    ...solidFences(fences),
  ]
}
