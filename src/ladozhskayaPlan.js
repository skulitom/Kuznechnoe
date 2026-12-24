// Ladozhskaya Street: the short lane from Pionerskaya to the brick dormitory, its yard, the shop
// with the blue roof and the workshop at No. 6. Positions come from bearings in the street views of
// 29 August 2019 and May 2025, each camera fitted to the corners of the houses, and from a
// satellite view for the edge of the yard. They are good to a metre or two. The older views decide
// where the two differ. The west wall and the gable follow DomoPhoto 186309 of July 2020. Tree
// heights, the ground behind the thickets and the hidden sides of No. 6 are estimates.
import { streetLine } from './streetLine.js'

const { cos, sin, hypot } = Math

export const ladozhskaya = 'Ладожская улица'
export const laneWidth = 6.8
// The same line as in the map, walked from Pionerskaya, so that this module needs no map data.
export const route = [
  [1177.1, -346.5], [1182.8, -363.3], [1189.3, -373.8], [1192.1, -376.8], [1213.8, -400.9], [1227.2, -436.5], [1233.4, -453], [1234.3, -464.4],
]
export const { length: laneLength, spot, along, beside } = streetLine(route)
// Where the asphalt of the lane runs out into the yard, and where it ends behind the last flats.
export const yardFrom = 66, asphaltEnd = 122

// ----- The dormitory -----
export const dormitoryId = 39472086
// The corner at the lane, the way along the front and the way out of it.
const corner = [1205.2, -400.6]
export const front = 67.81, side = 14.41
const ahead = [.35393, -.93526], out = [.93526, .35393]
export const turnOfFront = Math.atan2(ahead[1], ahead[0])
// Metres along the front from the corner by the lane, and metres out from the wall.
export const byFront = (u, w) => [corner[0] + ahead[0] * u + out[0] * w, corner[1] + ahead[1] * u + out[1] * w]
export const frontAt = (x, z) => {
  const a = x - corner[0], b = z - corner[1]
  return [a * ahead[0] + b * ahead[1], a * out[0] + b * out[1]]
}
// Twenty equal columns on both long walls.
export const columns = 20, column = 3.35, margin = (front - 19 * column) / 2
export const columnAt = i => margin + i * column
export const levels = { sill: 1.42, storey: 2.945, window: [1.6, 1.5], eaves: 16.75 }
// Two columns wide each: the stacks of recessed balconies on the front.
export const balconies = [[4, 5], [14, 15]]
// The two stairs behind the west wall, counted from the lane, and the concrete porches below them.
export const stairs = [5, 14]
export const porches = stairs.map(i => ({ from: columnAt(i) - 1.5, to: columnAt(i + 1) + 1.25, deep: 1.5, high: 2.25 }))
// The canopy over the entrance, the green box of the door and the lean-to beside it.
export const canopy = { from: 31.4, to: 39, deep: 3.3, low: 3.02, posts: [32.2, 38.3] }
export const lobby = { from: 34.5, to: 37.1, deep: 1.7, high: 2.3 }
export const kiosk = { from: 37.6, to: 43.2, deep: 1.25, high: 2.62 }
export const benches = [[33, .75, 0], [34, 1.7, -1.1]]

// ----- The shop with the blue roof -----
export const blueShopId = 1302596859
export const shop = { x: 1169.1, z: -390.3, angle: .372, wide: 7, deep: 4, high: 2.95, rise: .5 }

// ----- The workshop at No. 6 -----
export const workshopId = 170846910
// Boxes with their corners in the town's metres: west, east, south, north.
export const workshop = {
  hall: { west: 1271.5, east: 1279.3, south: -441.7, north: -453, high: 4.5 },
  garage: { west: 1279.3, east: 1284.2, south: -444, north: -452, high: 3.05 },
  loft: { west: 1277.9, east: 1286, south: -452, north: -462.4, low: 5.7, high: 7.5 },
  porch: { west: 1284.2, east: 1289, south: -446.6, north: -458, high: 2.85 },
  back: { west: 1269.6, east: 1279, south: -462.4, north: -475, high: 4.2, rise: 2.1 },
}
export const greenFence = [[1280.8, -440.6], [1290.9, -439.8], [1291.4, -461.6]]
export const gritHeap = { x: 1285.4, z: -428.4, w: 4.2, d: 3.4, h: 1.45 }

export const isLadozhskayaHouse = id => id === blueShopId || id === workshopId

// ----- The ground -----
// Convex pieces of worn pinkish asphalt in front of the dormitory, and of packed granite gravel.
export const asphaltPads = [
  [[1211.2, -404.6], [1217.5, -399], [1227, -407.5], [1217.6, -424]],
  [[1217.6, -424], [1227, -407.5], [1237, -411.5], [1242.5, -428]],
  [[1237, -411.5], [1252.5, -414.6], [1252.5, -420.6], [1242.5, -428]],
  [[1217.6, -424], [1242.5, -428], [1240.5, -441], [1224.4, -445.6], [1219.2, -434.6]],
  [[1224.4, -445.6], [1240.5, -441], [1238.4, -455.4], [1231.4, -456.4]],
]
export const gravelPads = [
  [[1206.5, -390], [1213, -385.5], [1226, -384.6], [1217.5, -399]],
  [[1217.5, -399], [1226, -384.6], [1234, -382.4], [1242, -385.4], [1239.5, -398], [1227, -407.5]],
  [[1227, -407.5], [1239.5, -398], [1243.4, -411.8], [1237, -412.4]],
  // In front of the shop, up to the lane.
  [[1158, -379.5], [1170, -375.5], [1175, -386.6], [1160.4, -391.4]],
  [[1170, -375.5], [1177, -371], [1192, -379], [1190, -385], [1175, -386.6]],
  [[1177, -371], [1181.6, -364], [1188, -373], [1192, -379]],
  // Before the garage doors of No. 6.
  [[1271.8, -441.4], [1284, -443.6], [1286, -431], [1276.5, -429.5]],
]
// A dirt drive that no map shows, out of the yard behind No. 3.
export const drives = [
  { line: [[1238, -388], [1242.5, -384], [1246.4, -376], [1249.5, -366.4], [1252, -359]], width: 3.2 },
]
// The sides of each piece, measured once, since the grass asks for every blade.
const pads = [...asphaltPads, ...gravelPads].map(ring => {
  // The pieces go round either way, so the first side decides which way is in.
  let way = 0
  return ring.map(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length], e = ring[(i + 2) % ring.length]
    const nx = b - d, nz = c - a
    way ||= Math.sign(nx * (e[0] - a) + nz * (e[1] - b))
    return { a, b, nx, nz, size: hypot(nx, nz), way }
  })
})
const inside = (sides, x, z, margin) => {
  for (const { a, b, nx, nz, size, way } of sides) if (way * (nx * (x - a) + nz * (z - b)) / size < -margin) return false
  return true
}
const lines = [...drives.map(({ line, width }) => ({ ...streetLine(line), half: width / 2 })), { along, length: laneLength, half: laneWidth / 2 + 1 }]
// Asphalt, gravel, floors and doorways: nothing grows here. `room` is kept free round it.
export function onLadozhskayaFloor(x, z, room = 0) {
  if (x < 1154 || x > 1294 || z < -480 || z > -340) return false
  const [u, w] = frontAt(x, z)
  if (u > -room && u < front + room && w > -side - room && w < room) return true
  if (u > canopy.from - 1 - room && u < kiosk.to + room && w > 0 && w < 6) return true
  if (inShop(x, z, .4 + room) || inWorkshop(x, z, .3 + room)) return true
  for (const { along, length, half } of lines) {
    const [s, off] = along(x, z)
    if (s > 13 - room && s < length + room && Math.abs(off) < half + room) return true
  }
  return pads.some(ring => inside(ring, x, z, room))
}
function inShop(x, z, room) {
  const { x: a, z: b, angle, wide, deep } = shop, c = cos(angle), s = sin(angle), u = x - a, v = z - b
  return Math.abs(u * c + v * s) < wide / 2 + room && Math.abs(v * c - u * s) < deep / 2 + room
}
const inWorkshop = (x, z, room) => Object.values(workshop).some(({ west, east, south, north }) =>
  x > west - room && x < east + room && z < south + room && z > north - room)

// Everything that grows round the street is placed here, so the surveyed crowns are left out.
const grounds = [
  [[1153, -357], [1181, -357], [1181, -402], [1156, -404]],
  [[1181, -357], [1198, -378], [1213, -386], [1236, -372], [1262, -362], [1292, -391], [1294, -484], [1232, -484], [1181, -402]],
]
export const onLadozhskaya = (x, z) => x > 1152 && x < 1295 && z > -485 && z < -356 && grounds.some(ring => within(ring, x, z))
function within(ring, x, z) {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j]
    if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) odd = !odd
  }
  return odd
}

// ----- What grows -----
// The old ash-leaved maple that leans out from beside the canopy.
export const maple = byFront(40.7, 2.7)
// [x, z, height, kind]: 0 and 1 birch, 2 maple and willow, 3 poplar and aspen, below zero spruce, -4 pine.
export const trees = [
  // By the front of the dormitory: maple saplings that have grown up to the third floor.
  [...byFront(22.4, 2.9), 7.9, 2], [...byFront(27.4, 2.7), 8.7, 2], [...byFront(56.8, 3), 12.6, 2], [...byFront(48.4, 1.5), 6.4, 2],
  // The tall split poplar between the yard and the drive of No. 3, and a young birch.
  [1235.5, -375.7, 21.6, 3], [1236.7, -375.2, 19.4, 3], [1220.9, -377.9, 4.7, 1], [1230.6, -377.6, 6.2, 2],
  // The great birch where the track leaves the yard.
  [1257, -412.6, 14.6, 0], [1258.1, -411.6, 13.2, 1],
  // By the road past No. 6.
  [1294.6, -445.5, 14.2, 0], [1294.9, -453.6, 5.6, 2], [1293.4, -459, 6.6, 1], [1292.6, -466, 9.2, 3], [1291, -472, 10.4, 1], [1288, -478, 9.6, 2],
  // Pines on the rise behind the shop.
  [1167.4, -412.6, 18.6, -4], [1149.4, -409, 17.4, -4], [1137, -406.6, 13.8, -4], [1143, -416, 16.2, -4], [1158.6, -420.8, 15.4, -4], [1176.4, -421.4, 14.8, -4],
  [1161.6, -402.4, 5.2, 1], [1156, -403.4, 6.4, 2], [1181.4, -412.6, 6.8, 2],
]
// Thickets as [x, z, half length, half width, trees, lowest, highest, share of birch].
export const thickets = [
  // Between the yard and No. 6: willow, aspen and birch up to eleven metres in 2019.
  [1252.6, -446, 8.4, 20, 34, 6.2, 11.2, .4], [1264, -436, 5.4, 13, 14, 5.4, 9.6, .3], [1262, -466, 13, 11, 22, 7.4, 12.6, .4],
  // South of the track, behind the parked cars.
  [1255.6, -396, 11, 12, 28, 6, 11.4, .4], [1276, -397, 13, 12, 30, 6.8, 12.4, .4], [1262, -376, 9, 8, 14, 7, 12.8, .5],
  // North of the last flats.
  [1222, -475, 6, 5, 7, 5.6, 9.4, .4],
]
// Bushes: [x, z, radius, height, stems].
export const bushes = [
  // Lilac and maple shoots below the windows.
  ...[[2.6, 2, 1.5, 3.4, 9], [6.8, 2.3, 1.5, 2.9, 9], [9.8, 2.2, 1.6, 3.1, 10], [13.2, 2.3, 1.4, 2.6, 8], [20.6, 2.6, 2.1, 4.3, 14], [24.6, 2.8, 1.8, 3.9, 12], [28.6, 2.4, 1.5, 3, 9], [29.4, 1.7, .8, 1.5, 6], [46, 1.3, 1, 1.9, 7], [52.8, 2.4, 1.6, 2.6, 8], [60.4, 1.8, 1.6, 3.1, 10], [65, .8, .8, 2.4, 7]]
    .map(([u, w, r, h, n]) => [...byFront(u, w), r, h, n]),
  // The willows on the green island and the round ones by the lane.
  [1201.6, -376.4, 2, 1.7, 9], [1198.6, -373, 1.5, 1.5, 8], [1217.4, -380.6, 1.2, 1.3, 7], [1226, -378, 2, 1.9, 9], [1231.4, -379, 1.6, 2.3, 8],
  // The edge of the thickets, down to the ground.
  [1244.4, -436, 2.6, 3.4, 14], [1246, -444, 2.8, 3.9, 14], [1245.6, -453, 2.7, 3.6, 13], [1249, -430.6, 2.4, 3, 12], [1254.8, -427.4, 2.5, 3.1, 12], [1260.6, -425, 2.3, 2.6, 11],
  [1242.4, -462, 2.6, 3.4, 12], [1243.4, -403.6, 2.4, 2.7, 11], [1245.6, -394.6, 2.6, 3, 12], [1247, -406.6, 2.3, 2.7, 10], [1251.4, -409.4, 2, 2.4, 9], [1246.6, -390, 2, 2.4, 9],
  [1263.6, -407.6, 2.4, 2.8, 11], [1271, -408.6, 2.4, 2.9, 11], [1284, -404.6, 2.6, 3, 12], [1267.4, -429, 2.2, 2.5, 10], [1270, -437, 2, 2.6, 9], [1292.8, -451, 1.8, 3.4, 10], [1292.6, -456.4, 1.7, 3, 9],
  // Behind the shop.
  [1163.4, -398, 2, 2.4, 9], [1172, -398.6, 1.6, 1.7, 8], [1180, -404, 1.8, 2, 8],
]
// Wet ground on both sides of the drive to No. 6, thick with last year's reed: [x, z, half length, half width, stems].
export const reeds = [[1291, -428.6, 5.4, 7.4, 1150], [1271.4, -424.4, 5.6, 4.2, 700]]

// ----- What stands -----
// Timber poles: the one with the lamp where the track begins, with its strut, then the concrete ones.
export const lampPole = [1259.2, -422.2]
export const pole = [1155, -378.3], shopPole = [1174.8, -394.6]
export const gasPost = [1173, -371.2]
// Concrete rings with lids over the wells on the lawn: [x, z, radius, height].
export const wells = [[1162.2, -371.9, .78, .32], [1163.6, -370.2, .7, .26], [1171, -362.7, .52, .34]]
export const stones = [[1171.5, -366.8, 1.5, .95, .7], [1216, -386.4, .8, .5, 1.9], [1241.6, -392.6, .9, .55, .4], [1210.8, -404.4, .6, .36, 1.1]]
// Two leaning sheds of grey boards at the far end of the lane: [x, z, turn, width, depth, height].
export const sheds = [[1226.8, -477.6, .3, 3.6, 2.6, 2.2], [1239.6, -486, -.2, 3.2, 2.7, 2.1]]
// The cars of August 2019 on the edge of the yard: [x, z, way, paint, body].
export const yardCars = [
  [1235.8, -411.4, 1.34, 0xbfc0b8, 'van'], [1241.9, -409.4, 1.95, 0x6f7a62, 'car'], [1239.9, -406.2, -.35, 0x2c3a63, 'hatch'],
  [1223.5, -387.4, .2, 0xd6d6d2, 'car'], [1229.4, -446.6, -1.2, 0x33424f, 'hatch'],
]

// Where the asphalt of the yard crumbles into the gravel.
export const crumbled = [
  [[1211.2, -404.6], [1217.5, -399], [1227, -407.5], [1237, -411.7], [1252.5, -414.8]],
  [spot(43, 3.35), spot(54, 3.35), spot(65, 3.35)].map(([x, z]) => [x, z]), [spot(17, -3.35), spot(37, -3.35)].map(([x, z]) => [x, z]),
]
// Holes in the asphalt, with water in the deepest: [x, z, half length, half width, turn, water].
export const holes = [
  [1213.9, -400.3, .32, .2, .8, 0], [1213, -399, .52, .22, 1.2, 1], [1217.8, -401.4, 1.25, .8, .4, 1], [1205.8, -397.4, 1.7, .62, .75, 0], [1204, -394.6, 1.15, .5, .8, 0], [1200.4, -390.6, .7, .36, .85, 0], [1230.1, -406.3, 1.3, .52, .2, 1], [1223.8, -409.4, 1.05, .42, .3, 1],
  [1231.8, -434.6, 1.5, .5, 1, 1], [1241.4, -434.4, 1.4, .62, .9, 1], [1226.6, -418, 1.1, .3, .1, 0], [1196.2, -383.6, .8, .34, .8, 0],
]
// Cracks along and across it, with grass in the oldest.
export const cracks = [
  [[1204.6, -396.6], [1209.8, -400.6], [1213.6, -405.8]],
  [[1220, -418.6], [1226, -415.2], [1232.4, -414.6], [1239, -416.8]], [[1219.8, -427], [1227.4, -430.4], [1236.2, -430.6]], [[1228, -438], [1229.4, -446], [1233, -453.6]],
]

const block = (x, z, wide, deep = wide, turn = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) =>
  [x + (u * wide * cos(turn) - v * deep * sin(turn)) / 2, z + (u * wide * sin(turn) + v * deep * cos(turn)) / 2])
const byWall = (from, to, near, far) => [byFront(from, near), byFront(to, near), byFront(to, far), byFront(from, far)]
export function ladozhskayaObstacles() {
  const list = []
  for (const u of canopy.posts) list.push({ ring: byWall(u - .2, u + .2, canopy.deep - .3, canopy.deep + .12) })
  list.push({ ring: byWall(lobby.from, lobby.to, 0, lobby.deep) })
  for (const { from, to, deep } of porches) list.push({ ring: byWall(from, to, -side - deep, -side) })
  for (const [u, w, turn] of benches) list.push({ ring: block(...byFront(u, w), 1.7, .5, turnOfFront + turn), height: .55 })
  list.push({ ring: block(shop.x, shop.z, shop.wide, shop.deep, shop.angle) })
  for (const { west, east, south, north } of Object.values(workshop)) list.push({ ring: [[west, south], [east, south], [east, north], [west, north]] })
  greenFence.slice(1).forEach(([x, z], i) => {
    const [a, b] = greenFence[i], turn = Math.atan2(z - b, x - a)
    list.push({ ring: block((a + x) / 2, (b + z) / 2, hypot(x - a, z - b), .12, turn), height: 1.9 })
  })
  list.push({ ring: block(gritHeap.x, gritHeap.z, gritHeap.w * .7, gritHeap.d * .7, .3), height: 1 })
  list.push({ ring: block(...lampPole, .4) }, { ring: block(...pole, .36) }, { ring: block(...shopPole, .36) }, { ring: block(...gasPost, .12), height: 1.5 })
  for (const [x, z, r, h] of wells) list.push({ ring: block(x, z, 1.7 * r), height: h })
  for (const [x, z, w, h, turn] of stones) list.push({ ring: block(x, z, w * .8, w * .6, turn), height: h * .8 })
  for (const [x, z, turn, w, d] of sheds) list.push({ ring: block(x, z, w, d, turn) })
  list.push({ ring: block(...maple, .62) })
  for (const [x, z, h] of trees) if (h > 5) list.push({ ring: block(x, z, .034 * h) })
  return list
}
