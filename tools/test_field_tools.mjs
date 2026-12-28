import assert from 'node:assert/strict'
import test from 'node:test'
import { craftBook } from '../src/craftBook.js'
import { finderDial, finderView, organizerView } from '../src/fieldTools.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair } from '../src/inspectCombine.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'

const icon = shape => {
  assert.ok(shape)
  return '<svg></svg>'
}
const scene = () => ({ mode: 'walk', planted: [], x: 0, z: 0, yaw: 0 })
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

for (const game of ['explore', 'tuesday']) test(game + ' can assemble both tools in Inspect from either ingredient, without story gear', () => {
  play(game)
  const s = scene()
  let saved = JSON.stringify({ food: { tetrad: 12, 'rest-prosto': 1, 'rest-alenka': 1, 'rest-sgush': 2, 'rest-smetana': 1 } })
  const load = () => pocket(undefined, () => ({ getItem: () => saved, setItem: (_, v) => { saved = v } }), null)
  const bag = load(), doIt = { craft: (...args) => bag.craft(...args) }
  const view = () => craftBook(s, bag, icon)
  const choice = (x, y) => combineChoices(s, bag, x, doIt).find(row => row.id === y)
  for (const [name, step, a, b] of [
    ['finder', 1, 'rest-prosto', 'rest-alenka'], ['finder', 2, 'finder', 'rest-sgush'],
    ['organizer', 1, 'tetrad', 'rest-sgush'], ['organizer', 2, 'organizer', 'rest-smetana'],
  ]) {
    assert.ok(view().includes(`data-make="${name}" data-grade="${step}" data-part="${b}" data-base="${a}"`))
    const row = choice(b, a)
    assert.equal(row.project, name)
    if (step === 1) assert.equal(choice(a, b).project, name)
    assert.ok(joinPair(s, bag, b, row, doIt))
    assert.equal(joinPair(s, bag, b, row, doIt), false)
    assert.equal(load().craftGrade(name), step)
    assert.ok(view().includes(`data-read="${name}"`))
  }
  assert.equal(bag.portions('tetrad'), 11)
  assert.deepEqual(bag.rests(), [])
  assert.equal(bag.neural, false)
})

test('the organizer shows missing stacks, keeps both layouts and offers explicit overwrite confirmation', () => {
  toggleLanguage()
  const s = scene(), saved = { crafts: { organizer: 2 }, keySets: { 1: { fish: '9', rests: '3' } } }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
  const view = organizerView(s, bag, icon)
  assert.match(view, /Missing · Fish, Empties/)
  assert.match(view, /data-save-keys="2"/)
  assert.doesNotMatch(view, /data-replace/)
  assert.match(organizerView(s, bag, icon, 1), /data-replace/)
})

test('the finder lists live targets as text, handles an empty walk and escapes player names', () => {
  toggleLanguage()
  const s = scene(), bag = { craftGrade: () => 2 }
  const friend = { name: 'A & <b>B</b>', slot: 1, kind: 'friend', x: 12, z: -5, distance: 13, id: 'f1' }
  const item = { k: 'sticks', slot: 0, kind: 'drop', x: 0, z: 0, distance: 0, count: 3, id: 'f2' }
  const finder = { current: () => friend, slot: () => 0, list: () => [friend, item] }
  const html = finderView(s, bag, icon, finder)
  assert.match(html, /A &amp; &lt;b&gt;B&lt;\/b&gt;/)
  assert.match(html, /data-track="f1" aria-pressed="true"/)
  assert.match(html, /13 m/)
  assert.match(html, /× 3/)
  assert.doesNotMatch(html, /<b>B<\/b>|undefined|NaN/)
  assert.match(finderView(s, bag, icon), /No friends or dropped items/)
})

test('the temporary dial turns relative to the walker, reserves height for the upgrade and disappears on loss', () => {
  toggleLanguage()
  const s = scene(), arrow = { classList: { toggle() {} }, style: {} }, b = {}, span = {}
  const root = { hidden: true, firstElementChild: arrow, querySelector: selector => selector === 'b' ? b : span }
  const dial = finderDial(root, icon)
  const entry = { x: 10, z: 0, y: 18, k: 'cap', distance: 10 }
  dial(s, entry)
  assert.equal(root.hidden, false)
  assert.equal(span.textContent, '10 m')
  assert.equal(arrow.style.transform, 'rotate(1.571rad)')
  s.yaw = -Math.PI / 2
  dial(s, entry, 10)
  assert.equal(arrow.style.transform, 'rotate(0.000rad)')
  assert.equal(span.textContent, '10 m · ↑ 8 m')
  dial(s, entry, 21)
  assert.equal(span.textContent, '10 m · ↓ 3 m')
  dial(s, null)
  assert.equal(root.hidden, true)
})

test('the organizer previews both saved pictures and marks an exhausted choice inside a live stack', () => {
  toggleLanguage()
  const s = scene(), saved = {
    crafts: { organizer: 2 }, food: { bely: 1, lisichka: 1 }, slots: { mushrooms: '1' },
    keySets: { 1: { mushrooms: '1' }, 2: { mushrooms: '1' } },
    keyPicks: { 1: { mushrooms: 'bely' }, 2: { mushrooms: 'lisichka' } },
  }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
  const cards = () => organizerView(s, bag, icon).split('<article class="keySet">').slice(1)
  const [one, two] = cards()
  assert.match(one, /1 · Cep/)
  assert.match(two, /1 · Chanterelle/)
  assert.doesNotMatch(one, /keyChanged/)
  assert.match(two, /class="keyChanged" data-picture="lisichka"/)
  assert.ok(bag.recallKeySet(2))
  assert.doesNotMatch(cards()[1], /keyChanged/)
  bag.eatFood('lisichka')
  const [first, second] = cards()
  assert.doesNotMatch(first, /Missing/)
  assert.match(second, /Missing · Chanterelle/)
  assert.match(second, /class="keyMissing"/)
})
