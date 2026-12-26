import { roadIndex } from './roads.js'
import { toLine } from './highway.js'
import { molodyozhnaya, asphaltFrom, along, gapPath, wicketPath, trailEdge, pavements } from './molodyozhnayaPlan.js'
import { along as pioneerAlong, footpath, onShortcut, schoolApproach } from './pionerskayaPlan.js'
import { hillPaths } from './lookout.js'
import { yardTracks } from './novYards.js'
import { gatePaths } from './backyardPlan.js'
import { shopWalks } from './shopApproaches.js'
import { pavedYards } from './litterPlan.js'
import { sandTrack, onCarPark } from './shoreAccess.js'
import { pathDistance, sandDistance } from './ridgeClearings.js'
import { shopLocal, landingSteps, rearStep } from './shopPlan.js'
import { inShop } from './marketPlan.js'
import { inSunShop } from './sunPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { inGrocer } from './grocerPlan.js'
import { inStairs, flatRoom } from './stairPlan.js'
import { flatStep } from './flatPlan.js'
import { aboard, onYardDrive, railLocal, stationSurface } from './stationPlan.js'
import { marshCrossing } from './railMarsh.js'
import { hikeBoards } from './hikePlan.js'
import { woodSurface } from './lakeWoods.js'
import { covers, patch } from './patches.js'
import { span, reach, crossings } from './creekPlan.js'
import { crossing, trackPosition } from './levelCrossing.js'
import { bendGround } from './railBendPlan.js'
import { onPowerDrive } from './substationPlan.js'

// The same half width as the ballast drawn under the rails.
const ballast = 2.23
const tiled = new Set(['bath', 'toilet', 'kitchen'])

function local([x0, z0, angle], x, z) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return [(x - x0) * c + (z - z0) * s, (z - z0) * c - (x - x0) * s]
}
function planks(x, z) {
  if (marshCrossing(x, z) || hikeBoards(x, z)) return true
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
  if (rearStep(u, w) != null) return 'concrete'
  if (yard.some(([left, right, near, far]) => u > left && u < right && w >= near && w < far)) return 'gravel'
}

// Loose ground painted over the map includes the pine
// hollow, the car park of the beach and the sandy yard beside Priozerskoye.
function looseGround(x, z) {
  if (sandDistance(x, z) === 0) return 'sand'
  if (pathDistance(x, z) < 1 || onCarPark(x, z)) return 'gravel'
  const u = 0.895 * (x + 274) - 0.446 * (z + 400), w = 0.446 * (x + 274) + 0.895 * (z + 400)
  if (Math.abs(u) < 8.5 && Math.abs(w) < 14.7) return 'sand'
}

// Which floor the walker is on indoors, or undefined out of doors.
export function flooring(s) {
  const { x, z } = s
  if (aboard(x, z)) return 'carriage'
  if (inShop(x, z, true) || inTicketOffice(x, z) || inGrocer(x, z)) return 'tile'
  if (inSunShop(x, z)) return 'boards'
  const shop = shopAt(x, z)
  if (shop) return shop.floorAt?.(x, z) ?? shop.underfoot
  if (!inStairs(x, z)) return
  const room = s.stairStep === flatStep && flatRoom(x, z)
  return room ? tiled.has(room) ? 'tile' : 'boards' : 'concrete'
}

// Ground that a sled digs into and a snow angel fits on. Snow covers bare rock as well.
const softly = new Set(['grass', 'leaves', 'litter', 'earth', 'sand', 'bog'])
export const softGround = (kind, season) => softly.has(kind) || season === 3 && kind === 'stone'

// The map has one continuous surface for each of these streets. The
// actual asphalt ends short of the junction, and the shortcuts across
// the lawns are absent altogether. A crossing drive still takes precedence.
function schoolGround(x, z, road, approach) {
  if (road?.name === molodyozhnaya && along(x, z)[0] < asphaltFrom) return 'gravel'
  if (road && road.width >= 2) return
  if (x > 932 && x < 1056 && z > -396 && z < -216) {
    const [s, off] = along(x, z)
    if (pavements.some(p => s >= p.from && s <= p.to && Math.abs(off - p.off) <= p.wide / 2)) return 'asphalt'
    if (toLine(gapPath, x, z) < .55 || toLine(wicketPath, x, z) < .47 || trailEdge(x, z) < 0) return 'earth'
  }
  if (onShortcut(x, z)) return 'earth'
  if (approach && x > 1047 && x < 1177 && z > -396 && z < -338) {
    const [s, off] = pioneerAlong(x, z)
    if (s >= footpath.from && s <= footpath.to && Math.abs(off - footpath.off) <= footpath.wide / 2) return 'asphalt'
    if (toLine(approach.gravel, x, z) < .95) return 'gravel'
    if (toLine(approach.turn, x, z) < .36) return 'earth'
  }
}

// What the soles meet, from the same plans that draw the ground.
export function footing(data, pathSurface) {
  let approach
  for (const [points, width] of data.roads) {
    approach = schoolApproach(points, width)
    if (approach) break
  }
  const roads = roadIndex([...data.roads, ...hillPaths, ...yardTracks, ...gatePaths, ...shopWalks, ...pavedYards(data)])
  const rails = roadIndex(data.rails.filter(([, platform]) => !platform).map(([line]) => [line, 2 * ballast, true, '']))
  // Each step only needs polygons crossing its 32 m strip. Keep the exact
  // polygon test for edges and the order of the layers for overlaps.
  const patches = data.areas.map(patch)
  const strip = z => Math.floor(z / 32)
  const layer = (...kinds) => {
    const rows = new Map()
    for (const p of patches) {
      if (!kinds.includes(p.kind)) continue
      for (let row = strip(p.north); row <= strip(p.south); row++) {
        if (!rows.has(row)) rows.set(row, [])
        rows.get(row).push(p)
      }
    }
    return (x, z) => rows.get(strip(z))?.some(p => covers(p, x, z))
  }
  const rock = layer(4, 5), beach = layer(11), quarry = layer(5), bare = layer(4), bog = layer(3), wood = layer(1, 9), soil = layer(6, 12)
  return (s, onRoof = false, { raised = 0, block = false, on } = {}) => {
    const { x, z, season } = s
    if (onRoof) return 'metal'
    const floor = flooring(s)
    if (floor) return floor
    // A fallen trunk, a rock or the bed of a brook.
    if (on) return on
    if (planks(x, z)) return 'wood'
    const front = shopFront(x, z)
    if (front) return front
    if (x > 747 && x < 886 && z > 1046 && z < 1218) {
      const [u, w] = railLocal(x, z)
      // Before the platform begins there is only packed earth with stones in it, and a kerb.
      if (stationSurface(u, w) > 0.1) return u >= 4.33 || u < -23 || w < -2.55 || w >= 1.5 ? 'asphalt' : w < 1.3 ? 'gravel' : 'concrete'
    }
    const bend = bendGround(x, z)
    if (bend) return bend
    const deck = woodSurface(x, z)
    if (deck) return deck
    const road = roads.underfoot(x, z)
    if (rails.underfoot(x, z)) {
      const [u, w] = trackPosition(x, z)
      return Math.hypot(u, w) < 12 && road && !road.dirt || Math.hypot(x - crossing.x, z - crossing.z) < 4 ? 'concrete' : 'ballast'
    }
    if (block || road?.stairs) return rock(x, z) ? 'stone' : 'concrete'
    const school = schoolGround(x, z, road, approach)
    if (school) return school
    if (road && !road.dirt) return 'asphalt'
    if (road) return road.width < 2 ? 'earth' : 'gravel'
    if (onYardDrive(x, z) || onPowerDrive(x, z)) return 'gravel'
    const path = pathSurface?.(x, z)
    if (path) return path
    if (beach(x, z) || sandTrack(x, z) < 1.4) return 'sand'
    const loose = looseGround(x, z)
    if (loose) return loose
    // The floors of the quarries are crushed stone. Boulders come as `on`.
    if (quarry(x, z)) return 'gravel'
    if (bare(x, z)) return 'stone'
    // In town, yards and paths are a thin skin over the ground. Slabs and
    // steps are thicker, and the old foundation is filled with gravel.
    // West of the school, raised ground means earth banks and ditches.
    if (raised > 0.03 && x > 740) {
      if (Math.hypot(x - 1096, z - 213) < 40) return 'gravel'
      return raised > 0.14 ? 'concrete' : 'asphalt'
    }
    if (bog(x, z)) return 'bog'
    if (wood(x, z)) return season === 2 ? 'leaves' : 'litter'
    if (soil(x, z)) return 'earth'
    return 'grass'
  }
}
