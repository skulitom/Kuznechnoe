import { flatStep } from './flatPlan.js'
import { back, halfWidth, rise, stairBay, stairEntry, stairLocal } from './stairPlan.js'

// The upper windows at 4 Novostroyek can be seen through, so the whole
// block cannot count as a solid house. From the yard the lower storey
// still screens the street beyond it, even with the entrance wide open.
const c = Math.cos(stairBay.angle), s = Math.sin(stairBay.angle)
const sill = stairBay.sill, floor = sill + flatStep * rise
// In the frame of stairPoint. Stay within the two recesses either side
// of the last entrance and allow for the deepest window reveal.
const left = -10.6, right = 7.7, recess = 1.3
const stride = .16, margin = stride + .04

// The outermost line we can count on hitting this end of the wall.
// Shrink the wall and widen the tested box for a step since the last check.
function side(sign, reach, distance) {
  const slope = (reach - margin) / (distance + margin)
  return { x: sign * c - slope * s, z: sign * s + slope * c, limit: -margin * (1 + slope) }
}
function clears({ x, z, limit }, west, north, east, south) {
  return x * (x > 0 ? east : west) + z * (z > 0 ? south : north) > limit
}

export function courtyardSight() {
  let x, y, z, depth, low, high, a, b
  function update(eye) {
    if (a && Math.hypot(eye.x - x, eye.z - z, eye.y - y) <= stride) return false
    const here = stairLocal(eye.x, eye.z)
    // The porch projects beyond the recessed walls. At the poster and
    // straight in front of the steps we can keep using the stairwell
    // walls until the walker comes within the swing of the door.
    const distance = here && Math.abs(here[0]) <= halfWidth ? stairEntry.w + stairEntry.width : 2.5
    if (!here || here[1] < distance || here[0] < left + margin || here[0] > right - margin ||
        eye.y < sill + margin || eye.y > floor - margin) {
      if (!a) return false
      a = null
      return true
    }
    const [u, w] = here
    x = eye.x
    y = eye.y
    z = eye.z
    // Keep everything in the building, including its back wall.
    depth = w + 15
    a = side(-1, u - left, w + recess)
    b = side(1, right - u, w + recess)
    // The staircase has solid side and back walls up to the flat floor.
    // A line through the entrance must stay in this band all the way to
    // the back of the stairs. Higher lines can escape into the flat.
    const through = w + back + .2 + margin
    low = (y - sill - margin) / through
    high = (floor - y - margin) / through
    return true
  }
  function hidden({ min, max }) {
    if (!a) return false
    const west = min.x - x, north = min.z - z
    const near = s * west - c * north - margin
    if (near < depth || max.y - y + margin > high * near || y - min.y + margin > low * near) return false
    const east = max.x - x, south = max.z - z
    return !clears(a, west, north, east, south) && !clears(b, west, north, east, south)
  }
  return { update, hidden }
}
