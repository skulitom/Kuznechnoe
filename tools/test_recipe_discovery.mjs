import assert from 'node:assert/strict'
import test from 'node:test'
import { stairThread, trailStops } from '../src/tishkaCase.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { remainder } from '../src/foodPlan.js'
import { craftAvailable, hiddenRecipe, projectIds, projects } from '../src/craftPlan.js'
import { craftBook, rollView } from '../src/craftBook.js'
import { english, toggleLanguage } from '../src/language.js'
import { element, installPageImports } from './pageParts.mjs'

const carton = remainder('prosto'), bottle = remainder('buratino'), foil = remainder('alenka')
function kit(mode, data = {}) {
  play(mode)
  let record = JSON.stringify(data), writes = 0, blocked = false
  const notices = []
  const store = { getItem: () => record, setItem(_, value) {
    if (blocked) throw Error('Storage full')
    record = value
    writes++
  } }
  const load = () => pocket(undefined, () => store, null, undefined, undefined, ids => notices.push(ids))
  return { bag: load(), load, notices, writes: () => writes, block: value => { blocked = value } }
}

test('full food and borrowed parts give no clues, then the first empty reveals matching builds once', () => {
  const { bag, load, notices } = kit('explore')
  bag.buyFood('buratino')
  bag.borrow('tetrad')
  bag.save()
  assert.equal(bag.state().recipes, undefined)
  assert.deepEqual(notices, [])
  bag.buyFood(bottle)
  assert.deepEqual(notices, [['wraps']])
  assert.equal(bag.knowsRecipe('tracker'), false) // the bottle is only used in the upgrade
  assert.equal(bag.knowsRecipe('light'), false)
  bag.buyFood(carton)
  assert.ok(bag.knowsRecipe('tracker'))
  assert.ok(!notices[1].includes('wraps'))
  assert.ok(bag.craft('wraps', 1, bottle, carton))
  const restored = load()
  assert.ok(restored.knowsRecipe('tracker'))
  restored.buyFood(carton)
  assert.equal(notices.length, 2)
})

test('a fresh book offers leads in both languages and still allows shared flags', t => {
  const { bag } = kit('explore')
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  for (const language of [true, false]) {
    if (english !== language) toggleLanguage()
    const finder = { beacons: () => [{}] }
    const page = craftBook({ mode: 'walk' }, bag, () => '', undefined, undefined, false, finder)
    assert.match(page, /data-read="beacon"/)
    assert.match(page, english ? /Find your first recipe/ : /Как открыть первый рецепт/)
    assert.doesNotMatch(page, /data-project|data-ready-only|data-make/)
  }
})

test('new cards follow pins and the parts roll only lists discovered recipes', () => {
  const { bag, notices } = kit('explore', { crafts: { roll: 1 }, partPins: ['pads'] })
  bag.buyFood(bottle)
  const page = craftBook({ mode: 'walk' }, bag, () => '', undefined, undefined, false, undefined, new Set(notices[0]))
  assert.deepEqual([...page.matchAll(/data-project="(\w+)"/g)].map(match => match[1]), ['pads', 'wraps', 'roll'])
  assert.match(page, /data-project="wraps"[^]*?data-new-recipe/)
  assert.doesNotMatch(rollView(bag, () => ''), /data-pin-project="tracker"/)
})

test('closing Craft directly keeps discoveries from the next walk unread', async t => {
  const hooks = installPageImports()
  globalThis.document = { documentElement: {} }
  globalThis.matchMedia = () => ({ matches: false })
  const { makePhone } = await import('../src/phone.js')
  play('explore')
  const modal = element(), screen = element()
  screen.querySelectorAll = modal.querySelectorAll = () => []
  modal.querySelector = key => key === '.screen' ? screen : null
  function dialog() {
    modal.open = true
    modal.classList.add('phone')
    screen.dataset = {}
  }
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }), null, undefined, undefined,
    ids => phone.learnedRecipes(ids))
  const phone = makePhone({ modal, bag, craft() {}, s: { mode: 'walk', planted: [] }, icon: () => '', dialog })
  function close() {
    modal.open = false
    phone.close()
  }
  t.after(() => {
    close()
    hooks.deregister()
    delete globalThis.document
    delete globalThis.matchMedia
  })
  phone.open('craft')
  close()
  bag.buyFood(bottle)
  phone.open('inventory')
  assert.match(screen.innerHTML, /data-new-recipes>1</)
  phone.open('craft')
  assert.match(screen.innerHTML, /data-new-recipe>/)
  close()
  phone.open('inventory')
  assert.doesNotMatch(screen.innerHTML, /data-new-recipes/)
})

test('a new stick is recorded even without a free number, with no repeated writes', () => {
  const { bag, load, notices, writes } = kit('explore')
  const s = { sticks: 0 }
  bag.bindForage(s)
  const row = ['rockets', 'sparklers', 'berries', 'alenka', 'prosto', 'buratino', 'sgush', 'mishka', 'smetana', 'baikal']
  bag.settle(row, s)
  const before = writes()
  s.sticks++
  for (let i = 0; i < 3; i++) bag.settle([...row, 'sticks'], s)
  assert.equal(bag.slotFor('sticks'), undefined)
  assert.equal(writes(), before + 1)
  assert.deepEqual(notices, [['pole', 'sling', 'bite', 'beacon']])
  assert.equal(load().knowsRecipe('pole'), true)
})

test('existing materials, builds, valid pins and saved finds seed silently, scoped to the current game', () => {
  const { bag, notices } = kit('explore', {
    crafts: { picker: 1, roll: 1 }, partPins: ['pads'], food: { [foil]: 1 },
    recipes: ['laser', 'ledger', 'unknown', 'laser'],
  })
  assert.deepEqual(bag.state().recipes, ['light', 'pouch', 'laser', 'finder', 'pads', 'roll', 'beacon'])
  assert.equal(bag.pinProject('pads', false), true)
  assert.equal(bag.pinProject('tracker', true), false)
  assert.deepEqual(notices, [])
  const saved = kit('tuesday', { received: ['sticks'], provisions: { sticks: 1 } })
  assert.ok(saved.bag.knowsRecipe('creel'))
  assert.deepEqual(saved.notices, [])
})

test('a rejected notebook purchase teaches nothing and real discoveries survive a new morning', () => {
  const { bag, notices, load, block } = kit('tuesday', { currency: 2, roubles: 500 })
  block(true)
  assert.equal(bag.purchaseFood('tetrad', 10), false)
  assert.equal(bag.knowsRecipe('ledger'), false)
  assert.deepEqual(notices, [])
  block(false)
  assert.ok(bag.purchaseFood('tetrad', 10))
  assert.ok(notices[0].includes('ledger'))
  bag.nextDay()
  assert.equal(bag.portions('tetrad'), 0)
  assert.ok(load().knowsRecipe('ledger'))
  assert.equal(notices.length, 1)
})

for (const mode of ['explore', 'tuesday']) {
  test(mode + ' can discover every ordinary tool using either loose component', () => {
    const parts = { tetrad: 'tetrad', carton, bottle, wrapper: foil, cup: remainder('smetana'),
      tin: remainder('sgush'), pack: remainder('kirieshki'), jar: remainder('honey') }
    for (const [kind, part] of Object.entries(parts)) {
      const { bag } = kit(mode)
      bag.buyFood(part)
      const expected = projectIds.filter(id => {
        const { base, material } = projects[id][0]
        return craftAvailable(id) && !hiddenRecipe(id) && (base === kind || material === kind)
      })
      assert.deepEqual(projectIds.filter(bag.knowsRecipe), expected, kind)
    }
  })
}

test('Tishka’s trail teaches a single hidden recipe in both games, even on a return visit', () => {
  const [tin, cup] = ['sgush', 'smetana'].map(remainder)
  for (const mode of ['explore', 'tuesday']) {
    const { bag, load, notices, block } = kit(mode, { tishkaTrail: 8 })
    bag.buyFood(tin)
    bag.buyFood(cup)
    bag.buyFood(bottle)
    assert.equal(bag.tishkaTrail, 0)
    assert.equal(bag.knowsRecipe('signal'), false)
    assert.equal(bag.craft('signal', 1, cup, tin), false)
    assert.doesNotMatch(craftBook({ mode: 'walk' }, bag, () => ''), /data-project="signal"/)
    for (const bits of [0, 8, -1, 1.1, '2', null, undefined]) assert.equal(bag.followTishka(bits), false)
    block(true)
    assert.equal(bag.followTishka(4), false)
    assert.equal(bag.heard.has('Tishka'), false)
    block(false)
    if (mode === 'explore') bag.petCat('Tishka')
    assert.ok(bag.followTishka(4))
    assert.ok(bag.knownCats().some(c => c.name === 'Tishka'))
    assert.equal(bag.heard.has('Tishka'), false, 'examining wool does not take a strip')
    assert.equal(bag.followTishka(4), false)
    assert.equal(bag.answerTishka('wool'), false)
    const shared = load()
    assert.equal(shared.tishkaTrail, 4)
    assert.ok(shared.followTishka(3))
    if (mode === 'tuesday') {
      assert.equal(shared.answerTishka('wool'), false)
      shared.petCat('Tishka')
    }
    assert.equal(shared.answerTishka('bell'), false)
    const line = stairThread(shared)
    if (mode === 'tuesday') {
      assert.ok(!shared.answerTishka('wool'))
      for (const stop of trailStops) assert.ok(line.touch(stop))
    }
    const finish = () => mode === 'tuesday' ? shared.markPoster(line) : shared.answerTishka('wool')
    block(true)
    assert.equal(finish(), false)
    assert.equal(shared.knowsRecipe('signal'), false)
    block(false)
    assert.ok(finish())
    assert.equal(load().answerTishka('wool'), false)
    assert.deepEqual(notices.filter(ids => ids.includes('signal')), [['signal']])
    const solved = load()
    assert.equal(solved.craftGrade('signal'), 0)
    assert.match(craftBook({ mode: 'walk' }, solved, () => ''), /data-make="signal"/)
    assert.ok(solved.craft('signal', 1, cup, tin))
    assert.ok(solved.craft('signal', 2, bottle))
    assert.equal(load().craftGrade('signal'), 2)
    for (const part of [tin, cup, bottle]) assert.equal(solved.portions(part), 0)
  }
})
