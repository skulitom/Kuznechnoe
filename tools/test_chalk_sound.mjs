import assert from 'node:assert/strict'
import test from 'node:test'
import { chalkLevel, chalkSound } from '../src/chalkSound.js'
import { play } from '../src/gameMode.js'

const ear = { createBuffer(channels, length, sampleRate) {
  assert.equal(channels, 1)
  const wave = new Float32Array(length)
  return { sampleRate, getChannelData: () => wave }
} }
const energy = wave => wave.reduce((sum, x) => sum + x * x, 0)
const brightness = wave => wave.reduce((sum, x, i) => i ? sum + (x - wave[i - 1]) ** 2 : 0, 0) / energy(wave)

test('chalk stays close to the wall and only sounds in Tuesday Again', t => {
  t.after(() => play('explore'))
  assert.equal(chalkLevel('clink', 1), undefined)
  for (const kind of ['chalk', 'wipeChalk', 'chalkKnock']) {
    play('explore')
    assert.equal(chalkLevel(kind, 0), 0)
    play('tuesday')
    const close = chalkLevel(kind, 1)
    assert.ok(close > chalkLevel(kind, 3) && close < .08)
    assert.equal(chalkLevel(kind, 10), 0)
    const wave = chalkSound(ear, kind).getChannelData(0)
    assert.ok(wave.every(x => Number.isFinite(x) && Math.abs(x) < .81))
    assert.ok(energy(wave) > 0 && !wave[0] && !wave.at(-1))
  }
})

test('the rough stroke is brighter and shorter than the palm wiping it away', () => {
  const stroke = chalkSound(ear, 'chalk').getChannelData(0)
  const wipe = chalkSound(ear, 'wipeChalk').getChannelData(0)
  assert.ok(stroke.length < wipe.length && brightness(stroke) > brightness(wipe) * 2)
})

test('two muffled taps keep the kitchen rhythm, the reply falling away more softly', () => {
  const buffer = chalkSound(ear, 'chalkKnock'), wave = buffer.getChannelData(0)
  const part = (from, to) => wave.subarray(from * buffer.sampleRate, to * buffer.sampleRate)
  const first = energy(part(0, .06)), second = energy(part(.33, .39))
  assert.ok(second > first * .25 && second < first * .85)
  assert.ok(energy(part(.16, .33)) < second * .01)
  assert.ok(brightness(wave) < .1)
})
