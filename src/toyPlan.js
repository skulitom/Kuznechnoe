// How toys move once they are out of the hand. Everybody works it out from the
// same few numbers, so nothing has to be sent while they do.
const { sin, cos, exp, min, max } = Math
const smooth = (v, a, b) => {
  const f = max(0, min(1, (v - a) / (b - a)))
  return f * f * (3 - 2 * f)
}

// A roly-poly some seconds after it lands: how far it leans, and which way.
export function dollAt(t, seed) {
  const calm = max(0, 1 - t / 5.5)
  return { lean: .66 * calm * exp(-.42 * t) * sin(5.1 * t), way: seed % 628 / 100 + .22 * t * calm, turn: 0 }
}
// A humming top spins upright, starts to wander and ends on its side.
export const topFalls = 6.6, topLean = .56
export function topAt(t, seed) {
  const s = min(t, topFalls)
  return {
    lean: .035 * min(1, 4 * s) + .1 * smooth(s, 3, 6) + (topLean - .135) * smooth(s, 5.7, topFalls) ** 1.6,
    way: seed % 628 / 100 + 1.4 * s + .5 * s * s, turn: 44 * (s - s * s / (2 * topFalls)),
  }
}

// Bubbles slow down in the air, wander, and rise or sink a little. The same
// sum is done on the graphics card.
export const slowing = 1.7
export function bubbleAt({ x, y, z, vx, vy, vz, seed }, t, out = {}) {
  const d = (1 - exp(-slowing * t)) / slowing, loose = min(1, t)
  out.x = x + vx * d + .09 * loose * sin(1.1 * t + seed)
  out.y = y + vy * d + .07 * sin(7.3 * seed) * t + .035 * loose * sin(1.9 * t + 2 * seed)
  out.z = z + vz * d + .09 * loose * cos(.9 * t + 1.7 * seed)
  return out
}
export const dropAt = ({ x, y, z, vx, vy, vz }, t, out = {}) => {
  out.x = x + vx * t
  out.y = y + vy * t - 4.905 * t * t
  out.z = z + vz * t
  return out
}
// The same release point for the simulated drops and the toy in the hand.
// Distances are right, down and forward from the eyes, in metres.
export const toyRelease = {
  soap: { from: [.01, .1, .42], until: 1.04 },
  squirt: { from: [.15, .13, .62], until: .38 },
}
// The front of a toy, for someone with these eyes: so far to the right, down
// and ahead of them. A positive pitch looks down.
export function before({ x, y, z, yaw, pitch }, right, down, ahead) {
  const f = ahead * cos(pitch) - down * sin(pitch)
  return {
    x: x - sin(yaw) * f + cos(yaw) * right,
    y: y - ahead * sin(pitch) - down * cos(pitch),
    z: z - cos(yaw) * f - sin(yaw) * right,
  }
}
