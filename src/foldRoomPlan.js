import { story } from './gameMode.js'
import { yardLevel } from './powerHousePlan.js'

const x = 423, z = -89, front = z - 3, roof = yardLevel + 3.2, balcony = 21.45
export const foldRoom = { x, y: yardLevel, z, front, roof, balcony }
// The target lies just in front of the solid face, clear of the sight ray.
export const foldButton = { x, y: yardLevel + 1.18, z: z + .32 }

export function foldInside(X, Z) {
  return story() && Math.abs(X - x) < 3.5 && Math.abs(Z - z) < 3
}

// The coping runs past the wall so there's space to drop from every side.
export function foldRoof(X, Z, below = Infinity) {
  if (!story() || Math.abs(X - x) > 3.94 || Z < front - 1.2 || Z > z + 3.44) return -Infinity
  if (Z >= front - .44 && below >= roof) return roof
  if (Math.abs(X - x) <= 2 && Z < front - .44 && below >= balcony) return balcony
  return -Infinity
}

export function foldCeiling(X, Z, feet) {
  if (!story() || Math.abs(X - x) > 3.94 || Z < front - 1.2 || Z > z + 3.44) return Infinity
  if (feet < balcony && Math.abs(X - x) <= 2 && Z <= front + .2) return yardLevel + 2.48
  if (feet < roof && Z >= front - .44) return roof - .18
  return Infinity
}

export function foldBlocked(X, Z, s, feet = -Infinity, margin = .42) {
  if (feet >= roof || !story()) return false
  const u = Math.abs(X - x), v = Z - z
  if (u > 3.5 + margin || Math.abs(v) > 3 + margin) return false
  if (u >= 3.3 - margin || v >= 2.8 - margin) return true
  // Ground arrivals use -Infinity. Keep the starting point outside a closed room.
  const slide = s.foldSlide ?? Number(!!s.foldOpen)
  if (feet === -Infinity && !s.foldOpen && !slide) return true
  if (v <= -2.8 + margin) return feet >= balcony || u + margin >= 1.2 * slide
  return u < 1.22 + margin && v >= .4 - margin
}

function occupant(p, feet, sliding) {
  if (feet >= balcony) return false
  return foldInside(p.x, p.z) || sliding && Math.abs(p.x - x) < 1.25 && Math.abs(p.z - front) < .48
}

export function foldStep(s, dt, reduced, friends = [], feet = yardLevel) {
  if (!story()) return
  const sliding = s.foldSlide > 0
  // Hold the opening for a late arrival until their shared state catches up.
  const open = s.foldOpen || occupant(s, feet, sliding) || friends.some(p => occupant(p, p.y, sliding))
  const advance = (value, on, speed) => reduced ? Number(!!on) :
    on ? Math.min(1, (value || 0) + dt * speed) : Math.max(0, (value || 0) - dt * speed)
  s.foldSlide = advance(s.foldSlide, open, 1.1)
  s.foldBloom = advance(s.foldBloom, s.foldOn, .85)
}
