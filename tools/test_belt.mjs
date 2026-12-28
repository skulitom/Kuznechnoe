import assert from 'node:assert/strict'
import test from 'node:test'
import { app, newPage, page, Tag } from './smallPage.mjs'
import { pocket } from '../src/pocket.js'

const { makeBelt } = await import('../src/belt.js')

function walk(t, touch = true) {
  newPage()
  const bag = pocket(undefined, () => ({ getItem: () => null, setItem() {} }))
  const s = { mode: 'walk', planted: [] }, picked = []
  const root = new Tag('div'), button = new Tag('button')
  app.append(button, root)
  const belt = makeBelt({ root, s, bag, icon: () => '', touch: () => touch,
    pick: slot => picked.push(slot), chooseStack: slot => picked.push('choose ' + slot), openBag: () => picked.push('inventory') })
  t.after(belt.hide)
  belt.bind(button, () => { s.binoculars = false })
  button.setPointerCapture = id => { button.captured = id }
  button.hasPointerCapture = id => button.captured === id
  const pointer = (type, target = button, pointerId = 1) => {
    page.elementFromPoint = () => target
    button.fire('pointer' + type, { button: 0, pointerId })
    if ((type === 'up' || type === 'cancel') && button.captured === pointerId) button.captured = undefined
  }
  const items = () => root.querySelectorAll('button').map(b => b.dataset.item).filter(Boolean)
  return { belt, s, bag, button, root, picked, pointer, items }
}

test('a tap keeps the bar open, including after a pickup, and another closes it', t => {
  const { button, belt, pointer, picked } = walk(t)
  belt.show()
  for (const open of [true, false]) {
    pointer('down')
    pointer('up')
    button.fire('click', { detail: 1 })
    assert.equal(belt.opened, open)
    assert.equal(button['aria-expanded'], open)
    assert.equal(button.dataset.look, open ? 'close' : 'bag')
  }
  button.fire('click', { detail: 0 })
  assert.ok(belt.opened, 'keyboard activation')
  assert.deepEqual(picked, [])
})

test('opening the shortcut bar gives time to choose, while automatic glimpses still expire', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { belt, pointer, root, button } = walk(t)
  const visible = () => root.classList.contains('show')
  belt.show()
  assert.ok(visible())
  t.mock.timers.tick(2500)
  assert.ok(!visible())

  belt.show()
  pointer('down')
  pointer('up')
  t.mock.timers.tick(30000)
  assert.ok(belt.opened && visible() && button['aria-expanded'])
  pointer('down')
  pointer('up')
  assert.ok(!visible())
  button.fire('click', { detail: 0 })
  t.mock.timers.tick(30000)
  assert.ok(belt.opened && visible())
  belt.show(1500)
  assert.ok(!belt.opened && visible())
  t.mock.timers.tick(1500)
  assert.ok(!visible())
})

test('slide from the backpack and release to choose, even while another finger is moving', t => {
  const { button, root, s, belt, pointer, picked, bag } = walk(t)
  bag.takeRockets(1)
  s.binoculars = true
  pointer('down')
  assert.ok(!s.binoculars && !belt.opened && root.classList.contains('show'))
  assert.ok(root.classList.contains('sliding'))
  const [rocket, inventory] = root.querySelectorAll('button')
  pointer('move', rocket)
  assert.ok(rocket.classList.contains('over'))
  pointer('up', inventory, 2)
  assert.deepEqual(picked, [])
  pointer('up', rocket)
  button.fire('click', { detail: 1 })
  assert.ok(!rocket.classList.contains('over') && !belt.opened)
  assert.ok(!root.classList.contains('sliding'))
  assert.deepEqual(picked, ['rockets'])
  for (const cancel of ['up', 'cancel']) {
    pointer('down')
    pointer(cancel, app)
    assert.ok(!root.classList.contains('sliding'))
    assert.ok(!root.classList.contains('show'))
  }
  pointer('down')
  pointer('up', root.querySelectorAll('button').at(-1))
  assert.deepEqual(picked, ['rockets', 'inventory'])
})

test('losing a backpack press before the first move cannot jam the bar or choose an item', t => {
  for (const after of ['sync', 'move', 'up', 'down']) {
    const { belt, bag, button, root, pointer, picked } = walk(t)
    bag.takeRockets(1)
    pointer('down')
    const rocket = root.querySelectorAll('button')[0]
    button.captured = undefined // capture moved elsewhere before it took effect
    if (after === 'sync') belt.sync()
    else if (after !== 'down') pointer(after, rocket)
    if (after !== 'down') {
      assert.ok(!root.classList.contains('sliding'))
      assert.ok(!root.classList.contains('show'))
    }
    pointer('down', button, 2)
    pointer('up', button, 2)
    assert.ok(belt.opened)
    assert.deepEqual(picked, [])
  }
})

test('equipped tools stay off the belt even on pickup and in hand', t => {
  for (const touch of [true, false]) {
    const { bag, s, belt, items, root } = walk(t, touch)
    bag.useLens()
    bag.buyFood('whistle')
    s.food = 'whistle'
    belt.show(2400, { whistle: 1 })
    assert.deepEqual(items(), [])
    assert.equal(root.classList.contains('show'), touch, 'no empty bar on desktop')
    assert.ok(bag.clip('neck', null))
    belt.show()
    assert.deepEqual(items(), ['whistle'])
    assert.ok(bag.clip('neck', 'whistle'))
    belt.sync()
    assert.deepEqual(items(), [])
  }
})

test('only touch keeps the last unnumbered item handy, without moving any number key', t => {
  for (const touch of [true, false]) {
    const { bag, s, belt, items } = walk(t, touch)
    for (const id of ['alenka', 'buratino', 'steklo', 'chips-crab', 'udochka', 'babaev', 'ledyanka', 'magnitofon', 'tetrad', 'sushki']) bag.buyFood(id)
    belt.show()
    const ten = items()
    assert.equal(ten.length, 10)
    for (const id of ['myach', 'whistle']) {
      bag.buyFood(id)
      s.food = id
      belt.show()
      assert.deepEqual(items(), [...ten, id])
      s.food = null
      belt.hide()
      belt.show()
      assert.deepEqual(items(), touch ? [...ten, id] : ten)
      assert.equal(bag.slotFor(id), undefined)
    }
    bag.eatFood('whistle')
    belt.sync()
    assert.deepEqual(items(), ten)
  }
})

test('tapping or sliding to a mixed slot opens that group without cycling or confusing kinds with quantity', t => {
  const { bag, belt, pointer, picked, root, s } = walk(t)
  bag.buyFood('bely')
  bag.buyFood('lisichka')
  bag.buyFood('lisichka')
  bag.rememberItem('lisichka')
  const tile = () => root.querySelectorAll('button').find(b => b.dataset.slot === 'mushrooms')
  pointer('down')
  const shown = tile()
  assert.equal(shown.dataset.item, 'lisichka')
  assert.equal(shown.querySelector('.slotLayers').textContent, '2')
  assert.equal(shown.querySelector('span').textContent, '2')
  pointer('up', shown)
  assert.deepEqual(picked, ['choose mushrooms'])
  s.food = 'bely'
  belt.show()
  assert.equal(tile().dataset.item, 'bely')
  assert.equal(tile().querySelector('span'), null)
  assert.match(root.querySelector('.beltLead').textContent, /1 \/ 2/)
  root.onclick({ target: tile() })
  assert.deepEqual(picked, ['choose mushrooms', 'choose mushrooms'])
  bag.eatFood('lisichka')
  bag.eatFood('lisichka')
  belt.sync()
  assert.equal(tile().querySelector('.slotLayers'), null)
  root.onclick({ target: tile() })
  assert.equal(picked.at(-1), 'bely')
})

test('receiving a different item in one stack shows its own picture and leaves the hand and ready item alone', t => {
  const { bag, belt, root, s } = walk(t, false)
  for (const id of ['bely', 'lisichka', 'openok']) bag.buyFood(id)
  bag.rememberItem('openok')
  s.food = 'bely'
  belt.show(2400, { lisichka: 1 })
  assert.equal(root.querySelector('button').dataset.item, 'bely')
  assert.equal(root.querySelector('em'), null, 'a chanterelle is not an extra cep')
  const receipt = root.querySelector('.beltPickup')
  assert.match(receipt.textContent, /\+1/)
  assert.match(receipt.textContent, /лисичка|chanterelle/i)
  assert.ok(receipt.querySelector('svg'))
  assert.equal(receipt.querySelector('kbd').textContent, bag.slotFor('mushrooms'))
  assert.equal(bag.rememberedItem('mushrooms'), 'openok')
  belt.sync()
  assert.equal(root.querySelector('.beltPickup'), receipt, 'do not replay feedback on idle frames')
  belt.show(2400, { openok: 1, lisichka: 1, bely: 1 })
  assert.match(root.querySelector('.beltPickup').textContent, /\+2/)
  assert.equal(root.querySelector('em').textContent, '+1')
  belt.show(2400, { bely: 1 })
  assert.equal(root.querySelector('.beltPickup'), null)
  assert.equal(root.querySelector('em').textContent, '+1')
  s.food = null
  belt.show(2400, { lisichka: 1 })
  assert.equal(root.querySelector('button').dataset.item, 'openok')
  assert.ok(root.querySelector('.beltPickup'))
  belt.show()
  assert.equal(root.querySelector('.beltPickup'), null)
})
