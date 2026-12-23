import * as T from 'three'
import { roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import {
  beds, endTrees, fences, fourth, first, greenhouse, heaps, houses, lampPoles, lines, onAlmazFloor, onAlmazPlots, northRoad, onMown, piles, poleRuns, road, roadWidth, second, spruces, third, tracks, yards,
} from './almazPlan.js'
import { ways } from './outskirts.js'
import { streetLine } from './streetLine.js'
import { village } from './villageHouses.js'

const { PI, cos, floor, max, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// The four Lines: pale gravel near the road, grass between the wheels further in.
// Returns true when it has laid this line of the map.
// The gravel picture is brown, and the views from above show pale crushed granite. Hence the strong tint.
const pale = new T.Color(1.32, 2.12, 2.7), between = new T.Color(.88, 1.2, 1.35), sand = new T.Color(2.5, 2.7, 1.9)
export function almazRoad(line, { strip, gravel }) {
  // The road itself is brown where it leaves the town and turns pale towards the settlement.
  if (same(line, northRoad)) {
    strip(gravel, road.beside(0, 150, 0, 4), roadWidth + .6, .066, between)
    strip(gravel, road.beside(149, road.length, 0, 4), roadWidth, .068, pale)
    return true
  }
  const i = [first, second, third, fourth].findIndex(other => same(line, other))
  if (i < 0) return false
  const { beside, length } = lines[i], [paved, wide] = [[31, 4], [length, 4.8], [76, 4.2], [length, 4.6]][i]
  strip(gravel, beside(0, paved, 0, 4), wide, .074, pale)
  if (paved < length - 1) strip(gravel, beside(paved - 3, length, 0, 4), 2.6, .066, between)
  return true
}

export function almazStreet(kit) {
  const { H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, roadLookup } = kit
  let seed = 41957
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { at, house, fence, bed, finish } = village(kit, rand)
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, road.spot)
  for (const h of houses) house(h)
  for (const f of fences) fence(f)
  for (const b of beds) bed(b)

  // ----- The greenhouse: hoops under pale sheets of plastic -----
  {
    const { x, z, w, d, a, high } = greenhouse, { local } = at(x, z, a), n = 7, bows = 8
    const arch = k => { const t = PI * k / n; return [-d / 2 * cos(t), -.15 + (high + .15) * sin(t) ** .7] }
    for (let i = 0; i <= bows; i++) for (let k = 0; k < n; k++) {
      const u = -w / 2 + w * i / bows, [v, y] = arch(k), [q, t] = arch(k + 1)
      rod(local(u, y, v), local(u, t, q), .022, 0x9a9d98)
      if (i < bows) tops.face([local(u, y, v), local(u, t, q), local(u + w / bows, t, q), local(u + w / bows, y, v)].reverse(), [0xd3dcd8, 0xc6d1ce, 0xdbe2dd][(i + 2 * k) % 3])
    }
    for (const k of [-1, 1]) {
      const rim = Array.from({ length: n + 1 }, (_, i) => { const [v, y] = arch(k > 0 ? n - i : i); return local(k * w / 2, y, v) })
      solid.face(rim, 0xcbd4d0, null, Array.from({ length: n - 1 }, (_, i) => [0, i + 1, i + 2]).flat())
      const door = [[-.45, .02], [.45, .02], [.45, 1.75], [-.45, 1.75]].map(([v, y]) => local(k * (w / 2 + .03), y, -k * v))
      solid.face(door, 0x8e9a98)
      for (let i = 0; i < 4; i++) rod(door[i], door[(i + 1) % 4], .02, 0x83877f)
    }
  }

  // ----- Boards, blocks and firewood -----
  for (const [x, z, a, long, kind] of piles) {
    const { box, local } = at(x, z, a)
    if (kind === 'boards') for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) box(.3 * (rand() - .5), .08 + .11 * row, -.45 + .18 * i, long * (.9 + .1 * rand()), .06, .16, [0xc7a468, 0xb8955c, 0xd2b27a][floor(3 * rand())])
    if (kind === 'boards') for (const u of [-1, 0, 1]) for (let row = 0; row < 5; row++) box(u * long * .4, .02 + .11 * row, 0, .08, .05, 1.1, 0x8a7046)
    if (kind === 'blocks') for (let row = 0; row < 3; row++) for (let i = 0; i < long / .6; i++) for (const v of [-.2, .2]) if (row < 2 || rand() < .6) box(-long / 2 + .3 + .6 * i, .1 + .3 * row, v, .58, .29, .38, [0xc9c7bf, 0xbdbbb2, 0xd3d1c9][floor(3 * rand())])
    if (kind !== 'wood') continue
    const n = floor(long / .24)
    box(0, .44, 0, long, 1, .4, 0x4a3a2c)
    for (let row = 0; row < 5; row++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * .24 + (row % 2) * .1, y = .08 + .195 * row
      rod(local(u, y, .3 + .04 * rand()), local(u, y, -.3 - .04 * rand()), .104, [0x8b7655, 0x77583a, 0xa98a5e, 0x65503a][floor(4 * rand())])
    }
    box(0, 1.08, 0, long + .24, .05, .84, 0x5a554c)
  }
  // ----- Hay, raked together in the mown field -----
  for (const [x, z, r] of heaps) {
    const { local } = at(x, z, r * 9), n = 17, rows = [[1.02, -.1], [1.06, .16], [.97, .4], [.79, .64], [.55, .85], [.29, .99], [.05, 1.04]]
    const p = (j, i) => { const [k, y] = rows[j], t = 2 * PI * i / n, bump = 1 + .09 * sin(3 * t + 5 * j + x); return local(r * k * bump * cos(t), r * y * (1 + .06 * sin(2 * t + j)), r * k * bump * sin(t)) }
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < n; i++) tops.face([p(j - 1, i + 1), p(j - 1, i), p(j, i), p(j, i + 1)], [0xa4925a, 0xa08e56, 0xa8965d, 0x9e8c55][(3 * i + 5 * j + (i * j) % 3) % 4])
    // Loose stalks break up the outline.
    for (let i = 0; i < 150; i++) { const t = 2 * PI * rand(), j = floor(1 + 5 * rand()), [k, y] = rows[j], out = r * (k + .02), turn = t + 1.6 * (rand() - .5); rod(local(out * cos(t), r * y, out * sin(t)), local(out * cos(t) + .22 * cos(turn), r * y + .16 * (rand() - .55), out * sin(t) + .22 * sin(turn)), .012, [0xc2ae70, 0xb09d62, 0x8a7a45][i % 3]) }
    for (let i = 0; i < 26; i++) { const t = 7 * rand(), k = r * (.7 + .5 * rand()), q = local(k * cos(t), 0, k * sin(t)); plants.meadow.push(q.x, H(q.x, q.z) - .03, q.z, .1 + .1 * rand()) }
  }

  // ----- Poles and wires -----
  poleRuns.forEach((run, n) => {
    let last
    run.forEach(([x, z], i) => {
      const [a, b] = run[i + 1] ?? run[i - 1], pole = at(x, z, Math.atan2(b - z, a - x)), high = 8 + .5 * sin(2.3 * i + n), lean = .16 * sin(3 * i + n)
      rod(pole.local(0, -.3, 0), pole.local(.1 * lean, 1.4, 0), .15, 0x9c9488)
      rod(pole.local(.03, .7, .1), pole.local(lean, high, 0), .11, [0x857862, 0x92836a, 0x7a6f5e][(i + n) % 3])
      pole.box(lean, high - .4, 0, .09, .09, 1.2, 0x5f574d)
      const ends = [-.5, .5].map(v => { rod(pole.local(lean, high - .36, v), pole.local(lean, high - .18, v), .035, 0xc9ccc6); return pole.local(lean, high - .17, v) })
      if (last) { const flip = last[0].distanceTo(ends[0]) > last[0].distanceTo(ends[1]); wire(last[0], ends[+flip]); wire(last[1], ends[+!flip]) }
      last = ends
      if (lampPoles.includes(n + ':' + i)) pole.lamp([lean, high - 1, -.1], [lean, high - .6, -1.8], .86)
    })
    // The side runs start at the nearest pole of the road.
    if (n) { const [x, z] = run[0], from = poleRuns[0].reduce((p, q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (p[0] - x) ** 2 + (p[1] - z) ** 2 ? q : p); wire(V(from[0], H(...from) + 7.7, from[1]), V(x, H(x, z) + 7.7, z)) }
  })
  // Wires down to the gables.
  for (const [[x, z], id] of [[poleRuns[1][2], 528474022], [poleRuns[1][1], 528474024], [poleRuns[2][2], 528474027]]) {
    const h = houses.find(k => k.id === id), top = max(...h.ring.map(p => H(...p))) + h.eave + .6, [u, v] = h.point(h.w / 2, 0), [p, q] = h.point(-h.w / 2, 0), near = (u - x) ** 2 + (v - z) ** 2 < (p - x) ** 2 + (q - z) ** 2
    wire(V(x, H(x, z) + 7.6, z), near ? V(u, top, v) : V(p, top, q))
  }

  // ----- Ground, trees and grass -----
  for (const { points, width } of yards) strip(gravel, points, width, .045, sand)
  for (const { points, width } of tracks) strip(gravel, points, width, .08, between)
  for (const tree of [...spruces, ...endTrees]) plants.trees.push(tree)
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onAlmazFloor(x, z, margin)
  const bush = (x, z, h) => { if (free(x, z, .3 + .5 * h)) plants.shrubs.push(x, H(x, z) - .05 - .1 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand()) }
  for (const [x, z, rx, rz, n, high] of [
    [-907, -2571, 5, 6, 18, 2.2], [-920, -2606, 3, 9, 26, 2.6], [-890, -2607, 5, 3, 12, 1.8], [-843, -2632, 7, 5, 26, 2.6], [-856, -2622, 8, 3, 20, 2], [-1005, -2759, 7, 3, 28, 2.4], [-1031, -2777, 7, 6, 26, 2.6],
    [-868, -2527, 4, 3, 10, 1.6], [-834, -2516, 4, 14, 34, 2.4], [-902, -2718, 3, 7, 10, 1.4], [-952, -2716, 4, 12, 14, 1.6], [-912, -2766, 14, 12, 16, 1.5], [-890, -2752, 8, 16, 18, 1.8], [-965, -2742, 10, 9, 12, 1.4], [-860, -2598, 12, 8, 16, 1.6],
  ]) for (let i = 0; i < n; i++) { const t = 2.4 * i, q = sqrt((i + .5) / n); bush(x + rx * q * cos(t), z + rz * q * sin(t), high * (.4 + .6 * rand())) }
  // Short grass in the yards. The rest of the meadow is not cut: high tussocks with patches of flowers.
  const tuft = (x, z, i) => {
    const size = rand(), kind = rand(), patch = sin(.16 * x + 1.3 * sin(.09 * z)) + cos(.13 * z + 1)
    if (!onAlmazPlots(x, z) || !free(x, z, .2)) return
    if (onMown(x, z)) { if (kind < .55) plants.meadow.push(x, H(x, z) - .03, z, .07 + .09 * size); else if (kind > .985) dandelion(petals, x, H(x, z), z, i, .9 + .4 * size) }
    else if (kind > .965 && patch > .2) plants.flowers.push(x, H(x, z) - .03, z, .5 + .5 * size)
    else (i % 5 < 3 ? plants.grass : plants.meadow).push(x, H(x, z) - .05, z, .3 + .34 * size + .16 * max(0, patch))
  }
  for (let i = 0; i < 11000; i++) tuft(-1042 + 210 * rand(), -2799 + 318 * rand(), i)
  // Thicker where visitors walk.
  for (const [points] of ways.north) {
    const { length, spot } = streetLine(points)
    for (let s = 0, i = 0; s < length; s += .085) { const [x, z] = spot(s, (1.8 + 19 * rand() ** 1.5) * (i++ % 2 ? 1 : -1)); tuft(x, z, i) }
  }
  finish('almaz')
}
