// What lies on the forest floor: trunks the wind has brought down, some of them
// over a stream, stumps, boulders the ice left, and anthills. All of it is worked
// out from the survey of the trees, so it lies in the same places for everybody.
import { hash } from './fallenSticks.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, sin, sqrt, PI } = Math
const cell = 13, key = (i, j) => i * 4096 + j

// Fallen trunks in metres: the length and the radius at the foot and at the tip.
// `plate` is the disc of roots and soil that came up with the tree.
export const logShapes = [
  { length: 8, foot: .2, tip: .1, wood: 'pine', plate: .95 },
  { length: 9.4, foot: .17, tip: .06, wood: 'spruce' },
  { length: 6.2, foot: .155, tip: .085, wood: 'birch' },
  { length: 4.3, foot: .23, tip: .19, wood: 'rotten' },
]
export const stumpShapes = [{ radius: .23, height: .34 }, { radius: .2, height: .52 }]
export const boulderShapes = 4
export const anthill = { radius: 1.1, height: .86 }

// Local radii, before scaling and turning each stone. Leave the buried skirt
// inside the gap allowed for tree trunks, even on the largest erratics.
export function boulderRim(shape, turn) {
  const x = cos(turn), z = sin(turn)
  if (shape === 0) return .97 + .065 * x + .04 * sin(3 * turn + .7) + .012 * sin(7 * turn)
  if (shape === 2) return min(.91 / abs(x + .11 * z), .73 / abs(z - .06 * x), 1.35 / (abs(x) + abs(z)), 1.08) + .012 * sin(7 * turn)
  if (shape === 3) return min(1.08, .97 + .12 * sin(3 * turn + 1) + .05 * sin(5 * turn), .79 / abs(x - .28 * z))
  return min(1.09, 1 + .13 * sin(2 * turn + 1.9) + .08 * sin(3 * turn + 4.1) + .045 * sin(5 * turn + 2.3) + .02 * sin(9 * turn + 1))
}
export function boulderTop(shape, u, v) {
  const out = hypot(u, v) / boulderRim(shape, atan2(v, u))
  if (out >= 1) return -Infinity
  // An ice-smoothed back, a low slab bevelled round the edges, and a
  // block with one shoulder broken away along a slanting joint.
  if (shape === 0) return (1.06 + .13 * u - .08 * v) * sqrt(1 - out ** 2.4)
  if (shape === 2) return min(.81 + .09 * u - .12 * v, 1.28 * sqrt(1 - out ** 5))
  if (shape === 3) {
    const split = min(1, max(0, (u - .28 * v - .12) / .29))
    return min(1.22 * sqrt(1 - out ** 4), 1.09 + .11 * u + .14 * v - .33 * split, 1.41 + .74 * u)
  }
  // Ice and frost have split pieces off, so a few flat faces cut the round stone.
  let top = 1.16 * (1 - out ** 5) ** .5 + .05 * sin(5.1 * u + shape) * cos(4.7 * v - shape) * (1 - out)
  for (let k = 0; k < 5; k++) {
    const turn = 2.4 * k + 1.7 * shape + .5 * sin(3 * k + shape), steep = .2 + .75 * abs(sin(5.3 * k + 2.9 * shape))
    const face = .97 + .22 * steep - 1.2 * steep * (u * cos(turn) + v * sin(turn)), blend = max(0, 1 - abs(top - face) / .06)
    top = min(top, face) - .015 * blend * blend
  }
  return max(0, top)
}
export const anthillTop = out => out >= 1 ? 0 : (1 - out ** 1.45) ** 1.5

// `soil` is the bare ground, `clear` says where there is room for something, and
// `streams` holds the lines of the brooks with half their width at each point.
export function woodFloor(woods, soil, clear = () => true, streams = [], grown = () => {}) {
  const known = new Map(), bridges = new Map()
  const apart = (list, x, z, r) => list.every(p => hypot(p.x - x, p.z - z) > r + p.reach)
  const free = (x, z, r) => {
    let room = true
    woods.each(x, z, r + 1, (a, b, tall) => { room &&= hypot(a - x, b - z) > r + .012 * tall })
    return room
  }

  // Laid from its foot at a, along `yaw`. It rests on whatever is highest below it.
  function log(x, z, yaw, shape, size, over) {
    const { length, foot, tip, plate } = logShapes[shape], l = length * size, dx = cos(yaw), dz = -sin(yaw), steps = 8
    const spots = Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps, a = x + dx * l * (t - .5), b = z + dz * l * (t - .5)
      return { t, a, b, r: size * (foot + (tip - foot) * t), y: soil(a, b) }
    })
    if (spots.some(p => !Number.isFinite(p.y) || !free(p.a, p.b, p.r + .16) || !(over?.(p.a, p.b) || clear(p.a, p.b, p.r + .25)))) return
    const first = spots[0], last = spots[steps]
    let from = first.y + .5 * first.r + (plate ? .2 * size : 0), to = last.y + .5 * last.r
    const line = t => from + (to - from) * t
    const lift = max(0, ...spots.map(p => p.y + .3 * p.r - line(p.t)))
    from += lift
    to += lift
    // Nothing hangs in the air, and nothing lies steeper than one can walk.
    if (abs(to - from) > .3 * l || lift > .5 || (!over && spots.some(p => line(p.t) - p.r - p.y > .38))) return
    const p = {
      kind: 'log', shape, size, x, z, yaw, dx, dz, length: l, foot: foot * size, tip: tip * size, from, to, y: line(.5),
      seed: hash(x, z, 31), reach: l / 2 + .2, solid: [],
    }
    if (plate) for (const side of [-.6, 0, .6]) p.solid.push([x - dx * l / 2 - dz * side * plate * size, z - dz * l / 2 + dx * side * plate * size, .42 * size + .2])
    return p
  }

  function boulders(found, x, z, i, j) {
    // A big one, and smaller stones that split from it or gathered round it.
    const count = 1 + floor(3.6 * hash(i, j, 41) ** 1.6), biggest = .5 + 1.15 * hash(x, z, 42) ** 2
    const mineral = hash(x, z, 59) // Smaller fragments keep the parent stone's colour.
    for (let n = 0; n < count; n++) {
      const size = n ? .24 + .34 * hash(x, z, 43 + n) : biggest, turn = 2 * PI * hash(x, z, 47 + n), away = n ? 1.2 * (biggest + size) + .1 + .7 * hash(x, z, 51 + n) : 0
      const a = x + cos(turn) * away, b = z + sin(turn) * away, around = [0, 1, 2, 3].map(k => soil(a + size * .7 * cos(k * PI / 2), b + size * .7 * sin(k * PI / 2)))
      if (!clear(a, b, size + .3) || !free(a, b, size + .2) || max(...around) - min(...around) > .6 * size + .3 || !apart(found, a, b, size)) {
        if (n) continue
        return
      }
      const height = size * (.55 + .32 * hash(a, b, 55)), depth = size * (.69 + .31 * hash(a, b, 60))
      found.push({ kind: 'boulder', shape: floor(boulderShapes * hash(a, b, 56)), size, depth, height, mineral,
        x: a, z: b, y: min(...around) - .06 * size, yaw: 2 * PI * hash(a, b, 57), seed: hash(a, b, 58), reach: 1.2 * size, solid: [] })
    }
  }

  function stand(kind, x, z, size) {
    const y = soil(x, z), shape = kind === 'stump' ? floor(2 * hash(x, z, 61)) : 0
    const r = kind === 'stump' ? stumpShapes[shape].radius * size : anthill.radius * size
    if (!clear(x, z, r + .2) || !free(x, z, r + .1)) return
    const height = (kind === 'stump' ? stumpShapes[shape].height : anthill.height) * size
    return { kind, shape, size, height, radius: r, x, z, y, yaw: 2 * PI * hash(x, z, 62), seed: hash(x, z, 63), reach: r + .15, solid: kind === 'anthill' ? [[x, z, .8 * r + .2]] : [] }
  }

  // One corner of the forest has a feature or two, and none at all where the trees are few.
  function corner(i, j) {
    const k = key(i, j)
    if (known.has(k)) return known.get(k)
    const found = [...bridges.get(k) ?? []]
    known.set(k, found)
    for (let n = 0; n < 2; n++) {
      const roll = hash(i, j, 71 + n), kind = hash(i, j, 73 + n)
      if (roll > (n ? .34 : .72)) continue
      const x = (i + .1 + .8 * hash(i, j, 75 + n)) * cell, z = (j + .1 + .8 * hash(i, j, 77 + n)) * cell
      let trees = 0, leafy = 0, near, least = Infinity
      woods.each(x, z, 9, (a, b, tall, broad) => {
        const d = hypot(a - x, b - z)
        if (d > 9) return
        trees++
        leafy += broad
        if (!broad && tall > 9 && d < least) [near, least] = [[a, b, tall], d]
      })
      if (trees < 4 || !apart(found, x, z, 1)) continue
      if (kind < .46) {
        // Try a few ways for it to have come down between the trees that still stand.
        const shape = leafy > .5 * trees ? 2 : [0, 1, 1, 3][floor(4 * hash(i, j, 79 + n))], size = .82 + .36 * hash(x, z, 80)
        for (let t = 0; t < 6; t++) {
          const p = log(x, z, 2 * PI * hash(x, z, 81 + t), shape, size)
          if (!p || !found.every(o => hypot(o.x - x, o.z - z) > o.reach + p.reach - 1)) continue
          found.push(p)
          break
        }
      } else if (kind < .7) boulders(found, x, z, i, j)
      else if (kind < .9 || !near) {
        const p = stand('stump', x, z, .8 + .55 * hash(x, z, 91))
        if (p) found.push(p)
      } else {
        // Ants build on the sunny side of a fir or a pine.
        const size = .6 + .5 * hash(x, z, 92), turn = .5 * PI + 1.2 * (hash(x, z, 93) - .5), away = size + .3 + .014 * near[2]
        const p = stand('anthill', near[0] + cos(turn) * away, near[1] + sin(turn) * away, size)
        if (p && apart(found, p.x, p.z, p.reach)) found.push(p)
      }
    }
    for (const p of found) grown(p)
    return found
  }

  // Every so often a trunk has come down right across a brook.
  function overStreams() {
    for (const { pts } of streams) {
      let next = 25 + 60 * hash(pts[0].x, pts[0].z, 95)
      for (let i = 1; i < pts.length - 1; i++) {
        const p = pts[i], step = hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z)
        next -= step
        if (next > 0 || p.w > 2.3) continue
        let trees = 0
        woods.each(p.x, p.z, 10, (a, b) => { trees += hypot(a - p.x, b - p.z) < 10 })
        if (trees < 3) continue
        const across = atan2(-(pts[i + 1].x - pts[i - 1].x), -(pts[i + 1].z - pts[i - 1].z))
        for (let t = 0; t < 8; t++) {
          const shape = hash(p.x, p.z, 96) < .5 ? 0 : 1, size = .8 + .4 * hash(p.x, p.z, 97), turn = across + (t % 2 ? -1 : 1) * .12 * ceil(t / 2) + (t > 3 ? PI : 0)
          if (logShapes[shape].length * size < 2 * p.w + 3) break
          const found = log(p.x, p.z, turn, shape, size, (a, b) => hypot(a - p.x, b - p.z) < p.w + 1.7)
          if (!found) continue
          found.bridge = true
          const k = key(floor(p.x / cell), floor(p.z / cell))
          bridges.set(k, [...bridges.get(k) ?? [], found])
          next = 90 + 110 * hash(p.x, p.z, 98)
          break
        }
      }
    }
  }
  overStreams()

  const each = (x, z, r, visit) => {
    // A long trunk reaches out into the corners around its own.
    for (let i = floor((x - r - 6) / cell); i <= floor((x + r + 6) / cell); i++) for (let j = floor((z - r - 6) / cell); j <= floor((z + r + 6) / cell); j++)
      for (const p of corner(i, j)) if (hypot(p.x - x, p.z - z) < p.reach + r) visit(p)
  }
  // The top of one thing at a spot, if it reaches there.
  function top(p, x, z) {
    const u = x - p.x, v = z - p.z
    if (p.kind === 'log') {
      const t = (u * p.dx + v * p.dz) / p.length + .5, a = u * p.dz - v * p.dx
      if (t < 0 || t > 1) return -Infinity
      // A boot rests on a little more than the very top of the bark.
      const r = p.foot + (p.tip - p.foot) * t, wide = r + .08
      return abs(a) < wide ? p.from + (p.to - p.from) * t + r * sqrt(1 - (a / wide) ** 2) : -Infinity
    }
    if (p.kind === 'boulder') {
      const c = cos(p.yaw), s = sin(p.yaw), h = boulderTop(p.shape, (u * c - v * s) / p.size, (u * s + v * c) / p.depth)
      return p.y + p.height * h
    }
    if (p.kind === 'stump') return hypot(u, v) < p.radius + .06 ? p.y + p.height : -Infinity
    return -Infinity
  }
  return {
    each,
    near(x, z, r) {
      const list = []
      each(x, z, r, p => list.push(p))
      return list
    },
    level(x, z, ground) {
      each(x, z, 0, p => { ground = max(ground, top(p, x, z)) })
      return ground
    },
    // Whether something lies within a gap of the spot, so that nothing grows through it.
    covers(x, z, gap = 0) {
      let hit = false
      each(x, z, gap, p => {
        if (hit) return
        if (p.kind !== 'log') hit = hypot(p.x - x, p.z - z) < p.reach + gap
        else {
          const u = x - p.x, v = z - p.z, along = u * p.dx + v * p.dz
          hit = hypot(max(0, abs(along) - p.length / 2), u * p.dz - v * p.dx) < p.foot + gap || p.solid.some(([a, b, r]) => hypot(a - x, b - z) < r + gap)
        }
      })
      return hit
    },
    solid(x, z, visit) {
      each(x, z, .5, p => { for (const [a, b, r] of p.solid) visit(a, b, r, p.y + p.height) })
    },
    // What is underfoot, for the sound of a step.
    beneath(x, z, ground) {
      let kind
      each(x, z, 0, p => { if (top(p, x, z) > ground + .04) kind = p.kind === 'boulder' ? 'stone' : 'wood' })
      return kind
    },
    // Places to sit, along the thick part of a trunk and on a stump or a boulder that is low and flat enough.
    seats(x, z) {
      const rows = []
      each(x, z, 2, p => {
        if (p.kind === 'log') {
          const t = p.solid.length ? .38 : .28, r = p.foot + (p.tip - p.foot) * t, a = p.x + p.dx * p.length * (t - .5), b = p.z + p.dz * p.length * (t - .5), y = p.from + (p.to - p.from) * t + r
          if (y - soil(a, b) > .22 && y - soil(a, b) < .8) rows.push({ x: a, z: b, y, a: atan2(p.dz, p.dx), width: .36 * p.length, slope: (p.to - p.from) / p.length, edge: .02 })
        } else if (p.kind === 'stump') rows.push({ x: p.x, z: p.z, y: p.y + p.height, a: p.yaw, width: .68, edge: .02 })
        else if (p.kind === 'boulder' && p.height > .3 && p.height < .72) rows.push({ x: p.x, z: p.z, y: top(p, p.x, p.z), a: p.yaw, width: .7 + .5 * p.size, edge: .5 * p.depth })
      })
      // Looking a little down, at the forest floor ahead.
      return rows.map(row => ({ ...row, pitch: -.05 }))
    },
  }
}

// A trunk that stands is about a hundredth of its height across at the shoulder.
export const trunkRadius = tall => .012 * tall + .19
