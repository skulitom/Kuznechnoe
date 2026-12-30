import { shareConditions } from './conditions.js'
import { openGround } from './outskirts.js'
import { inStairs, lastStep, stairStep } from './stairPlan.js'
import { inSunShop, sunUpper } from './sunPlan.js'

// The town uses metres east (+x) and south (+z) of this point. Links put
// latitude first and measure the heading clockwise from north in degrees.
const north = 61.123, east = 29.86, metresLat = 111430, metresLon = 53890
const bearing = yaw => -yaw * 180 / Math.PI
const metres = (lat, lon) => [(lon - east) * metresLon, (north - lat) * metresLat]
export function walkCoordinates({ x, z }, precision = 6) {
  return [(north - z / metresLat).toFixed(precision), (east + x / metresLon).toFixed(precision)]
}

// Rounding can put a walker outside a lane or inside a wall. Check the
// arrival without a search radius so the visitor won't jump to another room.
function linkCoordinates(s, player) {
  const stairs = inStairs(s.x, s.z)
  const tread = stairs && stairStep(s.x, s.z, s.stairStep)
  // At Solnishko the side of the half landing selects the flight.
  const floor = (x, z) => inSunShop(x, z) ? sunUpper(x, z, !!s.sunUpper) : null
  const level = floor(s.x, s.z)
  const pair = walkCoordinates(s, stairs ? 8 : 6)
  function fits(point) {
    const [x, z] = metres(...point)
    return openGround(x, z) && floor(x, z) === level &&
      (!stairs || inStairs(x, z) && stairStep(x, z, s.stairStep) === tread) &&
      !player?.start?.(x, z, 0, s.sunUpper, true, s.stairStep).error
  }
  if (fits(pair) || !openGround(s.x, s.z)) return pair
  const [lat, lon] = walkCoordinates(s, 8).map(Number)
  for (const a of [0, 1, -1]) for (const b of [0, 1, -1]) {
    const near = [(lat + a * 1e-8).toFixed(8), (lon + b * 1e-8).toFixed(8)]
    if (fits(near)) return near
  }
  return pair
}

function viewFields(s, pair, short = false) {
  const angle = bearing(s.yaw)
  const fields = [...pair, short ? angle : Math.round((angle % 360 + 360) % 360)]
  const floor = s.stairStep && inStairs(s.x, s.z) ? s.stairStep + 1 : s.sunUpper ? 2 : 0
  if (!short || floor) fields.push((s.pitch * 180 / Math.PI).toFixed(2), s.fov.toFixed(2))
  if (floor) fields.push(floor)
  return fields.join(',')
}

// In the Friends edition use the short form unless the floor matters.
export function friendsWalk(s, player) {
  return '#walk=' + viewFields(s, linkCoordinates(s, player), true)
}

export function shareWalk(href, s, player) {
  const pair = linkCoordinates(s, player)
  const coordinates = pair.join(', '), url = new URL(href)
  if (url.protocol === 'file:') return { coordinates, text: coordinates }

  shareConditions(url.searchParams, s)
  // A place can be visited by someone who doesn't play the story.
  url.searchParams.delete('game')
  url.searchParams.delete('crew')
  url.hash = 'walk=' + viewFields(s, pair)
  return { coordinates, text: url.href }
}

// Used both to prepare the first view and to open the link once the town is ready.
export function readWalkLink(hash) {
  if (!hash.startsWith('#walk=')) return
  const fields = hash.slice(6).split(',')
  if (fields.length < 3 || fields.length > 6 || fields.some(field => !field.trim())) return
  const values = fields.map(Number)
  if (!values.every(Number.isFinite)) return
  const [lat, lon, heading, tilt, angle, floor] = values
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) return
  const [x, z] = metres(lat, lon)
  const stairs = inStairs(x, z)
  // Field six counts treads from one. At Solnishko, 2 means upstairs.
  if (floor != null && floor !== 2 && !(stairs && Number.isInteger(floor) && floor >= 1 && floor <= lastStep + 1)) return
  return {
    x, z, yaw: -(heading % 360) * Math.PI / 180,
    upper: floor === 2 && inSunShop(x, z), stairStep: stairs ? (floor ?? 1) - 1 : 0,
    pitch: tilt == null ? undefined : Math.max(-1.5, Math.min(1.5, tilt * Math.PI / 180)),
    fov: angle == null ? undefined : Math.max(12, Math.min(73, angle)),
  }
}
