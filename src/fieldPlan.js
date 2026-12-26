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
  const rows = Array.from({ length: across }, () => []), column = x => max(0, min(across, ceil((x + reach) / cell - .5)))
  for (const [kind, ring] of [...areas].sort((a, b) => a[0] - b[0])) {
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
      for (let k = 0; k + 1 < cuts.length; k += 2) cover.fill(kind, j * across + column(cuts[k]), j * across + column(cuts[k + 1]))
      cuts.length = 0
    }
  }
  const kind = (x, z) => {
    const i = floor((x + reach) / cell), j = floor((z + reach) / cell)
    return i < 0 || j < 0 || i >= across || j >= across ? 0 : cover[j * across + i]
  }
  return Object.assign(kind, { cover })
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
]
// How many are out in late May, July, early October and winter. Tansy keeps its brown heads all winter,
// and some knapweed and yarrow stand above the snow with it.
export const blooming = {
  dandelion: [1, 0, 0, 0], buttercup: [.45, 1, 0, 0], daisy: [0, 1, 0, 0], bellflower: [0, 1, .3, 0], lupin: [0, 1, 0, 0], knapweed: [0, 1, .2, .2], yarrow: [0, 1, .5, .3], tansy: [0, .55, 1, 1],
  rosettes: [1, 1, 1, 0], hawkweed: [0, .5, 0, 0], bedstraw: [0, 1, 0, 0], whitestraw: [0, 1, .15, 0], stjohnswort: [0, 1, .05, 0], eyebright: [0, .3, .05, 0],
  zigzag: [0, 1, 0, 0], goldclover: [0, 1, 0, 0], trefoil: [0, 1, 0, 0], pink: [0, 1, 0, 0], hawkbit: [0, .8, .3, 0], scabious: [0, 1, .05, 0],
  vetchling: [0, 1, 0, 0], vetch: [0, 1, 0, 0], cranesbill: [.25, .15, 0, 0], avens: [1, 0, 0, 0],
}
// From 0 to 1, in which order the flowers of a kind open and wither.
export function turnOf(x, z) {
  const t = (x * 7.13 + z * 3.71) % 1
  return t < 0 ? t + 1 : t
}
// How far the highest flower stands from the middle of its plant, in heights of the plant.
const reachOf = {
  dandelion: .2, buttercup: .1, daisy: .05, bellflower: .1, lupin: 0, knapweed: .06, yarrow: 0, tansy: 0, hawkweed: .2, bedstraw: .04, whitestraw: .04, stjohnswort: .13, eyebright: .12,
  zigzag: .055, goldclover: .035, trefoil: 0, pink: .05, hawkbit: .08, scabious: .08, vetchling: .02, vetch: .02, cranesbill: .04, avens: .13,
}
// Open flowers of one plot for the butterflies and the bees, with the same turning and
// swaying as in the plants' vertex shader. One in several is plenty.
export function openFlowers(rows, season, most = 110) {
  const open = [], every = ceil(rows.length / 5 / most)
  for (let k = 0; k < rows.length; k += 5 * every) {
    const x = rows[k], z = rows[k + 2], high = rows[k + 3], kind = flowers[rows[k + 4]]
    if (kind === 'rosettes' || turnOf(x, z) >= blooming[kind][season]) continue
    const seed = fround(fround(x * fround(41.17)) + fround(z * fround(29.83))), turn = 2 * PI * (seed - floor(seed)), r = reachOf[kind] * high
    open.push({ kind, x: x + r * cos(turn) + .105 * high, y: rows[k + 1] + high + .006, z: z - r * sin(turn) + .0455 * high, rx: x, rz: z, sx: .3 * high, sz: .13 * high })
  }
  return open
}
// Metres across a patch, how much of the ground has any, how many to a square metre there, height,
// and how well it does on damp and on dry ground.
const habits = {
  dandelion: [15, .55, 4, .15, .12, 1, .6], buttercup: [19, .4, 5, .36, .24, 1, .08], daisy: [23, .42, 1.1, .3, .16, .8, 1], bellflower: [11, .3, 1.3, .2, .2, .1, 1],
  knapweed: [13, .26, 1.1, .4, .26, 1, .7], yarrow: [14, .3, 1.8, .3, .25, .3, 1], tansy: [21, .2, 1.3, .6, .38, .6, 1],
  hawkweed: [7, .3, 7, .13, .1, 0, 1], bedstraw: [6, .2, 1.4, .28, .3, 0, 1], whitestraw: [8, .22, 1.1, .35, .3, .6, 1],
  stjohnswort: [9, .22, 1.2, .33, .2, .15, 1], eyebright: [5, .2, 9, .1, .14, .3, 1], zigzag: [6, .16, 5, .26, .16, .4, 1], goldclover: [5, .12, 6, .18, .12, 0, 1],
  trefoil: [6, .16, 1.6, .12, .12, .2, 1], pink: [9, .2, 1.6, .15, .1, 0, 1], hawkbit: [15, .3, .7, .25, .25, .7, 1], scabious: [17, .4, .8, .4, .3, .3, 1],
  vetchling: [6, .22, 1.4, .3, .25, 1, .7], vetch: [6, .18, 1.2, .4, .25, 1, .6], cranesbill: [12, .25, 1.2, .45, .25, .6, .1], avens: [8, .14, 6, .3, .15, 1, 0],
}
// Some also look for the grit beside a way, for the edge of a wood, or for really wet ground. The low
// ones need a thin sward, tall grass would hide them.
const lowly = ['hawkweed', 'eyebright', 'goldclover', 'trefoil', 'pink']
const wants = {
  goldclover: grit => .45 + .55 * grit, trefoil: grit => .45 + .55 * grit, scabious: grit => .15 + .85 * grit, zigzag: grit => .7 + .6 * grit,
  bellflower: (grit, shade) => 1 + shade, cranesbill: (grit, shade) => min(1, .15 + 2 * shade), avens: (grit, shade, dry) => smooth(.4, .15, dry),
}
// Where somebody photographed a whole stand of one kind: place and radius, how many plants, height.
export const stands = [
  ['hawkweed', 205, 1140, 5, 110, .13, .1], ['hawkweed', 213, 532, 6, 200, .13, .1],
  ['goldclover', 257, 220, 1.2, 45, .2, .08], ['goldclover', 260, 245, 1, 30, .2, .08], ['goldclover', 225, 538, 3, 90, .18, .12],
  ['zigzag', 247, 557, 2, 150, .3, .12], ['bedstraw', 247.8, 556, .3, 5, .5, .1], ['whitestraw', 246, 558.5, .8, 6, .45, .15],
  ['pink', 191, 481, .3, 12, .17, .06], ['eyebright', 718, 1041, 2.2, 260, .15, .13], ['avens', 796, 788, 2.5, 120, .33, .12], ['lupin', 392, 1436, .35, 3, .62, .2],
]
// Closed carpets of mouse-ear hawkweed on the photographs: place and radius.
const carpets = [[205, 1140, 5], [213, 532, 6]]
// The photographs show dry ground here, whatever the rule below would say.
const dryPlaces = [[718, 1041], [213, 532], [205, 1140]]
const grows = [.8, .45, .7, .75, 0, 0, 0, .6, 1, 0, 0, 0, 0]
const smooth = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// How damp the ground is, from 0 to 1. Low ground is damper than high ground, and a hollow damper than
// what lies `above` the land around it. `moist` is what satellites see of the water in the plants.
export const dampness = (height, above, moist, kind) => min(1, max(0, .2 + .62 * smooth(23, 11, height) + .45 * smooth(.3, -2.2, above) + 2.6 * (moist - .21) + (kind === 3 ? .3 : 0)))
// How thin the sward is, from 0 in a closed hay meadow to 1 where straw and soil show between the
// tufts, by its greenness in July. See tools/greens.py for the photographs that this rests on.
export const thinness = green => smooth(.84, .58, green)

// What `drift` gives for this size, to the last bit, but only for points of one plot. They
// share a few corners, so each corner is worked out once. Nothing in the plot is above `most`.
export function driftOver(x0, z0, size, k) {
  const west = floor(x0 / size), north = floor(z0 / size), deep = floor((z0 + side) / size) - north + 2
  const corners = new Float64Array((floor((x0 + side) / size) - west + 2) * deep)
  for (let c = 0; c < corners.length; c++) corners[c] = hash(west + floor(c / deep), north + c % deep, k)
  return Object.assign((x, z) => {
    const u = x / size, v = z / size, i = floor(u), j = floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b)
    const at = (i - west) * deep + j - north
    const low = corners[at] * (1 - p) + corners[at + deep] * p, high = corners[at + 1] * (1 - p) + corners[at + deep + 1] * p
    return low * (1 - q) + high * q
  }, { most: max(...corners) })
}

// `clear(x, z, r)` says where nothing is in the way. Every plot is worked out when
// somebody comes near, always with the same result. `edge(i, j)` works out what lines the roads
// and paths of a plot, in the same rows and also with pauses. `grit(x, z)` is true beside a way.
// `seen` holds the two maps of greenness.js.
const noEdge = function* () { return { herbs: [], blooms: [] } }, plain = { green: () => .8, moist: () => .25 }
export function fieldPlan({ kind, house, taken, woods, soil, clear, grit = () => false, edge = noEdge, seen = plain }) {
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

  // Adjacent plots shift the sequence for each flower by 97 places.
  // Keep the original doubles. Recycling 1024 runs per axis bounds storage at 1.6 MB.
  const stride = 97
  function draws(alongX) {
    const runs = new Map(), pool = []
    return (i, j, seed) => {
      const key = plotKey(i, j) * 1000 + seed
      let values = runs.get(key)
      if (values) return values
      if (runs.size === 1024) runs.clear()
      values = pool[runs.size] ??= new Float64Array(stride)
      for (let n = 0; n < stride; n++) values[n] = alongX ? hash(i * stride + n, j, seed) : hash(i, j * stride + n, seed)
      runs.set(key, values)
      return values
    }
  }
  const drawsX = draws(true), drawsZ = draws(false)

  // Takes a few milliseconds, so it stops for breath after each fraction of one.
  function* grow(i, j) {
    const x0 = i * side, z0 = j * side, tufts = [], arid = [], { herbs, blooms } = yield* edge(i, j)
    // `arid` says how thin the sward is round each tuft.
    const rows = () => ({ tufts: new Float32Array(tufts), arid: new Float32Array(arid), blooms: new Float32Array(blooms), herbs: new Float32Array(herbs) })
    // Work out the height and the density on a net two metres wide.
    const nodes = side / 2 + 1, height = new Float64Array(nodes * nodes), thick = new Float64Array(nodes * nodes), sunny = new Float64Array(nodes * nodes)
    // What was photographed here grows even where the town has been planted by hand.
    const inPlot = ([a, b, r]) => abs(a - x0 - side / 2) < r + side / 2 && abs(b - z0 - side / 2) < r + side / 2
    const beds = carpets.filter(inPlot), own = stands.filter(([, ...place]) => inPlot(place))
    let any = beds.length + own.length > 0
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
    const net = (grid, x, z, step = 2) => {
      const n = side / step + 1, u = (x - x0) / step, v = (z - z0) / step, a = min(n - 2, floor(u)), b = min(n - 2, floor(v)), p = u - a, q = v - b, k = a * n + b
      return (grid[k] * (1 - p) + grid[k + n] * p) * (1 - q) + (grid[k + 1] * (1 - p) + grid[k + n + 1] * p) * q
    }
    yield
    // The lie of the land changes slowly, so a net of eight metres is enough for the damp.
    const damp = new Float64Array(9), dry = new Float64Array(nodes * nodes), thin = new Float64Array(nodes * nodes), gritty = new Float64Array(nodes * nodes), wander = driftOver(x0, z0, 23, 120), spots = driftOver(x0, z0, 5, 269)
    for (let k = 0; k < 9; k++) {
      const x = x0 + 8 * floor(k / 3), z = z0 + 8 * (k % 3), level = soil(x, z)
      const above = [[50, 0], [-50, 0], [0, 50], [0, -50]].reduce((sum, [a, b]) => sum + min(3, max(-3, level - soil(x + a, z + b))) / 4, 0)
      damp[k] = dampness(level, above, seen.moist(x, z), kind(x, z))
    }
    let driest = 0, dampest = 1, thinnest = 0
    for (let k = 0; k < nodes * nodes; k++) {
      if (!thick[k]) continue
      const x = x0 + 2 * floor(k / nodes), z = z0 + 2 * (k % nodes)
      gritty[k] = grit(x, z) ? 1 : 0
      dry[k] = min(1, max(0, 1 - net(damp, x, z, 8) + .35 * gritty[k] + .3 * (wander(x, z) - .5)))
      const green = seen.green(x, z)
      thin[k] = thinness(green + .1 * (spots(x, z) - .5))
      for (const [a, b] of dryPlaces) {
        const near = smooth(18, 12, sqrt((a - x) ** 2 + (b - z) ** 2))
        dry[k] = max(dry[k], .85 * near)
        thin[k] = max(thin[k], .8 * near)
      }
      // On grit and trodden soil there is not much to be seen from above, because not much grows.
      thick[k] *= smooth(.1, .5, green)
      sunny[k] *= smooth(.1, .5, green)
      driest = max(driest, dry[k])
      thinnest = max(thinnest, thin[k])
      dampest = min(dampest, dry[k])
    }
    yield
    // Mouse-ear hawkweed closes its carpets where the sward is thin and dry, and leaves hardly any room for grass.
    const mats = driftOver(x0, z0, 7, 268)
    const bed = (x, z) => beds.reduce((most, [a, b, r]) => max(most, smooth(r, .7 * r, sqrt((a - x) ** 2 + (b - z) ** 2))), 0)
    const carpet = (x, z, d, t) => max(bed(x, z), smooth(.4, .65, d) * smooth(.45, .75, t) * smooth(.74, .92, mats(x, z)))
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
      if (lot > here * 1.41) continue
      // Poor ground carries less grass, and shorter.
      const t = net(thin, x, z)
      if (lot > here * (.5 + .9 * gaps(x, z)) * (1 - .28 * t) * (1 - .85 * carpet(x, z, net(dry, x, z), t)) || !room(x, z, .2)) continue
      tufts.push(x, net(height, x, z) - .03, z, tall(x, z) * (.72 + .5 * hash(x, z, 44)) * (.55 + .45 * min(1, here * 1.4)) * (1.05 - .43 * t), n / tuftsPerPlot)
      arid.push(t)
    }
    // Woods and yards have no place that is bright enough.
    const bright = max(...sunny)
    for (const [k, name] of flowers.entries()) {
      if (!habits[name] || bright < .15) continue
      yield
      const [size, share, many, low, more, damply, dryly] = habits[name], fond = d => damply + (dryly - damply) * d, want = wants[name], small = lowly.includes(name)
      if (max(fond(driest), fond(dampest)) < .05 || small && thinnest < .05) continue
      // Each kind draws its own lots. Heads of hawkweed stand where its leaves do.
      const own = c => k < 8 ? 50 + 10 * c + k : 200 + 30 * c + k
      const count = ceil(many * side * side), patches = name === 'hawkweed' ? mats : driftOver(x0, z0, size, own(2))
      // The best chance that any place of the plot could give this kind. Most lots miss even that.
      const best = 1.0001 * (.006 + smooth(1 - share, 1.08 - .5 * share, patches.most)) * bright * max(damply, fond(driest)) * (small ? thinnest : 1) * (want ? 2 : 1)
      const xSeed = own(0), zSeed = own(1), lotSeed = own(3), highSeed = own(4)
      for (let block = 0; block * stride < count; block++) {
        // Pause only between runs: another plot may reuse their storage.
        if (block && block % 5 === 0) yield
        const xs = drawsX(i + block, j, xSeed), zs = drawsZ(i, j + block, zSeed)
        const length = min(stride, count - block * stride)
        for (let n = 0; n < length; n++) {
          const x = x0 + side * xs[n], z = z0 + side * zs[n]
          // Thickest in the middle of a patch, with a few outside. That decides most of them at once.
          const lot = hash(x, z, lotSeed)
          if (lot > best) continue
          const chance = .006 + smooth(1 - share, 1.08 - .5 * share, patches(x, z))
          if (lot > 2 * chance) continue
          const open = net(sunny, x, z), d = net(dry, x, z)
          if (open < .15 || lot > chance * open * fond(d) * (small ? net(thin, x, z) : 1) * (want ? want(net(gritty, x, z), net(thick, x, z) - open, d) : 1) || !room(x, z, .3)) continue
          blooms.push(x, net(height, x, z) - .01, z, low + more * hash(x, z, highSeed), k)
        }
      }
    }
    yield
    for (const stand of own) {
      const [name, a, b, r, count, low, more] = stand, s = stands.indexOf(stand)
      for (let n = 0; n < count; n++) {
        const turn = 2 * PI * hash(n, s, 400), out = r * sqrt(hash(n, s, 401)), x = a + out * cos(turn), z = b + out * sin(turn)
        if (x < x0 || z < z0 || x >= x0 + side || z >= z0 + side || !room(x, z, .2)) continue
        blooms.push(x, net(height, x, z) - .01, z, low + more * hash(n, s, 402), flowers.indexOf(name))
      }
    }
    yield
    // Broad leaves and thick tussocks between the blades, in the same rows as the other low plants.
    for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
      const x = x0 + a + hash(x0 + a, z0 + b, 101), z = z0 + b + hash(x0 + a, z0 + b, 102), here = net(sunny, x, z), roll = hash(x, z, 103)
      if (here < .2 || roll > .82 * here || !room(x, z, .35)) continue
      const kin = drift(x, z, 9, 104), t = net(thin, x, z), high = tall(x, z) * (1.05 - .43 * t), size = hash(x, z, 105)
      // Mugwort is a plant of rubble and waysides. No hay meadow has it.
      const name = kin > .68 && roll < .3 * max(net(gritty, x, z), smooth(.3, .7, t)) ? 'mugwort' : kin < .3 && roll < .5 ? 'clover' : roll < .07 ? 'cream' : 'grass'
      if (name === 'grass' && roll > .55 * here * (1 - .4 * t) || carpet(x, z, net(dry, x, z), t) > .5) continue
      herbs.push(x, net(height, x, z) + .004, z, name === 'clover' ? .3 + .2 * size : name === 'mugwort' ? .5 + .45 * size : high * (.55 + .5 * size) + .1, kinds.indexOf(name))
    }
    if (!beds.length && (driest < .4 || thinnest < .45)) return rows()
    yield
    // The mats themselves, a little over and under each other.
    for (let a = 0; a < 36; a++) for (let b = 0; b < 36; b++) {
      if (!b && a % 12 === 11) yield
      const x = x0 + (a + hash(x0 + a, z0 + b, 270)) * side / 36, z = z0 + (b + hash(x0 + a, z0 + b, 271)) * side / 36, lot = hash(x, z, 272)
      if (net(thick, x, z) < .06 && !bed(x, z) || lot > 1.9 * carpet(x, z, net(dry, x, z), net(thin, x, z)) - .3 || !room(x, z, .2)) continue
      herbs.push(x, net(height, x, z) + .008 + .02 * lot, z, .5 + .4 * hash(x, z, 273), kinds.indexOf('hawkmat'))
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
