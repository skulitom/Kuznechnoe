import * as T from 'three'

// Walkable links in local metres. The cats can take either direction at a
// junction. Keep to the verges, courtyards and paths between the buildings.
export const junctions = {
  forecourt: [1203.5, 77],
  bend: [1216.9, 44],
  drive: [1230, -19.8],
  steps: [1236.5, -44.4],
  courtyard: [1266.7, -57.6],
  fork: [1288, -24.4],
  delivery: [1294.5, 3.6],
  garden: [1299.8, 31.5],
  lane: [1277, 47.7],
  stalls: [1272, -97.8],
  corner: [1266, -107.7],
  crossing: [1206.7, -124.5],
  hall: [1120, -135.1],
  square: [1093.3, -145.3],
  yard: [1187.4, -62.8],
  flats: [1103.6, 33.1],
  bus: [814.4, 1072.5],
  office: [795.7, 1068.7],
  platform: [810, 1104.6],
  taxi: [836, 1041.6],
  church: [1196, 409.5],
  pines: [1177.2, 394.2],
  clearing: [1160, 381],
  bank: [1229.5, 442.6],
}

const links = [
  // Solnishko, lower lane and the path around the foot of the Forty Steps.
  ['Ryzhik', 'forecourt', 'gravel', [1202.7, 85.2], [1202.1, 83.4], [1202.5, 80.2]],
  ['forecourt', 'bend', 'gravel', [1207.5, 69.3], [1210.6, 58.5], [1215.1, 49]],
  ['bend', 'drive', 'gravel', [1223.2, 37], [1230, 30], [1230, 16], [1227, 6.4], [1227, -0.5], [1229, -8.1]],
  ['bend', 'flats', 'gravel', [1209.7, 42.3], [1195.3, 40.8], [1180, 42.4], [1169.7, 44.2],
    [1158.5, 48], [1150, 52], [1124.6, 43]],
  ['flats', 'square', 'asphalt', [1079, 35.1], [1064, 31.1], [1070, -0.5], [1066, -33],
    [1067, -64.4], [1066.5, -78], [1060, -86], [1055.4, -97], [1060.6, -112], [1072, -139]],
  ['drive', 'fork', 'gravel', [1238, -23.4], [1267, -25.4]],
  ['drive', 'delivery', 'gravel', [1235, -20.7], [1241.6, -16.3], [1269.8, -6.7]],
  ['steps', 'courtyard', 'grass', [1250, -50.7]],
  ['courtyard', 'fork', 'grass', [1276.4, -42], [1283, -29.9]],
  ['steps', 'yard', 'gravel', [1216, -52.6], [1199, -58.6]],
  ['fork', 'delivery', 'gravel', [1287.3, -17.8], [1290.3, -6.6]],
  ['Barsik', 'garden', 'asphalt', [1316.3, 20.1], [1313.7, 17.2], [1305, 28.6]],
  ['garden', 'delivery', 'gravel', [1297, 16.9]],
  ['garden', 'lane', 'gravel', [1292.6, 33.1], [1281.9, 43]],
  ['lane', 'garden', 'gravel', [1283.1, 53], [1299.7, 58.6], [1303.8, 50.1]],
  // Market, fountain, Yubileynaya and the pedestrian paths by the square.
  ['Marusya', 'stalls', 'asphalt', [1295.7, -91.8], [1291.3, -94.6], [1281.6, -102.7], [1279, -106.7], [1274.2, -106.4]],
  ['stalls', 'courtyard', 'gravel', [1279.1, -78.1]],
  ['stalls', 'corner', 'gravel', [1269.5, -102.4]],
  ['Dymok', 'corner', 'paving', [1262.9, -161.2], [1266.3, -154.2], [1275.4, -142.6],
    [1270, -129.3], [1266, -120.1]],
  ['Dymok', 'stalls', 'paving', [1258.4, -166.2], [1258.7, -159.5], [1254.5, -149.1],
    [1261, -144.6], [1273.4, -137], [1276.8, -134.6], [1270, -115.1], [1270.8, -106.2]],
  ['corner', 'crossing', 'asphalt', [1250.2, -108.7], [1231.9, -115.9], [1212.6, -122.6]],
  ['crossing', 'yard', 'asphalt', [1203.7, -115.1], [1198.1, -99.2], [1189.1, -76.4]],
  ['Persik', 'crossing', 'asphalt', [1152.1, -149.5], [1169, -145.3], [1187, -138.4], [1201.5, -130.1]],
  ['Sima', 'hall', 'paving', [1110.9, -151.2], [1107.2, -139.7]],
  ['Sima', 'Persik', 'paving', [1115, -159.7], [1124.1, -155.4], [1140, -149.5]],
  ['Persik', 'hall', 'asphalt', [1145.1, -150.2], [1142.7, -145.3], [1134.4, -141.5]],
  ['hall', 'square', 'paving', [1107, -139.2]],
  ['square', 'Sima', 'paving', [1097.6, -157], [1101.2, -162.6], [1114.3, -159]],
  // Station forecourt, ticket office and bus stop. Stay off the tracks.
  ['Busya', 'bus', 'sand', [807.7, 1077.1]],
  ['Busya', 'platform', 'sand', [797.2, 1085.5], [801.9, 1092.2]],
  ['platform', 'bus', 'sand', [827.8, 1092.6], [820.1, 1080]],
  ['bus', 'taxi', 'sand', [813.3, 1062.5], [820.2, 1049], [824.4, 1044], [830.1, 1042.4]],
  ['taxi', 'office', 'sand', [829, 1042.5], [811.2, 1055.1], [792, 1068.9]],
  ['office', 'Busya', 'sand', [795.5, 1080.6], [796.9, 1084.7]],
  // Church hill, the forest approach and the bend above the lake.
  ['Sonya', 'church', 'grass', [1198.8, 397.3], [1195.1, 401.5], [1194, 405.6]],
  ['church', 'pines', 'gravel', [1193.5, 404.9], [1183.8, 406.7], [1182.6, 402.4]],
  ['pines', 'clearing', 'gravel', [1171, 388.8]],
  ['clearing', 'Sonya', 'grass', [1165.3, 377.2], [1178.2, 379.9], [1187, 385.6], [1194.1, 391.3], [1195.4, 393.8]],
  ['church', 'bank', 'gravel', [1208.6, 412.4], [1219.3, 428.1]],
  ['bank', 'Sonya', 'grass', [1223.1, 438.3], [1211.7, 443], [1198.3, 432.2], [1193.7, 419.7],
    [1190.1, 411.8], [1194.3, 404.9]],
]

export function catPaths(homes) {
  const sites = { ...junctions }
  for (const c of homes) sites[c.name] = [c.x, c.z]
  const exits = new Map()
  for (const [from, to, surface, ...via] of links) {
    // Round each corner locally. Extra points either side of a bend stop
    // a long straight from bowing out through fences on the next turn.
    const route = [sites[from], ...via, sites[to]].map(([x, z]) => new T.Vector3(x, 0, z))
    const points = [route[0]]
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1], b = route[i]
      const distance = a.distanceTo(b)
      if (distance > 4) {
        const spans = Math.ceil((distance - 3) / 5)
        for (let n = 0; n <= spans; n++) points.push(a.clone().lerp(b, (1.5 + (distance - 3) * n / spans) / distance))
      }
      points.push(b)
    }
    const path = new T.CatmullRomCurve3(points)
    // Sample per span so cats keep a steady pace even on the long links.
    path.arcLengthDivisions = (points.length - 1) * 16
    const link = { from, to, path, surface, length: path.getLength(), users: 0 }
    for (const site of [from, to]) {
      if (!exits.has(site)) exits.set(site, [])
      exits.get(site).push(link)
    }
  }
  return exits
}
