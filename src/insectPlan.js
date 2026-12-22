// Which butterflies and bees live here, and when they fly. All of them are
// common on the Karelian Isthmus.
import { periods, seasons } from './conditions.js'

const { floor, min } = Math
export const mostButterflies = 10, mostBees = 12

// Wingspan in metres. How common each one is in spring, summer and autumn.
// Those that bask spread their wings in the sun, the others sit with them shut.
export const butterflies = [
  { id: 'brimstone', span: .056, common: [3, 1, 1.5], basks: false },
  { id: 'tortoiseshell', span: .048, common: [2, 2, 2], basks: true },
  { id: 'orangeTip', span: .043, common: [2.5, 0, 0], basks: false },
  { id: 'white', span: .057, common: [1.5, 3, 0], basks: false },
  { id: 'blue', span: .031, common: [0, 3, 0], basks: true },
  { id: 'peacock', span: .057, common: [1, 2, 1], basks: true },
  { id: 'admiral', span: .06, common: [0, 1, 2.5], basks: true },
  { id: 'mourningCloak', span: .067, common: [1.5, 0, 1], basks: true },
]
// Body length in metres. Bumblebees also work in the cool, honeybees wait for the sun.
export const bees = [
  { id: 'honeybee', length: .0135, common: 3, hardy: false },
  { id: 'whiteTailed', length: .019, common: 2, hardy: true },
  { id: 'carder', length: .016, common: 2, hardy: true },
]

const flight = {
  butterflies: { season: [.6, 1, .35, 0], hour: [.4, 1, .35, 0], sky: { clear: 1, overcast: .25 } },
  // Nothing they could visit is still in flower in autumn.
  bees: { season: [.7, 1, 0, 0], hour: [.7, 1, .5, 0], sky: { clear: 1, overcast: .6, mist: .25 } },
}
// From 0, when none fly, to 1 on a warm clear day. Rain and snow keep all of them in.
export function flying(kind, { season, weather, timeOfDay }) {
  const { season: warm, hour, sky } = flight[kind]
  return (warm[season] ?? 0) * (hour[periods.indexOf(timeOfDay)] ?? 0) * (sky[weather] ?? 0)
}
// How many there are around someone with this many places to land nearby.
export function abroad(conditions, places) {
  return {
    butterflies: min(floor(mostButterflies * flying('butterflies', conditions)), floor(places / 5)),
    bees: min(floor(mostBees * flying('bees', conditions)), floor(places / 4)),
  }
}
const winter = seasons.indexOf('Winter')
export function pick(kind, { season, weather, timeOfDay }, roll) {
  const sunny = weather === 'clear' && timeOfDay === 'daytime'
  const list = kind === 'butterflies' ? butterflies : bees
  const weigh = b => season === winter ? 0 : kind === 'butterflies' ? b.common[season] : b.hardy || sunny ? b.common : 0
  let left = roll * list.reduce((sum, b) => sum + weigh(b), 0)
  for (const b of list) if (weigh(b) && (left -= weigh(b)) < 0) return b
}
