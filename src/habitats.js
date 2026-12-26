import { houseDistance } from './fieldPlan.js'
import { trackMargin } from './forestPlan.js'
import { gardenRound } from './animalPlan.js'

// The same terrain queries serve the animals on the ground and those looking
// for a perch. They depend on the planted landscape, independent of the view.
export function habitats({
  floor, lakeAt, streams, roofed, exposed, trodden, railLines,
  landKind, nearHouse, fieldGround, everyTree, woods, stems,
}, buildings) {
  // Birds keep to the lakes, the paths and the yards. In tall grass nobody would see them.
  const busy = houseDistance(buildings.filter(b => ['apartments', 'retail', 'commercial', 'train_station', 'kiosk', 'supermarket'].includes(b[2])))
  const ringOf = [[9, 0], [-9, 0], [0, 9], [0, -9]]
  function birdGround(x, z, bird) {
    if (roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .2) || railLines.blocked(x, z, null, .6)) return
    const kind = landKind(x, z), path = trodden.blocked(x, z, null, .1)
    if (kind === 5 || !path && bird !== 'crane' && fieldGround.lush(x, z) > .3) return
    if (ringOf.some(([a, b]) => lakeAt(x + a, z + b))) return 'shore'
    if (kind === 1 || kind === 9) return woods.trunk(x, z, 9) > .8 ? 'wood' : undefined
    return kind !== 6 && busy(x, z) < 30 ? 'square' : nearHouse(x, z) < 30 ? 'yard' : 'meadow'
  }
  const craneGrass = (x, z) => landKind(x, z) === 8 && nearHouse(x, z) > 45 && !lakeAt(x, z) ? fieldGround.lush(x, z) : 0
  function crown(x, z, r) {
    let best = null, least = r
    everyTree.each(x, z, r, (a, b, tall) => {
      const d = Math.hypot(a - x, b - z)
      if (d < 6 || d > least || tall < 6) return
      least = d
      best = { x: a, z: b, y: floor(a, b) + .66 * tall }
    })
    return best
  }

  function trunks(x, z, r, height = 0) {
    let count = 0
    everyTree.each(x, z, r, (a, b, tall) => {
      if ((!height || tall >= height) && Math.hypot(a - x, b - z) < r) count++
    })
    return count
  }

  // Squirrels keep to the woods, hedgehogs to the yards and the hares to open ground.
  function animalGround(x, z, kind) {
    if (roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .2) || railLines.blocked(x, z, null, 1)) return false
    const land = landKind(x, z), wooded = land === 1 || land === 9
    if (kind === 'squirrel') return trackMargin(x, z) > 1 && trunks(x, z, 13, 8) > 2
    if (kind === 'hedgehog') {
      // The sheds are outside the built-up area. The worn lane through
      // the gardens stays open even where the fields would be tall.
      if (land === 7 && Math.hypot(x - gardenRound[0].x, z - gardenRound[0].z) < 8) return true
      return nearHouse(x, z) < 32 && land !== 6 && trackMargin(x, z) > .6 && fieldGround.lush(x, z) < .4
    }
    if (kind === 'hare') return (land === 8 || land === 4) && nearHouse(x, z) > 44 && trackMargin(x, z) > 2 && trunks(x, z, 13, 8) < 3
    return land === 8 || wooded
  }
  // Where a wide meadow meets the forest, well away from the houses.
  function elkEdge(x, z) {
    if (landKind(x, z) !== 8 || nearHouse(x, z) < 47 || lakeAt(x, z) || nearHouse(x + 70, z) < 47 || nearHouse(x - 70, z) < 47 || nearHouse(x, z + 70) < 47 || nearHouse(x, z - 70) < 47) return
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, wood = r => { const land = landKind(x + r * Math.sin(a), z + r * Math.cos(a)); return land === 1 || land === 9 }
      if (wood(16) && wood(32) && wood(55) && landKind(x - 22 * Math.sin(a), z - 22 * Math.cos(a)) === 8) return a
    }
  }
  // The trunk as it is drawn at that place, or nothing.
  function stemAt(x, z) {
    let found, least = .4
    woods.each(x, z, 1, (a, b, tall, y, i) => {
      const d = Math.hypot(a - x, b - z)
      if (d < least) [least, found] = [d, i]
    })
    return found === undefined ? undefined : stems(found)
  }

  // Glow-worms like long grass with a few trees close by.
  function glowwormGround(x, z) {
    const land = landKind(x, z)
    if (land > 3 && land < 8 || land > 9 || roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .3) || trackMargin(x, z) < .5 || trodden.blocked(x, z, null, .4) || railLines.blocked(x, z, null, 2)) return false
    const count = trunks(x, z, 15)
    return count > 1 && count < 9 && fieldGround.lush(x, z) > .28
  }
  // Crickets like open grass, on lawns as well as in the meadows.
  function cricketGround(x, z) {
    const land = landKind(x, z)
    if (land > 3 && land < 7 || land > 9 || roofed(x, z) || lakeAt(x, z) || streams.inside(x, z, .3) || trodden.blocked(x, z, null, .5) || railLines.blocked(x, z, null, 1.5) || exposed(x, z)) return false
    return trunks(x, z, 7) < 3
  }

  return { birdGround, craneGrass, crown, animalGround, elkEdge, stemAt, glowwormGround, cricketGround }
}
