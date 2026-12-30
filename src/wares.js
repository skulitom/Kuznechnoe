import * as T from 'three'
import { food, isFood } from './foodPlan.js'

// What stands on the shelves, as the shops are filled. What a shopper looks at
// is what they buy, so every pack is kept with its place and size.
const stalls = new Map()
const { abs, max, min, hypot, sin, cos } = Math
const batch = 16, parallel = 1e-9

// Whatever `lay` builds becomes one thing to buy.
export function offered({ mark, since, hide, pickShape, shop }, id, at, size, lay, more) {
  const before = mark()
  lay()
  const pieces = since(before)
  const options = { ...more, take: gone => hide(pieces, gone) }
  if (options.pick) options.pick = options.pick.bind(null, pieces)
  else if (pickShape) Object.assign(options, pickShape(pieces, options.loose))
  shop.offer(id, ...at, size, options)
}

// Shop coordinates, like the builders: d grows towards the back wall. Goods
// further away than an arm's length are handed over by the seller.
export function stall(parent, arm = 2.3) {
  if (stalls.has(parent)) return stalls.get(parent)
  const goods = [], walls = [], shelves = []
  const shop = {
    goods, walls, shelves, parent, arm, reach: 0,
    // The middle of the base, the size and the turn. Whatever isn't for sale
    // still hides what is behind it. `take` puts the pack away or back, and
    // `refill` is how many seconds a machine needs to serve another. A
    // shaped item can refine the box hit with its own surface distance.
    offer(id, x, y, d, [w, h, l], { angle = 0, open = false, behind = false, price, take, refill, pick, bounds, arm: reach = shop.arm } = {}) {
      const sold = isFood(id)
      if (!sold && behind) return
      // Packs tend to be added a shelf at a time. Bound consecutive groups
      // in that same order so exact ties and unsold packs still hide the next one.
      if (goods.length % batch === 0) shelves.push({ left: Infinity, right: -Infinity, back: Infinity, front: -Infinity })
      const shelf = shelves[shelves.length - 1], radius = (w + l) / 2
      shelf.left = min(shelf.left, x - radius, bounds?.min.x ?? Infinity)
      shelf.right = max(shelf.right, x + radius, bounds?.max.x ?? -Infinity)
      shelf.back = min(shelf.back, -d - radius, bounds?.min.z ?? Infinity)
      shelf.front = max(shelf.front, -d + radius, bounds?.max.z ?? -Infinity)
      shop.reach = max(shop.reach, reach)
      goods.push({
        id: sold ? id : null, price: sold ? price ?? food(id).price : 0, x, y: y + h / 2, z: -d,
        w: w / 2, h: h / 2, l: l / 2, sin: sin(angle), cos: cos(angle), open, take, refill, reach, gone: false, pick, bounds,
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
const box = { near: 0, far: 0, gap: 0 }
function clip(at, along, half) {
  if (abs(along) < parallel) {
    if (abs(at) > half) box.far = -1
    return
  }
  const a = (-half - at) / along, b = (half - at) / along
  box.near = max(box.near, min(a, b))
  box.far = min(box.far, max(a, b))
}
function meet(g, e, v) {
  const ax = e.x - g.x, az = e.z - g.z
  const x = ax * g.cos - az * g.sin, y = e.y - g.y, z = ax * g.sin + az * g.cos
  const i = v.x * g.cos - v.z * g.sin, j = v.y, k = v.x * g.sin + v.z * g.cos
  box.near = 0
  box.far = Infinity
  clip(x, i, g.w)
  clip(y, j, g.h)
  clip(z, k, g.l)
  if (box.near <= box.far) {
    box.gap = 0
    return box
  }
  const t = max(0, -(x * i + y * j + z * k))
  box.near = t
  box.gap = hypot(max(0, abs(x + i * t) - g.w), max(0, abs(y + j * t) - g.h), max(0, abs(z + k * t) - g.l))
  return box
}

const eye = new T.Vector3(), look = new T.Vector3(), inverse = new T.Matrix4()
const sight = new T.Ray(eye, look), entry = new T.Vector3()
// The solid fittings are axis-aligned in the shop's frame. For a ray
// return the first wall distance, for a segment the fraction travelled.
function toWall(walls, dx, dy, dz, end = Infinity) {
  for (const wall of walls) {
    box.near = 0
    box.far = end
    clip(eye.x - wall.x, dx, wall.w)
    clip(eye.y - wall.y, dy, wall.h)
    clip(eye.z - wall.z, dz, wall.l)
    if (box.near <= box.far) end = box.near
  }
  return end
}

// A near miss can graze empty space in a shaped item's box. Check the
// center and corners before offering it across a shelf or counter.
function inView(walls, bounds) {
  if (!bounds || !walls.length) return true
  const { min: a, max: b } = bounds
  if (toWall(walls, (a.x + b.x) / 2 - eye.x, (a.y + b.y) / 2 - eye.y, (a.z + b.z) / 2 - eye.z, 1) === 1) return true
  for (let i = 0; i < 8; i++) {
    const x = (i & 1 ? a : b).x, y = (i & 2 ? a : b).y, z = (i & 4 ? a : b).z
    if (toWall(walls, x - eye.x, y - eye.y, z - eye.z, 1) === 1) return true
  }
  return false
}

// The pack in the line of sight, or the closest one beside it.
export function aimedWare(from, yaw, pitch, slack = .035) {
  let best
  for (const shop of stalls.values()) {
    const { parent, goods, walls } = shop
    inverse.copy(parent.matrixWorld).invert()
    eye.set(from.x, from.y, from.z).applyMatrix4(inverse)
    if (!goods.length || abs(eye.y - 1.6) > 1.2 || hypot(eye.x, eye.z) > 40) continue
    look.set(-sin(yaw) * cos(pitch), -sin(pitch), -cos(yaw) * cos(pitch)).transformDirection(inverse)
    let end = toWall(walls, look.x, look.y, look.z), hit, close, closeAt, least = slack
    // Both direct hits and near misses have to fall along this segment.
    // Allow for the near-parallel threshold in clip, even with zero slack.
    const pad = max(0, slack) + 2 * parallel * shop.reach
    const x2 = eye.x + look.x * shop.reach, z2 = eye.z + look.z * shop.reach
    const left = min(eye.x, x2) - pad, right = max(eye.x, x2) + pad
    const back = min(eye.z, z2) - pad, front = max(eye.z, z2) + pad
    for (let start = 0; start < goods.length; start += batch) {
      const shelf = shop.shelves[start / batch]
      if (shelf.right < left || shelf.left > right || shelf.front < back || shelf.back > front) continue
      for (let i = start, stop = min(start + batch, goods.length); i < stop; i++) {
        const g = goods[i]
        if (g.gone) continue
        const x = eye.x - g.x, y = eye.y - g.y, z = eye.z - g.z
        if (x * x + y * y + z * z > (g.reach + .25) ** 2) continue
        // Only from the side it faces.
        if (!g.open && x * g.sin + z * g.cos < 0) continue
        // Once the pointer is on a pack, only a nearer direct hit matters.
        // Skip the triangles of a covered row. From inside the bounds the
        // ray gives the exit point, which can be past a closer piece.
        if (hit && g.pick && g.bounds) {
          if (!sight.intersectBox(g.bounds, entry)) continue
          if (eye.distanceToSquared(entry) > (end + .00001) ** 2 && !g.bounds.containsPoint(eye)) continue
          const at = g.pick(eye, look)
          if (at <= g.reach && at < end) {
            end = at
            hit = g
          }
          continue
        }
        let { near, gap } = meet(g, eye, look)
        if (g.pick && (g.bounds || !gap && near < end)) {
          const at = !g.bounds || sight.intersectsBox(g.bounds) ? g.pick(eye, look) : Infinity
          // An empty corner can still be a near miss, but cannot hide
          // a direct hit on another colour behind it.
          if (at === Infinity) gap ||= Number.EPSILON
          else {
            near = at
            gap = 0
          }
        }
        if (near > g.reach) continue
        if (!gap && near < end) {
          end = near
          hit = g
        } else if (gap && gap < least && g.id) {
          least = gap
          close = g
          closeAt = near
        }
      }
    }
    const g = hit ?? (close && closeAt < end + .06 && inView(walls, close.bounds) ? close : undefined)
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
