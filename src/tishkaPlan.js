import { back, halfWidth, rear, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'
import { eyeHeight } from './walk.js'

// Same stair coordinates for the props and the player's line of sight. Each step
// counts from the porch, so the radiator above the third floor is on step 48.
function clue(id, u, w, step, lift) {
  const [x, z] = stairPoint(u, w)
  return { id, u, w, step, x, z, y: stairBay.sill + step * rise + lift }
}
export const tishkaClues = [
  clue('prints', .32, 1.06, 0, .003),
  clue('thread', 0, -rear - .17, 8, .83),
  clue('spool', .47, -.62, 48, .07),
]

export function tishkaTarget(s, surface) {
  const local = stairLocal(s.x, s.z)
  if (!local) return
  const [u, w] = local
  const feet = surface(s.x, s.z) + (s.jump || 0)
  for (const clue of tishkaClues) {
    // The same windows and landings repeat upstairs. Keep the prompt on the
    // correct side of the front door and out of the neighbouring flat.
    if (clue.step ? w >= 0 || w <= -back || Math.abs(u) >= halfWidth : w <= 0) continue
    if (Math.abs(feet - stairBay.sill - clue.step * rise) > .6) continue
    const dx = clue.x - s.x, dz = clue.z - s.z
    if (Math.hypot(dx, dz) > 2.1) continue
    const dy = clue.y - feet - eyeHeight(s)
    const level = -dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw)
    if (level * Math.cos(s.pitch) - dy * Math.sin(s.pitch) > .88 * Math.hypot(dx, dy, dz)) return clue
  }
}
