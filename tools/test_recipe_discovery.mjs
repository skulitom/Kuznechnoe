import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { remainder } from '../src/foodPlan.js'
import { craftAvailable, projectIds, projects } from '../src/craftPlan.js'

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

test('a new stick is recorded even without a free number, with no repeated writes', () => {
  const { bag, load, notices, writes } = kit('explore')
  const s = { sticks: 0 }
  bag.bindForage(s)
  const row = ['lens', 'light', 'watch', 'alenka', 'prosto', 'buratino', 'sgush', 'mishka', 'smetana', 'baikal']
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
  test(mode + ' can discover every available tool using either loose component', () => {
    const parts = { tetrad: 'tetrad', carton, bottle, wrapper: foil, cup: remainder('smetana'),
      tin: remainder('sgush'), pack: remainder('kirieshki'), jar: remainder('honey') }
    for (const [kind, part] of Object.entries(parts)) {
      const { bag } = kit(mode)
      bag.buyFood(part)
      const expected = projectIds.filter(id => {
        const { base, material } = projects[id][0]
        return craftAvailable(id) && (base === kind || material === kind)
      })
      assert.deepEqual(projectIds.filter(bag.knowsRecipe), expected, kind)
    }
  })
}
