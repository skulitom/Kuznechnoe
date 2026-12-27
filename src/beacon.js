import { openGround } from './outskirts.js'

// Preset labels travel as keys. Never accept a title, quest, owner or
// destination supplied by somebody else as part of a saved location.
export function beaconAt(at) {
  if (!at || !['camp', 'meet', 'home'].includes(at.tag)) return
  const { x, y, z, tag } = at
  if (![x, y, z].every(Number.isFinite) || y < -50 || y > 300 || !openGround(x, z)) return
  return Object.freeze({ x, y, z, tag })
}

export function atBeacon(at, p) {
  return !!p && !p.hid && p.busy !== 'away' && !p.swimming && !p.climbing && !p.jumping &&
    !p.onShoulders && p.seatYaw == null && Math.hypot(at.x - p.x, at.z - p.z) <= 1 && Math.abs(at.y - p.y) <= 1
}

// null retracts. A malformed message must not remove a prior invitation.
export function readBeacon(text) {
  if (text === 'off') return null
  if (typeof text !== 'string' || text.length > 128) return
  try { return beaconAt(JSON.parse(text)) } catch { return }
}
