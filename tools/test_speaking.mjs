import assert from 'node:assert/strict'
import test from 'node:test'
import { speaking } from '../src/speaking.js'
import { phrases, writePhrase } from '../src/words.js'

function sample(text, hz = 60) {
  const speaker = speaking()
  speaker.say(text)
  const frames = []
  for (let i = 0; i < hz * 4; i++) {
    const pose = speaker.step(1 / hz, true)
    if (!pose) break
    frames.push({ ...pose })
  }
  assert.ok(frames.length < hz * 3)
  return frames
}

test('the mouth and brows settle after a phrase, with longer sentences broken by a breath', () => {
  const brief = sample('Да!'), sentence = sample('Привет, ты здесь?')
  assert.ok(brief.length > 30 && sentence.length > brief.length + 20)
  assert.ok(sentence.slice(20, -16).some((f, i) => f.open === 0 && sentence[i + 26].open === 0))
  for (const key of phrases.keys()) {
    const frames = sample(writePhrase(key))
    assert.ok(frames.some(f => f.open > .4 && f.brow > .3), key)
    const last = frames.at(-1)
    assert.ok(last.open === 0 && Math.abs(last.pitch) < .002 && Math.abs(last.tilt) < .002 && last.brow < .01)
  }
})

test('wire keys do not add mouth movements and a question lifts the chin', () => {
  assert.deepEqual(sample('/help Give me a hand!'), sample('Give me a hand!'))
  assert.deepEqual(sample('/future There?'), sample('There?'))
  for (const text of ['', '   ', '/unknown', '…', '🐈']) assert.deepEqual(sample(text), [])
  const plain = sample('Here.'), asking = sample('Here?')
  assert.ok(plain.at(-15).pitch < -.04)
  assert.ok(asking.at(-15).pitch > .04 && asking.at(-15).brow > .45)
})

test('the phone has a short time to lower, but interruptions end speech without replay', () => {
  const speaker = speaking()
  speaker.say('Привет')
  assert.equal(speaker.step(.28, false), null)
  assert.ok(speaker.step(.15, true).open > .25)
  assert.equal(speaker.step(.01, false), null)
  assert.equal(speaker.step(.2, true), null)
  speaker.say('One')
  assert.equal(speaker.step(.36, false), null)
  assert.equal(speaker.step(.1, true), null)
  speaker.say('Two')
  speaker.step(.1, true)
  speaker.reset()
  assert.equal(speaker.step(.2, true), null)
})

test('rapid speech blends into the latest message without a backlog or frame-dependent accents', () => {
  const speaker = speaking()
  speaker.say('The longest sentence '.repeat(6))
  const first = speaker.step(.15, true), peak = first.open
  speaker.say('Thanks!')
  assert.equal(speaker.step(.01, true), first)
  assert.ok(Math.abs(first.open - peak) < .03)
  assert.equal(speaker.step(1, true), null)
  for (const hz of [20, 30, 60, 120]) {
    const frames = sample('Пойдём,'.repeat(14), hz)
    assert.ok(frames.length > hz * 2)
    for (const { open, brow, pitch, tilt } of frames) {
      assert.ok(open >= 0 && open < .6 && brow >= 0 && brow < .65)
      assert.ok(Math.abs(tilt) < .08 && Math.abs(pitch) < .09)
    }
    const after = sample('There?', hz)[hz / 10 - 1]
    assert.deepEqual(Object.values(after).map(x => x.toFixed(5)), Object.values(sample('There?', 10)[0]).map(x => x.toFixed(5)))
  }
})
