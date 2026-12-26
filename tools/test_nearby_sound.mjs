import { test } from 'node:test'
import assert from 'node:assert/strict'
import { earshot, readCue } from '../src/nearbySound.js'
import { forageLevel } from '../src/forageSound.js'
import { surfaces } from '../src/stepAudio.js'

test('only known footsteps, hand sounds and the bicycle bell can be sent as cues', () => {
  for (const surface of [...surfaces, 'snow', 'ice']) {
    assert.deepEqual(readCue('land ' + surface + ' 8'), { surface, pace: 8, landing: true })
  }
  for (const kind of ['wrapper', 'uncap', 'fizz', 'clink', 'crunch', 'munch', 'sip', 'tear', 'rustle', 'breath', 'squirt']) {
    assert.deepEqual(readCue(kind), { kind })
    assert.ok(forageLevel(kind, 1) > 0)
    assert.equal(forageLevel(kind, 24), 0)
  }
  assert.deepEqual(readCue('bikeBell'), { kind: 'bikeBell' })
  for (const bad of ['bikeBell 5', 'whistle', 'constructor', 'step snow 9', 'step tile -1', 'step asphalt 1 2', 'land fake 1', 'step __proto__ 0', 'sip 10']) {
    assert.equal(readCue(bad), undefined)
  }
})

const listener = { x: 0, z: 0, yaw: 0 }
function hear(x, z = 0, y = 0, text = 'step asphalt 3', crouch = 0, room = null, other = null, yaw = 0) {
  return earshot({ ...listener, yaw }, 0, { x, z, y, crouch }, room, other, readCue(text))
}

test('hearing follows the listener’s heading and the distance between floors', () => {
  assert.equal(hear(0).pan, 0)
  assert.ok(hear(1).pan > 0)
  assert.equal(hear(-1).pan, -hear(1).pan)
  assert.ok(hear(1, 0, 0, 'sip', 0, null, null, Math.PI).pan < 0)
  assert.ok(hear(1).gain > hear(6).gain && hear(6).gain > hear(12).gain)
  assert.ok(hear(1).dull > hear(8).dull)
  assert.equal(hear(0, 0, 4).gain, hear(4).gain)
  const nextFloor = hear(0, 0, 4, 'step boards 3', 0, 'stairs', 'stairs')
  assert.ok(nextFloor.gain < hear(4).gain / 2 && nextFloor.dull < 2000)
  assert.ok(hear(1, 0, 0, 'sip', 0, 'hall').gain < hear(1, 0, 0, 'sip').gain)
})

test('a walk carries farther than a crouch and less far than running or landing', () => {
  assert.equal(hear(8, 0, 0, 'step grass 2', .6).gain, 0)
  assert.ok(hear(8).gain > 0)
  assert.equal(hear(16).gain, 0)
  assert.ok(hear(16, 0, 0, 'step grass 8').gain > 0)
  assert.ok(hear(16, 0, 0, 'land grass 0').gain > 0)
  assert.equal(hear(24, 0, 0, 'land snow 6').gain, 0)
})
