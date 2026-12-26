import * as T from 'three'
import { food, isFood } from './foodPlan.js'

// What stands on the shelves, as the shops are filled. What a shopper looks at
// is what they buy, so every pack is kept with its place and size.
const stalls = new Map()
const { abs, max, min, hypot, sin, cos } = Math

// Shop coordinates, like the builders: d grows towards the back wall. Goods
// further away than an arm's length are handed over by the seller.
export function stall(parent, arm = 2.3) {
  if (stalls.has(parent)) return stalls.get(parent)
  const goods = [], walls = []
  const shop = {
    goods, walls, parent, arm,
    // The middle of the base, the size and the turn. Whatever isn't for sale
    // still hides what is behind it. `take` puts the pack away or back, and
    // `refill` is how many seconds a machine needs to serve another.
    offer(id, x, y, d, [w, h, l], { angle = 0, open = false, behind = false, price, take, refill, arm: reach = shop.arm } = {}) {
      const sold = isFood(id)
      if (!sold && behind) return
      goods.push({
        id: sold ? id : null, price: sold ? price ?? food(id).price : 0, x, y: y + h / 2, z: -d,
        w: w / 2, h: h / 2, l: l / 2, sin: sin(angle), cos: cos(angle), open, take, refill, reach, gone: false,
      })
    },
    // Counters and backs of shelves that nobody can see through.
    wall(x, y, d, w, h, l) {
      walls.push({ x, y, z: -d, w: w / 2, h: h / 2, l: l / 2, sin: 0, cos: 1 })
    },
  }
  stalls.set(parent, shop)
  return shop
}
// Goods are kept in the shop's local coordinates, including on rotated shelves.
export function warePosition({ ware, shop }) {
  return new T.Vector3().copy(ware).applyMatrix4(shop.parent.matrixWorld)
}
export const allStalls = () => [...stalls.values()]

// How far along the ray a turned box is met, or how widely it is missed.
const box = { near: 0, gap: 0 }
function meet(g, e, v) {
  const ax = e.x - g.x, az = e.z - g.z
  const x = ax * g.cos - az * g.sin, y = e.y - g.y, z = ax * g.sin + az * g.cos
  const i = v.x * g.cos - v.z * g.sin, j = v.y, k = v.x * g.sin + v.z * g.cos
  let near = 0, far = Infinity
  for (const [at, along, half] of [[x, i, g.w], [y, j, g.h], [z, k, g.l]]) {
    if (abs(along) < 1e-9) {
      if (abs(at) > half) far = -1
      continue
    }
    const a = (-half - at) / along, b = (half - at) / along
    near = max(near, min(a, b))
    far = min(far, max(a, b))
  }
  if (near <= far) {
    box.near = near
    box.gap = 0
    return box
  }
  const t = max(0, -(x * i + y * j + z * k))
  box.near = t
  box.gap = hypot(max(0, abs(x + i * t) - g.w), max(0, abs(y + j * t) - g.h), max(0, abs(z + k * t) - g.l))
  return box
}

const eye = new T.Vector3(), look = new T.Vector3(), inverse = new T.Matrix4()
// The pack in the line of sight, or the closest one beside it.
export function aimedWare(from, yaw, pitch, slack = .035) {
  let best
  for (const shop of stalls.values()) {
    const { parent, goods, walls } = shop
    inverse.copy(parent.matrixWorld).invert()
    eye.set(from.x, from.y, from.z).applyMatrix4(inverse)
    if (!goods.length || abs(eye.y - 1.6) > 1.2 || hypot(eye.x, eye.z) > 40) continue
    look.set(-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)).transformDirection(inverse)
    let end = Infinity, hit, close, least = slack
    for (const wall of walls) {
      const { near, gap } = meet(wall, eye, look)
      if (!gap) end = min(end, near)
    }
    for (const g of goods) {
      if (g.gone) continue
      const x = eye.x - g.x, y = eye.y - g.y, z = eye.z - g.z
      if (x * x + y * y + z * z > (g.reach + .25) ** 2) continue
      // Only from the side it faces.
      if (!g.open && x * g.sin + z * g.cos < 0) continue
      const { near, gap } = meet(g, eye, look)
      if (near > g.reach) continue
      if (!gap && near < end) {
        end = near
        hit = g
      } else if (gap && gap < least && g.id) {
        least = gap
        close = { g, near }
      }
    }
    const g = hit ?? (close && close.near < end + .06 ? close.g : undefined)
    if (g) best = { ware: g, shop }
  }
  return best?.ware.id ? best : undefined
}

export function takeWare({ ware, shop }) {
  if (ware.gone || !ware.take) return
  ware.gone = true
  ware.take(true)
  if (ware.refill) setTimeout(back, ware.refill * 1000, ware)
  else shop.taken = true
}
function back(ware) {
  ware.gone = false
  ware.take(false)
}
// The shelves are filled again once nobody is looking.
export function restock({ x, z }) {
  for (const shop of stalls.values()) {
    if (!shop.taken) continue
    const at = shop.parent.matrixWorld.elements
    if (hypot(at[12] - x, at[14] - z) < 45) continue
    for (const ware of shop.goods) if (ware.gone && !ware.refill) back(ware)
    shop.taken = false
  }
}
