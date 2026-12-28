import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pieId, squares } from '../src/berryPie.js'
import { cookPlay, serving, stove } from '../src/cooking.js'
import { cookTime } from '../src/cookPlan.js'
import { cookView } from '../src/cookView.js'
import { fileStore } from '../src/desktopFiles.js'
import { cooking } from '../src/dishModel.js'
import { flatStep } from '../src/flatPlan.js'
import { food, foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { printPages } from '../src/homePrint.js'
import { combineChoices, joinPair } from '../src/inspectCombine.js'
import { english, toggleLanguage } from '../src/language.js'
import { pocket } from '../src/pocket.js'
import { foodBonuses, foodRecovery, mealRecovery } from '../src/provisions.js'
import { recipeBox } from '../src/recipeBox.js'
import { spot } from '../src/teaPlan.js'
import { passOn, position, readPosition } from '../src/walkParty.js'
import { installCanvas } from './pageParts.mjs'
installCanvas()

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})
const bites = food(pieId).portions
function visit(start = {}) {
  let record = JSON.stringify(start)
  const store = {
    getItem() { return record },
    setItem(_, data) {
      if (store.fail) throw Error('no space')
      record = data
    },
  }
  function open() {
    const bag = pocket(undefined, () => store, null), at = spot([stove[0], -4.6]), target = spot(serving.pan)
    const s = { ...at, stairStep: flatStep, mode: 'walk', pitch: .4, yaw: Math.atan2(at.x - target.x, at.z - target.z),
      blueberries: 0, jump: 0, eating: Infinity, blowing: Infinity, fling: Infinity, immersion: 0, crouch: 0 }
    bag.bindForage(s)
    const hold = id => {
      s.food = id === 'blueberries' ? undefined : id
      s.finds = id === 'blueberries' ? id : undefined
    }
    const kitchen = cookPlay({ s, bag, hold, fits: () => !s.full })
    const choose = (first, next) => combineChoices(s, bag, first, kitchen).find(o => o.id === next)
    const join = (first, next) => joinPair(s, bag, first, next, kitchen)
    return { s, bag, kitchen, store, hold, open, choose, join, saved: () => JSON.parse(record) }
  }
  return open()
}

test('the paper is an ordinary recipe in either language and never a key', () => {
  for (let i = 0; i < 2; i++) {
    const recipe = fileStore().list().find(f => f.id === 2)
    assert.match(recipe.data, /[Дд]ве горсти|Two handfuls/)
    assert.equal(printPages(recipe.data).length, 1)
    const { s, bag, kitchen, hold } = visit({ food: { muka: 2 } })
    assert.ok(!bag.printout)
    s.blueberries = 8
    hold('muka')
    assert.equal(kitchen.target().dish, 'home-pancakes')
    hold('blueberries')
    assert.equal(kitchen.use().started, pieId)
    assert.equal(bag.portions('muka'), 1)
    assert.equal(s.blueberries, 2)
    assert.equal(s.finds, 'blueberries')
    assert.ok(!kitchen.bake())
    assert.ok(!bag.neural && !bag.hasToken)
    toggleLanguage()
  }
})

for (const [a, b] of [['blueberries', 'muka'], ['muka', 'blueberries']]) {
  test('combine by the cooker starting from ' + a + ', including a late change of plan', () => {
    const { s, bag, kitchen, choose, join, hold } = visit({ food: { muka: 1 } })
    hold(a)
    s.blueberries = 5
    assert.match(choose(a, b).reason, /5\/6/)
    s.blueberries = 6
    const preview = choose(a, b)
    assert.equal(preview.action, 'bake')
    s.stairStep = 0
    assert.ok(!choose(a, b).action && !join(a, preview))
    s.stairStep = flatStep
    s.blueberries--
    assert.ok(!join(a, preview))
    assert.equal(bag.portions('muka'), 1)
    s.blueberries++
    assert.ok(join(a, preview))
    assert.ok(!join(a, preview) && !s.food && !s.finds)
    assert.ok(!s.blueberries && !bag.portions('muka'))
    assert.equal(kitchen.baking(), 'busy')
  })
}

test('every piece can be carried separately. A full pack or interrupted save leaves it on the stove', () => {
  const { s, bag, kitchen, store, open, hold, saved } = visit({ food: { muka: 1 } })
  hold('blueberries')
  s.blueberries = 6
  store.fail = true
  assert.ok(!kitchen.bake())
  assert.equal(bag.portions('muka'), 1)
  assert.equal(s.blueberries, 6)
  assert.ok(!s.pot && !bag.tin.state)
  store.fail = false
  assert.ok(kitchen.bake())
  assert.equal(saved().pie, 'baking')
  const back = open()
  assert.ok(!back.s.pot.ready)
  back.kitchen.step(cookTime.pan)
  assert.equal(saved().pie, squares)
  back.s.full = true
  assert.equal(back.kitchen.use(), 'full')
  back.s.full = false
  store.fail = true
  assert.equal(back.kitchen.use(), 'full')
  assert.equal(back.s.pot.pieces, squares)
  assert.equal(back.bag.tin.state, squares)
  assert.equal(back.bag.portions(pieId), 0)
  store.fail = false
  for (let i = 1; i <= squares; i++) {
    const portion = open()
    assert.deepEqual(portion.kitchen.use(), { taken: pieId })
    assert.equal(portion.bag.portions(pieId), i * bites)
    assert.equal(portion.s.pot?.pieces ?? 0, squares - i)
  }
  assert.ok(!saved().pie && !open().s.pot)
  assert.deepEqual(foodBonuses(pieId), foodBonuses('blueberries'))
  assert.equal(foodRecovery(pieId), mealRecovery)
})

test('a new morning empties an unfinished tin and an ordinary pot', () => {
  for (const pie of [1, 3, 'baking', null]) {
    const { s, bag, kitchen, open } = visit({ pie, food: { muka: 1 } })
    if (!pie) assert.equal(kitchen.use().started, 'home-pancakes')
    assert.ok(s.pot)
    bag.nextDay()
    kitchen.dawn()
    assert.ok(!s.pot && !open().s.pot && !bag.tin.state)
  }
  for (const pie of [0, 5, -1, true, {}, '3', 1.5]) assert.ok(!visit({ pie }).s.pot)
})

test('bookmarking a mixed recipe counts complete batches and refuses a substitute', () => {
  toggleLanguage()
  const { s, bag, kitchen } = visit({ crafts: { cookbook: 2 }, food: { muka: 3, slon: 4 } })
  assert.ok(bag.markDish(pieId))
  const card = () => recipeBox(bag, () => '', () => '').split('data-recipe="home-pie"')[1].split('</details>')[0]
  s.blueberries = 5
  assert.match(card(), /5\/6/)
  assert.match(card(), /under pines/)
  assert.doesNotMatch(card(), /Solnishko/)
  const empty = visit({ crafts: { cookbook: 2 } })
  empty.s.blueberries = 6
  const other = recipeBox(empty.bag, () => '', () => 'north').split('data-recipe="home-pie"')[1].split('</details>')[0]
  assert.match(other, /Solnishko · north/)
  assert.doesNotMatch(other, /under pines/)
  assert.ok(!card().includes('Servings'))
  assert.deepEqual(kitchen.use(), { missing: pieId })
  s.blueberries = 12
  assert.match(card(), /Servings · 8/)
  assert.equal(kitchen.use().started, pieId)
  assert.match(card(), /Servings · 4/)
  assert.equal(bag.portions('slon'), 4)
})

test('a friend sees the remaining pieces on a separate ring, and cannot take them from this kitchen', () => {
  const { s, kitchen } = visit({ pie: 4 }), other = visit()
  const player = { climbing: false, onRoof: false, surface: () => 30, velocity: () => ({ x: 0, z: 0 }) }
  const send = () => position(s, player)
  const scene = new T.Scene(), draw = cookView(scene, false), p = spot(stove, 1.25)
  const eye = new T.Vector3(p.x, p.y, p.z)
  for (let n = 4; n > 0; n--) {
    const packet = JSON.stringify(send())
    const friend = readPosition(passOn(packet))
    assert.deepEqual(friend.pot, { dish: pieId, ready: true, pieces: n })
    assert.ok(!other.kitchen.use() && !other.s.pot)
    draw(null, [friend], eye, 1, 1)
    const shape = cooking(pieId, n).food
    let shows = false
    scene.traverseVisible(m => { if (m.geometry === shape) shows = true })
    assert.ok(shows)
    assert.equal(shape.attributes.position.count, cooking(pieId, 1).food.attributes.position.count * n)
    assert.equal(kitchen.use().taken, pieId)
  }
  assert.ok(!send().pot)
  for (const pieces of [-1, 0, '2', 1.5, 5]) {
    const p = { ...send(), pot: foodIds.indexOf(pieId), pieces, ready: true }
    assert.equal(readPosition(JSON.stringify(p)).pot.pieces, undefined)
  }
})
