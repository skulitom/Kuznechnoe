import { story } from './gameMode.js'
import { clearLine } from './clearLine.js'

// Only an explicit request and its receipt travel. Neither the wound
// nor the contents of either bag are part of the ordinary pose.
export function readAid(text) {
  const m = /^aid (ask|dress|done|miss) ([0-3]) ([0-9a-f]{16})$/.exec(text)
  if (m) return { what: m[1], to: +m[2], token: m[3] }
}

const ticket = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, '0')).join('')
const { abs, atan2, cos, hypot, max, sin } = Math
// The patient can accept a late dressing until the request expires.
// Hold it through that whole window and allow two seconds for the reply.
const requestTime = 6, reserveTime = requestTime + 2

export function aidTogether({ s, player, aid, friends, send, visit = slot => slot }) {
  const requests = new Map(), receipts = new Map()
  let asked, pending
  // A new walker can inherit a slot while the old request is still on screen.
  const note = (slot, token, left) => ({ slot, visit: visit(slot), token, left, until: performance.now() + 1000 * left })
  const live = entry => entry && entry.visit === visit(entry.slot) && entry.left > 0 && performance.now() < entry.until
  const same = (entry, slot, token) => live(entry) && entry.slot === slot && entry.token === token
  const near = slot => friends().find(p => p.slot === slot)
  function close(friend) {
    if (!friend || s.mode !== 'walk' || s.hid || s.swimming || s.ride || s.seat || s.jump || player.climbing || s.onShoulders ||
        friend.hid || friend.swimming || friend.ride != null || friend.seatYaw != null || friend.jumping ||
        friend.climbing || friend.onShoulders || friend.busy === 'away') return false
    const to = friend.told ?? friend, far = hypot(to.x - s.x, to.z - s.z)
    if (!(far >= .15 && far <= 2.5)) return false
    const feet = player.surface(s.x, s.z)
    return abs(to.y - feet) <= 1 && clearLine(player.snowBlocked, s, to, feet + 1, to.y + 1)
  }
  function target() {
    if (!story() || pending || abs(s.pitch) > 1.1) return
    const me = aid.status()
    let best
    for (const friend of friends()) {
      const request = requests.get(friend.slot)
      const act = me.dressings && live(request) ? 'dress' : me.bleeding && !asked ? 'ask' : null
      if (!act) continue
      const dx = s.x - friend.x, dz = s.z - friend.z, angle = atan2(dx, dz) - s.yaw
      const off = max(0, abs(atan2(sin(angle), cos(angle))) - .2 / hypot(dx, dz))
      if (off > .25 || best && best.off <= off || !close(friend)) continue
      const at = { x: friend.x, y: friend.y + 1.12, z: friend.z }
      const subject = act === 'dress' ? request : visit(friend.slot)
      best = { kind: 'aidFriend', what: { act, friend, subject }, intent: act, subject, at, off }
    }
    return best
  }
  function settle(used) {
    pending.settle(used)
    pending = null
  }
  function use(what) {
    const current = target()?.what
    if (!current || current.act !== what?.act || current.friend.slot !== what.friend?.slot || current.subject !== what.subject) return false
    const slot = current.friend.slot
    if (current.act === 'ask') {
      asked = note(slot, ticket(), requestTime)
      if (send('ask', slot, asked.token)) return true
      asked = null
    } else {
      const commit = aid.reserve()
      if (!commit) return false
      const { token } = requests.get(slot)
      requests.delete(slot)
      pending = { ...note(slot, token, reserveTime), settle: commit }
      if (send('dress', slot, token)) return true
      settle(false)
    }
    return false
  }
  function receive(what, friend, token) {
    const slot = friend?.slot
    if (!story() || !Number.isInteger(slot) || !readAid('aid ' + what + ' ' + slot + ' ' + token)) return false
    if (what === 'ask') {
      if (same(pending, slot, token) || same(receipts.get(slot), slot, token) || !close(near(slot))) return false
      if (same(requests.get(slot), slot, token)) return true
      if (!aid.status().dressings || pending) return send('miss', slot, token)
      requests.set(slot, note(slot, token, requestTime))
      return true
    }
    if (what === 'dress') {
      // Repeating a receipt is safe. Never apply the same dressing to a later cut.
      const last = receipts.get(slot)
      if (same(last, slot, token) && last.applied) return send('done', slot, token)
      if (!same(asked, slot, token)) return false
      asked = null
      const applied = close(near(slot)) && aid.receive()
      if (applied) receipts.set(slot, { ...note(slot, token, reserveTime), applied })
      send(applied ? 'done' : 'miss', slot, token)
      return true
    }
    if (same(pending, slot, token)) {
      const spent = what === 'done'
      if (spent) receipts.set(slot, note(slot, token, reserveTime))
      settle(spent)
      return true
    }
    if (what !== 'miss') return false
    if (same(asked, slot, token)) asked = null
    else if (same(requests.get(slot), slot, token)) requests.delete(slot)
    else return false
    return true
  }
  function step(dt) {
    let changed = false
    function expired(entry) {
      entry.left -= dt
      return !live(entry)
    }
    for (const [slot, receipt] of receipts) if (expired(receipt)) receipts.delete(slot)
    for (const [slot, entry] of requests) if (expired(entry) || !close(near(slot))) {
      requests.delete(slot)
      changed = true
    }
    if (asked && (expired(asked) || !aid.status().bleeding || !close(near(asked.slot)))) {
      if (asked.visit === visit(asked.slot)) send('miss', asked.slot, asked.token)
      asked = null
      changed = true
    }
    if (pending) {
      if (expired(pending)) {
        settle(false)
        changed = true
      } else if (pending.left <= reserveTime - 1 && !pending.retried) {
        pending.retried = true
        send('dress', pending.slot, pending.token)
      }
    }
    return changed
  }
  function clear() {
    if (pending) settle(false)
    asked = null
    requests.clear()
    receipts.clear()
  }
  return { target, use, receive, step, clear, get pending() { return !!pending } }
}
