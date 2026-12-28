import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import test from 'node:test'
import { claimStamp } from '../src/claimPaper.js'
import { readerTracks } from '../src/readerTracks.js'
import { play } from '../src/gameMode.js'
import { inspectionView } from '../src/inspectView.js'
import { pocket } from '../src/pocket.js'
import { collectToken } from './tokenFixture.mjs'

registerHooks({ load: (url, from, next) => url.endsWith('.css') ? { format: 'module', shortCircuit: true, source: '' } : next(url, from) })
const { inspectToken } = await import('../src/inspectToken.js')

function element() {
  return {
    style: { removeProperty(key) { delete this[key] } },
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute(key, value) { this[key] = value },
    append(node) { this.child = node; node.parentNode = this },
    replaceChildren() { if (this.child) this.child.parentNode = null; this.child = null },
    remove() { this.removed = true },
  }
}
globalThis.document = { createElement: element }
globalThis.matchMedia = () => ({ matches: false })

function setup(t, reduced, initial = { hasToken: true }) {
  play('tuesday')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let data = JSON.stringify(initial)
  const load = () => pocket(undefined, () => ({ getItem: () => data, setItem(_, row) { data = row } }), null)
  const bag = load(), view = inspectionView(), listeners = new Map()
  const surface = {
    setPointerCapture(id) { this.captured = id },
    hasPointerCapture(id) { return this.captured === id },
    addEventListener: (key, callback) => listeners.set(key, callback),
    removeEventListener: key => listeners.delete(key),
  }
  const area = (left, right) => ({ left, right, top: 40, bottom: 50, width: right - left, height: 10 })
  const catchPart = { ...element(), getBoundingClientRect: () => area(80, 100) }
  const rail = { getBoundingClientRect: () => area(80, 134) }
  const disc = { ...element(), querySelector: q => q === '.tagTrack' ? rail : catchPart }
  const paper = { ...element(), firstElementChild: disc }
  const stage = { querySelector: () => surface, insertAdjacentHTML() { this.lastElementChild = element() } }
  const dock = { prepend(strip) { this.strip = strip } }
  const dialog = { open: true }
  const panel = { closest: () => dialog, querySelector: q => ({ '.inspectPaper': paper, '.inspectStage': stage, '.inspectDock': dock })[q] }
  const api = inspectToken({ panel, bag, equip: bag.installChip, reduced })
  const rotate = () => {
    for (let i = 0; i < 12; i++) view.key('arrowright')
    api.draw(view.state)
  }
  function drag(x, interrupted = false) {
    const send = (type, clientX) => listeners.get(type)({ type, pointerId: 1, isPrimary: true, button: 0, clientX, clientY: 45, stopImmediatePropagation() {} })
    send('pointerdown', 90)
    if (interrupted) surface.captured = undefined
    send('pointermove', x)
    send('pointerup', x)
  }
  api.draw(view.state)
  return { api, bag, rotate, drag, load, listeners, dialog, stage, paper, strip: dock.strip }
}

for (const mark of ['moon', 'pine', 'fish', undefined]) {
  test(`the insert repeats the TV reader's branch beside this player's imprint (${mark ?? 'old ticket'})`, t => {
    const { paper, bag } = setup(t, true, { hasToken: true, claim: { stage: 'sent', mark } })
    const [exterior, reverse] = paper.innerHTML.split('tagSide inside')
    assert.doesNotMatch(exterior, /tagFoil/)
    assert.match(reverse, /tagFoil/)
    assert.equal(reverse.match(/<polyline /g).length, 3)
    readerTracks(points => assert.ok(reverse.includes(`points="${points.join(' ')}"`)))
    for (const die of ['moon', 'pine', 'fish'])
      assert.equal(reverse.includes(claimStamp(die, 78, 168, .28)), die === mark)
    assert.ok(!bag.tokenOpen && !bag.linked)
  })
}

test('the catch only works from behind and requires a second, deliberate input to wear the insert', t => {
  const { api, bag, rotate, strip, load, listeners, dialog, stage } = setup(t, false)
  assert.equal(api.key('arrowright'), false)
  api.key('e')
  assert.equal(bag.tokenOpen, false)
  rotate()
  assert.ok(strip.hidden && !strip.child)
  api.key('e')
  assert.ok(!bag.tokenOpen)
  const press = type => listeners.get(type)({ type, pointerId: 1, button: 0, isPrimary: true,
    clientX: 90, clientY: 45, stopImmediatePropagation() {} })
  press('pointerdown')
  press('pointerup')
  assert.ok(load().tokenOpen)
  api.key('e')
  assert.equal(bag.neural, false)
  t.mock.timers.tick(600)
  const button = strip.child
  assert.ok('data-install-chip' in button)
  rotate()
  button.onclick()
  api.key('e')
  assert.equal(bag.neural, false)
  rotate()
  dialog.open = false
  api.key('e')
  assert.equal(bag.neural, false)
  dialog.open = true
  api.key('e')
  assert.equal(load().neural, true)
  assert.equal(bag.wornTools().ear, 'token')
  t.mock.timers.tick(2500)
  assert.ok(stage.lastElementChild.removed)
  api.dispose()
  assert.equal(listeners.size, 0)
})

test('sliding the catch can be cancelled and opening it never equips on close', t => {
  const { rotate, drag, api, load, strip } = setup(t, true)
  rotate()
  drag(99)
  assert.equal(load().tokenOpen, false)
  drag(124, true)
  assert.equal(load().tokenOpen, false, 'losing the first press cancels the catch')
  drag(124)
  assert.equal(load().tokenOpen, true)
  api.dispose()
  t.mock.timers.tick(3000)
  assert.equal(load().neural, false)
  assert.ok(strip.removed)
})

test('recovering an opened token next morning resumes at the insert with a choice to wear it', t => {
  play('tuesday')
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }), null)
  assert.ok(collectToken(bag))
  bag.nextDay()
  assert.ok(!bag.hasToken && bag.tokenOpen && !bag.linked && bag.takeToken())
  const { api, rotate, strip, load } = setup(t, false, bag.state())
  assert.ok('data-install-chip' in strip.child)
  assert.ok(!load().neural)
  rotate()
  assert.ok(strip.hidden && !strip.child)
  api.key('e')
  assert.ok(!load().neural)
  rotate()
  strip.child.onclick()
  assert.ok(load().neural)
  api.dispose()
})

test('a previously worn token still opens on its stamped face', t => {
  const { api, rotate, strip } = setup(t, true, { linked: true, hasToken: true })
  assert.ok(strip.hidden && !strip.child)
  rotate()
  assert.ok('data-install-chip' in strip.child)
  api.dispose()
})
