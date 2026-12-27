import assert from 'node:assert/strict'
import test from 'node:test'
import { english, toggleLanguage } from '../src/language.js'
import { traceStrip } from '../src/observerPlan.js'
import { stripFace, writerFax } from '../src/writerFax.js'

const drawing = { day: 2, line: [1, 258, -1, 16383] }

test('a single torn edge points to the other wall and the two impressions carry the very same stroke', () => {
  const before = english
  try {
    for (const en of [false, true]) {
      if (english !== en) toggleLanguage()
      const print = strip => stripFace({ ...drawing, strip })
      assert.match(print('received'), en ? /blanket/ : /одеялом/)
      assert.match(print('posted'), en ? /spoon/ : /ложки/)
      assert.doesNotMatch(print('received'), /06:01|06:00/)
      assert.doesNotMatch(print('posted'), /05:59|06:00/)
      const pair = print('pair')
      assert.match(pair, /05:59/)
      assert.match(pair, /06:01/)
      assert.match(pair, /data-align-fax/)
      assert.equal(pair.split('M1 0h.01L2 1M255 63h.01').length, 3)
      assert.doesNotMatch(pair, /06:00|06:14|faxCalendar/)
      const whole = print('joined')
      assert.match(whole, /06:00/)
      assert.match(whole, /06:14/)
      assert.match(whole, en ? /home/ : /дома/)
      assert.match(whole, en ? /June 14/ : /14 июня/)
      assert.match(whole, en ? /chipped/ : /скол/)
      assert.doesNotMatch(whole, /data-align-fax/)
    }
  } finally {
    if (english !== before) toggleLanguage()
  }
})

test('opening a wall leaves the strip alone, and only a live aligned pair sounds the answering knock', t => {
  const previous = globalThis.document
  t.after(() => { globalThis.document = previous })
  let slider, attached, valid = true
  const sounds = []
  globalThis.document = { createElement: () => ({
    dataset: {}, isConnected: true, setAttribute() {}, focus() {},
    querySelector(key) {
      if (key === '.faxTear') return { style: { setProperty() {} } }
      if (this.innerHTML.includes('data-align-fax')) {
        slider = { valueAsNumber: 3, isConnected: true, setAttribute() {}, focus() {} }
        return slider
      }
    },
  }) }
  const s = { wallChalk: drawing, watch: { day: 2 } }
  const bag = {
    get wallChalk() { return s.wallChalk },
    traceStrip(day, action) {
      const next = traceStrip(s.wallChalk, day, action)
      if (!next) return false
      s.wallChalk = next
      return true
    },
  }
  function visit(id) {
    attached = undefined
    const frame = { append(...parts) { attached = parts } }
    writerFax({ frame, note: { id }, s, bag, valid: () => valid, sound: name => sounds.push(name) })
    return attached
  }
  assert.equal(visit('count'), undefined)
  s.watch.day++
  assert.equal(visit('knock'), undefined)
  const [a] = visit('reply')
  assert.equal(s.wallChalk.strip, undefined)
  a.onclick()
  assert.equal(s.wallChalk.strip, 'received')
  const [b, paper] = visit('count')
  b.onclick()
  assert.equal(s.wallChalk.strip, 'pair')
  slider.onchange()
  assert.equal(s.wallChalk.strip, 'pair')
  slider.valueAsNumber = 0
  valid = false
  slider.onchange()
  valid = true
  s.watch.day++
  slider.onchange()
  assert.equal(s.wallChalk.strip, 'pair')
  assert.ok(!paper.hidden)
  const [c, reopened] = visit('reply')
  c.onclick()
  slider.valueAsNumber = 0
  slider.oninput()
  slider.onchange()
  assert.equal(s.wallChalk.strip, 'joined')
  assert.match(reopened.innerHTML, /06:14/)
  c.onclick()
  assert.ok(reopened.hidden)
  c.onclick()
  assert.deepEqual(sounds, ['knock'])
})
