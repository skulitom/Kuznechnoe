import { advanceChairs, chairPoint, chairs, chairValid } from './chairPlan.js'
import { drapePoint, drapes, drapeValid } from './drapes.js'
import { partySize } from './partyPlayers.js'

// Save the destination of each chair, then each pair of curtains. A fresh
// connection starts with this same snapshot, regardless of who is hosting.
const pieces = [...chairs, ...drapes]
const snapshot = new RegExp(`^([01]{${pieces.length}})(?: live ([1-9]\\d{0,8}))?$`)

export function furnishings({
  s, guest = () => false, slot = () => 0, others = () => [],
  send = () => {}, ask = () => false, sound = () => {}, reduced = false,
}) {
  let revision = 0
  const row = () => pieces.map(({ open }) => +s[open]).join('')
  function fresh() {
    revision = 0
    for (const { open, at } of pieces) {
      s[open] = false
      s[at] = 0
    }
  }
  fresh()

  function move(piece, index, chair, open, settle) {
    // A local sash may have started opening while the host drew the curtains.
    // Shut it before the cloth moves across the glass, including on reload.
    const sash = !chair && open && s.windows?.[piece.name]
    if (sash) {
      sash.open = false
      sash.swing = 0
    }
    if (!settle && s[piece.open] !== open)
      sound(chair ? 'chair' : 'curtain', chair ? chairPoint(s, index) : drapePoint(s, index))
    s[piece.open] = open
    if (settle || reduced && !chair) s[piece.at] = +open
  }

  // Ask for a specific position. Two visitors pulling the same chair cannot
  // tuck it back in, and a request made before someone sat down is checked again.
  function change(act, index, pose, by) {
    const chair = act === 'pull' || act === 'tuck'
    if (!Number.isInteger(index) || !chair && act !== 'draw' && act !== 'part') return false
    const piece = (chair ? chairs : drapes)[index], open = act === 'pull' || act === 'draw'
    if (!piece || s[piece.open] === open || s[piece.at] !== +s[piece.open]) return false
    if (chair) {
      const crowd = by == null ? others() : [s, ...others().filter(p => p.slot !== by)]
      if (!chairValid(pose, s, index, open, crowd)) return false
    } else if (!drapeValid(pose, s, index, open)) return false
    if (guest()) return ask(act + ' ' + index)
    move(piece, index, chair, open, false)
    if (chair && reduced) s[piece.at] = +open
    send(row() + ' live ' + ++revision)
    return true
  }
  function requested(text, pose, by) {
    if (guest() || !Number.isInteger(by) || by < 0 || by >= partySize || by === slot() ||
        !Number.isFinite(pose?.x) || !Number.isFinite(pose.y) || !Number.isFinite(pose.z) || typeof text !== 'string') return false
    const request = /^(pull|tuck|draw|part) ([0-9])$/.exec(text)
    return !!request && change(request[1], +request[2], pose, by)
  }
  function match(text) {
    if (typeof text !== 'string') return false
    const news = snapshot.exec(text)
    if (!news) return false
    const [, bits, live] = news
    if (live && (!guest() || +live <= revision)) return false
    // Only live updates are numbered. Loading a save, joining or changing
    // hosts starts a new sequence with the snapshot and no movement sounds.
    revision = live ? +live : 0
    pieces.forEach((piece, i) => {
      const chair = i < chairs.length
      move(piece, chair ? i : i - chairs.length, chair, bits[i] === '1', !live)
    })
    // Someone here may have crossed the aisle while the host was replying.
    if (live && reduced) advanceChairs(s, 0, true, others())
    return true
  }
  return { row, fresh, match, requested, use: what => change(what?.act, what?.index, s) }
}
