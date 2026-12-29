import { flatStep } from './flatPlan.js'
import { spot } from './teaPlan.js'
import { apply, blocks, canLift, carriedAt, cushionBox, dens, flatAt, fresh, heldBy, homes, inFront, joints, pose, readDeed, readFort, wide, writeDeed, writeFort } from './fortPlan.js'

const { sin, cos, hypot, abs, atan2 } = Math
const at3 = ([x, y, d]) => spot([x, d], y), floor = spot([0, 0]).y
const seats = homes.filter(h => !h.back).map(h => at3(h.at))
const seatedOn = (p, at, reach = .6) => abs((p.y ?? at.y) - at.y) < .4 && hypot(p.x - at.x, p.z - at.z) < reach

// Building a house out of the big sofa cushions, alone or together. Each person carries one at a
// time. The host has the last word, so that two people never pull at the same one.
export function fortPlay({ s, player, offBy, friends = () => [], slot = () => 0, guest = () => false, send = () => {}, ask = () => false, empty = () => {}, sound = () => {} }) {
  const fort = s.fort = { list: fresh(), ghost: null }
  let waiting = 0, settling = 0
  // The way ahead in the plan of the flat, from two points of the town.
  const way = yaw => {
    const p = flatAt(s.x, s.z), q = flatAt(s.x - sin(yaw), s.z - cos(yaw))
    return p && q && { x: p.x, d: p.d, fx: q.x - p.x, fd: q.d - p.d }
  }
  const mine = () => heldBy(fort.list, slot())
  const free = () => s.mode === 'walk' && !s.wave && !s.binoculars && !s.seat && !s.jump && !s.onShoulders && s.stairStep === flatStep && waiting <= 0
  const far = p => hypot(p.x - s.x, p.z - s.z)

  // Where the cushion in my arms would go: back on the sofa, where one is missing next to the
  // others, or simply in front of me.
  function place(n) {
    const me = way(s.yaw)
    if (!me) return
    const home = at3(homes[n].at), back = far(home) < 1.9 && offBy(home)
    if (back !== false && back < 0.2) return { act: 'home', n }
    let best, least = 0.3
    for (const piece of joints(fort.list, n)) {
      const middle = spot([piece.x, piece.d], piece.at === 'up' ? 0.5 : piece.at === 'roof' ? 0.95 : 0.07)
      if (far(middle) > 2.1 || piece.at === 'up' && far(middle) < 0.36) continue
      const off = offBy(middle)
      if (off < least) [best, least] = [piece, off]
    }
    best ??= inFront(fort.list, n, { ...me, down: s.pitch > 0.95 })
    return best ? { act: 'put', n, piece: best } : { act: 'home', n }
  }
  // As with a bench, the latest pose reserves the seat. Only a simultaneous
  // arrival needs a tie-break, using the same order on every screen.
  function occupied({ x, z }, before = Infinity) {
    return friends().some(friend => {
      const p = friend.told ?? friend
      return (friend.slot ?? 0) < before && p.seatYaw != null && seatedOn(p, { x, y: floor, z }, .3)
    })
  }
  function target() {
    fort.ghost = null
    if (!free()) return
    const n = mine()
    if (n >= 0) {
      const found = place(n)
      fort.ghost = found ?? null
      return found && { ...found, off: 0 }
    }
    if (!near()) return
    let best, least = 0.17
    fort.list.forEach((p, i) => {
      if (!canLift(fort.list, i)) return
      const middle = at3(pose(fort.list, i).at)
      if (far(middle) > 1.9 || p.at === 'home' && sitter(i)) return
      const off = offBy(middle)
      if (off < least) [best, least] = [{ act: 'lift', n: i, off }, off]
    })
    // Into the house, towards the open end of it.
    for (const den of dens(fort.list)) {
      const middle = spot([den.x, den.d], 0.42), off = offBy(middle)
      if (far(middle) > 1.7 || off > 0.34 || occupied(middle)) continue
      const me = flatAt(s.x, s.z), side = w => (me.x - den.x) * w.x + (me.d - den.d) * w.d
      // From where I stand I can only get in by an end that is open.
      const open = den.ways.filter(w => !w.shut).sort((p, q) => side(q) - side(p))[0]
      if (!open || side(open) < wide / 2 - 0.05) continue
      if (!best || off - 0.12 < least) [best, least] = [{ act: 'in', den, way: open, off: Math.min(off, 0.11) }, off - 0.12]
    }
    return best
  }
  // Check both the cushion and its back against the latest seat, even
  // while the person is still being drawn on the way to it.
  function sitter(i) {
    const at = seats[i % seats.length]
    if (s.seat && seatedOn(s.seat, at)) return true
    return friends().some(friend => {
      const p = friend.told ?? friend
      return p.seatYaw != null && seatedOn(p, at)
    })
  }
  const near = () => fort.list.some((_, i) => far(at3(pose(fort.list, i).at)) < 2.4)

  // Heard where it lands, or where it was.
  function thump(where, act) {
    settling = 0.7
    sound('plump', at3(where.at), act === 'lift' ? 0.45 : 1)
  }
  function perform(what, by) {
    const { act, n } = what, before = pose(fort.list, n)
    if (act === 'lift' && fort.list[n].at === 'home' && sitter(n)) return false
    if (!apply(fort.list, what, by)) return false
    send(writeFort(fort.list))
    thump(act === 'lift' ? before : pose(fort.list, n), act)
    return true
  }
  function use(found = target()) {
    if (!found) return
    const { act, n, piece } = found
    if (act === 'in') {
      // A friend may have got there or moved a cushion since the prompt.
      const now = target()
      if (now?.act !== 'in' || now.den.i !== found.den.i || now.den.x !== found.den.x || now.den.d !== found.den.d) return
      const { x, z } = spot([now.den.x, now.den.d]), ahead = spot([now.den.x + now.way.x, now.den.d + now.way.d])
      player.toggleSeat(friends(), { x, z, y: floor + 0.02, eye: 0.7, yaw: atan2(x - ahead.x, z - ahead.z), pitch: 0.04, den: found.den.i, exit: { x: s.x, z: s.z } })
      sound('rustle', s, 0.5)
      return act
    }
    if (act === 'lift') empty()
    fort.ghost = null
    if (!guest()) return perform({ act, n, piece }, slot()) && act
    if (!ask(writeDeed({ act, n, piece }))) return
    waiting = 0.8
    return act
  }
  // A friend asks, and is close enough to do it.
  function requested(text, from, by) {
    const what = readDeed(text)
    if (!what) return false
    // The bearer may already be downstairs when their return reaches us.
    // apply checks that this is still their cushion.
    if (what.act === 'home') return perform(what, by)
    if (!(abs(from.y - floor) < 1.2)) return false
    const { x, z } = what.piece ? spot([what.piece.x, what.piece.d]) : at3(pose(fort.list, what.n).at)
    return hypot(from.x - x, from.z - z) < 3 && perform(what, by)
  }
  function match(text) {
    const list = readFort(text)
    if (!list) return false
    const changed = list.findIndex((p, i) => p.at !== fort.list[i].at || p.x !== fort.list[i].x || p.d !== fort.list[i].d), held = list[changed]?.at === 'held', before = changed >= 0 && pose(fort.list, changed)
    fort.list = list
    waiting = 0
    if (changed >= 0 && s.stairStep === flatStep) thump(held ? before : pose(list, changed), held ? 'lift' : 'put')
    return true
  }
  function step(dt) {
    waiting -= dt
    settling -= dt
    const { list } = fort, n = mine()
    // Nobody takes one out of the flat or keeps it after they have gone.
    if (n >= 0 && (s.stairStep !== flatStep || s.mode !== 'walk' || s.swimming || s.seat)) {
      if (!guest()) perform({ act: 'home', n }, slot())
      else if (waiting <= 0 && ask(writeDeed({ act: 'home', n }))) waiting = 0.8
    }
    if (!guest()) {
      const here = new Set([slot(), ...friends().map(p => p.slot)])
      list.forEach((p, i) => { if (p.at === 'held' && !here.has(p.by)) perform({ act: 'home', n: i }, p.by) })
    }
    // The roof over my head, or the seat I just chose, was taken away.
    if (s.seat?.den != null) {
      const roof = list[s.seat.den]
      if (roof.at !== 'roof' || !seatedOn(s.seat, spot([roof.x, roof.d]), .02) || occupied(s.seat, slot())) player.toggleSeat(friends())
    }
    else if (s.seat && s.stairStep === flatStep && seats.some((at, i) => list[i].at !== 'home' && seatedOn(s.seat, at))) player.toggleSeat(friends())
    if (mine() < 0) fort.ghost = null
    return s.stairStep === flatStep && (settling > 0 || n >= 0 || list.some(p => p.at === 'held'))
  }
  // Where it is drawn: in the arms of a friend, or for me where it would go.
  function shown(i) {
    const p = fort.list[i]
    if (p.at !== 'held') return pose(fort.list, i)
    if (p.by === slot()) {
      const g = fort.ghost
      if (g?.act === 'home') return { ...homes[i], at: homes[i].at.map((v, k) => v + 0.1 * homes[i].out[k]) }
      if (g?.piece) {
        const list = fort.list.map((p, k) => k === i ? g.piece : p), q = pose(list, i)
        return { ...q, at: [q.at[0], q.at[1] + 0.035, q.at[2]] }
      }
      const me = way(s.yaw)
      return me && carriedAt(me.x, me.d, me.fx, me.fd)
    }
    const friend = friends().find(f => f.slot === p.by), a = friend && flatAt(friend.x, friend.z), b = friend && flatAt(friend.x - sin(friend.yaw), friend.z - cos(friend.yaw))
    return a && b ? carriedAt(a.x, a.d, b.x - a.x, b.d - a.d) : homes[i]
  }
  fort.shown = shown
  return {
    target, use, requested, match, step, row: () => writeFort(fort.list), fresh: () => match(writeFort(fresh())), carrying: () => mine() >= 0,
    blocks: (x, z) => {
      if (s.stairStep !== flatStep) return false
      const p = flatAt(x, z)
      return !!p && blocks(fort.list, p.x, p.d)
    },
    // Where things can lie on the cushions, and how far down they come when one is taken away.
    boxes: () => fort.list.map((p, i) => {
      const flat = p.at === 'home' && !homes[i].back || p.at === 'flat' || p.at === 'roof', { at: [x, h, d], along: [ax, , ad] } = flat ? pose(fort.list, i) : homes[i]
      return ['cushion' + i, flat && cushionBox(x, h, d, ax, ad, p.at === 'roof')]
    }),
    // Both hands on the sides of it.
    hands(p) {
      if (heldBy(fort.list, p.slot) < 0) return null
      const c = cos(p.yaw), t = sin(p.yaw)
      return [-1, 1].map(k => ({ x: p.x - 0.4 * t + k * 0.3 * c, y: p.y + 0.86, z: p.z - 0.4 * c - k * 0.3 * t }))
    },
    status: () => ({ row: writeFort(fort.list), offer: target()?.act ?? null, inside: s.seat?.den ?? null }),
  }
}
