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
export function hits(store, at, x, d) {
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
