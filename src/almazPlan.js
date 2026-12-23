// Almaz, the garden settlement between the road and the railway, two and a half kilometres north of
// the station. The map calls its tracks the 1st to 4th Line. Places are metres of the map.
//
// Source: views from above in the Esri archive. The oldest sharp one, of 6 September 2016, decides what
// stands here: seven houses, a bath house, a few sheds, mown yards and rough meadow. Views of 2019, 2022
// and 2024 and the map helped with the outlines and with colours of roofs. Ten buildings of today came
// later and are left out. There is no picture from the ground, so walls, windows, heights and poles are estimates.
import { site } from './allotmentPlan.js'
import { streetLine } from './streetLine.js'

const { min, max, hypot, abs, floor, sin } = Math
export const lineNames = ['1-ая линия', '2-ая линия', '3-я линия', '4-ая линия']

// ----- Tracks -----
export const roadWidth = 6.4
export const northRoad = [
  [-739.5, -2255.4], [-729.4, -2266.1], [-725.2, -2278.1], [-722.2, -2297.2], [-723.3, -2315], [-724.9, -2336.6], [-727.9, -2357.7], [-732.3, -2382.9], [-753, -2500.4], [-758, -2513], [-765.5, -2528.2], [-782.6, -2553.5],
  [-795.9, -2572.8], [-800.3, -2579.3], [-813.1, -2601], [-824, -2621.9], [-833.3, -2642.8], [-844.8, -2673.2], [-856.7, -2712], [-857.9, -2727.2], [-858.8, -2744.5], [-857.1, -2776], [-856.7, -2796.7], [-856.5, -2800],
]
export const first = [[-795.9, -2572.8], [-850.1, -2539.5]]
export const second = [[-833.3, -2642.8], [-911.7, -2594.3]]
export const third = [[-857.9, -2727.2], [-969.6, -2676]]
export const fourth = [[-927, -2800], [-970.5, -2777.6], [-996.9, -2767], [-1011.3, -2761.1]]
export const road = streetLine(northRoad), lines = [first, second, third, fourth].map(streetLine)

// Wheel tracks that the map leaves out: up to the blue house, and to the yard of No. 161.
export const tracks = [
  { points: [[-863.4, -2626.8], [-873, -2628.4], [-884.2, -2629.4], [-895.6, -2634.8], [-902.6, -2639.4]], width: 2.6 },
  { points: [[-850.1, -2539.5], [-847, -2534.6], [-845.4, -2529]], width: 2.6 },
]
// Bare ground. In 2016 the yard of No. 161 was still sand, with boards and blocks lying about.
export const yards = [
  { points: [[-873.6, -2517.4], [-866, -2523.6], [-857, -2528], [-846, -2529]], width: 6.4 },
  { points: [[-849.4, -2530], [-850.6, -2516], [-851.8, -2503], [-852.4, -2492]], width: 6.8 },
  { points: [[-900.2, -2619.2], [-893, -2615]], width: 5.4 },
  { points: [[-996.4, -2796], [-994.2, -2789]], width: 3.6 },
  { points: [[-981.4, -2788.6], [-978.8, -2782.4]], width: 2.6 },
  { points: [[-918.4, -2704.2], [-920.2, -2709.6]], width: 2.6 },
]

// ----- Houses: middle, length along the ridge, depth, angle, see shkolnayaPlan.js -----
// Painted sheet roofs. `paint` lifts the colour over the grey of the sheet picture.
const house = (id, x, z, w, d, a, rest) => ({ id, ...site(x, z, w, d, a), foot: .35, over: .45, paint: 2.5, front: [], back: [], left: [], right: [], ...rest })
const shed = (id, x, z, w, d, a, tint, roof, rest) => house(id, x, z, w, d, a, { walls: 'planks', tint, eave: 2, rise: .8, roof, foot: .12, over: .25, trim: 0x68604f, gable: tint, front: [[0, .85, .05, 1.8, 'dark']], ...rest })
const S = (u, w = 1) => [u, w, .9, 2.2, 'sash'], P = (u, w = 1.1) => [u, w, .9, 2.1, 'plain'], D = (u, w = .95) => [u, w, .02, 2.1, 'door']
// Windows of the upper floor.
const U = (u, w = 1) => [u, w, 3.1, 4.2, 'plain']
export const markHouse = 528474022
export const houses = [
  // 1st Line, No. 161. New in 2016, with a grey-green roof.
  house(738870539, -860.4, -2515.4, 7, 6.6, -.592, {
    walls: 'timber', tint: 0xc08a4e, eave: 2.7, rise: 2.9, roof: 0x66745f, chimneys: [[-1.4, .4]], trim: 0xe9e2d0, gable: 0xba844a, white: true,
    front: [P(-1.9), P(1.9)], back: [D(1.6), P(-1.5)], right: [P(0, 1.3), [0, 1, 3.4, 4.4, 'plain']], left: [P(-1.4)],
  }),
  // 2nd Line. No. 3 is tall and stands at the edge of the wood, No. 7 is low under a bright red roof.
  house(markHouse, -903, -2583, 6.9, 6.6, -.372, {
    walls: 'planks', tint: 0x9a7f58, eave: 2.8, rise: 3.3, roof: 0x9c5b4e, chimneys: [[1.2, .4]], trim: 0xe6e0d0, gable: 0x937750,
    front: [S(-1.9), S(1.9)], back: [D(-1.6), S(1.4)], left: [S(0), [0, .9, 3.5, 4.5, 'plain']], right: [S(-1.4), S(1.4), [0, .9, 3.5, 4.5, 'plain']],
  }),
  house(528474023, -910.6, -2605.6, 6.5, 4.8, .949, {
    walls: 'planks', tint: 0x86664a, eave: 2.3, rise: 1.5, roof: 0xb5493b, chimneys: [[-1.4, .4]], trim: 0xd9d2c0, gable: 0x7c5e44,
    front: [P(-1.6, .9), P(1.4, .9)], back: [P(0, .9)], right: [D(-.9, .9), P(1.1, .8)], left: [],
  }),
  // The blue roofs further back: the house with its lower wing, the shed, and a bath house in red.
  house(528474024, -912.5, -2642.4, 7.6, 4.4, 1.122, {
    walls: 'planks', tint: 0xb9b49c, eave: 2.6, rise: 2.2, roof: 0x7ba9d9, chimneys: [[-1.2, .4]], trim: 0xf0eee6, gable: 0x8fb0cc, corner: 0x7ba0c4, white: true,
    front: [S(-2), S(1.6)], back: [S(2)], right: [S(0, 1.1), [0, .8, 3.1, 3.9, 'plain']], left: [S(0)],
  }),
  house(528474024, -908.9, -2645.9, 4.7, 4, -.449, {
    walls: 'planks', tint: 0xb0ab94, eave: 2.3, rise: 1.2, roof: 0x86b0da, over: .3, trim: 0xf0eee6, gable: 0xb0ab94, corner: 0x7ba0c4, white: true,
    front: [D(.9), P(-1.1, .9)], back: [P(.6, .9)], right: [P(0, .9)],
  }),
  shed(528474025, -900.4, -2652.4, 5.2, 3.5, -.593, 0x8a7a62, 0x7fa9d4, { eave: 2.2, rise: 1.1, front: [[-1.2, .9, .05, 1.85, 'dark'], [1, 1.5, .05, 1.85, 'green']] }),
  house(528474026, -903, -2658.6, 6, 3.4, -.509, {
    walls: 'logs', tint: 0x8c7050, eave: 2.2, rise: 1.4, roof: 0xc0603d, foot: .2, chimneys: [[1.7, .3]], trim: 0xcfc6b0, gable: 0x7f6547,
    front: [D(-1.8, .85), P(1.2, .7)], back: [], left: [P(0, .7)],
  }),
  // 3rd Line. The salmon-red house and its long wing behind a tall brown fence.
  house(528474027, -922.5, -2714.5, 8.9, 6.4, -.464, {
    walls: 'planks', tint: 0xc3ab7c, eave: 2.8, rise: 2.5, roof: 0xc5695a, chimneys: [[-2, .4]], trim: 0xf0ece0, gable: 0xbba272, white: true,
    front: [P(-3, 1.2), P(.6, 1.2), D(2.8)], back: [P(1.8), P(-1.4)], right: [P(-1.4), P(1.4)], left: [P(0)],
  }),
  shed(1590782956, -931.3, -2721.2, 9.2, 3, 1.103, 0x7b5a45, 0xb4604f, { eave: 2.3, rise: .9, foot: .2, front: [], back: [[-2.6, .9, .05, 1.9, 'dark'], [1.8, 1.7, .05, 1.9, 'dark']] }),
  // 4th Line. No. 27 is the tallest here: two floors, with the gable to the road.
  house(528476941, -986.6, -2793.8, 9.1, 6.6, 1.141, {
    walls: 'planks', tint: 0xa9804f, eave: 4.5, rise: 2.8, roof: 0x8f4c3d, chimneys: [[-1.6, .5]], trim: 0xece5d4, gable: 0xa27a4b, white: true,
    front: [S(-3), S(0), S(3), U(-3), U(0), U(3)], back: [S(-2.6), S(2.2)],
    right: [D(-1.9), S(1.4), U(-1.5), U(1.5)], left: [S(0)],
  }),
  house(528476945, -1031.6, -2794.4, 6, 5, -.509, {
    walls: 'planks', tint: 0x8d9a90, eave: 2.4, rise: 1.8, roof: 0xa8c1d3, chimneys: [[1.3, .4]], trim: 0xe7e4d8, gable: 0x84918a,
    front: [P(-1.4), D(1.3, .9)], right: [P(0)], left: [P(0)],
  }),
  // Sheds and huts that only the views from above show.
  shed(1, -904.4, -2566.4, 4, 3, -.372, 0x7a6550, 0x98584a, {}),
  shed(2, -925.2, -2705.6, 2.5, 2, -.464, 0xb8b4a6, 0xe3e4e0, { eave: 1.9, rise: .4, trim: 0xa29d90 }),
  shed(3, -993, -2775.8, 5, 4.2, -.4, 0x9c978a, 0xe6e8e6, { eave: 2.3, rise: .7, back: [], front: [[0, 2.3, .05, 2.05, 'green']] }),
  shed(4, -1006.8, -2789.4, 2.4, 2, -.4, 0x72899b, 0x9dbccd, { eave: 1.9, rise: .4 }),
  shed(5, -966.8, -2662.6, 3.2, 2.4, -.43, 0xa9a596, 0xe2e3df, { eave: 1.9, rise: .5 }),
  shed(6, -936.6, -2680.6, 2.8, 2.4, -.43, 0xa7a292, 0xe4e5e1, { eave: 1.9, rise: .5 }),
  shed(7, -927.6, -2677.8, 1.7, 1.7, -.43, 0x9b9484, 0xe4e5e1, { eave: 1.9, rise: .35, front: [[0, .7, .05, 1.75, 'dark']] }),
  shed(8, -901, -2624.6, 1.4, 1.4, -.55, 0x4f83b8, 0x4a7fb5, { eave: 1.95, rise: .3, front: [[0, .7, .05, 1.75, 'dark']] }),
]
// The map also holds houses that the view of 2016 does not show yet.
export const later = new Set([738870540, 738870541, 1454184918, 1454184919, 1454184920, 1454184921, 1454184933, 1454184934, 1454184935, 1454184936])
const known = new Set([...houses.map(h => h.id), ...later])
export const isAlmazHouse = id => id > 1000 && known.has(id)

// A greenhouse in front of No. 27: middle, length, width, height, angle.
export const greenhouse = { ...site(-982.4, -2782.4, 7, 2.9, 1.141), high: 2 }
// Boards, blocks and sand at the new house, and rounds of firewood: [x, z, angle, length, kind].
export const piles = [
  [-867.4, -2510.6, .5, 4.4, 'boards'], [-856.6, -2505.4, -.5, 5, 'boards'], [-854.4, -2508.2, -.42, 3.4, 'blocks'], [-917.2, -2640, 1.122, 3.4, 'wood'], [-896.6, -2585.6, 1.2, 3, 'wood'], [-1027.4, -2789.8, -.5, 3, 'wood'], [-898.2, -2660.4, -.5, 2.4, 'wood'],
]
// Small heaps of hay in the mown field by the 2nd Line.
export const heaps = [[-873.6, -2634.8, 1], [-888.4, -2650.4, .9], [-866.4, -2647.6, 1.1], [-879.4, -2643, .8], [-871.4, -2657, .9], [-891.8, -2641.2, .8]]
export const beds = [[-923.2, -2683.4, -.43, 5, 1.2], [-922.4, -2681.6, -.43, 5, 1.2], [-948.8, -2681.8, -.43, 4.6, 1.2], [-948, -2680, -.43, 4.6, 1.2], [-959.8, -2665.8, -.43, 5, 1.2], [-959, -2664, -.43, 5, 1.2], [-1016.6, -2786.6, -.45, 5, 1.2], [-1015.8, -2784.8, -.45, 5, 1.2]]

// ----- Fences -----
export const fences = [
  // Tall brown sheets all round the red house. The gate to the 3rd Line stands open.
  { points: [[-919.7, -2705.2], [-927, -2701.2], [-944.3, -2740.6], [-922.4, -2750.4], [-905.5, -2712.9], [-916.7, -2706.8]], kind: 'sheets', high: 1.95, tone: 0x6d4a3a },
  { points: [[-919.7, -2705.2], [-920.4, -2708.2]], kind: 'sheets', high: 1.9, tone: 0x75503f },
  // Posts and wire round No. 27, and old pickets beside No. 3.
  { points: [[-1008.8, -2798.6], [-998.6, -2773.2]], kind: 'wire', high: 1.3, tone: 0x7d7463 },
  { points: [[-977.4, -2777.8], [-978.3, -2783.6], [-979.4, -2790], [-981.8, -2798.8]], kind: 'wire', high: 1.3, tone: 0x7d7463 },
  { points: [[-895.8, -2597.6], [-894, -2590.4], [-892.2, -2580.8], [-895.6, -2572.6]], kind: 'pickets', high: 1, tone: 0x8f8470, worn: true },
]

// ----- Poles: estimates, along the road and into the 2nd and 3rd Line -----
export const poleRuns = [
  Array.from({ length: 8 }, (_, i) => road.spot(262 + 44.6 * i, 7.4).slice(0, 2)),
  [[-844.6, -2645.2], [-871.4, -2624], [-894.2, -2609.6]],
  [[-862.4, -2734.6], [-884.6, -2720.4], [-906.6, -2710.2]],
]
export const lampPoles = ['0:3', '1:1']

// ----- Trees: [x, z, height, kind]. The dark spruces of 2016, and birches at the turnings. -----
export const spruces = [
  [-896.6, -2610.8, 9.6, -2], [-901.4, -2612.6, 5.2, -1], [-878.4, -2604.2, 5.8, -2], [-883.8, -2573.4, 6.8, -1], [-869, -2587, 8.4, -2], [-866.2, -2584, 6.4, -3], [-866.4, -2615.4, 7.2, -1],
  [-1020.4, -2776, 14.6, -2], [-1019, -2771.4, 15.4, -1], [-1018, -2766, 14.2, -3], [-1022.8, -2769.4, 13.4, -2], [-1024.4, -2775.6, 12.6, -1], [-1026.2, -2781, 11.4, -2], [-1037, -2776.6, 12, -1], [-1040.6, -2784, 11, -2],
  [-836, -2632.2, 9.8, 0], [-831.6, -2626, 11.2, 1], [-838.4, -2625.4, 8.6, 2], [-852.6, -2636.8, 9.2, 0], [-847.8, -2641.8, 7.6, 2],
  [-897.4, -2571, 5, 2], [-917.8, -2647.6, 4.6, 2], [-896.4, -2645.6, 4.2, 2], [-936, -2712, 3.8, 2], [-912, -2726, 4.2, 2], [-938.6, -2733.4, 4.4, 2], [-1001.6, -2783.4, 4, 2], [-1012, -2792.4, 4.8, 2], [-877.6, -2521.2, 5.4, 1],
]
// The wood that goes on past the end of the ground. The road leaves a gap.
export const endTrees = []
{
  const wave = i => { const v = sin(i * 63.7 + 2.3) * 5417; return v - floor(v) }
  let i = 0
  for (let x = -1085; x < -745; x += .62 + .6 * wave(i++)) {
    const z = -2804 - 40 * wave(i + 4000) ** 1.3, kind = [0, 2, 1, -2, 2, 3, -1, 0][floor(8 * wave(i + 8000))]
    if (x > -866 && x < -847 && z > -2822) continue
    endTrees.push([x, z, (kind === 2 ? 6.5 : 8.5) + 5 * wave(i + 12000), kind])
  }
}

// ----- Ground that stays clear -----
const near = (line, x, z, reach) => line.some(([a, b], i) => {
  if (!i) return false
  const [c, d] = line[i - 1], dx = a - c, dz = b - d, t = max(0, min(1, ((x - c) * dx + (z - d) * dz) / (dx * dx + dz * dz)))
  return hypot(x - c - t * dx, z - d - t * dz) < reach
})
const here = (x, z) => z < -2470 && x < -740 && x > -1060
export function onAlmazFloor(x, z, margin = 0) {
  if (!here(x, z)) return false
  return houses.some(h => h.contains(x, z, .25 + margin)) || greenhouse.contains(x, z, .1 + margin) || [...tracks, ...yards].some(t => near(t.points, x, z, t.width / 2 - .15 + margin)) ||
    beds.some(([a, b, , w]) => abs(x - a) < w / 2 + margin && abs(z - b) < 1 + margin) || piles.some(([a, b, , l]) => hypot(x - a, z - b) < l / 2 + margin) || heaps.some(([a, b, r]) => hypot(x - a, z - b) < r + margin)
}
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
// Mown yards first, then the meadow between them. The only trees there are the ones above.
export const mown = [
  [[-916, -2611], [-896, -2612], [-866, -2632], [-862, -2652], [-874, -2664], [-893, -2660], [-902, -2676], [-918, -2694], [-940, -2684], [-930, -2650]],
  [[-915, -2600], [-897, -2600], [-894, -2578], [-898, -2562], [-909, -2560], [-912, -2576]],
  [[-927, -2701], [-944, -2740.6], [-922.4, -2750.4], [-905.5, -2713]],
  [[-1009, -2799], [-999, -2771], [-979, -2778], [-978, -2799]],
  [[-1040, -2799], [-1036, -2786], [-1022, -2780], [-1008, -2776], [-1010, -2799]],
  [[-880, -2514], [-862, -2532], [-838, -2536], [-836, -2520], [-845, -2488], [-858, -2486], [-872, -2502]],
]
export const field = [
  [[-918, -2590], [-846, -2634], [-862, -2662], [-884, -2690], [-880, -2714], [-872, -2736], [-880, -2799], [-1042, -2799], [-1012, -2752], [-990, -2700], [-976, -2660], [-950, -2650], [-934, -2620]],
  [[-898, -2598], [-850, -2627], [-838, -2612], [-846, -2584], [-880, -2560], [-894, -2562]],
]
export const onAlmazPlots = (x, z) => here(x, z) && (mown.some(ring => inside(x, z, ring)) || field.some(ring => inside(x, z, ring)))
export const onMown = (x, z) => here(x, z) && mown.some(ring => inside(x, z, ring))

// What a visitor cannot walk through.
const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
const strip = ([a, b], [c, d], r = .07) => {
  const l = hypot(c - a, d - b), u = -(d - b) / l * r, v = (c - a) / l * r
  return [[a + u, b + v], [c + u, d + v], [c - u, d - v], [a - u, b - v]]
}
export function almazObstacles() {
  return [
    ...houses.map(h => h.ring), greenhouse.ring, ...poleRuns.flat().map(([x, z]) => square(x, z, .16)), ...spruces.filter(([, , h]) => h > 5).map(([x, z]) => square(x, z, .16)),
    ...piles.map(([x, z, a, l]) => ({ ring: site(x, z, l, .9, a).ring, height: .9 })), ...heaps.map(([x, z, r]) => ({ ring: square(x, z, r * .7), height: 1.1 })),
    ...fences.flatMap(({ points, high, worn }) => worn ? [] : points.slice(1).map((p, i) => ({ ring: strip(points[i], p), height: high }))),
  ]
}
