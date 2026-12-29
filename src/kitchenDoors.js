import { nearBox } from './flatPlan.js'

export const slide = .355, swing = 86 * Math.PI / 180
export const kitchenStores = [
  ['foilDrawer', -3.94, 'rest-alenka'],
  ['cupDrawer', -3.666, 'rest-smetana'],
  ['juiceCupboard', -3.94, 'rest-juice-apple'],
].map(([key, d, item], i) => ({
  key, item, d, x: .648, y: i === 2 ? .4 : .775, width: .269, height: i === 2 ? .57 : .165,
  open: key + 'Open', at: key + 'At', taken: key + 'Taken', hinge: i === 2 ? -4.0745 : undefined,
}))

// A drawer translates straight out. In the cupboard's own moving axes
// its narrow edge turns about the left hinge, carrying the brass pull.
const pivot = .659, back = -.022, front = .028, clearance = .19
function nearDoor(width, at, u, v) {
  const c = Math.cos(swing * at), s = Math.sin(swing * at)
  return nearBox(u * s + v * c, u * c - v * s, 0, back, width, front, clearance)
}
export function hits(store, at, x, d) {
  if (!at) return false
  if (!store.hinge) {
    const half = store.width / 2
    return nearBox(x, d, .64, store.d - half, .687 + slide * at, store.d + half, clearance)
  }
  return nearDoor(store.width, at, x - pivot, d - store.hinge)
}

// Between the two end positions the outside of the sweep is traced by
// the corners. A corner is nearest when it points straight at the walker.
export function sweeps(store, x, d) {
  if (!store.hinge) return hits(store, 1, x, d)
  const u = x - pivot, v = d - store.hinge, { width } = store
  if (nearDoor(width, 0, u, v) || nearDoor(width, 1, u, v)) return true
  const angle = Math.atan2(u, v), radius = Math.hypot(u, v)
  for (const along of [0, width]) for (const across of [back, front]) {
    const turn = angle - Math.atan2(across, along)
    if (turn > 0 && turn < swing && radius < Math.hypot(along, across) + clearance) return true
  }
  return false
}

export function kitchenBlocked(s, x, d) {
  if (x > 1.3 || d < -4.35 || d > -3.29) return false
  for (const store of kitchenStores) if (hits(store, s[store.at], x, d)) return true
  return false
}
