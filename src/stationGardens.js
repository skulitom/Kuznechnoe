// Looking uphill from Privokzalnaya, u runs right towards the station.
// Negative w follows the driveway to the fork behind No. 52. The yard
// boundaries and small roofs between mapped buildings are estimates.
const mouth = [745.3, 914.5]
const fork = [786.8, 892.8]
export const gardenAngle = Math.atan2(fork[0] - mouth[0], mouth[1] - fork[1])
const c = Math.cos(gardenAngle),
  s = Math.sin(gardenAngle)
export function gardenPoint(u, w) {
  return [mouth[0] + c * u - s * w, mouth[1] + s * u + c * w]
}
export const gardenStart = gardenPoint(1.2, -0.3)
export function gardenDrive(line) {
  return line[0][0] === fork[0] && line[0][1] === fork[1] && line.at(-1)[0] === mouth[0]
}
// Shift the narrow stairs half a metre towards the yard, off the road
// shoulder. Carry both path ends with the treads and round the lower bend.
export const stationFlight = [[972, 1031.6], [968.4, 1035.2]]
export function pastStationGardens(road) {
  const [line, , , ...tags] = road
  const [x, z] = line[0]
  if (x === 972.4 && z === 1032) return [stationFlight, ...road.slice(1)]
  if (x === 976 && z === 1030.2 && line.at(-1)[0] === 972.4)
    return [[line[0], [973.1, 1030.6], stationFlight[0]], ...road.slice(1)]
  if (x === 968.8 && z === 1035.6)
    return [[stationFlight[1], [968.54, 1036.2], [968.34, 1038.1], [968.14, 1039.4], ...line.slice(2)], ...road.slice(1)]
  // Follow the tire tracks around the north end of No. 8. Keep the
  // junctions shared with the long drive past Nos. 7 and 9.
  if (x === 945.9 && z === 1085.8 && line.at(-1)[0] === 977.4)
    return [[line[0], [956, 1084.5], [964.8, 1085.4], [968.1, 1087.2],
      [972, 1091.9], [976.4, 1103.8], [982.4, 1113.5], [983.7, 1118.2],
      [982.4, 1128.2], line.at(-1)], 3.49, ...road.slice(2)]
  const corner = line.findIndex(([u, v]) => u === 945.9 && v === 1085.8)
  if (corner > 0 && line[corner + 1]?.[0] === 933.8) {
    const route = line.slice()
    route.splice(corner + 1, 0, [944.73, 1091.8], [942.37, 1099.24], [938.8, 1105.67])
    return [route, ...road.slice(1)]
  }
  if (!gardenDrive(line)) return road
  return [
    [fork, gardenPoint(-0.49, -30), gardenPoint(0.04, -13), gardenPoint(0.24, -7), mouth],
    3.42,
    false,
    ...tags,
  ]
}

export function stationClearing(x, z) {
  // The yards uphill of Nos. 5 and 7 are open apart from groups of
  // deciduous trees along the fences. The tall firs start above the plots.
  if (x > 899 && x < 965 && z > 979 && z < 1078 && z > 985 + (x - 940) * 0.65) return true
  if (x > 939 && x < 1028 && z > 1054 && z < 1151 && z > 1052 + (x - 966) * 0.42) return true
  if (x < 680 || x > 966 || z < 723 || z > 1065) return false
  const u = (x - mouth[0]) * c + (z - mouth[1]) * s
  const w = (z - mouth[1]) * c - (x - mouth[0]) * s
  // The footpath leaves the back drive diagonally and joins the pavement
  // at the bend. Leave room for the crowns of pines beside its upper end.
  if (w > -127 && w < -65 && u > -119 && u < -53 && Math.abs(u - w * 0.94 - 5) < 6.6) return true
  if (w < -129 && w > -188 && u > -64 && u < 26) return true
  if (u < -102 || u > 193 || w > 4 - u * 0.127) return false
  if (u < -65) return w < 12 && w > -68
  if (u < 32) return w > -129 && (u > -55 || w > -98)
  if (w > -68) return (u < 78 && w < -26) || (u > 142 && w < -39)
  return w > -130 && (u > 90 || w > -101)
}

// Each footprint, including the wire fences, is shared with the walker.
// Angles are relative to the drive. The doors face positive local depth.
function plot(u, w, width, depth, turn = 0) {
  const xz = gardenPoint(u, w),
    angle = gardenAngle + turn
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const point = (i, j) => [xz[0] + dx * i - dz * j, xz[1] + dz * i + dx * j]
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => point((a * width) / 2, (b * depth) / 2))
  return { xz, angle, width, depth, ring }
}
// The lanes at the Zavodskaya end turn away from the axis of No. 52.
// Work in map coordinates here, using the same frames for all the roofs.
function yard(x, z, width, depth, angle = 0) {
  const u = (x - mouth[0]) * c + (z - mouth[1]) * s
  const w = (z - mouth[1]) * c - (x - mouth[0]) * s
  return [u, w, width, depth, angle - gardenAngle]
}

const toolSheds = yard(939.5, 1062.5, 10.8, 5.2, 1.1)
const woodStores = yard(981.3, 1081.4, 8.34, 4.46, 1.44)
const sheds = [
  [-39, -44, 5.4, 4.6, -0.11],
  [-34, -41, 3.6, 5.6, -0.06],
  [-41, -35, 5, 4.7, 0.07],
  [-47, -32, 4.3, 6.8, -0.08],
  [-40, -27, 5.3, 5.8, -0.04],
  [-55, -86, 6.4, 5.7, 0.11],
  [-46, -79, 5, 4.3, -0.11],
  [-39, -79, 5.5, 4.2, -0.06],
  [-31, -81, 6.3, 5.7],
  [-21, -92, 5, 5.7, 0.12],
  [-15, -88, 5.2, 6, -0.03],
  [-10, -77, 4.6, 6, 0.04],
  [0.5, -70, 4.9, 5.3, -0.15],
  [10, -82, 6, 4.4, 0.09],
  [19, -84, 5.4, 7.8, -0.08],
  [-16, -119, 7, 8, 0.11],
  [22, -116, 4.3, 5.4],
  [107, -99, 5, 8, 0.06],
  [125, -102, 6.1, 11, -0.08],
  yard(933, 1002, 5, 6, -0.48),
  yard(937.7, 1012, 5, 7, -0.42),
  yard(938, 1030.6, 5.7, 5.1, -0.36),
  toolSheds,
  // Approximate footprints from the winter view across the station yards.
  // There is an open turning space between the lorry and the tall pine.
  yard(974.7, 1072.34, 4.67, 5.61, 0.41),
  woodStores,
  yard(988.52, 1058.58, 4.83, 4.78, -0.47),
  yard(999.52, 1064.37, 4.42, 6.3, 1.22),
  yard(998.97, 1073.8, 4.58, 6.12, 1.22),
  yard(1009.32, 1082.56, 4.88, 6.36, 1.5),
  yard(998.57, 1087.77, 4.47, 6.52, 1.64),
  yard(991.47, 1096.7, 4.78, 7.74, 1.23),
  yard(993, 1105.2, 5.51, 7.1, 1.37),
  yard(999.28, 1114.7, 4.8, 7.4, 0.96),
  yard(1004.48, 1117.76, 4.86, 6.75, 0.96),
]
const tunnels = [
  [-24, -40, 3.4, 8, -0.24],
  [-35, -29, 3.2, 7, -0.05],
  [-2, -96, 3.4, 9, 0.07],
  [19, -97, 3, 7.7, 0.09],
  [105, -113, 3.6, 7.2],
  [133, -113, 3.4, 12],
  yard(932.1, 1022.5, 3, 5.3, -0.44),
  yard(991.37, 1079.33, 3, 7.65, -0.29),
  yard(1013.23, 1097.34, 3.46, 8.42, 0.23),
  yard(1019.43, 1122.13, 3.2, 9.52, 0.65),
  yard(1006.87, 1139.99, 3.12, 7.68, 1.12),
]
export const gardenRoofs = [...sheds, ...tunnels].map((p, i) => {
  const tunnel = i >= sheds.length
  const roof = plot(...p)
  const eave = tunnel ? 0.82 : 2.27 + (i % 4) * 0.12
  const bays = p === toolSheds ? 4 : p === woodStores ? 3 : 1
  const rise = tunnel ? roof.width / 2 : (bays > 1 ? roof.depth : roof.width) * 0.136
  // The sheds are cut into the bank. Set the sill from the two door-side
  // corners so the uphill wall does not lift it above the approach.
  const level = (H) => Math.max(H(...roof.ring[2]), H(...roof.ring[3])) + 0.03
  return { ...roof, eave, rise, tunnel, level, bays }
})

export const gardenFences = []
// Open the near edge of each enclosure for a path to the sheds.
function fence(u, w, x, z) {
  gardenFences.push(plot((u + x) / 2, (w + z) / 2, Math.hypot(x - u, z - w), 0.085, Math.atan2(z - w, x - u)))
}
function allotment(u, w, x, z, gate) {
  fence(u, w, x, w)
  fence(u, w, u, z)
  fence(x, w, x, z)
  fence(u, z, gate - 1.4, z)
  fence(gate + 1.4, z, x, z)
}
allotment(-51, -48, -19, -21, -30)
fence(-19, -48, -14, -48)
fence(-14, -48, -14, -28)
fence(-19, -28, -14, -28)
allotment(-59, -95, -26, -74, -51)
allotment(-25, -103, -6, -73, -18)
allotment(-5, -103, 4, -65, -2)
allotment(6, -104, 25, -76, 14)
allotment(-24, -125, 1, -111, -8)
allotment(7, -124, 27, -108, 12)
allotment(98, -119, 113, -89, 101)
allotment(115, -122, 136, -89, 120)
// Approximate fence lines in the February 2021 station panorama.
// Leave breaks facing the path. The clearing to the west is a play yard.
function boundary(points, boards = false) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1], [x, z] = points[i]
    const segment = yard((a + x) / 2, (b + z) / 2, Math.hypot(x - a, z - b), 0.085, Math.atan2(z - b, x - a))
    gardenFences.push({ ...plot(...segment), boards })
  }
}
boundary([[920.3, 1029.3], [916.7, 1020.4], [916.6, 1008.8], [924, 1007], [928.6, 1019.2]])
boundary([[924.4, 1026], [920.3, 1029.3], [926, 1041.1], [928.4, 1040.1]], true)
boundary([[930.8, 1039.4], [935, 1038.6], [927.5, 1023.5], [926.8, 1024]])
boundary([[926.3, 1015.2], [925, 1005], [930, 999], [942, 995], [947, 1008], [953, 1029], [948, 1036]])
boundary([[948, 1036], [940, 1037.3]], true)
boundary([[937.6, 1037.7], [937, 1038], [928, 1020], [926.6, 1017.6]])
boundary([[925.8, 1011], [945.2, 1003.4]])
boundary([[928, 1020], [949.5, 1016.5]])
boundary([[930.8, 1058.7], [937.4, 1071], [944.9, 1067]])
boundary([[905, 1084], [887.5, 1093.4], [893, 1101], [910.2, 1091], [907, 1086]])

// The long fence turns at the end shed and breaks at the vehicle entrance.
boundary([[939.7, 1072.9], [954.8, 1074.06], [961.5, 1073.8]])
boundary([[964.76, 1073.69], [968.63, 1073.62], [970.4, 1067.5],
  [984.18, 1056], [992, 1052.33], [1003.6, 1061.08], [1016.9, 1080.1]])
boundary([[985.6, 1073.17], [989.6, 1085.17], [1003.52, 1083.49], [1004.11, 1071]], true)
boundary([[994.4, 1070.84], [1003.78, 1069.57]])
boundary([[995.9, 1092.03], [1005.47, 1091.36], [1018.62, 1090.2], [1015.22, 1106.92]])
boundary([[1006.6, 1095.55], [1004.46, 1105.48], [1017, 1110.25], [1026, 1119.5],
  [1016.8, 1134.47], [1001.5, 1128.43], [1005.73, 1122.05]])
boundary([[1014.1, 1112.28], [1009.3, 1125.56]])
boundary([[1016.8, 1134.47], [1010.1, 1147.22], [995.76, 1139.67], [998.6, 1133.85]])
boundary([[992.46, 1131.64], [986.81, 1138.14], [1008.07, 1149.41]], true)
// Two separate runs behind No. 7 leave the path beside the end wall open.
boundary([[922.3, 1116.1], [917.6, 1107.75], [910.07, 1111.85],
  [904.69, 1116.38], [910.15, 1127.4], [917.74, 1120.54]], true)
boundary([[908.71, 1123.91], [917.86, 1116.29], [915.36, 1112.18]])

// The tipper sits diagonally in the opening, cab towards the drive.
export const tipper = plot(...yard(974.85, 1080.08, 7.12, 2.43, 2.22))
export const yardPoles = [
  [892.7, 1080.5, 7.26, 0, 0.78],
  [920.1, 1054.4, 7.14, 0, 0.18],
  [945.65, 1099.85, 7.46, 0, -0.62],
  [931.65, 1135.27, 7.35, 0, 0.24],
]
export const washingLines = [
  [[978, 1088.4], [982.2, 1090.21]],
  [[987.7, 1110.4], [992.1, 1113.16]],
]
export const poleBases = [...yardPoles, ...washingLines.flat()].map(([x, z]) => plot(...yard(x, z, 0.19, 0.19)))
export const playYard = [
  plot(...yard(911.2, 1015.1, 3.75, 0.91, 1.08)),
  plot(...yard(904.6, 1015, 2.78, 1.47, -0.43)),
  plot(...yard(904.8, 1008.6, 0.18, 0.18, -0.43)),
  plot(...yard(991.26, 1123.24, 3.75, 0.91, 1.17)),
  plot(...yard(996.62, 1123.38, 2.78, 1.47, -0.45)),
  plot(...yard(992.21, 1129.28, 0.18, 0.18, -0.45)),
]
