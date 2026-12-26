import assert from 'node:assert/strict'
import test from 'node:test'
import { animalFloor, driftFar, driftNear, packedDepth, snowField } from '../src/snowDepth.js'
import { crossings, morningFox } from '../src/fox.js'

test('feathers ride the crust, paws and hooves press progressively deeper without crossing the ground', () => {
  const eye = { x: 0, z: 0, season: 3 }
  const snow = snowField(() => 10, () => 1)
  snow.weather(eye)
  const top = snow.surface(0, 0)
  const feet = kind => animalFloor(snow, eye, 0, 0, 10, kind)
  assert.ok(top > 10.45)
  for (const kind of ['pigeon', 'sparrow', 'hen', 'scrap']) assert.equal(feet(kind), top)
  let last = top
  for (const kind of ['squirrel', 'hare', 'cat', 'fox', 'dog', 'elk']) {
    const y = feet(kind)
    assert.ok(y < last && y > 10, kind)
    last = y
  }
  assert.equal(animalFloor(snow, eye, 0, 0, 11, 'pigeon'), 11)
  assert.equal(animalFloor(() => packedDepth, eye, 0, 0, 10, 'pigeon'), 10)
  eye.season = 1
  assert.equal(feet('pigeon'), 10)
})

test('bird feet follow the visible edge of the drift and avoid distant surveys', () => {
  const eye = { x: 0, z: 0, season: 3 }
  const snow = Object.assign(() => .5, { surface: () => 10.5 })
  assert.equal(animalFloor(snow, eye, 0, driftNear, 10), 10.5)
  assert.equal(animalFloor(snow, eye, 0, (driftNear + driftFar) / 2, 10), 10.23)
  assert.equal(animalFloor(assert.fail, eye, 0, driftFar, 10), 10)
})

test('the fox crosses a snowy verge onto bare tarmac, leaving its shadow on the surface', () => {
  const [x, z, dx, dz] = crossings[0]
  const s = { x: x + 10 * dz, z: z - 10 * dx, mode: 'walk', season: 3, timeOfDay: 'morning' }
  const snow = (a, b) => Math.min(.5, Math.max(0, (Math.hypot(a - x, b - z) - 3) * .2))
  snow.surface = (a, b) => 10 + snow(a, b)
  const fox = morningFox(() => 10, false, snow)
  fox.step(s, .03)
  assert.equal(fox.active.floor, 10.5)
  assert.ok(fox.active.y > 10.4 && fox.active.y < 10.5)
  for (let i = 0; i < 500 && fox.active.along < -.25; i++) fox.step(s, .03)
  assert.equal(fox.active.floor, 10.081)
  assert.equal(fox.active.y, 10.081)
})
