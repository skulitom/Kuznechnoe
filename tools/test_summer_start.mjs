import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { flatStep } from '../src/flatPlan.js'
import { foodIds } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { wornGarment } from '../src/garments.js'
import { hallClothesTarget } from '../src/homeClothes.js'
import { pockets } from '../src/items.js'
import { changeWear, fits, kinds, space } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { resistance } from '../src/resistance.js'
import { spot } from '../src/teaPlan.js'

afterEach(() => play('explore'))

function morning(data, game = 'tuesday', slot = 0) {
  play(game)
  let file = JSON.stringify(data)
  const store = { getItem: () => file, setItem: (_, value) => { file = value } }
  const load = tab => pocket(undefined, () => store, tab ?? null, undefined, () => slot)
  return { bag: load(), load, store }
}
const walk = { mode: 'walk', season: 1, weather: 'clear', timeOfDay: 'daytime', thermal: {} }
const outfit = bag => [bag.hat, wornGarment(bag, 'top'), wornGarment(bag, 'bottom'), bag.wornPair('hands'), bag.wornPair('feet')]
const summer = [null, 'summerTee', 'starterTrousers', null, 'trainers']
const original = ['pompom', 'starterJacket', 'starterTrousers', 'starterGloves', 'starterBoots']

test('the June outfit is comfortable at noon and leaves the full bag and first shortcut available', () => {
  const { bag, load } = morning()
  assert.deepEqual(outfit(bag), summer)
  assert.equal(bag.bareHands, true)
  assert.equal(resistance({ ...walk, hat: bag.hat, top: bag.top, shoes: bag.shoes }).affected, false)
  assert.equal(space(bag), 20)
  assert.deepEqual(kinds(walk, bag), [])
  assert.equal(pockets(walk, bag).find(item => item.id === 'lens').key, undefined)
  assert.equal(bag.itemAt('1'), undefined)
  for (const [place, piece] of [['coat', 'starterJacket'], ['feet', 'starterBoots'], ['hands', 'starterGloves']])
    assert.equal(changeWear(walk, bag, place, piece), false)
  for (const [place, piece] of [['coat', 'summerTee'], ['feet', 'trainers']]) {
    assert.ok(changeWear(walk, bag, place, null))
    assert.equal(pockets(walk, bag).find(item => item.id === piece).key, '1')
    assert.deepEqual(kinds(walk, load()).map(i => i.id), [piece])
    assert.ok(changeWear(walk, bag, place, piece))
  }
  assert.deepEqual(outfit(load()), summer)
})

test('spares are a single personal pickup in the entrance hall and never change worn gear', () => {
  const { bag, load } = morning(undefined, 'tuesday', 1)
  const s = { ...walk, ...spot([1.42, .59]), stairStep: flatStep }
  const target = (pose = {}, angle = 0) => hallClothesTarget({ ...s, ...pose }, bag, () => s.y + 1.77, () => angle)
  assert.equal(target().what, 'original')
  for (const pose of [{ seat: 1 }, { hold: true }, { stairStep: 0 }, spot([1.42, -2])]) assert.equal(target(pose), undefined)
  assert.equal(target({}, Math.PI), undefined)
  const items = ['starterJacket', 'starterGloves', 'starterBoots', 'ushanka']
  assert.deepEqual(bag.hallItems, items)
  assert.ok(fits(s, bag, ...items))
  assert.ok(bag.takeHallKit(target().what))
  assert.equal(target(), undefined)
  assert.equal(bag.takeHallKit('original'), false)
  assert.deepEqual(outfit(load()), summer)
  assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), items.sort())
  for (const [place, piece] of [['coat', 'starterJacket'], ['feet', 'starterBoots'], ['hands', 'starterGloves'], ['head', 'ushanka']])
    assert.ok(changeWear(s, bag, place, piece))
  bag.nextDay()
  assert.deepEqual(outfit(load()), ['ushanka', ...original.slice(1)])
  assert.deepEqual(kinds(s, load()).map(i => i.id).sort(), ['summerTee', 'trainers'])
  assert.equal(load().hallKit, undefined)
})

test('old saves keep their clothes and get the summer pieces at home, Explore stays independent', () => {
  const { bag, load } = morning({})
  assert.deepEqual(outfit(bag), original)
  assert.deepEqual(bag.hallItems, ['summerTee', 'trainers'])
  assert.ok(bag.takeHallKit('summer'))
  assert.deepEqual(outfit(load()), original)
  assert.ok(changeWear(walk, bag, 'coat', 'summerTee'))
  assert.ok(changeWear(walk, bag, 'feet', 'trainers'))
  assert.ok(changeWear(walk, bag, 'hands', null))
  assert.ok(changeWear(walk, bag, 'head', null))
  bag.nextDay()
  assert.deepEqual(outfit(load()), summer)
  const oldTab = morning().load({ getItem: () => '{"wardrobe":["teal"],"outfit":{"top":"teal"},"hat":null,"shoes":"socks"}' })
  assert.deepEqual(outfit(oldTab), [null, 'teal', 'starterTrousers', 'starterGloves', null])
  const explore = morning(undefined, 'explore').bag
  assert.deepEqual(outfit(explore), original)
  assert.equal(explore.hallKit, undefined)
  assert.equal(explore.takeHallKit('summer'), false)
})

test('full pockets and a failed write leave the entire spare outfit on the rack', () => {
  const { bag, store } = morning()
  foodIds.slice(0, 17).forEach(id => bag.buyFood(id))
  assert.equal(fits(walk, bag, ...bag.hallItems), false)
  store.setItem = () => { throw Error('quota') }
  assert.equal(bag.takeHallKit('original'), false)
  assert.equal(bag.hats('pompom'), 0)
  assert.equal(bag.ownsGarment('starterJacket'), false)
  assert.equal(bag.hallKit, 'original')
  assert.deepEqual(outfit(bag), summer)
})

test('borrowed gear expiring at dawn cannot create winter clothes', () => {
  const { bag, load } = morning()
  assert.ok(bag.tryLayer('hands'))
  assert.ok(bag.tryPair('felt'))
  assert.deepEqual(outfit(load()).slice(-2), ['hands', 'felt'])
  bag.nextDay()
  assert.deepEqual(outfit(load()), summer)
  assert.deepEqual(kinds(walk, load()), [])
})
