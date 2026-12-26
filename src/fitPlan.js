import { story } from './gameMode.js'
import { deckId } from './tapeList.js'

// A part goes into a thing, and the two are one tool from then on: one thing in the hand, with a
// name of its own, that can do what neither could before. Another part takes the place of the first,
// and the first comes back to the bag.
const { cos, hypot, max, min, atan2 } = Math

// The numbers of the parts go to friends, so new ones are added at the end.
export const fitIds = ['ferrit', 'katushka', 'dinamik']
// What a part makes of the thing it goes into. `far` is how many metres away the aerial still hears
// each kind of sender, and `beam` that it hears best straight ahead. `loud` is how much louder a
// tape plays, and `wide` how much farther away. What belongs to the `plot` fits only in the story.
const receiver = { plot: true, name: ['Приёмник', 'Receiver'], ask: ['приёмник', 'receiver'] }
export const tools = {
  [deckId]: {
    ferrit: { ...receiver, far: { call: 1400, stone: 140, bin: 9 }, beam: true },
    katushka: { ...receiver, far: { call: 170, stone: 60, bin: 9 } },
    dinamik: { name: ['Магнитофон с колонкой', 'Cassette player with a speaker'], ask: ['магнитофон с колонкой', 'cassette player with its speaker'], loud: 1.6, wide: 1.6 },
  },
}
// The number of a part that goes into a thing, or nothing if it does not fit.
export function fitting(host, part) {
  return Object.hasOwn(tools[host] ?? {}, part ?? '') && (story() || !tools[host][part].plot) ? fitIds.indexOf(part) : undefined
}
// What a thing has become with the part number `fit` in it.
export const toolOf = (host, fit) => tools[host]?.[fitIds[fit]]

// How long the hands take, in seconds: the old part comes out, the new one goes in, and a last look.
export function handling(old, part) {
  const out = old != null ? 0.6 : 0, into = out + (part != null ? 0.75 : 0)
  return { out, into, end: into + 0.5 }
}

// ----- What an aerial hears -----
export const senders = ['call', 'stone', 'bin']
const smooth = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
// How well something is heard that is `away` metres off and `turn` to the side of straight ahead.
export function heard(away, far, turn = 0, beam = false) {
  if (!(away < far)) return 0
  const level = 0.6 * (1 - away / far) ** 1.5 + 0.4 / (1 + (away / (far / 50)) ** 2) * min(1, (far - away) / (0.1 * far))
  return level * (beam ? 1 + smooth(3, 14, away) * (0.1 + 0.9 * max(0, cos(turn)) ** 4 - 1) : 1)
}
// The best of each kind of sender from a place, looking the way `yaw`. `places` has lists of { x, z }.
export function reception({ x, z }, yaw, tool, places) {
  const air = {}
  for (const kind of senders) {
    air[kind] = 0
    for (const p of places[kind] ?? []) {
      const dx = p.x - x, dz = p.z - z
      air[kind] = max(air[kind], heard(hypot(dx, dz), tool.far[kind], atan2(-dx, -dz) - yaw, tool.beam))
    }
  }
  return air
}
