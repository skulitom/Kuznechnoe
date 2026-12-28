import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { fieldNotes } from '../src/fieldNotes.js'
import { daySheet } from '../src/daySheet.js'
import { nightNotice } from '../src/collection.js'
import { nightGear } from '../src/wornTools.js'
import { inspectionName } from '../src/pocketMirror.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const s = {
  mode: 'walk', x: 1188, z: 114, watch: { day: 3, time: '06:00' }, timeOfDay: 'morning',
  discoveries: 1, neural: true, overnight: { gear: true, limit: 0 },
}
function walk(data = {}) {
  let json = JSON.stringify({ neural: true, ...data })
  const storage = { getItem: () => json, setItem: (_, value) => { json = value } }
  return () => pocket(undefined, () => storage, null)
}
const notes = bag => fieldNotes(s, bag, 'token').map(n => n.id).filter(id => id.startsWith('carry'))
const sheet = bag => daySheet(s, bag, () => '', () => '100 m', [])
const section = (html, name) => html.match(new RegExp('data-dawn="' + name + '"[^]*?</div>'))?.[0] || ''

test('an empty night with only starter gear proves the token came through and nothing about clothing or mail', () => {
  const load = walk({ issued: true }), bag = load()
  bag.nextDay()
  assert.deepEqual(notes(load()), ['carry'])
  assert.doesNotMatch(sheet(load()), /data-record="morning"|Под списание|На мне/)
  bag.buyFood('alenka')
  assert.equal(nightNotice(s, bag), '')
  bag.learn('bin')
  assert.match(nightNotice(s, bag), /Бак/)
  assert.equal(nightNotice({ ...s, overnight: { gear: false } }, bag), '')
  bag.nextDay()
  assert.deepEqual(notes(load()), ['carry', 'carry-loss'])
  assert.ok(bag.clip('ear', null))
  bag.buyFood('alenka')
  assert.equal(nightNotice(s, bag), '')
  bag.nextDay()
  assert.equal(load().morning, undefined)
  assert.equal(walk({ neural: false, morning: { kept: ['buratino'], lost: 2 } })().morning, undefined)
})

test('a link to the service never tells someone about a lid they have yet to open', () => {
  const bag = walk({ issued: true, food: { buratino: 1 } })()
  bag.nextDay()
  bag.buyFood('alenka')
  assert.match(nightNotice(s, bag), /Карманы/)
  assert.doesNotMatch(nightNotice(s, bag), /бак|посыл/i)
  bag.learn('bin')
  assert.match(nightNotice(s, bag), /Бак/)
  bag.deposit('alenka', 'a')
  assert.equal(nightNotice(s, bag), '')
  bag.buyFood('buratino')
  assert.doesNotMatch(nightNotice(s, bag), /бак|посыл/i)
})

test('a clasp that held at six cannot tell us what happens to a loose map', () => {
  const bag = walk({ food: { karta: 1 } })()
  bag.nextDay()
  assert.deepEqual(notes(bag), ['carry', 'carry-worn'])
  assert.ok(bag.clip('map', null))
  assert.match(nightNotice(s, bag), /застёжки.*шести/)
  assert.doesNotMatch(nightNotice(s, bag), /карман/i)
  toggleLanguage()
  try {
    assert.match(nightNotice(s, bag), /clasps.*six/)
    assert.doesNotMatch(nightNotice(s, bag), /pockets/i)
    bag.nextDay()
    assert.deepEqual(bag.morning.missing, ['karta'])
    bag.buyFood('karta')
    assert.ok(bag.atRisk().includes('karta'))
    assert.match(nightNotice(s, bag), /Pockets have short memories/)
  } finally { toggleLanguage() }
})

test('each clip, layer, pair and the backpack earn a place in the reading only when they really travel', () => {
  for (const equipped of [true, false]) {
    for (const pair of ['studs', 'rubber', 'felt']) {
      const layers = ['coat', 'legs', 'hands']
      const load = walk({ layers, wearing: equipped ? layers : [], pairs: [pair], shoes: equipped ? pair : 'street',
        pack: true, packedBag: !equipped, food: { whistle: 1, karta: 1, pogoda: 1 },
        clips: equipped ? { neck: 'whistle', watch: 'pogoda', map: 'karta' } : { map: null } })
      const bag = load()
      const gear = nightGear.filter(id => !['studs', 'rubber', 'felt'].includes(id) || id === pair)
      const outfit = equipped ? { helmet: 1 } : { packedHelmet: 1 }
      assert.deepEqual(new Set(bag.atRisk(outfit)), new Set(equipped ? [] : gear))
      bag.nextDay(outfit)
      const back = load()
      assert.deepEqual(notes(back), ['carry', equipped ? 'carry-worn' : 'carry-loss'])
      assert.deepEqual(new Set(back.morning[equipped ? 'worn' : 'missing']), new Set(gear))
      assert.equal(back.pack, equipped)
      assert.equal(back.hasPair(pair), equipped)
      for (const id of layers) assert.equal(back.hasLayer(id), equipped)
      for (const id of ['whistle', 'karta', 'pogoda']) assert.equal(!!back.portions(id), equipped)
      for (let i = 0; i < 2; i++) {
        const html = sheet(back)
        for (const id of gear) assert.ok(section(html, equipped ? 'worn' : 'missing').includes(inspectionName(id)), id)
        toggleLanguage()
      }
    }
  }
})

test('an earlier manifest still reflects the moment of transfer after opening a parcel and putting away the map', () => {
  const load = walk({ issued: true, food: { alenka: 2, karta: 1, whistle: 1 } })
  const bag = load()
  assert.ok(bag.deposit('alenka', 'a'))
  bag.nextDay()
  assert.ok(bag.collect('b', 'alenka', true))
  assert.ok(bag.clip('map', null))
  assert.match(nightNotice(s, bag), /застёжки/)
  const html = sheet(load())
  for (const [key, id] of [['worn', 'karta'], ['missing', 'whistle'], ['kept', 'alenka']]) {
    assert.ok(section(html, key).includes(inspectionName(id)))
  }
  bag.nextDay()
  assert.deepEqual(new Set(load().morning.missing), new Set(['karta', 'alenka']))
  assert.ok(!load().morning.worn)
})

test('legacy counts and malformed lists cannot invent, duplicate or print unsafe item names', () => {
  for (const morning of [{ kept: [], lost: 2 }, { lost: 2, missing: ['karta', 'karta', '<bad>'], worn: ['karta', 'light', '<bad>'] }]) {
    const bag = walk({ learned: ['carry'], morning })()
    const html = sheet(bag)
    assert.match(section(html, 'missing'), /только число/)
    assert.doesNotMatch(html, /<bad>/)
    assert.equal(bag.morning.missing, undefined)
  }
})
