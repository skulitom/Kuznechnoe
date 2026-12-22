// Wild strawberries and burdock. Both grow where the ground was checked to be
// open, on the same spots for everyone, whatever their device draws around it.
const { sin, cos, sqrt, floor, PI } = Math

// Sunny edges of the woods, beside the paths.
export const strawberryPatches = [
  [-1775.9, 1712.9], [-1503.6, 1687.3], [-1454, -225], [-1418.1, 1649.8], [-1316.7, 1655.2],
  [-1273.9, 117.6], [-1250.6, 407.3], [-1249.4, -55.7], [-1058.4, -681.8],
  [-1021.4, -1628.5], [-1010.4, -78.9], [-985.1, 1241.4], [-933.2, -1201], [-899.3, -1534.6], [-820.4, -1229.4],
  [-744.7, -1034.8], [-723.9, -490.4], [-716.3, -1112.3], [-607.9, 1559], [-602, -1298], [-546.6, -1152.8],
  [-542.7, -547], [-487.5, -1022.7], [-435.5, -904.4], [-400.6, -852.6], [-346, -736.9], [-330.7, -420.9],
  [-294, -568.9], [-224.5, 511.7], [-211.8, -264.8], [-174.3, -476.9], [-104.7, -402.5], [-60.3, -133.7],
  [-58.5, -765.8], [-36.3, -372.3], [-20.8, -244], [8.4, -64.1], [61.5, 15.8], [62.3, 485.5], [85, -159],
  [114.3, 72.1], [145.7, 469.7], [213.1, 697.8], [220.9, -160.6], [265.8, 315], [274.3, 547.2],
  [341.1, -238.4], [351.1, -49.6], [360.3, -123.5], [394.7, 60.8], [457.8, -140.7], [492.7, 758.1],
  [503.3, 94.3], [538.5, 613.8], [576.8, -187.1], [631.6, -97.1], [690, -74.6], [776.6, 20.6], [789.6, 788.8],
  [798, 980.1], [830.9, 655.1], [841.2, -28.9], [852.9, 1047.6], [901.5, 557.4], [936, 1038.5], [939.1, 1175.3],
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
  [-294, -426.1], [-220.9, -339], [-217.9, -437.9], [-195.8, -134.1], [-151.3, -431.1], [-142.4, -220],
  [-114.4, -386.2], [-69.1, -217], [-14.9, -266.1], [18.4, -129.4], [28.3, -35.2], [46.4, -183.3],
  [62.8, -82.8], [146.9, 53.3], [165.5, 111.2], [217, 25.2], [398.1, 86.9], [430.4, -117], [505.3, -117],
  [524.5, 562.4], [532.3, 625.1], [648, -87.6], [667.7, 811.1], [711.6, -43.7], [737.5, 823.1],
  [797, -1.9], [817.5, 1059.6], [827.3, 938.3], [875.2, -38.6], [909.6, 1037.8], [948, 1094.5],
  [955.8, -64.5], [968.2, -234.9], [973.7, 1167], [988.8, -164], [989.1, 1.6], [1010.5, -1054.1],
  [1013.8, -93.2], [1026.3, -306.5], [1027.4, 717.8], [1041.4, 1209], [1055.1, 32], [1062.6, -394.8],
  [1073.1, -139.4], [1086.1, -235.5], [1095.5, -293.3], [1121.6, 35.9], [1130.3, -368.5], [1151.5, -269.4],
  [1160.4, -164.1], [1170, 93.6], [1183.9, 1354.9], [1190, -366.2], [1205.5, 38.4], [1214.3, -311.8],
  [1237.4, -224.8], [1249, 81], [1254.2, -570.8], [1263, -107.3], [1295.1, 45.2], [1296.8, -459.3],
  [1299, -278.1], [1304.2, -27.3], [1310.5, -627.1], [1314, -347.8], [1316.8, -154.6], [1326.8, -714.5],
  [1366.3, -97.7], [1598.3, 474.8], [1646.9, -195.6], [1934.7, 47.2],
]

export const headCount = 12
// Fruit in one plant and what one pick takes from it, as bits of a mask.
export const crops = {
  strawberry: { most: 4, bunch: 1, reach: 2.5, regrow: 200 },
  burdock: { most: headCount, bunch: 3, reach: 2.4, regrow: 260 },
}
export const findIds = ['berries', 'burs']
export const isFind = id => findIds.includes(id)
export const handful = 12

// s.season runs from spring (0) to winter (3). The strawberries flower in
// spring and ripen in summer. Burs are green in summer. Then they dry out on
// the stalk and hang there until the new leaves come.
export const cropAt = (kind, season) => kind === 'strawberry' ? season === 1 : season > 0
export const dryBurs = season => season !== 1

const hash = (x, z, k) => {
  const v = sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453
  return v - floor(v)
}

// Every plant of a patch, always in the same order.
export function wildSpots(clear = () => true) {
  const plants = []
  for (const [kind, patches] of [['strawberry', strawberryPatches], ['burdock', burdockStands]]) {
    const wild = kind === 'strawberry'
    patches.forEach(([x, z], patch) => {
      const count = wild ? 9 + floor(5 * hash(x, z, 1)) : 1 + floor(2.6 * hash(x, z, 1))
      const turn = 2 * PI * hash(x, z, 2)
      for (let i = 0; i < count; i++) {
        const a = turn + i * 2.4 + .5 * hash(x, z, 10 + i)
        const r = wild ? .84 * sqrt((i + .35) / count) : i ? .82 + .22 * hash(x, z, 30 + i) : 0
        const px = x + cos(a) * r, pz = z + sin(a) * r
        const seed = hash(px, pz, 3)
        if (!clear(px, pz, kind)) continue
        plants.push({
          kind, patch, x: px, z: pz, seed, yaw: 2 * PI * hash(px, pz, 4),
          size: wild ? .88 + .42 * hash(px, pz, 5) : (i ? .74 : .92) + .24 * hash(px, pz, 5),
          crop: (1 << (wild ? 1 + floor(crops.strawberry.most * hash(px, pz, 6)) : headCount)) - 1,
        })
      }
    })
  }
  return plants
}

// Tall grass would hide the berries. Rows start with x, y, z and a height.
export function clearPatches(rows, stride = 4) {
  const cells = new Map(), key = (x, z) => floor(x / 4) * 8192 + floor(z / 4)
  for (const [list, r, low] of [[strawberryPatches, 1.15, .15], [burdockStands, .5, .22]])
    for (const [x, z] of list)
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const k = key(x + 4 * i, z + 4 * j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push([x, z, r, low])
      }
  let kept = 0
  for (let i = 0; i < rows.length; i += stride) {
    const x = rows[i], z = rows[i + 2]
    if (cells.get(key(x, z))?.some(([a, b, r, low]) => rows[i + 3] > low && (x - a) ** 2 + (z - b) ** 2 < r * r)) continue
    if (i !== kept) rows.copyWithin(kept, i, i + stride)
    kept += stride
  }
  rows.length = kept
}
