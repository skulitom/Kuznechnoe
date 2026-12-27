import { flatDepth, flatStep, nearBox, roomAt } from './flatPlan.js'
import { halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

export const slide = .355, swing = 86 * Math.PI / 180
export const kitchenStores = [
  ['foilDrawer', -3.94, 'rest-alenka'],
  ['cupDrawer', -3.666, 'rest-smetana'],
  ['juiceCupboard', -3.94, 'rest-juice-apple'],
].map(([key, d, item], i) => ({
  key, item, d, x: .648, y: i === 2 ? .4 : .775, width: .269, height: i === 2 ? .57 : .165,
  open: key + 'Open', at: key + 'At', taken: key + 'Taken', hinge: i === 2 ? -4.0745 : undefined,
}))

const floor = () => stairBay.sill + flatStep * rise
function local(pose) {
  if (!pose || pose.stairStep != null && pose.stairStep !== flatStep ||
      pose.y != null && Math.abs(pose.y - floor()) > 1.25) return
  const p = stairLocal(pose.x, pose.z)
  if (!p) return
  const x = p[0] - halfWidth, d = -p[1] - flatDepth
  if (roomAt(x, d) === 'kitchen') return { x, d }
}

function handle(store, at) {
  if (!store.hinge) return [.687 + slide * at, store.y, store.d]
  const c = Math.cos(swing * at), s = Math.sin(swing * at)
  return [.659 + .2355 * s + .028 * c, .5368, store.hinge + .2355 * c - .028 * s]
}

export const kitchenPickup = store => store.hinge ? [.558, .47, store.d] : [.88, .76, store.d]

export function kitchenPoint(index, act) {
  const store = kitchenStores[index]
  const [u, y, v] = act === 'take' ? kitchenPickup(store) : handle(store, +(act === 'close'))
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - v)
  return { x, y: floor() + y, z }
}

export function kitchenReach(pose, index, act) {
  const p = local(pose), store = kitchenStores[index]
  if (!p || !store || p.x < .78) return false
  const at = kitchenPoint(index, act)
  return Math.hypot(pose.x - at.x, pose.z - at.z) <= 1.28
}

// The top drawer covers the carton below when it is pulled out.
export function kitchenAccessible(s, index) {
  const store = kitchenStores[index]
  return !!store && !s[store.taken] && !!s[store.open] && s[store.at] >= .95 &&
    (!store.hinge || !s[kitchenStores[0].open] && !s[kitchenStores[0].at])
}

export function kitchenTarget(s, eye, offBy) {
  if (s.mode !== 'walk' || s.stairStep !== flatStep || s.seat || s.wave || s.jump || s.onShoulders || s.binoculars || s.target) return
  const p = local(s)
  if (!p || p.x > 2.35) return
  let best
  function offer(index, act) {
    if (!kitchenReach(s, index, act)) return
    const at = kitchenPoint(index, act), off = offBy(at)
    if (off > (act === 'take' ? .12 : .15) || best && off >= best.off) return
    best = { kind: 'fixture', what: { index, act }, at, off }
  }
  for (const [index, store] of kitchenStores.entries()) {
    const open = !!s[store.open], amount = s[store.at] ?? 0
    if (amount !== +open) continue
    if (kitchenAccessible(s, index)) {
      // A line from the eye to the carton must pass below the closed
      // drawer and between the sides of the cupboard.
      const [x, y] = kitchenPickup(store), t = (.659 - x) / (p.x - x)
      if (!store.hinge || y + t * (eye - floor() - y) < .69 && Math.abs(t * (p.d - store.d)) < .119)
        offer(index, 'take')
    }
    offer(index, open ? 'close' : 'open')
  }
  return best
}

// A drawer translates straight out. In the cupboard's own moving axes
// its narrow edge turns about the left hinge, carrying the brass pull.
function hits(store, at, x, d) {
  if (!at) return false
  if (!store.hinge) {
    const half = store.width / 2
    return nearBox(x, d, .64, store.d - half, .687 + slide * at, store.d + half, .19)
  }
  const c = Math.cos(swing * at), s = Math.sin(swing * at)
  const u = x - .659, v = d - store.hinge
  return nearBox(u * s + v * c, u * c - v * s, 0, -.022, store.width, .028, .19)
}

export function kitchenBlocked(s, x, d) {
  if (x > 1.3 || d < -4.35 || d > -3.29) return false
  for (const store of kitchenStores) if (hits(store, s[store.at], x, d)) return true
  return false
}

// Both a host and a visitor can be standing in the path of the front.
export function kitchenClear(s, index, others = [], opening = !s[kitchenStores[index].open]) {
  const store = kitchenStores[index]
  if (!opening && !store.hinge) return true
  for (const pose of [s, ...others]) {
    const p = local(pose)
    if (!p) continue
    if (!store.hinge) {
      if (hits(store, 1, p.x, p.d)) return false
    } else for (let i = 1; i <= 12; i++) if (hits(store, i / 12, p.x, p.d)) return false
  }
  return true
}

export function advanceKitchen(s, dt, reduced = false, others) {
  let changed = false
  for (let i = 0; i < kitchenStores.length; i++) {
    const store = kitchenStores[i]
    const at = s[store.at] ?? 0, end = +!!s[store.open]
    // Someone can walk in front of the drawer after the handle was pulled.
    if (at === end || !kitchenClear(s, i, others, end)) continue
    const step = reduced ? 1 : dt / (store.hinge ? .38 : .27)
    s[store.at] = end ? Math.min(1, at + step) : Math.max(0, at - step)
    changed = true
  }
  return changed
}
