import { food } from './foodPlan.js'
import { couches, flatDepth, flatStep } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairPoint } from './stairPlan.js'

// Tea at the kitchen table: the kettle on the worktop, the porcelain teapot,
// and a place for the glass of everybody who can sit there, in the order of
// the seats, with one to spare by the door. Whoever sits down leans over most
// of this small table. The places are where a glass can still be seen.
// Measured across the room and along it, like the furniture.
export const kitchenCarton = { food: 'rest-petmol', packKey: 'milk-carton' }
export const kettleAt = [.4, -3.95], teapotAt = [2.56, -4.725]
export const worktop = .91, tableTop = .758
// The china bowl already on the table, just behind the striped mug.
export const sugarAt = [2.67, -4.565]
export const lumpDrop = .56, lumpTime = .82
export const teaOrder = n => n === 0 || n === 1 || n === 2
export const places = [[2.475, -4.56], [2.82, -4.9], [2.46, -4.9], [2.577, -4.535], [2.34, -4.18]]
export const glass = 'home-tea', full = food(glass).portions
// Room on the near side for a personal place setting. Leave the shared
// glasses, including the spare on the corner, available for pouring.
export const breakfastAt = [2.55, -4.25], mealAt = [2.63, -4.4]
// Same order as the seasons on the dial. A new story starts in summer.
export const plateNames = {
  'home-borsch': ['борщ', 'свой', 'borscht'],
  'home-pancakes': ['блины', 'свои', 'pancakes'],
  'home-peppers': ['фаршированные перцы', 'свои', 'stuffed peppers'],
  'home-olivier': ['оливье', 'своё', 'Olivier salad'],
}
export const breakfastDishes = Object.keys(plateNames)
export function mealPrompt(id, own) {
  const [name, pronoun, dish] = plateNames[id]
  return own ? [`Взять ${pronoun} ${name}`, `Take your ${dish}`] : [`Взять ${name}`, `Take the ${dish}`]
}
export const matAt = [2.584, -4.325]
// The small linen runners fit between the candle, biscuits and spare glass.
// Each colour keeps its own place, even when somebody leaves the walk.
export const breakfastPlaces = [
  { cup: [2.533, -4.28], meal: [2.619, -4.195] },
  { cup: [2.351, -4.515], meal: [2.504, -4.455] },
  { cup: [2.323, -4.29], meal: [2.434, -4.235] },
  { cup: [2.716, -4.39], meal: [2.601, -4.365] },
]
// How many glasses one pot makes.
export const potful = 6

// Seconds: until the water boils, for the kettle to fill the teapot and go
// back, and for one glass. `flow` is while something runs from the spout.
export const boilTime = 6
export const spans = { brew: { time: 3.4, flow: [1, 2.3] }, pour: { time: 1.9, flow: [.55, 1.4] } }

// Seconds for which a glass or the pot still steams.
export const steaming = 150

export const spot = ([x, d], y = 0) => {
  const [a, b] = stairPoint(halfWidth + x, -flatDepth - d)
  return { x: a, y: stairBay.sill + flatStep * rise + y, z: b }
}

// Whose place it is, by the middles of the seats.
export const chairs = couches.filter(c => c.room === 'kitchen').map(c => spot([c.x, c.d]))

// What everybody on the walk shares: how long the kettle has been on, the
// glasses left in the pot, and how much is in each glass on the table.
export const fresh = () => ({ boil: null, pot: 0, cups: places.map(() => 0) })
export const hot = tea => tea.boil !== null && tea.boil >= boilTime

// Does one thing, if it can be done.
export function apply(tea, act, place) {
  if (act === 'boil' && tea.boil === null && !tea.pot) tea.boil = 0
  else if (act === 'brew' && hot(tea)) Object.assign(tea, { boil: null, pot: potful })
  else if (act === 'pour' && tea.pot && tea.cups[place] === 0) {
    tea.pot--
    tea.cups[place] = full
  } else if (act === 'take' && tea.cups[place]) tea.cups[place] = 0
  else return false
  return true
}

const deed = /^(boil|brew|(pour|take) (\d))$/
export function readDeed(text) {
  const [, whole, act = whole, place] = deed.exec(text) ?? []
  if (whole && (place === undefined || places[place])) return { act, ...(place !== undefined && { place: +place }) }
}
export const writeDeed = ({ act, place }) => act + (place === undefined ? '' : ' ' + place)

// The kettle in tenths of a second, the pot and the glasses. After that, what
// has just been done and by whom.
export const writeTea = ({ boil, pot, cups }) => `${boil === null ? '-' : Math.min(999, Math.round(boil * 10))} ${pot} ${cups.join('')}`
export function readTea(text) {
  if (typeof text !== 'string') return
  const [, boil, pot, cups, slot, what] = /^(-|\d{1,3}) (\d) (\d+)(?: ([0-3]) ([a-z]+(?: \d)?))?$/.exec(text) ?? []
  if (!cups || cups.length !== places.length || pot > potful || [...cups].some(n => n > full)) return
  const tea = { boil: boil === '-' ? null : boil / 10, pot: +pot, cups: [...cups].map(Number) }
  if (!what) return { tea }
  const done = readDeed(what)
  return done && { tea, done: { ...done, by: +slot } }
}
