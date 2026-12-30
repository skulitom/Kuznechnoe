import { shopAngle, shopLocal, landingSteps } from './shopPlan.js'
import { nearDisplay } from './shopClearance.js'
import { friendInWay, leafTouches } from './swingDoor.js'

// The sketch is viewed from the front step. x goes right, d goes into
// the building. Both rooms use the same counter and stairwell footprint.
export const sill = landingSteps[0][1]
export const doorX = 9.922,
  leaf = 0.749
export const rise = 2.86
// Whoever is this far above the ground floor is on the roof.
export const lid = 5.2
// The top of the doorway.
const lintel = 2.25
export const stair = { wall: 7.82, divider: 9.42, start: 3.43, end: 6.59, count: 9 }
export const counter = { front: 4.89, back: 5.83, left: 6.04, right: 7.26 }
export const rocketStand = { x: 4.79, d: 5.11, pack: 6 }
export const crackerStand = { x: 3.87, d: 5.11 }
export const popperStand = { x: 3.198, d: 5.11 }
// The trays from left to right, and where one ends and the next begins.
const trays = [['poppers', crackerStand.x - .448], ['petards', crackerStand.x], ['owls', (crackerStand.x + rocketStand.x) / 2], ['rockets', rocketStand.x + .001], ['sparklers', Infinity]]
export const sunPacks = trays.map(([id]) => id)
export const freezer = [3.02, 5.55, 0.34, 1.31]
export const clerk = [4.96, 6.25]
const width = 12,
  depth = 8.65
export function sunCoords(x, z) {
  if (x < 1183 || x > 1201 || z < 51 || z > 69) return
  const [u, w] = shopLocal(x, z)
  return [u, -w]
}
export function inSunShop(x, z) {
  const p = sunCoords(x, z)
  return !!p && p[0] > 0 && p[0] < width && p[1] >= 0 && p[1] < depth
}

// There are two possible floor heights in the shop, but only one in
// the stairwell. Crossing the half landing selects the returning flight.
export function sunUpper(x, z, upper) {
  if (!inSunShop(x, z)) return false
  const [u, d] = sunCoords(x, z)
  return u > stair.wall && d >= stair.start ? u < stair.divider : upper
}
export function sunFloor(x, z, upper) {
  if (!inSunShop(x, z)) return
  const [u, d] = sunCoords(x, z)
  if (u > stair.wall && d >= stair.start) {
    const f = Math.min(1, (d - stair.start) / (stair.end - stair.start))
    return sill + rise * (u > stair.divider ? f / 2 : 1 - f / 2)
  }
  return sill + (upper ? rise : 0)
}

export function sunAction(s) {
  if (s.mode !== 'walk') return
  const p = sunCoords(s.x, s.z)
  if (!p) return
  const [u, d] = p
  const front = Math.cos(s.yaw + shopAngle)
  if (s.sunUpper && u > 2.6 && u < stair.wall && d > 2.32 && d < 7.7) {
    // Serve the whole upstairs till, including the aisle by the fireworks shelf.
    const dx = Math.max(popperStand.x, Math.min(6.65, u)) - u
    const dd = (d > counter.back ? 7.88 : rocketStand.d) - d
    const side = -Math.sin(s.yaw + shopAngle)
    if (dd * front + dx * side > .38 * Math.hypot(dx, dd)) {
      // Project the view onto the line of trays. Keep the whole counter
      // usable when approached from the side aisle.
      const across = Math.abs(front) > .1 ? u + (rocketStand.d - d) * side / front : u
      return trays.find(([, end]) => across <= end)[0]
    }
  }
  if (
    !s.sunUpper &&
    Math.abs(u - doorX) < 1.27 &&
    Math.abs(d) < 3.12 &&
    (d < 0 ? front > 0.25 : front < -0.25)
  ) {
    if (!s.sunOpen) return 'open'
    if (Math.abs(d) > 1.11) return 'close'
  }
  const mid = (counter.front + counter.back) / 2
  if (
    !s.sunUpper &&
    u > counter.left - 0.24 &&
    u < counter.right + 0.24 &&
    Math.abs(d - mid) < 2.06 &&
    (d < mid ? front > 0.26 : front < -0.26)
  ) {
    if (!s.sunHatch) return 'raise'
    if (Math.abs(d - mid) > 0.82) return 'lower'
  }
}
export function sunStatus(s) {
  const p = sunCoords(s.x, s.z)
  if (!p) return
  const inside = inSunShop(s.x, s.z)
  if (!inside && (Math.abs(p[0] - doorX) > 1.5 || Math.abs(p[1]) > 3.2)) return
  return {
    id: 'sunshop',
    inside,
    floor: inside ? (s.sunUpper ? 2 : 1) : null,
    door: s.sunSwing || 0,
    hatch: s.sunLift || 0,
    action: sunAction(s) || null,
  }
}
export function useSunDoor(s) {
  const action = sunAction(s)
  if (!action || sunPacks.includes(action)) return false
  if (action === 'raise' || action === 'lower') s.sunHatch = action === 'raise'
  else {
    s.sunOpen = action === 'open'
    // The paired leaves swing away from the visitor.
    if (s.sunOpen && !s.sunSwing) s.sunOut = sunCoords(s.x, s.z)[1] > 0
  }
  return true
}
const atDoor = (u, d) => Math.abs(u - doorX) < 1 && Math.abs(d) < 1.1
const atHatch = (u, d) => u > counter.left - 0.2 && u < counter.right + 0.2 &&
  d > counter.front - 0.32 && d < counter.back + 0.32
export function swingSunDoors(s, dt, reduced, others = []) {
  const swing = s.sunSwing || 0, lift = s.sunLift || 0
  let open = s.sunOpen || s.sunPassing
  if (swing === (open ? 1 : 0) && lift === (s.sunHatch ? 1 : 0)) return false
  const p = !s.sunUpper && sunCoords(s.x, s.z)
  const occupied = near => p && near(...p) || friendInWay(others, ({ x, z, y }) => {
    if (y != null && Math.abs(y - sill) > 1.2) return false
    const q = sunCoords(x, z)
    return q && near(...q)
  })
  // Hold a passing shopper's door without saving it as the walker's choice.
  if (swing && !open && occupied(atDoor)) open = true
  if (lift && !s.sunHatch && occupied(atHatch)) s.sunHatch = true
  const advance = (v, target) => reduced ? target : v + Math.sign(target - v) * Math.min(1.94 * dt, Math.abs(target - v))
  const next = advance(swing, open ? 1 : 0)
  s.sunSwing = swing
  if (swing !== next) {
    const from = opening(swing), to = opening(next)
    const crosses = (u, d) => {
      const x = leaf - Math.abs(u - doorX), z = s.sunOut ? -d : d
      return !leafTouches(x, z, leaf, 0.33, from) && leafTouches(x, z, leaf, 0.33, to, from)
    }
    if (!occupied(crosses)) s.sunSwing = next
  }
  s.sunLift = advance(lift, s.sunHatch ? 1 : 0)
  return swing !== s.sunSwing || lift !== s.sunLift
}
export const opening = (t = 0) => (Math.PI / 2) * t * t * (3 - 2 * t)
const displays = [
  [0.17, counter.left, counter.front, counter.back],
  [counter.right, stair.wall, counter.front, counter.back],
  [0.16, 0.83, 1.15, 4.76],
  [0.17, 7.76, 7.78, 8.53],
  freezer,
]
// `height` is how high somebody or something gets over what is in the way.
export function sunBlocked(x, z, state, upper, height = -Infinity, space = .27, measured = false) {
  const p = sunCoords(x, z)
  if (!p) return false
  const [u, d] = p
  const r = measured ? .03 : .27,
    edge = r + 0.15
  if (u < -r || u > width + r || d < -1.18 || d > depth + r) return false
  const offset = Math.abs(u - doorX), door = !upper && height < sill + lintel
  if (d > -r && (u < edge || u > width - edge || d > depth - edge)) return true
  if (d < edge && d > -r && (!door || offset > leaf - r)) return true
  if (door && offset < leaf + 0.33 && leafTouches(leaf - offset, state.sunOut ? -d : d, leaf, 0.33, opening(state.sunSwing))) return true
  if (d < 0) return false
  const wall = measured ? .1 : .34, rail = measured ? .07 : .31
  if (d > stair.start - rail && u > stair.wall - wall) {
    if (u < stair.wall + wall) return true
    if (d < stair.end + rail && Math.abs(u - stair.divider) < rail) return true
    // Closed underside at the foot, guardrail over the opening at the top.
    if (d < stair.start + 0.1 && u < stair.divider !== !!upper) return true
  }
  // A hand can reach into the gap between a walker's feet and a display.
  // The freezer and the toy chest upstairs both have an 82 cm top.
  if (!measured) for (const display of displays) {
    if (display === freezer && space < r && height > sill + (upper ? rise : 0) + .82 + space) continue
    const [l, h, front, back] = display
    if (nearDisplay(u, d, l, h, front, back, space)) return true
  }
  if (
    !upper &&
    d > counter.front - r &&
    d < counter.back + r &&
    u > counter.left &&
    u < counter.right &&
    (state.sunLift || 0) < 0.94
  )
    return true
  // A measured sight line already tested the clerk's actual shape.
  return !measured && !upper && (u - clerk[0]) ** 2 + (d - clerk[1]) ** 2 < 0.57 ** 2
}
export function sunCeiling(x, z, upper, feet = -Infinity) {
  const p = sunCoords(x, z)
  // Neither counts for whoever walks on the roof.
  if (!p || feet > sill + lid) return Infinity
  const [u, d] = p
  // The doorway lintel is below a player standing on the outside canopy.
  if (d < 0 && feet >= sill + lintel) return Infinity
  if (!upper && Math.abs(u - doorX) <= 1.35 && d >= -1.9 && d < 0.4) return sill + lintel
  if (!inSunShop(x, z)) return Infinity
  return sill + (upper || (u > stair.wall && d >= stair.start) ? 5.51 : rise - 0.14)
}
