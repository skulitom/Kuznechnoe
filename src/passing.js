import { smooth } from './throwPose.js'

const { abs, cos, hypot, min, sin } = Math

// Sample relative motion over a few frames. Friends standing shoulder to
// shoulder or walking in step don't need to keep making way for each other.
export function passingPose() {
  const last = [], pose = {}
  let frame = 0, elapsed = 0, target = 0, previous = 0, turn = 0

  function consider(p, other, eye, dt, blocked) {
    if (!other || other.slot === p.slot || other.hid || other.lying || other.swimming ||
        other.seatYaw != null || other.busy === 'away' || abs(eye - p.y - 1.7) > .65) return
    const x = other.x - p.x, z = other.z - p.z
    if (x * x + z * z > 1.75 ** 2) return
    const at = last[other.slot] ??= {}
    const dx = x - at.x, dz = z - at.z, fresh = at.frame === frame - 1
    at.x = x
    at.z = z
    at.frame = frame
    if (!fresh || !dt) return

    // Anticipate the closest approach by at most the time it takes to
    // turn a shoulder. Reject jumps and anyone already walking away.
    const step = hypot(dx, dz), closing = -(x * dx + z * dz)
    if (step < .45 * dt || step > 14 * dt || closing <= 0) return
    const ahead = min(.16 / dt, closing / (step * step))
    const gap = hypot(x + ahead * dx, z + ahead * dz)
    const strength = 1 - smooth(gap, .48, 1.05)
    if (strength <= abs(target)) return
    const c = cos(p.yaw), s = sin(p.yaw)
    if (x * s + z * c > .22) return
    if (blocked) {
      const count = Math.ceil(hypot(x, z) / .15)
      for (let i = 1; i < count; i++) {
        const t = i / count
        if (blocked(p.x + x * t, p.y + 1.35 + (eye - p.y - 1.7) * t, p.z + z * t)) return
      }
    }
    // Facing directly into each other, both choose their own left.
    const side = x * c - z * s
    target = strength * (abs(side) < .06 ? Math.sign(turn) || 1 : Math.sign(side))
  }

  return (dt, p, around, enabled) => {
    if (!enabled || dt > .2 || p.hid || !around.people) {
      frame++
      elapsed = target = previous = turn = 0
      return null
    }
    elapsed += dt
    if (elapsed >= .065) {
      frame++
      target = 0
      if (around.eye) consider(p, around.eye, around.eye.y, elapsed, around.blocked)
      for (const q of around.people) consider(p, q, q.y + 1.7 - (q.crouch ?? 0), elapsed, around.blocked)
      // Hold the stronger of two samples, even if no new pose arrived
      // between them. A slow link should never make the elbows pulse.
      const seen = target
      if (abs(previous) > abs(target)) target = previous
      previous = seen
      elapsed = 0
    }
    if (!target && !turn) return null
    // Ease into the turn quickly, linger as sleeves pass, then relax.
    const change = dt * (abs(target) > abs(turn) ? 6.7 : 3.4)
    turn += Math.max(-change, min(change, target - turn))
    if (!turn) return null
    pose.tuck = smooth(abs(turn), 0, 1)
    pose.lean = Math.sign(turn) * .105 * pose.tuck
    pose.yaw = Math.sign(turn) * -.32 * pose.tuck
    return pose
  }
}
