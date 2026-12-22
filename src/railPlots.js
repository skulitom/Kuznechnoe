import { site } from './allotmentPlan.js'

// The station block has its own registration. The component median
// over 12 common OSM / Microsoft roofs is −1.26 m east, −3.63 m south.
// Use the short gable as the front, keeping the doors off the plot fences.
// Colours, porch positions and roof pitch are estimates from February 2021.
const cottage = (x, z, w, d, a, paint, rise, eave = 2.94) => ({
  ...site(x, z, w, d, a), paint, rise, eave,
})
export const gardenHouses = [
  cottage(941.17, 1180.93, 4.49, 6.14, 2.88, 0x805d39, 1.49),
  cottage(969.6, 1181.53, 4.13, 5.4, -0.64, 0x815132, 1.94),
  cottage(985.55, 1200.63, 5.71, 9.51, -0.73, 0xa57133, 1.68),
  cottage(983.17, 1206.6, 4.1, 6.72, 2.38, 0x6b5345, 1.77),
  cottage(992.4, 1226.4, 6.35, 8.39, -2.31, 0x947051, 2.21),
  cottage(995.3, 1191.3, 4.58, 6.8, 2.36, 0x674739, 2.12),
  cottage(1003.28, 1154.63, 4.21, 5.51, 2.51, 0xc08a2b, 1.77, 2.5),
  cottage(1013.4, 1184.56, 4.95, 6.19, -0.65, 0x997d62, 1.62),
  cottage(1028.24, 1178.89, 4.28, 5.3, 1.98, 0x35708b, 2.15),
  cottage(1029.9, 1159.0, 3.84, 4.25, 2.69, 0x775c3e, 1.58, 2.55),
  cottage(1044.1, 1218.9, 6.04, 6.87, 2.69, 0xc49551, 2.03),
  cottage(1028.72, 1248.82, 4.36, 6.74, 1.04, 0x81614d, 1.62),
  cottage(1035.22, 1256.97, 4.82, 6.82, 1.04, 0x5a6f79, 1.81),
]
// Both of these already have mapped polygons in town.json.
export const timberHouse = 138473101
export const railOffice = 138473110
// Former station toilets and the return of the path at OSM way 138473106.
// The first leg continues the footpath. Only the second rises to the door.
export const formerToiletsId = 138473111
export const formerToilets = site(876.15, 1146.275, 4.03, 5.19, Math.atan2(3.45, 2.1))
export const stationSteps = [
  [2.56, 3.93, .65], [3.93, 4.47, .52], [4.47, 5.01, .39], [5.01, 5.55, .26], [5.55, 6.09, .13],
].map(([from, to, rise]) => ({
  from, to, rise, ...site(...formerToilets.point(.5, (from + to) / 2), 1.8, to - from, formerToilets.a),
}))
export const stationRails = [-.84, .84].map(offset => {
  const u = .5 + offset
  return { u, ...site(...formerToilets.point(u, 4.46), .052, 3.26, formerToilets.a) }
})
export const byTracks = [
  cottage(904.65, 1182.65, 8.97, 8.39, 2.498, 0x624638, 2.31, 3.21),
  cottage(877.225, 1174.83, 23.35, 12.84, -2.157, 0xa3b3a2, 2.09, 3.58),
]
// Long and short halls share a yard beside the bend on Zavodskaya.
export const workshops = [
  site(1096.02, 1116.72, 27.03, 26.37, 0.89),
  site(1115.31, 1139.46, 26.59, 25.36, 0.89),
  site(1073.96, 1112.62, 5.83, 4.82, 0.89),
  site(1134.85, 1146.84, 11.86, 8.06, 2.49),
]
export const greenBox = site(933.8, 1134.71, 2.05, 1.52, 2.7)
export const spurPole = site(928.82, 1137.72, 0.21, 0.21, 0)
export const newPlots = [...gardenHouses, ...workshops, greenBox, spurPole]
