import { story } from './gameMode.js'

export const surveyPoint = { x: 947, y: 21.85, z: -1524, act: 'survey' }
export const surveyTurn = Math.atan2(6, 5)
const c = Math.cos(surveyTurn), s = Math.sin(surveyTurn)
export const sightFeet = [
  [948.7, -1521.4], [879.34, -1491.75], [817.33, -1458.75], [590.5, -1326],
]

export function surveyBlocks(x, z) {
  if (x > 590 && x < 950 && z > -1523 && z < -1325 && story()) {
    for (const [px, pz] of sightFeet) if (Math.abs(px - x) < .46 && Math.hypot(px - x, pz - z) < .46) return true
  }
  const dx = x - surveyPoint.x, dz = z - surveyPoint.z
  if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5 || !story()) return false
  const side = Math.abs(dx * c - dz * s) - .65
  const depth = Math.abs(dx * s + dz * c + .49) - .31
  return Math.hypot(Math.max(0, side), Math.max(0, depth)) < .38
}
