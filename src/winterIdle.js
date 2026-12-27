import * as T from 'three'
import { gestureGlove } from './handModel.js'
import { palmFace } from './handShape.js'
import { wool } from './handWool.js'

const { PI, sin, cos, min } = Math
const smooth = T.MathUtils.smoothstep
const length = [2.54, 1.16, 1.56]
const wrist = new T.Vector3(), pole = new T.Vector3(), origin = new T.Vector3()
const angle = new T.Euler(), face = new T.Quaternion(), armFrom = new T.Quaternion(), foreFrom = new T.Quaternion()

// Fingers together, thumbs tucked out of the way of the opposite palm.
let flat
function palm() {
  flat ??= gestureGlove({
    fingers: [[.02, .05, .03, -.04], [.02, .04, .03, -.01], [.03, .05, .03, .02], [.04, .06, .03, .06]],
    thumb: [-.085, -.095, .1, .17, .07],
  })
  return new T.Mesh(flat, wool)
}

// One small gesture at a time between stretches of ordinary breathing.
// All offsets are local to this frame's standing pose. No additional pose
// messages or changes to where the walker stands in the snow.
export function winterIdle({ limbs, hips, chest, reachFor, attach, shadowed }) {
  let player, age, turn, action, palms, release = 0
  let moving = false, active = false, rub = 0, shake = 0, tuck = 0, stamp = 0, lift = 0, weight = 0

  function clear() {
    if (palms) for (const palm of palms) palm.visible = false
    rub = shake = tuck = lift = weight = 0
    active = false
  }
  function reset() {
    clear()
    player = undefined
    release = 0
    moving = false
  }

  function step(dt, slot, enabled, snow = 0, walking = false) {
    // Request one last draw when a gesture ends. A higher priority grip
    // always has both wrists available on the very first frame.
    moving = active
    if (active) clear()
    // When the first step interrupts a gesture, let the gait take
    // over smoothly. An action that needs the hands wins straight away.
    if (walking || release) release += dt
    if (!enabled || release && (!moving || player !== slot || release >= .22)) {
      player = undefined
      release = 0
      return
    }
    if (player !== slot) {
      player = slot
      age = -2.8 - .75 * slot
      turn = 0
      action = slot % 3
    }
    if (!release) age += dt
    if (age < 0) return
    if (age >= length[action]) {
      // Vary the pause and leading side so neighbours don't fall in step.
      age -= length[action] + 4.1 + ((slot * 7 + turn * 5) % 13) * .24
      action = (action + 1) % 3
      turn++
      return
    }
    active = moving = true
    const fade = 1 - smooth(release, 0, .22)
    if (action === 0) {
      rub = fade * smooth(age, 0, .55) * (1 - smooth(age, 1.94, 2.54))
      chest.rotation.x -= .11 * rub
    } else if (action === 1) {
      // Draw the elbows in, a short flutter, then relax the shoulders.
      tuck = fade * smooth(age, 0, .31) * (1 - smooth(age, .66, 1.16))
      shake = tuck * sin(35 * age + 2 * age * age) * (1 - smooth(age, .56, .92))
      chest.rotation.x -= .092 * tuck + .015 * shake
      chest.rotation.y += .024 * shake
    } else {
      // Shift over the supporting leg before picking up a boot. Lift the
      // ankle straight up from the gait solver's own point on the slope.
      const t = age % .78
      stamp = (turn + slot + Math.floor(age / .78)) % 2
      const side = limbs[stamp].side
      weight = fade * smooth(t, 0, .23) * (1 - smooth(t, .54, .78))
      lift = fade * (.072 + min(.04, snow * .24)) * smooth(t, .18, .4) * (1 - smooth(t, .41, .54))
      const land = fade * smooth(t, .48, .56) * (1 - smooth(t, .56, .73))
      hips.position.x -= side * .066 * weight
      hips.position.y -= .008 * weight + .018 * land
      chest.rotation.z += side * .044 * weight
      chest.rotation.x -= .052 * land
    }
  }

  function arms() {
    if (!active) return
    if (rub && !palms) palms = limbs.map(({ fore, side }) => {
      const hand = shadowed(palm())
      hand.scale.x = side
      fore.add(hand)
      return hand
    })
    for (let i = 0; i < 2; i++) {
      const limb = limbs[i], { arm, fore, side, fist } = limb
      if (tuck) {
        arm.position.y += .019 * tuck + .005 * shake
        arm.rotation.x -= .065 * tuck
        arm.rotation.z -= side * .057 * tuck
        arm.rotation.y += side * .51 * tuck
        fore.rotation.x += 1.67 * tuck + .052 * shake
      } else if (weight) {
        arm.rotation.x += weight * (i === stamp ? -.09 : .12)
        arm.rotation.z += side * .07 * weight
      } else if (rub) {
        // The palms lie in one plane. Stagger the wrists so the cuffs
        // clear each other while the fingers slide in opposite directions.
        const stretch = smooth(age, .52, .71) * (1 - smooth(age, 1.69, 1.95))
        const slide = side * .037 * sin((age - .52) * 17) * stretch
        const lean = .67 + (turn % 2 ? -side : side) * .51
        face.setFromEuler(angle.set(-lean, side * PI / 2, 0))
        wrist.set(0, .079, palmFace).applyQuaternion(face).negate()
        wrist.y += .49 + cos(.67) * slide
        wrist.z -= .35 + sin(.67) * slide
        armFrom.copy(arm.quaternion)
        foreFrom.copy(fore.quaternion)
        reachFor(limb, wrist, pole.set(side * .49, -1, .36))
        arm.quaternion.slerp(armFrom, 1 - rub)
        fore.quaternion.slerp(foreFrom, 1 - rub)
        if (rub > .19) {
          const hand = palms[i]
          face.setFromEuler(angle.set(-lean * rub - (1 - rub) * PI, side * PI / 2, 0))
          attach(limb, hand, face, origin)
          hand.visible = true
          fist.visible = false
        }
      }
    }
  }
  return { step, arms, reset, lift: i => i === stamp ? lift : 0, get moving() { return moving } }
}
