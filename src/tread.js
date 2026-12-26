// How the ground answers the feet. Asphalt, floors, short grass and trodden earth are firm:
// walking there is as it always was. Everything else changes a few of these:
//   walk, run  the share of the usual pace that is left
//   push       how quickly the legs reach that pace, per second
//   sink       how deep the boots go in, in metres
//   mire       how much deeper they settle while standing still
//   hold       how fast the soles can change the speed, in metres a second squared
//   spring     the share of a jump that is left
//   rough      how much more the view moves with each step
import { raining } from './conditions.js'
import { flooring } from './footing.js'

const { max, min } = Math
const mix = (a, b, t) => a + (b - a) * t
export const firm = { walk: 1, run: 1, push: 20, sink: 0, mire: 0, hold: Infinity, spring: 1, rough: 0 }
// Below this hold a sole can shoot away. Mossy stones by the water are far below it,
// gravel and packed snow only make a runner skid.
export const slick = 8

// Between firm and the numbers given, for ground that is only partly so.
const partly = (feel, t) => Object.fromEntries(Object.keys(firm).filter(k => k !== 'hold').map(k => [k, mix(firm[k], feel[k] ?? firm[k], t)]))

const soft = {
  // Dry sand runs away under every step. Wet sand by the water carries like a path.
  sand: { walk: .66, run: .54, push: 8, sink: .07, spring: .86, hold: 16 },
  bog: { walk: .6, run: .44, push: 7, sink: .11, mire: .09, spring: .74, hold: 16 },
  // A cushion of moss and needles.
  litter: { sink: .018 },
}
const snow = {
  deep: { walk: .78, run: .64, push: 10, sink: .11, spring: .87, hold: 16 },
  // Under the trees less of it reaches the ground.
  wood: { walk: .85, run: .74, push: 12, sink: .08, spring: .92, hold: 16 },
  packed: { hold: 13 },
}
// Loose stones roll under a runner. Between the rails they are as large as a fist.
const loose = { gravel: { hold: 24, rough: .3 }, ballast: { walk: .86, run: .7, hold: 18, sink: .02, rough: 1 } }
// How well a sole holds in rain.
const inRain = { grass: 18, earth: 13, leaves: 10, litter: 22, gravel: 20, ballast: 13 }

// `wet` is 1 in rain, `damp` is 1 at the edge of a lake or a brook, and `depth` is the
// water of a brook above the feet.
function bare(kind, { season = 1, wet = 0, damp = 0, depth = 0 }) {
  if (kind === 'brook') {
    // The water pushes against the shins, and the stones of the bed are round and slimy.
    const deep = min(1, depth / .6)
    return { ...firm, walk: 1 - .5 * deep, run: 1 - .68 * deep, push: 11, hold: 6, spring: 1 - .25 * deep, rough: .6 }
  }
  if (season === 3) {
    if (kind === 'stone') return { ...firm, sink: .03, hold: mix(10, 5, damp) }
    if (kind === 'sand' || kind === 'grass' || kind === 'bog') return { ...firm, ...snow.deep }
    if (kind === 'litter' || kind === 'leaves') return { ...firm, ...snow.wood }
    return { ...firm, ...loose[kind], ...snow.packed }
  }
  // Rock by the water never quite dries, and moss and algae live on it. Elsewhere it holds
  // well until it rains.
  if (kind === 'stone') return { ...firm, hold: damp || wet ? min(40 * .27 ** wet, 40 * .09 ** damp) * (1 - .2 * wet * damp) : Infinity }
  if (kind === 'wood') return { ...firm, hold: damp || wet ? min(40 * .16 ** wet, 40 * .25 ** damp) : Infinity }
  if (kind === 'sand') return { ...firm, ...partly(soft.sand, 1 - .82 * max(damp, .7 * wet)), hold: soft.sand.hold }
  const hold = wet && inRain[kind] ? mix(60, inRain[kind], wet) : undefined
  const mud = kind === 'earth' && wet ? partly({ walk: .92, run: .86, sink: .025 }, wet) : undefined
  if (!soft[kind] && !loose[kind] && !hold && kind !== 'leaves') return firm
  return { ...firm, ...soft[kind], ...loose[kind], ...(kind === 'leaves' && { hold: 24, sink: .02 }), ...mud, ...(hold && { hold }) }
}

// Preserve the material and its natural cushioning for a fall. Only the
// response of a step depends on the pair being worn.
export function tread(kind, options = {}, ground) {
  const natural = bare(kind, options)
  const { shoes, season, wet } = options
  const snowy = season === 3 && natural.sink >= snow.wood.sink
  if (ground) {
    ground.kind = snowy ? 'snow' : kind
    ground.sink = natural.sink
  }
  if (shoes === 'rubber' && (kind === 'brook' || season !== 3 && (kind === 'bog' || kind === 'earth' && wet))) return firm
  if (shoes === 'felt' && (snowy || kind === 'sand')) return firm
  if (shoes === 'studs' && (kind === 'stone' || kind === 'wood')) return natural.sink ? { ...natural, hold: Infinity } : firm
  return natural
}

// 1 at the water's edge and within reach of its waves, 0 further off or higher up. `shore`
// is the nearest lake as { away, level }, `brook` the nearest stream as { dist, width, level }.
export function dampness(y, shore, brook) {
  const near = (away, above, reach) => max(0, min(1, (reach - away) / (.6 * reach))) * max(0, min(1, (1.3 - above) / .7))
  return max(shore ? near(shore.away, y - shore.level, 3.2) : 0, brook ? near(brook.dist - brook.width, y - brook.level, 1.6) : 0)
}

// How wet a rock is at a place, for hands and boots.
export const wetnessOf = ({ s, shore = () => null, brook = () => null }) => (x, y, z) =>
  max(raining(s.weather) ? 1 : s.weather === 'mist' ? .35 : 0, dampness(y, shore(x, z), brook(x, z)))

// What the walker of `s` stands on right now. `stand` comes from the walker itself.
export const treadOf = ({ s, underfoot, stand, shore = () => null, brook = () => null }) => ground => {
  const floor = flooring(s)
  if (floor) {
    if (ground) { ground.kind = floor; ground.sink = 0 }
    return firm
  }
  const here = stand(), kind = underfoot(s, false, here)
  const wet = raining(s.weather) ? 1 : s.weather === 'mist' ? .35 : 0
  const stream = brook(s.x, s.z)
  if (kind === 'brook') return tread(kind, { shoes: s.shoes, depth: stream ? stream.level - here.level : .2 }, ground)
  const damp = kind === 'stone' || kind === 'wood' || kind === 'sand' ? dampness(here.level, shore(s.x, s.z), stream) : 0
  return tread(kind, { season: s.season, shoes: s.shoes, wet, damp }, ground)
}
