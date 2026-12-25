// Long grass and wild flowers on the open ground that the plans of the streets
// leave bare: the big meadows in the south-west, clearings and the strips
// beside the railway. The map tells where that is, each tuft is made up.
import { hash } from './fallenSticks.js'
import { drift } from './woodPlants.js'
import { kinds } from './wildPlants.js'
import { treeKinds } from './treeKinds.js'

const { abs, ceil, cos, floor, fround, max, min, sin, sqrt, PI } = Math
export const side = 16, tuftsPerPlot = 2000
const reach = 2800, cell = 4, across = 2 * reach / cell

// What the map says of every four metres. Where areas overlap, the higher kind counts.
export function landCover(areas) {
  const cover = new Uint8Array(across * across)
  // Where the edge of an area crosses each row, going round it once.
  const rows = Array.from({ length: across }, () => [])
  for (const [kind, ring] of areas) {
    let first = across, last = -1
    for (let n = 0; n < ring.length; n++) {
      const [a, b] = ring[n], [c, d] = ring[(n || ring.length) - 1]
      for (let j = max(0, floor((min(b, d) + reach) / cell - .5)); j < across; j++) {
        const z = (j + .5) * cell - reach
        if (z >= b && z >= d) break
        if (b > z === d > z) continue
        rows[j].push(a + (z - b) * (c - a) / (d - b))
        first = min(first, j)
        last = max(last, j)
      }
    }
    for (let j = first; j <= last; j++) {
      const cuts = rows[j].sort((a, b) => a - b)
      for (let k = 0; k + 1 < cuts.length; k += 2)
        for (let i = max(0, ceil((cuts[k] + reach) / cell - .5)); i < min(across, (cuts[k + 1] + reach) / cell - .5); i++)
          cover[j * across + i] = max(cover[j * across + i], kind)
      cuts.length = 0
    }
  }
  return (x, z) => {
    const i = floor((x + reach) / cell), j = floor((z + reach) / cell)
    return i < 0 || j < 0 || i >= across || j >= across ? 0 : cover[j * across + i]
  }
}

// How far the nearest house is, up to `most` metres.
export function houseDistance(buildings, most = 48) {
  const span = 8, wide = 2 * reach / span, near = new Uint8Array(wide * wide).fill(most)
  for (const [, ring] of buildings) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), west = min(...xs), east = max(...xs), north = min(...zs), south = max(...zs)
    for (let i = max(0, floor((west - most + reach) / span)); i <= min(wide - 1, floor((east + most + reach) / span)); i++)
      for (let j = max(0, floor((north - most + reach) / span)); j <= min(wide - 1, floor((south + most + reach) / span)); j++) {
        const x = (i + .5) * span - reach, z = (j + .5) * span - reach, dx = max(0, west - x, x - east), dz = max(0, north - z, z - south)
        near[i * wide + j] = min(near[i * wide + j], sqrt(dx * dx + dz * dz))
      }
  }
  return (x, z) => near[min(wide - 1, max(0, floor((x + reach) / span))) * wide + min(wide - 1, max(0, floor((z + reach) / span)))]
}

// Eight metres by eight that somebody has already planted by hand.
export function planted(lists, least = 3) {
  const wide = 1024, count = new Uint8Array(wide * wide), key = (x, z) => (floor(x / 8) + wide / 2) * wide + floor(z / 8) + wide / 2
  for (const rows of lists) for (let i = 0; i < rows.length; i += 4) {
    const k = key(rows[i], rows[i + 2])
    if (count[k] < least) count[k]++
  }
  return (x, z) => count[key(x, z)] >= least
}

export const flowers = [
  'dandelion', 'buttercup', 'daisy', 'bellflower', 'lupin', 'knapweed', 'yarrow', 'tansy',
  'rosettes', 'hawkweed', 'bedstraw', 'whitestraw', 'stjohnswort', 'eyebright', 'zigzag', 'goldclover', 'trefoil', 'pink', 'hawkbit', 'scabious',
  'vetchling', 'vetch', 'cranesbill', 'avens',
  'toadflax', 'soapwort', 'pineapple', 'chamomile',
]
// How many are out in late May, July, early October and winter. Tansy keeps its brown heads all winter.
export const blooming = {
  dandelion: [1, 0, 0, 0], buttercup: [.45, 1, 0, 0], daisy: [0, 1, 0, 0], bellflower: [0, 1, .3, 0], lupin: [0, 1, 0, 0], knapweed: [0, 1, .2, 0], yarrow: [0, 1, .5, 0], tansy: [0, .55, 1, 1],
  rosettes: [1, 1, 1, 0], hawkweed: [0, .5, 0, 0], bedstraw: [0, 1, 0, 0], whitestraw: [0, 1, .15, 0], stjohnswort: [0, 1, .05, 0], eyebright: [0, .3, .05, 0],
  zigzag: [0, 1, 0, 0], goldclover: [0, 1, 0, 0], trefoil: [0, 1, 0, 0], pink: [0, 1, 0, 0], hawkbit: [0, .8, .3, 0], scabious: [0, 1, .05, 0],
  vetchling: [0, 1, 0, 0], vetch: [0, 1, 0, 0], cranesbill: [.25, .15, 0, 0], avens: [1, 0, 0, 0],
  toadflax: [0, .8, .25, 0], soapwort: [0, .9, .15, 0], pineapple: [0, 1, .4, 0], chamomile: [0, 1, .4, 0],
}
// From 0 to 1, in which order the flowers of a kind open and wither.
export function turnOf(x, z) {
  const t = (x * 7.13 + z * 3.71) % 1
  return t < 0 ? t + 1 : t
}
// How far the highest flower stands from the middle of its plant, in heights of the plant.
const reachOf = { dandelion: .2, buttercup: .1, daisy: .05, bellflower: .09, lupin: 0, knapweed: .06, yarrow: 0, tansy: 0, toadflax: .05, soapwort: .1, pineapple: .1, chamomile: .1 }
// Open flowers of one plot for the butterflies and the bees, with the same turning and
// swaying as in the plants' vertex shader. One in several is plenty.
export function openFlowers(rows, season, most = 110) {
  const open = [], every = ceil(rows.length / 5 / most)
  for (let k = 0; k < rows.length; k += 5 * every) {
    const x = rows[k], z = rows[k + 2], high = rows[k + 3], kind = flowers[rows[k + 4]]
    if (turnOf(x, z) >= blooming[kind][season]) continue
    const seed = fround(fround(x * fround(41.17)) + fround(z * fround(29.83))), turn = 2 * PI * (seed - floor(seed)), r = reachOf[kind] * high
    open.push({ kind, x: x + r * cos(turn) + .105 * high, y: rows[k + 1] + high + .006, z: z - r * sin(turn) + .0455 * high, rx: x, rz: z, sx: .3 * high, sz: .13 * high })
  }
  return open
}
// Metres across a patch, how much of the ground has any, how many to a square metre there, height.
const habits = {
  dandelion: [15, .55, 4, .15, .12], buttercup: [19, .4, 1.8, .36, .24], daisy: [23, .42, 3, .4, .26], bellflower: [11, .3, 1.3, .36, .22],
  lupin: [31, .16, 2.6, .62, .4], knapweed: [13, .26, 1.1, .4, .26], yarrow: [14, .3, 1.1, .36, .25], tansy: [21, .2, 1.3, .6, .38],
}
const grows = [.8, .45, .7, .75, 0, 0, 0, .6, 1, 0, 0, 0, 0]
const smooth = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// What `drift` gives for this size, to the last bit, but only for points of one plot. They
// share a few corners, so each corner is worked out once.
export function driftOver(x0, z0, size, k) {
  const west = floor(x0 / size), north = floor(z0 / size), deep = floor((z0 + side) / size) - north + 2
  const corners = new Float64Array((floor((x0 + side) / size) - west + 2) * deep)
  for (let c = 0; c < corners.length; c++) corners[c] = hash(west + floor(c / deep), north + c % deep, k)
  return (x, z) => {
    const u = x / size, v = z / size, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b)
    const at = (i - west) * deep + j - north
    const low = corners[at] * (1 - p) + corners[at + deep] * p, high = corners[at + 1] * (1 - p) + corners[at + deep + 1] * p
    return low * (1 - q) + high * q
  }
}

// `clear(x, z, r)` says where nothing is in the way. Every plot is worked out when
// somebody comes near, always with the same result. `edge(i, j)` works out what lines the roads
// and paths of a plot, in the same rows and also with pauses.
const noEdge = function* () { return { herbs: [], blooms: [] } }
export function fieldPlan({ kind, house, taken, woods, soil, clear, edge = noEdge }) {
  // From 0 where no wild grass grows to 1 in the middle of a meadow.
  function lush(x, z) {
    // The edges of the map's areas are straight. In the grass they wander.
    const u = x + 5 * (drift(x, z, 6, 31) - .5), v = z + 5 * (drift(x, z, 6, 32) - .5)
    let thick = grows[kind(u, v)]
    if (!thick || taken(x, z)) return 0
    thick *= smooth(20, 40, house(x, z))
    if (!thick) return 0
    let shade = 0
    woods.each(x, z, 5, (a, b) => { shade += max(0, 1 - ((a - x) ** 2 + (b - z) ** 2) / 25) })
    return thick * max(0, 1 - .75 * shade)
  }
  // Inside a wood a gap of a few metres between the trees is no meadow. How much grass there is
  // for the light that falls in, next to none between spruces, and how much of a meadow it is.
  function amongTrees(x, z) {
    let trees = 0, spruces = 0
    woods.each(x, z, 12, (a, b, tall, broad, n) => {
      if ((a - x) ** 2 + (b - z) ** 2 > 144) return
      trees++
      spruces += woods.kinds?.[n] === treeKinds.spruce
    })
    const wood = smooth(3, 9, trees)
    return [1 - wood * (.4 + .6 * spruces / max(1, trees)), 1 - wood]
  }
  const heights = (slow, quick) => (x, z) => .24 + .5 * slow(x, z) + .16 * quick(x, z)
  const tall = heights((x, z) => drift(x, z, 21, 33), (x, z) => drift(x, z, 5, 34))

  // Takes a few milliseconds, so it stops for breath after each fraction of one.
  function* grow(i, j) {
    const x0 = i * side, z0 = j * side, tufts = [], { herbs, blooms } = yield* edge(i, j)
    const rows = () => ({ tufts: new Float32Array(tufts), blooms: new Float32Array(blooms), herbs: new Float32Array(herbs) })
    // Work out the height and the density on a net two metres wide.
    const nodes = side / 2 + 1, height = new Float64Array(nodes * nodes), thick = new Float64Array(nodes * nodes), sunny = new Float64Array(nodes * nodes)
    let any = false
    for (let a = 0; a < nodes; a++) for (let b = 0; b < nodes; b++) {
      if (b === nodes - 1 && a % 3 === 2) yield
      const k = a * nodes + b
      thick[k] = lush(x0 + 2 * a, z0 + 2 * b)
      if (!thick[k]) continue
      const [grass, meadow] = amongTrees(x0 + 2 * a, z0 + 2 * b)
      sunny[k] = thick[k] * meadow
      thick[k] *= grass
      any = true
    }
    if (!any) return rows()
    for (let a = 0; a < nodes; a++) for (let b = 0; b < nodes; b++) height[a * nodes + b] = soil(x0 + 2 * a, z0 + 2 * b)
    const net = (grid, x, z) => {
      const u = (x - x0) / 2, v = (z - z0) / 2, a = min(nodes - 2, floor(u)), b = min(nodes - 2, floor(v)), p = u - a, q = v - b, k = a * nodes + b
      return (grid[k] * (1 - p) + grid[k + nodes] * p) * (1 - q) + (grid[k + 1] * (1 - p) + grid[k + nodes + 1] * p) * q
    }
    // Most squares of four metres are free altogether, so only the others need a closer look.
    const free = new Uint8Array(16).fill(2)
    function room(x, z, r) {
      const k = min(3, floor((x - x0) / 4)) * 4 + min(3, floor((z - z0) / 4))
      if (free[k] === 2) free[k] = clear(x0 + 4 * floor(k / 4) + 2, z0 + 4 * (k % 4) + 2, 3.1)
      return free[k] || clear(x, z, r)
    }
    const tall = heights(driftOver(x0, z0, 21, 33), driftOver(x0, z0, 5, 34)), gaps = driftOver(x0, z0, 2.6, 35)
    // Any first part of this row of points covers the whole plot evenly, so
    // from afar the last ones can be left out.
    const p = hash(i, j, 41), q = hash(i, j, 42)
    for (let n = 0; n < tuftsPerPlot; n++) {
      if (n % 400 === 399) yield
      const x = x0 + side * ((p + .7548776662 * n) % 1), z = z0 + side * ((q + .5698402910 * n) % 1)
      const here = net(thick, x, z)
      if (here < .06) continue
      // The gaps lie between 0 and 1, and for most tufts the lot has decided before they matter.
      const lot = hash(x, z, 43)
      if (lot > here * 1.41 || lot > here * (.5 + .9 * gaps(x, z)) || !room(x, z, .2)) continue
      tufts.push(x, net(height, x, z) - .03, z, tall(x, z) * (.72 + .5 * hash(x, z, 44)) * (.55 + .45 * min(1, here * 1.4)), n / tuftsPerPlot)
    }
    for (const [k, name] of flowers.entries()) {
      yield
      if (!habits[name]) continue
      const [size, share, many, low, more] = habits[name], count = ceil(many * side * side), patches = driftOver(x0, z0, size, 70 + k)
      for (let n = 0; n < count; n++) {
        const x = x0 + side * hash(i * 97 + n, j, 50 + k), z = z0 + side * hash(i, j * 97 + n, 60 + k)
        const here = net(sunny, x, z)
        if (here < .15) continue
        const lot = hash(x, z, 80 + k)
        // Thickest in the middle of a patch, with a few outside.
        if (lot > here * 1.01 || lot > here * (.006 + smooth(1 - share, 1.08 - .5 * share, patches(x, z))) || !room(x, z, .3)) continue
        blooms.push(x, net(height, x, z) - .01, z, low + more * hash(x, z, 90 + k), k)
      }
    }
    yield
    // Broad leaves and thick tussocks between the blades, in the same rows as the other low plants.
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
      const x = x0 + a + hash(x0 + a, z0 + b, 101), z = z0 + b + hash(x0 + a, z0 + b, 102), here = net(sunny, x, z), roll = hash(x, z, 103)
      if (here < .2 || roll > .82 * here || !room(x, z, .35)) continue
      const damp = drift(x, z, 9, 104), high = tall(x, z), size = hash(x, z, 105)
      const name = damp > .68 && roll < .3 ? 'mugwort' : damp < .3 && roll < .5 ? 'clover' : roll < .07 ? 'cream' : 'grass'
      herbs.push(x, net(height, x, z) + .004, z, name === 'clover' ? .3 + .2 * size : name === 'mugwort' ? .5 + .45 * size : high * (.55 + .5 * size) + .1, kinds.indexOf(name))
    }
    return rows()
  }
  // A plot is asked for by the grass, by the flowers and by the low plants.
  const known = new Map(), begun = new Map()
  // One step of the work for a plot. Says whether that was the last one.
  function further(i, j) {
    const key = plotKey(i, j)
    if (known.has(key)) return true
    if (!begun.has(key)) begun.set(key, grow(i, j))
    const { done, value } = begun.get(key).next()
    if (!done) return false
    begun.delete(key)
    known.set(key, value)
    if (known.size > 900) known.delete(known.keys().next().value)
    return true
  }
  function plot(i, j) {
    while (!further(i, j));
    return known.get(plotKey(i, j))
  }
  return { plot, further, lush, tall }
}
export const plotKey = (i, j) => i * 1000 + j
export const plotOf = (x, z) => [floor(x / side), floor(z / side)]
export const plotGap = (i, j, x, z) => Math.hypot(max(0, abs(x - (i + .5) * side) - side / 2), max(0, abs(z - (j + .5) * side) - side / 2))
