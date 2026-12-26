import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { catPaths } from '../src/catPaths.js'
import { catPlaces } from '../src/catPlaces.js'
import { readCats } from '../src/sharedCats.js'
import { roofField } from '../src/roofWalk.js'
import { roadIndex } from '../src/roads.js'
import { walker } from '../src/walk.js'
import { sampler } from '../src/paving.js'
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

test('a cat picks up a sprig after a sunny nap, carries it home and drops it early if startled', () => {
  for (const fright of [false, true]) {
    const scene = new Scene(), pets = neighbourhoodCats(scene, flat, undefined, () => .1)
    const places = catPlaces({ ground: flat, roof: roofField(flat), sunny: x => x < cats[0].x - 1, cars: [] })
    pets.explore({ places, open: () => true })
    const state = { ...s('clear'), x: 1204, z: 66 }
    const c = run(pets, state, 12)
    assert.ok(c.sleep > .9 && !c.sprig)
    let bent = false
    for (let i = 0; i < 25 * 30 && !(c.sprig && c.stride > .6); i++) {
      pets.step(state, 1 / 30)
      if (!c.sprig && c.dip > .75) bent = true
    }
    const draw = () => pets.draw(state, 30, new Vector3(state.x, 1.7, state.z), new Vector3(), 60, false, 1.6)
    draw()
    const sprig = scene.getObjectByName('birch sprig')
    assert.ok(bent && sprig?.visible && c.stride > .6)
    const guest = neighbourhoodCats(new Scene(), flat)
    for (const packet of pets.news()) guest.hear(readCats(packet), state, true)
    guest.step(state, 1 / 30, [], false)
    assert.ok(guest.roaming[0].sprig)
    if (fright) {
      pets.disturb({ kind: 'blast', x: c.x - 1, y: c.y, z: c.z, radius: 6 })
      run(pets, state, .25)
      assert.equal(pets.status(state, flat).doing, 'dash')
    } else {
      run(pets, state, 5)
      assert.ok(!c.away && c.dip < .01)
    }
    draw()
    assert.ok(!c.sprig && !sprig.visible)
  }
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

test('at dusk Ryzhik curls up facing the torn end of the carton outside Solnishko', () => {
  const ground = sampler(readHeights()), state = { ...s('clear'), timeOfDay: 'evening', x: 1205, z: 81 }
  const town = readTown(), player = walker(town, state, false, ground)
  const places = catPlaces({ ground, roof: roofField(ground), sunny: () => false })
  const { x, z, lift } = places.carton
  const open = (u, v) => !player.start(u, v, 0, false, false).error
  for (const dx of [-.5, 0, .5]) for (const dz of [-.34, .34]) assert.ok(open(x + dx, z + dz))
  assert.ok(open(state.x, state.z))
  const pets = neighbourhoodCats(new Scene(), ground, roadIndex(town.roads), () => .5)
  pets.explore({ places, open, level: player.surface })
  const c = run(pets, state, 12)
  assert.ok(c.sleep > .95 && Math.sin(c.heading) < -.95)
  assert.ok(Math.hypot(c.x - x, c.z - z, c.y - ground(x, z) - lift) < .012)
  run(pets, state, 52)
  assert.ok(!c.sleep && Math.hypot(c.x - x, c.z - z) > .9)
})

test('thunder wakes the cat in the carton and it waits under an awning until the storm passes', () => {
  const state = { ...s('clear'), timeOfDay: 'evening', x: 1205, z: 81 }
  const roof = roofField(flat), { x, z } = cats[0]
  roof.awning((u, y, v) => [x + u, y, z + v], 4, 2.45, 0, 5, 9)
  const pets = neighbourhoodCats(new Scene(), flat, undefined, () => .5)
  pets.explore({ places: catPlaces({ ground: flat, roof, sunny: () => false, cars: [] }), open: () => true })
  const c = run(pets, state, 12)
  assert.ok(c.sleep > .95)
  state.weather = 'thunderstorm'
  run(pets, state, 14)
  assert.ok(!c.sleep && c.lie > .95 && roof.lid(c.x, c.z, 0) < 3)
  const at = [c.x, c.z]
  run(pets, state, 55)
  assert.deepEqual([c.x, c.z], at)
  state.weather = 'overcast'
  run(pets, state, 12)
  assert.ok(!c.away && !c.lie)
})
