// Priozerskoye Shosse from the plots above the railway crossing to No. 8. The road, the long
// houses, the town's stone and the verges follow the street views of September 2019. The far
// sides of Nos. 6Б, 8 and 8А follow the views of May 2025 from Zheleznodorozhnaya. Plots away from
// the road follow a satellite view read in December 2026: places, sizes and roof colours, good to
// two or three metres. Their walls, windows and heights are estimates, as are all the kinds of trees.
import { site } from './allotmentPlan.js'
import { pineRoad, toLine, vergePlanter } from './highway.js'
import { bySquares } from './patches.js'
import { streetLine } from './streetLine.js'

const { hypot, atan2, cos, sin, min, max, PI } = Math

// Metres from the southern end of the mapped road. Offsets are positive to the northeast.
const measured = new WeakMap()
export function southRoad(data) {
  const line = pineRoad(data.roads)?.line
  if (!line) return null
  if (!measured.has(line)) measured.set(line, streetLine(line))
  return { line, ...measured.get(line) }
}

// Strips of forest highway in this colour get the smooth pale coat of 2019.
export const smoothTar = 0xeeeae4
// The same on Tsentralnaya, where dust from the gardens has turned it brown.
export const wornTar = 0xd2c9bd

// ----- The long plastered houses -----
// +u runs along the front, left to right for a visitor facing it. +w points out.
const place = (id, x, z, dx, dz, length, depth, base) => {
  const a = atan2(dz, dx), c = cos(a), s = sin(a)
  return {
    id, x, z, a, length, depth, base,
    at: (u, w) => [x + c * u - s * w, z + s * u + c * w],
    from: (X, Z) => [(X - x) * c + (Z - z) * s, (Z - z) * c - (X - x) * s],
  }
}
const row = (from, to, n, wide = 1.12, kind = 'white', sill = .95, head = 2.3) =>
  Array.from({ length: n }, (_, i) => { const u = from + (to - from) * i / (n - 1 || 1); return [u, u + wide, sill, head, kind] })
const ochre = 0xc8b187, cream = 0xdcd6c6, grey = 0xb9b2a2
const green = 0xa2bbb3, sand = 0xc5a379
// From the landing down to the lane. The walker uses the same slabs as the model.
function entrance(u, finish, before, after) {
  const front = [...before, [u - .52, u + .52, .05, 2.11, finish], ...after]
  const steps = [[0, .78, .02], [.78, 1.09, -.135], [1.09, 1.4, -.29]].map(([from, to, y]) => ({
    l: u - .81, r: u + .81, from, to, y,
  }))
  return { front, steps }
}
// No. 6А has an open entry on the left and an enclosed bay on the right.
// Heights are relative to the house, including over the sloping bank.
function boardPorch(l, r, deep) {
  const open = l + 1.2, high = 2.15, rise = .95
  return {
    l, r, deep, high, door: 'steel',
    roof: { run: (r - l) / 2 + .22, peak: high + rise + .06, fall: rise + .12, lip: deep + .3 },
    open, entry: (l + open) / 2, floor: .008,
    posts: [[l, deep], [open, deep], [r, deep], [l, .05]], postWidth: .1,
    rail: { width: .14, depth: deep + .13, top: .96 },
    treads: [0, 1].map(i => ({
      mid: deep + .17 + .33 * i, y: -.15 * (1 + i), width: 1.34, depth: .35, thickness: .035, lip: .02,
    })),
    stake: { u: r + 5.4, w: 1.5, radius: .035 },
  }
}
export const longHouses = [
  // 6А. The southern half is ochre, the northern half whitish. A board porch near the south end.
  {
    ...place(171779346, 94.7, 33.9, 9.3, 19.7, 21.8, 12.2, 26.36), eaves: 2.95, ridge: 5.75, coat: [[0, 11.2, cream], [11.2, 21.8, ochre]], ends: [ochre, cream], back: ochre,
    front: [...row(1.1, 9.1, 4, 1.05, 'brown'), ...row(12.1, 15, 2, 1.05, 'brown'), [20.3, 21.2, 1.05, 2.2, 'brown']],
    right: [[8.2, 9.05, 1, 2.05, 'brown']], left: [[5.4, 6.4, .95, 2.2, 'white']], rear: row(1.6, 19, 6, 1.05, 'white'),
    porch: boardPorch(15.6, 18.4, 2.3), skirt: true, pipe: [12.6, .9], chimneys: [], moss: .08,
  },
  // 8. Cream plaster, white windows and a mossy roof. The red door is in the south end.
  {
    ...place(171779339, 79.6, -2.1, 8.9, 19.8, 21.7, 11.7, 25.98), eaves: 2.95, ridge: 5.7, coat: [[0, 21.7, cream]], ends: [cream, cream], back: grey,
    front: row(1.5, 19.1, 7), right: [[2.2, 3.3, .95, 2.3, 'white'], [5.6, 6.5, .05, 2.1, 'red']], left: [[5.2, 6.3, .95, 2.2, 'white']], rear: row(13, 19.2, 3),
    // A closed veranda under a lower roof on the yard side.
    annex: { l: 2.6, r: 10.4, deep: 3, high: 2.35, coat: grey, tint: [1.02, .98, .9], holes: [[1.2, 2.4, .9, 2, 'white'], [3.6, 4.5, .05, 2.02, 'plank'], [5.2, 6.6, .95, 1.95, 'dark']] },
    chimneys: [[15.8, 1.1, .5]], moss: .45,
  },
  // 6Б. Ochre plaster, dark red frames, and a grey annex under a red sheet roof at the south end.
  {
    ...place(171779342, 131.2, 17.6, 9.4, 20, 22.1, 11.8, 24.92), eaves: 2.95, ridge: 5.9, coat: [[0, 22.1, ochre]], ends: [ochre, ochre], back: ochre,
    front: [...row(1.2, 5.2, 2, 1.05), ...row(8.4, 14.8, 3, 1.12, 'brown')], right: [[8.4, 9.5, .95, 2.3, 'white']], left: [[3.2, 4.3, .95, 2.3, 'white']], rear: row(1.6, 19.2, 6, 1.1),
    annex: { l: 15.8, r: 22.1, deep: 2.6, high: 2.2, coat: grey, tint: [.86, .3, .3], holes: [[.7, 1.6, .05, 2, 'plank']], front: true },
    chimneys: [[5.4, .9, .5]], moss: .12,
  },
  // 8А. Rebuilt in parts: a gambrel roof in the west, old slate in the middle, brown sheets in the east.
  {
    ...place(171779350, 119.8, -6.4, 20.6, -10.1, 22.9, 12.2, 24.22), eaves: 2.9, ridge: 5.6, coat: [[0, 7.4, 0xe9e6da], [7.4, 13.2, grey], [13.2, 22.9, cream]], ends: [cream, 0xe9e6da], back: cream,
    front: [...row(1.4, 4.8, 2), ...row(8.4, 11, 2, 1.05), ...row(14.4, 20.6, 3)], right: [[5.4, 6.5, .95, 2.3, 'white']], left: [[2, 3.1, .95, 2.3, 'white'], [7.6, 9.8, .3, 2.25, 'dark']], rear: row(1.6, 20, 6),
    roofs: [
      { l: 0, r: 7.4, tint: [.62, .34, .27], ridge: 7.1, knee: [2.1, 5.7], gable: [5.35, 6.95, 4, 5.3], boards: 0xe2dfd2 },
      { l: 7.4, r: 13.2, tint: [1.12, 1.12, 1.1] }, { l: 13.2, r: 22.9, tint: [.58, .33, .3], ridge: 6 },
    ],
    chimneys: [[10.6, .9, .5]], moss: 0,
  },
  // Two more one-storey houses off the highway. Only the footprints are mapped.
  // Keep the town model's colours and estimate the openings and rooflines from
  // the neighbouring plastered houses. Put the entrances on the high side.
  {
    ...place(171779340, 157.6, -22.8, 19.4, -9.4, 21.56, 12.3, 25.52), eaves: 2.96, ridge: 5.82,
    coat: [[0, 21.56, green]], ends: [green, green], back: green,
    ...entrance(18.5, 'red', row(1.25, 14.36, 5), [[19.61, 20.61, .95, 2.23, 'white']]),
    right: row(2.2, 8.7, 2), left: row(2.1, 8.8, 2, 1.12, 'brown'), rear: row(1.3, 19.2, 7, 1.12, 'brown'),
    roofs: [{ l: 0, r: 21.56, tint: [.94, .98, .96] }], chimneys: [[6.3, .81, .47], [16.2, .89, .45]], moss: .18,
  },
  {
    ...place(166152613, 251.7, 80.2, 9.3, 21, 22.97, 11.68, 19.15), eaves: 2.96, ridge: 5.8,
    coat: [[0, 22.97, sand]], ends: [sand, sand], back: ochre,
    ...entrance(4.25, 'steel', [[1.2, 2.36, .95, 2.3, 'brown']], row(6.3, 20.6, 5, 1.15)),
    right: row(2.3, 8.2, 2), left: [[5.22, 6.41, .95, 2.3, 'brown']], rear: row(1.65, 20.15, 6),
    roofs: [{ l: 0, r: 22.97, tint: [.86, .57, .43] }], chimneys: [[8.3, .93, .5]], pipe: [17.2, .82], moss: .08,
  },
]
const longIds = new Set(longHouses.map(h => h.id))
const footing = h => [[-.1, .1], [h.length + .1, .1], [h.length + .1, -h.depth - .1], [-.1, -h.depth - .1]].map(p => h.at(...p))
const annexRing = h => {
  const { l, r, deep, front } = h.annex, [u, U] = front ? [l, r] : [h.length - r, h.length - l], [w, W] = front ? [0, deep] : [-h.depth, -h.depth - deep]
  return [[u, w], [U, w], [U, W], [u, W]].map(p => h.at(...p))
}
const porchRing = ({ at, porch: { l, r, deep } }) => [[l, 0], [r, 0], [r, deep], [l, deep]].map(p => at(...p))

// The first two corners are at the eave, the last two at the ridge.
// Project the width of the head (or ball) onto the rise of the sheet.
export function canopySheet(ring, ridge, fall, thickness) {
  const [[a, b], , , [x, z]] = ring, dx = x - a, dz = z - b, run = hypot(dx, dz)
  return {
    ring, to: ridge,
    underside(X, Z, feet, radius) {
      const d = ((X - a) * dx + (Z - b) * dz) / run
      const height = t => ridge - fall + fall * min(run, max(0, t)) / run
      return feet > height(d + radius) ? Infinity : height(d - radius) - thickness
    },
  }
}

function porchObstacles({ at, base, a, porch }) {
  const { l, r, deep, open, entry, floor, posts, postWidth, rail, treads, stake, high, roof } = porch
  const middle = (l + r) / 2, { run, peak, fall, lip } = roof
  const footprint = (u, w, width, depth) => site(...at(u, w), width, depth, a).ring
  const beam = ring => ({ ring, underside: base + high - .11, to: base + high + .01 })
  return [
    { ring: footprint((open + r) / 2, deep / 2, r - open, deep), from: -Infinity, to: base + high },
    ...posts.map(([u, w]) => ({ ring: footprint(u, w, postWidth, postWidth), from: -Infinity, to: base + high })),
    ...[l, r].map(u => beam(footprint(u, deep / 2, .1, deep))),
    beam(footprint(middle, deep, r - l + .1, .1)),
    ...[middle - run, middle + run].map(u => canopySheet(
      [at(u, 0), at(u, lip), at(middle, lip), at(middle, 0)], base + peak, fall, .045)),
    { ring: footprint(l, deep / 2, rail.width, rail.depth), top: () => base + rail.top },
    { ring: footprint(entry, deep / 2, open - l, deep), top: () => base + floor },
    ...treads.map(({ mid, y, width, depth, thickness, lip }) => ({
      ring: footprint(entry, mid + lip, width, depth), top: () => base + y + thickness / 2,
    })),
    { ring: footprint(stake.u, stake.w, 2 * stake.radius, 2 * stake.radius), from: -Infinity, to: base + 1.9 },
  ]
}

// ----- Cottages and sheds on the plots -----
// The same table as on Zelyonaya. Footprints that are not plain rectangles on the map get one here.
export const roadHouses = new Map([
  // 36. Brown boards under pale slate, on a high footing where the bank falls away.
  [171773605, [0, .3, 3, 1.3, 0x8c5c48, 0x8c8279, 2.7, 1.75, { roof: 0xbfb6b0, chimneys: 1 }]],
  [171773606, [0, .5, 2.6, 1.3, 0x86705a, 0x66584c, 2.5, 1.9, { roof: 0x74624f, chimneys: 1 }]],
  [492646543, [1, .5, 3.2, 1.5, 0xa08a62, 0x66564a, 2.8, 2.3, { roof: 0x775f50, chimneys: 1 }]],
  [492646544, [1, .4, 3.4, 1.5, 0x8d8168, 0x77706a, 2.7, 2.1, { roof: 0x948a80, chimneys: 1 }]],
  [492646546, [0, .5, 2.8, 1.3, 0xaea08a, 0x8d8f8c, 2.6, 1.9, { roof: 0xc6c4bc, chimneys: 1 }]],
  [492646549, [0, .5, 2.4, 1.2, 0x8f9a8d, 0x9a9c98, 2.5, 1.8, { roof: 0xbcbab4, chimneys: 0 }]],
  [883918069, [0, .5, 3, 1.4, 0xa89878, 0x81796d, 2.8, 2.2, { roof: 0xb5a999, chimneys: 1 }]],
  // The small house in the meadow by the turn at the railway. Its red roof shows in 2016.
  [799400807, [3, .5, 3, 1.3, 0x93805f, 0x7f7468, 2.6, 2.2, { roof: 0x9c5f55, chimneys: 1 }]],
  // 39, and the long house at the turn of the old road.
  [9201, [1, .4, 2.7, 1.3, 0x8e9a8b, 0x7e807d, 2.6, 2, { roof: 0xa9aaa5, chimneys: 1 }]],
  [9202, [0, .3, 3.2, 1.4, 0x5d4636, 0x5a4a40, 2.7, 2.2, { roof: 0x91604f, chimneys: 2 }]],
  // Seen from above, but not on the map: 38 and its neighbours.
  [9203, [1, .4, 3.4, 1.5, 0x9b7d5b, 0x7a4d42, 2.8, 2.6, { roof: 0x96584c, chimneys: 1 }]],
  [9204, [0, .4, 2.8, 1.3, 0x7f8a86, 0x8a7f7a, 2.6, 1.9, { roof: 0xb3a49d, chimneys: 1 }]],
  [9205, [1, .5, 2.8, 1.3, 0x8b6a4c, 0x87443a, 2.6, 2.1, { roof: 0x8e4d40, chimneys: 1 }]],
  [9206, [1, .5, 2.8, 1.3, 0x857866, 0x6f6a62, 2.6, 2, { roof: 0x928a80, chimneys: 1 }]],
])
// Mapped outlines with notches, replaced by a plain rectangle.
const redrawn = [132125849, 132125883, 492646547]
export const isRedrawn = id => redrawn.includes(id)
export const roadUnmapped = [
  [9201, site(300.1, 455.9, 7.2, 6.1, .03).ring], [9202, site(240.6, 606.4, 8.2, 14.6, .16).ring],
  [9203, site(332.4, 407, 12, 9, .06).ring], [9204, site(313.4, 363, 5.6, 11.6, .06).ring], [9205, site(333.6, 362.4, 8, 7.6, .04).ring], [9206, site(329, 432, 9, 7, -.05).ring],
]
export const isRoadHouse = id => longIds.has(id) || roadHouses.has(id) || isRedrawn(id)

const yard = (x, z, w, d, a, eave, rise, paint, roofTint, more) => ({ ...site(x, z, w, d, a), eave, rise, paint, roofTint, tone: 1.9, ...more })
// Sheds on a slope are dug into it, but never as far as the doorstep.
const floorLevel = (H, s) => {
  const ground = s.ring.map(p => H(...p)), low = min(...ground), c = cos(s.a), n = sin(s.a), out = s.d / 2 + .3
  return max(low + .5 * (max(...ground) - low), H(s.x - n * out, s.z + c * out)) + .04
}
const across = PI / 2, glass = { tunnel: true }
export const roadSheds = [
  // Weathered plank sheds on both sides of the track opposite No. 8, with a green garage at its end.
  yard(47, 27.4, 5.4, 3.8, -2.5, 2, .34, 0xada38f, 0x7b8054), yard(42.6, 34.4, 4.6, 4, -2.4, 2.05, 1.1, 0xa79a85, 0x8a5146),
  yard(37.6, 14.4, 5.4, 4, .72, 2, .4, 0xa89d89, 0x737850), yard(32.4, 11.4, 4.4, 3.8, .72, 2.05, .6, 0x9c907c, 0x79796a),
  yard(36.4, 29.4, 2.9, 5, -2.25, 2.16, .42, 0x4f8a68, 0x5c7f69, { sheet: true, tone: 0, door: 0x4a8061 }), yard(18.6, 28.4, 4.2, 5.4, -2.35, 2.2, .7, 0x868072, 0x8d8f86),
  yard(13.6, 34.8, 4, 5.2, -2.35, 2.15, .6, 0x77604e, 0x8a5a48),
  // The grey sheet garage between Nos. 6А and 8.
  yard(86.2, 30.8, 3.4, 5.2, 2.356, 2.16, .34, 0xb9c1c6, 0xccd2d5, { sheet: true, tone: 0, door: 0xa9b1b5 }),
  // Garden plots further down the slope.
  yard(25, 64, 5, 4.8, -.6, 2.2, .7, 0xa9acab, 0xcfd2d0), yard(39, 81, 4.8, 4.6, -.7, 2.2, 1, 0x8d7a6a, 0xa98f86), yard(9.6, 86, 4.4, 3.6, -.6, 2.1, .7, 0x7c7262, 0x8f908a),
  // Grey garages along the second track.
  yard(118.6, 104.6, 4.4, 5.8, -.5, 2.3, .5, 0x8b8a84, 0x97989a), yard(112.4, 99.6, 4.2, 5.6, -.62, 2.2, .7, 0x776e60, 0x82837a), yard(104.6, 95.4, 4.4, 5.4, -.46, 2.25, .6, 0x827c70, 0x8f908c),
  yard(103.4, 117.6, 4.8, 4.2, 2.6, 2.1, .8, 0x6f6455, 0x74765f), yard(89.6, 105.4, 4.6, 4, 2.4, 2.1, .7, 0x867c6b, 0x7c7d70),
  // The shed on the hilltop: grey metal with a dark plank gable.
  yard(248.9, 197.4, 3.4, 5.6, .42, 2.16, .95, 0xa7aeb0, 0x6f6f6a, { sheet: true, tone: 0, door: 0x9aa1a3 }),
  // 38 and its garden: greenhouses, the blue-green shed and the long one behind the beds.
  yard(284, 398.6, 3.2, 4, .1, 2.1, .7, 0x7fa09c, 0xaebfc0), yard(295.4, 393, 2.9, 5.4, .3 + across, .84, 1.35, null, null, glass), yard(302.4, 396.4, 2.9, 5.4, .3 + across, .84, 1.35, null, null, glass),
  yard(306.8, 436.4, 9, 4, -.06, 2.2, .8, 0x7c7668, 0x9a9a94), yard(332.6, 420.6, 5.4, 4.6, -.1, 2.1, .8, 0x7d7263, 0x8b8a83), yard(360.6, 422.4, 4.4, 4.2, -.06, 2.1, .7, 0x9a8f84, 0xb4a49e),
  yard(354.4, 397, 7, 13.6, across, 1.1, 2.2, null, null, glass), yard(322.6, 363.4, 3.6, 4, .05, 2.1, .6, 0xb5b7b3, 0xc9cdcc),
  // Below the fork.
  yard(287.6, 620.4, 4, 4.4, .3, 2.1, .7, 0x8d7f6c, 0xb0aca3), yard(293.4, 616, 4.4, 5, .3, 2.15, .8, 0x9a8a72, 0xc4b2a4), yard(299.6, 612.6, 3, 3.4, .3, 2, .5, 0xa9a89c, 0xc6c8c4),
  yard(293.6, 640.8, 2.9, 8.8, across, .84, 1.35, null, null, glass), yard(323.8, 632.6, 3.2, 3.6, .06, 2, .6, 0x9b8274, 0xb39a8f), yard(285.4, 656.4, 5.4, 6.2, .06, 2.2, .7, 0x8f8b80, 0xa9a9a3),
  yard(290.4, 682.4, 5, 4.2, .02, 2.1, .7, 0x77604e, 0x8f5a4a), yard(262.4, 589.4, 2.9, 8, across, .84, 1.35, null, null, glass),
  // The plot above the crossing.
  yard(419.4, 641.6, 6, 6.6, -.5, 2.4, 1, 0xb4b2a8, 0xd2d5d3), yard(413.6, 646.8, 6, 4.2, -.5, 2.2, .7, 0x9f927c, 0xb6aa9a), yard(407, 650.4, 3.4, 3.2, -.5, 2, .5, 0x5f7f96, 0x9fb1ba),
  yard(430.2, 649.8, 2.9, 9, -.5 + across, .84, 1.35, null, null, glass), yard(455.6, 620.2, 5, 4, -.4, 2.1, .7, 0xb9b8ae, 0xd3d5d2), yard(443.2, 613.4, 4.4, 4, -.3, 2.1, .8, 0x8d7a62, 0xa8917c),
].map(s => ({ ...s, xz: [s.x, s.z], width: s.w, depth: s.d, angle: s.a, level: H => floorLevel(H, s) }))

// ----- The hilltop: the town's stone, the bare pole, the beds and the lay-by -----
export const townStone = { ...site(244.3, 211.6, 2.3, 1.1, .74), foot: 1.06, wide: 1.22, high: 1.33, thick: .36 }
export const flagpole = [241.2, 210.7, 6.4]
export const flowerBeds = [[246.3, 219.2, 1.1, .8], [242.8, 216.4, 1, .74]]
export const cobbles = [[244.8, 215], [247.4, 214.4], [250.2, 214]]
export const layby = { from: 700, to: 752, off: 5.6, width: 5.8 }
// Boulders lie half in the low bank on the lake side. [from, to, near, far, how many, largest]
export const stonyBanks = [[334, 402, -5.6, -10.6, 34, .86], [812, 834, -6, -11, 18, .78], [742, 772, -8, -14, 7, .6]]

// ----- Fences -----
// Profiled sheets: corners, height and paint. Beside No. 6А, by the yards behind and at No. 38.
export const sheetFences = [
  { line: [[86.8, 35], [90.6, 39.8]], high: 1.8, tint: 0x3a7357 }, { line: [[88.6, 27.8], [92.6, 27.6]], high: 1.7, tint: 0x3a7357 },
  { line: [[101.2, 15.6], [107.4, 12.8], [104, 3.6], [100.8, -4.4]], high: 1.8, tint: 0x3a7357 },
  { line: [[126.2, 18.2], [131.6, 29.6], [137.4, 42]], high: 1.7, tint: 0xa3adb1 }, { line: [[280.7, 370.4], [280.6, 360], [280.3, 349.4]], high: 1.8, tint: 0x3a7357 },
]
export const roadFences = [
  // Pickets behind the thicket at No. 36, and what is left of the red ones at the turn of the old road.
  [292.4, 343.6, 292.8, 331, 0x8c7f6c, false, 1.14], [292.8, 331, 304, 329.4, 0x8c7f6c, false, 1.1],
  [247.8, 577.6, 246, 588.6, 0x8a3f36, false, 1.1], [246, 588.6, 244.6, 596.4, 0x7f3b33, false, 1.06],
  [288.6, 447.6, 289.2, 463.6, 0x6b6354, false, 1.2], [289.2, 463.6, 309.6, 464.6, 0x6b6354, false, 1.2], [320.4, 398.8, 324.6, 418, 0x67695e, true, 1.2],
  [276.4, 612.8, 303.4, 605.6, 0x665d50, false, 1.24], [276.4, 612.8, 275.8, 634, 0x665d50, false, 1.24],
]

// ----- Poles -----
// Timber on concrete stubs. The lamps run past the long houses and again from the plots to the crossing.
export const lampRow = [
  [272, 5.4, .012], [311, 5.3, -.014], [352, 5.4, .02], [391, 5.3, -.01], [430, 5.6, .016], [482, 5.4, -.02], [521, 5.3, .012], [560, 5.4, -.012],
]
export const lampRowNorth = [[868, 5.6, .014], [903, 5.4, -.012], [946, 5.4, .018], [985, 5.5, -.016], [1024, 5.4, .01], [1062, 5.4, -.012]]
export const plainPoles = [[248.7, 211.2, 9, .5], [261.8, 549.4, 8.4, .2], [283.4, 338.6, 7.6, .1]]

// ----- Growth on the verges -----
const leafy = [1, 3, 2, 1, 0, 3], mixed = [1, 3, 1, 2, -4, 0, 3, -2], alder = [2, 2, 1, 3], pine = [-4, -4, 1, -2]
// Side, distances, nearest and farthest offset, spacing, heights, kinds, and the share of the usual
// distance at which a tree is drawn in full. The rows behind need it only close by.
const rows = [
  [-1, 340, 436, 7.4, 11, 2.7, 9, 15, mixed, .8], [-1, 340, 436, 11, 21, 2.2, 10, 17, mixed, .5],
  [-1, 452, 690, 6.6, 10, 2.5, 7, 14, leafy, .8], [-1, 452, 700, 10, 20, 2, 9, 16, mixed, .5],
  [1, 340, 428, 7.2, 11, 2.8, 7, 13, alder, .8], [1, 340, 428, 11, 20, 2.6, 8, 14, leafy, .5],
  [1, 452, 588, 6.6, 10, 2.5, 7, 14, leafy, .8], [1, 452, 588, 10, 19, 2.3, 9, 15, mixed, .5],
  [1, 628, 704, 7.4, 11, 2.3, 7, 13, leafy, .8], [1, 628, 704, 11, 19, 2.4, 9, 15, mixed, .5], [-1, 772, 806, 9, 20, 2.4, 11, 18, pine, .7], [-1, 872, 910, 8, 17, 2.4, 9, 15, mixed, .7],
]
const thickets = [
  [-1, 340, 436, 5.6, 9, 1.25, .9, 2.6], [-1, 452, 700, 5.5, 9.4, 1, 1, 3], [1, 340, 430, 5.6, 9.6, 1.1, 1, 3.1], [1, 452, 592, 5.5, 9.6, 1, 1, 3.1],
  [1, 626, 704, 6.2, 10.4, .9, 1.2, 3.4], [-1, 772, 806, 6.6, 12, 1.8, .7, 1.8],
]
// A grove of tall pines behind the stone, with an old birch by the shed.
export const hillTrees = [
  [240.6, 200.2, 18.4, -4], [246.2, 202.6, 19.6, 0], [252.4, 203.8, 17.8, -4], [256.4, 201.4, 19.2, -4], [260.2, 205.4, 17.2, -4], [237.6, 194.4, 17.4, -4], [241.4, 191.2, 19.8, -4], [245.2, 191.8, 18.6, -4],
  [252.8, 192.6, 20.4, -4], [257, 195, 18, -4], [261.6, 197.8, 19, -4], [265.4, 201.6, 16.6, -4], [239.4, 185.4, 18.2, -4], [244.2, 184.8, 20, -4], [249.6, 187.4, 18.8, -4], [255, 187.6, 19.6, -4], [260.4, 190.6, 17.6, -4],
  [235.4, 186.9, 16.4, -4], [235.4, 180.4, 17.8, -4], [242, 178.6, 18.6, 1], [248.2, 180.4, 17, -4], [264.8, 195.2, 15.8, 0], [254.4, 181.8, 18.4, -4],
]
// By the long houses: two weeping birches in front of No. 8, two behind No. 6А, apple trees and a young maple.
export const yardTrees = [
  [78.4, 18.8, 17.6, 0], [75.6, 13, 16.8, 1], [106.4, 23.4, 14.6, 0], [111.8, 25.8, 13.8, 1], [74.6, 23.6, 4.6, 2], [96.4, 19.4, 4.4, 2], [99.6, 25.2, 4.8, 2], [72, 2.4, 5.2, 2], [92.2, 44.6, 4.2, 2],
  // Pines by the green garage, and the tall ones beside the track at No. 38.
  [30.6, 34.4, 18.4, -4], [33.4, 37.6, 17.2, -4], [27.4, 38.6, 19, -4], [282.6, 371.4, 17.4, -4], [287.6, 380.6, 16, -4], [290.2, 384.4, 17.6, -4], [286, 389, 16.6, -4], [282.4, 385.6, 15.4, -4], [281.4, 394.6, 17, -4],
  [118.6, 41.4, 5, 2], [118, 36, 4.6, 2], [112, 21, 5.4, 2], [126, 4.2, 4.8, 2], [147.4, 40.2, 6.4, 1], [151.4, 21.6, 5, 2],
]
export const gardenTrees = [
  [288.6, 407.4, 4.6, 2], [317.4, 390.4, 5.4, 2], [321.6, 412.6, 4.8, 2], [340.8, 417.6, 5.2, 2], [344.4, 404.6, 4.4, 2], [306.4, 371.6, 5.8, 2], [322.4, 353.6, 5, 2], [291.6, 335.4, 4.8, 2], [294.4, 341.8, 4.2, 2],
  [293.4, 459.6, 5, 2], [309, 444.8, 6.4, 1], [320.6, 645.8, 5.2, 2], [301.4, 652.6, 4.8, 2], [299.2, 624.6, 5.4, 2], [256.4, 644.4, 7.4, 1], [262.6, 622.6, 5, 2], [252, 598.4, 6.6, 2], [425.4, 632.6, 5, 2], [448, 652.2, 5.6, 2],
]
// Raspberries, lilac and nettles that nobody cuts back: place, reach both ways, how many, height.
export const yardBushes = [
  [91, 46.4, 3.2, 5.6, 44, 1.5], [97.6, 57.4, 4.4, 3, 20, 1.2], [76.8, 2.6, 2.6, 4.6, 18, 3], [79.8, 22.4, 3, 1.8, 12, 1.7], [84.6, 24.4, 3.4, 1.8, 16, 1.1], [71.8, 16.4, 1.8, 4, 12, 1.4], [98, 21.6, 3, 2, 10, 1.6],
  [52.6, 22.6, 2.6, 2, 10, 1.3], [36.4, 9.4, 4, 1.6, 12, 1.2], [253, 209.2, 2.4, 1.6, 10, 1.3],
]
// Virginia creeper has climbed a pole by the north end of No. 6А.
export const creeper = [91.4, 30.6, 6.4]
export const roadCars = [[93.6, 23, .92, 0xdfe2e2, '4x4']]
// Turned soil beside No. 38: x, z, turn and length of the rows.
export const vegetableBeds = [[306, 418.4, -.05, 17], [306, 425.2, -.05, 15], [296.6, 650.4, .06, 7], [437.4, 656.4, -.5, 11]]

const roof = [...roadUnmapped.map(([, ring]) => ring)].map(ring => {
  const x = (ring[0][0] + ring[2][0]) / 2, z = (ring[0][1] + ring[2][1]) / 2
  return [x, z, hypot(ring[0][0] - x, ring[0][1] - z)]
})
const gapTo = (h, x, z) => {
  const [u, w] = h.from(x, z)
  return hypot(max(-u, 0, u - h.length), max(w, 0, -h.depth - w))
}
// Floors, fences, the stone, the beds and the lay-by. Nothing wild grows here.
// Mapped trees stood on these lamp posts.
const shaded = [[376.5, 649.7], [319.5, 593.9], [262.4, 491], [178.8, 130.9]]
const annexes = longHouses.map(h => h.annex && annexRing(h)), porches = longHouses.map(h => h.porch && porchRing(h))
const bySheds = bySquares((x, z, margin) => roadSheds.some(s => s.contains(x, z, .3 + margin)) || sheetFences.some(f => toLine(f.line, x, z) < .2 + margin))
const byLongHouses = bySquares((x, z, margin) =>
  longHouses.some((h, i) => gapTo(h, x, z) < (h.steps ? 1.65 : 1) + margin || (h.annex && toLine(annexes[i], x, z) < 1.4 + margin) || (h.porch && toLine(porches[i], x, z) < 1 + margin)))
const onPlots = bySquares((x, z, margin) =>
  shaded.some(([a, b]) => hypot(x - a, z - b) < .7 + margin) || hypot(x - 244.6, z - 213.4) < 4.4 + margin || flowerBeds.some(([a, b, r]) => hypot(x - a, z - b) < r + .3 + margin) || hypot(x - 253.4, z - 238) < 5.4 + margin ||
  roof.some(([a, b, r]) => hypot(x - a, z - b) < r + margin))
export function onSouthRoad(x, z, margin = 0) {
  if (x < 0 || x > 470 || z < -45 || z > 700) return false
  return bySheds(x, z, margin) || (x < 280 && z < 125 && byLongHouses(x, z, margin)) || onPlots(x, z, margin)
}
// Open ground where the only trees are the ones listed above: the hilltop, the plots and the yards.
const open = [
  [[238, 184], [262, 188], [262, 226], [252, 236], [238, 226]], [[282, 390], [350, 386], [364, 404], [366, 428], [290, 428]], [[293, 328], [342, 350], [342, 372], [304, 380], [281, 368], [281, 352], [293, 350]],
  [[276, 606], [328, 606], [328, 690], [280, 690]], [[402, 632], [462, 610], [464, 640], [440, 668], [404, 662]], [[58, 3], [78, -12], [112, -14], [160, 8], [156, 44], [124, 56], [100, 64], [70, 34]],
]
const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
export const onRoadPlots = (x, z) => x > 55 && x < 470 && z > -20 && z < 700 && open.some(ring => inside(x, z, ring))

// The grey shed can be seen from the road past the town's stone.
const stonePath = [[242, 211], [248, 200]]
export const stoneView = (x, z) => x > 238 && x < 252 && z > 196 && z < 215 && toLine(stonePath, x, z) < 3.2
// Every pole beside the road as [x, z].
export function roadPoles(data) {
  const road = southRoad(data)
  return road ? [...[...lampRow, ...lampRowNorth].map(([s, off]) => road.spot(s, off).slice(0, 2)), ...plainPoles.map(([x, z]) => [x, z])] : []
}

export function southGrowth(data) {
  const road = southRoad(data), poles = roadPoles(data)
  if (!road) return { trees: [], bushes: [] }
  let seed = 91820
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  // Crowns stay out from under the high-voltage lines, which are the long ones on the map.
  const spans = (data.lines ?? []).filter(line => line.length > 8)
  const free = (x, z) => !onSouthRoad(x, z, 1.4) && !onRoadPlots(x, z)
  const spots = vergePlanter(data, { line: road.line, at: road.spot }, random, [40, 420, -40, 720], free)
  const trees = [...hillTrees, ...yardTrees, ...gardenTrees].map(([x, z, h, k]) => [x, z, h, k]), bushes = []
  for (const [side, from, to, near, far, spacing, low, high, kinds, share] of rows)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => {
      if (poles.some(([a, b]) => hypot(a - x, b - z) < 2) || spans.some(line => toLine(line, x, z) < 8.5) || trees.some(([a, b]) => hypot(a - x, b - z) < 1.7)) return
      trees.push([x, z, low + (high - low) * size, kinds[Math.floor(pick * kinds.length)], 0, null, share])
    })
  for (const [side, from, to, near, far, spacing, low, high] of thickets)
    spots(side, from, to, near, far, spacing, (x, z, size, pick) => bushes.push([x, z, low + (high - low) * size, 4 + Math.floor(pick * 4)]))
  return { trees, bushes }
}

// Boulders in the form the granite builder takes. They sit about a third deep in the soil.
export function bankBlocks(data) {
  const road = southRoad(data), blocks = []
  if (!road) return blocks
  let seed = 7730
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [from, to, near, far, n, largest] of stonyBanks)
    for (let i = 0; i < n; i++) {
      const [x, z] = road.spot(from + (to - from) * (i + random()) / n, near + (far - near) * random() ** 1.5), r = .2 + (largest - .2) * random() ** 1.8
      const block = { x, z, r, spin: 6.283 * random(), flat: .5 + .34 * random(), deep: .68 + .3 * random(), cut: 0 }
      if (blocks.every(b => hypot(b.x - x, b.z - z) > .72 * (b.r + r))) blocks.push(block)
    }
  return blocks
}

const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export function southObstacles() {
  const strips = sheetFences.flatMap(({ line, high }) => line.slice(1).map(([X, Z], i) => {
    const [x, z] = line[i], run = hypot(X - x, Z - z), a = (X - x) / run * .06, b = (Z - z) / run * .06
    return { ring: [[x - b, z + a], [X - b, Z + a], [X + b, Z - a], [x + b, z - a]], height: high }
  }))
  return [
    ...strips, ...roadSheds.map(({ ring }) => ({ ring })), ...roadUnmapped.map(([, ring]) => ({ ring })),
    ...longHouses.filter(h => h.annex).map(h => ({ ring: annexRing(h) })),
    ...longHouses.filter(h => h.porch).flatMap(porchObstacles),
    ...longHouses.flatMap(h => (h.steps ?? []).map(({ l, r, from, to, y }) => ({
      ring: [h.at(l, from), h.at(r, from), h.at(r, to), h.at(l, to)], top: () => h.base + y,
    }))),
    { ring: townStone.ring }, ...flowerBeds.map(([x, z, r]) => ({ ring: square(x, z, r * .8), height: .3 })),
  ]
}
export { annexRing, footing, porchRing }
