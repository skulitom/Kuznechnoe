import { spot } from './teaPlan.js'

// The cassette player on the dark desk in the room with the cacti, and three cassettes beside it.
// It was asked for. The kind, the place and the tunes are made up. It runs on batteries,
// so that there is music by candlelight too.
export const deckAt = [5.2, 1.235], casesAt = [5.235, 1.46], deskTop = 0.759
export const deckSpot = spot(deckAt, deskTop + 0.1), casesSpot = spot(casesAt, deskTop + 0.02)
export const cassettes = [
  { title: ['Гитара у костра', 'Campfire guitar'], color: 0xd9682c },
  { title: ['Вальс на озере', 'Lake waltz'], color: 0x2f6f9f },
  { title: ['Танцы в клубе', 'Club dance'], color: 0xb23a78 },
]
// Seconds on one side. Then the key springs back up and the tape has wound back.
export const side = 300
// The hand is busy with the little door for so long before the next tape begins.
export const swapping = 1.3

export const fresh = () => ({ tape: 0, on: false, at: 0, swap: 0 })
export const playing = deck => deck.on && !(deck.swap > 0)
export const deeds = ['play', 'stop', 'swap']
export function apply(deck, act) {
  if (act === 'play' && !deck.on) deck.on = true
  else if (act === 'stop' && deck.on) deck.on = false
  else if (act === 'swap' && !(deck.swap > 0)) Object.assign(deck, { tape: (deck.tape + 1) % cassettes.length, at: 0, swap: swapping })
  else return false
  return true
}
// Moves the tape on. Returns whether the side has just come to its end.
export function wind(deck, dt) {
  if (deck.swap > 0) return void (deck.swap = Math.max(0, deck.swap - dt))
  if (!deck.on || (deck.at += dt) < side) return
  Object.assign(deck, { on: false, at: 0 })
  return true
}

// Which tape, whether it runs, and for how many tenths of a second, then what was just done.
export const writeDeck = ({ tape, on, at }, act) => `${tape} ${+on} ${Math.round(at * 10)}${act ? ' ' + act : ''}`
export function readDeck(text) {
  const [, tape, on, at, act] = typeof text === 'string' && /^(\d) ([01]) (\d{1,4})(?: (play|stop|swap))?$/.exec(text) || []
  if (at === undefined || !cassettes[tape] || at > side * 10) return
  return { deck: { tape: +tape, on: on === '1', at: at / 10 }, ...(act && { act }) }
}
