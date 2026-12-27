import assert from 'node:assert/strict'
import test from 'node:test'
import { cycleAudio } from '../src/cycleAudio.js'
import { handWatch } from '../src/handAudio.js'
import { cycleTake, walkFoley } from '../src/walkFoley.js'

function rider() {
  const seen = [], loops = [], shots = []
  const param = () => ({ setTargetAtTime(value, time, fade) {
    assert.ok(fade > 0)
    this.value = value
  } })
  const context = {
    currentTime: 1,
    createGain: () => ({ gain: param(), connect() {} }),
    createBufferSource: () => ({
      playbackRate: param(), connect(node) { this.gain = node.gain; return node },
      start(time, offset) {
        assert.ok(this.loop && offset >= this.loopStart && offset < this.loopEnd)
        loops.push(this)
      },
      stop(time) { this.stopped = time },
    }),
  }
  const stage = { sound: key => key, play: (buffer, mix) => shots.push({ buffer, ...mix }) }
  const foley = walkFoley(async name => { seen.push(name); return { name, duration: 6.27 } })
  return { seen, loops, shots, foley, ...cycleAudio(context, {}, stage, foley, { x: 0, z: 0, yaw: 0 }) }
}

test('stand and bell play immediately even on a late download, and never creak like a bench', async () => {
  const { update, cue, shots, seen } = rider(), hands = handWatch()
  update()
  hands({})
  assert.deepEqual(seen, [])
  cue('mount')
  assert.deepEqual(hands({ seat: { cycle: {} } }), [])
  cue('ring')
  await Promise.resolve()
  assert.deepEqual(shots.map(s => s.buffer), ['forageclunk', 'foragebell'])
  assert.deepEqual(hands({}), [])
  for (const kind of ['mount', 'park', 'ring']) {
    cue(kind)
    const shot = shots.at(-1)
    assert.equal(shot.buffer.name, 'cycle')
    assert.equal(shot.offset, cycleTake(kind).offset)
    assert.ok(shot.duration > .3 && !shot.loop)
  }
  cue('ring', { x: 10, z: 0 })
  assert.ok(shots.at(-1).pan > .5 && shots.at(-1).level < shots.at(-2).level)
  cue('ring', { x: -50, z: 0 })
  assert.equal(shots.length, 6)
  assert.deepEqual(seen, ['cycle'])
})

test('chain and freewheel trade places with speed and stop together on braking or mute', async () => {
  const { update, loops, seen } = rider()
  update({ speed: 3 })
  update()
  await Promise.resolve()
  assert.equal(loops.length, 0)
  update({ speed: 1, pedalling: true })
  const [chain, coast] = loops, slow = chain.playbackRate.value
  assert.ok(chain.gain.value > 0 && coast.gain.value === 0)
  update({ speed: 8, pedalling: false })
  assert.ok(chain.gain.value === 0 && coast.gain.value > 0)
  assert.ok(coast.playbackRate.value > slow)
  update({ speed: 10 })
  const loud = coast.gain.value, rate = coast.playbackRate.value
  update({ speed: 12 })
  assert.equal(coast.gain.value, loud)
  assert.ok(coast.playbackRate.value > rate)
  update({ speed: -1 })
  assert.ok(chain.gain.value > 0 && coast.gain.value === 0)
  update({ speed: 0 })
  assert.equal(loops.length, 2)
  update({ speed: 4 })
  update()
  assert.equal(loops.length, 4)
  assert.ok(loops.every(v => !v.gain.value && v.stopped > 1 && v.stopped < 1.22))
  assert.deepEqual(seen, ['cycle'])
})
