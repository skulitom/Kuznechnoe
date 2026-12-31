import { indoors } from './ambience.js'
import { clearLine } from './clearLine.js'
import { clearArrival, reserveArrival } from './partyLanding.js'

export const atBin = 2

// Start at the outside edge of arm’s reach. Four friends can then fit on
// the same half of the circle, even beside an entrance or a platform edge.
export function freightLanding(bin, player, others, slot, from) {
  if (!bin || ![bin.x, bin.y, bin.z].every(Number.isFinite)) return
  return reserveArrival(others, slot, from, (busy, i, walker) => {
    // Somebody at the lid cannot board. Keep a place for riders at
    // the boundary since their position arrives rounded to millimetres.
    if (i < slot && walker && Math.hypot(walker.x - bin.x, walker.z - bin.z) < atBin - .001) return
    return landing(bin, player, (x, z) => clearArrival(busy, x, z))
  })
}

function landing(bin, player, free) {
  for (const reach of [1.8, 1.4, 1.05]) {
    for (let i = 0; i < 32; i++) {
      const yaw = i * Math.PI / 16
      const dx = Math.sin(yaw), dz = Math.cos(yaw)
      const x = bin.x + reach * dx, z = bin.z + reach * dz
      if (indoors(x, z) || !free(x, z)) continue
      // Zero search radius. A snap to the nearest free point can put a
      // passenger on the other side of a wall or below the platform.
      if (player.start(x, z, 0).error) continue
      const feet = player.surface(x, z), drop = feet + 1.77 - bin.y
      if (!(drop > .24 && drop < 1.55) || player.stand(x, z).ice || player.blockedAt(x, z, feet + .05)) continue
      const flat = (a, b) => !player.waterAt(a, b) && Math.abs(player.surface(a, b) - feet) < .23
      if (!flat(x - .32, z) || !flat(x + .32, z) || !flat(x, z - .32) || !flat(x, z + .32)) continue
      // Keep the lid in view, including in a row of large skips.
      const rim = bin.r + .3, edge = { x: bin.x + rim * dx, z: bin.z + rim * dz }
      if (!clearLine(player.wallAt, edge, { x, z }, bin.y + rim * drop / reach, feet + 1.77)) continue
      return { x, z, yaw, pitch: Math.atan2(drop, reach), stairStep: 0 }
    }
  }
}
