// The derelict brick water tower on the knoll behind the school. The map gives its round
// footprint. Everything else is measured in two winter panoramas, one taken inside the tower and
// one six metres in front of its doorway, and in the street views from the school's lot.
// Heights are metres above the sea. What the photographs do not show is an estimate: the back of
// the tower, the rooms under the tank, and how deep the wall stands in the ground.
const { sin, cos, hypot, sqrt, atan2, PI } = Math
export const towerId = 1365566201
export const tower = {
  x: 1090.3, z: -453.1, facing: [-0.9703, -0.2419], // the doorway looks west-north-west
  foot: 35.55, floor: 35.8, plinth: 37.6, ceiling: 44.5, shaft: 44.35, tank: 51.2,
  plinthRadius: 2.83, shaftRadius: 2.7, tankRadius: 3.08, eaves: 3.75, inner: 2.15,
  door: { half: .65, head: 38.43 },
  // One window over the doorway and one a quarter turn further each time.
  windows: { half: .45, sill: 39.6, head: 41.35 },
}
// Up in the tower. `iron` runs f from the axis away from the doorway and r to the right of it, like
// the ladders in waterTower.js. The landing under the left window, the hatch over the caged ladder,
// the floor of the empty tank, and an estimated ladder on its lining up to the broken eaves.
export const landing = { f: [-.165, .765], r: [-1.98, -1.18], y: 39.56 }
export const hatchway = { f: [.1, 1], r: [-1.72, -.82] }
export const tank = { floor: 44.93, lining: 2.78, ladder: 150, rungs: [45.25, 51.01] }
const ease = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }

// Two ways to say where something is. `inTower` runs x to the right and d in from the doorway,
// as seen by somebody who is about to enter. `round` turns by degrees from the wall opposite
// the doorway, which itself lies at 180.
const inward = tower.facing.map((v) => -v), right = [-inward[1], inward[0]]
export const inTower = (x, d) => [tower.x + right[0] * x + inward[0] * (d - tower.plinthRadius), tower.z + right[1] * x + inward[1] * (d - tower.plinthRadius)]
export const round = (r, deg) => { const a = deg * PI / 180; return [tower.x + r * (cos(a) * inward[0] + sin(a) * right[0]), tower.z + r * (cos(a) * inward[1] + sin(a) * right[1])] }
export const iron = (f, r) => inTower(r, f + tower.plinthRadius)
const coords = (x, z) => { const u = x - tower.x, v = z - tower.z; return [u * right[0] + v * right[1], u * inward[0] + v * inward[1]] }

// Ash and broken brick cover the floor, and the heap grows towards the far side.
const heap = (x, f) => {
  const step = tower.foot + .06 + (tower.floor - tower.foot - .06) * ease((f + tower.plinthRadius) / 1.3)
  return step + .27 * ease((.94 * f + .3 * x - .35) / 1.5)
}
export const towerFloor = (x, z) => {
  const [a, f] = coords(x, z), r = hypot(a, f)
  if (r < tower.inner || (f < 0 && Math.abs(a) < tower.door.half && r < tower.plinthRadius)) return heap(a, f)
}
// The same answers that the shops give, so rain, footsteps, thrown things and walking all work.
const skin = .3
export const oldTower = {
  id: towerId, name: 'tower', title: ['Водонапорная башня', 'Water tower'], underfoot: 'gravel', airy: true, doors: [],
  level: tower.floor, room: { left: -1.5, right: 1.5, front: 1.33, back: 4.33 }, point: inTower,
  doorsteps: [[[inTower(0, -1.4), inTower(0, .4)], 1.5]],
  inside: (x, z) => towerFloor(x, z) !== undefined, floor: towerFloor,
  over: (feet) => feet > tower.tank - .4,
  ceiling(x, z, feet = tower.floor) {
    if (towerFloor(x, z) === undefined || feet > tower.ceiling) return Infinity
    return hypot(...coords(x, z)) < tower.inner ? tower.ceiling : tower.door.head
  },
  beside: (x, z) => hypot(x - tower.x, z - tower.z) < 3.6,
  // The empty tank is wider than the room below it, and has no doorway.
  blocked(x, z, s, feet = -Infinity) {
    const [a, f] = coords(x, z), r = hypot(a, f)
    if (r > tower.plinthRadius + skin || r < (feet > tank.floor ? tank.lining : tower.inner) - skin) return false
    return !(f < 0 && Math.abs(a) < tower.door.half - .255 && feet < tower.door.head - 1)
  },
}

// The wall of a store or a cellar that was never finished: two thin concrete walls with soil
// between them. It meets the tower on both sides and bends round the brow of the knoll.
// [x, z, top] along its inner face, sampled closely enough for the bend.
export const wallThick = .25, wallGap = 1.3
const curve = (points, step) => {
  const out = [], at = (i) => points[Math.max(0, Math.min(points.length - 1, i))]
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(hypot(c[0] - b[0], c[1] - b[1]) / step))
    for (let k = 0; k < n; k++) {
      const t = k / n
      out.push(b.map((v, j) => v + .5 * t * (c[j] - a[j] + t * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + t * (3 * (v - c[j]) + d[j] - a[j])))))
    }
  }
  return [...out, points.at(-1)]
}
const lines = [
  [[1095.8, -464.4, 36.2], [1093.5, -460.3, 36.2], [1091.9, -457, 36.2], [1091.2, -455.25, 36.2]],
  [[1088.6, -451.2, 36.1], [1086.7, -446.5, 35.3], [1086, -444.1, 34.4], [1085.5, -442.3, 33.4], [1084.9, -439.9, 32.5], [1083.4, -438, 32.3], [1080.4, -436.7, 32.3], [1076.2, -435.2, 32.35]],
]
// Each section also has the direction across the wall, away from the tower's door.
export const walls = lines.map((line) => curve(line, 1.1).map(([x, z, top], i, all) => {
  const a = all[Math.max(0, i - 1)], b = all[Math.min(all.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1])
  return { x, z, top, nx: (b[1] - a[1]) / l, nz: -(b[0] - a[0]) / l }
}))
export const wallPoint = ({ x, z, nx, nz }, w) => [x + nx * w, z + nz * w]
const nearWall = (x, z, gap) => walls.some((line) => line.some((s, i) => {
  if (!i) return false
  const p = line[i - 1], m = wallGap / 2, [a, b] = wallPoint(p, m), [c, d] = wallPoint(s, m)
  const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)))
  return hypot(x - a - t * (c - a), z - b - t * (d - b)) < m + gap
}))

// The survey smooths the brow. The photographs show level ground at the doorway, a bank of soil
// against the inner side of the wall and lower ground behind it. [x, z, height] on its 4 m grid.
const ground = [
  [1080, -456, 34.9], [1084, -456, 35.35], [1088, -456, 35.45], [1092, -456, 35.5],
  [1080, -452, 34.4], [1084, -452, 35.15], [1088, -452, 35.35], [1092, -452, 34.9], [1096, -452, 34.6], [1100, -452, 34.9],
  [1096, -456, 34.9], [1100, -456, 35.1], [1092, -460, 35.6], [1096, -460, 35.1], [1100, -460, 35.3], [1096, -464, 35.6],
  [1080, -448, 33.5], [1084, -448, 34.4], [1092, -448, 34], [1096, -448, 34.2], [1100, -448, 34.8],
  [1080, -444, 32.2], [1084, -444, 33.2], [1088, -444, 32.7], [1092, -444, 33.4], [1096, -444, 34.2],
  [1076, -440, 30.2], [1080, -440, 30.8], [1084, -440, 31.2], [1088, -440, 31.1], [1092, -440, 32.3],
  [1072, -436, 28.5], [1076, -436, 29.4], [1080, -436, 29.6], [1084, -436, 29.2], [1088, -436, 29.9], [1080, -432, 27.8],
]
export function gradeTower(raw) {
  const n = sqrt(raw.length), grid = 5600 / (n - 1)
  for (const [x, z, h] of ground) raw[Math.round((z + 2800) / grid) * n + Math.round((x + 2800) / grid)] = Math.round(100 * h)
}
// The concrete wall stands where a face of rock used to be drawn.
export const ledgeFaces = []

// Low granite backs with lichen, west of the doorway: [x, z, length, height, turn].
export const slabs = [
  [1080.2, -453.2, 2.3, .5, .2], [1078.6, -455.4, 1.7, .42, 1.1], [1076.6, -452.6, 2.6, .6, 2.6], [1079.8, -457.6, 1.5, .36, .7],
  [1081.6, -448.6, 1.9, .45, 1.9], [1075.8, -439.4, 2.1, .7, .5], [1073.6, -441.6, 1.5, .5, 2.2], [1073.9, -449.3, 1.6, .5, .9], [1070.6, -456.2, 2.2, .5, 2.9], [1082.6, -450.6, .55, .34, .3],
]
// Two huts and a fence among the birches down the slope: [x, z, wide, deep, height of the wall, turn].
export const shed = { x: 1060.5, z: -468, wide: 6.5, deep: 3.5, high: 2.3, turn: -1.31 }
export const shedPath = [[1064, -466.4], [1067, -462.4], [1071, -459.2], [1076.4, -457.2], [1081.4, -455.7], [1086.4, -454.1]]
// The allotments north of the wall, from the satellite picture: [x, z, wide, deep, wall, roof, colours, turn].
export const huts = [
  [1083.4, -478.4, 5, 5, 2.2, 1.1, 0x6f5a48, 0x8b8f8c, .1], [1082.6, -502.6, 5.6, 5.4, 2.3, 1.4, 0x77705f, 0x5f5a55, 0],
  [1114.7, -487.7, 4, 5.6, 2.1, .7, 0x8a7a63, 0xa7aaa6, .05], [1114.7, -477.9, 4.8, 4, 2.2, 1, 0x7c6a55, 0x6b5148, .05],
  [1123.3, -470, 10.6, 7, 2.4, 1.9, 0x857560, 0x6f7472, .44], [1056.2, -490.6, 6.4, 5.4, 2.3, 1.3, 0x7d6c58, 0x4a6d86, .12],
]
export const greenhouse = { x: 1123, z: -486.8, wide: 3, long: 4.4, high: 2, turn: 0 }
export const beds = [-489, -486.2, -483.4, -480.6].map((z) => [1107.5, z, 8.4, 1.1])
export const spoil = [[1086.6, -471.6, 2.6, 1.5], [1084.6, -470.8, 1.9, 1], [1088.8, -472.4, 1.7, .9]]
export const gardenFence = [[1096, -465.6], [1091.6, -469.4], [1093.2, -474.6], [1098.4, -476.2], [1099.6, -492.4]]

// [x, z, height, thickness, how far the top leans in x and z]
export const pines = [
  [1077.8, -449.7, 11.9, .2, .3, .5], [1083.7, -445, 10.4, .17, -3.1, .9],
]
export const birch = [1087.12, -448.64, 10.2]
// A very old tree with several trunks, and a younger one beside it.
export const oldTrees = [[1083.7, -461.5, 13.8, 6], [1081.2, -463.8, 10.6, 3]]
// Everything smaller is drawn like the rest of the wood: [x, z, height, kind], negative for a spruce.
export const knollTrees = [
  [1068.4, -426.6, 12.8, -4], [1065.3, -427.8, 10.6, -4], [1063.2, -423.7, 14.6, -4], [1058.7, -426.8, 17.4, -4], [1066.3, -433.4, 11.2, -4],
  [1060.6, -434.8, 12.4, -4], [1050.4, -438.2, 13.6, -4], [1052.8, -442.6, 11.4, -4], [1050.6, -446.6, 12.2, -4], [1062.8, -455.4, 5.6, 2],
  [1104.6, -463.2, 8.6, -4], [1108.2, -466.4, 9.8, -4], [1110.4, -461.2, 8.8, -4], [1116, -464, 11, 0], [1112.6, -457.8, 9.4, -4],
  [1087.5, -465, 8.6, -3], [1090.6, -466.3, 10.4, -1], [1079.6, -466.4, 6.4, -2], [1071.4, -468.6, 11.6, 0], [1068.8, -470.8, 9.4, 1], [1073.8, -471.2, 8.2, -1],
  [1056.4, -471.8, 13, 0], [1054.2, -465.2, 10.6, 1], [1066.4, -473.4, 12.2, -4], [1101.4, -470.6, 9.8, 1], [1105.6, -468.4, 12.6, -4], [1099.4, -481, 4.2, 2], [1103, -495.6, 4.4, 3], [1118.6, -493.8, 4, 2],
  [1093.4, -438.6, 9.4, 0], [1096.2, -441.8, 12.4, -4], [1089.8, -432.4, 8.6, 1], [1086.4, -431.6, 7.4, 0], [1083.2, -430.2, 9.2, 1], [1099.4, -446.6, 11, -1], [1100.8, -455.2, 9.6, 0], [1091.8, -428.6, 10.4, -4], [1097.8, -433.4, 8.8, 1],
]
export const knollShrubs = [[1070.8, -454.6, 3.4], [1071.6, -453.6, 2.7], [1085.8, -432.8, 2.2], [1081.4, -430.8, 1.9], [1074.4, -432.6, 2.1], [1058.2, -463.6, 2.4], [1064.4, -466.4, 1.9], [1092.6, -469.2, 1.8]]

// The meadow between the school's lot and the tower, measured in the view of spring 2025.
// Poplars line the lot, pines stand in the grass, and the tower shows between them.
// Everything in the open part is placed here: [x, z, height, kind], where -4 is a pine.
const lot = [1049.35, -394.57]
export const lotTrees = [
  [1051.5, -408, 15.4, 3], [1052.7, -409.5, 13.9, 2], [1054, -408.3, 16.3, 3], [1057.3, -403.9, 16.8, 3], [1061.8, -401.7, 17.8, 3],
  [1048.2, -422.7, 13.2, -4],
]
export function lotMeadow(x, z, ragged = 0) {
  const u = x - lot[0], v = lot[1] - z, d = hypot(u, v)
  if (v < 0 || d < 3 || d > 66) return false
  const bearing = atan2(u, v) * 180 / PI
  return bearing > 21 && bearing < 42 + 2 * ragged || bearing > -24 && bearing < 60 && d < (bearing < 22 ? 36 : 17) + ragged
}

const boxed = ([a, b, wide, deep, turn], x, z, gap) => {
  const c = cos(turn), s = sin(turn), u = x - a, v = z - b
  return Math.abs(u * c + v * s) < wide / 2 + gap && Math.abs(v * c - u * s) < deep / 2 + gap
}
// The lean-to at the lower end of the shed.
export const lean = [shed.x - 5.1 * cos(shed.turn), shed.z - 5.1 * sin(shed.turn), 3.6, 2.9, shed.turn]
const footprints = [
  [shed.x, shed.z, shed.wide, shed.deep, shed.turn], lean, [greenhouse.x, greenhouse.z, greenhouse.wide, greenhouse.long, greenhouse.turn],
  ...huts.map(([x, z, wide, deep, , , , , turn]) => [x, z, wide, deep, turn]),
]
export const onHut = (x, z, gap = 0) => footprints.some((p) => boxed(p, x, z, gap))
// The view from the doorway over the school is open. The surveyed wood starts further down, and
// again behind the shed, and the allotments have only the trees listed above.
export function knollOpen(x, z) {
  const u = x - 1084.8, v = -454.5 - z, d = hypot(u, v)
  if (d > 72) return false
  const bearing = (atan2(u, v) * 180 / PI + 360) % 360
  return d < 9 || nearWall(x, z, 1.2) || (bearing > 176 && bearing < 284 && d < 60) || (bearing >= 284 && d < 31) ||
    (x > 1050 && x < 1130 && z < -462 && z > -508 && (d < 34 || x > 1078 || onHut(x, z, 4)))
}
// Every plant in the town is asked about this, so first rule out all that stand far away.
const plots = [[tower.x, tower.z, 9], ...walls.flat().map((s) => [s.x, s.z, 2]), ...[...footprints, ...beds].map(([x, z, wide, deep]) => [x, z, hypot(wide, deep) / 2 + 1])]
const [west, east] = [-1, 1].map((k) => k * Math.max(...plots.map(([x, , r]) => k * x + r))), [north, south] = [-1, 1].map((k) => k * Math.max(...plots.map(([, z, r]) => k * z + r)))
// Nothing tall grows against the walls or on the trodden ground in front of the doorway.
export function byTower(x, z) {
  if (x < west || x > east || z < north || z > south) return false
  const [a, f] = coords(x, z)
  return hypot(a, f) < 4.6 || (f < 0 && f > -9 && Math.abs(a) < 2.4) || nearWall(x, z, .15) || onHut(x, z, .3) ||
    beds.some(([a, b, wide, deep]) => Math.abs(x - a) < wide / 2 && Math.abs(z - b) < deep / 2)
}

const box = (x, z, wide, deep, turn = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
  const u = i * wide / 2, v = j * deep / 2
  return [x + u * cos(turn) - v * sin(turn), z + u * sin(turn) + v * cos(turn)]
})
export function towerObstacles() {
  const list = []
  // The wall can be climbed where the soil lies high against it.
  for (const line of walls) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], top = (a.top + b.top) / 2, out = wallGap + wallThick / 2
    list.push({ ring: [wallPoint(a, -wallThick / 2), wallPoint(b, -wallThick / 2), wallPoint(b, out), wallPoint(a, out)], top: () => top })
  }
  for (const p of footprints) list.push({ ring: box(...p) })
  for (const [x, z, , r] of pines) list.push({ ring: box(x, z, 2 * r, 2 * r) })
  list.push({ ring: box(birch[0], birch[1], .3, .3) })
  for (const [x, z, , stems] of oldTrees) list.push({ ring: box(x, z, .3 + .12 * stems, .3 + .12 * stems) })
  for (let i = 1; i < gardenFence.length; i++) {
    const [a, b] = gardenFence[i - 1], [c, d] = gardenFence[i]
    list.push({ ring: box((a + c) / 2, (b + d) / 2, hypot(c - a, d - b), .12, atan2(d - b, c - a)), height: 1.4 })
  }
  return list
}
