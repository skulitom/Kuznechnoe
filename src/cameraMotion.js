export const pose = ([x, z, yaw, pitch, r, lift]) => ({ x, z, yaw, pitch, r, lift })

// Turn the shorter way and pull back for the middle of a long flight.
export function aerialFlight(s, to, reduced) {
  const end = pose(to), from = {}
  for (const key in end) from[key] = s[key]
  const delta = end.yaw - from.yaw
  end.yaw = from.yaw + Math.atan2(Math.sin(delta), Math.cos(delta))
  const distance = Math.hypot(end.x - from.x, end.z - from.z)
  const duration = reduced ? 0 : Math.min(2200, 840 + distance * .63)
  const arc = Math.min(420, distance * .43)
  let start
  return {
    // Measure from the first simulation tick. A reduced-motion flight arrives on that tick.
    step(time) {
      start ??= time
      const f = duration ? Math.max(0, Math.min(1, (time - start) / duration)) : 1
      const t = f * f * (3 - 2 * f)
      for (const key in end) s[key] = from[key] + (end[key] - from[key]) * t
      s.r += arc * Math.sin(Math.PI * t)
      return f === 1
    },
  }
}

// A paused route still needs a fresh pose after a seek or a change of perspective.
export function stepRoute(s, route, dt, dirty, covered) {
  if (covered || (!dirty && !route.playing)) return false
  Object.assign(s, route.update(dt))
  return true
}
