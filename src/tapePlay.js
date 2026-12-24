import { flatStep } from './flatPlan.js'
import { flatRoom } from './stairPlan.js'
import { apply, casesSpot, deckSpot, deeds, fresh, playing, readDeck, swapping, wind, writeDeck } from './tapePlan.js'

const { hypot } = Math

// Playing the cassettes in the flat. Everybody on a walk hears the same tape at the same place.
// The host has the last word.
export function tapePlay({ s, offBy, sound = () => {}, guest = () => false, send = () => {}, ask = () => false, clock = () => performance.now() }) {
  const deck = s.deck = fresh()
  let waiting = 0, last = clock()
  const far = p => hypot(p.x - s.x, p.z - s.z)
  function target() {
    if (s.mode !== 'walk' || s.wave || s.binoculars || s.stairStep !== flatStep || waiting > 0 || flatRoom(s.x, s.z) !== 'cactus' || far(deckSpot) > 1.7) return
    const box = offBy(deckSpot), cases = offBy(casesSpot)
    if (cases < box && cases < 0.17 && !(deck.swap > 0)) return { act: 'swap', next: apply({ ...deck, swap: 0 }, 'swap') && (deck.tape + 1) % 3, off: cases }
    if (box < 0.24) return { act: deck.on ? 'stop' : 'play', off: box }
  }
  function show(act) {
    sound(act === 'swap' ? 'cassette' : 'key', deckSpot, act === 'stop' ? 0.6 : 1)
  }
  function perform(act) {
    if (!apply(deck, act)) return false
    send(writeDeck(deck, act))
    show(act)
    return true
  }
  function use() {
    const found = target()
    if (!found) return
    if (!guest()) return perform(found.act) && found.act
    if (!ask(found.act)) return
    waiting = 1.5
    return found.act
  }
  // A friend asks, and is close enough to reach it.
  function requested(text, pose) {
    if (!deeds.includes(text)) return false
    catchUp()
    return hypot(deckSpot.x - pose.x, deckSpot.z - pose.z) < 2.2 && Math.abs(pose.y - deckSpot.y + 0.86) < 1.2 && perform(text)
  }
  function match(text) {
    const news = readDeck(text)
    if (!news) return false
    Object.assign(deck, news.deck, { swap: news.act === 'swap' ? swapping : 0 })
    waiting = 0
    if (news.act) show(news.act)
    return true
  }
  function step(dt) {
    last = clock()
    waiting -= dt
    const before = playing(deck)
    if (wind(deck, dt)) sound('key', deckSpot, 0.8)
    return (before || playing(deck)) && s.stairStep === flatStep && far(deckSpot) < 5
  }
  // A page in the background stands still, but its guests go on.
  function catchUp() {
    const gap = (clock() - last) / 1000
    if (gap > 0.5) step(gap)
  }
  return {
    target, use, requested, match, step, row: () => writeDeck(deck),
    status: () => ({ tape: deck.tape, playing: playing(deck), at: Math.round(deck.at), offer: target()?.act ?? null }),
  }
}
