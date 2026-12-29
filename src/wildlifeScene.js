import { foxView, morningFox } from './fox.js'
import { habitats } from './habitats.js'
import { openFlowers } from './fieldPlan.js'
import { lifeAt } from './pondPlan.js'
import { grassSnakes } from './snakes.js'
import { snakeView } from './snakeView.js'
import { flowerHeads } from './flowerHeads.js'
import { insects as smallWings } from './insects.js'
import { insectView } from './insectView.js'
import { dragonflyLife } from './dragonflies.js'
import { besideBrook, perches } from './dragonflyPlan.js'
import { dragonflyView } from './dragonflyView.js'
import { besideWays, cranePair, gulls, roofPigeons, swifts, waterFlocks } from './birdPlan.js'
import { catPaths } from './catPaths.js'
import { cats as catHomes } from './cats.js'
import { flocks } from './birds.js'
import { birdView } from './birdView.js'
import { nestView } from './nestView.js'
import { livestock } from './backyardLife.js'
import { elkPlaces } from './animalPlan.js'
import { animalView } from './animalView.js'
import { glowworms as shiningWorms } from './glowworms.js'
import { glowwormView } from './glowwormView.js'
import { crickets as chirpers } from './crickets.js'
import { cricketView } from './cricketView.js'

// The simulations in wildlife.js step the same groups that we draw here.
// All four groups that avoid walls share the village's house index.
export async function wildlifeScene({
  scene, camera, renderer, prepare, reduced, rest, breeze,
  data: { buildings, lakes }, houses, roof, puddles, land, rafts, brush,
  lowPlants, patches, atlas, plants, forage,
}) {
  const { floor, snowDepth, lakeAt, streams, roofed, exposed, trodden, fieldGround, everyTree } = land
  const open = (x, z) => !lakeAt(x, z) && !streams.inside(x, z, .1)
  const snakes = grassSnakes({
    ground: floor, open,
    // Tufts, ferns and bushes a snake could reach.
    covers(x, z) {
      const near = []
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const rows = lowPlants.get((Math.floor(x / 16) + i) * 1000 + Math.floor(z / 16) + j) ?? []
        for (let k = 0; k < rows.length; k += 5)
          if (Math.hypot(rows[k] - x, rows[k + 2] - z) < 5) near.push([rows[k], rows[k + 2]])
      }
      return near
    },
  })
  await rest()
  const showSnakes = snakeView(scene)
  await rest()
  const insects = smallWings({
    // After a jump, set out the plants for the insects before the first view.
    heads: flowerHeads({
      patches: { get: key => (lowPlants.get(key), patches.get(key)) },
      painted: atlas.userData.heads, cards: plants.flowers, drawn: plants.flowerHeads,
      wild: forage, ground: floor, open,
      field: (i, j, season) => openFlowers(fieldGround.plot(i, j).blooms, season),
    }),
    ground: floor, clear: houses, breeze, reduced,
  })
  const showInsects = insectView(scene)
  await rest()
  const dragonflies = dragonflyLife({
    places: perches({
      water: lakeAt, ground: floor, lilies: (x, z) => Math.max(lifeAt(x, z, 0), rafts(x, z)),
      brook: (x, z) => besideBrook(x, z) ? streams.nearest(x, z, 1)?.dist ?? Infinity : Infinity,
      free: (x, z) => !brush(x, z) && !roofed(x, z) && !exposed(x, z) && !trodden.blocked(x, z, null, .3),
      bare: (x, z) => !roofed(x, z) && (exposed(x, z) || trodden.blocked(x, z, null, -.2)),
    }),
    water: lakeAt, ground: floor, clear: houses, reduced,
  })
  const showDragonflies = dragonflyView(scene)
  await rest()
  const sites = habitats(land, buildings)
  const middle = ring => [0, 1].map(k => ring.reduce((sum, p) => sum + p[k], 0) / ring.length)
  const birds = flocks({
    ponds: waterFlocks(lakes, lakeAt), puddles, soaring: gulls(lakes),
    roofs: swifts(buildings.filter(b => b[2] === 'apartments').map(b => middle(b[1]))),
    ledges: roof && roofPigeons(buildings, roof),
    trees: { woods: land.woods, stems: land.stems },
    beside: besideWays(new Set([...catPaths(catHomes).values()].flat())),
    cranes: cranePair(sites.craneGrass), crown: sites.crown,
    where: sites.birdGround, snowDepth, water: lakeAt, ground: floor, clear: houses, reduced,
  })
  const showBirds = birdView(scene)
  let showNest
  const animals = livestock({
    ground: floor, snowDepth, where: sites.animalGround, trees: everyTree, reduced,
    stem: sites.stemAt, edges: () => elkPlaces(sites.elkEdge), clear: houses,
  })
  const showAnimals = animalView(scene, prepare, reduced)
  const fox = morningFox(floor, reduced, snowDepth), showFox = foxView(scene, prepare)
  const glowworms = shiningWorms({ ground: floor, place: sites.glowwormGround, reduced })
  const showGlowworms = glowwormView(scene, prepare)
  const crickets = chirpers({ ground: floor, place: sites.cricketGround })
  const showCrickets = cricketView(scene, prepare)

  // Each view needs an empty list or null on leaving the walk, to clear its last frame.
  function showWildlife(walking, season, time) {
    showSnakes(walking ? snakes : null, camera.position)
    showInsects(walking ? insects.list : [], camera)
    showDragonflies(walking ? dragonflies : null, season, camera)
    showCrickets(walking ? crickets.list : [], camera, reduced ? 0 : time)
    const scraps = animals.scraps.length ? [...birds.scraps, ...animals.scraps] : birds.scraps
    showBirds(walking ? birds.list : [], scraps, camera, walking ? birds.grain : undefined)
    if (walking && birds.nest) showNest ??= nestView(scene)
    showNest?.(walking && birds.nest)
    showAnimals(walking ? animals : null, camera, time)
    showFox(walking && fox.active)
    showGlowworms(walking ? glowworms.list : [], camera, renderer, walking ? glowworms.flying : [])
  }
  return {
    wildlife: { fox, snakes, insects, dragonflies, glowworms, crickets, birds, animals },
    showWildlife,
    prepareWildlife(withGlowworms) {
      const samples = [...showAnimals.prepare(), ...showInsects.prepare(), ...showDragonflies.prepare()]
      if (withGlowworms) samples.push(...showGlowworms.prepare())
      return samples
    },
  }
}
