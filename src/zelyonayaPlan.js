// Zelyonaya Street from the highway up to the ponds. No street view car has driven it. The south
// corner follows the views of autumn 2019 and spring 2025, with positions from bearings in one or
// two of them. The plots follow a satellite view read in December 2026: places, sizes and roof
// colours, good to two or three metres. Walls, windows, porches, heights and the kinds of trees
// are estimates, because trees hide every house from the road.
import { site } from './allotmentPlan.js'
import { streetLine } from './streetLine.js'

export const zelyonayaName = 'Зелёная улица'
// The same line as in the map, so that this module needs no map data.
export const route = [
  [662.4, 787.2], [660.1, 783.6], [651.4, 778.3], [641.4, 775.2], [632.9, 769.2], [627.7, 759.9], [626.3, 750.2], [623.4, 738.3],
  [614.9, 727.6], [566, 674.4], [548.8, 651.2], [539.2, 632.5], [513.3, 540.7], [509.8, 516.8], [505.3, 447.8], [503, 404.1],
  [498.9, 387.3], [487.9, 342], [482.8, 322], [471.8, 278.3], [469, 267.4], [448.1, 201.8], [442.4, 186.7], [419.7, 133.1],
]
export const laneWidth = 5.8
export const { length: laneLength, spot, along } = streetLine(route)

// The lane behind the plots is a gravel drive at both ends and a grass track between them.
export const backLane = [
  [740, 754.2], [739.9, 749], [739.3, 742.3], [730.8, 724], [716.7, 703.5], [702.9, 684.2], [698, 670.8], [685.2, 609.3], [681.9, 587.8],
  [671.1, 562.3], [661.4, 543], [646.4, 503.2], [641.7, 500.6], [636.3, 500.5], [616, 504.5], [601.4, 509.9], [589.3, 515.2], [513.3, 540.7],
]
// The drive by the root cellar. Beyond the first plot only a trodden line goes on uphill.
export const plotDrive = [[614.9, 727.6], [629.2, 714.4], [624.9, 689.9], [615.9, 652.6]]
// Tracks between the plots, by their first point: a drive with two ruts, or a trodden line.
export const sideTracks = new Map([['505.3,447.8', 3.1], ['482.8,322', 3], ['629.2,714.4', 3], ['498.9,387.3', 0], ['471.8,278.3', 0]])
export const isLane = (line, name) => name === zelyonayaName || (line[0][0] === 740 && line[0][1] === 754.2)

// The wall with the porch, how far along it, width and depth of the porch, colours of the boards and
// the porch roof, height of the walls and rise of the roof, then the roof itself. `ridge` names the
// wall that the ridge runs beside, where that is not the longer one.
const brown = 0x7b6150, slate = 0xb4b5ae, white = 0xcdd0cb, red = 0xa8463a
export const laneHouses = new Map([
  [800847226, [3, .3, 3.3, 1.5, 0xa98a5c, 0x6d5848, 2.72, 1.9, { roof: brown, chimneys: 1 }]],
  [883918067, [0, .36, 3.1, 1.45, 0x8d8573, 0x8f4a3c, 2.84, 2.3, { roof: slate, chimneys: 2 }]],
  [883918068, [2, .5, 2.7, 1.4, 0x7f9a80, 0x8a8f8b, 2.6, 2.2, { roof: slate, chimneys: 1 }]],
  [883918064, [2, .34, 3, 1.4, 0xb98d48, 0x87443a, 2.58, 2.05, { roof: red, chimneys: 1 }]],
  [800847227, [3, .4, 3.6, 1.6, 0x7f9bab, 0x9fb1ba, 2.8, 2.3, { roof: 0xb9c8d1, chimneys: 1 }]],
  [800847228, [0, .42, 3.4, 1.5, 0x7b5a3c, 0x5a4a40, 2.78, 2.36, { roof: 0x5f4b40, chimneys: 1 }]],
  [171778296, [3, .45, 5.2, 2.3, 0x9a8a6c, 0x6f594a, 2.74, 2.1, { roof: brown, chimneys: 1, ridge: 0 }]],
  [171778297, [0, .5, 3.4, 1.5, 0x88976f, 0x8c918d, 2.7, 2.4, { roof: white, chimneys: 1, ridge: 0 }]],
  [171778301, [0, .32, 3.6, 1.6, 0x8b6544, 0x8b908d, 2.76, 2.6, { roof: white, chimneys: 1, ridge: 0 }]],
  [800847225, [0, .66, 3.8, 1.7, 0xc0a878, 0x6b5547, 2.9, 2.6, { roof: brown, chimneys: 1 }]],
  [883918066, [0, .5, 2.6, 1.3, 0x8b7053, 0x5d4d42, 2.46, 1.7, { roof: 0x695347, chimneys: 1 }]],
  [883918065, [1, .5, 2.3, 1.2, 0x98856a, 0x66554a, 2.32, 1.5, { roof: 0x6d574b, chimneys: 0 }]],
  // Seen from above, but not on the map yet.
  [9101, [1, .32, 3.9, 1.7, 0x6f8b8a, 0x8c4238, 3, 3.1, { roof: 0xae4238, chimneys: 1 }]],
  [9102, [1, .5, 3, 1.5, 0x9aa38f, 0x72706a, 2.66, 2.1, { roof: 0x8b8278, chimneys: 1 }]],
  [9103, [1, .62, 3.8, 1.6, 0xb79a62, 0x8c3f38, 2.9, 2.7, { roof: 0xac4039, chimneys: 1 }]],
  [9104, [1, .4, 3.4, 1.5, 0x7a7568, 0x7e8483, 2.7, 2.2, { roof: 0x989c98, chimneys: 2 }]],
  [9105, [1, .5, 3, 1.4, 0xa58a68, 0x6f685f, 2.62, 2, { roof: 0x877e75, chimneys: 1 }]],
])
export const unmapped = [
  [9101, site(588.4, 533.6, 11.6, 11.2, -.3).ring], [9102, site(592.5, 559.5, 8.4, 9.8, -.28).ring], [9103, site(546, 284, 11.6, 10.2, -.2).ring],
  [9104, site(547.3, 257.6, 12.6, 7.4, -.2).ring], [9105, site(565, 327.6, 9.8, 7.4, -.16).ring],
]

// Yard buildings in the form the garden builder takes: the door is on the +v side.
const yard = (x, z, w, d, a, eave, rise, paint, roofTint, more) => ({ ...site(x, z, w, d, a), eave, rise, paint, roofTint, ...more })
const across = Math.PI / 2, glass = { tunnel: true }
export const plotSheds = [
  // By the corner: a dark plank shed under the birches, and what is left on the garden plot.
  yard(606, 775.4, 4.6, 3.4, .5, 1.98, .72, 0x51463b, 0x5b544c),
  yard(597.4, 736, 4.2, 3.2, -.36, 2.04, .5, 0xb39d6b, 0xaeb4b4),
  yard(684.5, 725.6, 5, 6, -.497, 2.3, 1.1, 0x7c6b59, 0x8fa0aa),
  yard(669.5, 732.6, 5, 6.8, -.497, 2.35, 1.75, 0x8a5f3f, 0x786d61),
  // First plot uphill, with a long row of greenhouses.
  yard(667.6, 704.4, 4.6, 5.2, -.332, 2.12, .9, 0x74604b, 0x68584b), yard(669.4, 711.6, 4.8, 4.6, -.332, 2.06, .7, 0x8d979b, 0xaebfc8),
  yard(652.6, 683.4, 3.2, 5.4, -.332 + across, .84, 1.4, null, null, glass), yard(646.6, 685.4, 3.2, 5.4, -.332 + across, .84, 1.4, null, null, glass),
  yard(633.6, 659, 4.4, 3.4, -.349, 2.02, .82, 0x7c5a48, 0xa24a3a), yard(623.6, 641.4, 8, 5, -.314, 2.24, .9, 0xa7b0ae, 0xb6c5ce),
  yard(686.4, 654.4, 3.6, 5.2, -.35, 2.1, .7, 0x7d7566, 0x8c918f),
  // Behind the garden turn.
  yard(562.8, 545, 9, 5.4, -.28, 2.5, 1.2, 0x9a7657, 0xd0442f), yard(563.8, 531, 7.4, 4.6, -.28, 2.3, 1, 0x86684e, 0xc84a34),
  yard(577, 526.6, 7.6, 4, -.28, 2.2, .9, 0x776351, 0x9a4f3c), yard(594.8, 574.4, 4.4, 5.6, -.28, 2.14, .8, 0x7b7364, 0x8b8f8c),
  yard(533.2, 540.6, 2.9, 4.6, -.28 + across, .8, 1.3, null, null, glass), yard(570, 567.4, 2.9, 5.6, -.28 + across, .8, 1.35, null, null, glass),
  yard(583, 586.4, 3.4, 3, -.4, 2, .6, 0x7a6a55, 0x706a60),
  yard(625.8, 522.2, 7, 4, -.2, 2.2, .8, 0x80786a, 0x8a8d8a), yard(628.2, 528.6, 6.4, 2.8, -.2, 2, .5, 0x80604c, 0x8b5243),
  yard(639.6, 526.6, 6.6, 7, -.3, 2.44, 1.1, 0x8c979d, 0x8c9da9), yard(647, 522, 5.2, 5.2, -.3, 2.3, .8, 0xbab8ac, 0xc6cac8),
  // The plot at the bend of the side lane.
  yard(589.4, 489.6, 4.6, 10.4, -.36, 2.4, 1.3, 0x6a5342, 0x59473c), yard(572.4, 492.6, 7.4, 4.8, -.3, 2.3, .8, 0xaaa698, 0xc2bfb6),
  yard(554, 510, 6.2, 4.8, -.3, 2.2, 1, 0x787162, 0x85847d), yard(549.4, 498.8, 2.9, 6.2, -.2 + across, .8, 1.3, null, null, glass),
  yard(542.2, 500.3, 2.9, 6.2, -.2 + across, .8, 1.3, null, null, glass),
  // Around the mown lawn.
  yard(564.4, 390, 4.8, 4.2, -.28, 2.14, .9, 0x8d5e4a, 0xc84a36), yard(518.4, 432.6, 4.4, 5, -.25, 2.12, .8, 0x7b6e5e, 0x7e7a72),
  yard(530.4, 432.4, 3.2, 2.8, -.25, 2, .5, 0xb7b6ac, 0xc8cbc9), yard(523.4, 452, 4.6, 3.6, -.25, 2.1, .8, 0x74583f, 0x6d5545),
  yard(547.4, 461.4, 4, 3.6, -.25, 2.1, .7, 0x7690a0, 0x8b999e), yard(592.4, 441.6, 5, 4.4, -.28, 2.16, .8, 0x7e786a, 0x8b8d88),
  yard(608.6, 431, 4.2, 4.6, -.28, 2.1, .9, 0x4d4339, 0x4e4841), yard(551.4, 449.4, 2.9, 5.6, -.25 + across, .8, 1.3, null, null, glass),
  // The last plots before the ponds.
  yard(537.6, 281.6, 5, 6.6, -.2, 2.5, 1.7, 0xb79a62, 0xd0402e), yard(558.7, 294.4, 7.8, 4.4, -.2, 2.26, .8, 0x9aa7ac, 0xb4c1c8),
  yard(551.4, 317.4, 7.4, 6, -.18, 2.4, 1.4, 0x74604c, 0x6c574a), yard(576, 329.4, 6.4, 6.2, -.18, 2.3, .9, 0xb0b1a8, 0xc3c8c6),
  yard(570.4, 337, 5, 4.2, -.16, 2.1, .9, 0x705a47, 0x6a5749), yard(568.6, 314.6, 4.8, 6.8, -.18, 2.2, 1, 0x7a6551, 0x715c4e),
  yard(538.8, 330.8, 3, 6.4, -.12 + across, .84, 1.36, null, null, glass),
].map(s => ({ ...s, xz: [s.x, s.z], width: s.w, depth: s.d, angle: s.a, level: H => Math.max(...s.ring.map(p => H(...p))) + .03 }))

// An earth-banked root cellar with a board roof under torn felt. The front faces the drive.
export const cellar = { ...site(590.6, 711.8, 3.2, 5, -.087), high: 2.9, bank: 1.15 }
export const slab = { x: 639.5, z: 671, w: 8.6, d: 8.2, a: -.34 }

// Timber poles on the right of the lane. The first one has two braces and stood in both views.
export const bracedPole = [655.9, 768.2, 10]
export const polePlaces = [
  bracedPole, [627.5, 737.5], [596.5, 701], [572.5, 671], [549, 638], [534.4, 600.6], [523.9, 559.9], [515.4, 523.5], [512, 485],
  [509.9, 452.6], [507.8, 412], [500.9, 376], [491.7, 338], [482.2, 300], [473.7, 261], [461.8, 228], [450.7, 196], [437.4, 159],
]
// Every other pole carries a lamp. How many there are is an estimate.
export const lampPoles = polePlaces.filter((_, i) => i % 2 === 1)

// Fences: both ends, colour, wire or boards, height.
export const plotFences = [
  [575.6, 740, 602.8, 729.8, 0x7d786a, false, 1.14], [602.8, 729.8, 604.6, 734.4, 0x7d786a, false, 1.14], [575.6, 740, 578, 747.4, 0x77715f, false, 1.1], [578, 747.4, 589.4, 743.6, 0x77715f, false, 1.1],
  [637.4, 691.4, 645, 713.6, 0x6b6152, false, 1.52], [650.4, 719.4, 676.6, 713.6, 0x625a4d, false, 1.52], [676.6, 713.6, 670.8, 691, 0x6f6656, false, 1.46],
  [608.6, 502.4, 625.8, 496.4, 0x5c6a58, false, 1.42], [625.8, 496.4, 619.4, 481, 0x646c5c, false, 1.42], [596.4, 506.6, 565, 515.4, 0x6b6656, false, 1.3], [565, 515.4, 561.4, 499.4, 0x75705f, false, 1.2],
  [520, 412.6, 560.6, 404.4, 0x67695e, true, 1.2], [520, 412.6, 524.6, 427.6, 0x67695e, true, 1.2],
  [541.4, 584.4, 560.6, 576.8, 0x7a6f5c, false, 1.16], [541.4, 584.4, 545.4, 594.6, 0x7a6f5c, false, 1.16], [545.4, 594.6, 580.4, 596, 0x67695e, true, 1.2],
  [500.6, 325.4, 527, 321.8, 0x67695e, true, 1.2], [500.4, 262.6, 527.6, 260.4, 0x70695a, false, 1.24],
]
// Rows of bushes that show as dark lines from above: ends, height and width.
export const hedges = [
  [[520, 414], [560, 405.8], 1.6, 1.1], [[512.4, 444.6], [544, 436.4], 1.3, 1], [[541, 443.6], [572, 435.8], 1.5, 1.1], [[584, 594.4], [612, 584], 1.5, 1.3],
  [[500, 327.6], [536, 322.8], 1.7, 1.4], [[515, 310.6], [548, 306], 1.9, 1.7], [[498, 285], [528, 279], 1.8, 1.5], [[652, 560], [622, 572], 1.4, 1.2],
]
export const beds = [[576.8, 508, -.3, 7], [530, 441, -.25, 6.4], [548.6, 571.4, -.28, 5.4], [661.4, 722.6, -.33, 5.2], [517.6, 296.4, -.2, 7]]

// [x, z, height, kind]. 0 and 1 are birches, 2 is maple, alder or bird cherry, 3 poplar and aspen.
export const oldPoplar = [601.6, 750.4, 26, 3]
export const plotTrees = [
  oldPoplar, [614, 746, 15, 0],
  // Birches and aspens with many stems over the plank shed.
  [612.6, 779.6, 14.4, 0], [614.2, 780.4, 15.8, 0], [613.4, 782.2, 13.4, 1], [620.8, 778.4, 16.6, 3], [622.4, 777.2, 15.2, 3], [627.6, 783.4, 14.6, 1], [629, 782.2, 16.2, 0], [617.8, 787.4, 13.8, 1],
  // Two tall aspens stood by the pole in 2019. The thicket behind them closes the bend.
  [650.2, 763.6, 19.4, 3], [652.6, 761, 18.2, 3],
  [641.6, 766.2, 6.4, 2], [644.2, 763.6, 7.4, 2], [646.6, 766.4, 5.4, 1], [647.4, 759.2, 7.8, 2], [642.8, 757.4, 6.8, 1], [638.6, 758.6, 7.2, 2], [637.4, 751.4, 6.2, 2], [644.4, 751.6, 8, 1],
  [650.4, 754.6, 6.6, 2], [656.6, 757.4, 7.4, 2], [661.2, 762, 5.8, 2], [663.6, 755.4, 7, 1], [659.4, 749.2, 7.8, 2], [651.6, 745.8, 6.4, 2], [667.4, 766.6, 6.2, 1], [634.4, 743.4, 5.6, 2],
  // The bushy willow behind the cellar, and the west side of the lane.
  [578.4, 696, 12.6, 2], [580.6, 699.4, 10.8, 2], [584.4, 721.4, 5.4, 2], [606.6, 742.4, 6.2, 2], [609.6, 757.4, 7.4, 1], [600.8, 765.6, 8.6, 2], [592.6, 757.4, 7.2, 1], [584.8, 752.8, 6.6, 2], [613.2, 768.6, 8.8, 2], [571.6, 729.4, 7.8, 2], [577.8, 717.4, 6, 1],
  // Round trees standing alone in the meadow.
  [618.4, 683.4, 6.4, 2], [606.4, 655, 7.2, 2], [595.4, 640, 8.6, 0], [586.6, 626, 6, 2], [661.4, 668, 7.4, 2], [673.2, 673.4, 9.2, 0], [689.6, 690.4, 8.2, 1], [655, 640, 6.8, 2],
  [647.4, 627, 9.2, 0], [611.4, 611, 7, 2], [637.4, 606, 8.4, 1], [660.6, 610.4, 7.2, 2], [589.4, 604.6, 6.2, 2], [575.4, 608.2, 5.4, 3], [603.4, 588.4, 9.2, 0], [620.4, 577, 7.4, 2],
  [640.4, 560.4, 9.6, 0], [654.6, 577, 7, 2], [666, 592.4, 8.2, 1], [556.4, 625.6, 5.6, 2], [566.8, 645.4, 6.4, 1], [579.4, 662, 5.2, 2], [606.4, 673.4, 5, 2], [609.4, 700.4, 6.2, 2],
  // Apple, cherry and rowan round the houses.
  [648.8, 695.6, 4.6, 2], [664.2, 693.4, 4.2, 2], [644.2, 638.4, 4.8, 2], [632.6, 617.2, 5.6, 2], [617.4, 619.4, 7.4, 1], [576.4, 577.4, 4.4, 2], [557.6, 588.4, 4.8, 2], [549.4, 571.2, 4, 2], [541.8, 558.2, 4.6, 2],
  [576.6, 549.6, 5.2, 2], [603.4, 546.8, 6.8, 2], [605.4, 566.4, 7.6, 1], [600.4, 526.4, 5.4, 2], [616.4, 520.4, 7.2, 1], [618.6, 487.6, 5.6, 2], [598.4, 497.2, 4.6, 2], [577.4, 484.4, 5.2, 2], [557.2, 503.4, 4.8, 2], [553.4, 484, 7.8, 0],
  [534.4, 511.4, 6.2, 2], [523.4, 494.4, 7.4, 1], [519.4, 471.4, 8.8, 0], [531.4, 464.4, 5.6, 2], [559.4, 455.4, 5, 2], [571.4, 452.8, 6.6, 2], [584.4, 424.2, 7.6, 1], [560.4, 428.4, 4.4, 2], [536.4, 447.2, 4.6, 2], [514.4, 421.4, 6.4, 2],
  [530.4, 294.2, 6, 2], [556.4, 279.4, 5.4, 2], [559.4, 267.4, 7.4, 1], [535.4, 250.4, 8.2, 0], [528.4, 309, 5, 2], [543.4, 306.4, 6.4, 2], [560, 304, 7.8, 1], [550.4, 340.6, 5.6, 2], [522.4, 341.4, 6.8, 2], [506.4, 299.4, 6.2, 2], [503.4, 277.6, 5.8, 1],
]

// Closed broad-leaved wood reaches the lane north of the plots and stands behind them.
export const woods = [
  { box: [510, 377, 570, 402], n: 44, h: [8, 6] }, { box: [576, 384, 660, 426], n: 56, h: [9, 6] }, { box: [612, 436, 690, 488], n: 62, h: [8, 6] },
  { box: [545, 466, 582, 480], n: 13, h: [7, 5] }, { box: [580, 240, 690, 380], n: 66, h: [9, 7] }, { box: [506, 346, 562, 370], n: 34, h: [8, 6] },
  { box: [452, 292, 474, 372], n: 34, h: [7, 5] }, { box: [474, 398, 498, 474], n: 34, h: [6, 5] }, { box: [505, 200, 560, 240], n: 20, h: [8, 6] },
]
const wire = [[510, -17.2], [546.7, 191.5], [678.7, 437.1], [828.9, 662.1]]
const underWire = (x, z, margin) => {
  for (let i = 1; i < wire.length; i++) {
    const [a, b] = [wire[i - 1], wire[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)))
    if (Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < margin) return true
  }
  return false
}

const houseIds = new Set(laneHouses.keys())
export const isLaneHouse = id => houseIds.has(id)
const homes = [...unmapped.map(([, ring]) => ring), ...[
  [559.2, 560.4], [549.3, 545], [567.4, 585.2], [638.3, 650], [626.1, 628.7], [657.5, 703.5], [570.6, 416], [580.5, 439.8], [592.7, 462.5], [605.3, 491.6], [675, 635.6], [681.3, 656.7],
].map(([x, z]) => site(x, z, 11, 11, -.3).ring)]
const centre = ring => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length]
const homeCentres = homes.map(centre)
// Houses with their porches, sheds, the cellar and the slab.
export function onPlotFloor(x, z, margin = 0) {
  if (x < 500 || x > 700 || z < 235 || z > 790) return false
  return homeCentres.some(([a, b]) => Math.hypot(x - a, z - b) < 7.4 + margin) || plotSheds.some(s => s.contains(x, z, .3 + margin)) ||
    cellar.contains(x, z, .9 + margin) || Math.hypot(x - 590.8, z - 716.6) < 2.8 + margin || Math.hypot(x - slab.x, z - slab.z) < 6 + margin
}

const inside = (x, z, ring) => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
// Garden plots and the open meadow, where the only trees are the ones listed above.
const open = [
  [[566, 712], [588, 704], [640, 662], [697, 668], [700, 740], [690, 764], [664, 784], [640, 768], [628, 792], [606, 792], [580, 760], [564, 738]],
  [[527, 602], [532, 570], [520, 540], [590, 508], [636, 494], [660, 540], [690, 600], [697, 668], [640, 672], [592, 706], [556, 664], [544, 640]],
  [[508, 404], [562, 398], [590, 412], [600, 434], [604, 474], [640, 474], [636, 494], [590, 508], [512, 536], [508, 470]],
  [[498, 246], [556, 242], [566, 262], [560, 300], [584, 312], [584, 346], [560, 350], [500, 340], [494, 300]],
]
export function onLanePlots(x, z) {
  if (x < 494 || x > 700 || z < 242 || z > 792) return false
  return open.some(ring => inside(x, z, ring))
}
// Hardly any conifer shows from above between the railway and the power line.
export const isBroadleaf = (x, z) => x > 440 && x < 720 && z > 236 && z < 795

export const woodTrees = []
{
  let seed = 41907
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const { box: [x0, z0, x1, z1], n, h: [low, more] } of woods)
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * rand(), z = z0 + (z1 - z0) * rand(), h = low + more * rand(), kind = Math.floor(rand() * 4)
      const [s, off] = along(x, z)
      if (underWire(x, z, 9) || onPlotFloor(x, z, 1.6) || (s > 0 && s < laneLength && Math.abs(off) < 5.2)) continue
      if (woodTrees.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue
      woodTrees.push([x, z, h, kind])
    }
}

// Old concrete rubble in the grass at the left of the mouth: [x, z, width, height, turn].
export const rubble = [[650.3, 785.7, .74, .4, .3], [649.1, 784.8, .52, .34, 1.2], [651.6, 786.8, .46, .28, 2.1], [648.4, 786.2, .62, .3, .8], [650.2, 787.2, .36, .24, 1.7], [646.9, 785, .4, .22, 2.6]]
// Yellow marker of the gas pipe, in the view of 2025.
export const gasPost = [640.4, 780.2]
export const woodpiles = [[641.6, 699.6, 1.24, 5.2], [644.4, 706.8, 1.24, 3.6], [606.6, 523, .34, 3.8]]

const square = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]
export const laneThings = [
  ...plotSheds.map(({ ring }) => ring), site(cellar.x, cellar.z, cellar.w + 1, cellar.d + .6, cellar.a).ring, ...unmapped.map(([, ring]) => ring),
  ...polePlaces.map(([x, z]) => square(x, z, .16)), ...plotTrees.filter(([, , h]) => h > 5).map(([x, z, h]) => square(x, z, h > 18 ? .42 : .16)),
  square(...gasPost, .1), ...woodpiles.map(([x, z, a, w]) => site(x, z, w, .8, a).ring),
]
