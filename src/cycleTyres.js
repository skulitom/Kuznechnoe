import { raining } from './conditions.js'
import { softGround } from './footing.js'

// Rolling resistance in m/s², extra resistance per m/s, and the share
// of dry road grip available to drive, turn and brake.
const road = { roll: .46, loss: 0, grip: 1 }
const wood = { roll: .52, loss: .02, grip: .93 }
const ground = {
  asphalt: road, concrete: road, wood, boards: wood,
  stone:   { roll: .62, loss: .06, grip: .86 },
  gravel:  { roll: .68, loss: .10, grip: .80 },
  earth:   { roll: .76, loss: .14, grip: .74 },
  grass:   { roll: .86, loss: .21, grip: .68 },
  litter:  { roll: .94, loss: .23, grip: .62 },
  leaves:  { roll: .88, loss: .19, grip: .56 },
  ballast: { roll: 1.1, loss: .26, grip: .58 },
  sand:    { roll: 1.2, loss: .38, grip: .54 },
  bog:     { roll: 1.4, loss: .48, grip: .46 },
  brook:   { roll: 1.1, loss: .42, grip: .38 },
  ice:     { roll: .23, loss: .01, grip: .24 },
}

// Each wheel keeps its last patch. Check collisions on every substep,
// but only look up the map and brush after about one wheel radius.
export function cycleTyre(s, player, underfoot) {
  const tyre = {}
  let lastX, lastZ, season, weather
  return (x, z) => {
    if (season === s.season && weather === s.weather && (x - lastX) ** 2 + (z - lastZ) ** 2 < .36 ** 2) return tyre
    lastX = x
    lastZ = z
    season = s.season
    weather = s.weather
    const stand = player.stand(x, z)
    const kind = stand.ice ? 'ice' : underfoot(x, z, stand)
    const surface = ground[kind] ?? road
    let { roll, loss, grip } = surface
    const wet = raining(weather) ? 1 : weather === 'mist' ? .35 : 0
    if (season === 3 && !stand.on && !stand.block && (softGround(kind, season) || kind === 'gravel')) {
      const depth = player.snowDepth?.(x, z) ?? 0
      // Packed tracks are slick. Loose snow piles up ahead of the wheel.
      const loose = Math.min(1, depth / .32)
      grip = .46 + .06 * loose
      roll = .77 + .72 * loose
      loss = .12 + .4 * loose
    } else if (wet && kind !== 'ice' && kind !== 'brook') {
      if (kind === 'sand') {
        // Damp sand bears weight better than dry, loose sand.
        grip += .12 * wet
        loss -= .14 * wet
      } else {
        const slick = surface === wood || kind === 'leaves' || kind === 'stone'
        grip *= 1 - wet * (slick ? .5 : .2)
        if (kind === 'earth' || kind === 'grass' || kind === 'litter') loss += .08 * wet
      }
    }
    const brush = player.sled.thick(x, z)
    tyre.roll = roll + .65 * brush
    tyre.loss = loss + .14 * brush
    tyre.grip = grip
    return tyre
  }
}
