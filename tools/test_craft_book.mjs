import assert from 'node:assert/strict'
import test from 'node:test'
import { craftBook } from '../src/craftBook.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { places } from '../src/places.js'
import { pocket } from '../src/pocket.js'

const icon = () => ''
const bearing = ({ x, z }) => {
  assert.ok(Number.isFinite(x) && Number.isFinite(z))
  return 'nearby'
}
const grocery = { 'rest-buratino': 1, 'rest-alenka': 1, 'rest-prosto': 1, 'rest-smetana': 1, tetrad: 1 }
const [x, z] = places.find(p => p.id === 'quarry').walk
const s = { mode: 'walk', x, z, season: 1 }
function kit(game, crafts = {}, food = grocery) {
  play(game)
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ crafts, food }), setItem() {} }), null)
  return (reading, inside = false, walker = s) => craftBook(walker, bag, icon, reading, bearing, inside)
}

test.afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

test('both modes show only relevant tools, exact recipe costs, and no crafting from a map', () => {
  for (const game of ['tuesday', 'explore']) {
    const view = kit(game)
    const page = view()
    assert.equal(page.includes('data-project="ledger"'), game === 'tuesday')
    assert.match(page, /data-make="tracker" data-grade="1" data-part="rest-smetana" data-base="rest-prosto"\s+aria/)
    assert.doesNotMatch(page, /data-read=|undefined/)
    const map = view(undefined, false, { ...s, mode: 'map' })
    assert.ok([...map.matchAll(/<button data-make=[^>]+/g)].every(([tag]) => tag.includes('disabled')))
  }
})

test('field notes grow from three nearby entries to town lore and only the missing gear in season', () => {
  toggleLanguage()
  const short = kit('explore', { guide: 1 })('guide')
  assert.equal(short.match(/<article>/g).length, 3)
  assert.match(short, /Rovnoye quarry.*six seconds/)
  assert.doesNotMatch(short, /the beach hut|undefined/)
  const guide = kit('tuesday', { guide: 2 }, { whistle: 1 })
  for (const lang of ['en', 'ru']) {
    const page = guide('guide')
    assert.ok(page.match(/<article>/g).length >= 30)
    assert.doesNotMatch(page, /undefined|NaN|Whistle|Свисток|Snow disc|Ледянка/)
    assert.match(page, lang === 'en' ? /Backpack/ : /Рюкзак/)
    const winter = guide('guide', false, { ...s, season: 3 })
    assert.equal(winter.match(/Snow disc|Ледянка/g).length, 1)
    toggleLanguage()
  }
})

test('the upgraded ledger shows the refund before arrival and enables it inside the grocer', () => {
  assert.doesNotMatch(kit('tuesday', { ledger: 1 })('ledger'), /data-cash-in/)
  const view = kit('tuesday', { ledger: 2 })
  assert.match(view(), /data-read="ledger"/)
  assert.match(view('ledger'), /data-cash-in="20" disabled/)
  assert.match(view('ledger', true), /data-cash-in="20"\s*>/)
  assert.match(kit('tuesday', { ledger: 2 }, {})('ledger', true), /data-cash-in="0" disabled/)
})

// One discovered tool, both missing ingredients, followed by the actual build.
test('the illustrated recipe shows the current cost and keeps the longer instructions in Details', () => {
  play('explore')
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify({ recipes: ['wraps'] }), setItem() {} }), null)
  const card = () => craftBook(s, bag, icon).match(/<article data-project="wraps"[^]*?<\/article>/)[0]
  const only = card()
  const notes = only.match(/<details>[^]*?<\/details>/)[0]
  assert.equal(only.match(/class="craftPart needed"/g).length, 2)
  assert.equal(only.match(/aria-expanded="false" aria-controls="clue-wraps"/g).length, 2)
  assert.match(only, /data-ingredient="carton"[^>]+data-hint="Допейте молоко/)
  assert.match(only, /id="clue-wraps" aria-live="polite"/)
  assert.equal(notes.match(/class="craftSource"/g).length, 2)
  assert.match(notes, /Допейте молоко/)
  assert.doesNotMatch(only.replace(notes, '').replace(/<[^>]*>/g, ''), /Если руки устанут|Допейте молоко|Накладки с двойной петлёй/)
  assert.match(only, /1 запасной хват/)
  assert.match(only, /data-make="wraps"[^>]*disabled/)

  bag.buyFood('rest-prosto')
  assert.equal(card().match(/class="craftPart supplied"/g).length, 1)
  assert.equal(card().match(/class="craftSource"/g).length, 1)
  bag.buyFood('rest-buratino')
  assert.doesNotMatch(card(), /class="craftSource"|data-ingredient|clue-wraps|data-make="wraps"[^>]*disabled/)
  assert.ok(bag.craft('wraps', 1, 'rest-buratino', 'rest-prosto'))
  assert.match(card(), /2 запасных хвата/)
  assert.match(card(), /class="craftPart supplied"[^]*?class="craftArt"/)
  assert.match(card(), /Пустая пачка/)
  bag.buyFood('rest-kirieshki')
  assert.ok(bag.craft('wraps', 2, 'rest-kirieshki', 'wraps'))
  assert.doesNotMatch(card(), /craftCost|data-make/)
  assert.match(card(), /Готово/)
})
