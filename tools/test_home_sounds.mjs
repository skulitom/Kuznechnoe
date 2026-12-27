import test from 'node:test'
import assert from 'node:assert/strict'
import { readTown } from './townData.mjs'
import { places } from '../src/places.js'
import { dice } from '../src/synth.js'
import { halfWidth, stairPoint, stairLocal } from '../src/stairPlan.js'
import { homeWatch, homeHeard, homeSound } from '../src/homeSounds.js'

const home = { x: 0, z: 0, yaw: 0, weather: 'clear', timeOfDay: 'evening' }
const block = {
  buildings: [[17, [[5, -100], [5, 0], [5, 18], [5, 100], [19, 100], [19, -100]], 'apartments']],
  architecture: { 17: { entrances: [[1, 'staircase'], [2, 'shop']] } },
}
function listen(data, state, seconds = 600) {
  const watch = homeWatch(data, dice(1234))
  const events = []
  for (let t = 0; t < seconds; t++) {
    const event = watch(t, state)
    if (event) events.push({ ...event, t })
  }
  return events
}

test('domestic sounds come from residential walls and staircase doors in earshot', () => {
  const events = listen(block, home)
  assert.deepEqual(new Set(events.map(e => e.kind)), new Set(['door', 'murmur', 'tv']))
  for (const { kind, site: [x, z], t } of events) {
    assert.ok(t >= 6 && Math.hypot(x, z) < 25)
    if (kind === 'door') assert.deepEqual([x, z], [5, 0])
    else assert.ok(x === 5 || x === 19)
  }
  assert.deepEqual(listen(block, { ...home, x: -100 }), [])
  const shop = { ...block, buildings: [[17, block.buildings[0][1], 'retail']] }
  assert.deepEqual(listen(shop, home), [])
  const town = readTown()
  const at = id => {
    const [x, z] = places.find(p => p.id === id).walk
    return listen(town, { ...home, x, z })
  }
  assert.ok(at('sadovaya').length)
  assert.equal(at('ruins').length, 0)
})

test('a quieter night, no TV during power cuts and no catch-up after a pause', () => {
  const events = listen(block, home)
  for (let i = 1; i < events.length; i++) assert.ok(events[i].t - events[i - 1].t >= 18)
  assert.ok(listen(block, { ...home, timeOfDay: 'night' }).length < events.length / 2)
  const cut = listen(block, { ...home, mains: 0 })
  assert.ok(cut.length && cut.every(e => e.kind !== 'tv'))
  assert.deepEqual(listen(block, { ...home, weather: 'thunderstorm' }), [])
  const watch = homeWatch(block, () => 0)
  for (let t = 0; t <= 5; t++) assert.equal(watch(t, home), undefined)
  assert.equal(watch(70, home), undefined)
  assert.equal(watch(71, home), undefined)
})

test('walls, weather, distance, a change of direction and a late power cut affect the mix', () => {
  const event = { kind: 'tv', site: [5, 0], rate: .95 }
  const near = homeHeard(event, home), far = homeHeard(event, { ...home, x: -15 })
  assert.ok(near.pan > .6 && homeHeard(event, { ...home, yaw: Math.PI }).pan < -.6)
  assert.ok(near.level <= .06 && near.level > far.level && near.dull > far.dull)
  assert.ok(homeHeard(event, { ...home, weather: 'rain' }).level < near.level)
  assert.equal(homeHeard(event, home, .5).level, near.level / 2)
  assert.equal(homeHeard(event, home, 0), undefined)
  assert.equal(homeHeard(event, { ...home, mains: 0 }), undefined)
  assert.equal(homeHeard(event, { ...home, x: 50 }), undefined)
})

test('footsteps and conversations behind closed doors stay on their own landing', () => {
  const [x, z] = stairPoint(0, -5.5)
  const s = { ...home, x, z, stairStep: 24, weather: 'thunderstorm' }
  const events = listen(block, s)
  assert.deepEqual(new Set(events.map(e => e.kind)), new Set(['steps', 'murmur']))
  assert.ok(events[0].t <= 5)
  for (const e of events) {
    const [u] = stairLocal(...e.site)
    assert.ok(u < 0 && u >= -halfWidth - .01)
    const heard = homeHeard(e, s, 0)
    assert.ok(heard.room === 'stairs' && heard.dull < 700 && heard.level > 0)
    assert.equal(homeHeard(e, { ...s, stairStep: 8 }, 0), undefined)
    const [x, z] = stairPoint(halfWidth + .5, -5.5)
    assert.equal(homeHeard(e, { ...s, x, z }, 0), undefined)
  }
})

const context = {
  createBuffer(channels, length, rate) {
    const wave = new Float32Array(length)
    return { duration: length / rate, sampleRate: rate, getChannelData: () => wave }
  },
}

test('the neighbours take turns, leaving a breath before the higher answer and the last low reply', async () => {
  for (let take = 0; take < 3; take++) {
    const buffer = await homeSound(context, 'murmur', take)
    const rate = buffer.sampleRate, wave = buffer.getChannelData(0)
    const part = (a, b) => wave.subarray(rate * a, rate * b)
    // Estimate the speaker's register by the strongest recurring period.
    function pitch(samples) {
      let period = 0, best = 0
      for (let lag = Math.floor(rate / 400); lag < rate / 120; lag++) {
        let score = 0
        for (let i = lag; i < samples.length; i++) score += samples[i] * samples[i - lag]
        if (score > best) { best = score; period = lag }
      }
      return rate / period
    }
    for (const low of [pitch(part(0, 1)), pitch(part(2.36, 3))]) assert.ok(low > 165 && low < 220)
    const high = pitch(part(1.16, 2.2))
    assert.ok(high > 245 && high < 320)
    for (const pause of [part(1.02, 1.14), part(2.22, 2.34)]) assert.ok(pause.every(x => Math.abs(x) < .001))
  }
})

test('voices, footsteps, the television and doors have distinct finite, quiet-ended takes', async () => {
  const signatures = new Set()
  for (const kind of ['murmur', 'tv', 'door', 'steps']) for (let take = 0; take < (kind === 'door' ? 2 : 3); take++) {
    const buffer = await homeSound(context, kind, take)
    const wave = buffer.getChannelData(0)
    assert.ok(buffer.duration > .5 && buffer.duration <= 3)
    assert.ok(!wave[0] && !wave.at(-1))
    let sum = 0, peak = 0
    for (const v of wave) {
      peak = Math.max(peak, Math.abs(v))
      sum += v * v
    }
    assert.ok(peak < 1 && peak > .2)
    assert.ok(Math.sqrt(sum / wave.length) > (kind === 'steps' ? .018 : .04))
    signatures.add(sum)
  }
  assert.equal(signatures.size, 11)
})
