import { site } from './allotmentPlan.js'
import { bendPosition, inDitch, inPathMouth, onShoulder } from './bendRoadPlan.js'

// Novostroyek on the station approach. OSM nodes 257421029, 6102486969
// and 6102486968 locate the two platforms and the marked crossing.
export const railStop = site(718.86, 750.6, 3.84, 1.61, -0.36)
export const stopSign = site(713.2, 753.48, 0.16, 0.16, -1.93)
// Faces the drivers from both sides, at the back of the bus platform.
export const returnSign = { ...site(793.9, 766.12, 0.16, 0.16, -Math.PI / 2), paired: true }
// The weathered lamp beside it: foot, and the way the road runs.
export const bendLamp = [790.4, 766.5, .07]
// The yellow diamond on the outside of the bend, for drivers from the station.
export const bendPriority = site(861.9, 742.6, .09, .09, 1.31)
export const litterBin = site(...railStop.point(2.56, 0.26), 0.47, 0.44, railStop.a)
export const railZebra = site(757.4, 754, 3.7, 7.46, 0.021)
export const railSigns = [-1, 1].map((s) =>
  site(...railZebra.point(-s * 2.64, s * 4.08), 0.09, 0.09, railZebra.a + (s * Math.PI) / 2),
)
export const platformHeight = 0.202
export const zebraHeight = 0.111

// Pairs of kerb and back edge. Follow the mapped pavement centres
// around the two waiting areas and leave the dirt road open at x=740.
const north = [
  [696, 765.42, 695, 763.48],
  [705.38, 760.51, 704.34, 758.46],
  [710.25, 757.96, 708.14, 753.86],
  [720.26, 754.05, 718.08, 748.37],
  [724.83, 752.37, 723.72, 747.35],
  [730.64, 751.68, 730.38, 749.08],
  [735.66, 751.05, 735.54, 748.27],
  [736.67, 750.25, 736.59, 747.87],
]
const east = [
  [743.25, 750.05, 743.13, 747.91],
  [744.4, 750.46, 744.34, 748.15],
  [754.02, 750.35, 754.02, 748.14],
  [755.52, 750.34, 755.52, 748.1],
  [759.22, 750.53, 759.22, 748.28],
  [760.72, 750.7, 760.72, 748.49],
  [770.2, 751.98, 770.2, 749.7],
  [779.73, 752.97, 779.85, 750.5],
  [789.6, 753.46, 789.5, 751.1],
  [797.8, 753.16, 797.4, 750.86],
  [804.5, 751.7, 803.8, 749.5],
  [811.2, 749.52, 810.4, 747.3],
  [819.89, 746.31, 819.07, 744.16],
  [829.06, 742.56, 828.18, 740.44],
  [838.1, 738.63, 837.14, 736.54],
  [846.8, 734.26, 845.7, 732.24],
  [854.77, 729.25, 853.38, 727.42],
  [862.01, 723.05, 860.4, 721.4],
]
const south = [
  [696.5, 773.52, 697.59, 775.65],
  [713.24, 764.77, 714.18, 767.04],
  [726.68, 759.53, 727.25, 761.88],
  [740.19, 757.86, 740.2, 760.04],
  [754.02, 757.69, 754.02, 759.78],
  [755.52, 757.68, 755.52, 759.82],
  [759.22, 757.92, 759.22, 760.01],
  [760.72, 758.11, 760.72, 760.22],
  [768.6, 759.3, 768.4, 761.55],
  [774.6, 761.3, 774.2, 763.65],
  [781, 762.78, 780.7, 765.25],
  [788.2, 764.1, 788, 766.1],
  [794.5, 764.3, 794.6, 766.42],
  [799.2, 763.5, 799.6, 766.25],
  [803.8, 762.9, 804.1, 765.55],
  [807.3, 762.5, 807.5, 764.75],
]
export const sidewalks = [north, east, south].flatMap((row, i) =>
  row.slice(1).map((b, j) => {
    const a = row[j]
    const depth = i === 2 && j >= 8 ? 4.6 : 0.68
    return { a, b, side: i === 2 ? 1 : -1, depth, start: j === 0, end: j === row.length - 2 }
  }),
)

// It comes down to the crossing, and on the north side to the dirt road.
export function pavementRise(x, z) {
  const crossing = (Math.abs(x - railZebra.x) - 1.88) / 1.5, lane = z < 754 ? (Math.abs(x - 740) - 3.3) / 1.1 : 1
  const ramp = Math.min(1, Math.max(0, Math.min(crossing, lane)))
  return zebraHeight + (platformHeight - zebraHeight) * ramp
}

// Sample the actual quadrilaterals used for the raised walkway.
export function bendLift(x, z) {
  if (x < 694 || x > 862.1 || z < 721 || z > 776) return 0
  if (railZebra.contains(x, z, 0.16)) return zebraHeight
  for (const { a, b, side } of sidewalks) {
    if (x < Math.min(a[0], a[2]) || x > Math.max(b[0], b[2])) continue
    if ((a[2] - a[0]) * (z - a[1]) * side > (a[3] - a[1]) * (x - a[0]) * side) continue
    if ((b[2] - b[0]) * (z - b[1]) * side < (b[3] - b[1]) * (x - b[0]) * side) continue
    const at = (k) => a[k + 1] + ((x - a[k]) * (b[k + 1] - a[k + 1])) / (b[k] - a[k])
    if ((z - at(0)) * side >= 0 && (z - at(2)) * side <= 0) return pavementRise(x, z)
  }
  return 0
}

// Include the recessed bus lane, plus room for overhanging branches.
export function onBendPaving(x, z, margin) {
  if (x < 694 - margin || x > 865 + margin || z < 719 - margin || z > 776 + margin) return false
  return onShoulder(x, z, margin) || inPathMouth(x, z) || inDitch(x, z) || sidewalks.some((walk) => onWalk(walk, x, z, margin))
}
function onWalk({ a, b, side, depth }, x, z, margin) {
  if (x < Math.min(a[0], a[2]) - margin || x > Math.max(b[0], b[2]) + margin) return false
  const at = (k) => a[k + 1] + ((x - a[k]) * (b[k + 1] - a[k + 1])) / (b[k] - a[k])
  return (z - at(0)) * side >= -depth - margin && (z - at(2)) * side <= margin
}
// The pavements past the crossing were laid anew in packed red grit.
export const renewed = ({ a }) => a[0] > 759
const newWalks = sidewalks.filter(renewed)

// What lies loose at the bend, beside the asphalt.
export function bendGround(x, z) {
  if (x < 759 || x > 865 || z < 719 || z > 776) return
  if (inPathMouth(x, z) || inDitch(x, z)) return 'earth'
  if (onShoulder(x, z) && bendPosition(x, z)[1] > 4.9 || newWalks.some((walk) => onWalk(walk, x, z, 0))) return 'gravel'
}

// Trees near enough to the bend to have their own limbs: foot, height, radius, form (see oldTrees.js).
const birch = { lime: 0, bark: 0x958d80 }, willow = { lime: 0, bark: 0x4b443b }
export const bendTrees = [
  [785.6, 776.9, 13.4, .15, { ...birch, clear: .2, spread: .26, low: 2 }],
  [805.2, 772.2, 9.4, .1, { ...birch, clear: .3, spread: .34, low: 1 }],
  [809.4, 768.4, 10.9, .13, { ...willow, stems: 3, clear: .2, spread: .5 }],
  [814.2, 766.8, 9.6, .12, { ...willow, stems: 2, clear: .24, spread: .46 }],
  [818.4, 765, 9, .1, { ...willow, stems: 2, clear: .3, spread: .4 }],
  [821.2, 763.2, 10.2, .09, { ...willow, clear: .34, spread: .22 }],
]

// Long axis of OSM 883918070, with a short gable facing the street.
// The awning, roof extension and the return of the fence are estimates.
export const bendHouseId = 883918070
export const bendHouse = site(684.5, 745.45, 9.89, 13.64, -0.497)
export const porch = site(...bendHouse.point(-0.62, bendHouse.d / 2 + 0.69), 7.3, 1.39, bendHouse.a)
export const plotScreens = [
  [-5.38, 9.23, 4.24, 0],
  [3.47, 9.23, 8.05, 0],
  [-7.45, 1.6, 15.26, Math.PI / 2],
  [7.45, 1.6, 15.26, Math.PI / 2],
].map(([x, z, length, turn]) => site(...bendHouse.point(x, z), length, 0.11, bendHouse.a + turn))

export function bendClearing(x, z) {
  if (x < 670 || x > 866 || z > 781 || z < 657) return false
  // Sight lines across the utility corridor and the two waiting areas.
  return (
    (x < 704 && z > 732 && z < 762 - 0.51 * (x - 687)) ||
    (x >= 704 && x < 822 && z > 724 - 0.1 * (x - 720) && z < 765) ||
    (z < 722 && Math.abs(x - 785.3 - 0.46 * (756.7 - z)) < 8) ||
    onBendPaving(x, z, 1)
  )
}
