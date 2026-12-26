// The first 165 m of the Ho Chi Minh trail, from the edge of the map to the old quarry track,
// and that track back towards the town. The line, the stream and the footbridge are mapped.
// What stands along it comes from walkers' photos: the hanging street plate with its boots
// (August 2023, March and May 2026), the warning by the quarry (May 2026), roots across the
// tread and birch poles over wet ground (August 2020, July 2024), spruce wood with fallen logs
// (August 2022), and two boulders behind a wooden post (January 2023). The sign and the
// warning belong at the quarry end. Where the rest stands along the line is an estimate.
import { streetLine } from './streetLine.js'
import { outlineDistance } from './outline.js'

const { abs, sin, cos, hypot, min, max, floor, PI } = Math

export const trailName = 'тропа Хо Ши Мина'
// The same points as in the map, so that this module needs no map data.
export const trailLine = [
  [-2800, -830.4], [-2794.3, -827.9], [-2783.9, -829.9], [-2772.2, -828.8], [-2761.4, -826.4], [-2754.8, -826.4],
  [-2742.7, -824.7], [-2730.3, -829.3], [-2720.7, -831.7], [-2715.6, -832.5], [-2692.7, -829.4], [-2684.8, -825.8],
  [-2668.7, -818.4], [-2660.6, -816.9], [-2651.8, -817.8], [-2645.8, -819.4], [-2641.1, -822.2],
]
// The quarry track (road 77) west of the old walking limit.
export const quarryTrack = [
  [-1887, -455], [-1924, -458], [-1967, -466], [-2085, -521], [-2119, -540], [-2168, -577], [-2215, -613], [-2256, -685],
  [-2390, -748], [-2414, -754], [-2454, -764], [-2503, -772], [-2552, -785], [-2589, -794], [-2641.1, -822.2],
]
const brook = [[-2743.5, -898.6], [-2751.7, -870.8], [-2751.3, -846.1], [-2754.5, -834.4], [-2768.1, -823.7], [-2776.4, -815.6], [-2800, -811.8]]

const trail = streetLine(trailLine), track = streetLine(quarryTrack)
export const { length: trailLength, spot: trailSpot, along: alongTrail, beside: besideTrail } = trail
const water = streetLine(brook)

// The rest of the walk stays inside the old limits. West of them only the track and the trail
// are open, with room to step up to the quarry's rim and in among the trees.
export const oldWest = -1930
export const trailEnd = -2777
export function westward(x, z) {
  if (x < trailEnd) return false
  if (x < -2600 && Math.abs(alongTrail(x, z)[1]) < 36) return true
  const [s, off] = track.along(x, z)
  // Left of the track, walking west, is the south side. The rim lies to the right.
  return s > -20 && off > -46 && off < 30
}

// Wood between the pit, the marsh and the bog. The satellite view shows closed spruce forest.
export const hikeWood = [
  [-2800, -906], [-2702, -906], [-2692, -852], [-2683, -838], [-2657, -832], [-2653, -812], [-2670, -805], [-2690, -807],
  [-2701, -802], [-2702, -770], [-2716, -770], [-2741, -780], [-2743, -791], [-2757, -803], [-2770, -800], [-2780, -810], [-2800, -810],
]

// Deck of the footbridge: from and to along the trail, half its width, metres above the ground.
export const deck = { from: 33.6, to: 40.4, half: .52, rise: .15, planks: 32 }
// The mapped trail turns just before the east bank. Both stringers run
// straight between the landings. Keep the trail stations at the two ends.
const span = streetLine([trailSpot(deck.from), trailSpot(deck.to)])
const scale = span.length / (deck.to - deck.from)
export const deckSpot = (s, off = 0) => span.spot((s - deck.from) * scale, off)
function alongDeck(x, z) {
  const [s, off] = span.along(x, z)
  return [deck.from + s / scale, off]
}
// Birch poles laid along the path in runs: from, to, off centre, poles side by side.
export const poles = [[28.9, 32.9, .1, 4], [41.4, 44.9, -.08, 5], [45.2, 48.4, .12, 4], [48.8, 51.7, -.05, 5]]
export const poleRise = .085
export const puddles = [[54.6, .12, 1.15, .42], [57.5, -.3, .8, .3], [61.2, .22, 1.35, .38]]
// Street plate and warning board as [s, off].
export const plate = { s: 131, off: 0, high: 2.86, wide: 1.24, tall: .34 }
export const warning = [143.6, -6.4]
export const post = [97.6, 3.3]
// Fallen trunks: root end and tip as [s, off], thickness there, and height of the root plate.
export const fallen = [
  { a: [18.6, -3.1], b: [21.4, 9.6], r: .19, t: .06, plate: 1.25 },
  { a: [67.4, -1.75], b: [71.7, -1.35], r: .16, t: .14 },
  { a: [88.4, -4.4], b: [96.8, -5.6], r: .15, t: .05 },
  { a: [90.2, -6.6], b: [97.9, -4.9], r: .13, t: .05 },
  { a: [86.9, -7.9], b: [94.6, -8.8], r: .17, t: .07 },
  { a: [109.5, 6.8], b: [118.7, 4.1], r: .16, t: .05, plate: .95 },
]
// Boulders as [s, off, radius]. They sit deep in the soil.
const big = [[96.9, 5.6, 1.75], [100.1, 6.7, 1.3], [94.6, 7.4, .7], [77.4, -5.2, .95], [113.4, -3.6, .62], [104.6, 3.1, .44], [81.8, 3.3, .38], [122.6, 3.4, .55]]

function dice(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const brookDistance = (x, z) => Math.abs(water.along(x, z)[1])
// Metres to the middle of the tread. Past the map's edge the path goes straight on.
export const trailDistance = (x, z) => Math.abs(alongTrail(x, z)[1])

export function hikeBlocks() {
  const rand = dice(70211), blocks = []
  const add = (x, z, r) => blocks.push({ x, z, r, spin: 6.283 * rand(), flat: .52 + .3 * rand(), deep: .8 + .28 * rand(), cut: 0 })
  for (const [s, off, r] of big) add(...trailSpot(s, off).slice(0, 2), r)
  while (blocks.length < 46) {
    const s = 24 + 118 * rand(), off = (rand() < .5 ? -1 : 1) * (1.7 + 20 * rand() ** 1.5), r = .16 + .75 * rand() ** 2.6
    const [x, z] = trailSpot(s, off)
    if (trailDistance(x, z) < 1.1 + r || brookDistance(x, z) < 2.6 || outlineDistance(hikeWood, x, z) < 1) continue
    add(x, z, r)
  }
  return blocks
}

// Trees of the wood. `stems` stand by the path and get a trunk in the round. Kinds: 0/1 birch,
// 2/3 alder and other broadleaf, -1 to -3 spruce, -4 pine.
let planted
export function hikeTrees() {
  if (planted) return planted
  const rand = dice(41908), stems = [], trees = []
  const stones = hikeBlocks()
  // The two spruces that carry the plate, and a few that make the bends.
  for (const [s, off, h, r, kind] of [
    [131.2, -2.75, 21, .25, -2], [130.7, 2.9, 19.4, .24, -1], [119.6, -1.95, 17.2, .2, -2], [113.8, 2.1, 16.4, .19, -1],
    [107.2, -2.2, 18.1, .21, -3], [101.4, 1.95, 15.8, .17, -2], [83.6, -2.05, 17.6, .19, -1], [73.2, 1.9, 16.1, .175, -2],
  ]) {
    const [x, z] = trailSpot(s, off)
    stems.push({ x, z, h, r, kind })
  }
  const clear = (x, z, gap) => stems.every((t) => hypot(t.x - x, t.z - z) > gap) &&
    stones.every((b) => abs(b.x - x) > b.r * 1.15 + .25 || hypot(b.x - x, b.z - z) > b.r * 1.15 + .25) &&
    fallen.every(({ a, b }) => { const [s, off] = alongTrail(x, z), u = (s - a[0]) * (b[0] - a[0]) + (off - a[1]) * (b[1] - a[1])
      const t = max(0, min(1, u / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)))
      return hypot(s - a[0] - t * (b[0] - a[0]), off - a[1] - t * (b[1] - a[1])) > .75 }) &&
    [warning, post].every(([s, off]) => { const [a, b] = trailSpot(s, off); return hypot(a - x, b - z) > 1.5 })
  const step = 3.7
  for (let a = -2800; a < -2652; a += step)
    for (let b = -906; b < -768; b += step) {
      const x = a + step * rand(), z = b + step * rand(), pick = rand(), size = rand(), kind = rand()
      const inside = outlineDistance(hikeWood, x, z)
      if (inside < 0 || pick < .12) continue
      const d = trailDistance(x, z), wet = brookDistance(x, z)
      if (d < 1.75 || wet < 2.1 || !clear(x, z, 1.9)) continue
      // The clearing around the plate, with a view of it from the quarry.
      const [along, off] = alongTrail(x, z)
      if (along > 122 && along < 156 && Math.abs(off) < 6.6) continue
      // Light reaches the ground at the quarry's edge and along the stream.
      const edge = min(1, .5 + inside / 22), damp = wet < 9
      const birch = damp ? .72 : inside < 8 ? .5 : .2
      let k, h
      if (kind < birch) { k = damp && size < .62 ? 2 + floor(rand() * 2) : floor(rand() * 2); h = (6.2 + 8.5 * size) * (.72 + .28 * edge) }
      else if (kind > .93) { k = -4; h = 12 + 6 * size }
      else { k = -1 - floor(rand() * 3); h = (size < .24 ? 2.4 + 16 * size : 10.5 + 8.8 * size) * edge }
      if (d < 5.4 && h > 6) stems.push({ x, z, h, r: h * (k >= 0 ? .0135 : .0125), kind: k })
      else trees.push([x, z, h, k])
    }
  // Past the edge of the map the wood goes on, so that the view does not end there.
  for (let a = -2856; a < -2802; a += 4.6)
    for (let b = -1040; b < -520; b += 4.6) {
      const x = a + 4.6 * rand(), z = b + 4.6 * rand(), pick = rand(), size = rand(), kind = rand()
      if (pick < .1 || trailDistance(x, z) < 1.8) continue
      const birch = z > -812 && z < -740 ? .6 : .24
      trees.push(kind < birch ? [x, z, 7 + 8 * size, floor(rand() * 3)] : [x, z, 9.5 + 9 * size, -1 - floor(rand() * 3)])
    }
  return planted = { stems, trees }
}

// Trunks and posts that stop a walker, in cells of 8 m.
let solid
export function hikeBlocked(x, z) {
  if (x > -2640 || x < -2800 || z < -870 || z > -780) return false
  if (!solid) {
    solid = new Map()
    const add = (a, b, r) => {
      for (let i = floor((a - 1) / 8); i <= floor((a + 1) / 8); i++) for (let j = floor((b - 1) / 8); j <= floor((b + 1) / 8); j++) {
        const id = i * 1000 + j
        if (!solid.has(id)) solid.set(id, [])
        solid.get(id).push([a, b, (r + .27) ** 2])
      }
    }
    for (const [s, off] of [warning, post]) add(...trailSpot(s, off).slice(0, 2), .07)
    // The toppled spruce across the end of the walk, and the root plates.
    for (const { a, b, r, plate: high } of fallen) if (high) {
      const steps = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / .4)
      for (let i = 0; i <= steps * .7; i++) add(...trailSpot(a[0] + (b[0] - a[0]) * i / steps, a[1] + (b[1] - a[1]) * i / steps).slice(0, 2), r + (i < 2 ? .4 : 0))
    }
  }
  return solid.get(floor(x / 8) * 1000 + floor(z / 8))?.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r) ?? false
}

// What lies underfoot above the soil: the bridge or the poles, or nothing.
export function hikeBoards(x, z) {
  if (x > -2740 || x < -2790 || z < -840 || z > -815) return null
  const [station, side] = alongDeck(x, z)
  if (station >= deck.from && station <= deck.to && abs(side) < deck.half + .1) return 'deck'
  const [s, off] = alongTrail(x, z)
  return poles.some(([from, to, side, n]) => s >= from && s <= to && Math.abs(off - side) < n * .062 + .05) ? 'poles' : null
}
// The deck runs straight from bank to bank.
export function deckLevel(s, H) {
  const at = (q) => { const [x, z] = trailSpot(q); return H(x, z) + deck.rise }
  const t = max(0, min(1, (s - deck.from) / (deck.to - deck.from)))
  return at(deck.from) * (1 - t) + at(deck.to) * t
}
export function hikeFloor(x, z, ground, H) {
  const boards = hikeBoards(x, z)
  if (!boards) return ground
  return boards === 'deck' ? max(ground, deckLevel(alongDeck(x, z)[0], H)) : ground + poleRise
}

// Room for what is built here, among the trees of the survey.
export function hikeClearing(x, z) {
  if (x > -2652 || z < -906 || z > -768) return false
  // The survey has one tree every 17 m here. This wood replaces them.
  return outlineDistance(hikeWood, x, z) > 0
}

// Blueberry under the spruces, thicker where it is light, as a site for the low heath plants.
export const hikeHeath = {
  box: [-2800, -868, -2656, -790],
  keep: (x, z) => outlineDistance(hikeWood, x, z) > .5 && trailDistance(x, z) > .95 && brookDistance(x, z) > 3.4,
  open: .3,
  bare: true,
  low: true,
}

// Ferns, sedge and low shrubs as [x, z, height].
export function hikeUndergrowth() {
  const rand = dice(90217), ferns = [], tufts = [], bushes = [], verge = []
  const { stems } = hikeTrees()
  const free = (x, z) => stems.every((t) => hypot(t.x - x, t.z - z) > .3)
  for (let i = 0; i < 5200; i++) {
    const s = -1 + 158 * rand(), off = (rand() < .5 ? -1 : 1) * (.82 + 15 * rand() ** 1.8)
    const [x, z] = trailSpot(s, off), d = trailDistance(x, z), wet = brookDistance(x, z), pick = rand(), size = rand()
    if (x > -2656 || x < -2799.5 || d < .74 || wet < 1.5 || outlineDistance(hikeWood, x, z) < 0 || !free(x, z)) continue
    const patch = sin(x * .23 + z * .31) + cos(x * .17 - z * .26)
    // Sedge stays low beside the birch poles and the rail. Farther out
    // on the banks the same tufts stand tall, even when bent by wind.
    if (wet < 6) {
      if (pick < .8) tufts.push([x, z, min(.34 + .5 * size, .19 + (d - .74) * .95)])
      else bushes.push([x, z, .8 + 1.9 * size])
    } else if (d < 1.5) { if (pick < .62) verge.push([x, z, .1 + .2 * size]) }
    else if (patch > .35 && pick < .2) ferns.push([x, z])
    else if (pick > .955) bushes.push([x, z, .5 + 1.3 * size])
    else if (pick > .78) verge.push([x, z, .12 + .22 * size])
  }
  return { ferns, tufts, bushes, verge }
}

// Roots over the tread on the slope and near big stems: [x, z, radius].
// Take the bearing at the thick end only. A root crossing a bend doesn't
// change direction with the trail or jump sideways at a map point.
export function hikeRoots() {
  const rand = dice(5507), roots = []
  const run = (s, off, turn, length, r) => {
    const points = [], n = max(4, Math.ceil(length / .22))
    let [x, z, bearing] = trailSpot(s, off)
    turn += bearing
    for (let i = 0; i <= n; i++) {
      points.push([x, z, r * (1 - .72 * i / n)])
      turn += (rand() - .5) * .55
      x += cos(turn) * length / n
      z += sin(turn) * length / n
    }
    roots.push(points)
  }
  for (const [from, to, count] of [[102, 128, 44], [70, 86, 15], [62, 68, 5]])
    for (let i = 0; i < count; i++) {
      const side = rand() < .5 ? -1 : 1, s = from + (to - from) * (i + rand()) / count
      // From one verge across to the other, at a slant.
      run(s, side * (.95 + .5 * rand()), -side * PI / 2 + (rand() - .5) * 1.7, 1.1 + 1.6 * rand(), .024 + .032 * rand())
    }
  return roots
}
