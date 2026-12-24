import { outlineDistance } from './ridgeClearings.js'

const fork = [1286.6, 53.9]

// The overhead view is rotated ~73° clockwise, at about 2.09 pixels/m.
// Tie the lanes to the bases of the two long blocks, No. 4 and both shops.
// Keep shared nodes, stair landings and the surveyed shop thresholds fixed.
export function pastShops(road) {
  const [p, , dirt, ...meta] = road
  const [x, z] = p[0]
  if (x < 1150 || x > 1390 || z < -40 || z > 105) return road
  const drive = (line, w, loose = dirt) => [line, w, loose, ...meta]
  if (x === 1216.7 && z === 44.3) {
    // The fork behind Solnishko goes around a thin strip of trees.
    return drive([
      ...p.slice(0, 4), [1188, 41.6], [1177.1, 42.8], [1167.5, 44.9], [1160.5, 48.3], p.at(-1),
    ], 3.78)
  }
  if (x === 1238.7 && z === 9.1) {
    return drive([
      p[0], [1229.8, 22.2], [1228.1, 26.2], [1225.3, 32.5], [1221.6, 37.8], ...p.slice(3),
    ], 4.32)
  }
  if (x === 1222.8 && z === -16.9) {
    // Come round the planted island behind the loading yard, then widen
    // into the surfaced entrance on Novostroyek.
    return drive([
      ...p.slice(0, 4), [1255, -25.1], [1275.5, -23.4], p[5], [1294.9, -28], [1300.8, -31.2], p[7],
      [1315.8, -32.7], [1325.2, -30.9], [1333.9, -28.2], p.at(-1),
    ], 5.12)
  }
  if (x === 1386.5 && z === -16.6) return drive(p, 6.18, false)
  if (x === 1288.3 && z === -24) {
    return drive([
      p[0], [1288.9, -16.4], [1290.6, -7.3], p[4], [1296.3, 15.4], [1298.8, 23.6], ...p.slice(5),
    ], 4.85)
  }
  if (x === 1299.9 && z === 62.7) {
    return drive([
      p[0], p[1], fork, [1280.3, 55], p[3], [1267.1, 64], [1261.9, 71.4], ...p.slice(6),
    ], 4.76)
  }
  if (x === 1271.7 && z === 26.7) {
    return drive([
      ...p.slice(0, 5), [1281.6, 50.9], fork, [1293.1, 52.4], [1297.8, 48.3], [1300.9, 44.7],
      [1302.6, 40.7],
    ], 3.87)
  }
  return road
}

// The narrow shortcuts across the two courtyards are estimates.
export const shopWalks = [
  [[
    [1135.6, -49.1], [1135.8, -53.6], [1136.7, -56.8], [1140.9, -59.3], [1145.3, -62.5], [1153.5, -64.2], [1161, -65.9],
    [1168.1, -66.3], [1176.2, -69.9], [1187.5, -72.4],
  ], 1.24],
  [[
    [1173.7, -34.3], [1169.5, -44.4], [1168.9, -52.6], [1168.1, -66.3],
  ], 1.08],
  [[
    [1206.8, -124.2], [1202.4, -118.9], [1196.5, -109.2], [1193.3, -106.6], [1190.2, -101.6],
    [1187.2, -95], [1183.6, -89.6], [1179.8, -85.2], [1174, -76], [1168.1, -66.3],
  ], 1.17],
  [[
    [1254.2, 97.5], [1249.4, 94.6], [1245.2, 86.8], [1243.4, 79.8], [1243.3, 73.3], [1244.1, 64],
    [1247.4, 54.8], [1254.4, 51.3], [1260, 49.1], [1265.3, 46], [1267.3, 41.8],
  ], 1.09],
]

// Worn edges of the pull-ins, independent of the drive centre lines.
// Use the same boundaries for terrain, roadside plants and the detailed map.
export const shopBays = [
  // The parking row tucked behind Solnishko, short of the stair landing.
  { lift: 0.064, tint: 0x9e9587, ring: [
    [1204.1, 68.2], [1203.5, 67], [1202.8, 65.1], [1202.2, 62.4], [1202.8, 57.1],
    [1203.9, 53.4], [1206.2, 49.1], [1208.1, 46.2], [1206.9, 43.3], [1205.5, 39.9], [1212.6, 41],
    [1217.1, 39.4], [1220.3, 36.9], [1221.7, 35.8], [1222.6, 37.6], [1220.2, 42.3], [1217.3, 47],
    [1212.2, 58.9], [1209.6, 64.1], [1207.4, 68.8],
  ] },
  // Turnout at the woodland end of the through lane.
  { lift: 0.062, tint: 0xa69c90, ring: [
    [1171.6, 41.2], [1176.9, 40.2], [1186.1, 39.5], [1190.7, 37.4], [1193.6, 32.8], [1196.4, 30.2],
    [1199.9, 31.7], [1200.9, 35], [1200.6, 39.4], [1197.7, 42.5], [1191.3, 42.1], [1180.7, 42.4],
  ] },
  // The tree-lined return below No. 4 opens out by the two vans.
  { lift: 0.058, tint: 0xa49e93, ring: [
    [1255.4, 119.4], [1252.7, 110.1], [1251.8, 99.8], [1253.4, 87.8], [1253.4, 81.3], [1250.6, 77.5],
    [1249.9, 74.8], [1252.1, 69], [1254.5, 66.2], [1258.1, 65.8], [1263.3, 63.3], [1268.6, 57.4],
    [1271.4, 51.3], [1270.5, 46], [1280.5, 49.5], [1278, 57.8], [1270.9, 64.6], [1268.3, 68.3],
    [1264.4, 74.7], [1261.4, 82.8], [1259.3, 93.1], [1258.2, 101.8], [1259.1, 113.5],
  ] },
  // A single worn landing between the split paths and Novostroyek.
  { lift: 0.059, tint: 0xaaa090, ring: [
    [1270, 57.9], [1271.7, 50.4], [1269.2, 47.1], [1267, 43], [1266.1, 39.2], [1266.9, 34.9],
    [1270.7, 25.6], [1273.9, 26.6], [1271.4, 38.3], [1273.3, 41.9], [1276.7, 43.9], [1281.5, 44.4],
    [1286, 47.7], [1292.8, 48.3], [1297.6, 45.7], [1298.8, 41.6], [1303.6, 42.5], [1305.8, 48.2],
    [1308.5, 51], [1296.1, 68.8], [1289.8, 63.3], [1284.1, 59.1], [1277.5, 57.6],
  ] },
  // Two recessed bays along the side approach. Keep the sloping footway open.
  { lift: 0.061, tint: 0xa89f91, ring: [
    [1296.8, 55], [1298.5, 44.5], [1297.9, 36.3], [1295.5, 29.6], [1299.4, 28.3], [1302.2, 32.1],
    [1304.6, 37.3], [1304.2, 43.7], [1304.6, 52.3],
  ] },
  { lift: 0.063, tint: 0xa3978a, ring: [
    [1299.3, 31.8], [1294.6, 20.8], [1292.7, 12.3], [1295.6, 6.1], [1299.3, 8.8], [1301, 12.8],
    [1302.78, 16.24], [1305.78, 18.74], [1308.75, 21.61], [1309.21, 22.89], [1306.21, 27.66],
  ] },
  // From the basement lane round the crescent of grass behind the loading bay.
  { lift: 0.056, tint: 0xada397, ring: [
    [1292.3, 7.1], [1288.4, -5], [1285.9, -14.8], [1284, -18.3], [1270.7, -20.8], [1256.5, -21.6],
    [1255.6, -25.4], [1274, -28.3], [1284.8, -27.6], [1290.3, -27.9], [1299, -33.3],
    [1306.9, -39.9], [1309.4, -43.1], [1313.9, -44.8], [1321.1, -43.6], [1323.2, -39],
    [1322.4, -34.7], [1324.7, -32.5], [1321.1, -27.1], [1311.2, -29.1], [1304.9, -28],
    [1301.7, -26.5], [1298.8, -24.4], [1296.4, -21.9], [1294.7, -19.1], [1293.7, -16.5],
    [1293.3, -14.5], [1293.1, -12.2], [1293.3, -9.5], [1294.2, -5.6], [1297.3, 2.2],
  ] },
  // Parking below the grass crescent, behind the service yard.
  { lift: 0.064, tint: 0x968d81, ring: [
    [1296.2, 3.9], [1295.4, -4.9], [1295.5, -10.2], [1295.9, -13.2], [1296.9, -16.6],
    [1298.2, -19], [1300.6, -22.3], [1303.3, -24.6], [1306.3, -26.1], [1309.6, -27.2],
    [1315.8, -27.7], [1320.2, -24.4], [1302.9, -5.1],
  ] },
  // Flare at the eastern access, with the footway shortcut across it.
  { asphalt: true, lift: 0.065, tint: 0x8e8781, ring: [
    [1334.8, -8], [1340.9, -16.6], [1341.5, -21.9], [1337.9, -25], [1326.5, -28.5], [1315.5, -30.3],
    [1317.8, -34.6], [1328.3, -34.4], [1338.6, -32.3], [1347.2, -32.7], [1355.1, -33.8],
    [1364.2, -31.1], [1371.5, -25.4], [1384.5, -22], [1384.5, -15.5], [1369.3, -10.8],
    [1358.4, -3.3], [1345.1, 4.3],
  ] },
  // Two lanes lie side by side here, and the asphalt runs through between them.
  { asphalt: true, lift: 0.082, tint: 0x808080, ring: [[1207.66, -121.83], [1208.82, -121.37], [1189.91, -73.23], [1188.75, -73.69]] },
]

// The two drives mapped across the flare are part of the same paving.
const flare = shopBays.find(bay => bay.asphalt)
export const flareTone = flare.tint
export const flareDrive = (line, w) =>
  w >= 4 && line.every(([x, z]) => x > 1330 && x < 1390 && outlineDistance(flare.ring, x, z) > -3)
// So do the lanes that run out in front of the garages.
const frayed = new Set(['1346.2,-26.7', '1693,-92', '1520.3,-186.4'])
export const flareEnd = (line) => frayed.has(line.at(-1).join())

// Only test the edges of nearby bays when seeding the grass.
const extents = shopBays.map(({ ring }) => {
  const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
  return { ring, left: Math.min(...xs), right: Math.max(...xs), near: Math.min(...zs), far: Math.max(...zs) }
})
export function onShopBay(x, z, pad = 0) {
  if (x < 1160 || x > 1395 || z < -55 || z > 127) return false
  return extents.some(({ ring, left, right, near, far }) =>
    x >= left - pad && x <= right + pad && z >= near - pad && z <= far + pad &&
    outlineDistance(ring, x, z) >= -pad)
}

// The positions and directions follow the groups of vehicles in the
// photograph. Leave the centre of the service route and both paths clear.
export const approachCars = [
  [1206.3, 57.1, 0.712, 0xd1d1c9, 'hatch'],
  [1207.8, 53.6, 3.976, 0x34363a, 'car'],
  [1209.2, 50.5, 0.782, 0x5f4242, 'car'],
  [1196.7, 34.2, 2.091, 0xbabcc1, 'wagon'],
  [1253.4, 72.8, 2.039, 0xb46742, 'van'],
  [1256.7, 73.8, -1.121, 0xe0dcd5, 'van'],
  [1304.3, 24.2, -0.35, 0x303237, 'car'],
  [1303, 20.6, 2.85, 0x868a8f, 'hatch'],
  [1299.6, -10.6, 3.121, 0x453e3c, 'suv'],
  [1300.1, -14, -0.091, 0xd2c6ac, 'hatch'],
  [1302.8, -19.8, 3.068, 0x343738, 'wagon'],
  [1308.1, -23.1, -0.179, 0x8c959a, 'car'],
  [1315, -39.9, -0.003, 0xebe7d8, 'van'],
]
export const approachTrees = [
  [1120.3, 4.2, 11, 1, 1.8],
  [1129.6, -3.5, 15, -2, 2.4],
  [1143.2, -0.4, 11, 3, 1.25],
  [1146.7, 11.2, 14, 1, 1.96],
  [1162.4, 0.4, 12, 0, 1.48],
  [1165, 10.2, 15, -3, 2.8],
  [1168.6, 24.7, 11, 3, 1.09],
  [1182.8, 19, 12, -2, 2.18],
  [1188.4, 8.8, 13, 1, 1.44],
  [1194.1, 23, 10, 0, 0.72],
  [1239.5, 87.6, 9, 3, 0.83],
  [1246.9, 82.9, 10, 1, 0.9],
  [1253.5, 62.9, 9, 0, 0.73],
  [1269.5, 85.7, 10, 3, 1.2],
  [1274.3, 78.1, 8, 0, 1.4],
  [1286.5, 21.4, 8, 1, 0.94],
  [1289.8, 16.9, 7, 3, 0.88],
  [1310.8, 26.7, 5, 0, 0.53],
  [1262.8, -16.2, 8, 3, 0.78],
  [1274.6, -12.2, 8, 1, 0.69],
  [1280.9, -52.7, 10, 1, 1.08],
  [1310.4, -51.3, 8, 3, 0.92],
  [1324.4, -44.6, 11, 0, 0.8],
  [1331.8, -47.8, 8, 1, 0.9],
  [1338.1, -40.5, 10, 3, 0.99],
]

// The short grass on the two islands gives way to scrub at the back
// of the yards. Scatter in bands, clipped against the bays and paths.
// A local seed leaves planting in the rest of town unchanged.
export function shopVerges({ H, plants, roadLookup }) {
  let seed = 197684472
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [radius, line] of [
    [1.8, [[1294.7, -6.5], [1294.2, -10], [1294.3, -12], [1295, -15], [1295.9, -18.2],
      [1298.7, -22.4], [1300.7, -24.3], [1305, -27], [1309.3, -27.7]]],
    [2.4, [[1306.6, 30.9], [1309.9, 28], [1310.7, 26.2], [1312.4, 23.2]]],
    [2.2, [[1288.3, 44.9], [1291.5, 45.9], [1295, 44.4], [1297.1, 40.6], [1296.7, 37]]],
    [3.3, [[1275.7, 40.6], [1273.4, 34.9], [1276.1, 27.7], [1283.5, 23], [1288.4, 20]]],
    [2.3, [[1257.3, -14.4], [1267.2, -12.4], [1277, -11.9], [1282, -16.9]]],
    [2.7, [[1294.2, -30.7], [1302.3, -37.8], [1307, -44.9], [1318.3, -45.9], [1329.3, -39.6]]],
    [3.1, [[1178.3, 30.7], [1185.7, 32.4], [1189.8, 27.2], [1192.6, 19.5], [1185.1, 6.3]]],
    [1.8, [[1200.4, 58.3], [1201.8, 53.8], [1200.4, 49.9], [1192.9, 46.6], [1184.8, 47.1]]],
    [2.1, [[1248.1, 102.2], [1243.5, 94.3], [1249, 82.5], [1247, 75.9], [1248.2, 68.8], [1251.6, 62.3], [1259.3, 60.1]]],
    [2.4, [[1262.3, 93], [1266.2, 83.7], [1271.3, 79.7], [1274.6, 73.8], [1281.7, 66.9]]],
    [3.8, [[1163.9, 25.3], [1161, 13.5], [1148.5, 5.2], [1132, 3.7], [1132.1, -11.7]]],
  ]) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = line[i - 1], [u, v] = line[i]
      const length = Math.hypot(u - x, v - z)
      for (let t = 0; t < length; t += .12) {
        const offset = (random() - random()) * radius
        const a = x + ((u - x) * t - (v - z) * offset) / length
        const b = z + ((v - z) * t + (u - x) * offset) / length
        if (onShopBay(a, b, .12) || roadLookup.blocked(a, b, null, .43)) continue
        const h = H(a, b)
        plants.grass.push(a, h - .035, b, .12 + random() * .32)
        if (random() < .13) plants.flowers.push(a, h - .028, b, .16 + random() * .24)
        if (radius > 2.5 && random() < .11 && !roadLookup.blocked(a, b, null, 1.2))
          plants.shrubs.push(a, h - .09, b, .66 + random() * .59, 6, .39, .62, .46)
      }
    }
  }
}
