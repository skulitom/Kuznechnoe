import test from 'node:test'
import assert from 'node:assert/strict'
import { indoors } from '../src/ambience.js'
import { shopPosition } from '../src/marketPlan.js'
import { shelterMap, size, step } from '../src/shelter.js'

const at = ({ map, corner }, x, z) => map.image.data[Math.floor((z - corner.y) / step) * size + Math.floor((x - corner.x) / step)]

test('the map of covered ground knows a shop from the street in front of it', () => {
  const inside = shopPosition(12, 9), street = shopPosition(12, -9), shelter = shelterMap(indoors)
  assert(indoors(...inside) && !indoors(...street))
  let frames = 0
  while (!shelter.update(...inside)) assert(++frames < 40)
  assert.equal(at(shelter, ...inside), 255)
  assert.equal(at(shelter, ...street), 0)
  // The weather reaches 16 metres to each side, also from the edge of where the map is used.
  assert(size * step / 2 - 8 >= 16)
})

test('a walk keeps the old map until the next one is finished', () => {
  let asked = 0
  const shelter = shelterMap(x => (asked++, x > 0))
  while (!shelter.update(0, 0));
  const first = shelter.corner.x
  asked = 0
  assert(shelter.update(3, 0))
  assert.equal(asked, 0, 'nothing to do close to the middle')
  // At a run of 6 m/s and 30 pictures a second the next map is ready in time.
  let x = 3, most = 0
  for (let i = 0; i < 90; i++) {
    asked = 0
    assert(shelter.update(x += .2, 0), 'the map ran out at ' + x)
    most = Math.max(most, asked)
  }
  assert(shelter.corner.x > first)
  assert(most <= size * 8, 'the work is spread over frames')
  // Travelling far away leaves nothing usable until a new map is drawn.
  assert(!shelter.update(900, 900))
})
