import assert from 'node:assert/strict'
import { test } from 'node:test'
import { places } from '../src/places.js'
import { controlActivity, controlSheet } from '../src/controls.js'
import { plugged } from '../src/gamepad.js'
import { toggleLanguage } from '../src/language.js'

const store = new Map([['kuznechnoe.hints.v1', '{"walk":1,"fuse":1}']])
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
})
const { learn, learned } = await import('../src/hints.js')

test('a tip stops once it is learned and is remembered on the next visit', () => {
  assert(learned('walk') && learned('fuse') && !learned('fuse', 2) && !learned('swim'))
  learn('swim')
  learn('fuse')
  assert(learned('swim') && learned('fuse', 2))
  assert.deepEqual(JSON.parse(store.get('kuznechnoe.hints.v1')), { walk: 1, fuse: 2, swim: 1 })
})

test('Things to try follows the visible action before a spare item or a general topic', () => {
  const s = { food: 'udochka', line: { stage: 'ready' } }
  for (const [kind, activity] of Object.entries({
    playground: 'play', sandcastle: 'play', hoop: 'play', bar: 'play',
    cycle: 'roam', rope: 'climb', cast: 'water', fish: 'water', water: 'home',
    flask: 'home', dish: 'home', tape: 'home', hearth: 'wild', leaf: 'wild',
    pal: 'company', cat: 'walk', bandage: 'walk', downhill: 'winter', cleats: 'winter',
  })) assert.equal(controlActivity(s, { kind }, true, true), activity, kind)
  assert.equal(controlActivity({}, { kind: 'strand', what: { act: 'rescue' } }), 'company')
  assert.equal(controlActivity({ climb: true }, { kind: 'leaf' }), 'climb')
  assert.equal(controlActivity({ ride: {} }, { kind: 'cat' }), 'winter')
  assert.equal(controlActivity({ seat: { play: {} } }, { kind: 'pal' }), 'play')
  for (const food of ['truck-blue', 'block-m', 'pail-red', 'myach', 'balloon-blue']) assert.equal(controlActivity({ food }), 'play')
  assert.equal(controlActivity({ seat: { cycle: {} } }, { kind: 'pal' }), 'roam')
  assert.equal(controlActivity({ line: { stage: 'playing' } }, { kind: 'pal' }), 'water')
  assert.equal(controlActivity(s), 'water')
  assert.equal(controlActivity({ food: 'verevka' }), 'climb')
  assert.equal(controlActivity({}, undefined, true, true), 'company')
  assert.equal(controlActivity({}, undefined, false, true), 'walk')
  assert.equal(controlActivity({}), 'roam')
})

test('phones never hear about keys', () => {
  const icon = () => ''
  for (const mode of ['aerial', 'walk']) {
    assert(!controlSheet({ icon, touch: true, mode }).includes('<kbd>'))
    assert(controlSheet({ icon, touch: false, mode }).includes('<kbd>'))
  }
  const plain = controlSheet({ icon, touch: true, mode: 'walk' })
  assert.doesNotMatch(plain, /Shift|Ctrl|\bEsc\b|\b[A-Z] и [A-Z]\b/)
  // The button beside Jump is explained where the stick and Jump are.
  assert(controlSheet({ icon, touch: true, mode: 'walk' }).includes('Присесть'))
  // Place notes are shared by phones and computers. The prompt on the spot names the key.
  for (const place of places)
    for (const note of [place.about, place.aboutRu])
      assert(!/(press|\u043d\u0430\u0436\u043c\u0438\u0442\u0435) [A-Z\u0415]\b|left.click|\u041b\u041a\u041c/i.test(note || ''), place.id)
})

test('both walks distinguish inspection from rocket, paint and cassette actions', t => {
  const sheet = (tale, touch) => controlSheet({ icon: () => '', mode: 'walk', tale, touch })
  for (const tale of [true, false]) {
    assert.match(sheet(tale, false), /<kbd>R<\/kbd><\/dt><dd>осмотреть предмет/)
    assert.match(sheet(tale, false), /<kbd>K<\/kbd><\/dt><dd>[^<]*ракету[^<]*кассету/)
    assert.match(sheet(tale, true), /Осмотреть<\/dt><dd>[^<]*два пальца/)
  }
  toggleLanguage()
  t.after(toggleLanguage)
  for (const tale of [true, false]) {
    assert.match(sheet(tale, false), /<kbd>R<\/kbd><\/dt><dd>inspect what you’re holding/)
    assert.match(sheet(tale, false), /<kbd>K<\/kbd><\/dt><dd>[^<]*rocket[^<]*spray width[^<]*cassette/)
    assert.match(sheet(tale, true), /Inspect<\/dt><dd>[^<]*two fingers/)
    assert.doesNotMatch(sheet(tale, true), /<kbd>/)
  }
})

test('Controls opens with just the current view expanded, other topics within reach', () => {
  for (const touch of [true, false]) {
    for (const [mode, name] of [['aerial', 'Вид сверху'], ['walk', 'Прогулка'], ['map', 'Карта']]) {
      const sheet = controlSheet({ icon: () => '', touch, mode })
      assert.equal(sheet.match(/<details open>/g)?.length, 1)
      assert.equal(sheet.match(/<summary>(.*?)<\/summary>/)?.[1], name)
      for (const topic of ['Вид сверху', 'Карта', 'Прогулка', 'Чем заняться'])
        assert(sheet.includes(`<summary>${topic}</summary>`))
    }
  }
})

test('story controls cover pausing the clock and leave later discoveries to the player', t => {
  const sheet = (tale, mapped, touch = false) => controlSheet({ icon: () => '', touch, mode: 'walk', tale, mapped })
  for (const touch of [true, false]) {
    const first = sheet(true, false, touch)
    assert.match(first, /Цели/)
    assert.match(first, /на паузу/)
    assert.doesNotMatch(first, /полноч|новым утром|минут игры|мусорных баков|чип/)
    assert.doesNotMatch(first, /карт[аеуы]|Вернуть всё на места|Новый год/i)
    if (touch) assert.doesNotMatch(first, /<kbd>/)
    assert.match(sheet(true, true, touch), /со своей картой/)
  }
  toggleLanguage()
  t.after(toggleLanguage)
  const tale = sheet(true, true)
  assert.match(tale, /Objectives in Inventory/)
  assert.match(tale, /Inventory pauses the clock/)
  assert.doesNotMatch(tale, /midnight|new morning|min(utes)? of play/)
  assert.match(tale, /pocket mirror/)
  assert.doesNotMatch(tale, /the chip|by the bins/)
  assert.match(tale, /<kbd>T<\/kbd><\/dt><dd>check your wristwatch/)
  assert.match(tale, /<kbd>U<\/kbd><\/dt><dd>call out to friends/)
  assert.match(tale, /<kbd>O<\/kbd><\/dt><dd>your own video at the TV/)
  assert.doesNotMatch(tale, /out of the substation|Put everything back|pick a starting point|New Year event/)
  const explore = sheet(false, true)
  assert.match(explore, /Radio parts lie about by the bins/)
  assert.match(explore, /Put everything back/)
  assert.match(explore, /New Year event/)
  assert.doesNotMatch(explore, /midnight|Objectives in Inventory/)
})

test('a plugged-in but idle gamepad leaves the bicycle and playground tips on keys', t => {
  const tips = options => {
    const sheet = controlSheet({ icon: () => '', mode: 'walk', touch: false, ...options })
    return [...sheet.matchAll(/<section id="tips-(?:roam|play)"[^>]*>.*?<ul>(.*?)<\/ul>/gs)].map(m => m[1])
  }
  function check() {
    const keys = tips({}), pad = tips({ pad: true, activePad: true })
    assert.equal(keys.length, 2)
    assert.deepEqual(tips({ pad: true, activePad: false }), keys)
    for (const [i, section] of pad.entries()) assert.notEqual(section, keys[i])
  }
  check()
  toggleLanguage()
  t.after(toggleLanguage)
  check()
})

test('a gamepad is explained to whoever has one plugged in', () => {
  const icon = () => '', sheet = pad => controlSheet({ icon, touch: false, mode: 'walk', pad })
  assert(sheet(true).includes('<kbd>LB</kbd>') && sheet(true).includes('<kbd>X</kbd>') && !sheet(false).includes('<kbd>LB</kbd>'))
  const usual = { connected: true, mapping: 'standard' }
  assert(plugged(() => [null, usual]) && !plugged(() => [null, { ...usual, mapping: '' }]) && !plugged(() => []))
})

test('place notes tell about the town, not about how the model was made', () => {
  // Where a wall or a tree comes from belongs in the comments of its plan.
  const making = /снимк|фотограф|панорам|приблизит|примерн|воссозда|реконструкц|модел|вид[уа]? сверху|street view|photo|panorama|satellite|estimate|approximate|reconstruct|\bmodels?\b|view from above/i
  for (const place of places)
    for (const note of [place.about, place.aboutRu])
      assert(!making.test(note || ''), `${place.id}: ${making.exec(note || '')?.[0]}`)
})
