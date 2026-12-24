import { tr } from './language.js'
import { makeEntry, notebooks, reach, readEntry, topOf, tops, wallClock, writeEntry } from './summitPlan.js'

const { sin, cos, hypot, abs, floor } = Math
// Signing twice within the hour is only writing on the page.
const again = 60
// A friend this near counts as being up there too, and the host wants to see whoever signs.
export const company = 15, arm = 8

// Cairns on the tops: open the tin, read what others wrote, sign and put it back.
// The notebooks belong to the town of the host, like the fires, so everybody reads the same page.
export function summitPlay({ s, player, bag, friends = () => [], guest = () => false, send = () => {}, ask = () => {}, name = () => '', signed = () => {}, hint = () => {}, random = Math.random }) {
  const own = notebooks(), shared = notebooks()
  const book = () => guest() ? shared : own
  const hand = floor(36 * random()).toString(36)
  let clock = 0, lastX, lastZ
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
    const level = player.surface(top.x, top.z), beside = friends().filter(p => hypot(p.x - top.x, p.z - top.z) < company && abs(p.y - level) < 6)
    const entry = makeEntry({ top: id, state: s, crowd: 1 + beside.length, hand, name: name() })
    // Friends without a name may have the same hand. Both of their lines belong on the page.
    while (!book().add(entry)) entry.hand = ((parseInt(entry.hand, 36) + 1) % 36).toString(36)
    // Your own notebook has the line as well when you are back in your own town.
    if (guest()) own.add(entry)
    const text = writeEntry(entry)
    bag.sign(id, text)
    if (beside.length) bag.unlock('samePen')
    if (guest()) ask(text)
    else send(text)
    return true
  }
  // Whoever still stands there with a line of their own shares the pen.
  function noticed(entry) {
    const { x, z } = topOf(entry.top)
    if (!ready(entry.top) && s.mode === 'walk' && hypot(x - s.x, z - s.z) < company) bag.unlock('samePen')
    signed(entry)
  }
  // Lines that are on both lists keep the order in which they were written there.
  function restore(texts) {
    if (!Array.isArray(texts)) return
    const before = own.list
    own.clear()
    for (const text of texts) add(own, text)
    const there = new Set(own.list.map(writeEntry)), written = own.list
    own.clear()
    for (const entry of [...before.filter(entry => !there.has(writeEntry(entry))), ...written]) own.add(entry)
  }
  // What the heap of stones is, the first time somebody comes close to one. Whoever starts right beside it
  // is still reading how to walk.
  function step(dt) {
    if (!guest() && shared.list.length) shared.clear()
    if (s.mode !== 'walk' || (clock += dt) < .5) return
    clock = 0
    const moved = hypot(s.x - lastX, s.z - lastZ) > .3
    lastX = s.x
    lastZ = s.z
    if (moved && tops.some(({ x, z }) => hypot(x - s.x, z - s.z) < 12))
      hint('cairn', tr('Груда камней на вершине называется тур. В нём коробка с тетрадью', 'The heap of stones is a cairn. There is a tin with a notebook in it'), 4600)
  }
  return {
    target, ready, sign, step, mine,
    entries: id => book().at(id),
    get count() { return book().list.length },
    // The host hears that somebody signed, and tells everybody. The pose shows that they are there.
    requested(text, pose) {
      const entry = readEntry(text), top = entry && topOf(entry.top)
      // Clocks differ by the time zone, but not by more than a day.
      if (!top || entry.old || hypot(pose.x - top.x, pose.z - top.z) > arm || abs(entry.at - wallClock()) > 26 * 60 || !own.add(entry)) return false
      noticed(entry)
      return true
    },
    // In the order in which the host heard of them, your own too.
    receive(text) {
      const entry = readEntry(text)
      if (!entry) return false
      const known = shared.drop(entry)
      shared.add(entry)
      if (!known && !entry.old) noticed(entry)
      return true
    },
    // Everything on the pages of this town, for somebody who joins and for a refresh.
    news: () => own.list.map(entry => 'old ' + writeEntry(entry)),
    restore,
    // Whoever takes over from the host goes on with the pages that everybody has read.
    inherit: () => restore(shared.list.map(writeEntry)),
  }
}
