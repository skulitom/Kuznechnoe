// Behind each line between two squares of 16 m the walker needs what stands a little farther on. It is worked out
// while he is still on his way to that line, for a part of a millisecond in each frame.
import { plotGap, plotKey, plotOf } from './fieldPlan.js'

const { abs, floor, sign } = Math
const offsets = [0, -8, 8, -16, 16, -24, 24, -32, 32, -40, 40, -48, 48, -56, 56]

// One unit at a time, including any unfinished work in the middle of a square.
function* prepare(square, key) {
  for (const job of square(key)) {
    while (job() === false) yield
    yield
  }
}

// `find` looks round for what grows at a place, and `square` gives the jobs for one square, by its number. A job
// that answers `false` has not finished yet.
export function stepAhead(find, square, budget = .6, clock = () => performance.now()) {
  const jobs = [], places = [], progress = new Uint8Array(9)
  let lastX, lastZ, bound, step, heading, cursor = 0, incoming = new Map()
  function plan(x, z, dx, dz, radius) {
    const a = floor(x / 16), b = floor(z / 16)
    // How many frames are left until the next line on either axis.
    const wait = (v, d, i) => d ? (d > 0 ? 16 * (i + 1) - v : v - 16 * i) / abs(d) : Infinity
    const tx = wait(x, dx, a), tz = wait(z, dz, b)
    // If we will cross within four metres of a corner, prepare both strips
    // and their shared corner. A turn can change which line we reach first.
    const corner = abs(tx - tz) * Math.max(abs(dx), abs(dz)) < 4
    const i = tx < tz || corner ? sign(dx) : 0, j = tz < tx || corner ? sign(dz) : 0
    const next = `${a} ${b} ${i} ${j} ${radius}`
    if (next !== bound) {
      bound = next
      // Keep unfinished and finished work only across overlapping strips.
      const previous = incoming
      incoming = new Map()
      jobs.length = 0
      function add(u, v) {
        const key = plotKey(u, v), steps = previous.get(key) ?? prepare(square, key)
        incoming.set(key, steps)
        jobs.push(steps)
      }
      // Start in the middle of the strip just beyond the visible patches.
      const u = a + (radius + 1) * i, v = b + (radius + 1) * j
      for (let k = 0; k <= radius; k++) {
        if (i) add(u, b - k)
        if (j) add(a - k, v)
        if (k && i) add(u, b + k)
        if (k && j) add(a + k, v)
      }
      if (i && j) add(u, v)
    }
    // A turn can put the next search strip on the opposite side even
    // before we leave this eight-metre square.
    const u = abs(dx) > .3 * abs(dz) ? sign(dx) : 0, v = abs(dz) > .3 * abs(dx) ? sign(dz) : 0
    const here = plotKey(floor(x / 8), floor(z / 8)), way = 3 * (u + 1) + (v + 1)
    if (here === step && way === heading) return
    // Resume a strip after a second reversal instead of starting it over.
    if (here === step) progress[heading] = cursor
    else progress.fill(0)
    step = here
    heading = way
    cursor = progress[way]
    places.length = 0
    // Start straight ahead, beyond the 46 m that are searched every 8 m.
    for (const k of offsets) {
      if (u) places.push(x + 56 * u, z + k)
      if (v && (!u || k !== 56 * u)) places.push(x + k, z + 56 * v)
    }
  }
  return ({ x, z }, radius = 3, around) => {
    // Let the first view use the prepared destination before looking farther out.
    const first = lastX === undefined, dx = x - lastX, dz = z - lastZ
    lastX = x
    lastZ = z
    if (first) return
    const far = abs(dx) + abs(dz)
    if (far >= 2) {
      jobs.length = places.length = cursor = 0
      incoming.clear()
      bound = step = undefined
      return
    }
    if (far > .004) plan(x, z, dx, dz, radius)
    const end = clock() + budget
    // The rest of the forest can use what is left of this frame's budget
    // once everything in the direction of travel has been prepared.
    while (cursor < places.length || jobs.length || around) {
      if (cursor < places.length) {
        find(places[cursor], places[cursor + 1])
        cursor += 2
      } else if (jobs.length) {
        if (jobs[0].next().done) jobs.shift()
      } else if (around(x, z, radius + 1)) break
      if (clock() >= end) break
    }
  }
}

// The same plot can surround several doors. Measure it from the closest one.
function nearby(centres, radius) {
  const plots = new Map()
  for (const { x, z } of centres) {
    const [a, b] = plotOf(x, z)
    for (let i = a - radius; i <= a + radius; i++) for (let j = b - radius; j <= b + radius; j++) {
      const key = plotKey(i, j), gap = plotGap(i, j, x, z)
      if (!plots.has(key) || gap < plots.get(key)[2]) plots.set(key, [i, j, gap])
    }
  }
  return [...plots.values()].sort((a, b) => a[2] - b[2])
}

// The first walking frame asks for every patch of ground around the camera.
// Do the nearest ones first while the player looks at a place or picks a start.
export function walkGround(plan, radius, schedule, plants = () => []) {
  let destination, busy = false
  function* grow(start, wanted = () => true) {
    for (const [i, j] of nearby([start], radius)) {
      // Finish a started plot so that the plan can discard its generator.
      if (!wanted()) return
      while (!plan.further(i, j)) yield
      yield
      if (!wanted()) return
      for (const _ of prepare(plants, plotKey(i, j))) {
        yield
        if (!wanted()) return
      }
    }
  }
  // A direct jump leaves no time for the usual approach on foot. During
  // loading, use spare time for the entrances, then the map destinations.
  // Finish the opening view first. The wood holds only one view of
  // tentative plots. Leave the herbs separate until a visit as usual,
  // and keep well within the field plan's 900 cached squares.
  function* streets(start, wood, doors, stops, limit = 512) {
    const seen = new Set()
    for (const [places, reach] of [[[start], radius], [doors, 2], [stops, 1]]) {
      for (const [i, j] of nearby(places, reach)) {
        if (seen.size >= limit) return
        const key = plotKey(i, j)
        if (seen.has(key)) continue
        seen.add(key)
        while (!plan.further(i, j)) yield
        while (!wood.further(key)) yield
        wood.get(key)
        yield
      }
    }
  }
  function* work() {
    try {
      while (destination) {
        const next = destination
        yield* grow(next, () => next === destination)
        if (next === destination) break
      }
    } finally { busy = false }
  }
  function expect(x, z) {
    if (destination?.x === x && destination?.z === z) return
    destination = x == null ? null : { x, z }
    if (!destination || busy) return
    busy = true
    schedule(work())
  }
  return { grow, streets, expect, get destination() { return destination } }
}
