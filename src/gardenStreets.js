import * as T from 'three'
import { roadFurniture } from './roadFurniture.js'
import { dandelion } from './treePlacement.js'
import {
  beds, boat, bushes, central, centralEast, endTrees, fences, footpaths, gardens, greenhouses, houses, kalinovaya, klenovaya, lakeLevel, landing, lampPoles, lesnaya, lines, beryozovaya, onGardenFloor, onGardenStreets,
  pads, piers, plots, poleRuns, sands, spur, tanks, trees, woodpiles,
} from './gardenStreetsPlan.js'
import { lineDistances } from './lineGeometry.js'
import { village } from './villageHouses.js'

const { PI, abs, atan2, ceil, cos, floor, hypot, max, min, round, sin, sqrt } = Math
const same = (line, other) => line.length === other.length && line[0][0] === other[0][0] && line[0][1] === other[0][1]

// Pale crushed stone on the two pieces of Tsentralnaya and down to the landing. The side streets are
// wheel tracks with grass between them. Returns true when it has laid this line of the map.
// The gravel picture is brown. Hence the strong tint.
const pale = new T.Color(2.75, 3.3, 2.75), track = new T.Color(1.95, 2.35, 1.95), faint = new T.Color(1.16, 1.42, 1.04), sand = pale
const laid = [
  [central, [[45, Infinity, 5.2, pale], [0, 48, 2.5, faint]]], [centralEast, [[0, Infinity, 4.6, pale]]], [spur, [[0, Infinity, 3.4, pale]]],
  // It widens from the junction with Tsentralnaya, and the landing begins where it ends.
  [beryozovaya, [[landing, 50, 5, pale], [49, 56, 6.6, pale], [55, 61, 5.7, pale], [60, 66, 4.7, pale], [65, 74, 3.8, pale], [72, Infinity, 2.9, track]]], [klenovaya, [[0, 108, 2.9, track], [106, Infinity, 2.5, faint]]],
  [kalinovaya, [[0, Infinity, 3, track]]], [lesnaya, [[92, Infinity, 3.3, track], [0, 94, 2.5, faint]]],
]
export function gardenRoad(line, { strip, gravel }) {
  const found = laid.find(([points]) => same(line, points))
  if (!found) return false
  // Preserve every surveyed bend and junction. Even a four-metre sample
  // cut the inside of the two close bends at the north end of Lesnaya.
  const street = Object.values(lines).find(({ spot }) => { const [x, z] = spot(0); return hypot(x - line[0][0], z - line[0][1]) < .01 })
  const at = lineDistances(line)
  found[1].forEach(([from, to, width, tint], i) => {
    const points = line.filter((p, k) => at[k] > from && at[k] < to)
    points.unshift(street.spot(from).slice(0, 2))
    if (to < street.length) points.push(street.spot(to).slice(0, 2))
    // Even the faint ends of the garden lanes have two wheel tracks,
    // with the grass down the middle. At less than 2.5 m the tread is single.
    strip(gravel, points, width, .066 + .0015 * (found[1].length - i), tint)
  })
  return true
}

export function gardenPaths({ strip, gravel }) {
  // Sand widens where cars turn at the lake. Tuck each section under
  // the previous one so that the outside of the bend has no open wedge.
  for (const [i, { points, width }] of sands.entries()) {
    const [[x, z], [a, b]] = points
    const lap = .42 / hypot(a - x, b - z)
    strip(gravel, [[x - lap * (a - x), z - lap * (b - z)], ...points.slice(1)], width, .064 - i * .002, sand)
  }
  for (const { points, width } of pads) strip(gravel, points, width, .062, track)
  for (const { points, width } of footpaths) strip(gravel, points, width, .05, faint)
}

export function gardenStreets(kit) {
  const { H, V, frame, rod, cable, solid, tops, plants, petals, roadLookup } = kit
  let seed = 60913
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { at, house, fence, bed, poles, finish } = village(kit, rand)
  const { wire } = roadFurniture({ H, V, frame, rod, cable, solid, plants }, lines.central.spot)
  for (const h of houses) house(h)
  for (const f of fences) fence(f)
  for (const b of beds) bed(b)

  // ----- Greenhouses: a wooden frame under old glass and plastic sheet -----
  for (const { x, z, w, d, a, high } of greenhouses) {
    const { local, on } = at(x, z, a), side = 1.35, bays = max(2, round(w / 1.15)), wood = 0xb9b7ac
    const glass = i => [0xb9c9c6, 0xaabdbc, 0xc9d3cd, 0xa3b7b8][(i * 7 + 3) % 4]
    for (let i = 0; i <= bays; i++) {
      const u = -w / 2 + w * i / bays
      for (const k of [-1, 1]) { rod(on(u, -.2, k * d / 2), local(u, side, k * d / 2), .03, wood); rod(local(u, side, k * d / 2), local(u, high, 0), .024, wood) }
      if (i === bays) continue
      const v = u + w / bays
      for (const k of [-1, 1]) {
        solid.face([on(u, .1, k * d / 2), on(v, .1, k * d / 2), local(v, side, k * d / 2), local(u, side, k * d / 2)], glass(i + k + 1))
        rod(on(u, .05, k * d / 2), on(v, .05, k * d / 2), .07, 0x7d715e)
        const pane = [local(u, side, k * d / 2), local(v, side, k * d / 2), local(v, high, 0), local(u, high, 0)]
        tops.face(k > 0 ? pane : pane.reverse(), glass(2 * i + k + 4))
      }
    }
    for (const k of [-1, 1]) {
      rod(local(-w / 2, side, k * d / 2), local(w / 2, side, k * d / 2), .03, wood)
      solid.face([[-d / 2, .1], [d / 2, .1], [d / 2, side], [0, high], [-d / 2, side]].map(([v, y]) => (y < 1 ? on : local)(k * w / 2, y, v)), glass(k + 6), null, [0, 1, 2, 0, 2, 3, 0, 3, 4])
      for (const v of [-.42, .42]) rod(on(k * (w / 2 + .02), 0, v), local(k * (w / 2 + .02), 1.75, v), .028, wood)
    }
    rod(local(-w / 2, high, 0), local(w / 2, high, 0), .035, wood)
  }

  // ----- Rain water, firewood and dug ground -----
  for (const [x, z, r, h, colour] of tanks) {
    const { local } = at(x, z), n = 14, rim = y => Array.from({ length: n }, (_, i) => local(r * .9 * cos(2 * PI * i / n), y, r * .9 * sin(2 * PI * i / n)))
    rod(local(0, -.1, 0), local(0, h - .06, 0), r, colour)
    tops.face(rim(h - .05).reverse(), 0x2c3a3c, null, Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]).flat())
  }
  for (const [x, z, a, long] of woodpiles) {
    const { laid, on } = at(x, z, a), n = floor(long / .24)
    laid(0, .44, 0, long, 1, .4, 0x4a3a2c)
    for (let row = 0; row < 5; row++) for (let i = 0; i < n; i++) {
      const u = (i - (n - 1) / 2) * .24 + (row % 2) * .1, y = .08 + .195 * row
      rod(on(u, y, .3 + .04 * rand()), on(u, y, -.3 - .04 * rand()), .104, [0x8b7655, 0x77583a, 0xa98a5e, 0x65503a][floor(4 * rand())])
    }
    laid(0, .985, 0, long + .24, .05, .84, 0x5a554c)
  }
  for (const [n, { x, z, w, d, a }] of plots.entries()) {
    const c = cos(a), s = sin(a), many = round(d / .7), steps = max(2, round(w / 2)), wide = d / many
    const p = (u, v, up) => { const X = x + u * c - v * s, Z = z + u * s + v * c; return V(X, H(X, Z) + up, Z) }
    for (let j = 0; j < many; j++) {
      const v = -d / 2 + wide * (j + .5), greens = (j + n) % 4
      for (let i = 0; i < steps; i++) {
        const [l, r] = [-w / 2 + w * i / steps, -w / 2 + w * (i + 1) / steps]
        for (const k of [-1, 1]) {
          const ridge = [p(l, v + k * wide / 2, .015), p(r, v + k * wide / 2, .015), p(r, v, .17), p(l, v, .17)]
          tops.face(k > 0 ? ridge : ridge.reverse(), k > 0 ? 0x57432f : 0x4a3827)
        }
      }
      for (let u = -w / 2 + .3; u < w / 2 - .1; u += greens === 3 ? .5 : .34) {
        if (rand() < .12) continue
        const q = p(u + .1 * rand(), v + .08 * (rand() - .5), .13)
        if (greens === 3) plants.shrubs.push(q.x, q.y - .05, q.z, .3 + .12 * rand(), 4 + floor(2 * rand()), rand(), rand(), rand())
        else plants.meadow.push(q.x, q.y, q.z, (greens === 1 ? .26 : .17) + .12 * rand())
      }
    }
  }

  // ----- The landing: plank piers on posts, and a boat with its bow on the bank -----
  for (const { from: [x, z], to: [X, Z], wide } of piers) {
    const long = hypot(X - x, Z - z), a = atan2(Z - z, X - x), deck = max(lakeLevel + .4, H(x, z) + .1, H((x + X) / 2, (z + Z) / 2) + .24), { local, box } = frame(x, deck, z, a), n = round(long / .19)
    for (let i = 0; i < n; i++) box(.1 + .19 * i, .02 * (rand() - .5), .03 * (rand() - .5), .165, .04, wide * (.96 + .08 * rand()), [0xa9a193, 0x9a9284, 0xb3ab9c, 0x8f8778][floor(4 * rand())])
    for (const v of [-.38, .38]) rod(local(0, -.09, v * wide), local(long, -.09, v * wide), .055, 0x6f675a)
    for (let u = .2; u < long + .1; u += 1.9) for (const v of [-.44, .44]) { const p = local(u, 0, v * wide); rod(V(p.x, min(H(p.x, p.z), lakeLevel) - .5, p.z), local(u, .06 + .16 * rand(), v * wide), .06, 0x6b6153) }
  }
  {
    const [x, z, a] = boat, { local } = frame(x, max(H(x, z), lakeLevel - .12) + .02, z, a), n = 10
    const rib = i => { const u = -1.75 + 3.5 * i / n, k = u / 1.75, b = .62 * (k > 0 ? sqrt(max(0, 1 - k ** 3)) : 1 - .22 * k * k); return [[u, .5 + .1 * k * k, -b], [u, .12, -b * .72], [u, .02 + .1 * max(0, k) ** 3, 0], [u, .12, b * .72], [u, .5 + .1 * k * k, b]].map(q => local(...q)) }
    for (let i = 0; i < n; i++) { const p = rib(i), q = rib(i + 1); for (let k = 0; k < 4; k++) solid.face([p[k], q[k], q[k + 1], p[k + 1]], [0xb7bcae, 0x8f9688, 0x8a9183, 0xaeb3a5][k]) }
    solid.face(rib(0), 0xa3a899, null, [0, 1, 2, 0, 2, 3, 0, 3, 4])
    for (let i = 0; i < n; i++) for (const k of [0, 4]) rod(rib(i)[k], rib(i + 1)[k], .028, 0x7a7466)
    for (const u of [-1.05, .15]) solid.face([[u - .13, -.52], [u + .13, -.52], [u + .13, .52], [u - .13, .52]].map(([p, v]) => local(p, .36, v)), 0x8d8371)
  }

  poles(poleRuns, lampPoles, wire)
  // Wires down to the gables on the way.
  poleRuns.forEach((run, n) => run.forEach(([x, z], i) => {
    if ((i + n) % 2) return
    const h = houses.reduce((p, q) => q.w * q.d > 24 && hypot(q.x - x, q.z - z) < hypot(p.x - x, p.z - z) ? q : p), top = max(...h.ring.map(p => H(...p))) + h.eave + .6
    if (hypot(h.x - x, h.z - z) > 26) return
    const [[u, v], [p, q]] = [h.point(h.w / 2, 0), h.point(-h.w / 2, 0)], first = hypot(u - x, v - z) < hypot(p - x, q - z)
    wire(V(x, H(x, z) + 7.6, z), first ? V(u, top, v) : V(p, top, q))
  }))

  // ----- Ground, trees and grass -----
  gardenPaths(kit)
  for (const tree of [...trees, ...endTrees]) plants.trees.push(tree)
  for (const [x, z, h] of bushes) plants.shrubs.push(x, H(x, z) - .05 - .08 * h, z, h, 4 + floor(4 * rand()), rand(), rand(), rand())
  const free = (x, z, margin) => !roadLookup.blocked(x, z, null, margin) && !onGardenFloor(x, z, margin)
  const tuft = (x, z, i, tall = 0) => {
    if (z > 2799 || H(x, z) < lakeLevel + .15 || !onGardenStreets(x, z) || !free(x, z, .16)) return
    const size = rand(), kind = rand(), patch = sin(.16 * x + 1.3 * sin(.09 * z)) + cos(.13 * z + 1)
    if (kind > .985) dandelion(petals, x, H(x, z), z, i, .9 + .4 * size)
    else if (kind > .965 && patch > .3) plants.flowers.push(x, H(x, z) - .03, z, .4 + .4 * size)
    else plants.meadow.push(x, H(x, z) - .03, z, .1 + .16 * size + .12 * max(0, patch) * size + tall)
  }
  for (const ring of gardens) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = min(...xs), z0 = min(...zs), w = max(...xs) - x0, d = max(...zs) - z0
    for (let i = 0; i < w * d * .34; i++) tuft(x0 + w * rand(), z0 + d * rand(), i)
  }
  // The verges in front of the fences are cut late, and grass stands between the wheel tracks.
  for (const [name, { length, spot }] of Object.entries(lines)) {
    for (let s = 0, i = 0; s < length; s += .13) { const [x, z] = spot(s, (i++ % 2 ? 1 : -1) * (3.1 + 2.6 * rand())); tuft(x, z, i, .07) }
    if (name.startsWith('central') || name === 'spur') continue
    for (let s = name === 'beryozovaya' ? 78 : 1; s < length - 1; s += .16) {
      const [x, z] = spot(s, .34 * (rand() - .5) + .12 * sin(.3 * s)), other = Object.entries(lines).some(([k, l]) => { if (k === name) return false; const [t, off] = l.along(x, z); return t > 0 && t < l.length && abs(off) < 2.6 })
      if (!other && z < 2799 && sin(.21 * s) > -.75) plants.meadow.push(x, H(x, z) + .05, z, .06 + .1 * rand())
    }
  }
  finish('garden streets')
}
