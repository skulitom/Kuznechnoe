import { story } from './gameMode.js'
import { leaves } from './doorAudio.js'
import { casements } from './flatPlan.js'
import { lampNames } from './flatLamps.js'
import { drapeCovers } from './drapes.js'

// Everybody on a walk sees the same doors, windows and lamps. One digit each: shut,
// open, or open towards the street. A lamp is 1 while it is the other way from its usual.
// Whoever moves a door says so, and the host repeats the whole row afterwards, so nobody is
// left with an old one.
const sashes = Object.keys(casements)
const doors = leaves.map(({ open, at }) => ({ open, at, out: /Open$/.test(open) && open.replace(/Open$/, 'Out') }))
const row = new RegExp(`^[0-2]{${doors.length}}[01]{${sashes.length + lampNames.length}}$`)
const regular = doors.length + sashes.length + lampNames.length
const contacts = ['strandA', 'strandB', 'strandWire', 'strandLatch', 'foldOn', 'strandSpan', 'surveyOn', 'feederOn']
const contact = i => story() && contacts[i - regular]
const count = () => regular + (story() ? contacts.length : 0)
export function readDoors(text) {
  if (typeof text !== 'string' || !row.test(text.slice(0, regular))) return
  if (text.length === regular) return text.padEnd(count(), '0')
  // Earlier walks stored just the yard, then also the marsh and quarry.
  if (story() && [5, 7, contacts.length].includes(text.length - regular) && /^[01]+$/.test(text.slice(regular)))
    return text.padEnd(count(), '0')
}
export function readDoor(text) {
  const parts = /^(\d{1,2}) ([0-2])$/.exec(text), i = Number(parts?.[1]), way = Number(parts?.[2])
  // Only a whole town row (dawn or a different town) can release this contact.
  if (contact(i) === 'feederOn' && way !== 1) return
  if (parts && i < count() && (way < 2 || i < doors.length)) return [i, way]
}
const lampOf = i => lampNames[i - doors.length - sashes.length]
const keyOf = i => contact(i) || doors[i]?.at || (lampOf(i) ? 'lamp ' + lampOf(i) : 'window ' + sashes[i - doors.length])

export function sharedDoors(s, now = () => performance.now()) {
  if (story()) s.feederOn ??= false
  const wayOf = i => {
    if (contact(i)) return +!!s[contact(i)]
    const door = doors[i]
    if (door) return !s[door.open] ? 0 : door.out && s[door.out] ? 2 : 1
    return +!!(lampOf(i) ? s.lamps?.[lampOf(i)] : s.windows?.[sashes[i - doors.length]]?.open)
  }
  const row = () => Array.from({ length: count() }, (_, i) => wayOf(i))
  let last = row()
  const mine = new Map()
  // `settle` puts it where it is going at once, without a sound.
  function set(i, way, by, settle) {
    const door = doors[i]
    if (contact(i)) {
      s[contact(i)] = way > 0
    } else if (door) {
      s[door.open] = way > 0
      // A leaf that is already on its way keeps to its side.
      if (door.out && way && (settle || !s[door.at])) s[door.out] = way === 2
      if (settle) s[door.at] = +(way > 0)
    } else if (lampOf(i)) (s.lamps ??= {})[lampOf(i)] = way > 0
    else {
      const name = sashes[i - doors.length]
      // An older window request can arrive after a friend drew the curtains.
      if (!settle && way && drapeCovers(s, name)) return
      const sash = (s.windows ??= {})[name] ??= { open: false, swing: 0 }
      sash.open = way > 0
      if (settle) sash.swing = way
    }
    // Where it is heard from: whoever moved it stands beside it.
    ;(s.doorsBy ??= {})[keyOf(i)] = settle ? { x: Infinity, z: Infinity } : by ?? { x: Infinity, z: Infinity }
    last[i] = wayOf(i)
  }
  return {
    // What has been moved here since the last look.
    changes() {
      const moved = []
      for (let i = 0; i < last.length; i++) {
        const way = wayOf(i)
        if (!way === !last[i]) continue
        last[i] = way
        // The hour has put this lamp back to its usual, and does so for everybody.
        if (lampOf(i) && s.doorsBy?.[keyOf(i)]?.x === Infinity) continue
        mine.set(i, now())
        if (s.doorsBy) delete s.doorsBy[keyOf(i)]
        moved.push([i, way])
      }
      return moved
    },
    turn: (i, way, by) => set(i, way, by),
    row: () => row().join(''),
    // Leave alone what was moved here a moment ago: the host will hear of it.
    match(text, settle) {
      let moved = false
      ;[...text].forEach((digit, i) => {
        const way = +digit, here = settle ? wayOf(i) : last[i]
        if (way === here || (!settle && now() - (mine.get(i) ?? -Infinity) < 1200)) return
        // Both sides can have an open door and disagree on its direction.
        // Resolve that one silently without swinging it through a walker.
        set(i, way, null, settle || (here > 0 && way > 0))
        moved = true
      })
      return moved
    },
  }
}
