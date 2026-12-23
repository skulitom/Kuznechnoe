// Everyone in a lake is kept level with its surface, so how deep they are and
// how far they crouch say what is below it. Friends work this out from the
// same two numbers.
const smooth = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const mix = (a, b, t) => a + (b - a) * t

export const crouchDrop = 0.67
// Up to the knees there is only room to crouch. From the waist a crouch goes
// all the way under.
const roomy = depth => smooth(0.3, 0.6, depth)
export const under = ({ crouch = 0, depth = 0 }) => roomy(depth) * Math.min(1, crouch / crouchDrop)

// The view drops with the depth by this much. A swimmer looks along the water.
export const eyeSink = 1.43

// Shoulders above the ground, or above the water in a lake. Below it they
// are a negative height, with the whole head covered. A swimmer who comes up
// treads water and has them just clear.
const covered = -0.42, treading = 0.1
export function shoulderHeight({ crouch = 0, depth = 0 }) {
  const standing = 1.5 - 0.945 * depth
  const up = mix(standing, treading, smooth(0.8, 0.95, depth))
  const down = mix(standing - crouchDrop, covered, roomy(depth))
  return mix(up, down, crouch / crouchDrop)
}
