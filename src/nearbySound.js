import { surfaces } from './stepAudio.js'

// Cues describe a single contact. Position and the item in hand already
// arrive with the walker's pose. Never accept sample names or volume.
export const maxEarshot = 24
const items = new Set(['wrapper', 'uncap', 'fizz', 'clink', 'crunch', 'munch', 'sip', 'tear', 'rustle', 'squirt', 'breath'])
export const handCue = kind => items.has(kind)
export function readCue(text) {
  if (text === 'bikeBell' || handCue(text)) return { kind: text }
  const match = /^(step|land) ([a-z]+) ([0-8])$/.exec(text)
  if (!match || !(match[2] === 'snow' || match[2] === 'ice' || surfaces.includes(match[2]))) return
  return { surface: match[2], pace: +match[3], landing: match[1] === 'land' }
}

// Short sounds stay put where they happened. A floor between walkers
// softens them too, even if their markers overlap on the map.
export function earshot(listener, y, friend, room, otherRoom, cue) {
  const dx = friend.x - listener.x, dz = friend.z - listener.z, dy = friend.y - y
  const distance = Math.hypot(dx, dz, dy)
  // Food and small objects have individual ranges in forageLevel.
  let fade = 1
  if (cue.surface) {
    const reach = cue.landing ? maxEarshot : friend.crouch > .3 ? 7 : 11 + 1.5 * cue.pace
    fade = Math.max(0, 1 - distance / reach) ** 2
  }
  const through = room !== otherRoom || (room && Math.abs(dy) > 2.3)
  const pan = .85 * (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / Math.max(1, Math.hypot(dx, dz))
  return { distance, pan, gain: fade * (through ? .28 : .88), dull: through ? 1050 : 18000 / (1 + .16 * distance) }
}
