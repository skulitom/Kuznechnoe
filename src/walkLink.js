import { shareConditions } from './conditions.js'
import { inStairs, lastStep } from './stairPlan.js'
import { inSunShop } from './sunPlan.js'

// The town uses metres east (+x) and south (+z) of this point. Links put
// latitude first and measure the heading clockwise from north in degrees.
const north = 61.123, east = 29.86, metresLat = 111430, metresLon = 53890
const bearing = yaw => -yaw * 180 / Math.PI
export function walkCoordinates({ x, z }, precision = 6) {
  return [(north - z / metresLat).toFixed(precision), (east + x / metresLon).toFixed(precision)]
}

// Moving from a private copy to Friends takes only the position and heading.
export function friendsWalk(s) {
  return '#walk=' + [...walkCoordinates(s), bearing(s.yaw)].join(',')
}

export function shareWalk(href, s) {
  // Two more decimal places distinguish neighbouring stair treads.
  const pair = walkCoordinates(s, inStairs(s.x, s.z) ? 8 : 6)
  const coordinates = pair.join(', '), url = new URL(href)
  if (url.protocol === 'file:') return { coordinates, text: coordinates }

  const heading = Math.round((bearing(s.yaw) % 360 + 360) % 360)
  const fields = [...pair, heading, (s.pitch * 180 / Math.PI).toFixed(2), s.fov.toFixed(2)]
  if (s.stairStep) fields.push(s.stairStep + 1)
  else if (s.sunUpper) fields.push(2)
  shareConditions(url.searchParams, s)
  // A place can be visited by someone who doesn't play the story.
  url.searchParams.delete('game')
  url.searchParams.delete('crew')
  url.hash = 'walk=' + fields.join(',')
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
  const x = (lon - east) * metresLon, z = (north - lat) * metresLat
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
