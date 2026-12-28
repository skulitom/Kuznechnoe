import assert from 'node:assert/strict'
import test from 'node:test'
import { Color } from 'three'
import './measure_things.mjs'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { advanceHouse, phoneAt } from '../src/powerHousePlan.js'
import { printerRate, printerSpectrum } from '../src/printerSignal.js'
import { receiverMeter } from '../src/receiverSignal.js'
import { deckModel, syncDecks } from '../src/tapeModel.js'
import { apply, deckId, home } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'

function listen({ mounted = false, reduced = false, game = 'tuesday' } = {}) {
  play(game)
  const s = { mode: 'walk', x: phoneAt.x, z: phoneAt.z - .8, yaw: 0, season: 3, timeOfDay: 'morning', weather: 'clear' }
  const bag = mounted ? { receiver: true, lent: new Set([deckId]) } : undefined
  let now = 0
  const music = tapePlay({ s, reduced, bag, player: { surface: () => phoneAt.y - .62 },
    clock: () => now, places: () => ({ call: [phoneAt], stone: [phoneAt], bin: [phoneAt] }) })
  Object.assign(s.deck, phoneAt, { fit: 0, home: false, by: mounted ? 0 : null })
  const step = (dt = .05) => {
    now += dt * 1000
    return music.step(dt)
  }
  return { s, music, step }
}

test('the first tones catch the light once, with no extra pulses or changes to the shared row', () => {
  const { s, music, step } = listen()
  const { group } = deckModel(), eye = group.children[4], row = music.row()
  const angles = new Set()
  s.dutyPhoneOpen = true
  let start, late = false
  for (let i = 0; i < 400; i++) {
    const time = i * .05
    step()
    syncDecks(s.deck, time)
    const pip = s.dutyLine?.lit > 0
    assert.equal(s.deck.air.line, +pip)
    if (pip) start ??= time
    if (pip && time - start < 3 / printerRate) {
      if (time === start) {
        const colors = eye.geometry.attributes.color
        const at = i => new Color().fromBufferAttribute(colors, i).getHex()
        assert.equal(at(0), printerSpectrum[0])
        assert.deepEqual(printerSpectrum.map((_, i) => at(1 + i * 4)), printerSpectrum)
      }
      angles.add(eye.rotation.z)
      assert.ok(s.deck.shimmer >= 0)
    } else {
      assert.equal(s.deck.shimmer, undefined)
      assert.ok(eye.geometry.attributes.color.array.every(v => v === 1))
      late ||= pip
    }
    advanceHouse(s, .05, false)
  }
  assert.ok(angles.size > 6 && late)
  assert.equal(music.row(), row)
})

test('the strap follows the pips even when the bars already read full, and clears on tape playback', () => {
  const { s, step } = listen({ mounted: true })
  const meter = { hidden: true, children: Array.from({ length: 4 }, () => ({ style: {}, classList: {
    toggle(name, on) { this[name] = on },
  } })) }
  const update = receiverMeter(meter)
  const bars = () => {
    step()
    update(s)
    return meter.children.map(b => b.style.backgroundColor)
  }
  const plain = ['', '', '', '']
  assert.deepEqual(bars(), plain)
  assert.ok(!meter.hidden && meter.children.every(b => b.classList.lit))
  s.dutyLine = { lit: .2 }
  const lit = bars()
  assert.equal(new Set(lit).size, 4)
  assert.notDeepEqual(bars(), lit)
  s.dutyLine.lit = 0
  assert.deepEqual(bars(), plain)
  assert.ok(meter.children.every(b => !b.classList.lit), 'full reception must leave gaps between pips')
  s.dutyLine.lit = .2
  assert.notDeepEqual(bars(), plain)
  assert.ok(apply(s.deck, 'play'))
  assert.deepEqual(bars(), plain)
  assert.ok(meter.hidden)
})

test('the strap holds the dawn answer until the listener gets up, then gives it once', () => {
  const { s, step, music } = listen({ mounted: true })
  Object.assign(s, { seat: { bed: true }, lastCall: [2, 3, 1] })
  music.dawn()
  const read = seconds => {
    let n = 0, lit = false
    for (let i = 0; i < seconds * 20; i++) {
      step()
      if (!lit && s.deck.air?.line) n++
      lit = !!s.deck.air?.line
    }
    return n
  }
  assert.equal(read(4), 0)
  s.seat = null
  assert.equal(read(15), 6)
  assert.equal(read(15), 0)
  assert.ok(!s.deck.answering)
})

test('the desk replay needs a listener and stops when they leave', () => {
  const { s, step, music } = listen()
  Object.assign(s.deck, home, { home: true })
  s.lastCall = [3, 1, 1]
  music.dawn()
  step(2)
  assert.equal(s.deck.shimmer, undefined)
  Object.assign(s, { x: home.x, z: home.z + .7, stairStep: flatStep })
  step(1.21)
  assert.equal(s.deck.shimmer, 0)
  s.x += 10
  step()
  assert.equal(s.deck.shimmer, undefined)
})

test('Explore keeps the normal indicator. Reduced motion gets a brief stationary rim in Story', () => {
  for (const opts of [{ game: 'explore' }, { reduced: true }]) {
    const { s, step } = listen(opts)
    s.dutyLine = { lit: .2 }
    for (let i = 0; i < 3; i++) {
      step()
      assert.equal(s.deck.air.line, 1)
      assert.equal(s.deck.shimmer, opts.reduced ? 0 : undefined)
    }
    step(1.5)
    assert.equal(s.deck.shimmer, undefined)
  }
})
