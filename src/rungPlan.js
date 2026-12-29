import { climbingFrame, club, clubPoint } from './plazas.js'

// Local u is along the side rails. Keep one spare rung at each end for
// the leading hand and extra clearance at a vertical ladder.
function ladder(id, [x, z, angle], y, step, first, last, offset = 0) {
  const c = Math.cos(angle), t = Math.sin(angle)
  return {
    id, x, z, angle, y, step, first, last, stagger: first - Math.floor(first),
    along: p => (p.x - x) * c + (p.z - z) * t - offset,
    across: p => (p.z - z) * c - (p.x - x) * t,
    point: i => ({ x: x + c * (offset + i * step), z: z + t * (offset + i * step) }),
    facing: yaw => Math.sin(yaw + angle) > 0 ? -1 : 1,
  }
}
export const frameBars = [984.67, -52.82, .362]
export const spacing = .282, barHeight = 1.978
export const longBars = ladder(60382270, frameBars, barHeight, spacing, -3, 4)

const { u, w, halfWidth } = climbingFrame
export const hallBars = ladder(23155802, [...clubPoint(u, w), club.angle], 2.055, halfWidth / 4, -2, 2)

// The ladder at No. 8 divides a pair of pull-up rails from five green
// rungs. Centre the body between grips on the short section, keeping it
// clear of the ladder at the end. Never reach through from the lower side.
export const eastFrame = [1153.8, -60.5, .369]
export const eastBars = ladder(69713250, eastFrame, 2.08, .315, -.5, 1.5, .3)
export const eastRails = [-.693, .693].map(v => ({
  from: -1.74, to: -.33, v, height: 1.84,
}))
export const frames = [longBars, hallBars, eastBars]
