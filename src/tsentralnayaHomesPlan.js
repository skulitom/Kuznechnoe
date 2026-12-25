// The middle of Tsentralnaya, from the shops up to the garages: houses No. 5, 7, 9, 10 and 14 with
// their gardens, sheds and fences. Places are metres of the map.
//
// Source: street views of 4 September 2019, the oldest there are, decide what stands here: walls, roofs,
// porches, fences, poles, pines and the unfinished garage, which became an ordinary one by 2025. The view
// from above of 6 September 2016 gives the roofs and yards that the street does not show, and the survey
// gives the heights of the trees. Walls that no picture shows are estimates: the south-west sides of No. 5
// and No. 9, the north-east sides of No. 10 and No. 14, and all windows there.
import { site } from './allotmentPlan.js'
import { bySquares } from './patches.js'
import { streetLine } from './streetLine.js'

const { hypot, abs, PI, cos, sin, atan2 } = Math

// ----- The street and the lanes that cross it -----
export const middleStreet = [
  [69.2, -144.5], [52.7, -166.3], [33.2, -192], [30.9, -195], [15.7, -215.1], [-7.5, -245.1], [-19.6, -261.4], [-37.7, -286.9], [-88.3, -358.4],
  [-114.3, -392.7], [-151.4, -437.1], [-175.7, -467.4], [-177.7, -474.1], [-181.1, -482.3], [-184.29, -486.8], [-188.4, -489.25], [-192.8, -489.6],
]
export const pavedLane = [[-114.3, -392.7], [-157.4, -369.4], [-213.2, -335.5]]
export const dirtLane = [[-56.2, -378.3], [-88.3, -358.4], [-135.8, -329.4], [-184.8, -289.9]]
export const hillLane = [[-73.4, -415.8], [-114.3, -392.7]]
export const street = streetLine(middleStreet), lanes = { paved: streetLine(pavedLane), dirt: streetLine(dirtLane), hill: streetLine(hillLane) }
const at = (s, off) => street.spot(s, off).slice(0, 2), by = (lane, s, off) => lanes[lane].spot(s, off).slice(0, 2)
// Along the street near its garages, and the same turned round so that a front faces the road.
const up = street.spot(320)[2], facing = up + PI

// ----- Houses: middle, length along the ridge, depth, angle, see shkolnayaPlan.js -----
const S = (u, w = 1) => [u, w, .9, 2.3, 'sash'], P = (u, w = 1.2) => [u, w, .85, 2.25, 'plain'], D = (u, w = .95) => [u, w, .02, 2.1, 'door']
const slate = { roof: 0xa9a69e, paint: 1.9 }
const house = (id, x, z, w, d, a, rest) => ({ id, ...site(x, z, w, d, a), foot: .45, over: .45, ...slate, front: [], back: [], left: [], right: [], ...rest })
const shed = (x, z, w, d, a, tint, rest) => house(0, x, z, w, d, a, { walls: 'planks', tint, eave: 2, rise: .8, foot: .12, over: .25, trim: 0x5f574b, gable: tint, front: [[0, .85, .05, 1.8, 'dark']], ...rest })
// Middle of a piece of a house: so far along its ridge, so far to its front.
const part = ([x, z, a], u, w = 0) => [x + u * cos(a) - w * sin(a), z + u * sin(a) + w * cos(a)]
const five = [-99.4, -330.4, .979], seven = [-119.3, -358.5, .963], nine = [-155.1, -408.9, .887], ten = [-55.6, -357.9, 1.007], fourteen = [-87.5, -381.6, .968]
export const homes = {
  // No. 5: long and low. The third by the lane has red-brown boards under a blue-grey metal roof.
  fiveNorth: house(223392958, ...part(five, -7.2), 7.2, 12.4, five[2], {
    walls: 'planks', tint: 0x9a5b3e, eave: 2.9, rise: 2.7, roof: 0xb3c3cf, paint: 2.4, trim: 0xd8d2c4, gable: 0x8d5238, chimneys: [[1.2, .5]],
    back: [P(-1.8), P(1.7)], left: [P(-3.4), D(.2), P(3.2)], front: [P(-1.6), P(1.7)],
  }),
  fiveSouth: house(223392958, ...part(five, 3.6), 14.4, 12.4, five[2], {
    walls: 'planks', tint: 0xa1b3a8, eave: 2.9, rise: 2.6, trim: 0xdfdacb, gable: 0x8f8876, chimneys: [[-2.6, .5], [3.8, -.5]],
    back: [S(-5.2), S(-1.8), S(1.7), S(5.1)], front: [S(-5), S(-1.6), D(1.6), S(4.8)], right: [S(-3.6), S(0), S(3.6)],
  }),
  // No. 7: pale brick, a brick gable to the lane with a small green porch, green boards at the far end.
  seven: house(223392966, ...part(seven, 1.95), 12.9, 12.2, seven[2], {
    walls: 'brick', tint: 0xcfcdc4, eave: 3.05, rise: 2.85, trim: 0x8b929b, gable: 0x7d6a57, gables: { right: 'brick', left: 'planks' }, chimneys: [[-1.4, .6], [3.4, .6]],
    back: [P(-4.4, 1.1), P(-1.2, 1.1), P(2, 1.1), P(4.9, 1.1)], front: [P(-4.2), P(-.8), P(3)], right: [P(3.6, 1.1), [-.75, .55, 3.55, 4.45, 'plain'], [.75, .55, 3.55, 4.45, 'plain']], left: [[0, .7, 3.75, 4.75, 'plain']],
  }),
  // No. 9: a wide orange-brown gable. The end by the garages had a red metal roof in 2016.
  nineNorth: house(223392941, ...part(nine, -6.5), 4.4, 11.9, nine[2], {
    walls: 'planks', tint: 0x9d6a45, eave: 2.9, rise: 2.95, roof: 0xb0523f, paint: 2.4, trim: 0xb9ab93, gable: 0x9a6138, back: [P(0)], left: [P(-3), D(0), P(3)], front: [P(0)],
  }),
  nineSouth: house(223392941, ...part(nine, 2.2), 13, 11.9, nine[2], {
    walls: 'planks', tint: 0xa8744a, eave: 2.9, rise: 2.75, trim: 0xd6cdbb, gable: 0xb56c3c, chimneys: [[-2, .5], [3.2, -.5]],
    back: [S(-4.6), S(-1.4), S(1.8), S(4.8)], front: [S(-4.4), S(-1), S(2.4), S(4.9)], right: [P(3.4, 1.4)],
  }),
  // No. 10: white brick below, brown boards in the broken gable above.
  ten: house(223392946, ...part(ten, 0), 17.6, 12.6, ten[2], {
    walls: 'brick', tint: 0xd9d6cd, eave: 2.9, rise: 4.5, knee: [2.3, 2.9], trim: 0xa59b89, gable: 0x7f4f38, chimneys: [[-3.6, .6], [3.4, .6]],
    front: [P(-6.4), P(-3), P(.6), P(4), P(7)], back: [P(-6), P(-2.4), P(1.6), P(5.6)], left: [P(-4), P(0), D(3.4)], right: [P(-3.6), P(.2), P(3.8), [-1.5, 1.05, 3.7, 4.9, 'plain'], [1.5, 1.05, 3.7, 4.9, 'plain']],
  }),
  // No. 14: yellow plaster, a brown timber gable to the garages.
  fourteen: house(223392939, ...part(fourteen, -.6), 17.4, 12.8, fourteen[2], {
    walls: 'plaster', tint: 0xdcc58e, eave: 3, rise: 2.9, trim: 0x9b8a72, gable: 0x8a5a3e, chimneys: [[-3.4, .6], [2.8, .6]],
    front: [P(-7), P(-3.8), P(-.8), P(7.4, 1.4)], back: [P(-6), P(-2), P(2), P(6)], left: [P(-3.6), P(0), P(3.6), [0, .8, 3.8, 4.8, 'plain']], right: [P(5, 1.1)],
  }),
}
// Porches and lean-tos: on which side, from and to along it, how far out, height at the wall and outside.
export const wings = [
  { of: 'seven', side: 'right', from: -5.9, to: -1.1, out: 2.3, high: 3.15, low: 2.4, walls: 'planks', tint: 0x8d9f86, trim: 0x6f7d69, ...slate, front: [P(-1.2, 1.3), [1.4, .85, .02, 2, 'green']], right: [[.1, .9, .85, 1.95, 'plain']] },
  { of: 'seven', side: 'left', from: -6.1, to: 6.1, out: 3.9, high: 3.3, low: 2.35, walls: 'planks', tint: 0x5c9a7d, trim: 0xe5e3d8, ...slate, front: [P(-1.7, 1.8), [.9, .85, .02, 2.05, 'dark'], P(4, 1.1)], right: [P(0, 1)] },
  { of: 'fourteen', side: 'right', from: -3.8, to: 3.4, out: 4.6, high: 3.05, low: 2.75, walls: 'planks', tint: 0x7c5140, trim: 0xc99a45, roof: 0xb9b6ae, paint: 1.9, front: [P(-2.1, 1.3), P(1.2, 1.1)], left: [P(.9, 1.7)], right: [P(0, 1)] },
  { of: 'fourteen', side: 'right', from: -6.2, to: -3.8, out: 2.6, high: 3.05, low: 2.75, open: true, tint: 0xc08c3c, trim: 0xc99a45, roof: 0xb9b6ae, paint: 1.9 },
  { of: 'fourteen', side: 'front', from: .4, to: 6.4, out: 2.5, high: 2.75, low: 2.25, open: true, tint: 0x6d4433, trim: 0x5d3c2e, ...slate },
  { of: 'nineSouth', side: 'right', from: -5.9, to: -.4, out: 3.2, high: 2.75, low: 2.35, walls: 'planks', tint: 0x4b403c, trim: 0xe9e6dc, roof: 0xe3e6e4, paint: 2.3, front: [P(-1, 1.7), [1.5, .85, .02, 2, 'dark']], left: [P(0, 1.2)] },
  { of: 'nineSouth', side: 'right', from: -.4, to: 4.6, out: 1.6, high: 2.75, low: 2.35, open: true, tint: 0x9c5a3a, trim: 0xd9d2c2, roof: 0xe3e6e4, paint: 2.3 },
  { of: 'ten', side: 'left', from: 1.8, to: 5, out: 2.2, high: 2.8, low: 2.35, walls: 'planks', tint: 0x8d6a50, trim: 0x74604c, ...slate, front: [D(0, .9)], left: [[0, .9, .9, 1.9, 'plain']] },
]
const places = Object.values(homes)
export const isMiddleHome = id => places.some(h => h.id === id)

// ----- Sheds and garages -----
export const sheds = [
  // The red shed in the corner of No. 7, its gable to the lane.
  shed(-118.7, -380.4, 6.2, 4.4, .963, 0x7d3a2c, { eave: 2.05, rise: 1.15, gable: 0xa95a31, back: [[1.6, 1, .1, 1.8, 'green']], front: [], left: [[-1, .8, .05, 1.8, 'dark']] }),
  // The creeper-covered shed of No. 14 behind the pines, and the low whitewashed one past the garages.
  shed(-100.6, -389.6, 7.6, 2.9, .955, 0x5b4c3f, { eave: 1.95, rise: .5, front: [[2.4, .9, .05, 1.8, 'dark']], back: [] }),
  shed(...at(341, 7.6), 5.6, 3, facing, 0xe2ddd0, { eave: 1.35, rise: .4, over: .3, trim: 0x9b9589, roof: 0xcfccc4, front: [] }),
  shed(...at(349.6, 8.2), 5.2, 2.8, facing, 0x7a6857, { eave: 1.5, rise: .45, front: [[.8, 1, .05, 1.4, 'dark']] }),
  // Firewood of No. 9, and the sheds up on the hill lane.
  shed(...by('paved', 21.4, 6.8), 3.4, 1.7, 2.65, 0x6d6154, { eave: 1.35, rise: .35, front: [[0, 2.4, .05, 1.3, 'dark']] }),
  shed(-79.6, -398.6, 4.2, 3.2, -.51, 0x756552, { eave: 2, rise: .6 }), shed(-74.4, -401.8, 3.8, 3, -.51, 0x8d7c66, { eave: 1.95, rise: .55, roof: 0x9b9c96 }),
]
// Flat-roofed block garages: size, height, colours and the openings of the front.
const flat = (x, z, w, d, a, rest) => ({ ...site(x, z, w, d, a), ...rest })
export const blocks = [
  flat(...at(326.6, 12), 9.6, 5.6, facing, { high: 2.3, tint: 0xb9b6ae, roof: 0x5b554f, doors: [[2.9, 1.7, 1.95, 0x6b4a35]] }),
  flat(-85.2, -403.4, 6.4, 5.6, -.51, { high: 2.6, tint: 0xdedad0, roof: 0x6a655e, doors: [[-1.5, 2.4, 2.1, 0x9aa1a3], [1.5, 2.4, 2.1, 0x8d9597]] }),
]
// The garage by the turning as it stood in 2019: poured walls, two rusty door frames, planks on end.
export const unfinished = { ...site(...at(315.4, 11.3), 10.9, 6.6, facing + .03), high: 2.35 }
// Heaps of gravel and sand in front of it: middle, half length, half width, height, colour.
export const heaps = [[...at(314.2, 6), 2.7, 1.5, .8, 'sand'], [...at(311.2, 6.9), 1.2, 1, .45, 'stones']]

// Hoops under plastic, and the low white frame of No. 14.
export const tunnels = [
  { ...site(-124.6, -376.6, 6.2, 2.7, .963), high: 1.9 }, { ...site(-128.4, -374.2, 6, 2.6, .963), high: 1.85 },
  { ...site(-157.2, -380.6, 7, 3.3, .887), high: 2.2 },
]
export const frames = [{ ...site(...at(291, 6.7), 4.2, 1.5, .955), high: .85 }]
export const canopy = { ...site(...by('paved', 32.6, -6.4), 5, 2.8, 2.65), high: 2.05, low: 1.75 }
export const pads = [
  { points: [at(304.4, 5.2), at(311, 5.8), at(320, 5.6), at(332, 6.2)], width: 4.8 },
  { points: [at(338, 4.8), at(346, 5.2)], width: 3 },
  { points: [at(260.6, 4.4), at(256.8, 4.2)], width: 2.4 }, { points: [at(186.4, 4), at(193, 4.2)], width: 2 },
]
// Two ruts from the hill lane past the garage.
export const beds = [[-151.4, -386.4, .887, 5.4, 1.3], [-149.6, -388.2, .887, 5.4, 1.3], [-146.4, -384.6, .887, 4.6, 1.2], [-111.2, -375, .963, 4.8, 1.2], [-109.6, -376.6, .963, 4.8, 1.2], [-52.6, -339.4, 1, 5, 1.3], [-50.6, -341, 1, 5, 1.3], [-46.4, -338.4, 1, 4.4, 1.3]]

// ----- Fences -----
export const fences = [
  // No. 5: painted sheets along the street, a rest of old pickets, new shiny sheets round the corner.
  { points: [at(233, -6.9), at(251.6, -7.2)], kind: 'sheets', ribs: true, high: 1.75, tone: 0x9aa9ad }, { points: [at(251.8, -7.4), at(255, -7.6)], kind: 'pickets', high: 1.35, tone: 0x5f574d, worn: true },
  { points: [at(255.2, -7.8), at(261.4, -8.1), by('dirt', 57.6, -4.1)], kind: 'sheets', ribs: true, high: 2.1, tone: 0xc3c9c9 },
  // No. 10: grey sheets on both sides of the corner, with a small roofed gate on the lane.
  { points: [at(236, 6.7), at(258.8, 6.4), by('dirt', 21.8, -4.6)], kind: 'sheets', ribs: true, high: 1.9, tone: 0x9ba5aa }, { points: [by('dirt', 20, -4.6), by('dirt', 7.6, -4.8)], kind: 'sheets', ribs: true, high: 1.9, tone: 0x949fa5 },
  // The gardens below it: worn grey pickets, rusty sheets with climbers.
  { points: [at(188.6, 7.2), at(199, 7.3)], kind: 'pickets', high: 1.35, tone: 0x9a917f }, { points: [at(199.2, 7.3), at(207.4, 7.2)], kind: 'sheets', ribs: true, high: 1.6, tone: 0x8b5540 }, { points: [at(207.6, 7.2), at(235.8, 6.8)], kind: 'pickets', high: 1.25, tone: 0x857b6b, worn: true },
  // No. 14: brown rails and mesh on a concrete kerb.
  { points: [at(267.6, 5), at(278, 4.8), at(290.4, 4.8)], kind: 'wire', high: 1.25, tone: 0x4f7358, rails: 0x6a4a38 }, { points: [by('dirt', 27.4, 3.6), by('dirt', 12, 3.8)], kind: 'wire', high: 1.2, tone: 0x4f7358, rails: 0x6a4a38 },
  // No. 7: green mesh by the lane and along the street, then red-brown boards round the corner with the shed.
  { points: [by('dirt', 63.4, 4.6), by('dirt', 48.4, 5), at(272.4, -6.7), at(285, -6.4)], kind: 'wire', high: 1.1, tone: 0x3f6b4d },
  { points: [at(285.2, -6.3), at(298.8, -6.2), by('paved', 7, -4.5), by('paved', 25.4, -4.6)], kind: 'boards', high: 1.4, tone: 0x7d4232 }, { points: [by('paved', 26.8, -4.6), by('paved', 38.6, -4.6)], kind: 'boards', high: 1.4, tone: 0x7f3a2c },
  // No. 9: grey pickets, a gate between two stone pillars, and brown boards further on.
  { points: [at(335.6, -6.4), at(321.4, -6.6), by('paved', 9.4, 4.6), by('paved', 24.4, 4.5)], kind: 'pickets', high: 1.3, tone: 0x918b80 },
  { points: [by('paved', 28.4, 4.5), by('paved', 56, 4.4)], kind: 'boards', high: 1.55, tone: 0x74604c },
]
export const pillars = [by('paved', 24.9, 4.5), by('paved', 27.9, 4.5)]
// Concrete kerbs under two of the fences.
export const kerbs = [[at(267.4, 4.8), at(290.4, 4.6)], [at(255.2, -7.6), at(261.5, -7.9)], [at(261.5, -7.9), by('dirt', 57.6, -3.9)]]
// Wickets: middle, angle, width, height, colour. The one to No. 10 has its own little roof.
export const wickets = [{ p: by('dirt', 20.9, -4.6), a: lanes.dirt.spot(21)[2], wide: 1.1, high: 1.9, tone: 0x8d979c, roof: true }, { p: at(296.6, 5.6), a: up, wide: 1, high: 1.35, tone: 0xe4e2d8 }, { p: by('paved', 26.4, 4.5), a: lanes.paved.spot(26)[2], wide: 2.2, high: 1.35, tone: 0x5c4030 }]

// ----- Small things beside the road -----
export const tyres = [at(259, 3.7)]
export const manholes = [at(191.4, -5.9), at(262.6, 5)]
export const slabs = [[...at(256.4, 5.2), up, 1.5, .6], [...at(257.6, 4.9), up + .2, 1.2, .5]]
export const tarpaulins = [[...at(217, 4.8), 1.4, .42], [...at(243.4, -5.4), 1.3, .34]]
export const planks = [[...at(246, -5.2), up, 2.8]]
export const fridge = part(seven, -11.2, .8)
export const sign = at(311.4, -5.4)
// By the lane to No. 10, on the hill lane, and at the corner of No. 7.
const downhill = lanes.dirt.spot(14)[2]
export const homeCars = [
  [...by('dirt', 20.4, 2.5), downhill, 0x35393d, 'hatch', 0.033], [...by('dirt', 10.6, 2.5), downhill, 0x6b2f33, 'car', 0.033],
  [...at(304.6, 6), -.36, 0x8f8878, 'car'], [...at(299.4, -4), up, 0x2c4a8a, 'hatch', 0.04],
]

// ----- Trees: [x, z, height, kind] -----
export const trees = [
  // From the survey: tall pines on the slope, birches, aspens and alders by the gardens.
  [-105.9, -453.3, 13.1, -4], [-106.5, -450.9, 14, -4], [-102.4, -444.1, 19.6, -4], [-107.8, -435.3, 9.4, -4], [-100.4, -434.4, 11.2, 2], [-96.2, -437.7, 15.9, -4],
  [-116.2, -428, 13.5, -4], [-110.9, -431.8, 11.9, -4], [-106.6, -431.2, 12.6, -4], [-96.1, -428.3, 14.1, -4], [-89, -431.2, 13, -4], [-113.3, -427.2, 15.5, -4],
  [-104.7, -422.3, 15, -4], [-97.6, -425.1, 17.6, 3], [-95.1, -427.7, 10.5, 2], [-86.3, -423, 10.7, -4], [-82.3, -425, 9.7, -4], [-107.8, -416.4, 11.4, 0],
  [-97.9, -417, 18.4, 3], [-94.9, -420, 17.2, 2], [-89.7, -419.3, 11.1, -4], [-80.6, -420.6, 11.6, -4], [-79.7, -418.7, 12.3, -4], [-106.6, -416, 11.9, -4],
  [-99.7, -414.4, 16.6, -4], [-92.4, -411.2, 17.4, 1], [-87.5, -413.5, 19.1, 2], [-71.4, -411, 17.2, -4], [-95.1, -408.5, 11.7, -4], [-75.9, -405.5, 18.9, 2],
  [-71.7, -406.9, 19.6, -4], [-69.4, -401.7, 16.6, -4], [-64.4, -401.6, 19.6, -4], [-168.6, -397.6, 15.1, -4], [-149, -397.1, 15, -4], [-75.9, -395.4, 19.3, -4],
  [-67.4, -396.9, 15.6, -4], [-80.8, -389, 13.4, 0], [-73, -388.7, 12.1, 3], [-66, -391.9, 18.3, 2], [-70.3, -384.7, 10.1, 1], [-59.1, -386.4, 13.8, 2],
  [-152.7, -376.2, 13.8, -4], [-72.4, -378.4, 10, 2], [-146.3, -363.5, 14.5, 1], [-107.8, -359, 11.4, 2], [-101.9, -359.3, 15.4, -4],
  [-79.5, -358.8, 8.1, 3], [-132.4, -355.9, 15.7, 2], [-107.5, -357.8, 12.1, -4], [-76.4, -354.9, 11.1, 2], [-37.7, -353.7, 14, 0], [-30.1, -355.3, 11.6, 3],
  [-67.3, -347.1, 8.3, -4], [-43.3, -350.9, 9.8, 1], [-33.6, -348.8, 10.2, -4], [-40.5, -346, 13.5, 0], [-30.5, -344.6, 10.5, 3], [-81.9, -337.5, 11.3, 2],
  [-62, -337.1, 14.1, 1], [-47.6, -339.9, 14.8, 2], [-35.3, -340, 13.1, -4], [-29.7, -340.7, 9.9, 3], [-56.9, -329.6, 19.6, -4], [-49.8, -331, 15.4, -4],
  [-42.8, -330.3, 8.7, -4], [-122, -326.7, 15.3, -4], [-108, -323.9, 13.4, 3], [-56.3, -326.4, 9.3, 2], [-25.6, -327.8, 11.7, 1], [-74.5, -318.2, 16.6, 2],
  [-68, -320.8, 7.7, -4], [-45.3, -319.6, 11.1, 3], [-28.4, -320.5, 10.6, -4], [-104.2, -313.3, 13.6, -4], [-80.1, -314.4, 17.6, -4], [-51.8, -315.6, 9.8, 0],
  [-49.5, -317, 14.9, 3], [-107.3, -309.9, 10.1, 2], [-88.2, -308.6, 19.6, -4], [-34.5, -306.8, 8.6, -4], [-91.8, -301.3, 13.7, 0], [-74.6, -300.9, 13.2, -4],
  [-40.9, -300.8, 8.3, -4], [-92, -298.6, 10, 1], [-90.2, -295.2, 14.6, -4], [-69.7, -299.1, 10.6, 0], [-62.9, -299.6, 10.9, -4], [-88.6, -289.8, 15.7, 2],
  [-77, -288.9, 13.2, -4],
  // From the street views.
  [-128.8, -388.9, 18.5, -4], [-125.1, -390, 19, -4], [-137.9, -385.6, 17, -4], [-143.4, -380.7, 15.5, -4], [-133.1, -407.4, 18.6, -4], [-104.2, -394.9, 18.4, -4],
  [-96.4, -396.9, 17.2, -4], [-91.6, -346.2, 13.4, 2], [-69.5, -358.4, 10.6, 2], [-47.2, -310.7, 10.8, 2], [-53.5, -296.4, 11, 2], [-57.9, -298.8, 12, 3],
  [-59.2, -303.7, 10.2, 2], [-64.1, -307.3, 12.4, 2], [-66.3, -313.1, 9.6, 3], [-71.3, -316.4, 11, 2], [-76.7, -320.5, 9.2, 2], [-95.2, -378.4, 5.6, 2],
  [-102.5, -359.9, 4.6, 2], [-107.9, -362.8, 5.2, 2], [-111.3, -369.5, 5.8, 3], [-118.6, -374.2, 4.8, 2], [-128.6, -370.2, 5, 2], [-133.7, -362, 5.4, 2],
  [-132.5, -396.7, 5.6, 2], [-134, -401.3, 6, 3], [-139.2, -403.8, 5.2, 2], [-152, -389.5, 5, 2], [-144.7, -412.5, 5.8, 2], [-86, -332.7, 5, 2], [-90.9, -336.8, 4.4, 2],
  [-64.7, -344.8, 5.2, 2], [-66.8, -351.2, 4.8, 2], [-66, -381.6, 14.6, 1], [-63.3, -385.2, 12.8, 0],
]
// Bushes: [x, z, height]. Lilac and currants in the gardens, willow herb and young growth by the fences.
export const bushes = []
{
  const wave = i => { const v = sin(i * 71.3 + 4.1) * 6133; return v - Math.floor(v) }
  let i = 0
  const row = (spot, from, to, off, spread, n, high) => { for (let k = 0; k < n; k++) bushes.push([...spot(from + (to - from) * (k + wave(i++)) / n, off + spread * (wave(i++) - .5)), high * (.6 + .5 * wave(i++))]) }
  row(at, 242, 252.6, 5, .9, 7, 3.2); row(at, 236, 241, 4.9, .8, 3, 1.8); row(at, 206, 232, -6.2, 2.4, 14, 1.7); row(at, 187, 204, -9, 4, 9, 1.6)
  row(at, 268.4, 283, -5.6, 1, 12, 1.3); row(at, 272, 296, -10, 5, 14, 1.6); row(at, 200, 230, 9.6, 3, 13, 1.8); row(at, 272, 288, 6.6, 1.2, 8, 1.6)
  row(at, 322, 335, -9, 4, 15, 2.2); row(at, 338, 345, -8.4, 4, 6, 1.8); row(at, 321, 341, -13, 4, 12, 1.7); row((s, o) => by('paved', s, o), 4, 20, 6.8, 3, 11, 1.7); row((s, o) => by('paved', s, o), 32, 54, 7, 3, 10, 1.6)
  row((s, o) => by('paved', s, o), 10, 38, -7, 3, 13, 1.5); row((s, o) => by('dirt', s, o), 50, 66, 6.4, 1.6, 8, 1.4); row(at, 234, 256, -10.4, 3.4, 12, 1.5); row(at, 238, 256, 10, 4, 9, 1.6)
  row(at, 319, 340, 17, 4, 14, 1.8); row(at, 305, 318, 18, 3, 8, 1.7); row(at, 293, 303, 5.6, .8, 5, 1.1)
}
// Climbers on the shed of No. 14, the rusty sheets, and round a pine.
// Lower down, a thicket of slim birches and aspens hides the garages opposite the shops, and willows stand behind the pole.
export const thicket = []
{
  const wave = i => { const v = sin(i * 47.7 + 2.3) * 7919; return v - Math.floor(v) }
  for (let k = 0; k < 26; k++) { const s = 111 + 1.34 * k; thicket.push([...at(s + .8 * wave(k), 5.5 + 1.9 * wave(k + 40)), +(6.4 + 5.6 * wave(k + 80)).toFixed(1), [1, 0, 3, 1, 1][k % 5]]) }
  for (let k = 0; k < 37; k++) bushes.push([...at(111 + k, 4.9 + 2.3 * wave(k + 120)), 1.3 + 1.5 * wave(k + 160)])
  for (let k = 0; k < 13; k++) bushes.push([...at(123.4 + .8 * k, -5.6 - 4.4 * wave(k + 210)), 1.6 + 1.7 * wave(k + 240)])
  // In 2019 the left side below No. 5 was a wall of bird cherry and maple.
  for (let k = 0; k < 24; k++) { const s = 188 + 1.84 * k; trees.push([...at(s, -9.5 - 11 * wave(k + 300)), +(6.8 + 5.4 * wave(k + 330)).toFixed(1), [2, 2, 3, 2][k % 4]]) }
  for (let k = 0; k < 34; k++) bushes.push([...at(187.4 + 1.3 * k, -6.3 - 4 * wave(k + 370)), 1.7 + 1.9 * wave(k + 410)])
}
export const climbers = [[...at(296.4, 5.9), 1.7], [...at(299.6, 5.9), 1.8], [...at(301.4, 6.4), 1.5], [...at(200.6, 7), 1.5], [...at(203.4, 7), 1.7], [...at(206, 7), 1.4]]

// ----- Ground that stays clear -----
const wingSites = wings.map(w => {
  const h = homes[w.of], middle = (w.from + w.to) / 2, long = w.to - w.from
  if (w.side === 'left' || w.side === 'right') { const k = w.side === 'right' ? 1 : -1, [x, z] = h.point(k * (h.w + w.out) / 2, -k * middle); return site(x, z, w.out, long, h.a) }
  const k = w.side === 'front' ? 1 : -1, [x, z] = h.point(k * middle, k * (h.d + w.out) / 2)
  return site(x, z, long, w.out, h.a)
})
export const solids = [...places, ...sheds, ...blocks, unfinished, ...tunnels, ...frames, canopy, ...wingSites]
const box = { west: -205, east: 20, north: -475, south: -245 }
const near = (x, z) => x > box.west && x < box.east && z > box.north && z < box.south
const onFloor = bySquares((x, z, margin) =>
  solids.some(h => h.contains(x, z, .15 + margin)) || heaps.some(([a, b, r]) => hypot(x - a, z - b) < r * .9 + margin) || beds.some(([a, b, , w]) => abs(x - a) < w / 2 + margin && abs(z - b) < 1.6 + margin) ||
  [...tarpaulins, ...tyres.map(p => [...p, .3])].some(([a, b, r]) => hypot(x - a, z - b) < r + margin) || homeCars.some(([a, b]) => hypot(x - a, z - b) < 1.6 + margin))
export const onMiddleFloor = (x, z, margin = 0) => near(x, z) && onFloor(x, z, margin)
// Trees of the survey stop here, because the list above holds them. Undergrowth stops at the gardens only.
export function byMiddleStreet(x, z) {
  if (!near(x, z)) return false
  const [s, off] = street.along(x, z)
  return s > 186 && s < 350 && abs(off) < 46
}
export function onMiddlePlots(x, z) {
  if (!near(x, z)) return false
  const [s, off] = street.along(x, z)
  if (off < -9 && off > -37 && s >= 348) return s < 365 // The house and garden of No. 9 reach further north.
  return s > 186 && s < 348 && (off < 0 ? off > -37 : off < (s < 302 ? 33 : 17))
}

// What a visitor cannot walk through.
const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
const strip = ([a, b], [c, d], r = .07) => {
  const l = hypot(c - a, d - b), u = -(d - b) / l * r, v = (c - a) / l * r
  return [[a + u, b + v], [c + u, d + v], [c - u, d - v], [a - u, b - v]]
}
export function middleObstacles() {
  return [
    ...solids.filter(s => s !== canopy && !frames.includes(s)).map(s => s.ring), ...frames.map(({ ring, high }) => ({ ring, height: high })),
    ...[...trees, ...thicket].filter(([, , h]) => h > 5).map(([x, z, h]) => square(x, z, h > 15 ? .22 : .16)), ...pillars.map(([x, z]) => square(x, z, .3)),
    ...heaps.map(([x, z, r, w, h]) => ({ ring: site(x, z, r * 1.2, w * 1.2, up).ring, height: h * .8 })), ...tyres.map(([x, z]) => ({ ring: square(x, z, .3), height: .46 })),
    ...fences.flatMap(({ points, high, worn }) => worn ? [] : points.slice(1).map((p, i) => ({ ring: strip(points[i], p), height: high }))),
    ...wickets.map(({ p: [x, z], a, wide, high }) => ({ ring: strip([x - wide / 2 * cos(a), z - wide / 2 * sin(a)], [x + wide / 2 * cos(a), z + wide / 2 * sin(a)]), height: high })),
  ]
}
