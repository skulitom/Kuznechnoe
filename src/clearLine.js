// wallAt and snowBlocked check three centimetres to either side of a
// wall. Keep the samples touching so thin doors and fences cannot slip
// between them. The endpoints belong to the walker and the target.
export function clearLine(blocked, from, to, start, end = start) {
  const dx = to.x - from.x, dz = to.z - from.z, dy = end - start
  const steps = Math.ceil(Math.hypot(dx, dy, dz) / .06)
  if (!Number.isFinite(steps)) return false
  for (let i = 1; i < steps; i++) {
    const u = i / steps
    if (blocked(from.x + dx * u, start + dy * u, from.z + dz * u)) return false
  }
  return true
}
