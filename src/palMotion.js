import { handHeight } from './handoffAim.js'
import { strikeTime } from './pals.js'
import { smooth } from './throwPose.js'

// The invited walker may be sitting, crouching or standing uphill.
// Use the same relative height and heading in the camera and onlookers' views.
export function palAim(a, b) {
  if (!a || !b) return
  const dx = a.x - b.x, dz = a.z - b.z, distance = Math.hypot(dx, dz)
  const dy = b.y + handHeight(b) - a.y - handHeight(a)
  if (distance < .12 || distance > 3.5 || Math.abs(dy) > 1.9) return
  // For a step or a deep crouch, both lower their hands. Asking the
  // lower walker to reach all the way up would pull the wrist off the arm.
  const lower = .45 * Math.abs(dy) + .2 * Math.max(a.crouch ?? 0, b.crouch ?? 0)
  return { distance, dy, lower, yaw: Math.atan2(dx, dz) }
}

export const palHeight = (aim, five) => five ? 1.6 - (aim.lower ?? 0) : 1.49 - .5 * (aim.lower ?? 0)

// Draw back a little before the tap. Keep a short contact around the
// sound at the halfway mark, then recoil and settle into the raised pose.
export function palPush(age, strike = 0) {
  if (!Number.isFinite(age)) return strike
  const t = age / strikeTime
  return -.1 * smooth(t, 0, .14) + 1.1 * smooth(t, .14, .48)
    - 1.07 * smooth(t, .52, .85) + .07 * smooth(t, .85, 1)
}
