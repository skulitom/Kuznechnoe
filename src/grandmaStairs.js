import { flatDepth, flatStep } from './flatPlan.js'
import { grandmaStops } from './grandmaPaths.js'
import { front, halfWidth, run, stairEntry, stairFloor, stairPoint } from './stairPlan.js'

const lane = stairEntry.x
function point(u, w, step) {
  const [x, z] = stairPoint(u, w)
  return { x, y: stairFloor(x, z, step), z }
}

// Sample each tread at its centre. The same plan position occurs on
// several floors, so keep the expected level when asking for the height.
function flight(top, side) {
  return Array.from({ length: 8 }, (_, i) => {
    const tread = side > 0 ? 7 - i : i
    return point(side * lane, -front - (tread + .5) * run, top - i)
  })
}

const { x, y, z } = grandmaStops.hall
const approach = point(halfWidth + 1.44, -flatDepth, flatStep)
const upper = flight(flatStep, 1)
const inside = point(lane, -1.48, 0)
export const grandmaStairs = [
  { x, y, z }, approach, point(lane, -flatDepth, flatStep),
  ...upper,
  point(lane, -front + run / 2, 16), point(lane, -1.47, 16),
  point(-lane, -1.47, 16), point(-lane, -front + run / 2, 16),
  ...flight(16, -1),
  point(-lane, -flatDepth, 8), point(lane, -flatDepth, 8),
  ...flight(8, 1),
  point(lane, -front + run / 2, 0), inside,
  point(lane, 1.55, 0), point(lane, 1.71, 0), point(lane, 1.92, 0),
]

// The flat door can swing back over the top two treads. Hold it open
// across the entire sweep, whether going out or coming home.
const fromHall = grandmaStairs.indexOf(approach)
const clearOfLeaf = grandmaStairs.indexOf(upper[2])
const porch = grandmaStairs.indexOf(inside)
export function grandmaStairDoor(a, b) {
  const i = Math.min(a, b)
  if (i >= fromHall && i < clearOfLeaf) return 'apartment'
  if (i === porch) return 'stair'
}
