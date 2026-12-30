import { story } from './gameMode.js'
import { food } from './foodPlan.js'
import { mouthful } from './foragePlan.js'
import { deckId } from './tapeList.js'
import { dialId } from './dialPlan.js'
import { isLooseWear, outlastsNight } from './apparel.js'
import { isPaper } from './paperPlan.js'
import { validContents } from './tossPlan.js'
import { withinHands } from './pals.js'

export { withinHands }

const cash = 'roubles'
const lifetime = 8000
// The connection can recover for over a minute. Ask for the outcome only,
// never resend the actual payment after the other player has disappeared.
const receiptWindow = 90000
const refundDelay = 2000
const refusalReasons = new Set(['bag', 'hand', 'can', 'snowball', 'unlinked', 'far', 'busy', 'wallet', 'missing', 'expired'])
const ticket = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('')

// No coordinates, flight, inventory totals or sender-supplied player numbers.
export function readGift(text) {
  if (typeof text !== 'string' || text.length > 180) return
  let item
  try { item = JSON.parse(text) } catch { return }
  if (!item || typeof item.k !== 'string') return
  const { k, amount, n = 1, dial } = item
  if (k === cash) {
    if (story() && Number.isSafeInteger(amount) && amount > 0 && Object.keys(item).length === 2) return { k, amount }
    return
  }
  if (Object.keys(item).some(key => !['k', 'r', 'n', 't', 'dial'].includes(key))) return
  if (!Number.isInteger(n) || n < 1 || n > (mouthful[k] ?? 1)) return
  // A sheet belongs to whoever found it.
  if (k === deckId || isPaper(k) || k === 'sparklers' && item.r !== 0 || k === dialId && dial === undefined) return
  if (validContents(item)) return item
}

// The receiver checks room before the sender parts with anything, then
// checks it again when the actual delivery arrives. One exchange per player.
// Reliable links already retry in order. A missing receipt is not a refusal:
// if the reply was lost after collection, refunding would duplicate the gift.
export function handoffPlay({ s, player, bag, friends, tosses, pickedUp, changed, notify, approach = () => {}, poured = () => {}, blocked = () => false, now = () => performance.now() }) {
  let incoming, outgoing, refund
  // More than one receipt per friend: a delayed packet from an earlier
  // gift can arrive after a subsequent one on a different route.
  const receipts = new Map()
  const key = (slot, id) => slot + ' ' + id
  function remember(offer, reason) {
    const outcome = { slot: offer.slot, id: offer.id, reason }
    receipts.set(key(offer.slot, offer.id), outcome)
    if (receipts.size > 512) receipts.delete(receipts.keys().next().value)
    return outcome
  }
  function reply(offer, reason) {
    return answer(remember(offer, reason))
  }
  function answer(outcome) {
    return send(outcome.reason ? 'no' : 'done', outcome, outcome.reason)
  }
  const visit = slot => friends.visit(slot)
  const close = p => !blocked() && !s.handoff && withinHands(s, player, p)
  const nearbyFriend = slot => friends.awake.find(p => p.slot === slot)
  const near = slot => close(nearbyFriend(slot))
  const current = offer => offer.visit === visit(offer.slot) && now() < offer.until && near(offer.slot)
  const send = (what, offer, extra = '') => friends.handoff(offer.slot, what + ' ' + offer.id + (extra ? ' ' + extra : ''))
  const isCash = item => item.k === cash
  function available(k) {
    return k === cash ? story() : !!tosses.gift(k)
  }
  function nearby() {
    return friends.awake.filter(close).map(p => ({
      slot: p.slot, visit: visit(p.slot), name: friends.nameOf(p.slot), distance: Math.hypot(s.x - p.x, s.z - p.z),
    })).sort((a, b) => a.distance - b.distance)
  }
  function give(slot, k, amount, expected = visit(slot)) {
    return offer(slot, k === cash ? { k, amount } : tosses.gift(k), expected, false, k)
  }
  function canPour(pocket = false) {
    const left = bag.portions('thermos')
    if (left <= 1 || (pocket ? s.food === 'thermos' : s.food !== 'thermos' || s.foodLeft !== left)) return false
    return tosses.gift('thermos')?.r === left
  }
  function pour(slot, pocket = false) {
    // A serving is a full cup to the recipient, one measure to the owner.
    const cup = { k: 'flask-tea', r: food('flask-tea').portions }
    return offer(slot, canPour(pocket) && cup, visit(slot), pocket ? 'pocket' : 'held')
  }
  function offer(slot, item, expected, tea = false, source) {
    if (outgoing?.waiting) return fail('waiting', slot)
    if (outgoing || incoming || s.handoff) return fail('busy', slot)
    if (!expected || expected !== visit(slot) || !near(slot)) return fail('far', slot)
    // A new debit would replace the wallet's record of the one still owed.
    if (refund && item?.k === cash && !retryRefund()) return fail('refunding', slot)
    if (!item || !readGift(JSON.stringify(item)) || isCash(item) && item.amount > bag.roubles) return fail('missing', slot)
    outgoing = { slot, id: ticket(), item, tea, source, visit: expected, until: now() + lifetime }
    if (send('ask', outgoing, JSON.stringify(item))) return true
    outgoing = null
    return fail('offline', slot)
  }
  function fail(reason, slot) {
    notify(reason, slot)
    return false
  }
  function refuses(item) {
    if (isCash(item)) return !bag.canReceiveRoubles(item.amount) && 'wallet'
    if (item.k === 'snowball' && s.season !== 3) return 'missing'
    return tosses.refuses(item)
  }
  function debit(offer) {
    const { item, tea } = offer
    if (isCash(item)) return bag.giveRoubles(item.amount)
    // Only packed clothes can be given away. Keep the sender's cell local
    // in case the friend moves away before the delivery arrives.
    if (isLooseWear(item.k)) offer.cell = bag.wearCell(offer.source)
    if (!tea) {
      if (!tosses.handOver(item, offer.source)) return false
      // A refused gift comes back. Keep the space it just freed until
      // the receipt, including the limit of one rod, rope or slider.
      offer.release = tosses.reserve(offer.cell ? { ...item, cell: offer.cell } : item)
      return true
    }
    if (!canPour(tea === 'pocket') || !bag.pourTea()) return false
    // A refused serving goes back into the flask. Keep room for a loose
    // cup if the flask is refilled or put down, or keep the flask itself.
    offer.release = tosses.refuses(item) ? bag.reserveThermos() : tosses.reserve(item)
    if (s.food === 'thermos') s.foodLeft = bag.portions('thermos')
    return true
  }
  // A definite refusal needs no further messages. Retry just the local
  // write even if the friend has left or the receipt window has passed.
  function retryRefund() {
    if (!refund) return true
    const { item, slot } = refund
    if (!bag.refundRoubles(item.amount)) {
      refund.checkAt = now() + refundDelay
      return false
    }
    refund = null
    changed(item)
    notify('refunded', slot, item)
    return true
  }
  function settle(result) {
    const { slot, item, tea, cell, paid, waiting, visit: intended } = outgoing
    outgoing.release?.()
    outgoing = null
    if (result === 'done') {
      // A late receipt can arrive across town, or after a slot changed hands.
      if (!waiting && intended === visit(slot) && near(slot)) {
        if (tea) poured()
        friends.playHandoff(friends.slot, slot, item)
        friends.showHandoff(slot, isCash(item) ? cash : JSON.stringify(item))
      }
    } else if (paid && result !== 'unknown') {
      if (isCash(item)) {
        if (!bag.refundRoubles(item.amount)) {
          refund = { item, slot, checkAt: now() + refundDelay }
          result = 'refunding'
        }
      } else if (tea && bag.restoreTea()) {
        if (s.food === 'thermos') s.foodLeft = bag.portions('thermos')
      } else {
        // If the flask was already refilled or put down, keep the loose cup.
        pickedUp({ ...item, to: friends.slot, cell }, true)
      }
    }
    if (paid) changed(item)
    notify(result === 'done' && (waiting || intended !== visit(slot)) ? 'confirmed' : result, slot, item)
  }
  function receive(text, slot) {
    const [, what, id, body] = /^(ask|ready|send|done|no|cancel|check) ([0-9a-f]{16})(?: (.+))?$/.exec(text) ?? []
    if (!what || slot === friends.slot) return
    const same = offer => offer?.slot === slot && offer.id === id
    const receipt = receipts.get(key(slot, id))
    // An unknown check could have been intended for a previous occupant
    // of this slot. Silence here is safer than refunding a collected gift.
    if (what === 'check' || receipt && what === 'send') return receipt && answer(receipt)
    if (what === 'ask') {
      if (receipt) return
      const item = readGift(body)
      if (!item) return
      if (same(incoming)) return send('ready', incoming)
      const ask = { id, slot, item, visit: visit(slot), until: now() + lifetime }
      const reason = (incoming || outgoing || s.handoff) ? 'busy' : !near(slot) ? 'far' : refuses(item)
      // A delayed copy of the offer must not become payable after "no"
      // has gone out, even if the bag or distance has since changed.
      if (reason) return reply(ask, reason)
      incoming = ask
      if (!send('ready', ask)) incoming = null
    } else if (what === 'cancel') {
      // A faster route can deliver the cancellation before the first
      // offer or a duplicate. Neither should tie up the next exchange.
      if (!receipt) remember({ slot, id }, 'expired')
      if (same(incoming)) incoming = null
    } else if (what === 'send') {
      if (!same(incoming)) return reply({ slot, id }, 'expired')
      const ask = incoming, { item } = ask
      incoming = null
      const reason = current(ask) ? refuses(item) : 'far'
      if (reason) return reply(ask, reason)
      if (isCash(item)) {
        if (!bag.receiveRoubles(item.amount)) return reply(ask, 'wallet')
      } else if (pickedUp({ ...item, to: friends.slot }, false, true) === false) return reply(ask, 'wallet')
      reply(ask)
      friends.playHandoff(slot, friends.slot, item)
      changed(item)
      notify('received', slot, item)
    } else if (same(outgoing)) {
      if (what === 'no') return settle(refusalReasons.has(body) ? body : 'offline')
      if (what === 'done' && outgoing.paid) return settle('done')
      if (what !== 'ready' || outgoing.paid) return
      const here = current(outgoing)
      if (!here || !debit(outgoing)) {
        send('cancel', outgoing)
        return settle(!here ? 'far' : bag.saved === false ? 'wallet' : 'missing')
      }
      // The same short, collision-checked step as a high five. Only move
      // once the other player has room and the gift is still available.
      const friend = nearbyFriend(slot)
      approach(friend.told ?? friend)
      outgoing.paid = true
      outgoing.until = now() + receiptWindow
      outgoing.checkAt = now() + lifetime
      if (!send('send', outgoing)) settle('offline')
      else if (outgoing?.tea && bag.thermosReserved) changed(outgoing.item)
    }
  }
  function expire() {
    reply(incoming, 'expired')
    incoming = null
  }
  // The town has actually turned overnight. An old delivery cannot enter
  // the new bag, and a late "ready" cannot spend this morning's shopping.
  function dawn() {
    if (incoming) expire()
    if (!outgoing) return
    // Money and packed clothes of one's own survive the night. A payment already made
    // still needs its receipt, but the handoff animation belongs to yesterday.
    if (outgoing.paid && (isCash(outgoing.item) || outlastsNight(outgoing.item.k))) {
      outgoing.waiting = true
      return
    }
    if (!outgoing.paid && outgoing.visit === visit(outgoing.slot)) send('cancel', outgoing)
    outgoing.release?.()
    outgoing = null
  }
  function step() {
    if (refund && now() >= refund.checkAt) retryRefund()
    if (!incoming && !outgoing) return
    const time = now()
    if (incoming && (time >= incoming.until || incoming.visit !== visit(incoming.slot))) expire()
    if (!outgoing) return
    if (time >= outgoing.until) {
      if (!outgoing.paid && outgoing.visit === visit(outgoing.slot)) send('cancel', outgoing)
      return settle(outgoing.paid ? 'unknown' : 'offline')
    }
    if (!outgoing.paid) {
      if (outgoing.visit !== visit(outgoing.slot)) return settle('offline')
      return
    }
    if (time < outgoing.checkAt) return
    if (!outgoing.waiting) {
      outgoing.waiting = true
      changed(outgoing.item)
      notify('waiting', outgoing.slot)
    }
    outgoing.checkAt = time + lifetime
    send('check', outgoing)
  }
  return {
    give, pour, canPour, nearby, available, receive, step, dawn, retryRefund,
    get active() { return friends.active && friends.awake.length > 0 },
    show(text, from, to) {
      const item = text === cash ? story() && { k: cash } : readGift(text)
      if (item) friends.playHandoff(from, to, item)
    },
  }
}
