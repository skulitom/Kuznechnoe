import { roadIndex } from './roads.js'
import { hillPaths } from './lookout.js'
import { yardTracks } from './novYards.js'
import { shopWalks } from './shopApproaches.js'
import { sandTrack } from './shoreAccess.js'
import { shopLocal, landingSteps } from './shopPlan.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { inGrocer } from './grocerPlan.js'
import { inStairs, flatRoom } from './stairPlan.js'
import { flatStep } from './flatPlan.js'
import { aboard, onYardDrive, railLocal, stationSurface } from './stationPlan.js'
import { marshCrossing } from './railMarsh.js'
import { span, reach, crossings } from './creekPlan.js'
import { crossing, trackPosition } from './levelCrossing.js'

// The same half width as the ballast drawn under the rails.
const ballast = 2.23
const tiled = new Set(['bath', 'toilet', 'kitchen'])

function local([x0, z0, angle], x, z) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s]
}
function planks(x, z) {
  if (marshCrossing(x, z)) return true
  if (x < 311 || x > 362 || z < 2 || z > 36) return false
  const [u, v] = local(span, x, z)
  if (Math.abs(v) < 0.94 && u > -0.87 && u < reach + 0.84) return true
  return crossings.some(axis => {
    const [along, side] = local(axis, x, z)
    return Math.abs(along) < 1.5 && Math.abs(side) < 2.11
  })
}

// The gravel yard in front of Solnishko and the concrete steps at its door,
// along the shop front and away from it.
const yard = [
  [0.36, 25.91, 0, 4.4],
  [-10.8, 25.91, 4.37, 10.2],
  [21.7, 25.7, -8.45, 0],
  [-9.56, 0, -9, 4.4],
  [16.5, 33.8, 10.2, 19.8],
  [7.8, 21.2, 27.1, 33],
  [21, 32, 26.5, 38],
  [6.5, 23.5, 33, 41.5],
  [15, 24, 41.5, 50],
  [0.45, 7, 35.3, 43],
]
function shopFront(x, z) {
  if (x < 1160 || x > 1225 || z < 50 || z > 110) return
  const [u, w] = shopLocal(x, z)
  if (u > 8.52 && u < 11.32 && w >= 0 && w < landingSteps.at(-1)[0]) return 'concrete'
  if (yard.some(([left, right, near, far]) => u > left && u < right && w >= near && w < far)) return 'gravel'
}

function patch([kind, points]) {
  const xs = points.map(p => p[0]), zs = points.map(p => p[1])
  return { kind, points, west: Math.min(...xs), east: Math.max(...xs), north: Math.min(...zs), south: Math.max(...zs) }
}
function covers({ points, west, east, north, south }, x, z) {
  if (x < west || x > east || z < north || z > south) return false
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [a, b] = points[i], [c, d] = points[j]
    if (b > z !== d > z && x < a + (z - b) * (c - a) / (d - b)) inside = !inside
  }
  return inside
}

// Which floor the walker is on indoors, or undefined out of doors.
export function flooring(s) {
  const { x, z } = s
  if (aboard(x, z)) return 'carriage'
  if (inShop(x, z, true) || inTicketOffice(x, z) || inGrocer(x, z)) return 'tile'
  if (inSunShop(x, z)) return 'boards'
  const shop = shopAt(x, z)
  if (shop) return shop.underfoot
  if (!inStairs(x, z)) return
  const room = s.stairStep === flatStep && flatRoom(x, z)
  return room ? tiled.has(room) ? 'tile' : 'boards' : 'concrete'
}

// What the soles meet, from the same plans that draw the ground.
export function footing(data) {
  const roads = roadIndex([...data.roads, ...hillPaths, ...yardTracks, ...shopWalks])
  const rails = roadIndex(data.rails.filter(([, platform]) => !platform).map(([line]) => [line, 2 * ballast, true, '']))
  // Smaller patches are listed last on the map, on top of larger ones.
  const patches = data.areas.map(patch)
  const layer = (x, z, kinds) => patches.some(p => kinds.includes(p.kind) && covers(p, x, z))
  return (s, onRoof = false, { raised = 0, block = false } = {}) => {
    const { x, z, season } = s
    if (onRoof) return 'metal'
    const floor = flooring(s)
    if (floor) return floor
    if (planks(x, z)) return 'wood'
    const front = shopFront(x, z)
    if (front) return front
    if (x > 747 && x < 886 && z > 1046 && z < 1218 && stationSurface(...railLocal(x, z)) > 0.1) return 'asphalt'
    const road = roads.underfoot(x, z)
    if (rails.underfoot(x, z)) {
      const [u, w] = trackPosition(x, z)
      return Math.hypot(u, w) < 12 && road && !road.dirt || Math.hypot(x - crossing.x, z - crossing.z) < 4 ? 'concrete' : 'ballast'
    }
    if (block || road?.stairs) return layer(x, z, [4, 5]) ? 'stone' : 'concrete'
    if (road && !road.dirt) return 'asphalt'
    if (road) return road.width < 2 ? 'earth' : 'gravel'
    if (onYardDrive(x, z)) return 'gravel'
    if (layer(x, z, [11]) || sandTrack(x, z) < 1.4) return 'sand'
    if (layer(x, z, [4, 5])) return 'stone'
    // In town, yards and paths are a thin skin over the ground. Slabs and
    // steps are thicker, and the old foundation is filled with gravel.
    // West of the school, raised ground means earth banks and ditches.
    if (raised > 0.03 && x > 740) {
      if (Math.hypot(x - 1096, z - 213) < 40) return 'gravel'
      return raised > 0.14 ? 'concrete' : 'asphalt'
    }
    if (layer(x, z, [3])) return 'bog'
    if (layer(x, z, [1, 9])) return season === 2 ? 'leaves' : 'litter'
    if (layer(x, z, [6, 12])) return 'earth'
    return 'grass'
  }
}
