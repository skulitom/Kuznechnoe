import test from 'node:test'
import assert from 'node:assert/strict'
import { fireworkAudio, fireworkMix, fireworkTake } from '../src/fireworkAudio.js'
import { walkFoley } from '../src/walkFoley.js'

const here = { x: 0, z: 0, yaw: 0 }

test('the flash leads a distant report, including above the listener', () => {
  const hear = (x, y, room) => fireworkMix('burst', { x, z: 0, y }, here, 2, room)
  const high = hear(0, 345), near = hear(0, 62), outside = hear(343, 2), inside = hear(343, 2, 'flat')
  assert.equal(high.delay, 1)
  assert.equal(high.pan, 0)
  assert.equal(high.level, outside.level)
  assert.ok(near.level > high.level && near.dull > high.dull)
  assert.ok(outside.pan > 0 && inside.level < outside.level && inside.dull < outside.dull)
  assert.equal(hear(0, 1100), undefined)
  assert.deepEqual(fireworkTake('burst', 3), fireworkTake('burst', 0))
  assert.notDeepEqual(fireworkTake('burst', 1), fireworkTake('burst', 0))
})

test('lit objects have one moving voice each until thrown, extinguished or muted', async () => {
  const s = { ...here }, sounds = [], reads = []
  const foley = walkFoley(async name => { reads.push(name); return { duration: 34.44 } })
  const context = {
    currentTime: 0,
    createGain: () => ({ connect() {}, gain: { setTargetAtTime() {} } }),
    createBufferSource: () => ({
      connect() {}, start() { sounds.push(this) }, stop() { this.stopped = true },
    }),
  }
  const audio = fireworkAudio(context, {}, {}, foley, s, () => 1.7, () => null)
  audio.update([], [], [])
  assert.deepEqual(reads, [])
  s.sparkler = true
  audio.update([], [], [])
  await Promise.resolve()
  s.sparkTime = 5
  const friend = { slot: 1, x: 3, y: 0, z: 2, cracker: true, lit: true }
  audio.update([friend], [], [])
  audio.update([{ ...friend, x: 4 }], [], [])
  assert.deepEqual(reads, ['fireworks'])
  assert.equal(sounds.length, 2)
  assert.equal(sounds[0].loopStart, fireworkTake('spark').offset)
  assert.equal(sounds[1].loopStart, fireworkTake('fuse').offset)
  const thrown = { x: 2, y: 2, z: -2 }
  audio.update([], [thrown], [])
  assert.ok(sounds[1].stopped && !sounds[2].stopped)
  thrown.wet = true
  audio.update([], [thrown], [])
  assert.ok(sounds[2].stopped && !sounds[0].stopped)
  audio.stop()
  assert.ok(sounds[0].stopped)
})
