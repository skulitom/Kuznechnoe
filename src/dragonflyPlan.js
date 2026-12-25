// Which dragonflies and damselflies live by the water here, when they fly, and where they sit.
// It follows 427 finds that visitors published within 60 km of the village. 48 of them lie on this
// map, nearly all from one walk on 15 July 2022, so July is well known, and May and October hardly
// at all. How many of them are at a pond at one time is an estimate.
import { periods } from './conditions.js'
import { hash } from './fallenSticks.js'

const { floor, hypot, min } = Math
export const most = 13

// Length of the body and wingspan in metres, and how common each kind is in late May, in July and in
// early October. Some fly up and down a beat along the bank, some keep a post that they come back to,
// and damselflies flit from stem to stem. `sits` is what they were photographed on. Damselflies have
// narrow wings, which most of them close over their back. `few` is the most of a kind at one place.
export const dragonflies = [
  // Brown hawker, Aeshna grandis. Hardly ever seen at rest.
  { id: 'hawker', few: 2, length: .073, span: .102, common: [0, 2, 0], life: 'beat', sits: [] },
  // Downy emerald, Cordulia aenea, the first big one of the year.
  { id: 'emerald', few: 2, length: .05, span: .068, common: [4, .7, 0], life: 'beat', sits: [] },
  // Four-spotted chaser, Libellula quadrimaculata.
  { id: 'chaser', few: 2, length: .043, span: .074, common: [1, 2, 0], life: 'post', sits: ['stalk'] },
  // Lilypad whiteface, Leucorrhinia caudalis.
  { id: 'whiteface', few: 3, length: .035, span: .058, common: [0, 2, 0], life: 'post', sits: ['pad'] },
  // Darters: vagrant and black ones are yellow while they are young, in July. By autumn one is red and the other black.
  { id: 'youngDarter', few: 3, length: .036, span: .055, common: [0, 1.6, 0], life: 'post', sits: ['stalk'] },
  { id: 'yellowWinged', few: 2, length: .034, span: .053, common: [0, 1, 0], life: 'post', sits: ['stalk'] },
  // By then they warm themselves on stones, planks and bare ground: 15 of 18 photographs from August on.
  { id: 'redDarter', few: 4, length: .038, span: .058, common: [0, 0, 3], life: 'post', sits: ['bare', 'stalk'] },
  { id: 'blackDarter', few: 3, length: .032, span: .048, common: [0, 0, 2], life: 'post', sits: ['bare', 'stalk'] },
  // Red-eyed damselfly, Erythromma najas.
  { id: 'redEyed', few: 4, length: .034, span: .045, common: [0, 2, 0], life: 'flit', sits: ['pad', 'stalk'], narrow: true },
  // Blue ones with black rings: northern, azure, variable and common blue damselflies.
  { id: 'bluet', few: 6, length: .033, span: .042, common: [1.5, 4.5, 0], life: 'flit', sits: ['stalk'], narrow: true },
  // Emerald damselfly, Lestes sponsa. It keeps its wings half open.
  { id: 'spreadwing', few: 3, length: .037, span: .043, common: [0, 2, 0], life: 'flit', sits: ['stalk'], narrow: true },
  // Beautiful demoiselle, Calopteryx virgo, with dark blue wings, beside running water only.
  { id: 'demoiselle', few: 4, length: .047, span: .062, common: [0, 4, 0], life: 'flit', sits: ['leaf'], narrow: true },
]

// Where they were photographed on this map, to a few metres, and what they sat on.
export const finds = [
  ['redEyed', 533, -123, 'pad'], ['youngDarter', 585, -133, 'stalk'], ['redEyed', 916, 448, 'stalk'], ['redEyed', 985, 461, 'stalk'],
  ['spreadwing', 924, 444, 'stalk'], ['bluet', 952, 448, 'stalk'], ['bluet', 961, 440, 'stalk'], ['bluet', 914, 453, 'stalk'],
  ['youngDarter', 979, 450, 'stalk'], ['demoiselle', 361, -116, 'leaf'], ['chaser', 1310, -422, 'stalk'], ['chaser', 1494, -674, 'stalk'],
  ['whiteface', 1514, -712, 'pad'], ['redEyed', 1521, -710, 'pad'], ['bluet', 1498, -685, 'stalk'], ['bluet', 1501, -714, 'stalk'],
  ['bluet', 1490, -700, 'stalk'], ['bluet', 1535, -567, 'stalk'], ['spreadwing', 1491, -714, 'stalk'], ['yellowWinged', 1553, -538, 'stalk'],
  ['yellowWinged', 1554, -702, 'stalk'], ['youngDarter', 1559, -561, 'stalk'], ['youngDarter', 1586, -566, 'stalk'],
]

// From 0, when none fly, to 1 around noon on a clear July day. Without the sun most of them stay in the reeds.
const flight = { season: [.45, 1, .3, 0], hour: [.25, 1, .3, 0], sky: { clear: 1, overcast: .3 } }
export const flying = ({ season, weather, timeOfDay }) =>
  (flight.season[season] ?? 0) * (flight.hour[periods.indexOf(timeOfDay)] ?? 0) * (flight.sky[weather] ?? 0)
// How many there are around somebody with this many places to sit nearby.
export const abroad = (conditions, places) => min(floor(most * flying(conditions) + .4), floor(places / 2))

// Which one turns up next. `offers` says how many places of each sort there are within reach.
export function pick({ season }, x, z, offers, roll, count = () => 0) {
  const weigh = d => {
    if (!d.common[season] || count(d.id) >= d.few || d.sits.length && !d.sits.some(sort => offers[sort])) return 0
    // Those that fly up and down need water to do it over.
    if (!d.sits.length && !(offers.pad || offers.stalk)) return 0
    const away = min(...finds.map(([id, a, b]) => id === d.id ? hypot(a - x, b - z) : Infinity))
    return d.common[season] * (away < 12 ? 16 : away < 60 ? 4 : 1)
  }
  let left = roll * dragonflies.reduce((sum, d) => sum + weigh(d), 0)
  for (const d of dragonflies) if (weigh(d) && (left -= weigh(d)) < 0) return d
}

// The demoiselle needs running water. The only one on the map was 43 m from this brook.
export const besideBrook = (x, z) => x > 300 && x < 352 && z > -140 && z < 20

// Places to sit: dry stalks at the bank and in the shallows, bare ground beside the water, leaves on it
// where lilies lie, and low leaves beside a brook. Each square of a few steps has one or none, and everybody finds the same.
// `water` is waterField, `lilies` the share of the water under leaves, `brook` how far the next running
// water is, `free` whether nothing else stands there, and `bare` whether nothing grows there.
const step = 2.2, around = [[0, 0], [1.1, .4], [-.6, 1.2], [-1.5, -.7], [.5, -1.6], [2, -1.1]]
export function perches({ water, ground, lilies = () => 0, brook = () => Infinity, free = () => true, bare = () => false }) {
  const squares = new Map()
  const afloat = (x, z) => [[.3, 0], [-.3, 0], [0, .3], [0, -.3]].every(([u, v]) => water(x + u, z + v))
  function square(i, j) {
    const key = i * 65536 + j
    let spot = squares.get(key)
    if (spot !== undefined) return spot
    spot = null
    const x = step * (i + hash(i, j, 701)), z = step * (j + hash(i, j, 702)), lot = hash(i, j, 703), size = hash(i, j, 704), turn = 6.283 * hash(i, j, 705)
    const lake = water(x, z)
    if (lake) {
      if (lilies(x, z) > .22) {
        if (lot < .55 && afloat(x, z)) spot = leaf(x, lake.level, z, .07 + .05 * size, turn)
      } else if (lake.depth < .3 && lot < .4) spot = stalk(x, lake.level, z, .28 + .34 * size, turn)
    } else {
      const bank = water.shore(x, z)
      if (bank && lot < .3 && bare(x, z)) spot = { sort: 'bare', x, y: ground(x, z), z }
      else if (bank && bank.away < 2.4) {
        if (lot < .42 && free(x, z)) spot = stalk(x, ground(x, z), z, .62 + .42 * size, turn)
      } else if (lot < .5 && brook(x, z) < 3.2 && free(x, z)) spot = stalk(x, ground(x, z), z, .4 + .35 * size, turn, 'leaf')
    }
    squares.set(key, spot)
    return spot
  }
  // Half a dozen seats wherever one was photographed. The banks of the map are not quite those of the real ponds,
  // so a leaf on the water moves to the nearest lilies.
  const marked = []
  const mark = n => marked[n] ??= around.flatMap(([u, v], k) => {
    const [kind, a, b, sort] = finds[n]
    for (let far = 0; far < 14; far += 1.4) for (let i = 0; i < (far ? 8 : 1); i++) {
      const turn = .785 * i + n + k, x = a + u + far * Math.sin(turn), z = b + v + far * Math.cos(turn), lake = water(x, z)
      if (sort === 'pad' ? !lake || lilies(x, z) < .22 || !afloat(x, z) : lake || !free(x, z)) continue
      const size = hash(n, k, 707)
      return [sort === 'pad' ? leaf(x, lake.level, z, .075 + .05 * size, turn, kind) : stalk(x, ground(x, z), z, sort === 'leaf' ? .5 + .3 * size : .5 + .4 * size, turn, sort, kind)]
    }
    return []
  })
  return {
    around(x, z, r) {
      // A long walk along the water comes past thousands of squares.
      if (squares.size > 20000) squares.clear()
      const found = finds.flatMap(([, a, b], n) => hypot(a - x, b - z) < r + 17 ? mark(n).filter(spot => hypot(spot.x - x, spot.z - z) < r) : [])
      for (let i = floor((x - r) / step); i <= (x + r) / step; i++) for (let j = floor((z - r) / step); j <= (z + r) / step; j++) {
        const spot = square(i, j)
        if (spot && hypot(spot.x - x, spot.z - z) < r) found.push(spot)
      }
      return found
    },
  }
}
// The leaf of a lily has a notch on the side of `turn`. They sit on the other half of it.
const leaf = (x, level, z, size, turn, kind) => ({ sort: 'pad', kind, x, y: level + .0025, z, size, turn, tip: [x - Math.sin(turn) * .35 * size, level + .0025, z - Math.cos(turn) * .35 * size] })
// A stem leans a little. The seat is its upper end.
function stalk(x, y, z, high, turn, sort = 'stalk', kind) {
  const lean = .05 + .16 * hash(x, z, 706)
  return { sort, kind, x, y, z, high, turn, lean, tip: [x + Math.sin(turn) * Math.sin(lean) * high, y + Math.cos(lean) * high, z + Math.cos(turn) * Math.sin(lean) * high] }
}
export const seatOf = spot => spot.tip ?? [spot.x, spot.y, spot.z]
