// Wild berries, burdock and dandelions gone to seed. They grow where the
// ground was checked to be open, on the same spots for everyone, whatever their device draws around it.
import { camps } from './firePlan.js'
import { haunts } from './snakePlan.js'
import { gladeRaspberries, gladeStrawberries, shadeBlueberries } from './deepWoods.js'

const { sin, cos, sqrt, floor, PI } = Math

// Sunny edges of the woods, beside the paths, and glades deep inside.
export const strawberryPatches = [
  ...gladeStrawberries,
  [-1775.9, 1712.9], [-1503.6, 1687.3], [-1454, -225], [-1418.1, 1649.8], [-1316.7, 1655.2],
  [-1273.9, 117.6], [-1250.6, 407.3], [-1249.4, -55.7], [-1058.4, -681.8],
  [-1021.4, -1628.5], [-1010.4, -78.9], [-985.1, 1241.4], [-933.2, -1201], [-899.3, -1534.6], [-820.4, -1229.4],
  [-744.7, -1034.8], [-723.9, -490.4], [-716.3, -1112.3], [-607.9, 1559], [-602, -1298], [-546.6, -1152.8],
  [-542.7, -547], [-487.5, -1022.7], [-435.5, -904.4], [-400.6, -852.6], [-346, -736.9], [-330.7, -420.9],
  [-294, -568.9], [-224.5, 511.7], [-211.8, -264.8], [-174.3, -476.9], [-104.7, -402.5], [-60.3, -133.7],
  [-58.5, -765.8], [-36.3, -372.3], [-20.8, -244], [8.4, -64.1], [61.5, 15.8], [62.3, 485.5], [85, -159],
  [114.3, 72.1], [145.7, 469.7], [213.1, 697.8], [220.9, -160.6], [265.8, 315], [274.3, 547.2],
  [341.1, -238.4], [351.1, -49.6], [360.3, -123.5], [394.7, 60.8], [457.8, -140.7], [492.7, 758.1],
  [503.3, 94.3], [538.5, 613.8], [576.8, -187.1], [631.6, -97.1], [690, -74.6], [789.6, 788.8],
  [798, 980.1], [830.9, 655.1], [852.9, 1047.6], [901.5, 557.4], [936, 1038.5],
  [1059.1, 164.2], [1098.4, 6.5], [1119.6, 193.4], [1129.3, 362.8], [1131.2, -1008.5], [1135.5, -1239],
  [1167.5, -925.8], [1174.3, 118.5], [1201.7, -1281.9], [1216.3, 15.7], [1229.8, -871], [1246.5, 98.9],
  [1261.5, -28.9], [1284.7, -1353.1], [1289, -253.4], [1294.4, -511.4], [1297.9, -821.1], [1308.2, -610.2],
  [1308.5, 426.5], [1323.6, -321.7], [1325.9, -1402.4], [1336.5, -60.1], [1354, -388.3], [1384.3, 128.8],
  [1418, -1522.2], [1462.6, -1613], [1498, -1681.6], [1593.1, 414.1], [1606, 511.2], [1908, 273],
  [1929.1, 95.4], [2038, 121.4],
]

// Waste ground by the roads, sheds and fences.
export const burdockStands = [
  [-932.8, -1911.3], [-357.9, -417.8], [-332.8, -702.9], [-316, -272.9], [-312.4, -481.6], [-311.6, -628.4],
  [-294, -426.1], [-220.9, -339], [-217.9, -437.9], [-195.8, -134.1],
  [-69.1, -217], [-14.9, -266.1], [18.4, -129.4], [28.3, -35.2], [46.4, -183.3],
  [62.8, -82.8], [146.9, 53.3], [165.5, 111.2], [217, 25.2], [398.1, 86.9], [430.4, -117], [505.3, -117],
  [524.5, 562.4], [532.3, 625.1], [648, -87.6], [667.7, 811.1], [711.6, -43.7], [737.5, 823.1],
  [817.5, 1059.6], [827.3, 938.3], [875.2, -38.6], [909.6, 1037.8], [948, 1094.5],
  [955.8, -64.5], [968.2, -234.9], [973.7, 1167], [988.8, -164], [989.1, 1.6], [1010.5, -1054.1],
  [1013.8, -93.2], [1026.3, -306.5], [1027.4, 717.8], [1055.1, 32], [1062.6, -394.8],
  [1073.1, -139.4], [1086.1, -235.5], [1095.5, -293.3], [1121.6, 35.9], [1130.3, -368.5], [1151.5, -269.4],
  [1160.4, -164.1], [1170, 93.6], [1183.9, 1354.9], [1186.4, -407.6], [1205.5, 38.4], [1214.3, -311.8],
  [1237.4, -224.8], [1249, 81], [1254.2, -570.8], [1263, -107.3], [1295.1, 45.2], [1296.8, -459.3],
  [1299, -278.1], [1304.2, -27.3], [1310.5, -627.1], [1314, -347.8], [1316.8, -154.6], [1326.8, -714.5],
  [1366.3, -97.7], [1598.3, 474.8], [1646.9, -195.6], [1934.7, 47.2],
]

// Sunny lawns and verges.
export const dandelionPatches = [
  [-1470.2, -230.3], [-1250.3, 445.2], [-1205.4, -1890.3], [-1203.1, -1850.1], [-1163.8, -1850.2],
  [-1135.8, -1869.8], [-973.5, -102.3], [-906.5, -1891.8], [-857.5, -1869.9], [-811.4, -1862.3],
  [-806, -1223.9], [-697.4, -1156.5], [-670.9, 718.4], [-602.3, 747], [-543, 339.4], [-536.9, 774.2],
  [-519.8, 1899.3], [-510.6, 796.6], [-470.9, 431.9], [-436.1, -1833.4], [-434.6, 432.1], [-427.8, 839.6],
  [-389.8, -1769.2], [-388, 866.4], [-371.1, 419.1], [-370.2, -955.7], [-336.4, -240.6], [-331.4, 913.6],
  [-309.5, -399.3], [-275.9, -309.4], [-270.8, 954.5], [-266.9, -379.3], [-257.3, -265.9], [-246.6, -418.7],
  [-240.5, -308.4], [-184.1, -237.8], [-142.2, -237.3], [-119.8, -344.4], [-108.7, -727.8], [-65.2, 61.7],
  [-54.7, -229.1], [-52.9, -580.6], [-39.4, -175.9], [-30.3, -530.6], [-7.7, -340.7], [2.8, -251.9], [17.9, 34],
  [25.4, 139.9], [27.2, -850.5], [49.1, -115.7], [66.5, -285.7], [66.9, -154.8], [117.8, 3.5], [152.9, 382.5],
  [172.2, 72.7], [180.7, 248.2], [214.7, 125.2], [216.9, 322.4], [243.1, 53.8], [264.3, 106.4], [309.6, 832.9],
  [333.2, 479.8], [346.3, 12.5], [353.9, -32.5], [383.6, 14.5], [415.4, 110], [523.3, 141.6], [552.6, 646.5],
  [558.3, 779.9], [565.4, 845.9], [568.2, 516.6], [572.3, 227.2], [632.6, 794.2], [698, 47.2], [744.9, 28.2],
  [761.9, 900.9], [796.3, 886.7], [807.4, 954.7], [827.5, 906.8], [833.8, -97.2], [843.1, -135.9],
  [850.9, 941.8], [865.3, 1075.2], [874.8, -20.2], [875.3, 1004.9], [881.1, 1295.8], [891.5, 665.5],
  [896.4, 622.4], [900, -434.9], [900.7, 1058.9], [907, 1136], [908.9, -17.4], [952.5, -191.5], [953.5, -405.5],
  [953.6, 826.3], [955.1, -151.8], [962.7, 429.1], [992.6, -265.8], [1005, -28.9], [1007.8, -202.6],
  [1012, 398.5], [1013.1, 1241.9], [1014.5, -323.5], [1029.8, -133.8], [1035.2, -285.3], [1040.6, -66],
  [1042.5, 1303.2], [1050.7, -199.1], [1066.4, 40.5], [1070.1, 1214.2], [1071.3, -376], [1077.8, -323.8],
  [1085.9, -149.4], [1104.6, -364.1], [1118.8, -237.9], [1129.2, -137], [1154.2, 47.4], [1158.5, -311.4],
  [1160.4, -358.4], [1204.6, -380.4], [1195.1, -347.4], [1202.3, -277], [1205.2, -147.2], [1212.4, 490.7],
  [1245.2, -399.4], [1239.8, -460.6], [1239.9, -13.6], [1253.3, -238.7], [1254.3, -312], [1287.8, -361.2],
  [1290.6, -567.2], [1300.4, 10.2], [1304.9, -327.2], [1309.5, -187.5], [1319.7, -220.5], [1332.2, -20.1],
  [1346.8, -146.3], [1351.8, 640], [1351.8, -89.3], [1370.6, -173.1], [1443.2, 701.4], [1494.2, -71.2],
  [1566.7, -66.7], [1580.8, -1867.8], [1686.5, -1549], [1747.9, -1525.8], [1762.3, -56.2], [1839.7, -1465.6],
  [1850.2, -1395.1], [1857.8, -80.1], [1866, -1212.5], [1868.6, -1492.5], [1878.2, 3], [1887.5, 805.7],
  [1889.4, 927.7], [1896.3, -1313], [1898.7, 518.7], [1899.6, -1257.5],
]

// On the needles under the pines, along the forest trails and far from them.
export const blueberryPatches = [
  ...shadeBlueberries,
  [-1424.6, -173.3], [-1291.5, 1594], [-1128.5, 1286.5], [-1109, -752.3], [-1049.3, 1305.2], [-968, 1192.2],
  [-932.5, 1215.4], [-922.2, 1123.9], [-881.9, 1053.3], [-850.2, 1146.9], [-784.8, 1107.9], [-735.3, 1107.1],
  [-664.2, 1636], [-647.4, 1122.6], [-565.1, 1206], [-501.2, 1558.5], [-488.1, 1267], [-441.5, 1584.3],
  [-429.7, 1526.8], [-421.2, 1630.9], [-419.7, 1325.3], [-414.6, 1673.5], [-386, 1352.9], [-377.7, 1710.9],
  [-365.1, 1775], [-364.4, -1729], [-351.8, 1455.5], [-327.1, -1661.3], [-323.4, 1391.2], [-307.6, -1619.8],
  [-297.7, 1779.7], [-278.5, 1421.2], [-269.8, -1498.4], [-262, 16.7], [-254.5, -39.3], [-233.4, -1455.7],
  [-214.1, 526.1], [-212.6, -1116.3], [-203.1, -13], [-199.3, 1411.2], [-189.7, -1411.4], [-171.4, 559.3],
  [-161.7, 707.8], [-152.6, 622.8], [-151.7, 512], [-146.6, 1275.1], [-141.9, 1340.3], [-136.6, 583.7],
  [-131.5, 1232.8], [-124.8, -1365.6], [-120.1, 1420.7], [-111.8, 165.2], [-107, 462.9], [-107, 526.6],
  [-104.6, 668.8], [-101.9, 1300.8], [-94.7, -791.5], [-87.2, 1027.4], [-85.9, 842.7], [-76.5, 927],
  [-75.6, -419.7], [-75.5, 1143.1], [-56.3, 1205.7], [-55, 1253.8], [-54.1, 444.4], [-52.6, 165.2],
  [-45.6, 894.2], [-15.7, 835.4], [-6.6, 1235.1], [-4, -990.5], [-2, 595.5], [25.1, 443.2], [29.4, -918.7],
  [32.3, 1196.6], [36.9, 876.6], [39.8, 624.9], [63.1, -800.6], [69.8, 88.5], [70.4, 974.1], [82.4, 662.1],
  [95.4, 496.2], [99.5, 1390.6], [105.9, 1147.1], [109.7, 1443.3], [117.6, 89.6], [129.6, 1193.5],
  [139.1, 1680.7], [142.6, 1606.9], [145.8, 124.1], [148.7, 1520.4], [154.5, 1764.6], [184, 1821.3],
  [246.9, 733.2], [357, 1083.1], [422.2, 415.1], [471.5, -258.1], [520.8, -275.3], [538.7, -406.5],
  [539.7, 1147.2], [554.7, -310.9], [592.3, -279.9], [600.6, -403.5], [628.5, -450.5], [666, -491.7],
  [685.6, 462.7], [716.1, -549.8], [768.1, -588.5], [777.6, -810.9], [789.1, 511.8], [792.7, -667.6],
  [838.8, 380.6], [854.5, 151.2], [863, 101.2], [863.9, -797.9], [913.6, 141.4], [946.6, 1398.5],
  [1020.4, 190.4], [1051.6, 300.9], [1068.5, 100.5], [1130.3, 83.3], [1348.8, -577.5], [1590, 307.8],
]

// Thickets at the edge of lanes and clearings, and in gaps between the trees.
export const raspberryPatches = [
  ...gladeRaspberries,
  [-1442.8, 580.2], [-1343.2, -1972.7], [-1321.4, 1665.2], [-1293.5, -1939.4],
  [-1165.6, -290.1], [-1105.2, -1389.5], [-1099.7, -1885.4], [-1001, -47.9], [-878.7, -1998.9],
  [-851.8, -956.8], [-849.7, -1889.2], [-738.3, -64.7], [-666.5, -893.4], [-664.1, 198.9], [-655.9, -824.8],
  [-620.3, -586.6], [-561.2, -362.4], [-533.9, 339.6], [-532.3, 51.5], [-491.9, -1948.2], [-485.6, 428.1],
  [-462.1, -1894.5], [-358.8, 1802.6], [-346.2, -1687.5], [-336.9, -294.2], [-307.5, 920.2], [-295.6, 178.6],
  [-236.3, -1021.8], [-197.6, -973.8], [-187.1, -178.9], [-169, -868.2], [-139.9, 1069.9], [-132.9, -796.9],
  [-99, 36.9], [-55.6, 182], [-52.5, -560.4], [-51.6, -386.6], [-44.9, -1308.9], [-38, -36.1], [10.2, -257.3],
  [47.1, 128.3], [51.1, -207.6], [57.3, 403.8], [98.9, -10.2], [107.6, -226.3], [127.9, 165.4], [156.8, 250],
  [192.9, 990.4], [199.1, 1161], [199.2, 1852.1], [210.8, 1101.5], [229.5, 488.9], [236.6, 37.3],
  [258.7, 548.8], [269.4, 628.2], [318.6, 508.1], [419.7, 120.5], [432.2, 1212.5],
  [466.1, -127.8], [473.3, 85.4], [529.9, 540.8], [535.6, 1910.2], [546.2, 185.3], [614, 312.3],
  [619.2, -493.4], [642.4, 97.6], [704.9, -135.1], [723.8, -1129.8], [803.9, 1200.6], [814.2, -81.8],
  [829.6, -1053.2], [845.4, -145.3], [855.4, 490.4], [885.5, 1119], [911.2, -77], [960.6, 1234.5],
  [1072.8, 1324.8], [1077.8, -305.1], [1141.9, -288.2], [1247.2, -441.4], [1239.4, -529.6], [1241.4, 490.9],
  [1263.4, -137], [1267.1, -50.4], [1292, -1375.5], [1301.5, -484.1], [1318, -307.2], [1319.5, -723.1],
  [1322.9, -406.8], [1349.9, -39], [1501.3, -346.2], [1511.5, -161.1], [1654.7, -204.3], [1703.2, -1088.3],
  [1725.3, -1528.9], [1765.2, -38.4], [1792.8, -1119.8], [1824.2, -1411.6], [2001.8, 1034.6],
]

export const headCount = 12
// Fruit in one plant and what one pick takes from it, as bits of a mask.
export const crops = {
  strawberry: { most: 4, bunch: 1, reach: 2.5, regrow: 200 },
  burdock: { most: headCount, bunch: 3, reach: 2.4, regrow: 260 },
  dandelion: { most: 3, bunch: 1, reach: 2.5, regrow: 150 },
  blueberry: { most: 9, bunch: 3, least: 2, reach: 2.5, regrow: 200 },
  raspberry: { most: 9, bunch: 1, least: 4, reach: 2.4, regrow: 200 },
  lingonberry: { most: 9, bunch: 3, least: 2, reach: 2.5, regrow: 200 },
  // Dead sticks under the trees, for a campfire.
  branch: { most: 3, bunch: 1, reach: 2.6, regrow: 240 },
  // Each on its own, so the one in view is the one that is picked.
  mushroom: { most: 1, bunch: 1, reach: 2.6, regrow: 300 },
  // A leaf at a time.
  plantain: { most: 3, bunch: 1, reach: 2.5, regrow: 120 },
  // Nobody picks these.
  nettle: { most: 0, bunch: 1, reach: 0, regrow: 0 },
  // On the bough, each on its own. A hand gets this far above the soles, and higher with a jump or
  // from a friend’s shoulders.
  apple: { most: 1, bunch: 1, reach: 1.9, high: 2.55, regrow: 300 },
  // Parts of old radios among the rubbish.
  part: { most: 1, bunch: 1, reach: 2.6, regrow: 900 },
}
// What each plant gives, and how much of it fits in one hand. Friends are told
// the place in this list, so new finds go at the end.
export const finds = { strawberry: 'berries', burdock: 'burs', dandelion: 'clocks', blueberry: 'blueberries', raspberry: 'raspberries', branch: 'sticks', lingonberry: 'lingonberries', plantain: 'leaves' }
export const findIds = Object.values(finds)
// The order in which they come out of the backpack: berries first.
export const findOrder = ['berries', 'blueberries', 'raspberries', 'lingonberries', 'leaves', 'burs', 'clocks', 'sticks']
export const isFind = id => findIds.includes(id)
// Far more than the hand shows, so nobody has to stop picking.
export const handful = { berries: 99, burs: 99, clocks: 99, blueberries: 99, raspberries: 99, lingonberries: 99, leaves: 30, sticks: 30 }
// How many go into the mouth at once.
export const mouthful = { berries: 1, blueberries: 3, raspberries: 1, lingonberries: 3 }

// s.season runs from spring (0) to winter (3). All the berries flower in
// spring and ripen in summer, apart from the lingonberries, which are still
// pale then and red in autumn. A few blueberries hold on until then. Burs are green in summer. Then they dry out on
// the stalk and hang there until the new leaves come. Dandelions are mostly
// yellow in spring, with a few white clocks, and all white in summer. Mushrooms
// come up in summer, and the late ones join them in autumn. Plantain has leaves
// from spring until the snow. Apples hang from summer on, and one in five is still there in the snow.
export const cropAt = (kind, season) => kind === 'branch' || kind === 'part' || (kind === 'plantain' ? season < 3 : kind === 'nettle' ? false : kind === 'mushroom' || kind === 'blueberry' ? season === 1 || season === 2 : kind === 'lingonberry' ? season === 2 : kind === 'dandelion' ? season < 2 : kind === 'burdock' || kind === 'apple' ? season > 0 : season === 1)
export const ripe = (p, season) => !cropAt(p.kind, season) || p.late && season < 2 || p.kind === 'apple' && season === 3 && p.seed > .2 ? 0 : p.kind === 'dandelion' && season === 0 ? p.crop & 1 : p.kind === 'blueberry' && season === 2 ? p.seed < .34 ? p.crop & 7 : 0 : p.crop
export const dryBurs = season => season !== 1

const hash = (x, z, k) => {
  const v = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return v - floor(v)
}

// The fewest plants in a patch and how many more there may be, how far they
// spread, and their smallest size and how much larger they may be.
const beds = {
  strawberry: [strawberryPatches, 9, 5, .84, .88, .42],
  burdock: [burdockStands, 1, 2.6],
  dandelion: [dandelionPatches, 7, 6, 1.15, .88, .42],
  blueberry: [blueberryPatches, 9, 6, 1.24, .84, .44],
  raspberry: [raspberryPatches, 5, 4, 1.05, .84, .3],
  lingonberry: [[], 11, 7, 1.2, .86, .46],
}
export const berryPatches = [...strawberryPatches, ...blueberryPatches, ...raspberryPatches, ...haunts]

// Every plant of a patch, always in the same order.
export function plantBed(plants, kind, x, z, clear, patch) {
  const [, fewest, more, spread, small, taller] = beds[kind], { most, bunch, least = 1 } = crops[kind]
  const count = fewest + floor(more * hash(x, z, 1)), turn = 2 * PI * hash(x, z, 2)
  for (let i = 0; i < count; i++) {
    const a = turn + i * 2.4 + .5 * hash(x, z, 10 + i)
    const r = spread ? spread * sqrt((i + .35) / count) : i ? .82 + .22 * hash(x, z, 30 + i) : 0
    const px = x + cos(a) * r, pz = z + sin(a) * r
    const seed = hash(px, pz, 3)
    if (!clear(px, pz, kind)) continue
    plants.push({
      kind, patch, x: px, z: pz, seed, yaw: 2 * PI * hash(px, pz, 4),
      size: spread ? small + taller * hash(px, pz, 5) : (i ? .74 : .92) + .24 * hash(px, pz, 5),
      crop: (1 << (kind === 'burdock' ? headCount : bunch * (least + floor((most / bunch - least + 1) * hash(px, pz, 6))))) - 1,
    })
  }
}
export function wildSpots(clear = () => true) {
  const plants = []
  for (const [kind, [patches]] of Object.entries(beds)) patches.forEach(([x, z], patch) => plantBed(plants, kind, x, z, clear, patch))
  return plants
}

// Tall grass would hide the low ones, and the snakes. Rows start with x, y, z and a height.
// Every square of 4 m on the map has a number of its own, and a bit that is set if a patch lies near.
const across = 1408, clearKey = (x, z) => (floor(x / 4) + across / 2) * across + floor(z / 4) + across / 2
let clearCells, clearOnes
function clearings() {
  const cells = new Map()
  for (const [list, r, low] of [[strawberryPatches, 1.15, .15], [burdockStands, .5, .22], [dandelionPatches, 1.4, .2], [blueberryPatches, 1.5, .15], [raspberryPatches, 1.25, .3], [haunts, .7, .1], [camps, 2.4, .06]])
    for (const [x, z] of list)
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const k = clearKey(x + 4 * i, z + 4 * j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push([x, z, r, low])
      }
  return cells
}
const hides = (key, x, z, high) => clearCells.get(key).some(([a, b, r, low]) => high > low && (x - a) ** 2 + (z - b) ** 2 < r * r)
export function clearPatches(rows, stride = 4) {
  if (!clearOnes) {
    clearCells = clearings()
    clearOnes = new Uint32Array(across * across / 32)
    for (const key of clearCells.keys()) clearOnes[key >> 5] |= 1 << key
  }
  let kept = 0
  for (let i = 0; i < rows.length; i += stride) {
    const key = clearKey(rows[i], rows[i + 2])
    if (clearOnes[key >> 5] >> key & 1 && hides(key, rows[i], rows[i + 2], rows[i + 3])) continue
    if (i !== kept) for (let j = 0; j < stride; j++) rows[kept + j] = rows[i + j]
    kept += stride
  }
  rows.length = kept
}
