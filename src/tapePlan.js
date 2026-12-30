import { deckId, cassettes, own, tapeIds } from './tapeList.js'
import { fitIds, fitting, toolOf } from './fitPlan.js'
import { spot } from './teaPlan.js'

// The cassette player on the dark desk in the room with the cacti, and the cassettes beside it.
// It was asked for. The kind, the place and the tunes are made up. It runs on batteries, so that
// there is music by candlelight too, and anywhere somebody carries it to. There is one of it on a
// walk, and everybody hears that one.
export { cassettes, deckId, own, tapeIds }
export const deckAt = [5.2, 1.235], casesAt = [5.235, 1.46], deskTop = 0.759
const { abs, atan2, hypot, round, sin, cos, PI } = Math
const desk = spot(deckAt, deskTop), ahead = spot([deckAt[0], deckAt[1] + 1])
// Where it belongs, with its front to the room.
export const home = { x: desk.x, y: desk.y, z: desk.z, a: atan2(ahead.x - desk.x, ahead.z - desk.z) }
// The cassettes of the house lie flat, one on top of another and one beside. The first one is in
// the player on a new visit, and on the right when it is not.
export const caseSpots = [[0.055, 0, 0.09], [0.052, 1, -0.12], [-0.07, 0, 0.2]].map(([dx, up, turn], i) => ({
  tape: i, ...spot([casesAt[0] + dx, casesAt[1] + (up ? 0.003 : 0)], deskTop + 0.0045 + 0.0092 * up), a: home.a - turn,
}))
// Seconds on one side. Then the key springs back up and the tape has wound back.
export const side = 300
// So long the hands are busy with the little door before the next tape begins. Whoever asks for
// less motion sees only the end of it.
export const swapping = 2.8, hurried = 0.9
// What is heard on the way: the door springs open, one cassette comes out and the other goes in,
// the door shuts and the key goes down. In seconds since the start.
export const beats = [[0.4, 'lid', 0.8], [0.85, 'shuffle', 0.7], [1.62, 'shuffle', 1], [2.08, 'closeLid', 1], [2.6, 'key', 1]]
// How far away one can still reach it, and how far it can be put down.
export const reach = 2.4, within = 3

// `by` is the number of whoever carries it. It stands at `x`, `y`, `z` otherwise, with its front to
// the way `a`. `old` is the cassette that is still being taken out, and `fit` the number of the part
// that has been put into the player.
export const fresh = () => ({ tape: 0, on: false, at: 0, swap: 0, old: null, fit: null, by: null, home: true, ...home })
export const playing = deck => deck.on && !(deck.swap > 0)
// With an aerial in it, it listens for as long as no tape runs.
export const listening = deck => !deck.on && !(deck.swap > 0) && !!toolOf(deckId, deck.fit)?.far
export const deeds = ['play', 'stop', 'take', 'put', 'give', 'swap', 'quick', 'left', 'fit', 'unfit']
// What `by` does with it. `what` is the place, the friend or the cassette.
export function apply(deck, act, by = 0, what) {
  const busy = deck.swap > 0, mine = deck.by === by
  if (act === 'play' || act === 'stop') {
    if (busy || deck.on === (act === 'play') || deck.by !== null && !mine) return false
    deck.on = act === 'play'
  } else if (act === 'take') {
    if (busy || deck.by !== null) return false
    Object.assign(deck, { by, home: false })
  } else if (act === 'put' || act === 'left') {
    if (!mine || !what) return false
    Object.assign(deck, { by: null, home: false }, what === 'home' ? { home: true, ...home } : what)
  } else if (act === 'give') {
    if (busy || !mine || !Number.isInteger(what) || what === by) return false
    deck.by = what
  } else if (act === 'swap' || act === 'quick') {
    if (busy || !mine || !cassettes[what] || what === deck.tape) return false
    Object.assign(deck, { old: deck.tape, tape: what, on: true, at: 0, swap: act === 'swap' ? swapping : hurried })
  } else if (act === 'fit') {
    if (busy || !mine || what === deck.fit || fitting(deckId, fitIds[what]) === undefined) return false
    deck.fit = what
    // The tape stops for an aerial, so that one hears what has changed.
    if (toolOf(deckId, what).far) deck.on = false
  } else if (act === 'unfit') {
    if (busy || !mine || deck.fit === null) return false
    deck.fit = null
  } else return false
  return true
}
// Moves the tape on. Returns whether the side has just come to its end.
export function wind(deck, dt) {
  if (deck.swap > 0) {
    deck.swap = Math.max(0, deck.swap - dt)
    if (!deck.swap) deck.old = null
    return
  }
  if (!deck.on || (deck.at += dt) < side) return
  Object.assign(deck, { on: false, at: 0 })
  return true
}
// Close enough to it, for somebody whose feet are at `y`.
export const reaches = (p, at, far = within) => hypot(p.x - at.x, p.z - at.z) < far && at.y - p.y > -1.7 && at.y - p.y < 2
// A thrown one comes down farther off, but not out of sight.
export const lands = (p, at) => at.home || hypot(p.x - at.x, p.z - at.z) < 32 && at.y - p.y < 9

const limit = 5000
const turned = a => atan2(sin(a), cos(a))
export const writePlace = ({ home, x, y, z, a }) => home ? 'home' : 'g' + [x * 100, y * 100, z * 100, turned(a) * 100].map(round).join()
export function readPlace(text) {
  if (text === 'home') return { home: true, ...home }
  if (!/^g(-?\d{1,6},){3}-?\d{1,3}$/.test(text)) return
  const [x, y, z, a] = text.slice(1).split(',').map(v => v / 100)
  if (abs(x) < limit && abs(z) < limit && abs(y) < 400 && abs(a) <= PI + 0.01) return { home: false, x, y, z, a }
}
// Which tape, whether it runs, for how many tenths of a second, where the player is, and what was just
// done. On its desk nothing is said about the place, as it was before anybody could carry it. With
// whoever carries it goes the ground under their feet. A time below zero is what is left of changing
// the cassette. A part in it comes after its place.
export function writeDeck(deck, act) {
  const { tape, on, at, swap, by, low, fit } = deck
  return `${tape} ${+on} ${swap > 0 ? -round(swap * 10) || -1 : round(at * 10)}${by !== null ? ' b' + by + (Number.isFinite(low) ? writePlace({ ...deck, home: false, y: low }) : '') : deck.home ? '' : ' ' + writePlace(deck)}${fit != null ? ' f' + fit : ''}${act ? ' ' + act : ''}`
}
const wire = new RegExp(`^(\\d{1,2}) ([01]) (-?\\d{1,4})(?: (b\\d(?:g[-\\d,]+)?|g[-\\d,]+))?(?: f(\\d))?(?: (${deeds.join('|')}))?$`)
export function readDeck(text) {
  const [, tape, on, at, place, fit, act] = typeof text === 'string' && wire.exec(text) || []
  if (at === undefined || !cassettes[tape] || at > side * 10 || -at > swapping * 10 || fit !== undefined && !toolOf(deckId, fit)) return
  const held = place?.[0] === 'b', spot = held ? place.slice(2) : place
  let where = spot ? readPlace(spot) : held ? {} : { home: true, ...home }
  if (!where) return
  if (held) where = { ...where, by: +place[1], home: false, ...(spot && { low: where.y }) }
  return { deck: { tape: +tape, on: on === '1', at: Math.max(0, at / 10), swap: Math.max(0, -at / 10), fit: fit === undefined ? null : +fit, by: null, ...where }, ...(act && { act }) }
}
// What a friend asks for: a deed, and the place, the friend or the cassette.
export const writeDeed = (act, what) => act + (what === undefined ? '' : ' ' + (act === 'put' ? writePlace(what) : what))
export function readDeed(text) {
  const [act, rest, more] = typeof text === 'string' ? text.split(' ') : []
  if (more !== undefined) return
  if (act === 'play' || act === 'stop' || act === 'take' || act === 'unfit') return rest === undefined ? { act } : undefined
  if (act === 'put') {
    const what = readPlace(rest ?? '')
    return what && { act, what }
  }
  if (act === 'fit' && /^\d$/.test(rest ?? '') && fitting(deckId, fitIds[rest]) !== undefined) return { act, what: +rest }
  if ((act === 'swap' || act === 'quick' || act === 'give') && /^\d{1,2}$/.test(rest ?? '') && (act === 'give' || cassettes[rest])) return { act, what: +rest }
}
