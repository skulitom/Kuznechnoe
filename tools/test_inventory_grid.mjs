import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { pockets } from '../src/items.js'
import { pocket } from '../src/pocket.js'
import { inventoryGrid } from '../src/inventoryGrid.js'
import { gearCells } from '../src/pocketMirror.js'
import { changeWear, space } from '../src/lostPlan.js'

function pack(t, data = {}) {
  play('tuesday')
  t.after(() => play('explore'))
  let row = JSON.stringify({ rockets: 2, sparklers: 3, ...data })
  const storage = () => ({ getItem: () => row, setItem: (_, text) => { row = text } })
  const load = () => pocket(undefined, storage)
  const s = { mode: 'walk', planted: [] }
  const cells = bag => {
    const worn = Object.values(bag.wornTools())
    const list = pockets(s, bag).filter(item => !worn.includes(item.id)).concat(gearCells(s, bag, 0))
    return inventoryGrid(list, space(bag), bag).map(item => item?.slot ?? null)
  }
  return { s, cells, load }
}

test('a stack can be moved off the number row, swapped and bound again across reloads', t => {
  const { cells, load } = pack(t)
  const bag = load()
  assert.equal(cells(bag).length, 20)
  assert.equal(bag.itemAt('2'), 'rockets')
  bag.moveCells(['rockets', 19])
  assert.equal(cells(bag)[19], 'rockets')
  assert.equal(bag.itemAt('2'), undefined)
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
