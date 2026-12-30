// A right-hinged door viewed from outside. The local w axis points out.
// Use the animated segment for collision and keep the swing clear when closing.
export function swingDoor(entry, coords, facing, name, active = () => true, nearSwing = active) {
  const open = name + 'Open',
    swing = name + 'Swing',
    out = name + 'Out'
  function rotation(s) {
    const t = s[swing] || 0
    const angle = s[out] ? entry.outwardAngle ?? Math.PI / 2 : -Math.PI / 2
    return angle * t * t * (3 - 2 * t)
  }
  function blocked(u, w, s, from) {
    const dx = u - entry.x,
      dz = w - entry.w
    if (Math.abs(dx) > entry.width * 1.5 + 0.31 || Math.abs(dz) > entry.width + 0.31) return false
    const angle = rotation(s), hinge = entry.width / 2 - dx
    // Between two clear positions the leaf can still sweep through a
    // walker. Its closest approach is when it points straight at them.
    if (from != null) {
      const aim = Math.atan2(dz, hinge)
      if (aim > Math.min(from, angle) && aim < Math.max(from, angle))
        return Math.hypot(hinge, dz) < entry.width + 0.31
    }
    const c = Math.cos(angle), sn = Math.sin(angle)
    const along = Math.max(0, Math.min(entry.width, hinge * c + dz * sn))
    return Math.hypot(hinge - along * c, dz - along * sn) < 0.31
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
  function advance(s, dt, reduced) {
    const old = s[swing] || 0
    if (s[open] ? old === 1 : !old) return false
    const p = nearSwing(s) && coords(s.x, s.z), clear = p && !blocked(...p, s)
    if (!s[open] && p && inSwing(...p, s[out])) s[open] = true
    const target = s[open] ? 1 : 0, from = clear && rotation(s)
    s[swing] = reduced ? target : old + Math.sign(target - old) * Math.min(dt * 2.1, Math.abs(target - old))
    // It stops at whoever stands in its way, and goes on when they have left.
    if (clear && blocked(...p, s, from)) s[swing] = old
    return old !== s[swing]
  }
  return { rotation, blocked, action, use, advance }
}
