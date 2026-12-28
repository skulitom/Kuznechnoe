import { story } from './gameMode.js'
import { tr } from './language.js'
import { teaLower, teaUpper } from './teaLiftPlan.js'

// Panel centres, 1.2 m above the feet. Both cases face south.
export const dispatchPoint = { x: 583, y: 46.06, z: -1326, yaw: 0 }
export const scalePoint = { x: 573, y: 6.01, z: -1483, yaw: 0 }

// The two cases have the same working height. Use the difference on
// their plates and on both pieces of signed paperwork.
export const benchDrop = (dispatchPoint.y - scalePoint.y).toFixed(2)
export const benchDistance = () => tr(benchDrop.replace('.', ',') + ' м', benchDrop + ' m')

// Pass the lip on the west, then follow the slope back towards the bench.
export const trail = [
  dispatchPoint,
  { x: 570, z: -1323 },
  { x: 559, z: -1325 },
  { x: 560, z: -1334 },
  { x: 572, z: -1348 },
  { x: 582, z: -1365 },
  { x: 590, z: -1384 },
  { x: 585, z: -1401 },
  { x: 580, z: -1421 },
  { x: 577, z: -1441 },
  { x: 575, z: -1460 },
  scalePoint,
]

function atCase(x, z, point, halfWidth, depth) {
  const side = Math.abs(x - point.x) - halfWidth, along = z - point.z
  return side < .38 && Math.hypot(Math.max(0, side), Math.max(0, along - .06, -along - depth)) < .38
}

function atPost(x, z, p) {
  return Math.abs(z - p.z) < .52 &&
    Math.hypot(Math.max(0, Math.abs(x - p.x) - .2), Math.max(0, Math.abs(z - p.z) - .14)) < .38
}

export function quarryBlocks(x, z) {
  if (Math.abs(x - dispatchPoint.x) > 13 || !story()) return false
  return atCase(x, z, dispatchPoint, .4, .24) || atCase(x, z, scalePoint, .54, .52) ||
    atPost(x, z, teaLower) || atPost(x, z, teaUpper)
}
