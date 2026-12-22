// Holding a burning sparkler to a friend's unlit one lights it. The shared
// poses already say who is burning and reaching, so each player decides when
// their own sparkler catches and pays for it from their own stock.
const reach = 1.6, leeway = .3
export const catchTime = .35

const busy = p => p.swimming || p.climbing

// Middle of the coating on an avatar's upright, unlit sparkler.
function coating(p) {
  const seated = p.seatYaw != null, yaw = p.seatYaw ?? p.yaw
  const forward = seated ? .5 : .45 + .13 * p.crouch
  return {
    x: p.x + .21 * Math.cos(yaw) - forward * Math.sin(yaw),
    y: p.y + (seated ? .58 : 1.43 - .98 * p.crouch - .94 * p.depth),
    z: p.z - .21 * Math.sin(yaw) - forward * Math.cos(yaw),
  }
}

// Works on local and received poses. Only a held sparkler has a sparkTime.
export function canShare(from, to) {
  if (!(from?.sparkTime > 0) || to?.sparkTime !== 0 || busy(from) || busy(to)) return false
  const eye = from.seatYaw != null ? .81 : 1.77 - Math.max(from.crouch, 1.43 * from.depth)
  const end = coating(to)
  const dx = end.x - from.x, dy = end.y - from.y - eye, dz = end.z - from.z
  const flat = Math.cos(from.pitch)
  const along = -dx * Math.sin(from.yaw) * flat - dy * Math.sin(from.pitch) - dz * Math.cos(from.yaw) * flat
  return along > 0 && along < reach && Math.hypot(dx, dy, dz) ** 2 - along * along < leeway * leeway
}

// Returns the friend whose sparkler has touched ours for long enough.
export function sparkCatcher() {
  let source, held = 0
  return (mine, others, dt) => {
    const friend = others.find(p => p.stroke != null && canShare(p, mine))
    if (friend?.slot !== source) held = 0
    source = friend?.slot
    if (!friend) return
    held += dt
    if (held < catchTime) return
    source = undefined
    held = 0
    return friend
  }
}
