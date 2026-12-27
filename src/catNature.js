// What each cat is like, and how that shows. `bold` is how readily it comes to
// people, `chatty` how often it speaks, `lazy` how long it lies about, and
// the last three fields set pitch, recording family and the rise or fall
// in cents at the end of a call.
import { raining } from './conditions.js'
import { treats } from './cookPlan.js'
import { rodId } from './fishPlan.js'

// The diary describes the same milestones as the cats on the street.
export const recognition = 21, sprigTrust = 42, regularMeals = 2

export const natures = Object.fromEntries([
  // Ryzhik meets everybody at the shop door and walks along for a while.
  ['Ryzhik', .95, .9, .35, 1, 'rolled', 135],
  // Busya has seen many trains, and sleeps through most of them.
  ['Busya', .55, .45, .85, 1.1, 'round', -95],
  // Dymok would rather be asked twice.
  ['Dymok', .25, .3, .4, .96, 'raspy', -170],
  ['Marusya', .8, .6, .15, 1.19, 'bright', 120],
  // Barsik is the big tom from Vulkan. He gets up for sausage.
  ['Barsik', .5, .5, .9, .8, 'raspy', -130],
  ['Persik', .85, .8, .5, 1.04, 'round', 160],
  ['Sonya', .45, .25, 1, 1.13, 'airy', -160],
  // Sima lives by the pond and trusts nobody who runs.
  ['Sima', .12, .2, .3, .92, 'airy', 55],
  ['Luna', .5, .4, .5, 1.08, 'bright', -105],
  ['Iskra', .75, .65, .15, 1.22, 'tiny', 165],
  ['Nochka', .2, .25, .35, 1.02, 'rolled', -140],
  ['Snezhok', .8, .5, .3, .97, 'bright', 85],
  ['Plyushka', .6, .7, .95, .9, 'round', -155],
  ['Kaplya', .7, .9, .2, 1.15, 'tiny', 60],
  ['Tuman', .3, .15, .5, .87, 'raspy', -35],
  ['Luchik', .85, .7, .3, 1.06, 'rolled', 40],
  ['Metel', .4, .4, .1, 1.1, 'tiny', -105],
  ['Nyusha', .7, .5, .9, 1.05, 'airy', -45],
  // The hidden ones. Zaychik rides for free and keeps his voice down.
  ['Zaychik', .6, .55, .4, 1.18, 'tiny', -145],
  ['Pugovka', .65, .75, .35, 1.25, 'bright', -25],
  ['Tishka', .3, .2, .8, 1.01, 'airy', -115],
  ['Volt', .4, .35, .65, .89, 'rolled', -55],
  ['Vintik', .75, .85, .2, 1.12, 'round', 45],
  ['Kirpich', .35, .6, .7, .82, 'raspy', 115],
  // Ozornik knows exactly how long the chain is.
  ['Ozornik', .9, .95, .45, .94, 'rolled', 170],
  ['Ryska', .15, .3, .6, .98, 'round', -35],
  ['Ugolyok', .55, .65, .5, 1.03, 'raspy', 65],
].map(([name, bold, chatty, lazy, pitch, voice, bend]) => [name, { bold, chatty, lazy, pitch, voice, bend }]))

// The numbers go to friends. Append new actions so older walks keep their meaning.
export const acts = ['sit', 'wash', 'lie', 'doze', 'stretch', 'dash', 'stalk', 'irritated', 'startled', 'groom', 'nuzzle', 'carry', 'give']
export const [sit, wash, lie, doze, stretch, dash, stalk, irritated, startled, groom, nuzzle, carry, give] = acts.keys()
export const stretching = 1.9

// A warm, familiar place at the end of a particular street. Visitors
// who only come out in snow or rain look for shelter instead.
export const napSites = {
  Ryzhik: 'forecourt', Busya: 'office', Dymok: 'Dymok', Marusya: 'Marusya',
  Barsik: 'shopSteps', Persik: 'picnic', Sonya: 'clearing', Sima: 'causeway',
  Luchik: 'bust', Tuman: 'allotments', Luna: 'birches', Iskra: 'garden', Nochka: 'playground',
}
const pairs = [['Iskra', 'Luchik'], ['Dymok', 'Luchik'], ['Ryzhik', 'Iskra'], ['Ryzhik', 'Kaplya']]
export const companions = (a, b) => a !== b && pairs.some(pair => pair.includes(a) && pair.includes(b))

const between = (random, low, high) => low + (high - low) * random()

// How good the spot is for lying down: warm and dry, best of all in the sun.
export function comfort({ season, weather, timeOfDay }) {
  if (raining(weather) || weather === 'snow' || season === 3) return 0
  const hour = timeOfDay === 'night' ? .3 : timeOfDay === 'evening' ? .65 : 1
  return hour * (weather === 'clear' || weather == null ? 1 : .6) * (season === 1 ? 1 : .75)
}

// A cat that stops somewhere of its own accord does something with the time.
export function pastime({ lazy }, s, random, soft = comfort(s)) {
  const rest = lazy * soft, wants = [[sit, .5], [wash, .55], [lie, .7 * rest], [doze, 1.1 * rest]]
  let left = random() * wants.reduce((sum, [, weight]) => sum + weight, 0)
  const [act] = wants.find(([, weight]) => (left -= weight) < 0) ?? wants[0]
  const [low, high] = { [sit]: [3, 8], [wash]: [8, 14], [lie]: [10, 22], [doze]: [18, 38 + 20 * lazy] }[act]
  return { act, seconds: between(random, low, high) }
}

// What a person carries that a cat can smell.
export const offered = p => p.food && treats.has(p.food) && (p.foodLeft ?? p.left) > 0
// Somebody with a rod may have a fish before long.
export const angling = p => p.food === rodId

// Walking pace is 3.8 m/s and running is 8. Someone who stands still long
// enough, crouches or holds out food can be visited. The reach is in metres.
export function welcome({ bold }, { still, crouch, food }) {
  if (still < (crouch ? .4 : .7 + 2.2 * (1 - bold))) return
  // A shy one waits to be asked nicely.
  if (bold < .3 && !crouch && !food) return
  return {
    reach: 2.5 + 7.5 * bold + (crouch ? 3 : 0) + (food ? 6 : 0),
    // How likely it is to set off, for every second.
    rate: (.07 + .42 * bold) * (food || crouch ? 3 : 1),
  }
}
// Seconds of company, and how long it then keeps to itself.
export const interest = ({ bold }, random) => 13 + 24 * bold + 9 * random()
export const solitude = ({ bold }, random) => (55 + 60 * random()) * (1.35 - bold)
// Birds on the ground. How likely a cat is to try its luck, for every second
// that it can see one: a lively one often, a lazy one hardly ever.
export const sees = 12
export const keen = ({ lazy }) => .55 * (1 - lazy) ** 1.5
// It creeps up in short bouts and freezes in between, and springs from here.
export const springs = 1.9
// Running straight at a cat sends it off. A bold one only moves over late.
export const fright = ({ bold }) => 2.6 + 4.2 * (1 - bold)
