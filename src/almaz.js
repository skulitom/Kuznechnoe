import * as T from 'three'
import { roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import {
  beds, endTrees, fences, fourth, first, greenhouse, heaps, houses, lampPoles, lines, onAlmazFloor, onAlmazPlots, northRoad, onMown, piles, poleRuns, road, roadWidth, second, spruces, third, tracks, yards,
} from './almazPlan.js'
import { ways } from './outskirts.js'
import { joined, streetLine } from './streetLine.js'
import { village } from './villageHouses.js'

const { PI, cos, floor, max, min, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// The four Lines: pale gravel near the road, grass between the wheels further in.
// Returns true when it has laid this line of the map.
// The gravel picture is brown, and the views from above show pale crushed granite. Hence the strong tint.
const pale = new T.Color(1.32, 2.12, 2.7), between = new T.Color(.88, 1.2, 1.35), sand = new T.Color(2.5, 2.7, 1.9)
export function almazRoad(line, { strip, gravel }) {
  // The road itself is brown where it leaves the town and turns pale towards the settlement.
  if (same(line, northRoad)) {
    strip(gravel, road.beside(0, 150, 0, 4), roadWidth + .6, .066, between)
    strip(gravel, joined(road.beside(149, road.length, 0, 4), [first, second, third].map(([start]) => start)), roadWidth, .068, pale)
    return true
  }
  const i = [first, second, third, fourth].findIndex(other => same(line, other))
  if (i < 0) return false
  const { along, beside, length } = lines[i], [paved, wide] = [[31, 4], [length, 4.8], [76, 4.2], [length, 4.6]][i]
  const starts = tracks.map(({ points }) => points[0]).filter(p => { const [s, off] = along(...p); return s < paved && Math.abs(off) < .1 })
  strip(gravel, joined(beside(0, paved, 0, 4), starts), wide, .074, pale)
  if (paved < length - 1) strip(gravel, beside(paved, length, 0, 4), 2.6, .066, between)
  return true
}

export function almazStreet(kit) {
  const { H, V, frame, rod, cable, solid, tops, strip, gravel, plants, petals, roadLookup } = kit
  let seed = 41957
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { at, house, fence, bed, poles, finish, quad } = village(kit, rand)
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, road.spot)
  const gables = new Map()
  for (const h of houses) {
    const shed = h.id === 528474025
    const { sides } = house(shed ? { ...h, front: [] } : h)
    if (shed) shedDoors(h, sides.front[0])
    if (h.id === 528476941) porch(h, sides.right[0])
    // The power drop belongs to the taller part of the blue house.
    if (!gables.has(h.id)) gables.set(h.id, [h, sides.right[0]])
  }

  // No. 27 faces the 4th Line. The joinery and the small hood above
  // the existing steps are estimates. The landing stops at the footpath.
  function porch(h, f) {
    const [u, w, sill, head] = h.right.find(p => p[4] === 'door')
    const { box, local } = f, trim = h.trim, iron = 0x5f564d
    for (const side of [-1, 1]) {
      box(u + side * (w / 2 + .055), (head + sill) / 2, .068, .11, head - sill, .09, trim)
      box(u + side * .332, 1.525, .083, .055, .72, .042, 0x8b6a4d)
      const x = u + side * .696
      box(x, 2.09, .073, .087, .62, .12, trim)
      rod(local(x, 1.85, .1), local(x, 2.227, .78), .042, iron)
      rod(local(x, 2.37, .045), local(x, 2.2, .94), .045, iron)
    }
    box(u, head + .066, .064, w + .32, .132, .11, trim)
    box(u, sill, .088, w + .14, .04, .152, 0x72614d)
    solid.face(quad(f, u - .318, u + .318, 1.19, 1.86, .077), 0x404b4b)
    for (const y of [1.19, 1.86]) box(u, y, .084, .68, .05, .05, 0x987456)
    box(u, 1.525, .093, .041, .68, .04, 0xa18262)
    box(u + w * .36 - .057, 1.04, .13, .16, .035, .051, iron)
    // Match the colour and corrugations of the main roof.
    const at = (x, v) => local(u + x, 2.43 - .19 * v, v)
    kit.garageBatches.cover(at(-.87, 1), at(.87, 1), at(-.87, 0), new T.Color(h.roof).multiplyScalar(h.paint))
    const rim = [at(-.87, 1), at(.87, 1), at(.87, 0), at(-.87, 0)]
    solid.face(rim.map(p => p.setY(p.y - .04)).reverse(), 0x6b5145)
    box(u, 2.21, 1, 1.74, .093, .053, trim)
  }

  // The blue-roofed shed on 2nd Line has a single dark and a double
  // green door. Follow the slope separately at the two openings.
  function shedDoors(h, f) {
    for (const [u, w, bottom, head, kind] of h.front) {
      const { box, local, on } = f, l = u - w / 2, r = u + w / 2, tall = head - bottom
      const ground = [l, r].map(x => on(x, 0, .19).y - local(x, 0, 0).y)
      const sill = max(...ground) + .11, foot = min(...ground) - .08
      box(u, (foot + sill) / 2, .133, w + .23, sill - foot, .29, 0x756958)
      const pair = kind === 'green', paint = new T.Color(pair ? 0x627969 : 0x574235).multiplyScalar(1.6)
      kit.garageBatches.boards.face(quad(f, l, r, sill, sill + tall, .085), paint, [0, 0, w / 2.35, 0, w / 2.35, tall / 2.4, 0, tall / 2.4])
      for (const x of [l - .05, r + .05]) box(x, sill + tall / 2, .07, .103, tall, .14, h.trim)
      box(u, sill + tall + .06, .08, w + .28, .12, .16, h.trim)
      box(u, sill + tall + .13, .11, w + .38, .036, .22, 0x6e858e)
      if (pair) box(u, sill + tall / 2, .105, .046, tall, .038, 0x44574d)
      for (const k of pair ? [-1, 1] : [-1]) {
        const x = u + w * k / 2
        for (const y of [sill + .29, sill + tall - .29]) {
          box(x - k * .125, y, .102, .26, .048, .038, 0x3c3933)
          rod(local(x, y - .074, .14), local(x, y + .074, .14), .019, 0x4b4842)
        }
      }
      const latch = pair ? u : r - .052
      box(latch, sill + .91, .137, .215, .043, .04, 0x47413b)
      box(latch + .038, sill + .885, .168, .058, .091, .032, 0x85755f)
    }
  }
  for (const f of fences) fence(f)
  for (const b of beds) bed(b)

  // ----- The greenhouse: hoops under pale sheets of plastic -----
  {
    const { x, z, w, d, a, high } = greenhouse, { local, box } = at(x, z, a), n = 8, bows = 8
    const arch = k => { const t = PI * k / n; return [-d / 2 * cos(t), -.15 + (high + .15) * sin(t) ** .7] }
    for (let i = 0; i <= bows; i++) for (let k = 0; k < n; k++) {
      const u = -w / 2 + w * i / bows, [v, y] = arch(k), [q, t] = arch(k + 1)
      rod(local(u, y, v), local(u, t, q), .022, 0x9a9d98)
      if (i < bows) tops.face([local(u, y, v), local(u, t, q), local(u + w / bows, t, q), local(u + w / bows, y, v)].reverse(), [0xd3dcd8, 0xc6d1ce, 0xdbe2dd][(i + 2 * k) % 3])
    }
    // Longitudinal battens tie the hoops. Straps pull the skin down
    // over the curved sides and the baseboards meet the ground.
    const steel = 0x818985
    for (const i of [1, n / 2, n - 1]) {
      const [v, y] = arch(i)
      rod(local(-w / 2, y, v), local(w / 2, y, v), .023, steel)
    }
    for (const k of [-1, 1]) {
      box(0, -.027, k * (d / 2 - .017), w, .213, .065, 0x807362)
      const rim = Array.from({ length: n + 1 }, (_, i) => { const [v, y] = arch(k > 0 ? n - i : i); return local(k * w / 2, y, v) })
      solid.face(rim, 0xcbd4d0, null, Array.from({ length: n - 1 }, (_, i) => [0, i + 1, i + 2]).flat())
      const end = frame(...local(k * w / 2, 0, 0).toArray(), a - k * PI / 2)
      const [v, y] = arch(n / 2 + 1), top = high - .45 / v * (high - y)
      end.box(0, -.044, .02, d, .172, .074, 0x82796a)
      for (const side of [-1, 1]) {
        end.box(side * .45, (top + .04) / 2, .027, .045, top - .04, .051, steel)
        rod(end.local(side * .45, 1.29, .029), end.local(side * (d / 2 - .025), .05, .029), .016, steel)
      }
      for (const up of [.05, .68, 1.34, 1.75]) end.box(0, up, .044, .9, .04, .054, steel)
      for (const [lo, hi, colour] of [[.05, .68, 0x91a49e], [.68, 1.34, 0xabbdb7], [1.34, 1.75, 0xb8c8c4]])
        solid.face(quad(end, -.433, .433, lo, hi, .031), colour)
      for (const up of [.23, 1.54]) end.box(-.445, up, .072, .086, .108, .039, 0x585b56)
      end.box(.377, .96, .068, .046, .187, .092, 0x625e52)
    }
  }

  // ----- Boards, blocks and firewood -----
  for (const [x, z, a, long, kind] of piles) {
    const { on, laid } = at(x, z, a)
    if (kind === 'boards') for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) laid(.3 * (rand() - .5), .08 + .11 * row, -.45 + .18 * i, long * (.9 + .1 * rand()), .06, .16, [0xc7a468, 0xb8955c, 0xd2b27a][floor(3 * rand())])
    if (kind === 'boards') for (const u of [-1, 0, 1]) for (let row = 0; row < 5; row++) laid(u * long * .4, .02 + .11 * row, 0, .08, .05, 1.1, 0x8a7046)
    if (kind === 'blocks') for (let row = 0; row < 3; row++) for (let i = 0; i < long / .6; i++) for (const v of [-.2, .2]) if (row < 2 || rand() < .6) laid(-long / 2 + .3 + .6 * i, .1 + .3 * row, v, .58, .29, .38, [0xc9c7bf, 0xbdbbb2, 0xd3d1c9][floor(3 * rand())])
    if (kind !== 'wood') continue
    const n = floor(long / .24)
    laid(0, .44, 0, long, 1, .4, 0x4a3a2c)
    for (let row = 0; row < 5; row++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * .24 + (row % 2) * .1, y = .08 + .195 * row
      rod(on(u, y, .3 + .04 * rand()), on(u, y, -.3 - .04 * rand()), .104, [0x8b7655, 0x77583a, 0xa98a5e, 0x65503a][floor(4 * rand())])
    }
    laid(0, .985, 0, long + .24, .05, .84, 0x5a554c)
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
  // Pick up each service wire at a real crossarm insulator.
  const ends = []
  poles(poleRuns, lampPoles, (a, b) => { ends.push(a, b); wire(a, b) })
  for (const [[x, z], id] of [[poleRuns[1][2], 528474022], [poleRuns[1][1], 528474024], [poleRuns[2][2], 528474027]]) {
    // The drops used to end in the centre of the attic windows. Keep
    // the insulators to one side and stand them clear of the overhang.
    const [h, f] = gables.get(id), u = .88, y = h.eave + .45, v = h.over + .14
    const anchor = f.local(u, y + .108, v)
    f.box(u, y - .115, .055, .089, .36, .093, 0x595651)
    rod(f.local(u, y, .07), f.local(u, y, v), .027, 0x535352)
    rod(f.local(u, y - .27, .07), f.local(u, y, v - .09), .018, 0x535352)
    rod(f.local(u, y, v), anchor, .049, 0xe6e1d1)
    const nearby = ends.filter(p => Math.hypot(x - p.x, z - p.z) < .7)
    wire(nearby.reduce((a, b) => a.distanceTo(anchor) < b.distanceTo(anchor) ? a : b), anchor)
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
