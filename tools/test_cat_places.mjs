import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { catPaths } from '../src/catPaths.js'
import { catPlaces } from '../src/catPlaces.js'
import { roofField } from '../src/roofWalk.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'
import { sampler } from '../src/landscape.js'
import { dice } from '../src/synth.js'
import { readTown, readHeights } from './townData.mjs'

const s = weather => ({ mode: 'walk', x: 1155, z: 0, season: 1, timeOfDay: 'daytime', weather, yaw: .67, pitch: .4, crouch: 0, jump: 0 })
const flat = () => 0
function run(pets, state, seconds) {
  let last = pets.at(0)
  for (let i = 0; i < 30 * seconds; i++) {
    pets.step(state, 1 / 30)
    const at = pets.at(0)
    assert.ok(Math.hypot(at.x - last.x, at.z - last.z) < .11)
    assert.ok(Math.abs(at.y - last.y) < .09)
    last = at
  }
  return pets.roaming[0]
}

test('cats seek real eaves in the rain, leave on clearing, and reject a blocked approach', () => {
  const state = s('rain'), roof = roofField(flat), { x, z } = cats[0]
  roof.awning((u, y, v) => [x + u, y, z + v], 4, 2.45, 0, 5, 9)
  const places = catPlaces({ ground: flat, roof, sunny: () => false, cars: [] })
  assert.equal(places.find({ x, z, heading: 0 }, true, () => false), undefined)
  const pets = neighbourhoodCats(new Scene(), flat, undefined, dice(3))
  pets.explore({ places, open: () => true })
  const c = run(pets, state, 16)
  assert.ok(c.away && c.lie > .95 && roof.lid(c.x, c.z, 0) < 3)
  state.weather = 'clear'
  run(pets, state, 15)
  assert.ok(!c.away && !c.lie)
})

test('a cat naps in an open patch of sun and wakes for bad weather', () => {
  const pets = neighbourhoodCats(new Scene(), flat, undefined, () => .1)
  const places = catPlaces({ ground: flat, roof: roofField(flat), sunny: (x, z) => x < cats[0].x - 1, cars: [] })
  pets.explore({ places, open: () => true })
  const state = s('clear'), c = run(pets, state, 12)
  assert.ok(c.sleep > .9 && c.x < cats[0].x - 1)
  state.weather = 'overcast'
  run(pets, state, 8)
  assert.ok(!c.away && c.sleep < .01)
})

test('rain sends a cat between the wheels of the high off-roader, never onto the roof', () => {
  const town = readTown(), ground = sampler(readHeights()), state = s('rain')
  const player = walker(town, state, false, ground), pets = neighbourhoodCats(new Scene(), ground, roadIndex(town.roads), dice(17))
  const paths = [...new Set([...catPaths(cats).values()].flat())]
  const street = paths.findIndex(l => l.from === 'westCrossing' && l.to === 'crossing')
  pets.explore({ places: catPlaces({ ground, roof: roofField(ground), sunny: () => false }),
    open: (x, z) => !player.start(x, z, 0, false, false).error, level: player.surface })
  pets.hear([[0, street, 1, 180, 0, 400, 1]], state, true)
  const c = run(pets, state, 14)
  assert.ok(c.low && c.lie > .95 && c.duck > .95)
  assert.ok(Math.abs(c.y - ground(c.x, c.z)) < .15 && player.surface(c.x, c.z) > c.y + 1)
  state.weather = 'overcast'
  run(pets, state, 18)
  assert.ok(!c.away && !c.low)
})
