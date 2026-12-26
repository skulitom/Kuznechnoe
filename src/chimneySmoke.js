import * as T from 'three'
import { discs } from './crackerView.js'
import { raining } from './conditions.js'
import { hash } from './fallenSticks.js'
import { gust } from './soundStage.js'

const { sin, cos, min, sqrt } = Math
const ash = [.32, .33, .34], steam = [.54, .56, .58], puffs = 28

// A few cooking stoves on a summer morning, many more fires on a cold day.
// The wind blows the same way as it does over the meadow and campfires.
export function stoveWeather({ season, weather, timeOfDay }, time) {
  const wet = raining(weather), storm = weather === 'thunderstorm'
  const cold = weather === 'snow' ? 1 : min(1, ([.38, 0, .51, 1][season] ?? 0) +
    (wet ? .12 : 0) + (timeOfDay === 'morning' || timeOfDay === 'night' ? .1 : 0))
  const meals = timeOfDay === 'morning' || timeOfDay === 'evening'
  const wind = (.62 + .38 * gust(time, storm)) * (storm ? 1.76 : wet ? 1.25 : weather === 'mist' ? .28 : .75)
  return { cold, wind, burning: .06 + .67 * cold + (meals ? .14 : 0) }
}

// All the stoves share one batch. The model supplies the mouth of each
// chimney after fitting the house to its slope.
export function chimneySmoke(scene, flues, still, vents = []) {
  const stacks = flues.map(({ x, y, z }) => ({ x, y, z, seed: hash(x, z, 51), fire: hash(x, z, 37) }))
  const outlets = vents.map(({ x, y, z, dx = 0, dz = 0 }) => ({ x, y, z, dx, dz, seed: hash(x, z, 15) }))
  const steamPuffs = 15
  const smoke = discs(scene, stacks.length * puffs + outlets.length * steamPuffs, false)
  const view = new T.Frustum(), matrix = new T.Matrix4(), plume = new T.Sphere(new T.Vector3(), 18)
  return (camera, state, time) => {
    if (still) time = 0
    const { cold, wind, burning } = stoveWeather(state, time)
    let moving = false
    camera.updateWorldMatrix(true, false)
    view.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth)
    for (const { x, y, z, seed, fire } of stacks) {
      if (fire > burning) continue
      plume.center.set(x, y + 4, z)
      const d2 = plume.center.distanceToSquared(camera.position)
      if (d2 > 220 ** 2 || !view.intersectsSphere(plume)) continue
      const fade = min(1, (220 - sqrt(d2)) / 80)
      const life = 5 + seed + 2 * cold, volume = (.12 + .15 * cold) * fade
      const clock = time / life + seed
      moving ||= d2 < 95 ** 2
      for (let i = 0; i < puffs; i++) {
        const f = (clock + i / puffs) % 1, age = life * f
        // Rise straight out of the flue, then bend into the wind. Adjacent
        // billows share a curl that travels with them as the plume spreads.
        const curl = time * 1.37 - age * 1.9 + 11 * seed
        const drift = wind * age * age / (age + 1.5)
        const up = (.8 + .42 * cold) * age * (.8 + .2 * f) / (1 + .09 * drift)
        const size = .16 + age * (.19 + .09 * f)
        const alpha = volume * min(1, 5 * age) * (1 - f) ** 1.35 * (.85 + .15 * cos(curl))
        smoke.disc(x + drift + .47 * f * sin(curl), y + up, z + .42 * drift + .43 * f * cos(curl),
          size, cold > .7 ? steam : ash, alpha, (seed + .618 * i) % 1)
      }
    }
    // Moist air from the flats condenses in short, pale clouds at the
    // vents. It leaves the wall first, then curls and vanishes in the wind.
    if (state.timeOfDay === 'morning' && cold > .55 && !raining(state.weather)) {
      for (const { x, y, z, dx, dz, seed } of outlets) {
        plume.center.set(x, y + 1, z)
        const d = plume.center.distanceTo(camera.position)
        if (d > 130 || !view.intersectsSphere(plume)) continue
        moving ||= d < 90
        const span = 1.3 + 1.4 * cold, clock = time / span + seed
        const volume = (.18 + .11 * sin(.65 * time + 94 * seed)) * cold * min(1, (130 - d) / 50)
        for (let i = 0; i < steamPuffs; i++) {
          const f = (clock + i / steamPuffs) % 1, age = f * span, curl = 4 * f + 1.7 * time + 11 * seed
          const out = .83 * age / (1 + .39 * age), drift = wind * age * f * .57
          smoke.disc(x + dx * out + drift + .24 * f * sin(curl), y + age * (.63 + .45 * f),
            z + dz * out + .42 * drift + .2 * f * cos(curl), .1 + .21 * age,
            vapour, volume * min(1, 9 * f) * (1 - f) ** 1.3, (seed + .45 * i) % 1)
        }
      }
    }
    smoke.finish()
    return moving && !still
  }
}
const vapour = [.78, .83, .87]
