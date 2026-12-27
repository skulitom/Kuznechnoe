import assert from 'node:assert/strict'
import test, { afterEach } from 'node:test'
import { play, ownKey } from '../src/gameMode.js'
import { garments, topIds, bottomIds } from '../src/garments.js'
import { pocket } from '../src/pocket.js'
import { overnight } from '../src/questTracker.js'

afterEach(() => play('explore'))

function shop(data = {}) {
  play('tuesday')
  const saves = new Map([[ownKey('pocket.v1'), JSON.stringify({ currency: 2, ...data })]])
  const store = { getItem: k => saves.get(k), setItem: (k, v) => saves.set(k, v) }
  return { load: () => pocket(undefined, () => store, null), store }
}

test('the +2 puffer costs four times as much as a sweater and never charges an underfunded wallet', () => {
  const { load } = shop({ neural: true, roubles: 49_995 })
  const bag = load()
  for (const id of ['teal', 'hoodieOrange', 'stripeKnit', 'trousers']) assert.equal(garments[id].price, 12_500)
  assert.equal(garments.jeans.price, 18_750)
  assert.equal(garments.puffer.price, 50_000)
  assert.equal(bag.buyGarment('puffer'), false)
  assert.equal(bag.roubles, 49_995)
  assert.equal(bag.recycle(1, true), 5)
  assert.ok(bag.buyGarment('puffer'))
  assert.equal(load().roubles, 0)
  assert.equal(load().top, 'puffer')
})

test('one receipt pays for a garment, wears it and leaves the other slot alone', () => {
  const { load } = shop({ roubles: garments.jeans.price + garments.teal.price })
  const bag = load()
  assert.equal(bag.buyGarment('jeans'), true)
  assert.equal(bag.buyGarment('jeans'), false)
  assert.equal(bag.buyGarment('puffer'), false)
  assert.equal(bag.roubles, garments.teal.price)
  assert.equal(bag.buyGarment('teal'), true)
  const again = load()
  assert.equal(again.roubles, 0)
  assert.equal(again.top, 'teal')
  assert.equal(again.bottom, 'jeans')
  assert.ok(again.wearGarment('top', null))
  again.nextDay(overnight(0))
  const morning = load()
  assert.equal(morning.top, undefined)
  assert.equal(morning.bottom, 'jeans')
  assert.ok(morning.wearGarment('top', 'teal'))
  assert.equal(load().top, 'teal')
})

test('an unwritable receipt undoes both the change of clothes and the charge', () => {
  const { load, store } = shop({ roubles: garments.teal.price + garments.puffer.price })
  const bag = load()
  assert.ok(bag.buyGarment('teal'))
  const before = bag.state()
  store.setItem = () => { throw Error('full') }
  for (const id of ['puffer', 'trousers']) {
    assert.equal(bag.buyGarment(id), false)
    assert.equal(bag.ownsGarment(id), false)
    assert.deepEqual(bag.state(), before)
  }
  assert.deepEqual(load().state(), before)
})

test('only owned garments in the right slots can be restored or worn', () => {
  const { load } = shop({ roubles: 50, wardrobe: ['teal', 'teal', 'constructor', 'coat'], outfit: { bottom: 'teal', top: 'puffer' } })
  const bag = load()
  assert.deepEqual(bag.state().wardrobe, ['teal'])
  assert.deepEqual(bag.state().outfit, {})
  assert.equal(bag.wearGarment('top', 'puffer'), false)
  assert.equal(bag.wearGarment('bottom', 'teal'), false)
  assert.equal(bag.wearGarment('feet', null), false)
  for (const id of ['__proto__', 'coat', 'constructor', ['jeans']]) assert.equal(bag.buyGarment(id), false)
  assert.ok(bag.tryLayer('coat') && bag.wearGarment('top', 'teal'))
  assert.ok(load().layer('coat'))
  assert.equal(load().roubles, 50)
})

test('Explore has free fittings and a separate wardrobe from each story', () => {
  const { load } = shop({ roubles: garments.teal.price })
  assert.ok(load().buyGarment('teal'))
  play('explore')
  const bag = load()
  for (const id of [...topIds, ...bottomIds]) {
    assert.ok(bag.buyGarment(id))
    assert.equal(load()[garments[id].slot], id)
  }
  assert.equal(load().roubles, 0)
  play('tuesday', '123456abcdef')
  assert.equal(load().ownsGarment('teal'), false)
  play('tuesday')
  assert.deepEqual(load().state().wardrobe, ['teal'])
})
