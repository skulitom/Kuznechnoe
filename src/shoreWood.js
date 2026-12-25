// Dead wood at the edge of the forest lakes: birch trunks that have come down from the bank into the
// water, grey ones without bark, others that have sunk until only their backs show, and split old
// stumps. Visitor photographs of 20 July 2025 show it all along both lakes. The spots in the list are
// from them. How much lies between those spots is an estimate, and so are the size and the turn of
// each piece.
import { onGranite } from './bankWay.js'
import { hash } from './fallenSticks.js'
import { shoreLookout } from './shoreRockPlan.js'
import { logShapes, stumpShapes } from './woodFloorPlan.js'

const { abs, atan2, cos, floor, hypot, max, sin, PI } = Math
// `lie` says how a trunk lies: out from the bank, along its edge, or in the water in front of it.
const pieces = [
  { name: 'birch', shape: 2, lie: 'out', size: [.44, .74] },
  { name: 'bare', shape: 4, lie: 'out', size: [.7, 1.25] },
  { name: 'edge', shape: 4, lie: 'along', size: [1.2, 1.35] },
  { name: 'sunken', shape: 4, lie: 'water', wood: 'sunken', size: [.65, 1.1] },
  { name: 'stump', shape: 2, size: [.85, 1.35] },
  { name: 'snag', shape: 3, size: [.75, 1.1], leans: true },
  { name: 'stem', shape: 4, size: [1, 1] },
]
// A third number says how far out on the water it was, where that shows.
const seen = [
  ['birch', -707, -1204], ['birch', -690, -1192], ['sunken', -752, -1272, 2.4], ['stump', -750, -1262, .7],
  ['stump', -990, -1402], ['snag', -992, -1405.5], ['bare', -988, -1400], ['stem', -949, -1352, .4], ['snag', -949, -1361, .5],
  ['bare', -1049, -1487], ['birch', -668, -1377], ['edge', -836, -1286, -.2],
]

// What can be said without the trees and the boulders. A row has the piece, its spot, the way out on the
// water from there, the level of the lake and a number of its own between 0 and 1.
export function woodRows(lake, western, clear) {
  const rows = [], taken = []
  // `off` is how far out on the water a piece lies. Trunks from the bank begin at its edge.
  function add({ way, level }, name, along, off) {
    const n = pieces.findIndex(p => p.name === name), [x, z] = way.at(along, pieces[n].lie === 'out' ? 0 : off), [u, v] = way.at(along, 9)
    const [a, b] = way.at(along)
    rows.push(n, x, z, atan2(v - b, u - a), level, hash(along, n, 953))
    taken.push([x, z])
  }
  for (const [name, x, z, off = -.7] of seen) add(lake, name, lake.way.near(x, z).along, off)
  // A stump or a trunk to every twenty metres or so, and never in sight of the swimmers or in front of the lookout.
  function strewn(way, n, along) {
    const lot = floor(3 * hash(n, 0, 954)), wet = hash(n, 0, 955)
    return n % 2 ? [way, ['birch', 'bare', 'sunken'][lot], along, 1 + 2.5 * wet] : [way, lot ? 'stump' : 'snag', along, wet < .33 ? 3 * wet : -.1 - .7 * wet]
  }
  for (let n = 0, count = 0; n < lake.way.long / 18; n++) {
    const along = 18 * (n + .1 + .8 * hash(n, 0, 956)), [x, z] = lake.way.at(along)
    if (hash(n, 0, 957) > .8 || onGranite(x, z) || hypot(max(0, abs(x + 815) - 55), max(0, z + 1490)) < 40 || hypot(x - shoreLookout[0], z - shoreLookout[1]) < 12 ||
      !clear(x, z, 4) || taken.some(([a, b]) => hypot(a - x, b - z) < 9)) continue
    add(...strewn(lake, count++, along))
  }
  if (western) for (let n = 0; n < 8; n++) add(...strewn(western, n, western.way.near(-1198, -1512).along + 10 * (n - 3.5) + 4 * hash(n, 1, 956)))
  return rows
}

// Lays the pieces among the boulders and the trees. `soil` is the ground with its stones, `room(x, z, r)`
// says whether nothing stands there and no path runs by, and `stone(x, z)` whether a boulder lies there.
export function layWood(rows, soil, room, stone) {
  const laid = []
  function trunk({ shape, lie, wood }, size, x, z, out, level, t) {
    const { length, foot, tip } = logShapes[shape], l = length * size, side = t % 2 ? -1 : 1, lot = hash(x, z, 960 + t)
    const turn = lie === 'out' ? out + side * (.12 + .8 * lot) : out + side * PI / 2 + .6 * (lot - .5), dx = cos(turn), dz = sin(turn)
    // The thick end stays on the bank.
    const back = lie === 'out' ? .35 + .8 * hash(x, z, 970 + t) : lie === 'along' ? .25 + .1 * t : 0
    const a = x - cos(out) * back + (lie === 'out' ? dx * l / 2 : 0), b = z - sin(out) * back + (lie === 'out' ? dz * l / 2 : 0)
    const thick = foot * size, thin = tip * size, end = (s, r) => soil(a + dx * l * s, b + dz * l * s) + .5 * r
    const from = lie === 'water' ? level + .035 - thick : max(level - .3 * thick, end(-.5, thick)), to = lie === 'water' ? level + .035 - thin : lie === 'out' ? level - thin * (.4 + 1.1 * hash(z, x, 970 + t)) : max(level - .3 * thin, end(.5, thin))
    for (let i = 0; i <= 8; i++) {
      const s = i / 8, u = a + dx * l * (s - .5), v = b + dz * l * (s - .5), r = thick + (thin - thick) * s, y = from + (to - from) * s, ground = soil(u, v)
      // No stone comes through it, it hangs nowhere over dry land, and what has sunk lies in the water.
      if (!room(u, v, r) || ground > y + .4 * r || ground > level - .04 && (lie === 'water' || y - r - ground > .3)) return
    }
    return { kind: 'log', shape, size, x: a, z: b, yaw: -turn, dx, dz, length: l, foot: thick, tip: thin, from, to, y: (from + to) / 2, seed: hash(a, b, 31), reach: l / 2 + .2, solid: [], wood, moss: lie === 'water' ? -1 : (shape === 2 ? -.3 : -.12) + .3 * hash(a, b, 32) }
  }
  function stump({ shape, leans }, size, x, z, out, level, t) {
    const a = x + .3 * t * cos(2.4 * t), b = z + .3 * t * sin(2.4 * t), radius = stumpShapes[shape].radius * size, height = stumpShapes[shape].height * size, ground = soil(a, b)
    if (!room(a, b, radius) || stone(a, b) || ground > level + .7) return
    // One that is taller than a step stands in the way.
    return {
      kind: 'stump', shape, size, height, radius, x: a, z: b, y: max(ground, level - .12) - .03, yaw: PI - out - 1.6 * (hash(a, b, 980) - .5),
      lean: leans ? .15 + .4 * hash(a, b, 981) : .1 * hash(a, b, 981), seed: hash(a, b, 982), reach: radius + .15, solid: height > .6 ? [[a, b, radius + .15]] : [],
    }
  }
  for (let i = 0; i < rows.length; i += 6) {
    const [n, x, z, out, level, own] = rows.subarray(i, i + 6), piece = pieces[n], size = piece.size[0] + (piece.size[1] - piece.size[0]) * own
    for (let t = 0; t < 10; t++) {
      const p = (piece.lie ? trunk : stump)(piece, size, x, z, out, level, t)
      if (!p) continue
      laid.push(p)
      break
    }
  }
  return laid
}

// Black alders at the edge, bushes of two to three metres with several stems. They were photographed below
// the granite and in the north-western bay.
export function shoreAlders({ way }) {
  return [[-767, -1275, 2.4], [-751.5, -1266, 2.2], [-748.5, -1265, 2.5], [-1045, -1481, 3]].flatMap(([x, z, tall]) => [...way.at(way.near(x, z).along, -.6), tall])
}
