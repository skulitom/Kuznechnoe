import assert from 'node:assert/strict'
import test from 'node:test'
import { binKey, collectionNote, collectionPanel } from '../src/collection.js'
import { flashAvailable, feederReading, flashStamp, lightReserve } from '../src/feeder.js'
import { relayPanel } from '../src/relay.js'
import { fieldNotes } from '../src/fieldNotes.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { dayPlan, questBits } from '../src/questTracker.js'

const a = { i: 0, x: 1188, z: 115 }, b = { i: 1, x: 1190, z: 116 }
const source = binKey(a), other = binKey(b)
const s = { ...a, mode: 'walk', neural: true, overnight: { limit: 1, gear: true } }
const panel = bag => collectionPanel(a, bag, () => '', 0, s)
const notes = bag => fieldNotes(s, bag, 'light').map(n => n.id)

function file(extra = {}) {
  let data = JSON.stringify({ issued: true, neural: true, food: { alenka: 2, buratino: 2 }, ...extra })
  const storage = { getItem: () => data, setItem(_, text) {
    if (storage.full) throw Error('no room')
    data = text
  } }
  return { storage, load: () => pocket(undefined, () => storage, null) }
}
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('one negative charge travels with a worn light, never with the shared line or loose gear', () => {
  const { load } = file(), peer = file({ issued: false }).load()
  let bag = load()
  assert.ok(!bag.chargeLight(false) && !peer.chargeLight(true))
  assert.ok(!notes(bag).includes('flash-cell'))
  assert.ok(bag.chargeLight(true) && !bag.chargeLight(true))
  assert.ok(notes(bag).includes('flash-cell'))
  assert.ok(!flashAvailable({ ...s, feederOn: true }, bag))
  assert.ok(!flashAvailable(s, peer) && !peer.flashCell)
  assert.doesNotMatch(panel(peer), /value="flash"/)
  assert.ok(peer.chargeLight(true, true))
  bag.nextDay()
  bag = load()
  assert.ok(bag.flashCell && flashAvailable(s, bag))
  assert.ok(!flashAvailable({ ...s, neural: false }, bag))
  assert.ok(!flashAvailable({ ...s, overnight: { gear: false } }, bag))
  assert.equal(collectionNote(s, bag, () => '', () => '6 m', [a, b]), '')
  assert.ok(bag.learn('bin'))
  assert.match(collectionNote(s, bag, () => '', () => '6 m', [a, b]), /№001/)
  assert.ok(bag.clip('light', null))
  assert.ok(!flashAvailable(s, bag) && !bag.flashPost('alenka', source))
  assert.ok(bag.clip('light', 'light') && flashAvailable(s, bag))
  assert.ok(bag.clip('light', null))
  bag.nextDay()
  assert.ok(!load().flashCell && notes(load()).includes('flash-cell'))
  assert.ok(peer.clip('ear', null))
  peer.nextDay()
  assert.ok(!peer.flashCell)
})

test('the meter echoes the mark under a lid. Only a charged night earns a personal observation', () => {
  const first = file(), second = file(), offline = file()
  const worn = first.load(), loose = second.load(), disconnected = offline.load()
  assert.ok(relayPanel().includes(flashStamp()))
  assert.ok(panel(loose).includes(flashStamp()))
  for (const bag of [worn, loose, disconnected]) {
    assert.ok(bag.chargeLight(true))
    assert.deepEqual(notes(bag).filter(id => id.startsWith('flash-')), ['flash-cell'])
  }
  assert.ok(loose.clip('light', null))
  assert.ok(disconnected.clip('ear', null))
  for (const bag of [worn, loose, disconnected]) bag.nextDay()
  const result = f => notes(f.load()).filter(id => id === 'flash-held' || id === 'flash-faded')
  assert.deepEqual(result(first), ['flash-held'])
  assert.deepEqual(result(second), ['flash-faded'])
  assert.deepEqual(result(offline), [])
  assert.ok(first.load().flashCell && !second.load().flashCell)
  const again = second.load()
  assert.ok(again.clip('light', 'light') && again.chargeLight(true))
  assert.ok(again.clip('light', null))
  assert.match(lightReserve(s, again), /штамп исчез|stamp faded/)
  assert.equal(again.portions('alenka'), 0)
  again.buyFood('alenka')
  assert.ok(again.clip('light', 'light') && again.flashPost('alenka', source))
  again.nextDay()
  assert.deepEqual(result(second), ['flash-faded'])
  assert.ok(again.chargeLight(true))
  assert.match(lightReserve(s, again), /вспышку у бака|flash under a lid/)
  again.nextDay()
  assert.deepEqual(result(second).sort(), ['flash-faded', 'flash-held'])
})

test('first pickup, night and a stored flash are distinct. Dispatch still needs a different collection point', () => {
  const { load } = file()
  const bag = load()
  assert.ok(bag.chargeLight(true))
  assert.match(panel(bag), /value="flash">/)
  assert.match(panel(bag), /value="first" checked/)
  assert.ok(bag.deposit('alenka', source, 1, true, true))
  assert.ok(!bag.flashPost('alenka', other, 1))
  assert.doesNotMatch(panel(bag), /data-use-flash/)
  assert.ok(bag.flashCell && !bag.expressUsed)
  assert.ok(bag.flashPost('buratino', source, 1))
  const restored = load()
  assert.ok(!restored.flashCell && restored.expressUsed && !restored.portions('buratino'))
  assert.deepEqual(restored.parcels.map(p => p.ready), [false, true])
  assert.ok(!restored.collect(source, 'buratino') && restored.collect(other, 'buratino'))
  assert.equal(restored.portions('buratino'), 2)
  assert.equal(restored.postmarks.express.source, source)
  assert.ok(!restored.receipt && !restored.freight)
  assert.ok(notes(restored).includes('flash-post'))
  assert.ok(restored.chargeLight(true))
  assert.ok(!restored.flashPost('buratino', other, 1))
  restored.nextDay()
  assert.ok(restored.flashCell && !restored.expressUsed)
  assert.ok(restored.collect(other, 'alenka') && restored.receipt)
})

test('a failed save spends neither stack nor charge, even when a different queued parcel was selected', () => {
  const { load, storage } = file()
  const bag = load()
  storage.full = true
  assert.ok(!bag.chargeLight(true) && !bag.flashCell && !bag.knows('flash-cell'))
  storage.full = false
  assert.ok(bag.chargeLight(true))
  storage.full = true
  assert.ok(!bag.flashPost('alenka', source))
  assert.ok(bag.flashCell && !bag.parcel && !bag.expressUsed && !bag.knows('flash-post'))
  assert.equal(bag.portions('alenka'), 2)
  storage.full = false
  assert.ok(bag.deposit('alenka', source, 1) && bag.deposit('buratino', source, 1))
  assert.match(panel(bag), /data-use-flash="buratino"/)
  storage.full = true
  assert.ok(!bag.flashPost('buratino', other, 1))
  assert.deepEqual(bag.parcels, load().parcels)
  assert.ok(bag.flashCell && !bag.expressUsed && !bag.knows('flash-post'))
  storage.full = false
  assert.ok(bag.flashPost('buratino', other, 1))
  assert.deepEqual(load().parcels.map(p => p.ready), [false, true])
  assert.ok(!bag.flashPost('buratino', other, 1))
  assert.ok(!bag.collect(source, 'buratino') && bag.collect(other, 'buratino'))
  assert.equal(bag.postmarks.express.source, source)
})

test('ordinary power leaves the charge intact. The folded postmark can be followed on a later morning', () => {
  const bag = file().load()
  assert.ok(bag.deposit('alenka', source) && bag.chargeLight(true))
  bag.nextDay()
  assert.ok(bag.collect(other) && bag.learn('post-line'))
  const leads = () => dayPlan(questBits(s, bag), s, bag, Infinity).map(l => l.text[1])
  assert.ok(!leads().includes('Find the meter in the sketch'))
  assert.ok(leads().includes('Try the flash at a bin'))
  assert.ok(bag.deposit('alenka', source) && bag.expedite())
  assert.ok(bag.flashCell && !flashAvailable(s, bag))
  assert.ok(!leads().includes('Try the flash at a bin'))
  assert.ok(bag.collect(other) && bag.flashCell)
})

test('a disconnected meter gives no recipe, and neither Explore nor a stray save field can power the flashlight', () => {
  const { load } = file({ flashCell: true })
  const bag = load()
  assert.ok(!bag.flashCell)
  assert.doesNotMatch(feederReading(s, bag), /switch|wire|garage|record|кноп|провод|гараж|самопис/i)
  assert.ok(bag.chargeLight(true))
  play('explore')
  assert.ok(!load().flashCell && !flashAvailable(s, bag) && !bag.flashPost('alenka', source))
  assert.deepEqual(notes(bag), [])
})
