import { story } from './gameMode.js'

// Stable bits in the player's save and on a shared walk. Friends can follow
// different parts of the same trail. Meeting the cat is personal.
export const trailBit = { prints: 1, thread: 2, spool: 4 }
export const wholeTrail = 7
export const validTrail = bits => Number.isInteger(bits) && bits > 0 && bits <= wholeTrail
export const tishkaSeen = bag => !!bag.tishkaTrail || bag.heard.has('Tishka') || bag.petted.has('Tishka')
export const canAnswerTishka = bag => bag.tishkaTrail === wholeTrail && bag.petted.has('Tishka') && !bag.knowsRecipe('signal')

export const canMarkPoster = (name, bag) => name === 'Tishka' && story() && canAnswerTishka(bag)

// An unbroken line from either end. Doubling back takes out a stitch.
// A different visitor's route never marks this poster.
export const trailStops = ['prints', 'thread', 'spool', 'cat']
const completed = new WeakMap()
export const markedRoute = (bag, line) => completed.get(line) === bag && canMarkPoster('Tishka', bag)

export function stairThread(bag) {
  if (!canMarkPoster('Tishka', bag)) return
  const path = []
  const line = {
    has: stop => path.includes(stop),
    get end() { return path.at(-1) },
    get complete() { return path.length === trailStops.length },
    touch(stop) {
      if (line.complete || !trailStops.includes(stop) || stop === line.end) return false
      const i = trailStops.indexOf(stop)
      if (path.length ? Math.abs(i - trailStops.indexOf(line.end)) !== 1 : i > 0 && i < trailStops.length - 1) return false
      if (stop === path.at(-2)) path.pop()
      else path.push(stop)
      if (line.complete) completed.set(line, bag)
      return true
    },
  }
  return line
}
