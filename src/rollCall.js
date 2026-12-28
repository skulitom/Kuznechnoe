import { crewLanding } from './crewLanding.js'
import { story } from './gameMode.js'
import { tr } from './language.js'
import { clues } from './questTracker.js'
import { absent, columns, rows } from './rollDrawing.js'
import { reach, topOf } from './summitPlan.js'
import { surveyPoint } from './surveyPlan.js'

const hill = topOf('school')
export const atBook = s => Math.hypot(s.x - hill.x, s.z - hill.z) < reach
export function classReceipt(s, bag) {
  return story() && !!s.watch && bag.neural && !!(bag.receipt || s.discoveries & clues.receipt)
}

const inFrame = i => Number.isInteger(i) && i >= 0 && i < columns * rows

// The gap stays put on the paper. One row below, one place away, on
// whichever side of the chair the light falls.
export function shadowOf(chair, side) {
  if (!inFrame(chair) || (side !== -1 && side !== 1)) return
  const col = chair % columns + side
  if (col >= 0 && col < columns && chair + columns < rows * columns) return chair + columns + side
}

// Keep the walk into the quarry. These seats overlook the recorder
// from outside its visit radius. Each reader has a clear step forwards.
export const hillside = [-.62, .62, -1.86, 1.86].flatMap(u => [-.62, .62].map(v => {
  const x = 1000 + u, z = -1488 + v
  return { x, z, yaw: Math.atan2(x - surveyPoint.x, z - surveyPoint.z), pitch: .244, stairStep: 0 }
}))

export function rollCall(s, bag) {
  const day = s.watch.day
  let side = 1, chair = 1, done = false
  const stamped = bag.knows('class-seat')
  if (stamped) chair = absent - columns - side
  const aligned = () => shadowOf(chair, side) === absent
  const valid = () => !done && classReceipt(s, bag) && s.watch.day === day && s.mode === 'walk' && atBook(s)
  return {
    get chair() { return chair },
    get side() { return side },
    get shadow() { return shadowOf(chair, side) },
    get aligned() { return aligned() },
    move(i) {
      if (!valid() || !inFrame(i) || chair === i) return false
      chair = i
      return true
    },
    switchLamp() {
      if (!valid()) return false
      side = -side
      return true
    },
    get signed() { return bag.signed.has('school') },
    sign(book) {
      return valid() && aligned() && !this.signed && book.target() === hill && book.sign('school')
    },
    board(book, player, others, slot, blocked) {
      if (!valid() || !aligned() || !this.signed || book.target() !== hill) return
      const error = blocked()
      if (error) return { error }
      const at = crewLanding(hillside, player, others, slot, atBook, 36, .66)
      if (!at) return { error: tr('На склоне занято. Звонок подождёт.', 'The slope is crowded. The bell can wait.') }
      done = true
      return { at: { ...at, flashlight: s.flashlight, fov: s.fov, autoLens: s.autoLens } }
    },
  }
}
