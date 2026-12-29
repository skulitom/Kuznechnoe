import assert from 'node:assert/strict'
import test from 'node:test'
import { installPageImports } from './pageParts.mjs'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { quickItems } from '../src/items.js'
import { inventoryGrid } from '../src/inventoryGrid.js'
import { toggleLanguage } from '../src/language.js'

const hooks = installPageImports()
const { indexedItems, matchesQuery } = await import('../src/inventoryIndex.js')
hooks.deregister()

test('search reaches buried items and their source without rearranging stacks or reading clues', t => {
  play('tuesday')
  toggleLanguage()
  t.after(() => { play('explore'); toggleLanguage() })
  let writes = 0
  const pack = {
    slots: { mushrooms: '1', rests: '3' }, papers: ['fax', 'summitCopy', 'workOrder'],
    food: { bely: 1, lisichka: 2, 'rest-pepsi': 2, 'rest-buratino': 1, pepsi: 1, okun: 1 },
  }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(pack), setItem: () => writes++ }))
  const s = { food: 'okun', mode: 'walk', planted: [] }
  bag.rememberItem('bely')
  const grid = inventoryGrid(quickItems(s, bag), 20, bag)
  const before = writes
  const rows = indexedItems(grid)
  const ids = q => matchesQuery(rows, q).map(row => row.item.id)
  assert.deepEqual(ids(''), grid.flatMap(i => i ? i.items.map(item => item.id) : []))
  assert.deepEqual(ids(' 1  CHANtEr'), ['lisichka'])
  assert.deepEqual(ids('mushrooms'), ids('1'))
  assert.equal(matchesQuery(rows, 'chanterelle')[0].count, 2)
  assert.equal(matchesQuery(rows, 'chanterelle')[0].slot, 'mushrooms')
  assert.deepEqual(ids('3 pepsi'), ['rest-pepsi'])
  assert.deepEqual(ids('BURATINO empty'), ['rest-buratino'])
  assert.deepEqual(ids('fish'), ['okun'])
  assert.deepEqual(ids('tapes'), [])
  assert.equal(rows.find(r => r.item.id === 'workOrder').slot, 'papers')
  assert.equal(rows.find(r => r.item.id === 'fax').slot, 'fax')
  assert.equal(bag.paperSeen('workOrder', false), false)
  assert.equal(writes, before)
  assert.equal(s.food, 'okun')
  assert.equal(bag.rememberedItem('mushrooms'), 'bely')
})

test('Russian searches accept е for ё, punctuation and either word order', () => {
  const book = { slot: 'a', items: [{ id: 'a', name: 'Тёмно-зелёная тетрадь' }] }
  const rows = indexedItems([null, book])
  assert.deepEqual(matchesQuery(rows, 'ТЕТРАДЬ темно зеленая'), rows)
  assert.deepEqual(matchesQuery(rows, 'ТЁМНО-ЗЕЛЁНАЯ'.normalize('NFD')), rows)
  const pasted = indexedItems([{ slot: 'b', items: [{ id: 'b', name: 'Красный грузовик'.normalize('NFD') }] }])
  assert.deepEqual(matchesQuery(pasted, 'красный'), pasted)
  assert.deepEqual(matchesQuery(rows, 'синяя'), [])
})
