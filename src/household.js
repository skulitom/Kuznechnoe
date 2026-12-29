import { kitchenAccessible, kitchenClear, kitchenPoint, kitchenReach, kitchenStores } from './kitchenStore.js'
import { partySize } from './partyPlayers.js'
import { yardGate } from './yardGate.js'

const validSlot = n => Number.isInteger(n) && n >= 0 && n < partySize
const token = /^[1-9]\d{0,7}$/
const storeIndex = i => Number.isInteger(i) && i >= 0 && i < kitchenStores.length

// The host decides what moves and who takes the last item. A saved row or
// late join only describes the room, it can never give anyone a second item.
export function household({
  s, guest = () => false, slot = () => 0, others = () => [], send = () => {}, ask = () => false,
  fits = () => true, take = () => {}, overflow = take, refuse = () => {}, sound = () => {},
  terrain = () => 0, reduced = false,
}) {
  let waiting, serial = 0
  const offers = new Map(), accepted = new Map()
  function cancel() {
    waiting = undefined
    offers.clear()
    accepted.clear()
  }
  function fresh() {
    cancel()
    for (const { open, at, taken } of kitchenStores) {
      s[open] = s[taken] = false
      s[at] = 0
    }
    s.yardGateOpen = s.yardGateOut = false
    s.yardGateSwing = 0
  }
  fresh()

  // One pair of digits per drawer (open, taken), then the gate (shut, in, out).
  const row = () => kitchenStores.flatMap(({ open, taken }) => [+s[open], +s[taken]]).join('') +
    (s.yardGateOpen ? s.yardGateOut ? 2 : 1 : 0)
  function moveGate(open, out, settle) {
    if (!settle && open !== s.yardGateOpen) sound('clunk', yardGate.handle(s, terrain))
    if (open || settle) s.yardGateOut = out
    s.yardGateOpen = open
    if (settle) s.yardGateSwing = +open
    else if (reduced) yardGate.advance(s, 0, true, others())
  }
  function move(i, open, settle) {
    const store = kitchenStores[i]
    if (!settle && open !== s[store.open]) sound('clunk', kitchenPoint(i, open ? 'open' : 'close'))
    s[store.open] = open
    // A live reply may arrive after somebody moved into the aisle.
    // Leave it to advanceKitchen to finish once they step away.
    if (settle || reduced && kitchenClear(s, i, others(), open)) s[store.at] = +open
  }
  function change(act, i, pose) {
    const local = pose === s, crowd = local ? others() : others().filter(p => p.slot !== pose.slot)
    if (act === 'gate') {
      const open = i === 1
      if (i > 1 || open === s.yardGateOpen || s.yardGateSwing !== +s.yardGateOpen ||
          pose.y != null && Math.abs(pose.y - yardGate.level(terrain)) > 1.25) return false
      const out = open ? yardGate.outward(pose.x, pose.z) : s.yardGateOut
      const actor = local ? s : { ...pose, yardGateOpen: s.yardGateOpen, yardGateOut: s.yardGateOut, yardGateSwing: s.yardGateSwing }
      if (!yardGate.valid(actor, open, out, local ? crowd : [s, ...crowd])) return false
      if (guest()) return ask('gate ' + i)
      moveGate(open, out)
    } else {
      if (act !== 'open' && act !== 'close') return false
      const open = act === 'open', store = kitchenStores[i]
      if (!storeIndex(i) || open === s[store.open] || s[store.at] !== +s[store.open] || !kitchenReach(pose, i, act) ||
          !kitchenClear(s, i, local ? crowd : [...crowd, pose]) || offers.has(i)) return false
      if (guest()) return ask(act + ' ' + i)
      move(i, open)
    }
    send(row() + ' live')
    return true
  }
  function available(pose, i) {
    return kitchenAccessible(s, i) && kitchenReach(pose, i, 'take')
  }
  function room(i) {
    if (fits(kitchenStores[i].item)) return true
    refuse()
    return false
  }
  function use(what) {
    if (!what) return false
    const { act, index: i } = what
    if (act === 'gate') return what.open === s.yardGateOpen && change(act, +!what.open, s)
    if (act !== 'take') return change(act, i, s)
    if (waiting || !storeIndex(i) || offers.has(i) || !available(s, i) || !room(i)) return false
    if (guest()) {
      serial = serial % 99999999 + 1
      waiting = { i, id: String(serial), left: 3 }
      if (ask('take ' + i + ' ' + serial)) return true
      waiting = undefined
      return false
    }
    const { item, taken } = kitchenStores[i]
    const at = kitchenPoint(i, 'take')
    if (take(item, at) === false) return false
    s[taken] = true
    sound('rustle', at)
    send(row() + ' live')
    return true
  }

  // A guest can fill their bag while waiting for the host. Hold the item
  // briefly, but leave it in the drawer until that guest confirms room.
  function requested(text, pose, by) {
    if (guest() || !validSlot(by) || by === slot() || !Number.isFinite(pose?.x) ||
        !Number.isFinite(pose.z) || !Number.isFinite(pose.y) || typeof text !== 'string') return false
    const parts = /^([a-z]+) ([0-2])(?: (\d+))?$/.exec(text)
    if (!parts) return false
    const [, act, index, id] = parts, i = +index
    if (!id) return change(act, i, { ...pose, slot: by })
    if (!token.test(id)) return false
    const offer = offers.get(i)
    if (act === 'take') {
      if (offer || !available(pose, i)) return false
      offers.set(i, { by, id, left: 3 })
      send('offer ' + i + ' ' + by + ' ' + id)
      return true
    }
    if ((act !== 'accept' && act !== 'release') || offer?.by !== by || offer.id !== id) return false
    offers.delete(i)
    if (act === 'release') return true
    if (!available(pose, i)) return false
    s[kitchenStores[i].taken] = true
    sound('rustle', kitchenPoint(i, 'take'))
    send(row() + ' live ' + i + ' ' + by + ' ' + id)
    return true
  }
  function match(text) {
    if (typeof text !== 'string') return false
    const offer = /^offer ([0-2]) (\d) ([1-9]\d{0,7})$/.exec(text)
    if (offer) {
      const [, index, by, id] = offer, i = +index
      if (!guest() || +by !== slot() || waiting?.i !== i || waiting.id !== id || accepted.get(i) === id) return false
      if (!available(s, i) || !room(i)) {
        waiting = undefined
        ask('release ' + i + ' ' + id)
        return true
      }
      // A delayed final receipt can arrive after the button unlocks.
      // Keep its number until this item is taken or the town changes.
      accepted.set(i, id)
      if (!ask('accept ' + i + ' ' + id)) {
        accepted.delete(i)
        waiting = undefined
      }
      return true
    }
    const news = /^([01]{6}[012])( live(?: ([0-2]) (\d) ([1-9]\d{0,7}))?)?$/.exec(text)
    if (!news) return false
    const [, state, live, index, by, id] = news
    if (live && (!guest() || kitchenStores.some(({ taken }, i) => s[taken] && state[2 * i + 1] === '0'))) return false
    if (id && (!validSlot(+by) || state.slice(2 * index, 2 * index + 2) !== '11' || s[kitchenStores[index].taken])) return false
    if (!live) cancel()
    kitchenStores.forEach(({ taken, item }, i) => {
      const now = state[2 * i + 1] === '1', picked = now && !s[taken]
      move(i, state[2 * i] === '1', !live)
      s[taken] = now
      if (live && picked) {
        const at = kitchenPoint(i, 'take')
        sound('rustle', at)
        if (+by === slot() && i === +index && accepted.get(i) === id) {
          if (!fits(item) || take(item, at) === false) overflow(item, at)
        }
        accepted.delete(i)
        if (waiting?.i === i) waiting = undefined
      }
    })
    moveGate(state[6] !== '0', state[6] === '2', !live)
    return true
  }
  function step(dt) {
    if (waiting && (waiting.left -= dt) <= 0) waiting = undefined
    for (const [i, offer] of offers) if ((offer.left -= dt) <= 0) offers.delete(i)
  }
  return { row, match, fresh, requested, use, step, adopt: cancel }
}
