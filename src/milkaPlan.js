import { shopFloor } from './shopFloor.js'
import { keeperPosts } from './shopClearance.js'
import { sampler } from './paving.js'
import { bySquares } from './patches.js'

// The Milka farm at Zaozyornaya 1: a café with a small museum of old Karelia
// in a dark red gambrel house, an older plank house beside it and a yard on
// the hill behind. x runs to the right along the gable that faces the road
// and d in from it, in metres. Everything is measured from the photographs
// that visitors took. The places on the hill are worked out from what stands
// behind what in those views.
export const milkaId = 203157711
export const angle = Math.atan2(-15.2, -1.4)
export const wide = 6.9, long = 9.2
export const corner = [256.733, 798.471]
export const ground = 22.3
export const sill = 0.32
export const height = 2.56
const wall = 0.25
export const shell = { left: 0, right: wide, front: 0, back: long }
export const room = { left: wall, right: wide - wall, front: wall, back: long - wall }

// Glazed halves over panelled boards. The yard door is on the north side,
// where x counts inwards, and the veranda door is on the west one.
const leaf = { width: 0.9, height: 2.02, w: -0.1, outwardAngle: 98 * Math.PI / 180, hinge: 'left' }
export const yardDoor = { name: 'milkaYard', wall: 'right', entry: { x: 5, ...leaf }, opening: { left: 4.53, right: 5.47, top: 2.06 } }
export const verandaDoor = { name: 'milkaVeranda', wall: 'back', entry: { x: -4.95, ...leaf }, opening: { left: -5.42, right: -4.48, top: 2.06 }, standing: 'out' }
export const windows = [
  { wall: 'front', left: 2.22, right: 3.58, sill: 0.86, top: 2.06 },
  { wall: 'right', left: 1.38, right: 2.86, sill: 0.86, top: 2.06 },
  { wall: 'back', left: -4.4, right: -3.06, sill: 0.86, top: 2.06 },
]
// The dark door with the porthole leads to the other house and stays shut.
export const shut = { wall: 'left', left: -4.8, right: -3.9, top: 2.04 }

export const veranda = { left: -wide, right: -0.35, near: 0, far: 2.4, top: sill - 0.03 }
const deck = { wall: 'back', ...veranda }
export const steps = [
  { wall: 'back', left: -0.35, right: 0.05, near: 0.5, far: 2.36, top: 0.14 },
  { wall: 'back', left: -7.3, right: -wide, near: 1.05, far: 2.36, top: 0.14 },
  { wall: 'right', left: 4.4, right: 5.6, near: 0, far: 0.6, top: 0.1 },
  { wall: 'right', left: 4.2, right: 5.8, near: 0.6, far: 1.12, top: -0.13 },
]
export const rails = [{ wall: 'back', from: [-wide + 0.06, 2.32], to: [-0.41, 2.32] }]
export const stools = [[-3.45, 1.86], [-2.7, 1.86], [-1.95, 1.86]]

// Furniture, seen from above.
export const finds = [{ left: 1.74, right: 3.62, front: room.front, back: 0.86 }, { left: 3.66, right: 5.54, front: room.front, back: 0.86 }]
export const china = { left: 6.04, right: room.right, front: 1.2, back: 3 }
export const settle = { left: 6.22, right: room.right, front: 3.1, back: 4.36 }
export const desk = { left: 6.02, right: room.right, front: 5.72, back: 7.16 }
export const cases = { left: 6.16, right: room.right, front: 7.34, back: 8.02 }
export const kettle = { left: 6.2, right: room.right, front: 8.35, back: room.back }
export const fridge = { left: 5.56, right: 6.17, front: 8.33, back: room.back }
export const buffet = { left: room.left, right: 0.82, front: 6.9, back: 8.34 }
export const tables = [
  { left: 0.8, right: 2.72, front: 2.1, back: 2.86, cloth: true, chairs: [[1.35, 1.88, 0], [2.2, 1.88, 0]] },
  { left: 0.7, right: 3.32, front: 3.72, back: 4.42, chairs: [[1.2, 3.5, 0], [2, 3.5, 0], [2.8, 3.5, 0]] },
  { left: 0.7, right: 3.32, front: 5.06, back: 5.76, chairs: [[1.2, 5.98, Math.PI], [2, 5.98, Math.PI], [2.8, 5.98, Math.PI]] },
]
export const seating = tables.map(t => ({
  left: t.left, right: t.right, front: Math.min(t.front, ...t.chairs.map(([, d, a]) => d - (a ? 0 : 0.3))),
  back: Math.max(t.back, ...t.chairs.map(([, d, a]) => d + (a ? 0.3 : 0))),
}))
export const fittings = [...finds, china, settle, desk, cases, kettle, fridge, buffet, ...seating]
export const pillar = [2.2, 4.74]
export const beam = { x: 2.2, wide: 0.19, deep: 0.2 }
export const hostess = [1.62, 7.62]
export const figures = [[1.32, 0.6], [1.12, 1.26]]

export const milka = shopFloor({
  name: 'milka', id: milkaId, title: ['Кафе Milka', 'Milka farm café'],
  corner, angle, ground, sill, height, room, shell, doors: [yardDoor, verandaDoor], underfoot: 'wood', freestanding: true,
  porch: [deck, ...steps], rails,
  leaves: [{ wall: 'back', from: stools[0], to: stools.at(-1) }],
  fittings, posts: [[...pillar, 0.36], ...keeperPosts(hostess), [...figures[0], 0.54], [...figures[1], 0.44]],
})

// The plank house next door and the terrace that joins the two.
export const plankHouse = { left: -8.5, right: -1.9, front: 0, back: 8.4, eaves: 2.35, ridge: 4.5 }
export const terrace = { left: -1.9, right: 0, front: 0.2, back: 5.3 }

// On the hill, in map metres. Each has its own level.
export const dugout = { x: 237, z: 811, r: 3.1, high: 1.9, facing: 0.42 }
export const dome = { x: 224, z: 823, r: 2.75, level: 31.15 }
export const hut = { x: 220.5, z: 812.2, wide: 5.6, deep: 4.2, high: 2.5, angle: -0.95, level: 28.4 }
export const tents = {
  x: 229.6, z: 799.6, wide: 9.2, deep: 4.9, angle: -1.42, level: 25.4,
  pitched: [{ u: -1.5, w: 0, r: 2.25, h: 4.1 }, { u: 2.35, w: -0.35, r: 1.6, h: 3.1 }],
}
export const labyrinth = { x: 247, z: 815.2, r: 3.7 }
export const board = { x: 250.6, z: 782.4, angle: -0.46, wide: 1.9 }
export const roadSign = { x: 259.6, z: 794, angle: -Math.PI / 2, wide: 1.1 }
export const logs = { x: 244.8, z: 805.2, long: 3.4, deep: 0.8, angle: 1.35 }
export const barn = 703808643

// The sandy yard between the road, the yard door and the veranda.
export const yard = [[261, 784.5], [260.6, 790.2], [256.8, 791.2], [246.4, 791.6], [243.8, 793.2], [243.2, 805], [240, 806], [239.2, 793], [243, 787.2], [250, 782.6], [254, 780.9]]
export const trails = [
  { points: [[241.2, 803], [240, 807.2], [237.8, 808.4]], width: 1.7 },
  { points: [[240.4, 805.4], [234.4, 805], [229.2, 807.6], [224.6, 810.6]], width: 1.3 },
  { points: [[229.2, 807.6], [227.6, 814], [225.4, 819.4]], width: 1.2 },
  { points: [[240.6, 793.6], [236.4, 795.2], [233.2, 797.6]], width: 1.3 },
  { points: [[241.4, 803.6], [243.6, 810.2], [246.2, 811.4]], width: 1.2 },
]
// Open ground: no forest grows between the road and the buildings.
const clearing = [[263.5, 772], [264, 813], [250, 822], [236, 819], [226, 830], [216.5, 827], [215.5, 806], [222, 793], [236, 781], [252, 775]]

function outside(ring, x, z) {
  let far = Infinity, within = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[j], [c, d] = ring[i], dx = c - a, dz = d - b
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)))
    far = Math.min(far, Math.hypot(x - a - t * dx, z - b - t * dz))
    if (d > z !== b > z && x < a + (z - b) * (c - a) / (d - b)) within = !within
  }
  return within ? 0 : far
}
const box = (x, d, r, pad = 0) => x > r.left - pad && x < r.right + pad && d > r.front - pad && d < r.back + pad
const nearFarm = (x, z) => x > 208 && x < 272 && z > 770 && z < 840
const turned = ({ x: X, z: Z, angle: a }, x, z) => {
  const c = Math.cos(a), s = Math.sin(a)
  return [c * (x - X) + s * (z - Z), c * (z - Z) - s * (x - X)]
}
export const farmClearing = (x, z) => nearFarm(x, z) && !outside(clearing, x, z)

// Where nothing may sprout: the houses, the decks and the trodden sand.
export const onMilka = (x, z, pad = 0) => nearFarm(x, z) && onFarm(x, z, pad)
const onFarm = bySquares((x, z, pad) => {
  const a = x - corner[0], b = z - corner[1], c = Math.cos(angle), s = Math.sin(angle)
  const u = c * a + s * b, d = s * a - c * b
  if (box(u, d, { left: plankHouse.left, right: 7.3, front: 0, back: long }, pad) || box(u, d, { left: -0.1, right: 7.3, front: long, back: long + veranda.far }, pad)) return true
  if (outside(yard, x, z) <= pad || Math.hypot(x - dome.x, z - dome.z) < dome.r + 0.5 + pad || Math.hypot(x - labyrinth.x, z - labyrinth.z) < labyrinth.r + pad) return true
  if (Math.hypot(x - dugout.x, z - dugout.z) < dugout.r + pad) return true
  for (const place of [hut, tents, { ...logs, wide: logs.long }]) {
    const [p, q] = turned(place, x, z)
    if (Math.abs(p) < place.wide / 2 + pad && Math.abs(q) < place.deep / 2 + pad) return true
  }
  return trails.some(({ points, width }) => points.some((p, i) => {
    if (!i) return false
    const [A, B] = points[i - 1], dx = p[0] - A, dz = p[1] - B
    const t = Math.max(0, Math.min(1, ((x - A) * dx + (z - B) * dz) / (dx * dx + dz * dz)))
    return Math.hypot(x - A - t * dx, z - B - t * dz) < width / 2 + pad
  }))
})

// The survey is smooth, so the hill runs through the floor of the café. Cut
// the shelf that the houses, the veranda and the yard door stand on, and two
// small ones up the slope for the dome and the shed.
export function gradeMilka(raw) {
  const n = Math.sqrt(raw.length), grid = 5600 / (n - 1), survey = sampler(raw.slice())
  const c = Math.cos(angle), s = Math.sin(angle)
  const start = v => Math.ceil(v / grid) * grid
  const place = (x, z) => Math.round(((z + 2800) * n + x + 2800) / grid)
  for (let z = start(772); z <= 824; z += grid) for (let x = start(228); x <= 260; x += grid) {
    const a = x - corner[0], b = z - corner[1], u = c * a + s * b, d = s * a - c * b
    const away = Math.hypot(Math.max(plankHouse.left - u, 0, u - wide - 1.5), Math.max(-d, 0, d - long - veranda.far))
    const level = ground - 0.03 + 0.34 * Math.max(0, away - 3)
    raw[place(x, z)] = Math.round(100 * Math.min(survey(x, z), level))
  }
  for (const { x: X, z: Z, level } of [hut, dome]) for (let z = start(Z - 5); z <= Z + 5; z += grid) for (let x = start(X - 5); x <= X + 5; x += grid)
    raw[place(x, z)] = Math.round(100 * (level - 0.12))
}

const spot = (x, d) => milka.point(x, d)
const rect = ({ left, right, front, back }) => [spot(left, front), spot(right, front), spot(right, back), spot(left, back)]
const block = ({ x, z, angle: a }, w, l, u = 0, v = 0) => [[-w / 2, -l / 2], [w / 2, -l / 2], [w / 2, l / 2], [-w / 2, l / 2]]
  .map(([p, q]) => [x + Math.cos(a) * (p + u) - Math.sin(a) * (q + v), z + Math.sin(a) * (p + u) + Math.cos(a) * (q + v)])
const circle = (x, z, r, n = 10) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i * 2 * Math.PI / n), z + r * Math.sin(i * 2 * Math.PI / n)])
export function milkaObstacles() {
  return [
    { ring: rect(plankHouse) }, { ring: rect(terrace) }, { ring: circle(dugout.x, dugout.z, dugout.r - 0.3) },
    { ring: circle(dome.x, dome.z, dome.r + 0.35) }, { ring: block(hut, hut.wide, hut.deep) },
    { ring: block(tents, tents.wide, tents.deep), top: () => tents.level },
    ...tents.pitched.map(({ u, w, r: R }) => ({ ring: circle(...block(tents, 0, 0, u, w)[0], R - 0.15) })),
    { ring: block(logs, logs.long, logs.deep), height: 1.05 },
    { ring: block(board, board.wide, 0.16) }, { ring: block(roadSign, roadSign.wide, 0.14) },
  ]
}
