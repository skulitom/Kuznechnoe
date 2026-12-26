import { Euler, Quaternion, Vector3 } from 'three'
import { smooth, swingTime } from './throwPose.js'

const { sin, PI } = Math
const turn = new Euler(), sleeve = new Quaternion()
// The glove for a ball is modelled with the knuckles just below horizontal.
const level = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.atan(.15))

// The centre of the grip is the centre of the snowball. Roll the palm
// about the fingers, thumb up on the way from cradling to throwing. The
// actual wind-up, not the requested speed, decides how high we start.
export function snowArm(hand, arm, camera, pull, age, at) {
  const back = smooth(pull, 0, .4), high = smooth(pull, .32, 1)
  const extend = smooth(age, 0, 2 * at), drop = smooth(age, .112, swingTime)
  const start = 1 - extend, narrow = 1 - smooth(camera.aspect, .52, .94)
  const h = .43 / camera.projectionMatrix.elements[5]
  // Keep the winding hand away from the wide-angle edges where the
  // ball stretches sideways and the wrist can disappear altogether.
  const x = (.55 - .09 * narrow + .04 * back + .07 * high) * start +
    (.28 - .46 * high) * extend - .08 * high * drop
  // Let the glove clear the line of flight as the fingers unfold.
  const clear = .16 * smooth(age, at, at + .06)
  const y = (-.5 + .14 * narrow - .085 * back + .88 * high) * start +
    (-.27 - .28 * high) * extend + .12 * sin(extend * PI) - clear - 1.49 * drop
  hand.position.set(h * x * Math.min(1.3, camera.aspect), h * y, -.43 + .04 * back * start - .19 * extend + .11 * drop)
  hand.scale.setScalar(h * Math.min(2.45, camera.aspect * 3.1))

  // The forearm accelerates first. Keep the wrist cocked until just
  // before release, then let it flex as the arm comes across the chest.
  const drive = smooth(age, 0, 1.75 * at), snap = smooth(age, .55 * at, 2.15 * at)
  const yaw = .39 - .2 * high * start + (.19 + .29 * high) * extend
  const pitch = (.33 - .12 * back + 1.19 * high) * (1 - snap) + (.58 - .72 * high) * snap - .17 * drop
  const roll = .29 + high * (2.15 + .53 * drive)
  hand.quaternion.setFromEuler(turn.set(pitch, yaw, roll, 'YXZ')).multiply(level)
  if (!arm) return
  const elbow = (.66 - .11 * back + .67 * high) * (1 - drive) + (.54 - .22 * high) * drive
  sleeve.setFromEuler(turn.set(elbow - PI / 2, yaw + .09, 0, 'YXZ'))
  arm.quaternion.copy(hand.quaternion).invert().multiply(sleeve)
}
