import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { sketches } from '../src/notePlan.js'
import { powerHouse } from '../src/powerHousePlan.js'
import { sketchTarget } from '../src/readSketch.js'
import { stairPoint } from '../src/stairPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker, eyeHeight } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const face = (note, distance = 1) => ({
  mode: 'walk', stairStep: note.id === 'air' ? 16 : 0,
  x: note.x + distance * Math.sin(note.face), z: note.z + distance * Math.cos(note.face),
})
const aim = (s, note, off = 0) => sketchTarget(s, () => note.y, p => p === note ? off : Math.PI)

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('every sketch can be read from a standing position on its own floor', () => {
  const town = readTown(), { H } = walkingTerrain(readHeights(), town)
  const s = { season: 1 }, player = walker(town, s, true, H, H)
  for (const note of sketches) {
    Object.assign(s, face(note))
    const { x, z, stairStep } = s
    assert.deepEqual(player.start(x, z, 0, false, false, stairStep), { x, z }, note.id)
    const result = sketchTarget(s, () => player.surface(x, z) + eyeHeight(s), () => .05)
    assert.equal(result.kind, 'sketch')
    assert.equal(result.what, note)
    assert.equal(result.at, note)
    assert.equal(result.off, .05)
  }
})

test('reading requires a close look at the printed side in Story', () => {
  for (const note of sketches) {
    const s = face(note)
    assert.equal(aim(s, note, .4), undefined)
    assert.equal(aim(face(note, -1), note), undefined)
    assert.equal(aim(face(note, 2.1), note), undefined)
    assert.equal(sketchTarget(s, () => note.y + 2, () => 0), undefined)
    for (const change of [{ mode: 'photo' }, { seat: {} }, { jump: .1 }, { binoculars: true }, { ride: {} }])
      assert.equal(aim({ ...s, ...change }, note), undefined)
  }
  play('explore')
  for (const note of sketches) assert.equal(aim(face(note), note), undefined)
})

test('the papers cannot be read through the landing floor, outside wall or duty room partition', () => {
  const [upper, lower, duty] = sketches
  for (const note of [upper, lower]) {
    const s = face(note)
    assert.equal(aim({ ...s, stairStep: s.stairStep + 16 }, note), undefined)
    const [x, z] = stairPoint(0, .1)
    assert.equal(aim({ ...s, x, z }, note), undefined)
  }
  const [x, z] = powerHouse.point(6.1, 1.25)
  assert.equal(aim({ ...face(duty), x, z }, duty), undefined)
})

test('a distant reader leaves the normal search for nearby offers alone', () => {
  const unexpected = () => assert.fail('unexpected aim or floor query')
  assert.equal(sketchTarget({ mode: 'walk', x: 0, z: 0 }, unexpected, unexpected), undefined)
})
