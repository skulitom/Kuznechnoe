import { balloons } from './presents.js'
import { rodId } from './fishPlan.js'
import { isPaper } from './paperPlan.js'
import sizes from './thingSizes.js'

// Whatever lies about is solid: things come to rest on each other, a pile stops whoever walks into
// it, and feet stand on it. Each thing is a box as big as its model, turned the way it lies.
const { abs, cos, sin, hypot, max, min, floor } = Math
const none = -Infinity

const known = new Map(sizes.trim().split('\n').flatMap(line => {
  const [h, l, w, ...ids] = line.split(' '), size = { high: h / 1000, u: l / 2000, v: w / 2000 }
  return ids.map(k => [k, size])
}))
// Berries are too small to measure. `u` is half the length and `v` half the width.
const least = .02
export function sizeOf(k, r, n, winter = false) {
  let variant
  if (winter && k === rodId) variant = known.get(k + '/winter')
  else if (n > 1) variant = known.get(`${k}*${n}`)
  else if (r === 0 || r > 1) variant = known.get(`${k}/${r}`)
  const { high = 0, u = 0, v = 0 } = variant ?? known.get(isPaper(k) ? 'paperBall' : k) ?? {}
  return { high: high || least, u: max(least, u), v: max(least, v) }
}
// Nothing stays on top of these.
const round = new Set(['myach', 'snowball', 'nevalyashka', 'yula', 'burs', ...Object.keys(balloons)])

// How far a point is from the box, seen from above, and how far inside it.
function away(b, x, z) {
  const dx = x - b.x, dz = z - b.z, u = abs(dx * b.s + dz * b.c) - b.u, v = abs(dx * b.c - dz * b.s) - b.v
  return u > 0 || v > 0 ? hypot(max(u, 0), max(v, 0)) : max(u, v)
}
// The point of the box next to a place beside it.
function edge(b, x, z) {
  const dx = x - b.x, dz = z - b.z, u = max(-b.u, min(b.u, dx * b.s + dz * b.c)), v = max(-b.v, min(b.v, dx * b.c - dz * b.s))
  return { x: b.x + u * b.s + v * b.c, z: b.z + u * b.c - v * b.s }
}
const minOverlap = .004
const half = (o, x, z) => o.u * abs(x * o.s + z * o.c) + o.v * abs(x * o.c - z * o.s)
// The shortest way out of `b` for the box `a`, if they overlap by more than a hair.
function out(a, b) {
  let best = Infinity, nx = 0, nz = 0
  for (const [x, z] of [[a.s, a.c], [a.c, -a.s], [b.s, b.c], [b.c, -b.s]]) {
    const off = (a.x - b.x) * x + (a.z - b.z) * z, far = half(a, x, z) + half(b, x, z) - abs(off)
    if (far < minOverlap) return
    if (far >= best) continue
    best = far
    nx = off < 0 ? -x : x
    nz = off < 0 ? -z : z
  }
  return { nx, nz, far: best }
}
export { away as boxGap, edge as boxEdge, out as boxOverlap }

// A sliding box sweeps a convex footprint. Its projection grows by the
// projected travel, and the two new edges run parallel to that travel.
// Check both paths independently of how fast each player sees them move.
export function pathsOverlap(a, toA, b, toB = b) {
  const ax = (toA.x - a.x) / 2, az = (toA.z - a.z) / 2
  const bx = (toB.x - b.x) / 2, bz = (toB.z - b.z) / 2
  const dx = a.x - b.x + ax - bx, dz = a.z - b.z + az - bz
  function crosses(x, z) {
    const travel = abs(ax * x + az * z) + abs(bx * x + bz * z)
    return half(a, x, z) + half(b, x, z) + travel - abs(dx * x + dz * z) >= minOverlap
  }
  function across(x, z) {
    const length = hypot(x, z)
    return !length || crosses(z / length, -x / length)
  }
  return crosses(a.s, a.c) && crosses(a.c, -a.s) && crosses(b.s, b.c) && crosses(b.c, -b.s) &&
    across(ax, az) && across(bx, bz)
}

// Heights come in whole millimetres and places in centimetres. What lies on a car or a cushion can
// be a little lower than its highest place.
const hair = .006, brim = .012
// A shove can move a sled's middle past the edge of a crate. A throw
// wedged against a wall can also come to rest on just one end.
const over = (b, at) => away(b, at.x, at.z) < brim || (b.solid || b.of) && at.of && out(at, b)
function otherRod(b) {
  const { high, u, v } = sizeOf(rodId, 1, 1, b.u === known.get(rodId).u)
  return { ...b, top: b.y + high, u, v }
}
// Saves made before portion sizes used the last slice for every loaf.
// Recognise that exact height and footprint when its support moves.
function oldSupport(b, at) {
  // A winter save opened after the thaw may have no ice rod collider yet.
  if (b.k === rodId && b.of?.w) {
    const old = otherRod(b)
    return abs(at.y - old.top) < .0005 && over(old, at)
  }
  if (!(b.of?.r > 1)) return false
  const size = sizeOf(b.k)
  return abs(at.y - b.y - size.high) < .0005 && over({ ...b, ...size }, at)
}
const on = (b, at) => b.base ? at.y > b.y + .08 && at.y < b.top + .06 && over(b, at) :
  abs(at.y - b.top) < hair && over(b, at) || oldSupport(b, at)
const cell = v => floor(v / 1.5), key = (i, j) => i * 65536 + j

export function solidThings(pose = (k, at) => at, measure = sizeOf) {
  // Every box is kept in all the squares where somebody could touch it.
  const boxes = new Map(), squares = new Map(), margin = .6
  let changes = 0
  function each(b, see) {
    const r = hypot(b.u, b.v) + margin
    for (let i = cell(b.x - r); i <= cell(b.x + r); i++) for (let j = cell(b.z - r); j <= cell(b.z + r); j++) see(key(i, j))
  }
  function add(id, b) {
    remove(id)
    b.id = id
    if (b.of) b.support = support(b)
    boxes.set(id, b)
    changes++
    each(b, k => {
      const square = squares.get(k)
      if (square) {
        square.boxes.push(b)
        square.version = changes
      } else squares.set(k, { boxes: [b], version: changes })
    })
  }
  function remove(id) {
    const b = boxes.get(id)
    if (!b) return
    boxes.delete(id)
    changes++
    each(b, k => {
      const square = squares.get(k)
      if (square.boxes.length === 1) squares.delete(k)
      else {
        square.boxes = square.boxes.filter(o => o !== b)
        square.version = changes
      }
    })
    return b
  }
  const squareAt = (x, z) => squares.get(key(cell(x), cell(z)))
  const near = (x, z) => squareAt(x, z)?.boxes ?? []
  function box(k, { x, y, z, a = 0, r, n }) {
    const { high, u, v } = measure(k, r, n)
    return { x, y, z, top: y + high, u, v, s: sin(a), c: cos(a), a, round: round.has(k), k }
  }
  // Where a thing of the kind `k` comes to lie, once it is over `at` with its underside at `at.y`:
  // on top of what is under its middle, and otherwise beside it. `level(x, z)` is the height of the
  // floor there, so that nothing is pushed into a wall, and nothing further down than `drop`.
  function rest(k, at, level = () => at.y, drop = .05) {
    // Test the stored footprint, but keep the flight endpoint until it
    // actually slides. Rounding alone shouldn't add a little hop.
    let spot = at
    const b = box(k, { ...at, ...pose(k, at) }), high = b.top - b.y, pushed = new Set()
    // At most six sideways steps. Between them every step clears at least
    // one more box, even if the pile is taller than a dozen things.
    for (;;) {
      let met, way
      for (const o of near(b.x, b.z)) {
        // Even the last four millimetres of a sweet can support something.
        if (o.base || b.y >= o.top - .0005 || b.top <= o.y + .0005) continue
        const off = out(b, o)
        if (off && !(off.far <= way?.far)) [met, way] = [o, off]
      }
      if (!met) break
      if ((met.round || away(met, b.x, b.z) > 0) && pushed.size < 6 && !pushed.has(met)) {
        // It slides off to the side, unless there is something else there.
        pushed.add(met)
        // Carry the unrounded position between slides. Check the footprint
        // where it will be saved, including a small change of support height.
        const point = { x: spot.x + way.nx * (way.far + .005), z: spot.z + way.nz * (way.far + .005), a: b.a }
        const next = pose(k, point)
        const low = level(next.x, next.z)
        if (low < b.y + .05 && low > b.y - drop) {
          b.y = low
          b.top = b.y + high
          spot = point
          b.x = next.x
          b.z = next.z
          continue
        }
      }
      b.y = met.top
      b.top = met.top + high
    }
    return { x: spot.x, y: b.y, z: spot.z }
  }

  // Whether it lies still, in the way of a walker.
  const lies = b => !b.base && !(b.of && (b.of.age < b.of.time || b.of.asked && b.of.age - b.of.asked < 2)), lift = b => b.of?.lift ?? 0
  const support = b => lies(b) ? b.top + lift(b) : none
  return {
    box, add, remove, rest, get: id => boxes.get(id), has: id => boxes.has(id), ids: () => boxes.keys(), get changes() { return changes },
    // Include every box whose edge can reach the feet, even across a cell boundary.
    changesAt(x, z) {
      const square = squareAt(x, z)
      if (!square) return
      // A throw is indexed before landing. Settling onto the snow and a failed
      // catch can also change what carries the feet without replacing the box.
      for (const b of square.boxes) if (b.of) {
        const top = support(b)
        if (top === b.support) continue
        b.support = top
        changes++
        each(b, k => { squares.get(k).version = changes })
      }
      return square.version
    },
    // The highest thing over a point that is not above `below`, for something small that falls on it.
    top(x, z, below) {
      let y = none
      for (const b of near(x, z)) if (!b.base && !b.round && b.top <= below && b.top > y && away(b, x, z) <= 0) y = b.top
      return y
    },
    // A large object being pushed must clear even a small item between its corners.
    obstructs(b) {
      for (const o of boxes.values()) {
        if (o.id === b.id || abs(o.x - b.x) > b.u + b.v + o.u + o.v || abs(o.z - b.z) > b.u + b.v + o.u + o.v) continue
        if ((o.base || lies(o)) && o.y + lift(o) < b.top - .01 && o.top + lift(o) > b.y + .01 && out(b, o)) return true
      }
      return false
    },
    // Whether a point is inside something.
    inside: (x, y, z) => near(x, z).some(b => !b.base && y > b.y && y < b.top - .02 && away(b, x, z) < .03),
    // The one that a thing lies on.
    under(at) {
      const item = at.k ? { ...box(at.k, at), of: at } : at
      // Several very thin layers can be within a hair. Follow the one
      // just below, never the thing itself or one higher up the pile.
      let best
      for (const b of near(at.x, at.z)) if (!b.base && b.y < at.y && on(b, item) &&
        (!best || abs(at.y - b.top) < abs(at.y - best.top))) best = b
      return best
    },
    // The same for something that stands on the drawn ground, such as the cassette player.
    carrier: ({ x, y, z }) => near(x, z).find(b => !b.base && b.id !== 'deck' && abs(b.top + lift(b) - y) < .05 && away(b, x, z) < brim),
    // What the eyes meet first, and where.
    seen(x, y, z, dx, dy, dz, far) {
      let best
      for (let d = 0; d < far; d += .5) for (const b of near(x + dx * d, z + dz * d)) {
        const t = lies(b) && b !== best?.box && through(b, x, y - lift(b), z, dx, dy, dz)
        if (t?.distance < (best?.distance ?? far)) best = { ...t, box: b }
      }
      return best
    },

    // ---- For whoever walks ----
    // What carries a foot, at most as high as `below`. Its edge does as well.
    footing(x, z, below) {
      let y = none
      for (const b of near(x, z)) {
        const top = support(b)
        if (top > y && top <= below && away(b, x, z) < .11) y = top
      }
      return y
    },
    // Whether a body `wide` across from its middle meets anything between two heights. Whoever stands
    // too close already can still get away.
    blocks: (x, z, low, high, wide, sx, sz) => near(x, z).some(b => lies(b) && b.top + lift(b) > low && b.y + lift(b) < high && away(b, x, z) < wide && away(b, x, z) <= away(b, sx, sz)),
    // The nearest point of all that is in the way there, for `see(x, z, box)`.
    beside(x, z, low, high, see) {
      for (const b of near(x, z)) if (lies(b) && b.top + lift(b) > low && b.y + lift(b) < high) {
        const p = edge(b, x, z)
        see(p.x, p.z, b)
      }
    },

    // ---- When something is taken away ----
    // Saves don't record the length of the rod. Look for the old pile
    // above or below it, or an item newly caught under one of its ends.
    savedRod(id) {
      const b = boxes.get(id), old = otherRod(b)
      for (const o of near(b.x, b.z)) if (o !== b && o.of && (
        abs(o.y - old.top) < .0005 && over(old, o) ||
        abs(o.top - b.y) < .0005 && over(o, old) && !over(o, b) ||
        o.top > b.y + .0005 && o.y < b.top - .0005 && out(b, o)
      )) return old
    },
    // Friends can take several things out of one pile between steps. Work upwards
    // through the old pile, including the missing boxes, so each thing falls once.
    falling(gone, floor, afloat) {
      // A rod that changes length or a floating item caught in ice is
      // still here. Its new shape may lose support or reach another pile.
      let previous
      for (const old of gone) if (old.of && boxes.get(old.id)?.of === old.of) {
        previous ??= new Map()
        previous.set(boxes.get(old.id), old)
      }
      // Normally the car or log moves without anything on top.
      if (!previous && gone.length === 1) {
        let loaded = false
        for (const b of boxes.values()) if (b.of && on(gone[0], b)) { loaded = true; break }
        if (!loaded) return []
      }
      const pile = gone.slice(), gaps = [], moved = new Map(), floors = new Map()
      // A pickup can uncover an item just a millimetre lower. Keep the
      // wider tolerance for small adjustments of a moving prop.
      const change = gone.some(b => b.of) ? .0005 : .003
      // A loaf on the end of a sled may miss the narrow stack beneath
      // the sled. Follow that stack to its floor, which could be a table.
      // Each falling item will then stop on the supports it actually spans.
      function below(b) {
        if (floors.has(b)) return floors.get(b)
        let y = b.y
        // Another player may have taken the bottom layer in the same step.
        for (const layer of [near(b.x, b.z), gone]) for (const o of layer) if (o.y < b.y && on(o, b)) {
          if (o.solid) y = min(y, floor?.(b.x, b.z) ?? y)
          else if (o.of) y = min(y, below(o))
        }
        floors.set(b, y)
        return y
      }
      for (const b of boxes.values()) if (b.of && b.id >= 0) pile.push(b)
      const placed = previous && new Set()
      pile.sort((a, b) => a.y - b.y || (previous ? previous.has(b) - previous.has(a) : 0))
      for (const b of pile) {
        const { x, y: from, z, id } = b
        const item = boxes.get(id) === b && b.of
        let y = item ? Infinity : b.of ? below(b) : b.low ?? from, sliding = false
        for (const { under, low } of gaps) if (under.y < from && on(under, b)) {
          if (!under.solid) {
            // A gap can lower a neighbour. Only actual contact with
            // the new shape below can raise it.
            y = min(y, low, under.y)
            sliding ||= moved.get(under.id)?.sliding
            continue
          }
          const next = boxes.get(under.id), stays = item && next && over(next, b)
          sliding ||= stays && next.sliding
          // A shove can go uphill too. On a slope the ground beneath the
          // pile needn't be at the same height as the ground under the crate.
          y = min(y, stays ? next.top : floor?.(x, z) ?? low)
        }
        if (item) {
          if (previous) {
            const old = previous.get(b)
            if (old) y = min(y, below(old))
            // Settle from the bottom up, including neighbours on the
            // same level newly covered by the changed shape.
            for (const o of near(x, z)) if (placed.has(o) && (old || previous.has(o) || moved.has(o.id)) && out(o, b)) {
              const top = moved.get(o.id)?.top ?? o.top
              if (top > from || y !== Infinity) y = max(y === Infinity ? from : y, top)
            }
            placed.add(b)
          }
          if (y === Infinity) continue
          // Old measurements can explain the starting height. Only the
          // current footprint can support the item at its new height.
          for (const o of near(x, z)) if (!o.base && o.y < from && (o.top < from + hair || oldSupport(o, b)) && over(o, b)) {
            y = max(y, moved.get(o.id)?.top ?? o.top)
          }
          if (!sliding && b.startY === undefined && abs(from - y) < change) continue
          // An item landing in water cannot hold up the next one.
          const floats = !sliding && afloat?.(x, y, z)
          moved.set(id, { id, item, from, y, top: floats ? y : y + b.top - from, sliding, floats })
        }
        gaps.push({ under: b, low: y })
      }
      // Keep both the pile and its colliders at the current height, even if a
      // friend picks something up between frames. Send just the final change.
      const settled = []
      for (const move of moved.values()) {
        const b = boxes.get(move.id)
        if (move.sliding) b.startY ??= move.from
        else if (b.startY === undefined || abs(b.startY - move.y) >= .003) {
          settled.push(move)
          continue
        } else {
          move.y = b.startY
          delete b.startY
        }
        b.top += move.y - b.y
        b.y = move.item.y = move.y
      }
      return settled
    },
  }
}

// Where a line enters a box.
function through(b, x, y, z, dx, dy, dz) {
  const px = x - b.x, pz = z - b.z
  let from = 0, to = Infinity, ny = 0
  // At least as big as a finger, or nobody could point at it.
  for (const [p, d, low, high, up] of [[px * b.s + pz * b.c, dx * b.s + dz * b.c, -max(.035, b.u), max(.035, b.u)], [px * b.c - pz * b.s, dx * b.c - dz * b.s, -max(.035, b.v), max(.035, b.v)], [y, dy, b.y, max(b.top, b.y + .03), true]]) {
    if (abs(d) < 1e-9) {
      if (p < low || p > high) return
      continue
    }
    const a = ((d > 0 ? low : high) - p) / d, e = ((d > 0 ? high : low) - p) / d
    if (a > from) {
      from = a
      ny = up ? d > 0 ? -1 : 1 : 0
    }
    to = min(to, e)
  }
  return from > 0 && from <= to ? { distance: from, ny } : undefined
}

// Everything that can be moved, for whoever walks there. The parts come as functions, because some of
// them begin later than the walk.
export function movables({ s, lying, heavy, fort, snowmen }) {
  let ticks = 0, was = false, last
  return {
    loads: !!heavy,
    loadAt: (x, z, low, high, wide) => heavy?.()?.loads?.blocks(x, z, low, high, wide),
    // Changes when the feet have to look again at what carries them.
    get changes() {
      const ball = snowmen()?.footing(s.x, s.z, Infinity) > none
      // A distant pickup or a passing car in another street leaves the ground here alone.
      const now = lying()?.changesAt(s.x, s.z)
      if (ball || was || last !== now) ticks++
      last = now
      was = ball
      return ticks
    },
    footing: (x, z, below) => max(lying()?.footing(x, z, below) ?? none, snowmen()?.footing(x, z, below) ?? none),
    // `low` is what the feet get over.
    stops(x, z, low, wide) {
      const high = low + 1.4 - (s.crouch || 0)
      return !!lying()?.blocks(x, z, low, high, wide, s.x, s.z) || !!heavy?.()?.loads?.incoming?.(x, z, low, high, wide) ||
        !!snowmen()?.blocks(x, z, low) || !!fort()?.blocks(x, z) && !fort().blocks(s.x, s.z)
    },
    beside: (x, z, low, see) => lying()?.beside(x, z, low, low + 1.4 - (s.crouch || 0), see),
    inside: (x, y, z) => !!lying()?.inside(x, y, z),
    car: (x, z) => heavy()?.outline(x, z),
  }
}
