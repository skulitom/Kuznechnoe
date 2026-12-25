// Thread sedge at the edge of the forest lakes: a loose fringe whose thin blades all lean one way,
// like combed hair, many of them still the straw of last year. The stands listed here, the arm of the
// western lake and the only reeds of these shores were photographed on 20 July 2025. Which parts of
// the shore between them have such a fringe, and how wide it is, are estimates.
// A row has x, y, z, size, kind and a number of its own between 0 and 1, as pondSedge.js wants it.
import { onBeach, onGranite } from './bankWay.js'
import { drift, hash } from './fallenSticks.js'

const { floor, max } = Math
const smooth = (a, b, v) => (v = Math.min(1, max(0, (v - a) / (b - a)))) * v * (3 - 2 * v)
const bulrush = 1, reed = 2, thread = 5

// Along lake Okunovka from one point of the bank to the next: from how far inland to how far out on
// the water the sedge reaches, and how many tufts stand on a square metre.
const stands = [
  [[-672, -1383], [-662, -1371], -.8, 2.2, 4],
  [[-993, -1412], [-986, -1395], -.8, 1.2, 3],
  [[-955, -1362], [-943, -1348], -.8, 4, .8],
  [[-851, -1273], [-836, -1278], -.8, 2, .6],
]

// Tufts over the bands of a bank, half a metre at a time. `bands(along)` names those that run past a
// spot: where they begin and end, in metres out on the water, and how many tufts stand on a square metre.
export function strew({ way, level }, { height, clear }, bands) {
  const rows = []
  for (let n = 0; n < 2 * way.long; n++) for (const [j, [from, to, many, size = 1]] of bands(n / 2).entries()) {
    const count = floor((to - from) * many / 2 + hash(n, j, 940))
    for (let k = 0; k < count; k++) {
      const m = 40 * j + k, [x, z] = way.at((n + hash(n, m, 941)) / 2, from + (to - from) * hash(n, m, 942)), y = height(x, z)
      // It stands in the water or beside it, never on a slope above.
      if (y < level + .5 && clear(x, z, .35)) rows.push(x, max(level - .1, y) - .05, z, size * (.85 + .2 * hash(n, m, 943)), thread, hash(n, m, 944))
    }
  }
  return rows
}

// `belt` tells for every half metre of lake Okunovka how far its bogbean reaches out.
export function threadSedge(lake, belt, western, land) {
  const { way } = lake, { clear } = land, wide = (x, z) => .4 + 2.2 * drift(x, z, 13, 946)
  const known = stands.map(([a, b, ...band]) => [...[a, b].map(p => way.near(...p).along).sort((p, q) => p - q), band])
  const rows = strew(lake, land, along => {
    const [x, z] = way.at(along), stand = known.filter(([from, to]) => along >= from && along <= to).map(([, , band]) => band)
    if (stand.length || onBeach(x, z) || onGranite(x, z) || !clear(x, z, 2.5)) return stand
    // Thin among the bogbean, and closer where nothing else grows out on the water.
    const out = belt[floor(2 * along)]?.wide ?? 0, grows = smooth(.5, .56, drift(x, z, 26, 945))
    return [[-.8, out, out && .4], [-.8, out ? .2 : wide(x, z) * grows, 2.25 * grows]]
  })
  if (western) rows.push(...strew(western, land, along => {
    const [x, z] = western.way.at(along)
    if (x < -1330 || x > -1100 || z < -1700 || !clear(x, z, 2.5)) return []
    if (x > -1215 && x < -1185 && z > -1535 && z < -1495) return [[-.3, 1.5, 3]]
    const grows = smooth(.53, .59, drift(x, z, 26, 945))
    return [[-.8, wide(x, z) * grows, 2.25 * grows]]
  }))
  return rows
}

// Two wet places in the village that were photographed by themselves: a few bulrushes in a ditch beside
// the road, and a bed of tall sedge by the long lake that lies over in waves.
export function wetSpots({ height, clear }) {
  const rows = []
  for (let k = 0; k < 3; k++) {
    const x = 765.4 + .7 * k, z = 745 + .5 * hash(k, 0, 947)
    rows.push(x, height(x, z) - .05, z, .9 + .1 * hash(k, 1, 947), bulrush, .1 + .3 * k)
  }
  for (let i = 0; i < 8; i++) for (let j = 0; j < 12; j++) {
    const x = 1212 + .5 * (i + hash(i, j, 948)), z = 530 + .5 * (j + hash(i, j, 949))
    if (clear(x, z, .3)) rows.push(x, height(x, z) - .05, z, 1.02 + .16 * hash(i, j, 950), thread, hash(i, j, 951))
  }
  return rows
}

// The only reeds of these lakes: one open stand in the north-western bay, two metres high, with the
// plumes of last year. A bed as pondSedge.js plants it once a visitor comes near.
export const reedStand = level => ({
  centre: [-1043, level + 1, -1491], radius: 5.5, reed: true,
  make: () => Array.from({ length: 60 }, (_, k) => {
    const x = -1043 + 3 * (hash(k, 0, 952) - .5), z = -1491 + 8 * ((k + hash(k, 1, 952)) / 60 - .5)
    return [x, level - .3, z, 1.75 + .3 * hash(k, 2, 952), reed, hash(k, 3, 952)]
  }).flat(),
})

// Boulders lie all along these shores, which the plan knows nothing about. `above` gives the height of the
// stone over a spot, or else the height it was asked with.
export function offStones(tufts, above) {
  const left = []
  for (let i = 0; i < tufts.length; i += 6) if (above(tufts[i], tufts[i + 2], tufts[i + 1]) < tufts[i + 1] + .12) for (let k = 0; k < 6; k++) left.push(tufts[i + k])
  return left
}
