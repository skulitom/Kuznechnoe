import { faceFields } from './surfaces.js'

// Whatever stands outside and has a level top holds somebody who got up there: a stack of slabs, a
// lorry, a woodpile, the platform of a tower. Nobody writes these tops down. They come from what is
// drawn, one square of the ground at a time, and only for somebody who is in the air, on a wall or on
// top of something already. Everybody else walks past all of it as before.
const { abs, floor, hypot, max, min, cos, sin, PI } = Math
const none = -Infinity
// Squares of three metres. Things come and go with the seasons, so each is looked at again after a
// few seconds. Lower than a kerb is ground, and steeper than 44 degrees is a wall.
const wide = 3, lasting = 4000, level = .72, upright = .5
export const kerb = .3
// A top has to hold most of a foot: four of these eight places around its middle.
const sole = Array.from({ length: 8 }, (_, i) => [.13 * cos(i * PI / 4), .13 * sin(i * PI / 4)])
// How close a body comes to a wall up there, and at which heights that is looked at.
export const elbow = .22
const body = [.1, .55, 1.1], reach = .3

// `collect` and `measured` are from surfaces.js, `ground` is the bare land, and `closed` tells where
// nobody climbs at all.
export function drawnTops({ collect, measured }, ground, closed = () => false, now = () => performance.now()) {
  const tiles = new Map()
  let season
  function plane(d, o, up) {
    const x = d[o], y = d[o + 1], z = d[o + 2], a = d[o + 3] - x, b = d[o + 5] - z, c = d[o + 6] - x, e = d[o + 8] - z, det = a * e - b * c
    return abs(det) > 1e-7 && { up, x, y, z, ux: e / det, uz: -c / det, vx: -b / det, vz: a / det, dy: d[o + 4] - y, dv: d[o + 7] - y,
      west: min(x, d[o + 3], d[o + 6]), east: max(x, d[o + 3], d[o + 6]), north: min(z, d[o + 5], d[o + 8]), south: max(z, d[o + 5], d[o + 8]) }
  }
  const stays = ({ mesh, seen, at }) => mesh.visible === seen && mesh.matrixWorld.elements.every((v, i) => v === at[i])
  function tile(i, j) {
    const key = i * 4096 + j, kept = tiles.get(key), time = now()
    if (kept && time - kept.time < lasting && kept.others.every(stays)) return kept
    const x = i * wide, z = j * wide
    if (!measured(x + wide / 2, z + wide / 2)) return kept
    const made = { time, tops: [], walls: [], others: [] }
    const { data: d, count } = collect(x, ground(x + wide / 2, z + wide / 2) - 2, z, x + wide, 1e4, z + wide, false, false,
      mesh => made.others.push({ mesh, seen: mesh.visible, at: mesh.matrixWorld.elements.slice() }))
    for (let k = 0, o = 0; k < count; k++, o += faceFields) {
      const ny = d[o + 19], high = max(d[o + 1], d[o + 4], d[o + 7])
      if (abs(ny) >= upright && abs(ny) <= level || high < ground((d[o] + d[o + 3] + d[o + 6]) / 3, (d[o + 2] + d[o + 5] + d[o + 8]) / 3) + kerb) continue
      if (abs(ny) < upright) made.walls.push({ c: d.slice(o, o + 9), high, low: min(d[o + 1], d[o + 4], d[o + 7]),
        west: min(d[o], d[o + 3], d[o + 6]), east: max(d[o], d[o + 3], d[o + 6]), north: min(d[o + 2], d[o + 5], d[o + 8]), south: max(d[o + 2], d[o + 5], d[o + 8]) })
      else {
        // Seen from below it is a ceiling, unless it is a sheet with two sides.
        const p = plane(d, o, ny > 0 || !!(d[o + 21] & 1))
        if (p) made.tops.push(p)
      }
    }
    if (tiles.size > 400) tiles.clear()
    tiles.set(key, made)
    return made
  }
  // Every level face over a point, handed to `see(y, up)`.
  function each(x, z, see) {
    for (const p of tile(floor(x / wide), floor(z / wide))?.tops ?? []) {
      if (x < p.west || x > p.east || z < p.north || z > p.south) continue
      const dx = x - p.x, dz = z - p.z, u = dx * p.ux + dz * p.uz, v = dx * p.vx + dz * p.vz
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) see(p.y + u * p.dy + v * p.dv, p.up)
    }
  }
  function holds(x, z, y, floors) {
    let n = 0
    for (const [a, b] of sole) {
      let there = false
      each(x + a, z + b, (h, up) => { there ||= (up || !floors) && abs(h - y) < .16 })
      n += there
    }
    return n > 3
  }
  return {
    // The highest top over a point, not counting what is above `below`.
    height(x, z, below = Infinity) {
      if (closed(x, z)) return none
      const found = []
      each(x, z, (y, up) => { if (up && y <= below) found.push(y) })
      return found.sort((a, b) => b - a).find(y => holds(x, z, y, true)) ?? none
    },
    // The lowest thing over the head that is higher than y.
    above(x, z, y) {
      const found = []
      each(x, z, h => { if (h > y) found.push(h) })
      return found.sort((a, b) => a - b).find(h => holds(x, z, h, false)) ?? Infinity
    },
    // How far the nearest thing that is drawn upright stands from the body of somebody who still
    // gets over whatever is lower than y. Further than 30 cm does not count.
    gap(x, z, y) {
      let near = Infinity
      for (let i = floor((x - reach) / wide); i <= floor((x + reach) / wide); i++) for (let j = floor((z - reach) / wide); j <= floor((z + reach) / wide); j++)
        for (const w of tile(i, j)?.walls ?? []) {
          if (w.west > x + reach || w.east < x - reach || w.north > z + reach || w.south < z - reach) continue
          for (const h of body) if (w.low <= y + h && w.high >= y + h) near = min(near, slice(w.c, y + h, x, z))
        }
      return near > reach ? Infinity : near
    },
    // The other half of the year has other things standing about.
    turn(now) {
      if (now !== season) tiles.clear()
      season = now
    },
  }
}

// From a point to the line in which a triangle meets the height h.
function slice(c, h, x, z) {
  let n = 0, ax, az, bx, bz
  for (let i = 0; i < 9; i += 3) {
    const j = (i + 3) % 9, a = c[i + 1] - h, b = c[j + 1] - h
    if (a < 0 === b < 0) continue
    const t = a / (a - b), X = c[i] + (c[j] - c[i]) * t, Z = c[i + 2] + (c[j + 2] - c[i + 2]) * t
    if (n++) {
      bx = X
      bz = Z
    } else {
      ax = X
      az = Z
    }
  }
  if (n < 2) return Infinity
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - ax) * dx + (z - az) * dz) / l)) : 0
  return hypot(x - ax - dx * t, z - az - dz * t)
}
