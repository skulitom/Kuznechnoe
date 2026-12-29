import { indoors } from './ambience.js'
import { openGround } from './outskirts.js'
import { clearArrival } from './partyLanding.js'
import { snowTread } from './tread.js'

// Probe a specific point. The walker's normal search for an open spot
// could put a rubbing on the other side of a fence.
function ground(player, x, z) {
  if (!openGround(x, z) || indoors(x, z) || player.start(x, z, 0).error) return
  const stand = player.stand(x, z), y = stand.level
  // Allow a skin of paving. Leave out platforms, steps, fallen trunks,
  // and anything the walker is standing on that can be carried away.
  if (!Number.isFinite(y) || stand.ice || stand.on || stand.block || Math.abs(stand.raised) > .14 ||
      player.surface(x, z) !== y || player.soil(x, z) !== y || player.blockedAt(x, z, y) ||
      player.floor(x, z, y + 1.9) > y + .01) return
  const kind = player.groundAt?.(x, z, stand)
  if (!kind || kind === 'bog' || kind === 'brook' || snowTread(player.snowDepth?.(x, z)).sink >= .1) return
  return y
}

function levelGround(player, x, z) {
  const y = ground(player, x, z)
  if (y === undefined) return
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    const edge = ground(player, x + .36 * Math.cos(a), z + .36 * Math.sin(a))
    if (edge === undefined || Math.abs(y - edge) > .15) return
  }
  return y
}

const valid = site => site && [site.x, site.z, site.yaw].every(Number.isFinite)

export function carbonSite(s, player) {
  if (!valid(s) || s.mode !== 'walk' || s.stairStep || s.sunUpper || s.onShoulders || s.seat ||
      s.jump || s.ride || s.onIce || s.wading || s.swimming || player.onRoof || player.climbing) return
  const { x, z, yaw } = s
  if (levelGround(player, x, z) !== undefined) return { x, z, yaw }
}

export function carbonLanding(site, player, others = []) {
  if (!valid(site)) return
  const { x, z, yaw } = site
  const y = levelGround(player, x, z)
  if (y === undefined) return
  const free = (a, b) => clearArrival(others, a, b)
  const pose = (x, z) => ({ x, z, yaw, pitch: .018, stairStep: 0 })
  if (free(x, z)) return pose(x, z)

  // Only another walker can displace an arrival. Keep to a short,
  // walkable segment on the same side of any obstruction or drop.
  spot: for (let i = 0; i < 16; i++) {
    const a = yaw + i * Math.PI / 8
    const dx = .15 * Math.cos(a), dz = .15 * Math.sin(a)
    const X = x + dx * 8, Z = z + dz * 8
    if (!free(X, Z)) continue
    for (let j = 1; j < 8; j++) {
      const h = ground(player, x + j * dx, z + j * dz)
      if (h === undefined || Math.abs(y - h) > .32) continue spot
    }
    const at = levelGround(player, X, Z)
    if (at !== undefined && Math.abs(at - y) <= .32) return pose(X, Z)
  }
}
