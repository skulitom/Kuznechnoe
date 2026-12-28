import { story } from './gameMode.js'
import { openGround } from './outskirts.js'
import { hookId, reach } from './strandTools.js'

const { abs, sin, cos, hypot } = Math
// Stay a little short of the friend and to one side. At the lip of a bank
// either side can be wet, so also try directly in front and level with them.
const places = [[.35, .76], [.35, -.76], [.86, 0], [0, .84], [0, -.84]]

function braced(s, player, p) {
  if (!(p.crouch >= .55) || p.jumping || p.sliding || p.swimming || p.depth || p.onShoulders ||
      p.climbing || p.seatYaw != null || p.up || p.hold || p.cast || p.busy || p.hid) return false
  const dx = p.x - s.x, dz = p.z - s.z, far = hypot(dx, dz)
  if (far < 2.5 || far > reach.hook || dx * sin(p.yaw) + dz * cos(p.yaw) < .76 * far) return false
  // Check the height here too. A pose in flight or on another floor won't hold.
  return openGround(p.x, p.z) && abs(player.floor(p.x, p.z, p.y + .18) - p.y) < .18
}

function landing(s, player, p, others) {
  const dx = s.x - p.x, dz = s.z - p.z, length = hypot(dx, dz)
  for (const [on, side] of places) {
    const x = p.x + (dx * on - dz * side) / length, z = p.z + (dz * on + dx * side) / length
    if (!openGround(x, z)) continue
    const y = player.floor(x, z, p.y + .32)
    if (!Number.isFinite(y) || abs(y - p.y) > .32 || player.waterAt(x, z)?.level >= y - .04 ||
        player.blockedAt(x, z, y + .05) || others.some(q => abs(q.y - y) < 1.87 && hypot(q.x - x, q.z - z) < .63)) continue
    return { x, y, z }
  }
}

const ready = (s, pocket) => story() && s.mode === 'walk' && (s.food === hookId || pocket) && !s.hurtRest
const height = p => p.y + 1.47 - p.crouch

export function rescueSites(s, player, others = [], pocket = false) {
  const sites = []
  if (ready(s, pocket)) for (const p of others) {
    if (braced(s, player, p) && (!p.told || braced(s, player, p.told)) && landing(s, player, p, others))
      sites.push({ act: 'rescue', slot: p.slot, x: p.x, y: height(p), z: p.z })
  }
  return sites
}

// The other player offers a shoulder by crouching towards us. They can
// withdraw it until the hook meets it. Only the one with the hook moves.
export function reelBeside(site, s, player, others = []) {
  if (site?.act !== 'rescue' || !ready(s)) return false
  // The moving avatar can still be crouched while the latest pose is upright.
  const friend = others.find(q => q.slot === site.slot)
  const p = friend?.told ?? friend
  if (!p || !braced(s, player, p) || hypot(p.x - site.x, height(p) - site.y, p.z - site.z) > .3) return false
  const at = landing(s, player, p, others)
  return !!at && player.reelTo(at, at.y)
}
