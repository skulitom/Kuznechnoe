// What grows in belts along the roads, tracks and paths, and at the foot of the railway ballast.
// On visitors' photographs from the village and the woods around it the grit of an edge is half to nine
// tenths bare, with mats of white clover, silverweed and hawkweed rosettes on it. Less than a metre farther
// out stand taller clover and grass, and docks, mugwort and tansy behind them. Under trees it is wild
// strawberry, stone bramble, lily of the valley and zigzag clover instead. The plants, their sizes and
// the order of the belts come from the photographs, how wide and how dense they are is an estimate.
import { hash } from './fallenSticks.js'
import { driftOver, flowers, side } from './fieldPlan.js'
import { kinds } from './wildPlants.js'
import { roadIndex } from './roads.js'
import { underHill } from './foothillRoad.js'
import { ruinsZone } from './forestPlan.js'
import { hikeClearing } from './hikePlan.js'
import { nearMarsh } from './railMarsh.js'
import { vergeRise } from './okunovkaVerge.js'
import { mownLawn } from './gagarinaPlan.js'
import { streetLawn } from './pionerskayaPlan.js'
import { streetLawn as youthLawn, trodden as youthTrodden } from './molodyozhnayaPlan.js'
import { trodden as jubileeTrodden } from './yubileynayaPlan.js'
import { onLakePlots } from './zaozyornayaPlan.js'
import { onShkolnayaPlots } from './shkolnayaPlan.js'
import { onAlmazPlots } from './almazPlan.js'
import { onGardenStreets } from './gardenStreetsPlan.js'
import { onMiddlePlots } from './tsentralnayaHomesPlan.js'
import { onLadozhskaya } from './ladozhskayaPlan.js'
import { clearPatches } from './foragePlan.js'
import { nettleStands } from './weedPlan.js'

const { abs, cos, floor, hypot, max, min, sin, sqrt } = Math

// Mown strips and plots that follow photographs of their own. Only flat plants grow there.
const tidy = (x, z) => mownLawn(x, z) || streetLawn(x, z) || youthLawn(x, z) || onLakePlots(x, z) || onShkolnayaPlots(x, z) || onAlmazPlots(x, z) ||
  onGardenStreets(x, z) || onMiddlePlots(x, z) || onLadozhskaya(x, z)
// The ruins and the first stretch of the forest trail are planted by hand, reeds stand by the rail bridge, and the ditch
// of the Okunovka road and the worn shortcuts below Gagarina 5 are bare.
const bare = (x, z) => ruinsZone(x, z) || hikeClearing(x, z) || nearMarsh(x, z) || vergeRise(x, z) < -.06 || youthTrodden(x, z) || jubileeTrodden(x, z) ||
  (x > 1010 && x < 1096 && z > -75 && z < -42)

// Where the belts begin and end, in metres from the edge of the road, in the open and under trees.
const open = { asphalt: [.1, 1.3, 2, 3.2], gravel: [.15, .75, 1.35, 2.6], track: [.08, .35, 1.1, 1.9], path: [.08, .25, .7] }
const shady = { asphalt: [.1, .5, 1.6], gravel: [.15, .75, 1.35], track: [.08, .35, 1.1], path: [.08, .25, .7] }
// From the middle of a railway track: the strip at the foot of the ballast, then the bank.
const bank = [2.4, 3.3, 5.1]
export const belts = { open, shady, bank }

// Each kind with its share of a belt, the smallest size and how much larger it may be, from the edge outwards.
const mats = rosettes => ({ whiteclover: [.3, .45, .35], hairgrass: [.24, .13, .11], silverweed: [.16, .24, .16], rosettes: [rosettes, .35, .25] })
const behind = rosettes => ({ grass: [.3, .3, .2], whiteclover: [.26, .45, .35], clover: [.26, .35, .15], rosettes: [rosettes, .35, .25] })
const tall = { grass: [.52, .5, .35], clover: [.18, .35, .15], cream: [.06, .5, .3] }
const strawberry = share => ({ strawberry: [share, .16, .08] })
const shade = [
  { whiteclover: [.34, .25, .2], ...strawberry(.26), bramble: [.18, .18, .1], hairgrass: [.12, .15, .1] },
  // Zigzag clover stands knee high here.
  { clover: [.34, .6, .25], lily: [.2, .2, .06], cowwheat: [.18, .2, .1], ...strawberry(.14), sward: [.14, .2, .15] },
]
const mixes = {
  // Nobody has found hawkweed rosettes beside asphalt. Green tufts of horsetail stand there.
  open: {
    asphalt: [{ ...mats(0), hairgrass: [.3, .13, .11], fieldhorsetail: [.08, .3, .1] }, behind(0), tall],
    gravel: [mats(.1), behind(.12), tall], track: [mats(.14), behind(.18), tall], path: [mats(.14), behind(.18)],
  },
  shady: { asphalt: shade, gravel: shade, track: shade, path: shade },
  tidy: [{ whiteclover: [.56, .45, .35], hairgrass: [.44, .13, .11] }, { whiteclover: [.56, .45, .35], hairgrass: [.44, .13, .11] }],
  bank: [
    { clover: [.35, .3, .15], hairgrass: [.3, .15, .15], whiteclover: [.2, .45, .35], rosettes: [.1, .35, .25] },
    { grass: [.7, .5, .4], clover: [.2, .3, .15] },
  ],
  // Narrow-leaved hawkweed closes ranks beside the curve at the northern edge of the wood. Smaller
  // patches of it farther along the line are an estimate.
  hawkweed: { tallhawkweed: [.8, .6, .35], grass: [.2, .5, .4] },
}
// How many come up on a square metre of each belt.
const thick = {
  open: { asphalt: [1.73, 4.6, 1.17], gravel: [1.73, 4.6, 1.17], track: [3.85, 4.6, 1.17], path: [6.1, 4.6] },
  // Needles cover the edge of the lake road.
  shady: { asphalt: [1.3, 4.1], gravel: [1.73, 4.6], track: [3.85, 4.6], path: [6.1, 4.6] },
  bank: [4.6, 1.1], hawkweed: 2,
}

// Single plants among them: how many to a metre of edge, the lowest and how much taller the tallest, and
// between which distances from the edge.
const first = b => [b[0], b[1]], second = b => [b[1], b[2]], third = b => [b[2], b[3]]
const accents = [
  ['dock', .019, .6, .6, () => [.15, .6]], ['dock', .019, .6, .6, b => [b[1], b[3]]],
  ['mugwort', .03, .8, .55, third], ['tansy', .035, .55, .45, third], ['meadowsweet', .015, .7, .5, third],
]
const harebells = [['bellflower', .1, .25, .15, second]], hawkweeds = [['tallhawkweed', .04, .45, .25, second]]
// Small flowers on the grit and just behind it, in the same terms. Each kind keeps to drifts of its own, some four metres wide.
const little = (dandelion, chamomile, pink) => [
  ['trefoil', .16, .12, .13, first], ['dandelion', dandelion, .12, .1, first], ['chamomile', chamomile, .3, .25, first], ['pineapple', .15, .1, .05, first],
  ['trefoil', .16, .12, .13, second], ['eyebright', .1, .1, .1, second], ['yarrow', .08, .3, .15, second], ['pink', pink, .15, .1, second],
]
const outer = [['knapweed', .08, .35, .25, third], ['toadflax', .06, .35, .15, third], ['bellflower', .05, .25, .1, third]]
const small = {
  asphalt: [...little(.12, .05, 0), ...outer], gravel: [...little(.12, .05, .05), ...outer],
  track: [...little(.06, 0, .05), ...outer], path: little(.06, 0, .05),
}
const drifts = new Map([...new Set(small.gravel.map(([name]) => name))].map((name, n) => [name, 540 + n]))
// Loose heads of zigzag clover, three to a flower.
const zigzag = [0, .32, .14]
const singles = {
  open: { asphalt: accents, gravel: accents, track: hawkweeds, path: hawkweeds },
  shady: { asphalt: harebells, gravel: harebells, track: harebells, path: harebells },
  bank: [['knapweed', .1, .35, .25, first], ['yarrow', .08, .3, .15, first], ['bellflower', .12, .25, .1, first]],
}
const flat = new Set(['whiteclover', 'silverweed', 'rosettes']), high = new Set(accents.map(([name]) => name))
const flowerOf = new Map(flowers.map((name, i) => [name, i])), kindOf = new Map(kinds.map((name, i) => [name, i]))

// Where visitors photographed a plant of the edges: the place in metres of the map, how high it was or how wide a mat, how
// many there were and how far they spread. Most places are good to some 30 m. So what grew by a road or a path stands at
// the edge of the nearest one here, and only the places that end in `true`, on open ground, are taken as they are.
export const edgeRecords = {
  soapwort: [[443, 711, .5, 5, .7], [371, 665, .7, 12, .6], [307, 600, .8, 16, 1], [233, 531, .48, 8, .6]],
  silverweed: [[45, 16, .32, 9, 1], [298, 1064, .3, 4, .4], [864, 723, .34, 14, .6]],
  whiteclover: [[194, 145, .6, 7, .5], [-591, -1263, .65, 8, .7], [250, 455, .5, 5, .5]],
  clover: [[-560, -1144, .8, 14, .75], [-664, -1045, .72, 9, .8], [246, 537, .75, 11, .7]],
  rosettes: [[191, 567, .5, 24, 1.1, true], [1222, 488, .45, 5, .4]],
  eyebright: [[746, 907, .2, 40, .75], [212, 559, .15, 24, .9, true], [210, 1122, .15, 9, 1.2, true]],
  pink: [[176, 141, .2, 8, .3], [166, 474, .2, 8, .5, true], [218, 547, .16, 8, .5, true]],
  trefoil: [[384, 678, .14, 8, .4], [229, 519, .22, 7, .3], [181, 485, .24, 9, .5], [-533, -457, .24, 4, .3]],
  toadflax: [[333, 618, .44, 5, .4], [671, 779, .4, 5, .4], [271, 264, .4, 5, .5, true], [-637, -741, .3, 4, .4]],
  dock: [[384, 678, 1, 3, .8], [387, 678, 1.1, 2, .5], [940, 433, .75, 2, .4], [905, 1133, 1.15, 3, .7, true], [743, 761, .7, 2, .4]],
  tallhawkweed: [[245, 551, .6, 20, 2.5]],
  chamomile: [[535, 801, .5, 5, .3], [-472, -446, .3, 2, .2], [905, 1133, .45, 2, .4, true]],
  pineapple: [[382, 674, .12, 8, .4], [383, 678, .12, 5, 1], [903, 1124, .27, 7, .5]],
  fieldhorsetail: [[540, 800, .35, 4, .8], [387, 678, .35, 6, 1.2]],
}

const wide = 2.36 // of a mat of rosettes, for each metre that its row gives as height
const step = 2, fine = 6, cells = side / step, share = (step / fine) ** 2
const smooth = (a, b, v) => {
  const t = min(1, max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// `woods` finds the trees, `house` says how far the next house is, `kind` what the map calls the ground, `bushy` whether
// a bush covers a place, `footing` how high the loose margin of a road lies there, and `clear(x, z, r)` where nothing is in the way.
export function edgePlants({ roads, rails = [], soil, clear, house, woods, kind, footing = () => 0, bushy = () => 0 }) {
  const ways = roadIndex(roads.filter(([line, , , , , stairs]) => !stairs && !underHill(line)))
  const tracks = roadIndex(rails.filter(([, platform]) => !platform).map(([line]) => [line, 3, 1, '']))
  // The sort of each road, and how far its edge is from the middle. Two streets are paved wider than the map says.
  const known = new Map()
  function sortOf(s) {
    let sort = known.get(s)
    if (sort) return sort
    const { width, dirt, name, line } = s
    const more = name === 'Приозерское шоссе' && width === 6.05 ? .37 : name === 'Привокзальная улица' && line.some(([, z]) => z > 1030) ? .355 : 0
    known.set(s, sort = {
      name: width < 2.2 ? 'path' : dirt ? width < 3.4 ? 'track' : 'gravel' : width < 3.4 ? 'path' : 'asphalt', half: width / 2 + more,
      // The rounded corners lie as high above the soil as the road, the sheet of a footpath is thinner.
      top: width < 2 ? .055 : width < 5 ? .07 : .087, rise: width < 2 ? .033 : 0,
    })
    return sort
  }
  // Wheels round off the inside of a turn. The radius of a corner between two roads, whose edges look at a place from
  // directions that are `c` apart as a cosine, much as src/roadCorners.js and src/pathJunctions.js draw it.
  function sweep(s, t, c) {
    const narrow = min(s.width, t.width), hard = !s.dirt && !t.dirt
    const r = narrow < 2.2 ? .95 : !hard ? 2.3 : (narrow < 3.4 ? 2.1 : narrow < 5 ? 3.2 : 4.4) * (c > .32 ? 1.7 : 1)
    return min(r, 11 * sqrt((1 + c) / (1 - c)))
  }
  // The point on a segment that is nearest to a place.
  const foot = [0, 0]
  function reach(x, z, s) {
    const t = max(0, min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.d2))
    foot[0] = s.x + t * s.dx
    foot[1] = s.z + t * s.dz
    return hypot(x - foot[0], z - foot[1])
  }
  // The nearest edge of a road: how far it is, and the way there from the road. Between two roads that meet, it bends round.
  // Half a metre of loose ground beside it lies at least `rise` above the soil.
  const edge = { gap: 9, s: undefined, u: 0, v: 0, rise: 0 }
  function beside(x, z, here, far = 9) {
    edge.gap = far
    edge.s = undefined
    for (const way of here) {
      const off = reach(x, z, way), gap = off - sortOf(way).half
      if (gap < edge.gap) edge.gap = gap, edge.s = way, edge.u = (x - foot[0]) / off, edge.v = (z - foot[1]) / off
    }
    const { gap, s, u, v } = edge
    if (!s || gap < 0) return edge
    const sort = sortOf(s)
    edge.rise = sort.rise
    for (const way of here) {
      if (way.line === s.line) continue
      const off = reach(x, z, way), other = off - sortOf(way).half, p = (x - foot[0]) / off, q = (z - foot[1]) / off, c = u * p + v * q
      if (other > 7.5 || abs(c) > .95) continue
      const r = sweep(s, way, c), a = r - gap, b = r - other
      if (a < c * b || b < c * a || a <= 0 || b <= 0) continue
      const left = r - sqrt((a * a + b * b - 2 * c * a * b) / (1 - c * c))
      if (left >= edge.gap) continue
      const e = (a - c * b) * u + (b - c * a) * p, f = (a - c * b) * v + (b - c * a) * q, l = hypot(e, f)
      Object.assign(edge, { gap: left, u: e / l, v: f / l, rise: max(sort.top, sortOf(way).top) })
    }
    return edge
  }
  function around(index, x0, z0) {
    const all = new Set()
    for (const u of [0, side - .001]) for (const v of [0, side - .001]) for (const s of index.near(x0 + u, z0 + v) ?? []) all.add(s)
    return [...all]
  }

  // Sets out what was photographed at one place, on the nearest ground with room for it. Beside a way the plants stand in a strip.
  const seen = Object.entries(edgeRecords).flatMap(([name, places]) => places.map(row => ({ name, row, plants: null })))
  function settle({ name, row: [x, z, tall, many, spread, apart] }) {
    const deep = apart ? spread : min(spread, .75), rim = high.has(name) ? .35 : .1, here = new Set()
    for (const a of [-16, 0, 16]) for (const b of [-16, 0, 16]) for (const s of ways.near(x + a, z + b) ?? []) here.add(s)
    const free = (a, b, r) => clear(a, b, r) && footing(a, b) !== undefined && !tidy(a, b) && !bare(a, b) && !nettleStands.some(([c, d]) => hypot(a - c, b - d) < 3)
    let best = []
    for (let n = 0; n < 40 && best.length < .8 * many; n++) {
      let a = x + 1.6 * sqrt(n) * cos(2.4 * n), b = z + 1.6 * sqrt(n) * sin(2.4 * n), u = 1, v = 0
      const near = !apart && beside(a, b, here, 15)
      if (near.s) {
        const out = deep + rim + .15 * (n % 3) - near.gap
        u = near.u
        v = near.v
        a += u * out
        b += v * out
      }
      if (!free(a, b, .3)) continue
      const plants = []
      for (let m = 0; m < many; m++) {
        const turn = 2.4 * m + 6 * hash(x, z, 550), r = sqrt((m + .3 + .4 * hash(x + m, z, 551)) / many), p = deep * r * cos(turn), q = spread * r * sin(turn)
        const c = a + u * p - v * q, d = b + v * p + u * q
        if (free(c, d, high.has(name) ? .3 : .08)) plants.push([c, d, tall])
      }
      if (plants.length > best.length) best = plants
    }
    return best
  }

  return function* (i, j) {
    const x0 = i * side, z0 = j * side, herbs = [], blooms = [], done = { herbs, blooms }
    const near = around(ways, x0, z0), lines = around(tracks, x0, z0), known = seen.filter(({ row: [x, z] }) => abs(x - x0 - side / 2) < 52 && abs(z - z0 - side / 2) < 52)
    if (!near.length && !lines.length && !known.length) return done
    const nettles = nettleStands.filter(([x, z]) => abs(x - x0 - side / 2) < side && abs(z - z0 - side / 2) < side)
    const stinging = (x, z) => nettles.some(([a, b, turn = 0, long = 1.6, deep = .55]) => {
      const u = x - a, v = z - b
      return abs(u * cos(turn) + v * sin(turn)) < long + .3 && abs(v * cos(turn) - u * sin(turn)) < deep + .3
    })
    // The same waves as in the meadows, each worked out only if some plant asks for it.
    const waves = new Map()
    const wave = (size, k) => {
      if (!waves.has(k)) waves.set(k, driftOver(x0, z0, size, k))
      return waves.get(k)
    }
    // How many trees stand within twelve metres, on a net four metres wide.
    const nodes = side / 4 + 1, trees = new Float32Array(nodes * nodes).fill(-1)
    function crowd(a, b) {
      const k = a * nodes + b
      if (trees[k] < 0) {
        trees[k] = 0
        woods.each(x0 + 4 * a, z0 + 4 * b, 12, (u, v) => { if ((u - x0 - 4 * a) ** 2 + (v - z0 - 4 * b) ** 2 < 144) trees[k]++ })
      }
      return trees[k] > 2 ? 1 : 0
    }
    // From 0 in the open to 1 where at least three trees shade the ground.
    function shaded(x, z) {
      const u = (x - x0) / 4, v = (z - z0) / 4, a = min(nodes - 2, floor(u)), b = min(nodes - 2, floor(v)), p = u - a, q = v - b
      return (crowd(a, b) * (1 - p) + crowd(a + 1, b) * p) * (1 - q) + (crowd(a, b + 1) * (1 - p) + crowd(a + 1, b + 1) * p) * q
    }
    const steep = (x, z) => hypot(soil(x + .5, z) - soil(x - .5, z), soil(x, z + .5) - soil(x, z - .5)) > .12
    // The fair choice: each kind is taken as often as its share says, but in patches a few metres wide.
    function choose(mix, belt, x, z) {
      let best = 0, found, n = 0
      for (const name in mix) {
        const k = n++, weight = mix[name][0]
        if (!weight) continue
        const luck = hash(x, z, 504 + k) ** (1 / (weight * (.3 + 1.4 * wave(3.5, 400 + 17 * belt + k)(x, z))))
        if (luck > best) best = luck, found = name
      }
      return found
    }
    // `gap` is the way from the edge, along (u, v). A mat keeps off the road with half its width.
    function plant(name, [, least, more], x, z, u, v, gap, rise = 0) {
      let size = least + more * hash(x, z, 520), r = .08
      if (flat.has(name)) {
        if (size > .4 && steep(x, z)) size = .4
        const push = max(0, .5 * size - gap)
        x += u * push
        z += v * push
        gap += push
        r = .42 * size
      } else if (high.has(name)) r = .3
      if (lines.some(s => reach(x, z, s) < bank[0])) return false
      const lift = footing(x, z)
      if (lift === undefined || stinging(x, z) || !clear(x, z, r) || bare(x, z)) return false
      const y = soil(x, z) + max(lift, gap < .5 ? rise : 0), flower = flowerOf.get(name)
      if (flower === undefined) herbs.push(x, y + .004, z, size, kindOf.get(name))
      else blooms.push(x, y - .01, z, name === 'rosettes' ? size / wide : size, flower)
      return true
    }
    // Trees or bushes within a few metres.
    function sheltered(x, z) {
      let any = false
      woods.each(x, z, 6, (a, b) => { any ||= (a - x) ** 2 + (b - z) ** 2 < 36 })
      return any || [[3, 0], [-3, 0], [0, 3], [0, -3], [5, 5], [-5, 5], [5, -5], [-5, -5]].some(([a, b]) => bushy(x + a, z + b) > 0)
    }
    function single(list, limits, x, z, u, v, gap, rise) {
      let roll = hash(x, z, 530)
      for (const row of list) {
        const [name, many, least, more, zone] = row, [from, to] = zone(limits)
        if (gap < from || gap >= to) continue
        // Twice as many beside sheds, sidings and works, half as many between the houses.
        const land = high.has(name) ? kind(x, z) : 0, odds = many / (to - from) * share * (land === 6 ? 2 : land === 7 ? .5 : 1)
        roll -= odds
        if (roll >= 0) continue
        if (high.has(name) && (house(x, z) < 4 || shaded(x, z) > .3 || (name === 'meadowsweet' && !sheltered(x, z)))) return
        if (!plant(name, [, least, more], x, z, u, v, gap, rise) || name !== 'tansy') return
        // Tansy comes in twos and threes.
        for (let n = 0; n < (roll > -.5 * odds ? 1 : 2); n++) {
          const a = 6.283 * hash(x, z, 531 + n), X = x + .28 * cos(a), Z = z + .28 * sin(a)
          plant(name, [, least, more], X, Z, u, v, gap, rise)
        }
        return
      }
    }

    // The loose heads of zigzag clover over its leaves.
    function heads(x, z, u, v, gap, rise) {
      for (let n = 0; n < 2; n++) {
        const a = 6.283 * hash(x, z, 533 + n), far = .1 + .16 * hash(x, z, 535 + n)
        plant('zigzag', zigzag, x + far * cos(a), z + far * sin(a), u, v, gap, rise)
      }
    }
    // Pineapple weed grows on trodden ground: on gravel, and elsewhere near the houses. Nobody has seen eyebright in a paved street.
    const likes = (name, sort, x, z) => name === 'pineapple' ? sort === 'gravel' || house(x, z) < 30 : name !== 'eyebright' || sort !== 'asphalt' || house(x, z) >= 20
    function strew(sort, limits, x, z, u, v, gap, rise) {
      let roll = hash(x, z, 537)
      for (const row of small[sort]) {
        const [name, many, least, more, zone] = row, [from, to] = zone(limits)
        if (gap < from || gap >= to || !likes(name, sort, x, z)) continue
        roll -= many / (to - from) * share * 2 * smooth(.4, .75, wave(4, drifts.get(name))(x, z))
        if (roll < 0) return void plant(name, [, least, more], x, z, u, v, gap, rise)
      }
    }

    for (const place of known) for (const [x, z, tall] of place.plants ??= settle(place)) if (floor(x / side) === i && floor(z / side) === j) {
      const { gap, u, v, rise } = beside(x, z, near)
      if (gap > 0 && plant(place.name, [, .85 * tall, .3 * tall], x, z, u, v, gap, rise) && place.name === 'clover') heads(x, z, u, v, gap, rise)
    }
    if (!near.length && !lines.length) return done

    for (let a = 0; a < cells; a++) {
      yield
      for (let b = 0; b < cells; b++) {
        const cx = x0 + step * (a + .5), cz = z0 + step * (b + .5), far = .71 * step
        const here = near.filter(s => reach(cx, cz, s) - sortOf(s).half < 7.5 + far), rail = lines.filter(s => reach(cx, cz, s) < 7 + far)
        if (!rail.length && !here.some(s => reach(cx, cz, s) - sortOf(s).half < 3.2 + far)) continue
        for (let n = 0; n < fine * fine; n++) {
          const g = x0 + step * a + step / fine * (floor(n / fine)), h = z0 + step * b + step / fine * (n % fine)
          const x = g + step / fine * hash(g, h, 501), z = h + step / fine * hash(g, h, 502)
          const edge = beside(x, z, here)
          if (edge.gap < 0) continue
          let { gap, s, u, v } = edge
          let track = 9, e = 0, f = 0
          for (const line of rail) {
            const off = reach(x, z, line)
            if (off < track) track = off, e = x - foot[0], f = z - foot[1]
          }
          // The ballast stays bare, and so does the ground between two tracks.
          if (track < bank[0]) continue
          const sort = s && sortOf(s), dark = s && gap < 3.2 && house(x, z) > 40 && shaded(x, z) + .5 * (wave(3, 600)(x, z) - .5) > .5
          const limits = sort && (dark ? shady : open)[sort.name]
          const uneven = .5 + wave(5, 303)(x, z)
          if (track < bank[2] && !(limits && gap < limits[1])) {
            if (rail.some(line => reach(x, z, line) + track < 7 && (x - foot[0]) * e + (z - foot[1]) * f < 0)) continue
            const belt = track < bank[1] ? 0 : 1
            const hawk = belt && (hypot(x - 114, z - 461) < 40 || wave(14, 610)(x, z) + .08 * (hash(x, z, 503) - .5) > .75)
            const mix = hawk ? mixes.hawkweed : mixes.bank[belt], many = hawk ? thick.hawkweed : thick.bank[belt]
            if (hash(x, z, 503) < many * uneven * share) {
              const name = choose(mix, 6 + belt + hawk, x, z)
              plant(name, mix[name], x, z, e / track, f / track, track - 2.3)
            }
            single(singles.bank, bank, x, z, 0, 0, track)
            continue
          }
          // The borders between the belts waver a little.
          if (!limits || gap < limits[0]) continue
          const last = limits[limits.length - 1], at = gap + .3 * (wave(1.7, 304)(x, z) - .5) * (limits[1] - limits[0])
          if (gap >= last) continue
          let belt = 0
          while (belt < limits.length - 2 && at >= limits[belt + 1]) belt++
          const neat = tidy(x, z)
          if (neat && belt > 1) continue
          const group = dark ? 'shady' : 'open', mix = neat ? mixes.tidy[belt] : mixes[group][sort.name][belt]
          const grown = .5 + wave(5, 300 + belt)(x, z)
          if (hash(x, z, 503) < thick[group][sort.name][belt] * grown * share * (neat ? .5 : 1)) {
            const name = choose(mix, belt + (dark ? 20 : 0), x, z)
            if (plant(name, mix[name], x, z, u, v, gap, edge.rise) && dark && name === 'clover') heads(x, z, u, v, gap, edge.rise)
          }
          if (neat) continue
          single(singles[group][sort.name], limits, x, z, u, v, gap, edge.rise)
          if (!dark) strew(sort.name, limits, x, z, u, v, gap, edge.rise)
        }
        if (b === 3) yield
      }
    }
    // Wild berries, burdock and dandelion clocks stay in view.
    for (const rows of [herbs, blooms]) clearPatches(rows, 5)
    return done
  }
}
