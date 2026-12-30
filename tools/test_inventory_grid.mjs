import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { quickItems } from '../src/items.js'
import { pocket } from '../src/pocket.js'
import { inventoryDrag, inventoryGrid, menuPosition, inspectionTarget, nextCell, sizeCards } from '../src/inventoryGrid.js'
import { gearCells } from '../src/pocketMirror.js'
import { changeWear, space } from '../src/lostPlan.js'

function pack(t, data = {}) {
  play('tuesday')
  t.after(() => play('explore'))
  let row = JSON.stringify({ rockets: 2, sparklers: 3, ...data })
  const storage = () => ({ getItem: () => row, setItem: (_, text) => { row = text } })
  const s = { mode: 'walk', planted: [] }
  const load = () => {
    const bag = pocket(undefined, storage)
    bag.bindForage(s)
    return bag
  }
  const cells = bag => {
    const list = quickItems(s, bag).filter(item => !item.wear).concat(gearCells(s, bag, 0))
    return inventoryGrid(list, space(bag), bag).map(item => item?.slot ?? null)
  }
  return { s, cells, load }
}

test('a stack can be moved off the number row, swapped and bound again across reloads', t => {
  const { cells, load } = pack(t)
  const bag = load()
  assert.equal(cells(bag).length, 20)
  assert.equal(bag.itemAt('1'), 'rockets')
  bag.moveCells(['rockets', 19])
  assert.equal(cells(bag)[19], 'rockets')
  assert.equal(bag.itemAt('1'), undefined)
  const back = load()
  assert.equal(cells(back)[19], 'rockets')
  assert.equal(back.slotFor('rockets'), undefined)
  back.moveCells(['sparklers', 19], ['rockets', 2])
  assert.equal(cells(back)[19], 'sparklers')
  assert.equal(back.itemAt('3'), 'rockets')
  back.assignSlot('sparklers', '3')
  assert.equal(cells(load())[19], 'rockets')
  assert.equal(back.itemAt('3'), 'sparklers')
  assert.equal(back.rockets, 2)
})

test('manual moves never pull a neighbour into the gap in a crowded bag', t => {
  const food = Object.fromEntries(['alenka', 'buratino', 'chips-crab', 'tetrad', 'druzhba', 'myach',
    'udochka', 'pepsi', 'lisichka', 'okun', 'sushki', 'plata'].map(id => [id, 1]))
  const { s, cells, load } = pack(t, { food })
  s.packedHelmet = 1
  const bag = load(), expected = cells(bag)
  assert.ok(expected[13] && !expected[18])
  function move(from, to) {
    bag.moveInGrid(cells(bag), from, to)
    const item = expected[from]
    expected[from] = expected[to]
    expected[to] = item
    assert.deepEqual(cells(bag), expected)
    assert.deepEqual(cells(load()), expected)
  }
  // A helmet in a numbered square is a placement, not a shortcut.
  // Taking it out must still leave that number empty.
  assert.ok(expected.includes('helmet'))
  move(0, expected.indexOf('helmet'))
  move(0, 18)
  move(18, 1)
  move(11, 0)
  move(12, 19)
  move(13, 13)
  const loose = load()
  loose.moveInGrid(cells(loose), 10, 11)
  const after = cells(loose)
  assert.equal(after[10], null)
  assert.equal(after[11], expected[10])
  assert.deepEqual(cells(load()), after)
})

test('spare binoculars keep their numbered cell while the neck pair stays equipped', t => {
  const { cells, load } = pack(t, { lenses: 2 })
  const bag = load()
  assert.equal(bag.wornTools().neck, 'lens')
  assert.equal(cells(bag)[0], 'lens')
  bag.assignSlot('lens', '7')
  assert.equal(cells(load())[6], 'lens')
  assert.equal(cells(load()).filter(id => id === 'lens').length, 1)
})

test('dragging a replacement onto the body leaves both kinds of spare in their own cells', t => {
  for (const [place, worn, next, data] of [
    ['head', 'cap', 'ushanka', { hat: 'cap', hats: { cap: 1, ushanka: 1 } }],
    ['coat', 'starterJacket', 'jacketAmber', { clothes: { starterJacket: 2, jacketAmber: 1 } }],
    ['feet', 'starterBoots', 'trainers', { clothes: { starterBoots: 2, trainers: 1 } }],
    ['neck', 'lens', 'whistle', { lenses: 2, food: { whistle: 1 } }],
  ]) for (const pos of [3, 14]) {
    const { s, cells, load } = pack(t, data)
    const bag = load()
    bag.moveCells([worn, pos], [next, 8])
    assert.equal(cells(bag)[pos], worn)
    assert.ok(changeWear(s, bag, place, next))
    bag.swapEquipmentCells(next, worn, 8)
    const again = load()
    assert.equal(cells(again)[pos], worn, place)
    assert.ok(!cells(again).includes(next))
    assert.ok(changeWear(s, again, place, worn))
    again.swapEquipmentCells(worn, next, pos)
    const final = cells(load())
    assert.equal(final[pos], worn, place)
    assert.equal(final.filter(id => id === next).length, 1)
  }
})

test('stowing the backpack and moving another stack leaves displaced items where they landed', t => {
  const { s, cells, load } = pack(t, { pack: true })
  const bag = load()
  bag.moveCells(['rockets', 10], ['sparklers', 29])
  assert.ok(changeWear(s, bag, 'back', null))
  const before = cells(bag)
  assert.deepEqual(before.slice(10, 13), ['rockets', 'sparklers', null])
  assert.equal(before[0], 'backpack', 'it can be taken in the hand with a number like spare clothes')
  bag.moveInGrid(before, 10, 1)
  const expected = [...before]
  expected[1] = 'rockets'
  expected[10] = null
  assert.deepEqual(cells(bag), expected)
  assert.deepEqual(cells(load()), expected)
})

test('a full loose row keeps its overflow in place when the backpack comes off', t => {
  const ids = ['rockets', 'sparklers', 'alenka', 'babaev', 'vdohnov', 'mishka', 'shapochka', 'belochka', 'karakum', 'korovka', 'klyuchik']
  const food = Object.fromEntries(ids.slice(2).map(id => [id, 1]))
  const { s, cells, load } = pack(t, { pack: true, food })
  const bag = load()
  bag.moveCells(...ids.map((id, i) => [id, i + 10]))
  assert.ok(changeWear(s, bag, 'back', null))
  const before = cells(bag)
  assert.deepEqual(before.slice(0, 3), ['backpack', 'klyuchik', null])
  bag.moveInGrid(before, 10, 2)
  assert.equal(bag.itemAt('1'), 'backpack')
  assert.equal(bag.itemAt('2'), 'klyuchik')
  assert.equal(bag.itemAt('3'), 'rockets')
  assert.deepEqual(cells(load()).slice(0, 3), ['backpack', 'klyuchik', 'rockets'])
  assert.equal(cells(load())[10], null)
})

test('packed equipment occupies the selected cell, can move between rows and leaves no phantom binding', t => {
  const { s, cells, load } = pack(t, { layers: ['coat'], pack: true })
  const bag = load()
  assert.equal(cells(bag).length, 30)
  bag.moveCells(['coat', 27])
  assert.equal(cells(load())[27], 'coat')
  bag.moveCells(['coat', 3])
  assert.equal(cells(bag)[3], 'coat')
  assert.ok(changeWear(s, bag, 'coat', 'coat'))
  assert.ok(!cells(bag).includes('coat'))
  assert.equal(bag.position('coat'), undefined)
  assert.ok(changeWear(s, bag, 'coat', null))
  bag.moveCells(['coat', 3])
  bag.nextDay({ gear: false, limit: 0 })
  const back = load()
  assert.equal(cells(back).length, 20)
  assert.equal(back.position('coat'), undefined)
})

test('both starter pieces stow before a shop visit and survive reload and midnight', t => {
  const { s, cells, load } = pack(t)
  const bag = load()
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.ok(changeWear(s, bag, 'legs', null))
  assert.equal(changeWear(s, bag, 'coat', null), false)
  assert.equal(changeWear(s, bag, 'legs', 'starterJacket'), false)
  bag.moveCells(['starterJacket', 6], ['starterTrousers', 19])
  const saved = load()
  assert.equal(saved.top, 'baseTop')
  assert.equal(saved.bottom, 'baseBottom')
  assert.equal(saved.state().wardrobe, undefined)
  assert.equal(cells(saved)[6], 'starterJacket')
  assert.equal(saved.itemAt('7'), 'starterJacket')
  assert.equal(cells(saved)[19], 'starterTrousers')
  saved.nextDay()
  const again = load()
  assert.ok(changeWear(s, again, 'coat', 'starterJacket'))
  assert.ok(changeWear(s, again, 'legs', 'starterTrousers'))
  assert.equal(load().state().outfit, undefined)
  assert.ok(!cells(load()).some(id => id?.startsWith('starter')))
})

for (const mode of ['tuesday', 'explore']) {
  test(`starter gloves and boots each occupy one persistent pocket in ${mode}`, t => {
    const { s, cells, load } = pack(t)
    play(mode)
    const bag = load()
    assert.equal(changeWear(s, bag, 'hands', 'starterBoots'), false)
    assert.equal(changeWear(s, bag, 'feet', 'starterGloves'), false)
    for (const [place, id, at] of [['feet', 'starterBoots', 19], ['hands', 'starterGloves', 7]]) {
      s.swimming = true
      assert.equal(changeWear(s, bag, place, null), false)
      s.swimming = false
      assert.ok(changeWear(s, bag, place, null))
      assert.equal(changeWear(s, bag, place, null), false)
      bag.moveCells([id, at])
      assert.equal(cells(bag).filter(item => item === id).length, 1)
      assert.equal(bag.slotFor(id), at === 7 ? '8' : undefined)
    }
    const again = load()
    assert.ok(again.bareHands && again.socks)
    if (mode === 'tuesday') again.nextDay()
    const after = load()
    assert.equal(cells(after)[7], 'starterGloves')
    assert.equal(cells(after)[19], 'starterBoots')
    assert.ok(changeWear(s, after, 'hands', 'starterGloves'))
    assert.ok(changeWear(s, after, 'feet', 'starterBoots'))
    const dressed = load()
    assert.ok(!dressed.bareHands && !dressed.socks)
    assert.equal(dressed.state().bareHands, undefined)
    assert.equal(dressed.state().shoes, undefined)
    assert.equal(dressed.position('starterGloves'), undefined)
    assert.equal(dressed.position('starterBoots'), undefined)
    assert.ok(!cells(dressed).some(id => id?.startsWith('starter')))
  })
}

test('unworn clothes keep their quick slot on reload and release it when worn', t => {
  const { s, cells, load } = pack(t, { wardrobe: ['puffer', 'teal', 'jeans'], outfit: { top: 'teal', bottom: 'jeans' } })
  const bag = load()
  assert.ok(changeWear(s, bag, 'legs', null))
  bag.moveCells(['puffer', 19], ['jeans', 5])
  assert.equal(cells(bag)[5], 'jeans')
  assert.equal(bag.itemAt('6'), 'jeans')
  const again = load()
  assert.equal(cells(again)[19], 'puffer')
  assert.equal(cells(again)[5], 'jeans')
  assert.ok(changeWear(s, again, 'coat', 'puffer'))
  assert.ok(changeWear(s, again, 'legs', 'jeans'))
  assert.equal(cells(load())[19], 'teal')
  assert.equal(cells(load())[5], null)
  assert.equal(load().position('puffer'), undefined)
  assert.equal(load().position('jeans'), undefined)
  const swap = load()
  swap.moveCells(['starterJacket', 16])
  assert.ok(changeWear(s, swap, 'coat', 'starterJacket'))
  assert.equal(cells(load())[16], 'puffer')
  assert.ok(!cells(load()).includes('starterJacket'))
})

test('a helmet returned to its peg frees its square and damaged placements do not hide items', t => {
  const { s, cells, load } = pack(t, { layout: { helmet: 6, junk: 3, rockets: -1, sparklers: 1.2, hands: 6 } })
  const bag = load()
  s.packedHelmet = 1
  assert.equal(cells(bag)[6], 'helmet')
  delete s.packedHelmet
  assert.deepEqual(cells(bag).filter(Boolean), ['rockets', 'sparklers'])
  assert.equal(bag.position('helmet'), undefined)
  assert.equal(bag.position('junk'), undefined)
  assert.equal(bag.position('sparklers'), undefined)
})

test('a bag with more lightweight items than squares still renders each item exactly once', () => {
  const extra = Array.from({ length: 24 }, (_, i) => ({ slot: i }))
  const grid = inventoryGrid(extra, 20, { position: () => 18 })
  assert.equal(new Set(grid).size, 24)
  assert.ok(extra.every(item => grid.includes(item)))
})

test('inspection follows the pointed cell, worn equipment or a single row in a stack', () => {
  const entries = [
    { slot: 'mushrooms', id: 'ryzhik', held: true, items: [{ id: 'bely' }, { id: 'ryzhik', held: true }] },
    { slot: 'alenka', id: 'alenka', count: 1 },
    { slot: 'rockets', id: 'rockets', count: 0 },
    { slot: 'sparklers', id: 'sparklers', count: 0, held: true },
  ]
  assert.equal(inspectionTarget(entries, 'mushrooms'), 'ryzhik')
  assert.equal(inspectionTarget(entries, 'mushrooms', null, 'bely'), 'bely')
  assert.equal(inspectionTarget(entries, 'mushrooms', null, 'missing'), undefined)
  assert.equal(inspectionTarget(entries, 'mushrooms', { item: 'alenka' }), 'alenka')
  assert.equal(inspectionTarget(entries, 'mushrooms', { equipped: 'watch' }), 'watch')
  assert.equal(inspectionTarget(entries, 'rockets'), undefined)
  assert.equal(inspectionTarget(entries, 'sparklers'), 'sparklers')
  assert.equal(inspectionTarget([], 'alenka'), undefined)
})

test('actions open on the roomier side of the cell and fit against the screen edges', () => {
  const card = { width: 320, height: 260 }
  const left = { left: 15, right: 50, top: 4, bottom: 34 }
  const right = { left: 699, right: 750, top: 452, bottom: 495 }
  assert.deepEqual(menuPosition(800, 500, card, left), { left: 58, top: 8 })
  assert.deepEqual(menuPosition(800, 500, card, right), { left: 371, top: 232 })
  assert.deepEqual(menuPosition(336, 276, card, left), { left: 8, top: 8 })
  assert.deepEqual(menuPosition(800, 500, card, null), { left: 240, top: 120 })
})

test('keyboard focus brings an action on the next card page into view, even after resizing', () => {
  const events = new Set()
  const nav = { dataset: {}, firstElementChild: {}, lastElementChild: {}, children: [{}, {}] }
  const flow = {
    style: {}, offsetWidth: 294, scrollWidth: 604, ownerDocument: {},
    addEventListener(key, handler) { if (key === 'focusin') events.add(handler) },
    removeEventListener(key, handler) { if (key === 'focusin') events.delete(handler) },
    contains(target) { return !!target },
    getBoundingClientRect() { return { left: 116 + (parseFloat(this.style.translate) || 0) } },
  }
  const card = { firstElementChild: flow, parentNode: { querySelector: () => nav } }
  const measure = () => sizeCards({ querySelectorAll: () => [card] })
  const focus = column => {
    const target = { getBoundingClientRect: () => ({ left: flow.getBoundingClientRect().left + column * (flow.offsetWidth + 16) + 2 }) }
    flow.ownerDocument.activeElement = target
    for (const handle of events) handle({ target })
  }
  measure()
  focus(1)
  assert.equal(flow.style.translate, '-310px')
  flow.offsetWidth = 255
  flow.scrollWidth = 797
  measure()
  assert.equal(events.size, 1)
  assert.equal(flow.style.translate, '-271px')
  focus(2)
  assert.equal(flow.style.translate, '-542px')
  assert.ok(nav.lastElementChild.disabled)
  focus(0)
  assert.equal(flow.style.translate, '0px')
  flow.scrollWidth = 255
  measure()
  assert.equal(events.size, 0)
  assert.equal(flow.style.translate, '')
  assert.ok(nav.hidden)
})

test('plain clicks skip drag hit testing and an unchanged target stays highlighted', t => {
  const highlights = [], drops = []
  let hits = 0
  const target = { classList: { add: tag => highlights.push(tag), remove: tag => highlights.push('-' + tag) } }
  const tile = {
    isConnected: true, closest: () => tile, querySelector() {},
    setPointerCapture(id) { this.captured = id },
    hasPointerCapture(id) { return this.captured === id },
    classList: { add() {}, remove() {} },
  }
  const root = {
    addEventListener(type, listener) { this[type] = listener }, append() {}, contains: () => true, querySelector: () => tile,
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
  }
  globalThis.document = {
    elementFromPoint() { hits++; return { closest: () => target } },
    createElement: () => ({ style: {}, setAttribute() {}, remove() {} }),
  }
  t.after(() => { delete globalThis.document })
  const cancel = inventoryDrag(root, (from, to) => drops.push([from, to]))
  const press = { pointerId: 1, isPrimary: true, target: tile, clientX: 1, clientY: 1 }
  root.onpointerdown(press)
  root.onpointermove({ ...press, clientX: 4 })
  root.onpointerup(press)
  assert.equal(hits, 0)
  root.onpointerdown(press)
  for (let x = 10; x < 20; x++) root.onpointermove({ ...press, clientX: x })
  root.onpointerup({ ...press, clientX: 20 })
  assert.deepEqual(highlights, ['over', '-over'])
  assert.deepEqual(drops, [[tile, target]])
  // Focus or the active input can change before capture ends.
  root.onpointerdown(press)
  root.onpointermove({ ...press, clientX: 18 })
  assert.equal(cancel(), true)
  assert.equal(cancel(), false)
  root.onpointerup({ ...press, clientX: 20 })
  assert.deepEqual(highlights, ['over', '-over', 'over', '-over'])
  assert.equal(drops.length, 1)
  let blocked = 0
  const click = { pointerId: 1, detail: 1, preventDefault() { blocked++ }, stopPropagation() {} }
  root.click(click)
  assert.equal(blocked, 1)
  root.onpointerdown(press)
  root.onpointerup(press)
  root.click(click)
  assert.equal(blocked, 1)
  // Losing the pointer before its first move sends no lostpointercapture.
  // Even moving over the grid again with the mouse up must do nothing.
  const before = hits
  root.onpointerdown(press)
  tile.captured = null
  root.onpointermove({ ...press, clientX: 18 })
  assert.equal(cancel(), false)
  assert.equal(hits, before)
  root.onpointerdown(press)
  root.onpointermove({ ...press, clientX: 18 })
  tile.captured = null
  root.onpointerup({ ...press, clientX: 20 })
  assert.equal(drops.length, 1)
  assert.equal(cancel(), false)
})

test('arrow navigation follows visible positions and skips empty rows without reordering', () => {
  const slots = ['a', null, 'b', null, 'c', ...Array(5).fill(null), null, 'd', null, 'e', null, 'f']
  const go = (id, way) => nextCell(slots, id, way)
  assert.equal(go('a', 'left'), 'a')
  assert.equal(go('a', 'right'), 'b')
  assert.equal(go('b', 'right'), 'c')
  assert.equal(go('a', 'down'), 'd')
  assert.equal(go('b', 'down'), 'd')
  assert.equal(go('c', 'down'), 'e')
  assert.equal(go('e', 'down'), 'f')
  assert.equal(go('f', 'up'), 'd')
  assert.equal(go('c', 'right'), 'd')
  assert.equal(go('a', 'end'), 'f')
  assert.equal(go('e', 'home'), 'a')
  assert.equal(go('f', 'down'), 'f')
  assert.equal(nextCell([], null, 'right'), undefined)
})
