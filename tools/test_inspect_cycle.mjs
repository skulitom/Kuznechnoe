import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../src/gameMode.js'
import { pocket, slotOf } from '../src/pocket.js'
import { inspectChoice } from '../src/inspectCycle.js'

function inventory(data = {}) {
  let saved = JSON.stringify(data)
  const bag = pocket(undefined, () => ({ getItem: () => saved, setItem: (_, value) => { saved = value } }))
  return { bag, read: () => saved }
}

const startingGear = ['pompom', 'lens', 'starterJacket', 'starterGloves', 'starterTrousers', 'starterBoots', 'light', 'watch']

function checkCycle(s, bag, expected) {
  const total = expected.length
  for (const [i, id] of expected.entries()) {
    assert.deepEqual(inspectChoice(s, bag, id), { id, position: i + 1, total })
    assert.equal(inspectChoice(s, bag, id, 1).id, expected[(i + 1) % total])
    assert.equal(inspectChoice(s, bag, id, -1).id, expected.at(i - 1))
  }
}

test('inspect from any stack member through the whole grid and worn gear without changing the hand or keys', () => {
  const { bag, read } = inventory()
  const s = { food: 'tape-waltz' }
  for (const id of ['tape-rain', 'bely', 'tape-waltz', 'magnitofon', 'tape-eight']) bag.buyFood(id)
  bag.moveCells(['tapes', 3], ['mushrooms', 18], ['magnitofon', 12])
  const before = read()
  checkCycle(s, bag, ['tape-rain', 'tape-waltz', 'tape-eight', 'magnitofon', 'bely', ...startingGear])
  assert.deepEqual(s, { food: 'tape-waltz' })
  assert.equal(bag.itemAt('4'), 'tapes')
  assert.equal(read(), before)
  bag.eatFood('tape-eight')
  assert.equal(inspectChoice(s, bag, 'tape-waltz', 1).id, 'magnitofon')
})

test('all shared cells expand distinct items in place, newest empties first', () => {
  const groups = [
    ['bely', 'lisichka'], ['okun', 'shchuka'], ['plata', 'katushka'],
    ['raketa-iva', 'raketa-buket'], ['rest-pepsi', 'rest-alenka'],
  ]
  const { bag } = inventory()
  for (const id of [...groups.flat(), 'plata', 'rest-alenka']) bag.buyFood(id)
  groups.forEach(([id], i) => bag.moveCells([slotOf(id), 17 - i]))
  checkCycle({ food: 'rest-pepsi' }, bag, ['rest-alenka', 'rest-pepsi', 'raketa-iva', 'raketa-buket',
    'plata', 'katushka', 'okun', 'shchuka', 'bely', 'lisichka', ...startingGear])
  assert.equal(bag.amount('plata'), 2)
})

test('packed gear follows its cell and spare copies, base layers and planted rockets add no extra pages', () => {
  const { bag } = inventory({ lenses: 2, hats: { pompom: 1 }, clips: { watch: null }, outfit: { top: 'baseTop' } })
  bag.moveCells(['watch', 0], ['starterJacket', 5], ['pompom', 9], ['helmet', 11])
  checkCycle({ packedHelmet: 1, planted: [{}] }, bag, ['watch', 'starterJacket', 'pompom', 'lens', 'helmet',
    'starterGloves', 'starterTrousers', 'starterBoots', 'light'])
})

test('story papers, mounted receiver and token are reachable, with no reading or equipping during lookup', t => {
  play('tuesday')
  t.after(() => play('explore'))
  // An old envelope in the save is gone once its token has been taken.
  const { bag, read } = inventory({ papers: ['fax', 'workOrder', 'envelope', 'summitCopy'], hasToken: true,
    pack: true, receiver: true, layers: ['coat'], wearing: ['coat'] })
  bag.borrow('magnitofon')
  const before = read()
  checkCycle({ paper: 'workOrder' }, bag, ['fax', 'summitCopy', 'workOrder', 'token', 'pompom', 'lens', 'coat',
    'starterGloves', 'starterTrousers', 'starterBoots', 'backpack', 'magnitofon', 'light', 'watch'])
  assert.equal(read(), before)
  assert.equal(bag.paperSeen('workOrder'), false)
})
