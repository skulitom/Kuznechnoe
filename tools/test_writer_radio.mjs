import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { byBed, radioAt, setSignal } from '../src/observerPlan.js'
import { sameOffer, tappedOffer } from '../src/offers.js'
import { openWriterRadio, radioCaption, writerRadioTarget } from '../src/writerRadio.js'

const drawing = { day: 2, line: [614], strip: 'joined' }
test('look at the transistor from the open side of the bay, after the two halves meet', t => {
  t.after(() => play('explore'))
  const s = { ...byBed(1.03, 26.437, 1.43), mode: 'walk', watch: { day: 3 }, wallChalk: drawing }
  const target = (changes, off = 0) => writerRadioTarget({ ...s, ...changes }, () => s.y + 1.62, () => off)
  play('explore')
  assert.equal(target(), undefined)
  play('tuesday')
  const offer = target()
  assert.equal(offer.at, radioAt)
  const ring = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 16, height: 16 }) }
  assert.ok(sameOffer(tappedOffer(offer, ring, { clientX: 8, clientY: 8 }), target()))
  for (const changes of [{ wallChalk: { ...drawing, strip: 'pair' } }, { watch: { day: 2 } },
    { mode: 'map' }, { seat: {} }, { climb: {} }, { x: s.x + 2 }, byBed(1, s.y, -.5)])
    assert.equal(target(changes), undefined)
  assert.equal(target({}, .4), undefined)
})

test('the set quotes the time on the keys and the earlier time at the other end', () => {
  const was = english
  try {
    for (const en of [false, true]) {
      if (en !== english) toggleLanguage()
      const signal = { time: '13:22' }
      assert.match(radioCaption(undefined, false), /05:59/)
      assert.match(radioCaption(signal, false), /13:22.*06:14/)
      assert.match(radioCaption(signal, true), /05:59.*13:22/)
      assert.match(radioCaption(signal, true), en ? /spoon/ : /Ложку/)
    }
  } finally {
    if (english !== was) toggleLanguage()
  }
})

test('listen before committing, and reject a stale visit even if dawn came with the panel open', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const s = { wallChalk: drawing, watch: { day: 3, time: '12:10' } }
  const bag = {
    get wallChalk() { return s.wallChalk },
    leaveSignal(watch, keys) {
      const result = setSignal(s.wallChalk, watch, keys)
      if (result) s.wallChalk = result
      return !!result
    },
  }
  const button = () => ({
    setAttribute(k, v) { this[k] = v }, getAttribute(k) { return this[k] },
    removeAttribute(k) { delete this[k] }, focus() {},
  })
  const keys = Array.from({ length: 6 }, button), listen = button(), send = button(), note = {}
  const panel = { isConnected: true, querySelectorAll: () => keys, style: { setProperty() {}, removeProperty() {} } }
  const elements = { '.bandBox': panel, '[data-radio-note]': note, '[data-transmit]': send, '[data-listen]': listen }
  const modal = { open: true, setAttribute() {}, querySelector: id => elements[id] }
  let here = true
  const sounds = []
  openWriterRadio({ s, bag, modal, walkDialog(html) {
    assert.equal(html.split('data-band-key').length, 7)
  }, valid: () => here, sound: id => sounds.push(id) })
  assert.ok(send.disabled && listen.disabled)
  for (const i of [0, 2, 5]) keys[i].onclick()
  assert.ok(!send.disabled && !listen.disabled)
  listen.onclick()
  for (let i = 0; i < 6; i++) {
    assert.ok('data-beat' in keys[i])
    t.mock.timers.tick(330)
  }
  assert.deepEqual(sounds, ['plasticTap', 'plasticTap', 'plasticTap', 'knock', 'knock', 'knock'])
  assert.equal(s.wallChalk.signal, undefined)
  here = false
  send.onclick()
  assert.equal(s.wallChalk.signal, undefined)
  here = true
  send.onclick()
  assert.equal(bag.wallChalk.signal.keys, 37)
  assert.match(note.textContent, /12:10/)
  keys[3].onclick()
  listen.onclick()
  s.watch.day++
  t.mock.timers.tick(330)
  assert.equal(listen['aria-pressed'], 'false')
  send.onclick()
  assert.equal(bag.wallChalk.signal.keys, 37)
})
