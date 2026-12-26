import assert from 'node:assert/strict'
import test from 'node:test'
import { habitats } from '../src/habitats.js'

const no = () => false
function meadow(changes = {}, buildings = []) {
  return habitats({
    floor: () => 2, lakeAt: no, streams: { inside: no }, roofed: no, exposed: no,
    trodden: { blocked: no }, railLines: { blocked: no },
    landKind: () => 8, nearHouse: () => 48, fieldGround: { lush: () => .2 },
    everyTree: { each: no }, woods: { trunk: () => 3, each: no },
    ...changes,
  }, buildings)
}

test('a shore, a square and a yard take precedence over open meadow for birds', () => {
  const { birdGround } = meadow({
    lakeAt: x => x === 9, nearHouse: x => x < 60 ? 20 : 48,
  }, [[1, [[-4, -4], [4, -4], [4, 4], [-4, 4]], 'retail']])
  assert.equal(birdGround(9, 0), undefined)
  assert.equal(birdGround(0, 0), 'shore')
  assert.equal(birdGround(12, 0), 'square')
  assert.equal(birdGround(45, 0), 'yard')
  assert.equal(birdGround(80, 0), 'meadow')
})

test('only cranes or birds on a path can stand in the tall grass', () => {
  const { birdGround, craneGrass } = meadow({
    fieldGround: { lush: () => .6 }, trodden: { blocked: x => x === 1 },
    roofed: x => x === 2, nearHouse: x => x < 0 ? 10 : 48,
  })
  assert.equal(birdGround(0, 0, 'sparrow'), undefined)
  assert.equal(birdGround(1, 0, 'sparrow'), 'meadow')
  assert.equal(birdGround(0, 0, 'crane'), 'meadow')
  assert.equal(birdGround(2, 0, 'crane'), undefined)
  assert.equal(craneGrass(0, 0), .6)
  assert.equal(craneGrass(-1, 0), 0)
})

test('squirrels need three tall trees while hares and crickets favour clearings', () => {
  const trees = [[3, 0, 8], [5, 0, 9], [6, 0, 7], [13, 0, 10]]
  const { animalGround, crown, cricketGround, glowwormGround } = meadow({
    everyTree: { each: (x, z, r, visit) => trees.forEach(tree => visit(...tree)) },
    fieldGround: { lush: () => .3 },
  })
  assert.equal(animalGround(0, 0, 'squirrel'), false)
  assert.equal(animalGround(0, 0, 'hare'), true)
  assert.equal(animalGround(1, 0, 'squirrel'), true)
  assert.equal(animalGround(1, 0, 'hare'), false)
  assert.deepEqual(crown(0, 0, 16), { x: 6, z: 0, y: 2 + .66 * 7 })
  assert.equal(glowwormGround(0, 0), true)
  assert.equal(cricketGround(0, 0), false)
  assert.equal(cricketGround(-2, 0), true)
})

test('elk keep away from houses even across the meadow', () => {
  const { elkEdge } = meadow({ landKind: (x, z) => z > 15 ? 1 : 8, nearHouse: x => x > 70 ? 40 : 48 })
  assert.equal(elkEdge(0, 0), 0)
  assert.equal(elkEdge(1, 0), undefined)
})
