import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { recipes } from '../src/cookPlan.js'
import { cookPlay, stove } from '../src/cooking.js'
import { craftBook } from '../src/craftBook.js'
import { creelView } from '../src/craftJournal.js'
import { flatDepth, flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { kitchenYield } from '../src/recipeBox.js'
import { halfWidth, stairPoint } from '../src/stairPlan.js'

const icon = () => ''
const bearing = ({ x, z }) => {
  assert.ok(Number.isFinite(x) && Number.isFinite(z))
  return 'north'
}
const at = (x, d) => stairPoint(halfWidth + x, -flatDepth - d)
function setup(crafts = {}, food = {}, initial = {}) {
  if (!english) toggleLanguage()
  let record = JSON.stringify({ crafts, food, ...initial })
  const store = {
    getItem: () => record,
    setItem(_, data) {
      if (store.fail) throw Error('Full')
      record = data
    },
  }
  const load = () => pocket(undefined, () => store, null)
  const bag = load()
  const [x, z] = at(stove[0], -4.6), [tx, tz] = at(...stove)
  const s = { mode: 'walk', stairStep: flatStep, x, z, yaw: Math.atan2(x - tx, z - tz), season: 1 }
  const kitchen = cookPlay({ bag, s, hold: id => { s.food = id } })
  const page = () => craftBook(s, bag, icon, 'cookbook', bearing)
  return { bag, load, store, s, kitchen, page }
}
afterEach(() => {
  if (english) toggleLanguage()
  play('explore')
})

for (const mode of ['explore', 'tuesday']) {
  test(mode + ' · serving counts use the remaining dry portions or whole packs and exclude raw fish', () => {
    play(mode)
    const { page, bag } = setup({ cookbook: 1 }, { slon: 4, tea36: 2, goroshek: 6, pepper: 3, shchuka: 1 })
    assert.equal(kitchenYield(bag, 'goroshek'), 2)
    assert.equal(kitchenYield(bag, 'pepper'), 1)
    assert.equal(kitchenYield(bag, 'slon'), 4)
    assert.equal(page().match(/<article>/g).length, recipes.size)
    assert.match(page(), /Servings · 6/)
    assert.doesNotMatch(page(), /data-dish|cookSource|Pike/)
    assert.equal(bag.markDish('home-tea'), false)
  })

  test(mode + ' · a marked recipe wins over the latest purchase and never spends a substitute', () => {
    play(mode)
    const { s, bag, kitchen, page, load } = setup({ cookbook: 2 }, { slon: 1, ris: 4 })
    assert.equal(kitchen.target().from, 'ris')
    assert.ok(bag.markDish('home-tea'))
    assert.equal(load().markedDish, 'home-tea')
    assert.match(page(), /data-dish="home-tea" aria-pressed="true"/)
    s.food = 'ris'
    assert.equal(kitchen.target().from, 'ris')
    s.food = null
    assert.equal(kitchen.target().from, 'slon')
    assert.deepEqual(kitchen.use(), { started: 'home-tea' })
    assert.equal(bag.portions('slon'), 0)
    assert.ok(bag.markDish('home-rice'))
    assert.equal(kitchen.target(), undefined)
    kitchen.step(6)
    assert.equal(kitchen.use().taken, 'home-tea')
    assert.ok(bag.markDish('home-tea'))
    s.food = null
    assert.deepEqual(kitchen.target(), { dish: 'home-tea', missing: true })
    assert.deepEqual(kitchen.use(), { missing: 'home-tea' })
    assert.equal(s.pot, null)
    assert.equal(bag.portions('ris'), 4)
    bag.buyFood('tea36')
    assert.equal(kitchen.target().from, 'tea36')
    assert.ok(bag.markDish('home-rice'))
    assert.equal(kitchen.target().from, 'ris')
    assert.ok(bag.markDish(null))
    assert.equal(kitchen.target().from, 'tea36')
    assert.equal(load().markedDish, null)
  })
}

test('the shopping notes include shelf prices, real entrances and seasonal mushroom advice in both languages', () => {
  const { page } = setup({ cookbook: 2 })
  assert.match(page(), /Chamomile tea · 78 ₽/)
  assert.match(page(), /Pharmacy at 7 Yubileynaya · north/)
  assert.match(page(), /Pyaterochka · north/)
  assert.match(page(), /Tsentralnaya grocery · north/)
  assert.match(page(), /1 edible mushroom/)
  assert.equal(page().match(/data-dish=/g).length, recipes.size)
  toggleLanguage()
  assert.match(page(), /Аптека на Юбилейной/)
  assert.doesNotMatch(page(), /undefined|NaN|Bookmark/)
})

test('saved preferences respect ownership, malformed data and failed writes', () => {
  const empty = setup({}, {}, { markedDish: 'home-tea', cleatsOff: true }).bag
  assert.equal(empty.cleatsGrade, 0)
  assert.equal(empty.wearCleats(true), false)
  assert.equal(empty.markedDish, null)
  const { bag, load, store } = setup({ cookbook: 2, cleats: 2 }, {}, { markedDish: 'shchuka' })
  assert.equal(bag.markedDish, null)
  assert.ok(!bag.markDish('shchuka'))
  assert.equal(bag.cleatsGrade, 2)
  assert.ok(bag.wearCleats(false))
  assert.equal(load().cleatsGrade, 0)
  assert.ok(bag.markDish('home-tea'))
  store.fail = true
  assert.ok(!bag.markDish('home-rice'))
  assert.ok(!bag.wearCleats(true))
  assert.equal(bag.markedDish, 'home-tea')
  assert.equal(bag.cleatsGrade, 0)
})

test('the creel quotes the selected fish away from the grocery and disables inappropriate sales', () => {
  play('tuesday')
  const { bag } = setup({ creel: 2 }, { shchuka: 1, okun: 1, plotva: 1 })
  const picked = ['shchuka', 'okun', 'plotva']
  const view = (inside, list = picked) => creelView(bag, icon, bearing, inside, list)
  assert.match(view(false), /data-sell-fish="220" disabled/)
  assert.match(view(true), /Mixed order · \+50 ₽/)
  assert.doesNotMatch(view(true), /data-sell-fish="220" disabled/)
  assert.match(view(true, picked.slice(0, 2)), /data-sell-fish="0" disabled/)
  bag.lent.add('shchuka')
  assert.match(view(true), /data-sell-fish="0" disabled/)
})
