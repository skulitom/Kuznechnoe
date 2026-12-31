import { makeEntry, notebooks, reach, readEntry, topOf, tops, wallClock, writeEntry } from './summitPlan.js'
import { partySize } from './partyPlayers.js'

const { sin, cos, hypot, abs, floor } = Math
// Signing twice within the hour is only writing on the page.
const again = 60
// A friend this near counts as being up there too, and the host wants to see whoever signs.
export const company = 15, arm = 8
const besideTin = (top, level, p, feet = p.y) =>
  hypot(p.x - top.x, p.z - top.z) < company && abs(feet - level) < 6

// Cairns on the tops: open the tin, read what others wrote, sign and put it back.
// The notebooks belong to the town of the host, like the fires, so everybody reads the same page.
export function summitPlay({ s, player, bag, friends = () => [], slot = () => 0, guest = () => false, visiting = () => false, send = () => {}, ask = () => {}, name = () => '', signed = () => {}, synced = () => {}, random = Math.random }) {
  const own = notebooks(), shared = notebooks(), pending = new Map()
  // A guest who takes over a walk is still looking after somebody else's town.
  const book = () => guest() || visiting() ? shared : own
  // Share the 36 pen marks between the four players. Even before anybody
  // hears the others sign, their lines cannot be mistaken for one another.
  const pen = floor(36 * random() / partySize) * partySize
  const add = (book, text) => {
    const entry = readEntry(text)
    return entry && book.add(entry) && entry
  }
  for (const text of bag.signatures) add(own, text)
  const mine = entry => bag.signatures.includes(writeEntry(entry))

  function target() {
    if (s.mode !== 'walk' || s.seat || s.swimming || s.onShoulders || s.jump || player.climbing || player.onRoof) return
    return tops.find(({ x, z }) => {
      if (abs(x - s.x) > reach || abs(z - s.z) > reach) return
      const dx = x - s.x, dz = z - s.z, far = hypot(dx, dz)
      return far < reach && abs(player.surface(x, z) - player.surface(s.x, s.z)) < 1.2 && (-dx * sin(s.yaw) - dz * cos(s.yaw)) / far > .55
    })
  }
  // Nothing to sign while your last line is still fresh. The clock may have been put right since then.
  const ready = id => !book().at(id).some(entry => mine(entry) && abs(wallClock() - entry.at) < again)
  function sign(id) {
    const top = topOf(id)
    if (!top || !ready(id)) return false
    const level = player.surface(top.x, top.z), beside = friends().filter(p => besideTin(top, level, p))
    const hand = (pen + slot()).toString(36)
    const entry = makeEntry({ top: id, state: s, crowd: 1 + beside.length, hand, name: name() })
    // A page holds eight lines, so one of this player's nine marks is free.
    while (!book().add(entry)) entry.hand = ((parseInt(entry.hand, 36) + partySize) % 36).toString(36)
    // Your own notebook has the line as well when you are back in your own town.
    if (book() === shared) own.add(entry)
    if (guest()) {
      // The older lines may still be arriving. Make room for this line on
      // the page until the host tells us where it belongs.
      pending.set(id, entry)
    }
    const text = writeEntry(entry)
    bag.sign(id, text)
    if (beside.length) bag.unlock('samePen')
    if (guest()) ask(text)
    else send(text)
    return true
  }
  // Whoever still stands there with a line of their own shares the pen.
  function noticed(entry) {
    const top = topOf(entry.top), level = player.surface(top.x, top.z)
    if (s.mode === 'walk' && !ready(entry.top)) {
      const feet = s.climb?.y ?? s.seat?.y ?? player.surface(s.x, s.z) + (s.jump || 0) + (s.snowLift || 0)
      if (besideTin(top, level, s, feet)) bag.unlock('samePen')
    }
    // A fresh line carries its writer's slot. Older pens can only be
    // matched by proximity when a single friend is beside the notebook.
    const nearby = friends().filter(p => besideTin(top, level, p))
    const writer = parseInt(entry.hand, 36) % partySize
    signed(entry, nearby.find(p => p.slot === writer) ?? (nearby.length === 1 ? nearby[0] : undefined))
    synced(entry.top, true)
  }
  // Lines that are on both lists keep the order in which they were written there.
  function restore(texts, atHome) {
    // A tab rejoining a visit has both sets of pages. Only the private
    // pages are combined with the signatures from this player's bag.
    if (Array.isArray(atHome)) {
      shared.clear()
      pending.clear()
      if (Array.isArray(texts)) for (const text of texts) add(shared, text)
      texts = atHome
    }
    if (!Array.isArray(texts)) return
    const before = own.list
    own.clear()
    for (const text of texts) add(own, text)
    const there = new Set(own.list.map(writeEntry)), written = own.list
    own.clear()
    for (const entry of [...before.filter(entry => !there.has(writeEntry(entry))), ...written]) own.add(entry)
  }
  let current = own
  function step() {
    const next = book()
    // A friend can end the walk while the tin is open. A page with no
    // signatures in the new town still needs to lose the old town's lines.
    if (next !== current) {
      current = next
      const changed = new Set([...own.list, ...shared.list].map(entry => entry.top))
      for (const top of changed) synced(top, false)
    }
    if (current === own && shared.list.length) {
      shared.clear()
      pending.clear()
    }
  }
  return {
    target, ready, sign, step, mine,
    entries: id => book().at(id),
    get count() { return book().list.length },
    // The host hears that somebody signed, and tells everybody. The pose shows that they are there.
    requested(text, pose) {
      const entry = readEntry(text), top = entry && topOf(entry.top)
      // Clocks differ by the time zone, but not by more than a day.
      if (!top || entry.old || hypot(pose.x - top.x, pose.z - top.z) > arm || abs(entry.at - wallClock()) > 26 * 60 || !book().add(entry)) return false
      noticed(entry)
      return true
    },
    // In the order in which the host heard of them, your own too.
    receive(text) {
      const entry = readEntry(text)
      if (!entry) return false
      // Our own line appears at once. Another line may have reached the host
      // first, so its echo can change an open page without being news.
      const last = shared.at(entry.top).at(-1), waiting = pending.get(entry.top)
      const known = shared.drop(entry)
      if (waiting && writeEntry(waiting) === writeEntry(entry)) pending.delete(entry.top)
      shared.add(entry, waiting)
      if (!known && !entry.old) noticed(entry)
      else if (!last || writeEntry(last) !== writeEntry(entry)) synced(entry.top, false)
      return true
    },
    // Everything on the pages of this town, for somebody who joins and for a refresh.
    news: (personal = false) => (personal ? own : book()).list.map(entry => 'old ' + writeEntry(entry)),
    restore,
    // Whoever takes over from the host goes on with the pages that everybody has read.
    adopt() {
      pending.clear()
      if (!visiting()) restore(shared.list.map(writeEntry))
    },
  }
}
