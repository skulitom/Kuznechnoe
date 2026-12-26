import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { play } from '../src/gameMode.js'
import { sightReadings } from '../src/sightMarks.js'
import { practiceRings, rescueRings, strandSites } from '../src/strandSites.js'
import { surveyPoint } from '../src/surveyPlan.js'
import { bridgeEnds } from '../src/wireCrossing.js'

const looking = { mode: 'walk', sighted: true, binoculars: {} }
function aim({ x, y, z }, range) {
  const camera = new PerspectiveCamera(20, 1.5, .12, 40)
  camera.position.set(x, y, z + range)
  return camera
}
const read = (camera, s, others) => sightReadings({ ...looking, ...s }, camera, others, 960, 640)
const centre = m => m.x === 480 && m.y === 320

test('only upgraded binoculars in a Tuesday walk can measure a station beyond the fog', () => {
  const camera = aim(surveyPoint, 280)
  play('explore')
  assert.deepEqual(read(camera), [])
  play('tuesday')
  for (const patch of [{ sighted: false }, { binoculars: null }, { mode: 'map' }, { target: {} }])
    assert.deepEqual(read(camera, patch), [])
  const [station] = read(camera)
  assert.ok(centre(station))
  assert.equal(station.kind, 'dial')
  assert.equal(station.metres, 280)
  assert.deepEqual(read(aim(surveyPoint, 321)), [])
  assert.deepEqual(read(aim(surveyPoint, -30)), [])
  camera.rotateY(1)
  assert.deepEqual(read(camera), [])
})

test('the graduated sight follows camera roll and zoom and reads the full slant range', () => {
  play('tuesday')
  const camera = aim(surveyPoint, 100)
  camera.position.y += 8
  const [first] = read(camera)
  assert.ok(first.y > 320 && first.x === 480)
  camera.rotateZ(Math.PI / 2)
  const [rolled] = read(camera)
  assert.equal(rolled.y, 320)
  assert.equal(480 - rolled.x, first.y - 320)
  camera.fov = 12
  camera.updateProjectionMatrix()
  assert.ok(read(camera)[0].x < rolled.x)
  camera.position.y += 67
  camera.lookAt(surveyPoint.x, surveyPoint.y, surveyPoint.z)
  const [slope] = read(camera)
  assert.equal(slope.metres, 125)
  assert.ok(centre(slope))
})

test('rings appear with their actual supports, and one deck mark replaces the two bridge posts', () => {
  play('tuesday')
  for (const ring of [...practiceRings, ...rescueRings])
    assert.equal(read(aim(ring, 30)).find(centre).kind, 'ring')
  const raised = aim(strandSites.find(p => p.powered), 22)
  assert.equal(read(raised).find(centre), undefined)
  assert.equal(read(raised, { strandPower: true }).find(centre).kind, 'ring')
  const terminal = aim(strandSites.find(p => p.act === 'wire'), 22)
  assert.equal(read(terminal).find(centre).kind, 'post')
  assert.equal(read(terminal, { strandPower: true }).find(centre), undefined)
  const camera = aim({ x: (bridgeEnds[0].x + bridgeEnds[1].x) / 2, y: 14, z: bridgeEnds[0].z }, -80)
  camera.rotateY(Math.PI)
  assert.equal(read(camera).filter(m => m.kind === 'post').length, 2)
  const built = read(camera, { strandSpan: true })
  assert.ok(!built.some(m => m.kind === 'post'))
  assert.equal(built.filter(m => m.kind === 'bridge').length, 1)
})

test('hide and seek works both ways, and a tired climber takes priority over overlapping readings', () => {
  play('tuesday')
  const camera = aim({ x: 0, y: 1, z: 0 }, 100)
  const friend = { x: 0, y: 0, z: 0 }
  assert.equal(read(camera, {}, [friend])[0].kind, 'friend')
  assert.deepEqual(read(camera, { hid: true }, [friend]), [])
  assert.deepEqual(read(camera, {}, [{ ...friend, hid: true }, { ...friend, z: 50 }]), [])
  const crowd = [-18, -9, 0, 9, 18].map(x => ({ ...friend, x }))
  const marks = read(camera, {}, [...crowd, { ...friend, weak: true, x: 1 }])
  assert.equal(marks.length, 3)
  assert.equal(marks[0].kind, 'help')
  assert.ok(!marks.some(centre))
})
