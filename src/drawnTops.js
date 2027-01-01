import { faceFields } from './surfaces.js'

// Whatever stands outside and has a level top holds somebody who got up there: a stack of slabs, a
// lorry, a woodpile, the platform of a tower. Nobody writes these tops down. They come from what is
// drawn, one square of the ground at a time, and only for somebody who is in the air, on a wall or on
// top of something already. Everybody else is stopped by what is drawn in their way, and stands on
// what is drawn under their feet.
const { abs, floor, hypot, max, min, cos, sin, sqrt, PI } = Math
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
// How close anybody else gets to it, a little more than the camera needs. Wires and twigs give way.
const close = .15, thin = .02, column = 511

// `contact` and `measured` are from surfaces.js, `ground` is the bare land, and `closed` tells where
// nobody climbs at all.
export function drawnTops(surfaces, ground, closed = () => false, now = () => performance.now()) {
  const { contact, measured } = surfaces
  const tiles = new Map()
  let season
  function plane(d, o, up) {
    const x = d[o], y = d[o + 1], z = d[o + 2], a = d[o + 3] - x, b = d[o + 5] - z, c = d[o + 6] - x, e = d[o + 8] - z, det = a * e - b * c
    return abs(det) > 1e-7 && { up, x, y, z, ux: e / det, uz: -c / det, vx: -b / det, vz: a / det, dy: d[o + 4] - y, dv: d[o + 7] - y,
      west: min(x, d[o + 3], d[o + 6]), east: max(x, d[o + 3], d[o + 6]), north: min(z, d[o + 5], d[o + 8]), south: max(z, d[o + 5], d[o + 8]) }
  }
  const stays = ({ mesh, seen, at }) => mesh.visible === seen && mesh.matrixWorld.elements.every((v, i) => v === at[i])
  // All that is drawn over a square, or with `knees` only what is in the way or under the feet of a
  // body whose knees are that many half metres up or a bit more.
  function tile(i, j, knees = column) {
    const key = (i * 4096 + j) * 512 + knees, kept = tiles.get(key), time = now(), flat = knees < column
    if (kept && kept.revision === surfaces.revision && time - kept.time < lasting && kept.others.every(stays)) return kept
    const x = i * wide, z = j * wide, y = flat ? knees / 2 : ground(x + wide / 2, z + wide / 2) - 2
    if (!measured(x + wide / 2, z + wide / 2)) return kept
    const made = { time, revision: surfaces.revision, tops: [], walls: [], others: [] }
    const { data: d, count } = contact(x, flat ? y - 1 : y, z, x + wide, flat ? y + 1.8 : 1e4, z + wide, {
      rocky: false, street: flat,
      moved: flat ? undefined : mesh => made.others.push({ mesh, seen: mesh.visible, at: mesh.matrixWorld.elements.slice() }),
    })
    for (let k = 0, o = 0; k < count; k++, o += faceFields) {
      const ny = d[o + 19], high = max(d[o + 1], d[o + 4], d[o + 7]), lies = abs(ny) >= level
      // Wires and twigs give way.
      if (!lies && (flat ? high < y || narrow(d, o) : abs(ny) >= upright)) continue
      if (!(flat && lies) && high < ground((d[o] + d[o + 3] + d[o + 6]) / 3, (d[o + 2] + d[o + 5] + d[o + 8]) / 3) + kerb) continue
      if (!lies) made.walls.push({ c: d.slice(o, o + 9), nx: d[o + 18], nz: d[o + 20], kind: d[o + 21], high, low: min(d[o + 1], d[o + 4], d[o + 7]),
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
  function each(x, z, see, knees) {
    for (const p of tile(floor(x / wide), floor(z / wide), knees)?.tops ?? []) {
      if (x < p.west || x > p.east || z < p.north || z > p.south) continue
      const dx = x - p.x, dz = z - p.z, u = dx * p.ux + dz * p.uz, v = dx * p.vx + dz * p.vz
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) see(p.y + u * p.dy + v * p.dv, p.up)
    }
  }
  // Every upright face that comes within `r` of a point.
  function beside(x, z, r, see, knees) {
    for (let i = floor((x - r) / wide); i <= floor((x + r) / wide); i++) for (let j = floor((z - r) / wide); j <= floor((z + r) / wide); j++)
      for (const w of tile(i, j, knees)?.walls ?? []) if (w.west <= x + r && w.east >= x - r && w.north <= z + r && w.south >= z - r) see(w)
  }
  // The nearest point of what somebody at sx, sz sees from its front between two heights.
  function nearest(x, z, sx, sz, low, high, skip) {
    const met = { far: close }
    beside(x, z, close, w => {
      if (w.low >= high || w.high <= low) return
      if (!(abs(w.from - low) < .04 && abs(w.to - high) < .04)) Object.assign(w, { from: low, to: high, edges: cut(w.c, low, high) })
      for (const [a, b, dx, dz] of w.edges) {
        const l = dx * dx + dz * dz, t = l ? max(0, min(1, ((x - a) * dx + (z - b) * dz) / l)) : 0
        const px = a + t * dx, pz = b + t * dz, far = hypot(px - x, pz - z)
        if (far >= met.far || !(w.kind & 1) && (sx - px) * w.nx + (sz - pz) * w.nz <= 0) continue
        // Ignore the plane already touching the shoulder, including the
        // ends of adjoining panels that would otherwise catch at a seam.
        if (skip && (skip.far < 1e-5
          ? abs(w.nx * skip.nz - w.nz * skip.nx) < .001
          : (px - skip.x) * (sx - skip.x) + (pz - skip.z) * (sz - skip.z) <= 1e-6)) continue
        Object.assign(met, { far, x: px, z: pz, nx: w.nx, nz: w.nz })
      }
    }, max(0, floor(low * 2)))
    return met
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
      const found = []
      each(x, z, (y, up) => { if (up && y <= below) found.push(y) })
      if (!found.length || closed(x, z)) return none
      return found.sort((a, b) => b - a).find(y => holds(x, z, y, true)) ?? none
    },
    // The lowest thing over the head that is higher than y.
    lid(x, z, y) {
      const found = []
      each(x, z, h => { if (h > y) found.push(h) })
      return found.sort((a, b) => a - b).find(h => holds(x, z, h, false)) ?? Infinity
    },
    // How far the nearest thing that is drawn upright stands from the body of somebody who still
    // gets over whatever is lower than y. Further than 30 cm does not count.
    gap(x, z, y) {
      let near = Infinity
      beside(x, z, reach, w => { for (const h of body) if (w.low <= y + h && w.high >= y + h) near = min(near, slice(w.c, y + h, x, z)) })
      return near > reach ? Infinity : near
    },
    // Where something drawn upright between two heights is in the way of a step from sx, sz to x, z.
    // Whoever is too close already may still step back, and whoever fell right into it gets out.
    stop(x, z, sx, sz, low, high) {
      // Being too close to one wall must not let us cross the next.
      // Only a step already brushing a wall needs a second look.
      let skip
      for (let i = 0; i < 2; i++) {
        const met = nearest(x, z, sx, sz, low, high, skip)
        if (met.far >= close) return null
        const from = nearest(sx, sz, sx, sz, low, high, skip)
        if (from.far > close - .05 && met.far < from.far - 1e-6) return met
        if (from.far === close) return null
        skip = from
      }
      return null
    },
    // What carries a foot, at most `rise` higher than it is now: a road, paving, a doorstep. A change
    // of level needs a place for most of the foot, so feet go over kerb stones and narrow gaps.
    // Whoever has landed on a kerb stone stays on it. Undefined before the town is measured there.
    under(x, z, feet, rise) {
      const knees = max(0, floor(2 * feet + 1)), top = (x, z, below) => {
        let high = none
        each(x, z, (y, up) => { if (up && y > high && y <= below) high = y }, knees)
        return high
      }
      if (!tile(floor(x / wide), floor(z / wide), knees)) return
      const y = top(x, z, feet + rise)
      if (abs(y - feet) < .05) return y
      const most = sole.map(([a, b]) => top(x + 1.5 * a, z + 1.5 * b, feet + .8)).sort((a, b) => b - a)[4]
      return y > most + .1 || abs(most - feet) < .05 ? most : y
    },
    // The other half of the year has other things standing about.
    turn(now) {
      if (now !== season) tiles.clear()
      season = now
    },
  }
}

// Twice the area of a triangle over its longest side is how wide it is.
function narrow(d, o) {
  const side = (i, j) => hypot(d[o + i] - d[o + j], d[o + i + 1] - d[o + j + 1], d[o + i + 2] - d[o + j + 2]), a = side(0, 3), b = side(3, 6), c = side(6, 0), p = (a + b + c) / 2
  return 2 * sqrt(max(0, p * (p - a) * (p - b) * (p - c))) < thin * max(a, b, c)
}
// The outline on the map of what a triangle has between two heights, as lines from a, b by dx, dz.
function cut(c, low, high) {
  let shape = [0, 3, 6].map(i => [c[i], c[i + 1], c[i + 2]])
  for (const [level, up] of [[low, 1], [high, -1]]) shape = shape.flatMap((p, i) => {
    const q = shape[(i + 1) % shape.length], a = up * (p[1] - level), b = up * (q[1] - level)
    return [...a >= 0 ? [p] : [], ...a * b < 0 ? [p.map((v, k) => v + (q[k] - v) * a / (a - b))] : []]
  })
  return shape.map((p, i) => { const q = shape[(i + 1) % shape.length]; return [p[0], p[2], q[0] - p[0], q[2] - p[2]] })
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
