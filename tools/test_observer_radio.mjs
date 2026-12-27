import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { observerRadio } from '../src/observerRadio.js'

const at = { x: 20, y: 8, z: 10 }
const listener = { mode: 'walk', x: 19, z: 10, yaw: 0 }
function setup() {
  const loops = [], master = {}, noise = { duration: 2 }
  const param = () => ({ setTargetAtTime(value) { this.value = value } })
  const chain = { connect(next) { this.next = next; return next } }
  const context = {
    currentTime: 2,
    createBufferSource: () => ({
      ...chain,
      start(time, offset) {
        assert.equal(this.buffer, noise)
        assert.ok(this.loop && offset >= 0 && offset < noise.duration)
        loops.push(this)
      },
      stop(time) { this.stopped = time },
    }),
    createBiquadFilter: () => ({ ...chain, frequency: param(), Q: param() }),
    createGain: () => ({ ...chain, gain: param() }),
    createStereoPanner: () => ({ ...chain, pan: param() }),
  }
  const update = observerRadio(context, master, {
    at, hiss: () => noise, earHeight: () => at.y, roomAround: x => x < 18.5 ? 'room' : null,
  })
  return { context, master, loops, update }
}

test.afterEach(() => play('explore'))

test('static starts only beside the set in Tuesday Again and fades on departure or pause', () => {
  const { loops, update, context } = setup()
  play('explore')
  update(listener)
  play('tuesday')
  update({ ...listener, mode: 'map' })
  update({ ...listener, x: 0 })
  assert.equal(loops.length, 0)
  update(listener)
  update({ ...listener, x: 0 })
  update(listener)
  update()
  assert.equal(loops.length, 2)
  for (const src of loops) {
    assert.ok(src.stopped > context.currentTime && src.stopped < context.currentTime + .2)
    assert.equal(src.next.next.gain.value, 0)
  }
})

test('the radio pans, drifts in and out of tune and goes dull through a wall', () => {
  const { loops, context, master, update } = setup()
  play('tuesday')
  update(listener)
  const band = loops[0].next, gain = band.next, side = gain.next
  const close = gain.gain.value, broad = band.Q.value
  assert.equal(side.next, master)
  assert.equal(band.type, 'bandpass')
  assert.ok(side.pan.value > .7 && close > 0 && close < .1)
  context.currentTime = 5
  update({ ...listener, yaw: Math.PI })
  assert.ok(side.pan.value < -.7 && band.Q.value > broad)
  context.currentTime = 8
  update({ ...listener, z: 15 })
  assert.ok(gain.gain.value < close / 2 && band.Q.value === broad)
  update({ ...listener, x: 18 })
  assert.ok(gain.gain.value < close / 3 && band.frequency.value <= 1050)
  assert.equal(loops.length, 1)
})
