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
  market: [1294.163, -89.887],
  supermarket: [1318.351, 21.559],
  westCrossing: [1150.116, -150.636],
  bust: [1112.593, -155.017],
  homeStraight: [825.3, -452.1],
  farTurn: [893.2, -455.9],
  picnic: [-846, -1527.8],
  cabins: [-808.4, -1540],
  shopSteps: [-154.1, -215.3],
  westDrive: [-197.8, -248.7],
  pondBend: [580.5, -152],
  causeway: [558.6, -120],
  restHouse: [736.8, 828.6],
  birches: [711.9, 845.2],
  crewDrive: [748.7, 834.3],
  upperCourt: [-353.8, -407.3],
  playground: [-323.7, -408.3],
  whiteBrick: [-345.2, -429.2],
  rink: [86.4, -70.4],
  southGoal: [113.8, -50.6],
  northGoal: [93.6, -99.3],
  hospital: [997.7, 114.4],
  clinicDoor: [984.5, 108],
  clinicDrive: [999.7, 104.6],
  pondGardens: [1943.8, 65.9],
  allotments: [1979, 82.1],
  pondTrail: [1940.5, 71.2],
  mason: [1467, -87],
  parkNorth: [1475.7, -98.4],
  parkEast: [1500.6, -70.2],
  kennelLane: [1251.4, 201.8],
  kennelVerge: [1246.3, 202.2],
  shedBend: [1246.4, 178.6],
  lowerGate: [1252, 220.4],
}

const links = [
  // Solnishko, lower lane and the path around the foot of the Forty Steps.
  ['Ryzhik', 'forecourt', 'gravel', [1202.7, 85.2], [1202.1, 83.4], [1202.5, 80.2]],
  ['forecourt', 'bend', 'gravel', [1207.5, 69.3], [1210.6, 58.5], [1215.1, 49]],
  ['bend', 'drive', 'gravel', [1223.2, 37], [1229.4, 30], [1229.4, 26], [1229.8, 16], [1227, 6.4], [1227, -0.5], [1229, -8.1]],
  ['bend', 'flats', 'gravel', [1209.7, 42.3], [1195.3, 40.8], [1180, 42.4], [1169.7, 44.2],
    [1158.5, 48], [1150, 52], [1124.6, 43]],
  ['flats', 'square', 'asphalt', [1079, 35.1], [1064, 31.1], [1065.2, 19.5], [1070, -0.5], [1066, -33],
    [1067, -64.4], [1066.5, -78], [1060, -86], [1055.4, -97], [1060.6, -112], [1072, -139]],
  ['drive', 'fork', 'gravel', [1238, -23.4], [1267, -25.4]],
  ['drive', 'delivery', 'gravel', [1235, -20.7], [1241.6, -16.3], [1269.8, -6.7]],
  ['steps', 'courtyard', 'grass', [1250, -50.7]],
  ['courtyard', 'fork', 'grass', [1276.4, -42], [1283, -29.9]],
  ['steps', 'yard', 'gravel', [1216, -52.6], [1199, -58.6]],
  ['fork', 'delivery', 'gravel', [1287.3, -17.8], [1290.3, -6.6]],
  ['supermarket', 'garden', 'asphalt', [1316.3, 20.1], [1313.7, 17.2], [1305, 28.6]],
  ['garden', 'delivery', 'gravel', [1297, 16.9]],
  ['garden', 'lane', 'gravel', [1292.6, 33.1], [1281.9, 43]],
  ['lane', 'garden', 'gravel', [1283.1, 53], [1299.7, 58.6], [1303.8, 50.1]],
  // Market, fountain, Yubileynaya and the pedestrian paths by the square.
  ['market', 'stalls', 'asphalt', [1295.7, -91.8], [1291.3, -94.6], [1281.6, -102.7], [1279, -106.7], [1274.2, -106.4]],
  ['stalls', 'courtyard', 'gravel', [1279.1, -78.1]],
  ['stalls', 'corner', 'gravel', [1269.5, -102.4]],
  ['Dymok', 'corner', 'paving', [1262.9, -161.2], [1266.3, -154.2], [1275.4, -142.6],
    [1270, -129.3], [1266, -120.1]],
  ['Dymok', 'stalls', 'paving', [1258.4, -166.2], [1258.7, -159.5], [1254.5, -149.1],
    [1261, -144.6], [1273.4, -137], [1276.8, -134.6], [1270, -115.1], [1270.8, -106.2]],
  ['corner', 'crossing', 'asphalt', [1250.2, -108.7], [1231.9, -115.9], [1212.6, -122.6]],
  ['crossing', 'yard', 'asphalt', [1203.7, -115.1], [1198.1, -99.2], [1189.1, -76.4]],
  ['westCrossing', 'crossing', 'asphalt', [1152.1, -149.5], [1169, -145.3], [1187, -138.4], [1201.5, -130.1]],
  ['bust', 'hall', 'paving', [1110.9, -151.2], [1107.2, -139.7]],
  ['bust', 'westCrossing', 'paving', [1115, -159.7], [1124.1, -155.4], [1140, -149.5]],
  ['westCrossing', 'hall', 'asphalt', [1145.1, -150.2], [1142.7, -145.3], [1134.4, -141.5]],
  ['hall', 'square', 'paving', [1107, -139.2]],
  ['square', 'bust', 'paving', [1097.6, -157], [1101.2, -162.6], [1114.3, -159]],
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
  // School running track, with a shortcut across the pitch inside the goals.
  ['Marusya', 'homeStraight', 'paving', [874.1, -406.5], [868.6, -397.8], [859.9, -394.8], [850.8, -396.2],
    [825.6, -405.9], [818.3, -412], [815.1, -422.9], [817.4, -431.6]],
  ['homeStraight', 'farTurn', 'paving', [848.4, -511.8], [854.2, -521.4], [862, -524.8], [871.1, -523.4],
    [898.2, -512.9], [905.5, -506.9], [907.7, -493.2]],
  ['farTurn', 'Marusya', 'paving', [890.3, -448.4]],
  ['homeStraight', 'Marusya', 'paving', [833.4, -447], [848.6, -441.6], [871.5, -432.9]],
  // Follow the beach trail around the granite, benches and volleyball net.
  ['Persik', 'picnic', 'grass', [-837.5, -1531.4]],
  ['picnic', 'cabins', 'grass', [-846.4, -1524.7], [-840, -1524.8], [-832, -1523.5], [-822, -1523.2],
    [-815.4, -1525.4], [-813.6, -1530.2], [-812.4, -1534.5], [-810.8, -1537.8]],
  ['cabins', 'Persik', 'grass', [-810, -1544.2], [-814.4, -1548.3], [-819, -1545]],
  // Shop drive, gravel beside the steps and the verge west of Vulkan.
  ['Barsik', 'shopSteps', 'asphalt', [-169.3, -226], [-166.8, -224], [-157.9, -219.3]],
  ['shopSteps', 'westDrive', 'grass', [-153.7, -219.3], [-156.1, -226.4], [-161.3, -233.9],
    [-174.8, -236.7], [-189.2, -243.1]],
  ['westDrive', 'Barsik', 'asphalt', [-194.2, -248.9], [-174.6, -240.3], [-167.6, -238.8], [-167.5, -235.7]],
  // Zelyonaya, keeping to the narrow strip of dry ground between the ponds.
  ['Sima', 'pondBend', 'gravel', [583.9, -128.3], [582.7, -136], [581.4, -145.5]],
  ['pondBend', 'causeway', 'gravel', [579.2, -149], [579.9, -140.4], [582.2, -129.7],
    [581.2, -123.5], [579, -119.8]],
  ['causeway', 'Sima', 'gravel', [559.6, -118.9], [572, -118.5], [580, -118.1]],
  // Visiting cats have their own walks even when the whole winter night crew is out.
  ['restHouse', 'birches', 'asphalt', [728.3, 834.1], [716.5, 841.6]],
  ['birches', 'crewDrive', 'grass', [713.7, 846.3], [723.7, 842.8], [736, 836.4]],
  ['crewDrive', 'restHouse', 'asphalt', [751.6, 831.6], [747.5, 826.3], [742.4, 826.7]],
  ['upperCourt', 'playground', 'asphalt', [-349.8, -404], [-335.5, -404.9], [-325, -406.5]],
  ['playground', 'whiteBrick', 'grass', [-326.1, -413.6], [-334.9, -422.3]],
  ['whiteBrick', 'upperCourt', 'asphalt', [-350, -423], [-356.7, -412.3]],
  ['rink', 'southGoal', 'grass', [96, -56.8], [103, -48.4], [108.5, -46.3]],
  ['southGoal', 'northGoal', 'grass', [124.6, -56.4], [129.8, -63.3], [126, -73.6],
    [110.1, -95.2], [103.4, -101.6]],
  ['northGoal', 'rink', 'grass', [84.6, -93], [79.6, -86.1], [81.1, -78.3]],
  ['hospital', 'clinicDoor', 'paving', [990.7, 112.4], [985, 110.6], [983.9, 109.3]],
  ['clinicDoor', 'clinicDrive', 'paving', [987.3, 108.3], [994.3, 105.3]],
  ['clinicDrive', 'hospital', 'paving', [1003.7, 108.8], [1005.4, 114], [1003.2, 114.9]],
  ['pondGardens', 'allotments', 'gravel', [1945, 66.2], [1955.6, 72.9], [1974.5, 80.6]],
  ['allotments', 'pondTrail', 'grass', [1979, 84.6], [1971.9, 86.1], [1959, 81], [1947.7, 74.5]],
  ['pondTrail', 'pondGardens', 'grass', [1938.3, 67.7], [1939.4, 65.4]],
  // Stonemason park footpath.
  ['mason', 'parkNorth', 'asphalt', [1465.9, -88.2], [1465.3, -90.8], [1466, -93], [1468.3, -95.2], [1471.5, -97.7]],
  ['parkNorth', 'parkEast', 'asphalt', [1480.9, -97.7], [1487, -99.9], [1493.6, -96.8], [1495.8, -88.5],
    [1498.1, -84.1], [1500, -75.8], [1501, -71.2]],
  ['parkEast', 'mason', 'asphalt', [1497.5, -68.2], [1493.3, -67.8], [1484.1, -69.3],
    [1473, -74.5], [1469, -78.7], [1467.5, -83]],
  // Past the wire of the dog run, then back on the other side of the lane.
  ['kennelLane', 'lowerGate', 'gravel', [1252.1, 206], [1253.8, 214.1], [1254, 218.9]],
  ['lowerGate', 'kennelVerge', 'grass', [1249.6, 218.4], [1247.1, 210.3]],
  ['kennelVerge', 'shedBend', 'grass', [1243.4, 190.5], [1244.4, 181.2]],
  ['shedBend', 'kennelLane', 'gravel', [1247.5, 180.8], [1249.2, 190], [1250.4, 196]],
]

// Distance by paths matters on opposite sides of a fence. Make one small
// table per home, shared by the cats' route choices and their return trips.
export function distancesFrom(exits, site) {
  const best = new Map([[site, 0]]), queue = [site]
  for (const at of queue) for (const street of exits.get(at)) {
    const end = at === street.from ? street.to : street.from
    const distance = best.get(at) + street.length
    if (distance >= (best.get(end) ?? Infinity)) continue
    best.set(end, distance)
    queue.push(end)
  }
  return best
}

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
    path.arcLengthDivisions = (points.length - 1) * 32
    const link = { from, to, path, surface, length: path.getLength(), users: 0 }
    for (const site of [from, to]) {
      if (!exits.has(site)) exits.set(site, [])
      exits.get(site).push(link)
    }
  }
  return exits
}
