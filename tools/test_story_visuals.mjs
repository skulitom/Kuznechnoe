import assert from 'node:assert/strict'
import test from 'node:test'
import { bagArt } from '../src/bagArt.js'
import { binKey, collectionPanel } from '../src/collection.js'
import { daySheet } from '../src/daySheet.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { paperLink } from '../src/paperLinks.js'
import { pocket } from '../src/pocket.js'
import { worksSheet } from '../src/quarryShift.js'
import { clues, questBits } from '../src/questTracker.js'
import { reversePage } from '../src/shiftCarbon.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

const load = data => pocket(undefined, () => ({ getItem: () => JSON.stringify(data), setItem() {} }), null)
const icon = () => '<svg/>'
const bin = { x: 1, z: 0, i: 0 }
const s = {
  mode: 'walk', x: 123, z: 10, watch: { day: 2, time: '06:00' }, timeOfDay: 'morning',
  neural: true, overnight: { gear: true, limit: 2 },
}
const data = { neural: true, issued: true, food: { karta: 1, alenka: 2, buratino: 3 }, railway: 3, visited: ['station'] }
const objectives = (bag, block) => daySheet({ ...s, discoveries: questBits(s, bag) }, bag, icon, () => '100 m', [bin], block)

test('overnight previews separate deposited stacks from loose ones and never change the walk', () => {
  const fresh = objectives(load({}), () => assert.fail('no destination yet'))
  assert.doesNotMatch(fresh, /travelMarks|supplyStrip|data-rail/)
  const bag = load(data)
  bag.learn('carry')
  assert.ok(bag.deposit('buratino', binKey(bin), 2, true, true))
  const before = bag.state()
  for (let i = 0; i < 2; i++) {
    const html = objectives(bag, () => 'blocked')
    assert.match(html, /class="travelBlock" role="status">blocked/)
    assert.match(html, /data-rail data-return="station"[^]*?guidePostcard/)
    const sent = html.match(/data-record="sent"[^]*?<\/details>/)[0]
    const loose = html.match(/data-record="loose"[^]*?<\/details>/)[0]
    assert.ok(sent.includes(bagArt({ id: 'buratino' })) && !loose.includes(bagArt({ id: 'buratino' })))
    assert.ok(loose.includes(bagArt({ id: 'alenka' })) && !sent.includes(bagArt({ id: 'alenka' })))
    toggleLanguage()
  }
  assert.deepEqual(bag.state(), before)
})

test('the lid carries only the marks of actual slots, including shared repairs', () => {
  const bag = load(data)
  const draw = limit => collectionPanel(bin, bag, icon, 0, { ...s, overnight: { gear: true, limit } }, true)
  toggleLanguage()
  assert.doesNotMatch(draw(0), /data-mail-clock|many openings|Forecast/i)
  for (let level = 0; level <= 3; level++) {
    const panel = draw(level)
    const row = panel.match(/<span class="slotStamps"[^]*?<\/span>/)[0]
    assert.equal(row.includes('data-mail-clock'), level > 0)
    assert.ok(row.includes(['Parcel', 'Clock', 'Cloud', 'Leaf'].slice(0, level + 1).join(' · ')))
    assert.equal(row.match(/<i>/g).length, level + 1)
    assert.ok(!bag.knows('mail-clock'))
  }
  assert.ok(bag.deposit('buratino', binKey(bin), 2, true, true))
  assert.match(draw(2), /<i class="filled">/)
  bag.nextDay()
  assert.ok(bag.collect('other'))
  assert.match(draw(2), /One bin. Many openings./)
})

test('parcel seals follow pickup and only permit retrieval at eligible lids', () => {
  const bag = load(data)
  bag.recycle(3)
  const panel = (at = bin) => collectionPanel(at, bag, icon, 0, s, true)
  const html = panel()
  const ticks = html.match(/class="returnTicks"[^]*?<\/span>/)[0]
  assert.equal(ticks.match(/<i>/g).length, 5)
  assert.equal(ticks.match(/<i><svg\/>/g).length, 3)
  assert.match(html, /data-pickup="first"/)
  assert.match(html, /data-pickup="night"/)
  assert.ok(bag.deposit('buratino', binKey(bin), 2, true, true))
  assert.doesNotMatch(panel(), /data-ready/)
  assert.match(panel(), /data-reclaim="buratino"/)
  bag.nextDay()
  assert.match(panel(), /data-ready/)
  assert.doesNotMatch(panel(), /data-reclaim="buratino"/)
  assert.match(panel({ x: 2, z: 0, i: 1 }), /data-reclaim="buratino"/)
})

test('evidence links show owned paper art without turning or reading a sheet', () => {
  const bag = load({ claim: { stage: 'return', mark: 'pine' }, learned: ['addressed'] })
  assert.equal(paperLink('fax', bag, icon()), '')
  assert.ok(bag.takePaper('fax'))
  const art = bagArt({ id: 'fax' })
  assert.ok(art && paperLink('fax', bag, icon()).includes(art))
  assert.ok(!bag.paperSeen('fax'))
})

test('practice diagrams wait for the relevant apparatus and are independent of the solution', () => {
  const meter = (bits, weighbill) => worksSheet('meter', bits, { weighbill })
  const demo = html => html.match(/<details class="worksGesture"[^]*?<\/details>/)?.[0]
  const first = demo(meter(clues.dispatch, 1))
  assert.ok(first)
  assert.equal(demo(meter(clues.dispatch | clues.left, 1)), first)
  assert.ok(!demo(meter(clues.dispatch, 2)))
  assert.ok(!demo(reversePage({ tracings: [] })))
  assert.ok(demo(reversePage({ tracings: ['karta'] })))
})
