import { food, fromFire, glasses, plated } from './foodPlan.js'
import { smooth } from './throwPose.js'

// Keep cooking, fishing and the other tools in their own poses. A full
// glass needs a different movement from a bottle even before the first sip.
function style(id) {
  const way = food(id)?.way
  if (way === 'drink') return glasses.has(id) ? 'cup' : 'bottle'
  if ((way === 'bag' || way === 'bite') && !plated(id) && !fromFire(id)) return way
}

const pulse = (age, a, b, c, d) => smooth(age, a, b) * (1 - smooth(age, c, d))

// Offsets from the ordinary grip, in metres and radians. Both views move
// the item and its fitted glove together, without changing the user's aim.
function adjust(pose, kind, age, scale) {
  if (kind === 'cup' || kind === 'bottle') {
    const cup = kind === 'cup'
    const lift = pulse(age, 0, .44, .54, 1.18) * scale
    const twist = pulse(age, .13, .57, .68, 1.21) * scale
    const weight = pulse(age, .77, 1.12, 1.17, 1.54) * scale
    // Move the load closer to the body, then let the elbow take its weight.
    // Only turn an open cup about the vertical.
    pose.x = -.04 * lift
    pose.y = (cup ? .043 : .059) * lift - .013 * weight
    pose.z = .028 * twist
    pose.pitch = cup ? 0 : -.052 * twist
    pose.yaw = (cup ? .07 : .21) * twist
    pose.roll = cup ? 0 : .061 * lift - .022 * weight
    pose.look = .3 * lift
  } else {
    // Read the front of a packet. Lift before turning, and straighten it
    // before lowering so that the corner clears the jacket.
    const lift = pulse(age, 0, .54, 1.04, 1.73) * scale
    const turn = pulse(age, .16, .68, .91, 1.48) * scale
    const bag = kind === 'bag'
    pose.x = -.058 * lift
    pose.y = .081 * lift + .018 * turn
    pose.z = -.024 * lift + .044 * turn
    pose.pitch = (bag ? .13 : .22) * turn
    pose.yaw = (bag ? -.29 : .24) * turn
    pose.roll = -.09 * lift + .035 * turn
    pose.look = .55 * pulse(age, 0, .34, .99, 1.52) * scale
  }
  return pose
}

// A clock per walker. Return null through the long rests, so a still
// scene only asks for frames during the movement and its final release.
export function restingGrip() {
  const pose = {}
  let owner, kind, x, z, yaw, pitch, wait, age = 0, release = 0, cycle = 0
  return (dt, p, slot = 0, enabled = false) => {
    const id = enabled && p.food
    if (!id || p.mode && p.mode !== 'walk' || p.handoff || p.busy || p.wave || p.hold ||
        p.climb || p.climbing || p.hang || p.ride != null || p.seat || p.seatYaw != null ||
        p.swimming || p.onShoulders || p.hid || p.pet != null || p.petting != null) {
      pose.id = null
      return null
    }
    const fresh = pose.id !== id || owner !== slot
    if (fresh) {
      pose.id = id
      kind = style(id)
      owner = slot
      cycle = age = release = 0
    }
    if (!kind) return null
    const moving = !fresh && (Math.abs(p.x - x) > .018 || Math.abs(p.z - z) > .018 ||
      Math.abs(p.yaw - yaw) > .045 || Math.abs(p.pitch - pitch) > .04)
    const active = moving || p.crouch > .05 || p.jump || p.jumping || p.sliding || p.sore ||
      p.offer || p.raised || p.up || p.use || p.pull || p.fling < Infinity || p.eating === true ||
      p.mealAge < Infinity || p.roasting || (p.foodLeft ?? p.left) === 0
    if (fresh || active) {
      x = p.x
      z = p.z
      yaw = p.yaw
      pitch = p.pitch
      wait = 5.2 + .7 * slot
      if (age > 0 && !release) release = .17
    }
    if (release) {
      release = Math.max(0, release - dt)
      if (release) return adjust(pose, kind, age, smooth(release, 0, .17))
      age = 0
    }
    if (active) return null
    if (wait > 0) {
      wait -= dt
      if (wait > 0) return null
      age = -wait
    } else age += dt
    if (age >= (kind === 'cup' || kind === 'bottle' ? 1.54 : 1.73)) {
      age = 0
      wait = 11 + (slot * 2 + ++cycle * 5) % 7
      return null
    }
    return adjust(pose, kind, age, 1)
  }
}
