import assert from 'node:assert/strict'
import test from 'node:test'
import { toggleLanguage, tr } from '../src/language.js'
import { storyClock } from '../src/storyClock.js'
import { element, installPageImports } from './pageParts.mjs'

const hooks = installPageImports()
const { desktop } = await import('../src/desktop.js')
hooks.deregister()

function atComputer(t, watch) {
  const nodes = []
  globalThis.document = {
    createElement(tag) {
      const node = element()
      node.tag = tag
      node.append = (...parts) => { node.lastChild = parts.at(-1) }
      node.getBoundingClientRect = () => ({ left: 0, top: 0, bottom: 0 })
      if (tag === 'textarea') node.setRangeText = text => { node.value = text }
      nodes.push(node)
      return node
    },
  }
  globalThis.ResizeObserver = class { observe() {} disconnect() {} }
  t.mock.timers.enable({ apis: ['Date', 'setInterval', 'setTimeout'], now: new Date(2026, 10, 7, 19, 45).getTime() })
  const pc = desktop({ watch, hearing: () => false, sound() {}, changed() {}, reduced: true })
  const panel = { clientWidth: 0, append() {} }
  pc.enter(panel)
  t.after(() => pc.exit())
  t.mock.timers.tick(300)
  t.mock.timers.tick(300)
  nodes.find(n => n.className === 'pcTile' && n.lastChild.textContent === tr('Блокнот', 'Notepad')).onclick({ detail: 0 })
  return {
    clock: nodes.find(n => n.tag === 'time'),
    leave: () => pc.exit(),
    resume: () => pc.enter(panel),
    stamp() {
      nodes.find(n => n.textContent === tr('Правка', 'Edit')).onclick()
      nodes.findLast(n => n.textContent === tr('Время и дата', 'Time and date')).onclick()
      return nodes.find(n => n.tag === 'textarea').value
    },
  }
}

test('the study clock and Notepad follow town time, including shared changes and dawn', t => {
  const watch = storyClock({ localStorage: { getItem: () => null } })
  const { clock, stamp } = atComputer(t, watch)
  assert.equal(clock.title, 'Вт, 14 июня')
  assert.equal(clock.textContent, '06:00')
  watch.step(250, false)
  t.mock.timers.tick(250)
  assert.equal(clock.textContent, '11:00')
  watch.receive('2 2699')
  assert.equal(stamp(), 'Вт, 14 июня 23:59')
  t.mock.timers.tick(250)
  assert.equal(clock.textContent, '23:59')
  watch.dawn(false)
  t.mock.timers.tick(250)
  assert.equal(clock.textContent, '06:00')
  assert.equal(stamp(), 'Вт, 14 июня 06:00')
})

test('returning to the computer immediately refreshes a clock that was idle', t => {
  toggleLanguage()
  t.after(toggleLanguage)
  const watch = storyClock({ localStorage: { getItem: () => '4 750' } })
  const { clock, stamp, leave, resume } = atComputer(t, watch)
  assert.equal(clock.textContent, '11:00')
  leave()
  watch.step(300, false)
  t.mock.timers.tick(5000)
  assert.equal(clock.textContent, '11:00')
  resume()
  assert.equal(clock.textContent, '17:00')
  assert.equal(stamp(), 'Tue, 14 Jun 17:00')
})

test('stepping right back in at the desk leaves no second clock running after departure', t => {
  const watch = storyClock({ localStorage: { getItem: () => null } })
  const { clock, leave, resume } = atComputer(t, watch)
  resume()
  watch.step(250, false)
  t.mock.timers.tick(250)
  assert.equal(clock.textContent, '11:00')
  assert.equal(leave(), true)
  assert.equal(leave(), false)
  watch.step(250, false)
  t.mock.timers.tick(250)
  assert.equal(clock.textContent, '11:00')
})

test('Explore keeps local time in the tray and in Notepad', t => {
  toggleLanguage()
  t.after(toggleLanguage)
  const { clock, stamp } = atComputer(t)
  assert.equal(clock.textContent, '19:45')
  assert.equal(clock.title, '7 November 2026')
  assert.equal(stamp(), new Date().toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' }))
})
