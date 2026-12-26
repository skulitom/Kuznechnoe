// The garden settlement by the lake in the south-east: Tsentralnaya with Beryozovaya, Klenovaya,
// Kalinovaya and Lesnaya, and a second piece of Tsentralnaya half a kilometre further east. Places are
// metres of the map. The ground of the game ends at z = 2800, where the settlement itself goes on.
//
// Source: views from above in the Esri archive. The oldest sharp one, of 6 September 2016, decides what
// stands here, where, and the colour of each roof. It was moved 2 m west and 5 m north to lie on the map.
// Nobody has photographed these streets from the ground, so walls, windows, heights, fences, poles and
// the kinds of trees are estimates. So are the two footpaths through the wood: the crowns hide the ground.
import { fenceSegments, site, squareRing } from './allotmentPlan.js'
import { covers, patch, strips } from './patches.js'
import { sampler } from './paving.js'
import { streetLine } from './streetLine.js'

const { PI, abs, ceil, cos, exp, floor, hypot, log, max, min, round, sin, sqrt } = Math
const wave = i => { const v = sin(i * 63.7 + 2.3) * 5417; return v - floor(v) }

// ----- Streets, as the map draws them -----
export const central = [[1951.5, 2602.1], [1963, 2614.2], [2045.6, 2696], [2085.6, 2721.1], [2106.5, 2735], [2130.7, 2753.5], [2141, 2762.9], [2144.6, 2766.2], [2168.5, 2794.4], [2173.2, 2800]]
export const centralEast = [[2539.6, 2800], [2545.9, 2784.9], [2563.2, 2773.1], [2590.4, 2761.9], [2707.3, 2736.9], [2723.5, 2739.3], [2733.8, 2787.4], [2736.3, 2800]]
export const kalinovaya = [[2247, 2683.3], [2225, 2712.5], [2206.8, 2737.3], [2183.4, 2772.5], [2168.5, 2794.4]]
export const lesnaya = [[2335.7, 2697.4], [2303.6, 2664.5], [2296.7, 2665.9], [2293.2, 2713.9], [2276.4, 2734.4], [2258.5, 2760.4], [2240.3, 2789], [2233.1, 2800]]
export const beryozovaya = [[2021.8, 2739.5], [2045.6, 2696], [2054.4, 2682.7], [2063.5, 2676.2], [2071.1, 2674.2], [2082.6, 2673.9], [2125.1, 2694.5], [2145.8, 2665.4]]
export const klenovaya = [[2141, 2762.9], [2211.5, 2647.8]]
export const spur = [[2723.5, 2739.3], [2728.7, 2714.5], [2734.8, 2704.4]]
export const streets = { central, beryozovaya, klenovaya, kalinovaya, lesnaya, centralEast, spur }
export const lines = Object.fromEntries(Object.entries(streets).map(([name, points]) => [name, streetLine(points)]))

// The way there from the town along the lake, and on through the wood to the eastern piece.
export const shorePath = [
  [1886, 1930], [1872, 1962], [1866, 1990], [1842, 2024], [1820, 2052], [1806, 2094], [1796, 2150], [1790, 2222], [1784, 2262], [1785, 2304], [1791, 2334], [1804, 2366],
  [1834, 2430], [1841, 2460], [1852, 2490], [1873, 2524], [1899, 2560], [1920, 2588], [1936.9, 2609.1],
]
// Keep the last hollow just inside the southern boundary, all the way to the turn in Tsentralnaya.
export const woodPath = [[2304, 2747], [2322, 2756], [2346, 2759], [2378, 2768], [2412, 2776], [2446, 2774], [2482, 2779], [2505, 2783], [2523, 2783.6], centralEast[1]]
// Footpaths between the plots. Widen the last few steps on the wet
// bank and centre the worn tread on the first plank of each pier.
export const piers = [{ from: [2048, 2753.6], to: [2040.4, 2768.6], wide: 1.15 }, { from: [2076.4, 2796], to: [2073.4, 2801.5], wide: 3 }]
function pierPath(points, width, { from, wide }) {
  const [x, z] = points.at(-1), [a, b] = from
  const t = 1.7 / hypot(a - x, b - z), bank = [a + t * (x - a), b + t * (z - b)]
  return [{ points: [...points, bank], width }, { points: [bank, from], width: min(1.65, wide + .14) }]
}
// At the head of Klenovaya the last steps run along the two shed doors.
const shedPath = [klenovaya.at(-1), [2217.5, 2639], [2219.7, 2633.56], [2220.61, 2631.23]]
export const footpaths = [
  { points: shorePath, width: 1.15 }, { points: woodPath, width: 1.05 },
  ...pierPath([[2071.6, 2714.4], [2064, 2734], [2058, 2745]], 1.1, piers[0]),
  // Come down from Tsentralnaya through the gap east of the tall trees.
  ...pierPath([[2118, 2743.8], [2113.4, 2750.6], [2110.8, 2756.9], [2107, 2762], [2094, 2774], [2084, 2786]], 1, piers[1]),
  { points: shedPath, width: 1.1 },
  // Round the corner of the blue cottage on Lesnaya before turning into the wood.
  { points: [[2289, 2719], [2294.8, 2731.6], [2297, 2735], [2300.5, 2739.5], woodPath[0]], width: 1.1 },
]

// ----- Houses: [x, z, length along the ridge, depth, angle of the ridge, roof, kind, more] -----
// h house, k house with a broken roof, t house with an upper floor, s shed, g greenhouse.
const rows = [
  // Upper Tsentralnaya.
  [1974.5, 2585, 7, 5.5, -.62, 0x9b8f78, 'k'], [1973.5, 2594, 6, 5, -.7, 0xa39a8e, 'h'], [1965, 2593, 4.5, 4, -.7, 0xb8b3ac, 's'], [1996.5, 2586, 5, 5, -.6, 0x7d4350, 'h'],
  [1995, 2598, 11.5, 6.6, .75, 0xd6d2c8, 'h', { slate: true }], [2003.8, 2603.5, 6, 3.5, .85, 0x9aa3a3, 's'], [2004, 2615.5, 7, 5.5, .75, 0x6a4a47, 'k'], [2006.5, 2600.5, 3, 2.4, .75, 0, 'g'],
  [2010.5, 2597, 2, 1.6, .75, 0xe4e4de, 's'], [2023, 2597, 4.5, 4, -.6, 0x7b7680, 's'], [2028.5, 2609.5, 4.5, 4, -.6, 0xb46a5c, 'h'], [2037.5, 2616, 6.5, 5, .8, 0xe8e8e4, 'h'],
  [2033.5, 2624.5, 7, 3.4, -.72, 0, 'g'], [2048, 2628.5, 9, 6, .8, 0xc9cfa2, 'h', { slate: true }], [2051, 2611.5, 4.5, 4.5, -.5, 0xb0463c, 'h'], [2054.5, 2621, 4, 4, .8, 0xd8d0c0, 's'],
  [2019.5, 2629, 6.5, 6, -.75, 0xc94a55, 'k'], [2034, 2647, 6.5, 6.5, -.75, 0x9d9a9a, 'k'], [2049.5, 2641, 3, 2.4, -.7, 0xb8c4d6, 's'], [2054, 2646, 3, 2.4, -.7, 0xb8c4d6, 's'],
  [2014.5, 2654, 4, 3.6, .78, 0xa7765f, 's'], [2037.5, 2654.6, 5, 2.8, -.75, 0xb08876, 's'], [2041.6, 2661.4, 3, 3, -.75, 0x5c3a38, 's'],
  // Beryozovaya.
  [2075, 2683, 7.5, 6, .4, 0xc3cdea, 'h', { paint: 0 }], [2090, 2643, 6, 6, .5, 0x4f4340, 'k'], [2110, 2656, 10, 8, .5, 0x473f3e, 't', { wall: 5 }], [2091.7, 2671.4, 3.6, 3, 1.2, 0x9a5138, 's'],
  [2098, 2694, 5, 3.5, .5, 0xa7aaa0, 's'], [2131, 2671, 10, 9, -1, 0xa0614a, 't', { wall: 0 }], [2123.2, 2663.4, 6, 3, -1.1, 0, 'g'], [2130.4, 2656.4, 2.4, 2.4, -1, 0xe6e6e0, 's'],
  [2156, 2658, 7, 6, .15 - PI / 2, 0xa8a29c, 'h'], [2163, 2650, 2, 2, .15, 0xe6e6e0, 's'], [2158.4, 2672, 11, 2.4, -1.4, 0, 'g'], [2096, 2720, 7, 4, -1.05, 0x83a09a, 'h'], [2115.4, 2713.6, 5, 2.8, -1.1, 0x8fa0b0, 's'],
  [2118.8, 2699.6, 8, 4.2, -1.1, 0xd7dee6, 'h', { slate: true }], [2111.4, 2704.8, 7, 6, .5, 0xd5cfc8, 'h'], [2134.5, 2698.4, 7, 6.5, -1, 0xcdc3b6, 'k'], [2137, 2690.8, 5, 2.6, .55, 0x8f8a86, 's'],
  [2149, 2696, 8, 2.8, -1.1, 0, 'g'], [2127.5, 2714.5, 6, 6, -1, 0xd2d0cb, 'k'], [2139.5, 2722, 5, 3, -1, 0xb8ada0, 's'], [2137, 2733.5, 8.5, 6.5, -.8, 0xe0574f, 'k', { wall: 5 }],
  [2134, 2744.5, 5, 4.5, -.8, 0xd9544c, 'h'], [2123, 2736, 4, 4, -.8, 0x6f6866, 's'], [2146.8, 2734.6, 5.5, 3.4, -1, 0xd9dce0, 's'], [2154.6, 2722.4, 5.4, 4.6, -1, 0xe0605a, 'h'], [2153, 2707.6, 4, 4, -1, 0x51403c, 'h'],
  // Klenovaya, east side, up to Kalinovaya.
  [2176, 2664.5, 6, 4, .7, 0xa4553f, 'h'], [2182.5, 2673, 6.5, 6, -1, 0xbcb3a6, 'k'], [2176.5, 2687, 8, 6.5, -1.05, 0xa9c4da, 'h', { wall: 2 }], [2168.6, 2696.8, 6, 4, -.3, 0x6b3f3c, 's'], [2161.5, 2690, 3, 3, -1, 0xb5a190, 's'],
  [2168, 2684, 4, 2.4, -1.05, 0, 'g'], [2192.5, 2694, 8, 6.5, .55, 0x5e3d3b, 'k', { wall: 5 }], [2182.4, 2714.6, 6, 3.2, -1.1, 0xb8b0ab, 's'], [2187, 2716.2, 6, 2.8, -1.1, 0xb8b0ab, 's'], [2182, 2728.5, 6, 4, -1, 0xb0a79c, 'h'],
  [2156.4, 2747.6, 3, 2.4, -1, 0x9db8c9, 's'], [2160.4, 2742.6, 5, 2.4, -1, 0xb9b1a6, 's'], [2189, 2742.5, 6, 4, .85, 0xc7c1bb, 'h'], [2154.5, 2762, 5, 3.5, -1, 0xd0c9c1, 'h'], [2179.2, 2757.6, 6, 6, -1, 0xa79c96, 'k'],
  [2189.4, 2754.4, 6, 3.4, -.95, 0, 'g'], [2158, 2771.7, 5.5, 5, .7, 0x95413a, 'h'], [2164.5, 2779.5, 7, 5.5, .8, 0xb8434a, 'h'], [2176, 2771.5, 5, 4, .6, 0xc6c6c0, 'h'], [2189.8, 2774.2, 4, 2.6, .55, 0xb9c0b5, 's'],
  [2214, 2665, 6.5, 6, .5, 0xc4b9a4, 'h'], [2223, 2668.5, 6, 2.8, -1.15, 0, 'g'], [2232, 2669.5, 7, 6.5, -1, 0x8a7d80, 'k'], [2223, 2633.5, 5, 4, -1.2, 0x554642, 's'], [2207.5, 2687.5, 5, 2.2, .6, 0xdedfda, 's'],
  [2213.5, 2697, 11, 6, .9, 0x744844, 'h', { wall: 3 }], [2218, 2706, 7, 5, .6, 0xb9b5ae, 'h'], [2212.6, 2719.6, 8.5, 3.4, -1.05, 0xb3a897, 's'], [2224.6, 2703.6, 2.4, 2.2, -1, 0xd8d6cf, 's'],
  // Kalinovaya, east side, up to Lesnaya.
  [2234.4, 2688.8, 3.4, 3, -1, 0xd7e0ea, 's'], [2251.5, 2696, 7, 6, .75, 0xa09ca0, 'h'], [2254, 2707, 7, 4, .85, 0xe6dfa0, 'h'], [2265, 2696, 7, 5.5, .95, 0xc2c4c3, 'h', { slate: true }], [2271.6, 2702, 3.4, 2.4, -1, 0xe6e6e0, 's'],
  [2243.4, 2702.4, 3, 2.8, -1, 0xa9a196, 's'], [2242, 2720, 10, 8, .75, 0xd2d4d4, 't', { wall: 0, slate: true }], [2258.5, 2722, 6, 6, .3, 0xd9c6b8, 'k'], [2256.5, 2735, 5.5, 5, .35 - PI / 2, 0xd05560, 'h'],
  [2245.5, 2741, 7, 6, -1, 0xcbc8c4, 'k'], [2253.8, 2744.4, 5, 4, -1, 0xaba295, 's'], [2215.8, 2737.8, 15, 3.8, -.93, 0, 'g'], [2211, 2757.5, 7.5, 5, -1, 0xcfc9c3, 'h'], [2243.5, 2765, 7, 5, -1, 0xcac5be, 'h'],
  [2185, 2784, 6, 4, -1, 0xd0cfc8, 'h'], [2196.5, 2781, 7.5, 7, -1, 0x9dbcd6, 'k', { wall: 2 }], [2192.4, 2789, 5, 3.2, -.7, 0xc5cac6, 's'], [2204.8, 2777.8, 3, 2.6, -1, 0x7a5a4c, 's'], [2211.5, 2780, 7, 6.5, .5 - PI / 2, 0x2f3fc0, 'h', { wall: 5 }],
  [2215.6, 2770.6, 5, 4.6, .6, 0x746a66, 's'], [2202, 2795, 7, 4, -1, 0xc9c6c2, 'h'], [2231.6, 2783.6, 8, 6, -1, 0xd8d2c4, 'h', { slate: true }], [2221, 2798, 4, 3.4, .5, 0xd9b9b0, 's'],
  // Lesnaya, east side.
  [2260.2, 2782.6, 9, 7, .7, 0x6f4b47, 'k', { wall: 3 }], [2254.9, 2794.4, 5, 4, -1, 0xd0d4d2, 's'], [2282, 2747, 8.5, 7, .55, 0xc9c2b9, 't', { slate: true }], [2275.4, 2753.4, 6.4, 2.8, .65, 0, 'g'], [2272, 2767, 6, 4, -.9, 0xcfccc8, 'h'],
  [2280, 2774, 11, 9, .6, 0xa78f86, 't', { wall: 5 }], [2290, 2784, 5.5, 3, -.35, 0xe0e0da, 's'], [2305, 2791, 10, 8, .06 - PI / 2, 0x9b9894, 'k', { id: 1430498984, wall: 4 }], [2273, 2791, 5, 4, -.8, 0x8c9088, 's'],
  [2300, 2731, 5, 4, -1, 0xb5d0e6, 'h', { wall: 2 }], [2307.4, 2737.2, 3, 2.8, -1, 0xd8c4b8, 's'], [2313, 2769.5, 3, 2.4, .1, 0xddd6c2, 's'],
  // The clearing at the upper end of Lesnaya.
  [2341, 2727, 9, 9, -.5, 0xb24a45, 't', { wall: 0 }], [2356.5, 2718.5, 6, 6, -1, 0xa79d9c, 'k'], [2353, 2708.5, 4, 3.5, .6, 0xefeaa8, 's'], [2347, 2695.5, 7, 4.5, -.75, 0xb9c3ba, 'h'], [2355.4, 2694, 6.5, 6, .9, 0x8f403c, 'h'],
  [2355, 2671.5, 6.5, 5.5, .55, 0x9b8d86, 'h'], [2327.4, 2699.8, 4, 4, .8, 0x4d4440, 's'],
  // By the landing.
  [2054.6, 2740.2, 5, 4.6, .3, 0x6f93d8, 'h', { id: 1496495947, wall: 2 }],
  // The eastern piece of Tsentralnaya.
  [2530, 2758, 7.5, 7, .3, 0xb5aba6, 'k', { id: 1496495716 }], [2581, 2743, 8, 7.5, 1.05, 0xb9b0aa, 'k', { id: 1496495717 }], [2586.6, 2738, 3, 2, 1.05, 0xe2e2dc, 's'], [2600, 2774.5, 6.5, 3.4, 0, 0, 'g'],
  [2593, 2792, 7.5, 3.6, 1.45, 0xa8a5b0, 'h', { id: 1496495718 }], [2621, 2771, 8, 4, 1.45, 0x5e4440, 'h'], [2612, 2779.6, 5, 2, 0, 0xb4b0a6, 's'], [2622.5, 2789, 9, 6, 1.4, 0x9c4a44, 'h', { id: 1496495721 }],
  [2648.5, 2760, 9, 8, -.33, 0x9b3f3d, 't', { id: 1496495719, wall: 0 }], [2647.6, 2770, 6, 3, 1.3, 0xbfbab0, 's'], [2644.5, 2789, 7, 6, -.1, 0xb94a48, 'k', { id: 1496495722, wall: 5 }], [2669.6, 2749.6, 6, 2.4, -.3, 0, 'g'],
  [2678.8, 2749.8, 6, 4, -.2, 0xdf4a35, 's'], [2679.5, 2764.5, 10, 6, 1.4, 0xb85240, 'h', { id: 1496495720 }], [2680.5, 2797.4, 8, 6, -.1, 0xc9c9c7, 'h', { id: 1496495723, slate: true }], [2694.5, 2765, 7, 3, 1.4, 0, 'g'],
  [2713, 2746.6, 8.5, 7, 0, 0x7a5c56, 'k', { wall: 5 }], [2701.6, 2743, 3, 3, -.2, 0xb0a99a, 's'], [2712.5, 2757, 5.5, 1.6, -.25, 0xe0e0da, 's'], [2721.6, 2781, 5, 4.5, 1.4, 0xa85a45, 'h'],
  [2717.6, 2791.5, 6, 5, 1.4, 0x6e2c30, 'h', { id: 1496495724 }], [2725.6, 2790, 5, 4.4, 1.4, 0xa8a4a0, 's'], [2636, 2726, 7, 5, .9, 0xa9a7a6, 'h'], [2634, 2718.6, 4, 3, .9, 0x57504a, 's'],
  [2652, 2719, 6, 3, 1.45, 0, 'g'], [2666, 2715.6, 8, 4, -.05, 0xe3e1d8, 'h'], [2730.4, 2731.4, 4, 3, 1.45, 0x9b958a, 's'],
]
// Boards of the walls and the trim round windows: ochre, green, blue, brown, grey, cream, red-brown.
const paints = [[0xbd9a5e, 0xf0ece0], [0x7d9a74, 0xece8da], [0x86a2b6, 0xf0eee6], [0x8d6b4b, 0xe0d9c6], [0x9d9587, 0xcfc8b6], [0xc8b98f, 0xefe9da], [0x9c6549, 0xe6dfcf]]
const nearest = (x, z, list = Object.values(lines)) => {
  let best = null
  for (const line of list) {
    const [s, off] = line.along(x, z), t = max(0, min(line.length, s)), [a, b, angle] = line.spot(t), d = hypot(a - x, b - z)
    if (!best || d < best.d) best = { line, s: t, off, x: a, z: b, d, angle }
  }
  return best
}
function build([x, z, w, d, a, roof, kind, more = {}], i) {
  const r = k => wave(17 * i + k), near = nearest(x, z), shed = kind === 's', small = shed || w * d < 22
  // The front, or a gable, looks at the street.
  const along = (near.x - x) * cos(a) + (near.z - z) * sin(a), across = (near.z - z) * cos(a) - (near.x - x) * sin(a)
  if (across < 0) a += PI
  const gabled = abs(along) > abs(across), towards = along * (across < 0 ? -1 : 1) > 0 ? 'right' : 'left', away = towards === 'left' ? 'right' : 'left'
  const [tint, trim] = paints[more.wall ?? floor(paints.length * r(1))], pane = ['sash', 'plain', 'cross', 'sash'][floor(4 * r(2))]
  const h = {
    id: more.id ?? i + 1, ...site(x, z, w, d, a), foot: shed ? .1 : .3, over: shed ? .22 : .42, paint: more.slate ? 1.9 : 2.3, walls: 'planks',
    tint: shed ? [0x8b8172, 0x7c6a54, 0x93897a, 0x6f6153][floor(4 * r(3))] : tint, trim: shed ? 0x6e6656 : trim, white: !shed && r(4) > .5, roof, front: [], back: [], left: [], right: [],
  }
  h.gable = shed ? h.tint : r(5) > .6 ? paints[floor(paints.length * r(6))][0] : tint
  if (shed) {
    Object.assign(h, { eave: 1.95 + .3 * r(7), rise: min(1, .2 + .17 * d) })
    h.front = w > 4.6 ? [[-w / 4, .85, .05, 1.8, 'dark'], [w / 4, 1.3, .05, 1.8, r(8) > .5 ? 'green' : 'dark']] : [[0, .82, .05, min(1.78, h.eave - .1), 'dark']]
    return h
  }
  if (kind === 'k') Object.assign(h, { eave: 2.35 + .15 * r(7), rise: 3 + .25 * r(8), knee: [.16 * d, 2.05] })
  else if (kind === 't') Object.assign(h, { eave: 4.5 + .2 * r(7), rise: d * (.24 + .06 * r(8)) })
  else Object.assign(h, { eave: 2.35 + .25 * r(7), rise: d * (.3 + .13 * r(8)) })
  const window = (u, wide = .8 + .3 * r(9), sill = .85) => [u, wide, sill, sill + 1.2, pane]
  const wall = (long, n, door) => {
    const step = long / n, list = []
    for (let j = 0; j < n; j++) { const u = -long / 2 + step * (j + .5); list.push(j === door ? [u, .88, .02, 2.02, 'door'] : window(u)) }
    return list
  }
  const count = long => long < 4.6 ? 1 : long < 8.2 ? 2 : 3
  const street = gabled ? towards : 'front', side = gabled ? 'front' : towards
  const size = { front: w, back: w, left: d, right: d }
  h[street] = wall(size[street], count(size[street]))
  h[side] = wall(size[side], max(2, count(size[side])), floor(2 * r(10)))
  if (size[side] < 3.4) h[side] = [[0, .85, .02, 2.02, 'door']]
  if (!small && r(11) > .3) h[gabled ? away : 'back'] = wall(size[gabled ? away : 'back'], 1)
  // Attic windows, and the upper floor.
  const top = h.eave + (kind === 'k' ? .5 : .32)
  if (kind === 't') for (const face of [street, side]) h[face].push(...wall(size[face], count(size[face])).map(([u, , , , k]) => [u, .9, 3, 4.15, k]))
  else if (kind === 'k' || h.rise > 1.75) for (const face of ['left', 'right']) if (face === towards || r(12) > .4) h[face].push([0, .8, top, top + (kind === 'k' ? 1.05 : .72), 'plain'])
  if (more.id === undefined ? r(13) > .42 : r(13) > .25) h.chimneys = [[(r(14) > .5 ? 1 : -1) * w * .22, .35]]
  return h
}
export const houses = rows.map(build).filter((_, i) => rows[i][6] !== 'g')
export const greenhouses = rows.filter(r => r[6] === 'g').map(([x, z, w, d, a]) => ({ ...site(x, z, w, d, a), high: 1.55 + .22 * d }))
const known = new Set(houses.filter(h => h.id > 1e6).map(h => h.id))
export const isGardenStreetHouse = id => id > 1e6 && known.has(id)

// Open tanks and barrels for rain water: [x, z, radius, height, colour].
export const tanks = [[2176, 2712.5, 1.1, 1.3, 0x4fb3b5], [2572, 2756, .9, 1.2, 0xe6e7e2], [2009.6, 2611.2, .32, .9, 0x3f6f8f], [2127.6, 2680.4, .32, .9, 0x4a4f52], [2205.4, 2702.6, .32, .9, 0x3a6b4a], [2264.9, 2759.2, .32, .9, 0x3f6f8f], [2656.4, 2765.8, .32, .9, 0x4a4f52]]
// Dug ground: middle, length and width, angle. Rows of potatoes and cabbage run along the length.
export const plots = [
  [1991, 2627, 8, 6, .78], [2003, 2630.6, 8, 7, -.72], [2011.4, 2640, 9, 5.4, -.72], [2084, 2662.4, 8, 5, .55], [2149, 2672, 8.4, 6, -1.35], [2141.4, 2701.6, 6, 5, -1], [2268.4, 2736, 9, 8.4, -.98], [2243, 2731, 5, 7, -.4],
  [2237.2, 2747.4, 8, 6.6, -.62], [2333, 2706.4, 12, 10, -.72], [2230, 2723.4, 9, 6.4, -.95], [2181, 2747.6, 5, 4.6, -.95], [2297, 2796, 7, 4.6, 1.5], [2657, 2733, 11, 7, -.3], [2634, 2761.8, 5.4, 9, -.05], [2668, 2762, 6, 5, -.2], [2704, 2763, 6, 8, 1.4], [2606, 2768.4, 6, 3.4, -.2],
].map(([x, z, w, d, a]) => site(x, z, w, d, a))
// Raised beds: [x, z, angle, length, width].
export const beds = [
  [2093, 2688.4, .5, 5, 1.2], [2094.2, 2686.2, .5, 5, 1.2], [2169, 2766.4, -1, 4, 1.1], [2166.8, 2765, -1, 4, 1.1], [2228, 2752.4, -1, 5, 1.2], [2225.8, 2751, -1, 5, 1.2], [2295.4, 2770.4, -.2, 5, 1.2], [2295, 2768.2, -.2, 5, 1.2],
  [2026, 2618, -.72, 6, 1.2], [2024.4, 2616.2, -.72, 6, 1.2], [2022.8, 2614.4, -.72, 6, 1.2], [1984.6, 2603.6, -.72, 6, 1.2], [1983, 2601.8, -.72, 6, 1.2], [2699.4, 2756.4, -.2, 4.6, 1.1], [2699, 2754.2, -.2, 4.6, 1.1],
]
// The view of 2016 shows one red vehicle, on Lesnaya. Its kind is a guess.
export const cars = [[2258.2, 2766.8, -1, 0xa63a2c, 'van']]
export const woodpiles = [[2101.6, 2665.6, .5, 3.4], [2151.6, 2664.6, -1.4, 2.6], [2248.8, 2711.6, .75, 3], [2288, 2752.6, .55, 3], [2001.6, 2609.2, .8, 2.6], [2654.8, 2752.6, -.33, 3], [2333.6, 2720.6, -.5, 3]]

// ----- The landing: planks out to the open water, and a boat pulled up beside them -----
export const lakeLevel = 8
export const boat = [2049.6, 2764.4, 1.9]
// The outer edge of the reeds along the gardens, with open water on its left, and the wet flat by the piers.
export const reedBelt = [[1836, 2498], [1882, 2565], [1896, 2600], [1903, 2618], [1927, 2672], [1945, 2713], [1968, 2730], [1999, 2750]].reverse()
export const wetFlatRing = [[2030, 2757], [2050, 2753], [2064, 2756], [2084, 2762], [2094, 2774], [2096, 2801], [2070, 2801], [2050, 2786], [2036, 2772]]
// Sand and gravel where cars turn. The landing takes over from Beryozovaya, this many metres from
// the end of the street, and widens on the way down to the water.
export const landing = 29
const start = lines.beryozovaya.spot(landing).slice(0, 2)
export const sands = [
  { points: [start, [2030.3, 2724.2]], width: 5.8 }, { points: [[2030.3, 2724.2], [2024.6, 2734.4]], width: 6.6 }, { points: [[2024.6, 2734.4], [2018.6, 2746], [2017.5, 2749.4]], width: 7.4 },
]
export const pads = [
  { points: [[2066, 2679.4], [2060, 2682.4]], width: 3.6 }, { points: [[2101, 2666.6], [2105.6, 2665.6]], width: 3.6 }, { points: [[2169, 2708.2], [2174, 2700]], width: 3.6 }, { points: [[2240.4, 2692], [2246.6, 2685.4]], width: 5 },
  { points: [[2262.4, 2764.6], [2255.6, 2771]], width: 3.2 }, { points: [[2147.6, 2776.6], [2151.6, 2783.4]], width: 4 }, { points: [[2612, 2757], [2616.4, 2762.4]], width: 3.4 }, { points: [[2674, 2743.6], [2684, 2741.4], [2685.6, 2752]], width: 3 },
]

// ----- Ground that stays clear -----
const onWay = strips([...footpaths, ...sands, ...pads].map(({ points, width }) => ({ points, reach: width / 2 - .1 })))
const here = (x, z) => z > 1900 && x > 1740 && (z > 2560 || x < 1960)
const near = (list, reach = 0) => {
  const cells = new Map(), size = 12
  for (const h of list) {
    const xs = h.ring.map(p => p[0]), zs = h.ring.map(p => p[1])
    for (let i = floor((min(...xs) - 3 - reach) / size); i <= floor((max(...xs) + 3 + reach) / size); i++) for (let j = floor((min(...zs) - 3 - reach) / size); j <= floor((max(...zs) + 3 + reach) / size); j++) {
      const key = i * 4096 + j
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key).push(h)
    }
  }
  return (x, z) => cells.get(floor(x / size) * 4096 + floor(z / size)) ?? []
}
const built = near([...houses, ...greenhouses, ...plots])
const bits = near([...beds.map(([x, z, a, w, d]) => site(x, z, w, d, a)), ...woodpiles.map(([x, z, a, w]) => site(x, z, w, 1, a)), ...tanks.map(([x, z, r]) => site(x, z, 2 * r, 2 * r, 0))])
export function onGardenFloor(x, z, margin = 0) {
  if (!here(x, z)) return false
  return onWay(x, z, margin) || built(x, z).some(h => h.contains(x, z, .15 + margin)) || bits(x, z).some(h => h.contains(x, z, .05 + margin))
}
export const onHouse = (x, z, margin = 0) => built(x, z).some(h => h.contains(x, z, margin))
export const onPlot = (x, z) => built(x, z).some(h => !h.high && !h.eave && h.contains(x, z, 0))
// The open gardens. No tree of the map's own stands there, only those below.
export const gardens = [
  [[1947, 2597], [1962, 2574], [1986, 2567], [2000, 2577], [2014, 2587], [2030, 2592], [2048, 2603], [2060, 2614], [2061, 2636], [2055, 2650], [2043, 2666], [2028, 2668], [1981, 2625], [1962, 2612]],
  [[2077, 2650], [2090, 2635], [2104, 2645], [2118, 2648], [2136, 2650], [2146, 2642], [2166, 2643], [2182, 2638], [2198, 2640], [2214, 2624], [2224, 2620], [2242, 2622], [2241, 2650], [2235, 2676], [2246, 2676], [2262, 2678], [2272, 2690], [2275, 2706], [2268, 2716], [2284, 2722], [2296, 2712], [2301, 2722], [2314, 2728],
    [2313, 2746], [2305, 2756], [2296, 2764], [2302, 2776], [2314, 2782], [2313, 2801], [2176, 2801], [2147, 2770], [2106, 2736], [2050, 2701], [2050, 2690], [2064, 2679], [2078, 2673]],
  [[2310, 2664], [2322, 2640], [2346, 2618], [2376, 2628], [2381, 2690], [2364, 2726], [2338, 2738], [2327, 2714], [2321, 2694]],
  [[2010, 2752], [2034, 2711], [2047, 2708], [2042, 2726], [2030, 2752]],
  [[2032, 2754], [2050, 2734], [2062, 2736], [2070, 2718], [2076, 2718], [2070, 2748], [2090, 2762], [2092, 2801], [2060, 2801], [2036, 2772]],
  [[2520, 2752], [2534, 2748], [2550, 2744], [2566, 2736], [2580, 2732], [2594, 2744], [2606, 2753], [2590, 2764], [2566, 2772], [2540, 2768], [2524, 2766]],
  [[2582, 2768], [2596, 2759], [2630, 2750], [2632, 2714], [2690, 2700], [2728, 2712], [2724, 2738], [2727, 2760], [2734, 2801], [2586, 2801], [2592, 2780]],
]
const open = gardens.map(points => patch([0, points]))
export const onGardenStreets = (x, z) => x > 1940 && z > 2560 && open.some(p => covers(p, x, z))

// ----- Fences: along both sides of every street, one kind for each plot, with a gap for the gate -----
export const fences = []
{
  const kinds = [['wire', 1.35, 0x8a8274], ['planks', 1.45, 0xc2b7a2], ['wire', 1.4, 0x7f8c7c], ['sheets', 1.75, 0x9cc0a0], ['planks', 1.25, 0xb3a184], ['wire', 1.3, 0x7d7463], ['pickets', 1.05, 0x9aa392], ['planks', 1.4, 0xa3b596], ['sheets', 1.7, 0xb87c62], ['wire', 1.35, 0x8a8274]]
  let n = 0
  const run = (name, side, from, to, off) => {
    const line = lines[name]
    for (let s = from; s < to - 6; n++) {
      const long = min(to - s, 17 + 11 * wave(900 + n)), [kind, high, tone] = kinds[floor(kinds.length * wave(1700 + 3 * n))], gate = s + long * (.3 + .4 * wave(2600 + n))
      // A fence between two plots runs back from the street.
      if (s > from && wave(4100 + n) < .8) {
        let part = []
        const [u, v, a] = line.spot(s, side * (off + .3)), deep = 15 + 9 * wave(4400 + n), split = wave(4700 + n) > .7 ? ['planks', 1.2, 0xb3a184] : ['wire', 1.25, 0x7d7463]
        const end = () => { if (part.length > 1) fences.push({ points: part, kind: split[0], high: split[1], tone: split[2] }); part = [] }
        for (let t = 0; t < deep; t += 2.4) {
          const x = u - side * t * sin(a), z = v + side * t * cos(a), other = nearest(x, z, Object.values(lines).filter(l => l !== line))
          if (built(x, z).some(h => h.contains(x, z, .6)) || other.d < 5 || onWay(x, z, .4) || z > 2799 || !onGardenStreets(x, z)) end()
          else part.push([x, z])
        }
        end()
      }
      for (const [a, b] of [[s, gate - 1.6], [gate + 1.6, s + long]]) {
        // Houses at the street take the place of the fence, and other streets keep their mouths.
        let part = []
        const end = () => { if (part.length > 1) fences.push({ points: part, kind, high, tone }); part = [] }
        for (let t = a; t < b + .1; t += 2.4) {
          const [x, z] = line.spot(min(t, b), side * (off + .5 * wave(3300 + n))), other = nearest(x, z, Object.values(lines).filter(l => l !== line))
          if (built(x, z).some(h => h.contains(x, z, .5)) || other.d < 3.6 || nearest(x, z).d < 3.1 || onWay(x, z, .3) || z > 2799 || !onGardenStreets(x, z)) end()
          else part.push([x, z])
        }
        end()
      }
      s += long
    }
  }
  run('central', -1, 33, 118, 4.6); run('central', -1, 142, 284, 4.4)
  run('beryozovaya', -1, 84, 160, 3.9); run('beryozovaya', 1, 84, 152, 3.9)
  run('klenovaya', -1, 6, 124, 3.7); run('klenovaya', 1, 8, 112, 3.7)
  run('kalinovaya', -1, 14, 130, 3.7); run('kalinovaya', 1, 14, 128, 3.7)
  run('lesnaya', -1, 124, 218, 3.7); run('lesnaya', 1, 122, 220, 3.7)
  run('centralEast', 1, 62, 196, 4.4); run('centralEast', -1, 112, 194, 4.2); run('centralEast', 1, 206, 264, 4)
}

// ----- Poles: estimates, along every street -----
export const poleRuns = [
  Array.from({ length: 8 }, (_, i) => lines.central.spot(8 + 38.6 * i, 5.4).slice(0, 2)), Array.from({ length: 4 }, (_, i) => lines.klenovaya.spot(6 + 37 * i, 3).slice(0, 2)),
  Array.from({ length: 4 }, (_, i) => lines.kalinovaya.spot(132 - 38 * i, -3).slice(0, 2)), Array.from({ length: 3 }, (_, i) => lines.lesnaya.spot(212 - 38 * i, 3).slice(0, 2)), Array.from({ length: 6 }, (_, i) => lines.centralEast.spot(42 + 38 * i, -5.6).slice(0, 2)),
]
export const lampPoles = ['0:3', '0:6', '4:3']

// ----- Trees: [x, z, height, kind] -----
export const trees = [
  // Dark trees that the picture of 2016 shows one by one.
  [2048, 2703, 11, -1], [2052.4, 2704.6, 12.4, -2], [2057, 2707.4, 10.6, -1], [2060.4, 2711.6, 9.4, -3], [2096, 2744, 15.6, -2], [2101, 2742.6, 16.8, -1], [2105.6, 2746, 15.2, -2], [2099.4, 2750.6, 14.4, -3], [2093.6, 2751, 13.2, -1], [2106.6, 2752.6, 12.6, -2],
  [2125, 2756, 12.8, -1], [2130, 2759.6, 13.6, -2], [2135, 2764, 12.4, -3], [2139.4, 2770.4, 11.6, -1], [2147.6, 2743.6, 9.4, -2], [2302.4, 2757.4, 17.4, -1], [2306.6, 2761.6, 15.8, -2], [2299, 2763, 14.2, -3], [2316, 2745, 14.6, -2],
  [2247, 2677.6, 11, -1], [2250.6, 2675, 12.6, -2], [2279.6, 2717.4, 11.4, 1], [2276.4, 2722.6, 9.2, 2], [2142.6, 2675.6, 6.4, 2], [2154.6, 2681, 7.2, 2], [2167.4, 2676.4, 7.8, 2], [2164, 2679.6, 6.4, 1],
  [2211.4, 2656.4, 6.2, 2], [2217.6, 2654.4, 7, 2], [2222.4, 2657.6, 5.8, 1], [2203.4, 2672.6, 6, 2], [2198.6, 2676.4, 5.2, 2], [2209.4, 2643.2, 4.6, 2], [2215.4, 2640, 4.2, 2], [2212.8, 2636, 5, 1], [2183.6, 2701.8, 6.6, 2],
  [2022, 2603.4, 8.4, 2], [2017.6, 2606.6, 7.6, 1], [2026.4, 2601, 9, 0], [1991, 2608.6, 6, 2], [1996.4, 2611.6, 5.4, 2], [1985.6, 2613.4, 5, 2], [2003, 2642.4, 5.6, 2], [2023.4, 2641.4, 6, 2], [2028.4, 2659, 8.8, 0], [2009.4, 2632.4, 5.4, 1],
  [2077.6, 2659.6, 6.4, 2], [2066.4, 2684.6, 6.8, 1], [2125.4, 2704.6, 6.2, 2], [2146.6, 2709.6, 6.8, 2], [2228.4, 2759.6, 6.8, 2], [2232.8, 2755.6, 6, 1], [2242, 2756.6, 5.6, 2], [2221.2, 2725.2, 5.2, 2], [2294.6, 2744.4, 6.6, 2], [2297, 2751, 7.4, 0], [2289.4, 2759, 5.8, 2],
  [2573.6, 2750, 10.4, -1], [2577.6, 2753.6, 9, -2], [2605.4, 2764.6, 5.6, 2], [2656, 2790, 11.8, -1], [2660.4, 2794.6, 12.8, -2], [2652.4, 2795.4, 10.6, -1], [2669, 2786.6, 11, -2], [2690, 2787, 7, 2], [2708.6, 2789.4, 9.6, -2], [2734.4, 2752, 11.4, -1], [2735, 2760.6, 12.6, -2], [2716.4, 2768, 7.6, 1],
]
// Apple trees, plums and lilac in the gardens, and rows of currants beside the fences.
export const bushes = []
{
  let i = 0
  const boxes = gardens.map(ring => [min(...ring.map(p => p[0])), min(...ring.map(p => p[1])), max(...ring.map(p => p[0])), max(...ring.map(p => p[1]))]), taken = trees.map(([x, z]) => [x, z, 3.4])
  for (const [k, share] of [[0, .011], [1, .011], [2, .004], [6, .009]]) {
    const [x0, z0, x1, z1] = boxes[k], many = round((x1 - x0) * (z1 - z0) * share)
    for (let j = 0; j < many; j++, i++) {
      const x = x0 + (x1 - x0) * wave(5000 + 3 * i), z = z0 + (z1 - z0) * wave(5001 + 3 * i), h = 2.9 + 2.2 * wave(5002 + 3 * i) ** 1.6
      if (z > 2798 || !covers(open[k], x, z) || nearest(x, z).d < 4.8 + .3 * h || onGardenFloor(x, z, .9 + .16 * h) || taken.some(([a, b, r]) => hypot(a - x, b - z) < r)) continue
      taken.push([x, z, 3.6])
      trees.push([x, z, h, wave(7000 + i) > .22 ? 2 : 1])
    }
    for (let j = 0; j < many * 1.3; j++, i++) {
      const x = x0 + (x1 - x0) * wave(5000 + 3 * i), z = z0 + (z1 - z0) * wave(5001 + 3 * i), a = lines.klenovaya.spot(9)[2] + (j % 2 ? 0 : PI / 2)
      for (let m = 0; m < 2 + 3 * wave(8000 + i); m++) {
        const u = x + 1.5 * m * cos(a), v = z + 1.5 * m * sin(a), h = .75 + .7 * wave(9000 + 5 * i + m)
        if (v < 2798 && covers(open[k], u, v) && nearest(u, v).d > 4.6 && !onGardenFloor(u, v, .3 + .5 * h)) bushes.push([u, v, h])
      }
    }
  }
}
// Willow and alder thickets of the damp ground between the street and the reeds and round the blue house,
// and the leaf wood on the lake side of Tsentralnaya.
{
  let i = 0
  for (const [x, z, rx, rz, stems, low] of [[2084, 2748, 9, 10, 14, 26], [2076, 2736, 6, 8, 7, 14], [2040, 2727, 6, 9, 9, 14], [2062, 2727, 5, 7, 6, 12], [2048, 2716, 7, 4, 5, 10], [2067, 2756, 7, 4, 4, 12], [2098, 2766, 7, 8, 8, 14], [2122, 2768, 13, 12, 26, 18], [2142, 2788, 13, 12, 26, 18], [2112, 2790, 13, 10, 20, 18], [1988, 2662, 9, 22, 18, 14], [2012, 2700, 10, 16, 18, 14]]) {
    for (let j = 0; j < stems + low; j++, i++) {
      const t = 2.4 * j, q = sqrt((j + .5) / (stems + low)), u = x + rx * q * cos(t), v = z + rz * q * sin(t), h = j % 3 && j < stems * 1.5 ? (stems > 17 ? 6 : 3.8) + (stems > 17 ? 5 : 3.4) * wave(15000 + i) : 0
      if (nearest(u, v).d < 4.6 || onGardenFloor(u, v, h ? .9 : .7)) continue
      if (h) trees.push([u, v, h, stems > 17 ? [2, 1, 3, 0, 2, -2][floor(6 * wave(16000 + i))] : wave(16000 + i) > .15 ? 2 : 0])
      else bushes.push([u, v, 1.1 + 1.2 * wave(17000 + i)])
    }
  }
}
// Gardens and leaf wood go on past the end of the ground. The streets leave gaps.
export const endTrees = []
{
  let i = 0
  const mouths = [2173, 2233, 2736, 2540]
  for (const [from, to] of [[2006, 2336], [2500, 2760]]) for (let x = from; x < to; x += .9 + 1.1 * wave(11000 + i++)) {
    // Alders and willows stand behind the reeds, further back.
    const wet = x < 2096, back = (wet ? 8 : 3) + 34 * wave(12000 + i) ** 1.2, z = 2800 + back, kind = wet ? 2 : [0, 2, 1, 2, -2, 3, 2, -1][floor(8 * wave(13000 + i))]
    if (mouths.some(m => abs(x - m) < 3 + .1 * back) && back < 26) continue
    if (wet && x < 2030 && back < 18) continue
    endTrees.push([x, z, (kind === 2 ? 4.5 : 7) + 5 * wave(14000 + i) + .08 * back, kind])
  }
}

// ----- The ground -----
// The survey was read from above, so closed crowns count as hills, and damp gardens lie below the level
// of the lake beside them. Open ground carries these heights, and nothing rises from there faster than
// one metre in ten. The gardens lift smoothly to a hand above the water.
const level = [
  [2262, 2696, 10.4], [2270, 2718, 9.7], [2292, 2716, 10.9], [2284, 2740, 9.8], [2304, 2732, 11.2], [2292, 2766, 9.7], [2290, 2790, 9.4], [2302, 2797, 9.3], [2316, 2672, 12.4], [2340, 2656, 12.4], [2352, 2684, 12.7], [2342, 2706, 13], [2346, 2724, 13.4], [2246, 2672, 10.8], [2238, 2650, 12.4],
  [2528, 2758, 17.4], [2546, 2785, 16.2], [2563, 2772, 15.3], [2590, 2764, 14.4], [2580, 2746, 15], [2620, 2757, 14.3], [2650, 2746, 13.9], [2640, 2724, 14.6], [2664, 2716, 14.2], [2700, 2739, 13.8], [2722, 2740, 14.1], [2728, 2712, 14.8], [2730, 2766, 14.3], [2735, 2792, 14.8], [2600, 2790, 13.8],
]
export const gardenLake = lakes => lakes?.find(([, ring]) => ring.some(([x, z]) => hypot(x - 2048, z - 2782) < 2))
export function gradeGardens(raw, lakes) {
  const lake = gardenLake(lakes)?.[1]
  if (!lake) return
  const n = round(sqrt(raw.length)), grid = 5600 / (n - 1), survey = sampler(raw.slice()), water = patch([0, lake])
  const shore = streetLine(lake), eased = []
  for (const [x0, x1, z0] of [[1944, 2440, 2560], [2440, 2800, 2620]]) for (let z = ceil(z0 / grid) * grid; z <= 2800; z += grid) for (let x = ceil(x0 / grid) * grid; x < x1 + (x1 === 2800 ? 1 : 0); x += grid) {
    const at = round(((z + 2800) * n + x + 2800) / grid)
    let h = raw[at] / 100
    if (x > 2250) for (const [a, b, top] of level) {
      const d = hypot(x - a, z - b)
      if (d > 120 || h <= top + .1 * d) continue
      const share = min(1, (120 - d) / 50)
      h += (top + .1 * d - h) * share * share * (3 - 2 * share)
    }
    if (x < 2330 && h < 11.5 && !covers(water, min(x, 2799), min(z, 2799))) {
      // Averaged over ten metres, so that the ditches of the survey fill up as well.
      let sum = 0
      for (const [u, v] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) sum += covers(water, x + u, z + v) ? h : survey(x + u, z + v)
      const mean = min(h, sum / 5), lifted = 8.72 + .55 * log(1 + exp((mean - 8.72) / .55)), away = abs(shore.along(x, z)[1])
      h = max(h, 8.24, 8.24 + (max(lifted, h) - 8.24) * min(1, max(0, (away - 3) / 14)))
    }
    raw[at] = round(100 * h)
    if (x > 2250 && abs(raw[at] - 100 * survey(x, z)) > 10) eased.push(at)
  }
  // Those slopes meet in creases. A few turns with the points around take them out.
  for (let turn = 0; turn < 3; turn++) {
    const next = eased.map(at => at % n === n - 1 || at >= n * (n - 1) ? raw[at] : (4 * raw[at] + 2 * (raw[at - 1] + raw[at + 1] + raw[at - n] + raw[at + n]) + raw[at - n - 1] + raw[at - n + 1] + raw[at + n - 1] + raw[at + n + 1]) / 16)
    eased.forEach((at, i) => { raw[at] = round(next[i]) })
  }
  // The streets have an even bed. Their height is the mean of some twenty metres of the way.
  const now = sampler(raw.slice()), bed = new Map()
  for (const [name, { length, spot, along }] of Object.entries(lines)) {
    const table = Array.from({ length: ceil(length / 4) + 1 }, (_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((sum, k) => sum + now(...spot(max(0, min(length, 4 * i + 3.4 * k)))) / 7, 0))
    const xs = streets[name].map(p => p[0]), zs = streets[name].map(p => p[1]), reach = 15
    for (let z = ceil((min(...zs) - reach) / grid) * grid; z <= min(2800, max(...zs) + reach); z += grid) for (let x = ceil((min(...xs) - reach) / grid) * grid; x <= min(2800, max(...xs) + reach); x += grid) {
      const [s, off] = along(x, z), t = max(0, min(length, s)), d = hypot(off, s - t)
      if (d > reach || covers(water, min(x, 2799), min(z, 2799)) || abs(shore.along(x, z)[1]) < 4) continue
      const i = min(table.length - 2, floor(t / 4)), k = max(0, min(1, (reach - d) / 8.5)), weight = k * k * (3 - 2 * k), at = round(((z + 2800) * n + x + 2800) / grid)
      const sum = bed.get(at) ?? [0, 0, 0]
      bed.set(at, [sum[0] + weight * weight * (table[i] + (table[i + 1] - table[i]) * (t / 4 - i)), sum[1] + weight * weight, max(sum[2], weight)])
    }
  }
  // Where two streets meet, each has its share.
  for (const [at, [sum, total, share]] of bed) if (total) raw[at] = round(raw[at] + share * (100 * sum / total - raw[at]))

  // The street bed used to end in a steep bank. Spread the climb to the first shed door over
  // the whole approach, then leave a level few steps across both thresholds.
  const foot = shedPath[0], door = shedPath.at(-2), rise = streetLine([foot, door])
  const graded = sampler(raw), low = graded(...foot), high = graded(...door)
  for (let z = ceil((door[1] - 13) / grid) * grid; z <= foot[1] + 13; z += grid) for (let x = ceil((foot[0] - 13) / grid) * grid; x <= door[0] + 13; x += grid) {
    const [s, off] = rise.along(x, z), d = hypot(off, max(0, s - rise.length))
    if (s <= 0 || d >= 13) continue
    const target = low + (high - low) * min(1, s / (rise.length - 2.4)), k = min(1, (13 - d) / 8, s / 5)
    const at = round(((z + 2800) * n + x + 2800) / grid)
    raw[at] = round(raw[at] + k * k * (3 - 2 * k) * (100 * target - raw[at]))
  }
}

// ----- What a visitor cannot walk through -----
export function gardenStreetObstacles() {
  return [
    ...houses.map(h => h.ring), ...greenhouses.map(h => h.ring),
    ...woodpiles.map(([x, z, a, l]) => ({ ring: site(x, z, l, .9, a).ring, height: 1.1 })), ...tanks.map(([x, z, r, h]) => ({ ring: squareRing(x, z, r * .85), height: h })),
    ...fences.flatMap(fenceSegments),
  ]
}
