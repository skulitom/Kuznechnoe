// Behind each line between two squares of 16 m the walker needs what stands a little farther on. It is worked out
// while he is still on his way to that line, for a part of a millisecond in each frame.
import { plotGap, plotKey, plotOf } from './fieldPlan.js'

const { abs, floor, sign } = Math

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
  const jobs = [], places = []
  let was, bound, step, incoming = new Map()
  function plan(x, z, dx, dz) {
    const a = floor(x / 16), b = floor(z / 16)
    // How many frames are left until the next line on either axis.
    const wait = (v, d, i) => d ? (d > 0 ? 16 * (i + 1) - v : v - 16 * i) / abs(d) : Infinity
    const tx = wait(x, dx, a), tz = wait(z, dz, b)
    // If we will cross within four metres of a corner, prepare both strips
    // and their shared corner. A turn can change which line we reach first.
    const corner = abs(tx - tz) * Math.max(abs(dx), abs(dz)) < 4
    const i = tx < tz || corner ? sign(dx) : 0, j = tz < tx || corner ? sign(dz) : 0
    const next = `${a} ${b} ${i} ${j}`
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
      for (const k of [0, -1, 1, -2, 2, -3, 3]) {
        if (i) add(a + 4 * i, b + k)
        if (j) add(a + k, b + 4 * j)
      }
      if (i && j) add(a + 4 * i, b + 4 * j)
    }
    const here = `${floor(x / 8)} ${floor(z / 8)}`
    if (here === step) return
    step = here
    places.length = 0
    // Beyond the 46 m that are searched every 8 m, in front of a walker who may also go slantwise.
    const u = abs(dx) > .3 * abs(dz) ? sign(dx) : 0, v = abs(dz) > .3 * abs(dx) ? sign(dz) : 0
    for (let k = -56; k <= 56; k += 8) {
      if (u) places.push([x + 56 * u, z + k])
      if (v && (!u || k !== 56 * u)) places.push([x + k, z + 56 * v])
    }
  }
  return ({ x, z }) => {
    const dx = x - (was?.x ?? x), dz = z - (was?.z ?? z), far = abs(dx) + abs(dz)
    was = { x, z }
    // Not while standing, and not after a jump to another place.
    if (far >= 2) {
      jobs.length = places.length = 0
      incoming.clear()
      bound = step = undefined
      return
    }
    if (far > .004) plan(x, z, dx, dz)
    const end = clock() + budget
    while (places.length || jobs.length) {
      if (places.length) find(...places.shift())
      else if (jobs[0].next().done) jobs.shift()
      if (clock() >= end) break
    }
  }
}

// The first walking frame asks for every patch of ground around the camera.
// Do the nearest ones first while the player looks at a place or picks a start.
export function walkGround(plan, radius, schedule, plants = () => []) {
  let destination, busy = false
  function* grow({ x, z }, wanted = () => true) {
    const [a, b] = plotOf(x, z), plots = []
    for (let i = a - radius; i <= a + radius; i++) for (let j = b - radius; j <= b + radius; j++)
      plots.push([i, j, plotGap(i, j, x, z)])
    plots.sort((a, b) => a[2] - b[2])
    for (const [i, j] of plots) {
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
  return { grow, expect, get destination() { return destination } }
}
