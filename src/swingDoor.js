// A friend's feet can reach the door before their picture. Leave both
// positions clear until the next update catches up.
export function friendInWay(others, near) {
  return others.some(p => near(p) || p.told && near(p.told))
}

// Measure from the hinge along the closed leaf and out from the wall.
// Between two clear positions the closest approach can be halfway through
// the swing, when the leaf points straight at the walker.
export function leafTouches(x, z, width, radius, angle, from) {
  if (Math.abs(x) > width + radius || Math.abs(z) > width + radius) return false
  if (from != null) {
    const aim = Math.atan2(z, x)
    if (aim > Math.min(from, angle) && aim < Math.max(from, angle))
      return Math.hypot(x, z) < width + radius
  }
  const c = Math.cos(angle), sn = Math.sin(angle)
  const along = Math.max(0, Math.min(width, x * c + z * sn))
  return Math.hypot(x - along * c, z - along * sn) < radius
}

// A right-hinged door viewed from outside. The local w axis points out.
// Use the animated segment for collision and keep the swing clear when closing.
export function swingDoor(entry, coords, facing, name, active = () => true, nearSwing = active) {
  const open = name + 'Open',
    swing = name + 'Swing',
    out = name + 'Out'
  function rotation(s, t = s[swing] || 0) {
    const angle = s[out] ? entry.outwardAngle ?? Math.PI / 2 : -Math.PI / 2
    return angle * t * t * (3 - 2 * t)
  }
  function touches(u, w, angle, from) {
    return leafTouches(entry.width / 2 - (u - entry.x), w - entry.w, entry.width, 0.31, angle, from)
  }
  function blocked(u, w, s) {
    return touches(u, w, rotation(s))
  }

  function inSwing(u, w, out) {
    const dz = (w - entry.w) * (out ? 1 : -1)
    const fromHinge = entry.x + entry.width / 2 - u
    // A leaf that folds back past the jamb also sweeps the hinge side.
    if (out && entry.outwardAngle > Math.PI / 2 && fromHinge < 0)
      return dz > -0.36 && Math.hypot(fromHinge, Math.max(0, dz)) < entry.width + 0.36
    return (
      dz > -0.36 &&
      fromHinge > -0.36 &&
      Math.hypot(Math.max(0, fromHinge), Math.max(0, dz)) < entry.width + 0.36
    )
  }
  function action(s) {
    if (s.mode !== 'walk' || s.seat || !active(s)) return
    const p = coords(s.x, s.z)
    if (!p) return
    const [u, w] = p
    if (Math.abs(u - entry.x) > 1.27 || Math.abs(w - entry.w) > 3.24) return
    if (Math.cos(s.yaw + facing) * (w > entry.w ? 1 : -1) < 0.24) return
    const byButton = entry.buttonX != null && Math.abs(u - entry.buttonX) < 0.42
    if (!byButton && Math.abs(u - entry.x) > 0.78 && Math.abs(w - entry.w) < 1) return
    if (!s[open]) return 'open'
    if (!inSwing(u, w, s[out])) return 'close'
  }
  function use(s) {
    const choice = action(s)
    if (!choice) return false
    s[open] = choice === 'open'
    if (s[open] && !s[swing]) s[out] = coords(s.x, s.z)[1] < entry.w
    return true
  }
  function advance(s, dt, reduced, others = []) {
    const old = s[swing] || 0
    if (s[open] ? old === 1 : !old) return false
    const p = nearSwing(s) && coords(s.x, s.z)
    if (!s[open] && p && inSwing(...p, s[out])) s[open] = true
    const target = s[open] ? 1 : 0
    const next = reduced ? target : old + Math.sign(target - old) * Math.min(dt * 2.1, Math.abs(target - old))
    if (old === next) return false
    const from = rotation(s, old), to = rotation(s, next)
    const crosses = point => point && !touches(...point, from) && touches(...point, to, from)
    const stops = pose => (entry.level == null || pose.y == null || Math.abs(pose.y - entry.level) <= 1.2) &&
      crosses(coords(pose.x, pose.z))
    if (crosses(p) || friendInWay(others, stops)) return false
    s[swing] = next
    return true
  }
  return { rotation, blocked, action, use, advance }
}
