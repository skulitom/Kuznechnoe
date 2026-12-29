import * as T from 'three'
import { handDown, ankleHeight } from './bodyShape.js'
import { slideProfile } from './playgroundPlan.js'
import { rides, slideAt, deckTime } from './ridePlan.js'

const { sin, cos, PI, min, max } = Math
const { clamp, lerp, smoothstep } = T.MathUtils

// During a stride one sole stays planted. The other clears the next
// tread and leads with its heel. On the deck take two shorter steps.
function climbFoot(ride, path, side, at) {
  const { steps, deck, chute } = ride.track
  const n = Math.floor(path.step), f = path.step - n
  const lifting = side === (n % 2 ? -1 : 1)
  const from = lifting ? n - 1 : n, to = lifting ? n + 1 : n
  const step = i => {
    if (i < 1) return [steps[0][0] - .24, 0]
    if (i <= steps.length) {
      const [u, y, , , rise] = steps[i - 1]
      return [u, y + rise / 2]
    }
    const start = deck[0] - deck[3] / 2 + .075
    return [lerp(start, chute[0][0], (i - steps.length - 1) / 2), deck[1] + deck[4] / 2]
  }
  const [a, y] = step(from), [b, h] = step(to)
  const raise = lifting ? .097 * sin(f * PI) : 0
  at.x = side * .128
  at.y = lerp(y, h, smoothstep(f, 0, .85)) + raise + ankleHeight - path.h - path.lift
  at.z = path.u - lerp(a, b, smoothstep(f, .12, 1)) + .043
  at.tip = raise * 2
}

// Axes are those of the board. Keeping the hand targets in this frame
// lets the shoulders and elbows move without pulling the fists off a rail.
export function rideGrip(play, side, out) {
  const ride = rides[play.key]
  if (ride.kind === 'swing') {
    // Grip just above the shoulders. The two sloping hangers come
    // closer to the axle as the hands move up the chain.
    const h = .714, drop = ride.pivot - ride.height - h
    const z = play.key === 'street' ? .05 * drop / 1.9 - ride.v : ride.grip === .276 ? -.055 * drop / 1.903 : 0
    return out.set(side * ride.grip, h, z)
  }
  if (ride.kind === 'seesaw') return out.set(side * .152, .2875, -.347)
  if (ride.kind === 'roundabout') return out.set(side * .144, .332, -.386)
  const path = slideAt(ride, play.q), { track } = ride
  const rail = track.rail ?? [[-1.73, .76], [-.64, 1.99], [.61, 2.052]]
  const reach = .24 + .092 * side * sin(PI * path.step)
  const y = slideProfile(rail, path.u + reach) - path.h - path.lift
  const grip = path.climb
  return out.set(side * lerp(track.half, track.side ?? .425, grip),
    lerp(track.rim, clamp(y, .12, .66), grip), -lerp(.07, reach, grip))
}

// Use the same joint solvers as the bicycle. The figure in the player's
// own view leaves the coat and head out, keeping the shadow and limbs.
export function rideBody({ root, hips, chest, head, limbs, stand, reachFor }) {
  const pole = new T.Vector3(), point = new T.Vector3(), inverse = new T.Quaternion()
  return (p, yaw) => {
    const { play } = p, { key, seat, q, v, input } = play
    const ride = rides[key], path = ride.track && slideAt(ride, q)
    const swing = ride.kind === 'swing', board = ride.kind === 'seesaw'
    const pitch = swing ? q : board ? (seat ? -q : q) : 0
    root.rotation.set(pitch, yaw, 0)
    hips.position.set(0, .108, 0)
    hips.rotation.set(0, 0, 0)
    chest.position.set(0, 0, swing ? -.073 : -.024)
    const kick = input === 1 ? clamp(.92 * v + .45 * q, -.44, 1) : 0
    const slope = path?.slope ?? 0
    const tilt = swing ? -.245 - .26 * q + .093 * kick : board ? -.23 - .6 * pitch :
      path ? -.43 * path.climb + .33 * slope : -.17
    const lean = ride.kind === 'roundabout' ? -.059 * v : 0
    chest.rotation.set(tilt, 0, lean)
    head.rotation.x = -.65 * p.pitch - .75 * (tilt + pitch)
    head.rotation.z = -.7 * lean
    inverse.copy(chest.quaternion).invert()
    for (const limb of limbs) {
      const { side, leg, shin, foot } = limb
      if (swing) {
        // Legs extend through the bottom of the arc and fold on the way
        // back. Braking reaches down with both heels.
        const thigh = 1.63 + .16 * kick - (input < 0 ? .13 : 0)
        const calf = .14 + .98 * kick + .12 * sin(q)
        leg.rotation.set(thigh, 0, side * .035)
        shin.rotation.set(calf - thigh, 0, 0)
        foot.rotation.set(.43 * calf - calf, 0, 0)
      } else if (board) {
        const height = .49 + .1325 * cos(q) + (seat ? 1 : -1) * 1.38 * sin(q)
        const y = max(-.46, ankleHeight + .015 - height), z = -.32
        stand(limb, { x: side * .21, y: y * cos(pitch) + z * sin(pitch),
          z: z * cos(pitch) - y * sin(pitch), yaw: -side * .13, tip: pitch }, .85, .56)
      } else if (path) {
        const ankle = {}
        const slide = play.q >= deckTime ? 1 - path.climb : 0
        if (slide < 1) climbFoot(ride, path, side, ankle)
        if (slide > 0) {
          const along = .731 * cos(slope)
          const down = slideProfile(ride.track.chute, path.u + along) - path.h
          ankle.x = side * .111
          ankle.y = lerp(ankle.y ?? 0, down + .126, slide)
          ankle.z = lerp(ankle.z ?? 0, -along, slide)
          ankle.tip = lerp(ankle.tip ?? 0, -.83 + .4 * slope, slide)
        }
        stand(limb, ankle, .8, .14)
      } else {
        stand(limb, { x: side * .125, y: .216 - .609 + ankleHeight, z: -.314, yaw: -side * .16 }, .85, .26)
      }
      rideGrip(play, side, point).sub(hips.position).sub(chest.position).applyQuaternion(inverse)
      // On a swing the elbows drop behind the chains even when the
      // chest leans forward. Keep that direction in the seat's frame.
      if (swing) pole.set(.235 * side, -1, .83).applyQuaternion(inverse)
      else pole.set(.65 * side, -1, .44)
      reachFor(limb, point, pole, handDown)
    }
  }
}
