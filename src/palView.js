import { MathUtils } from 'three'

// Project the point between two walkers into the camera's view. Positive
// pitch looks down, so a stationary hand moves *up* the screen. Keep its
// silhouette clear of the edges even while the player turns away.
export function meetingPoint(at, camera, s, aim, height, near = .46, far = .74) {
  const yaw = aim.yaw == null ? 0 : aim.yaw - (s.yaw ?? 0), pitch = s.pitch ?? 0
  const depth = Math.max(.24, aim.distance / 2)
  const eye = s.seat ? .8 + (s.seat.eye ?? .81) : 1.77 - .5 * (s.crouch ?? 0)
  const rise = height - eye + (aim.dy ?? 0) / 2, forward = Math.cos(yaw) * depth
  const x = -Math.sin(yaw) * depth, y = rise * Math.cos(pitch) + forward * Math.sin(pitch)
  const away = Math.max(.25, forward * Math.cos(pitch) - rise * Math.sin(pitch))
  const z = MathUtils.clamp(away, near, far), h = z / camera.projectionMatrix.elements[5], w = h * camera.aspect
  return at.set(MathUtils.clamp(x * z / away, -.38 * w, .38 * w), MathUtils.clamp(y * z / away, -.52 * h, .3 * h), -z)
}
