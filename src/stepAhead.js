// Behind each line between two squares of 16 m the walker needs what stands a little farther on. It is worked out
// while he is still on his way to that line, for a part of a millisecond in each frame.
import { plotGap, plotOf } from './fieldPlan.js'

const { abs, floor, sign } = Math

// `find` looks round for what grows at a place, and `square` gives the jobs for one square, by its number. A job
// that answers `false` has not finished yet.
export function stepAhead(find, square, budget = .6, clock = () => performance.now()) {
  const jobs = [], places = []
  let was, bound, step
  function plan(x, z, dx, dz) {
    const a = floor(x / 16), b = floor(z / 16)
    // How many frames are left until the next line on either axis.
    const wait = (v, d, i) => d ? (d > 0 ? 16 * (i + 1) - v : v - 16 * i) / abs(d) : Infinity
    const first = wait(x, dx, a) < wait(z, dz, b), i = first ? sign(dx) : 0, j = first ? 0 : sign(dz), next = `${a} ${b} ${i} ${j}`
    if (next !== bound) {
      bound = next
      jobs.length = 0
      // The plants are asked for four squares away, on either side of the way as far as they can be seen.
      for (let k = -3; k <= 3; k++) jobs.push(...square(1000 * (a + (i ? 4 * i : k)) + b + (j ? 4 * j : k)))
    }
    const here = `${floor(x / 8)} ${floor(z / 8)}`
    if (here === step) return
    step = here
    // Beyond the 46 m that are searched every 8 m, in front of a walker who may also go slantwise.
    const u = abs(dx) > .3 * abs(dz) ? sign(dx) : 0, v = abs(dz) > .3 * abs(dx) ? sign(dz) : 0
    for (let k = -56; k <= 56; k += 8) {
      if (u) places.push([x + 56 * u, z + k])
      if (v) places.push([x + k, z + 56 * v])
    }
  }
  return ({ x, z }) => {
    const dx = x - (was?.x ?? x), dz = z - (was?.z ?? z), far = abs(dx) + abs(dz)
    was = { x, z }
    // Not while standing, and not after a jump to another place.
    if (far > .004 && far < 2) plan(x, z, dx, dz)
    const end = clock() + budget
    while (places.length || jobs.length) {
      if (places.length) find(...places.shift())
      else if (jobs[0]() !== false) jobs.shift()
      if (clock() >= end) break
    }
  }
}

// The first walking frame asks for every patch of ground around the camera.
// Do the nearest ones first while the player looks at a place or picks a start.
export function walkGround(plan, radius, schedule) {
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
