import { indoors } from './ambience.js'
import { clearLine } from './clearLine.js'
import { clearArrival, reserveArrival } from './partyLanding.js'

export const freightRadius = 2

// Start at the outside edge of arm’s reach. Four friends can then fit on
// the same half of the circle, even beside an entrance or a platform edge.
export function freightLanding(bin, player, others = [], slot, from) {
  if (!bin || ![bin.x, bin.y, bin.z].every(Number.isFinite)) return
  // Each approach checks the same pieces of ground. Cache their footing
  // only for this boarding, as a door or a movable load can change it.
  const rings = new Map()
  return reserveArrival(others, slot, from, (busy, i, walker, pass) => {
    // Somebody at the lid cannot board. Keep a place for riders at
    // the boundary since their position arrives rounded to millimetres.
    if (i !== slot && walker && Math.hypot(walker.x - bin.x, walker.z - bin.z) < freightRadius - .001) return null
    return landing(bin, player, (x, z) => clearArrival(busy, x, z), pass, rings)
  }, from && others.length >= 2 ? 9 : 1)
}

function landing(bin, player, free, pass, rings) {
  // A narrow gap by a wall may be the only place the last rider can
  // stand. If needed, sweep both ways from each of the four sides.
  const start = pass ? Math.floor((pass - 1) / 2) * 24 : 0
  const stride = !pass ? 3 : pass % 2 ? 1 : -1
  for (const reach of pass ? [1.89, 1.05, 1.43, 1.65, 1.21] : [1.8, 1.4, 1.05]) {
    if (!rings.has(reach)) rings.set(reach, [])
    const ring = rings.get(reach)
    for (let i = 0; i < (pass ? 96 : 32); i++) {
      const j = (start + i * stride + 96) % 96
      if (ring[j] === null) continue
      const yaw = j * Math.PI / 48
      const x = bin.x + reach * Math.sin(yaw), z = bin.z + reach * Math.cos(yaw)
      if (!free(x, z)) continue
      if (ring[j] === undefined) ring[j] = footing(bin, player, reach, x, z, yaw) ?? null
      if (ring[j]) return ring[j]
    }
  }
}

function footing(bin, player, reach, x, z, yaw) {
  if (indoors(x, z)) return
  // Zero search radius. A snap to the nearest free point can put a
  // passenger on the other side of a wall or below the platform.
  if (player.start(x, z, 0).error) return
  const feet = player.surface(x, z), drop = feet + 1.77 - bin.y
  if (!(drop > .24 && drop < 1.55) || player.stand(x, z).ice || player.blockedAt(x, z, feet + .05)) return
  const flat = (a, b) => !player.waterAt(a, b) && Math.abs(player.surface(a, b) - feet) < .23
  if (!flat(x - .32, z) || !flat(x + .32, z) || !flat(x, z - .32) || !flat(x, z + .32)) return
  // Keep the lid in view, including in a row of large skips.
  const rim = bin.r + .3, edge = { x: bin.x + rim * Math.sin(yaw), z: bin.z + rim * Math.cos(yaw) }
  if (!clearLine(player.wallAt, edge, { x, z }, bin.y + rim * drop / reach, feet + 1.77)) return
  return { x, z, yaw, pitch: Math.atan2(drop, reach), stairStep: 0 }
}
