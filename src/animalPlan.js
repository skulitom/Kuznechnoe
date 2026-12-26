// Which wild animals live here, where, and when they are about. All of them are common on
// the Karelian Isthmus. Friends on one walk find the same animals in the same places, but
// the places are made up.
import { raining } from './conditions.js'
import { hash } from './fallenSticks.js'
import { dice } from './snakePlan.js'
import { crumbIds } from './birdPlan.js'
import { treats } from './cookPlan.js'

const { floor, hypot } = Math

// `shy` is how close somebody may come at a walk, in metres, and `pace` how fast it flees, in
// metres a second. `sight` is how far off it is still drawn.
export const animals = {
  squirrel: { shy: 4.2, pace: 3.6, sight: 62, ru: 'белку', en: 'the squirrel' },
  hedgehog: { shy: 1.7, pace: .3, sight: 38, ru: 'ежа', en: 'the hedgehog' },
  hare: { shy: 15, pace: 10.5, sight: 130, ru: 'зайца', en: 'the hare' },
  elk: { shy: 36, pace: 4.6, sight: 230, ru: 'лося', en: 'the elk' },
  cow: { shy: 0, pace: 1.5, sight: 330, ru: 'корову', en: 'the cow' },
}
// Those that are kept in the yards at the edge of town: see backyardPlan.js.
export const kept = {
  dog: { sight: 120, ru: 'собаку', en: 'the dog' },
  hen: { sight: 80, ru: 'кур', en: 'the hens' },
}
export const creatures = { ...animals, ...kept }

const [autumn, winter] = [2, 3]
const dark = s => s.timeOfDay === 'evening' || s.timeOfDay === 'night'
const about = {
  // They stay in the nest at night and in the wet.
  squirrel: s => s.timeOfDay !== 'night' && !raining(s.weather),
  // They sleep all winter and come out at dusk.
  hedgehog: s => s.season < winter && dark(s) && s.weather !== 'snow' && s.weather !== 'thunderstorm',
  hare: s => s.weather !== 'thunderstorm',
  elk: s => s.weather !== 'thunderstorm' && (s.timeOfDay !== 'daytime' || s.weather === 'mist'),
  cow: s => s.season < winter && s.timeOfDay !== 'night' && s.weather !== 'snow' && s.weather !== 'thunderstorm',
}
export const isAbout = (kind, s) => about[kind](s)
// By day a hare lies low and trusts its coat. It feeds from dusk to dawn, and in the mist.
export const hiding = s => s.timeOfDay === 'daytime' && s.weather !== 'mist'
// Grey squirrels and white hares in winter, and antlers from summer until they drop.
export const coatOf = (kind, s) => kind === 'elk' ? s.season === 1 || s.season === autumn : s.season === winter

// What each of them takes from a hand.
const likes = {
  squirrel: new Set(['semechki', 'kozinaki', 'arahis', 'hanging-peanuts', 'shcherbet']),
  hedgehog: treats,
  dog: treats,
  hen: new Set(crumbIds),
  cow: new Set([...crumbIds.filter(id => !/^(sweets|semechki)/.test(id)), 'carrot']),
}
export const eats = (kind, food) => !!food && !!likes[kind]?.has(food)
export const likesOf = kind => likes[kind] ?? new Set()

// One home to a square at most, `cell` metres across.
export const homes = {
  squirrel: { cell: 40, share: .6, salt: 401 },
  hedgehog: { cell: 36, share: .5, salt: 411 },
  hare: { cell: 96, share: .6, salt: 421 },
}
// One familiar hedgehog under the wire by the sheds on the lane from
// Novostroyek to the church. It visits the opposite verge and doubles back.
export const gardenRound = [
  [1265.85, 257.65], [1264.8, 257.9], [1262.65, 257.56], [1261.85, 258.45],
  [1260.4, 259.25], [1259.9, 261.22], [1260.78, 260.69], [1262.85, 259.68],
  [1264.97, 259.76], [1266.05, 259.22],
].map(([x, z]) => ({ x, z }))

export function homeIn(kind, i, j, s, place) {
  const { cell, share, salt } = homes[kind]
  if (!isAbout(kind, s)) return
  if (kind === 'hedgehog') {
    const { x, z } = gardenRound[0]
    if (i === floor(x / cell) && j === floor(z / cell)) {
      if (place(x, z, kind)) return { id: `${kind} ${i} ${j}`, kind, x, z, seed: hash(i, j, salt + 3), garden: true }
      return
    }
  }
  // The hare and the hedgehog are never long in one place.
  const hour = kind === 'squirrel' ? 0 : ['morning', 'daytime', 'evening', 'night'].indexOf(s.timeOfDay) + 5 * s.season
  if (hash(i, j + 97 * hour, salt) > share) return
  for (let go = 0; go < 7; go++) {
    const x = (i + .1 + .8 * hash(i * 7 + go, j + 31 * hour, salt + 1)) * cell, z = (j + .1 + .8 * hash(i * 7 + go, j + 31 * hour, salt + 2)) * cell
    if (place(x, z, kind)) return { id: `${kind} ${i} ${j}`, kind, x, z, seed: hash(i, j, salt + 3) }
  }
}

// An elk comes out at the edge of a forest. `edge` tells whether a place will do and which way
// the trees are. Only a few places have one on any day.
export const elkPerDay = 5
export function elkPlaces(edge, { x0 = -2300, z0 = -2500, x1 = 2300, z1 = 2300, step = 115 } = {}) {
  const found = []
  for (let i = 0; x0 + i * step < x1; i++) for (let j = 0; z0 + j * step < z1; j++) for (let go = 0; go < 12; go++) {
    const x = x0 + (i + hash(i + 50 * go, j, 431)) * step, z = z0 + (j + hash(i + 50 * go, j, 432)) * step, to = edge(x, z)
    if (to === undefined) continue
    found.push({ id: `elk ${i} ${j}`, kind: 'elk', x, z, to, seed: hash(i, j, 433) })
    break
  }
  return found
}
export function elkOut(places, day, count = elkPerDay) {
  const roll = dice(day * 6151 + 29), left = [...places], out = []
  while (left.length && out.length < count) {
    const [p] = left.splice(floor(roll() * left.length), 1)
    if (out.every(o => hypot(o.x - p.x, o.z - p.z) > 500)) out.push(p)
  }
  return out
}
