import assert from 'node:assert/strict'
import test from 'node:test'
import { dialId, sockets } from '../src/dialPlan.js'
import { fitIds } from '../src/fitPlan.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair, receiverName } from '../src/inspectCombine.js'
import { pocket } from '../src/pocket.js'
import { deckId, tapeIds } from '../src/tapeList.js'
import { writeDeck } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'

function walk(game = 'tuesday', links = {}) {
  play(game)
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, get dial() { return bag.dial } }
  const hold = id => { s.food = id }
  const music = tapePlay({ s, bag, hold, ...links })
  const combine = {
    music: () => music, hold, fitDial: part => bag.fitDial(part),
    changeTape: tape => music.change(1, tape), fitPart: part => music.refit(part),
    attachReceiver: () => bag.attachReceiver(s.deck.fit), detachReceiver: () => bag.detachReceiver(),
  }
  const choices = id => combineChoices(s, bag, id, combine)
  const pair = (a, b) => choices(a).find(row => row.id === b)
  const join = (a, selected) => joinPair(s, bag, a, selected, combine)
  return { s, bag, music, choices, pair, join, hold }
}

test('the menu distinguishes tapes sharing a slot, lists only possessions and greys out other pairs', () => {
  const { bag, music, choices, pair, join } = walk()
  const [, first, second] = tapeIds
  bag.buyFood(first)
  bag.buyFood(second)
  assert.equal(pair(first, deckId), undefined)
  music.use({ act: 'take' })
  const rows = choices(deckId)
  assert.deepEqual(rows.filter(row => row.action).map(row => row.id).sort(), [first, second].sort())
  assert.ok(rows[0].action && rows[1].action)
  assert.equal(rows.filter(row => row.id === 'watch').length, 1)
  assert.equal(pair(deckId, deckId), undefined)
  assert.ok(pair(first, second).reason)
  assert.equal(join(first, pair(first, second)), false)
  assert.equal(bag.portions(first), 1)
  assert.equal(bag.portions(second), 1)
})

test('an insertion previews the returned tape, changes exactly that tape and cannot be double submitted', () => {
  const { s, bag, music, pair, join, hold } = walk()
  const [old, other, chosen] = tapeIds
  music.use({ act: 'take' })
  bag.buyFood(chosen)
  bag.buyFood(other)
  hold(chosen)
  const preview = pair(chosen, deckId)
  assert.equal(preview.back, old)
  assert.equal(s.deck.tape, 0)
  assert.equal(join(chosen, preview), true)
  assert.equal(join(chosen, preview), false)
  assert.equal(s.deck.tape, 2)
  assert.equal(s.deck.on, true)
  assert.equal(s.food, deckId)
  assert.equal(bag.portions(chosen), 0)
  assert.equal(bag.portions(old), 1)
  assert.equal(bag.portions(other), 1)
  assert.ok(pair(deckId, other).reason)
})

test('receiver fittings respect the game mode and an exchanged part returns to the same bag', () => {
  const [aerial, coil, speaker] = fitIds
  for (const game of ['explore', 'tuesday']) {
    const { s, bag, music, pair, join } = walk(game)
    music.use({ act: 'take' })
    for (const id of fitIds) bag.buyFood(id)
    const before = pair(deckId, speaker)
    assert.equal(!!pair(deckId, aerial).action, game === 'tuesday')
    if (game === 'tuesday') {
      assert.equal(join(aerial, pair(aerial, deckId)), true)
      assert.equal(bag.portions(aerial), 0)
      assert.equal(join(deckId, before), false)
      assert.equal(pair(deckId, speaker).back, aerial)
    }
    assert.equal(join(deckId, pair(deckId, speaker)), true)
    assert.equal(s.deck.fit, 2)
    assert.equal(bag.portions(speaker), 0)
    assert.equal(bag.portions(aerial), 1)
    assert.equal(bag.portions(coil), 1)
  }
})

test('only the next socket fits, and a moved part never spends a different one in its slot', () => {
  const { s, bag, pair, join } = walk()
  const [first, second, last] = sockets
  bag.takeDial()
  for (const id of sockets) bag.buyFood(id)
  const preview = pair(first, dialId)
  assert.equal(preview.action, 'socket')
  assert.ok(pair(second, dialId).reason)
  assert.equal(join(dialId, pair(dialId, last)), false)
  s.mode = 'map'
  assert.equal(join(first, preview), false)
  s.mode = 'walk'
  bag.eatFood(first)
  assert.equal(join(first, preview), false)
  assert.equal(bag.dial, 0)
  assert.equal(bag.portions(second), 1)
  bag.buyFood(first)
  for (const part of sockets) {
    assert.equal(join(dialId, pair(dialId, part)), true)
    assert.equal(bag.portions(part), 0)
  }
  assert.equal(bag.dial, 3)
})

test('a guest waits for the host before paying, and a failed request leaves everything untouched', () => {
  let guest = false, sent = false
  const { s, bag, music, pair, join } = walk('tuesday', { guest: () => guest, ask: () => sent })
  music.use({ act: 'take' })
  guest = true
  const part = fitIds[0]
  bag.buyFood(part)
  const preview = pair(deckId, part)
  assert.equal(join(deckId, preview), false)
  assert.equal(bag.portions(part), 1)
  sent = true
  assert.equal(join(deckId, preview), true)
  assert.equal(join(deckId, preview), false)
  assert.equal(s.deck.fit, null)
  assert.equal(bag.portions(part), 1)
  assert.equal(music.match(writeDeck({ ...s.deck, fit: 0 }, 'fit')), true)
  assert.equal(bag.portions(part), 0)
  assert.equal(s.deck.fit, 0)
})

test('opening the list never assigns a quick key, and a token only appears after it was collected', () => {
  const { bag, pair } = walk()
  bag.buyFood(tapeIds[1])
  assert.equal(bag.slotFor('tapes'), undefined)
  assert.equal(pair(tapeIds[1], 'token'), undefined)
  assert.equal(bag.slotFor('tapes'), undefined)
  for (const [act, value] of [['read'], ['moon', '12,3'], ['copy', '14,4'], ['tune', 2]]) {
    assert.equal(bag.fileClaim(act, value), true)
  }
  assert.equal(bag.takeToken(), true)
  assert.ok(pair(tapeIds[1], 'token').reason)
  bag.studyToken()
  bag.installChip()
  assert.ok(pair(tapeIds[1], 'token').reason)
  assert.equal(bag.slotFor('tapes'), undefined)
})

test('both aerials can be clipped to a worn backpack from either side and unclipped from the other', () => {
  for (const [index, part] of fitIds.entries()) {
    const { s, bag, music, pair, join } = walk()
    music.use({ act: 'take' })
    assert.equal(s.food, deckId)
    assert.equal(pair(deckId, 'backpack'), undefined)
    const plain = receiverName(s, deckId)
    bag.takePack()
    assert.ok(pair(deckId, 'backpack').reason)
    bag.buyFood(part)
    assert.equal(music.refit(part), 'fit')
    music.step(.01)
    assert.equal(pair('backpack', deckId).name, receiverName(s, deckId))
    if (part === 'dinamik') {
      assert.ok(pair('backpack', deckId).reason)
      continue
    }
    assert.notEqual(receiverName(s, deckId), plain)
    const [a, b] = index ? ['backpack', deckId] : [deckId, 'backpack']
    const attach = pair(a, b)
    assert.equal(attach.action, 'attachReceiver')
    assert.equal(join(a, attach), true)
    assert.ok(bag.receiver)
    assert.equal(join(a, attach), false)
    bag.buyFood(tapeIds[1])
    bag.buyFood('dinamik')
    assert.equal(pair(deckId, tapeIds[1]).action, 'insert')
    assert.equal(pair('dinamik', deckId).action, 'refit')
    const detach = pair(b, a)
    assert.equal(detach.action, 'detachReceiver')
    assert.equal(join(b, detach), true)
    assert.ok(!bag.receiver)
    assert.equal(join(b, detach), false)
    assert.equal(bag.portions(deckId), 1)
    assert.equal(bag.pack, true)
    assert.equal(s.deck.fit, index)
  }
})

test('a stowed pack, a new aerial, a busy receiver or a change of carrier invalidates the preview', () => {
  const { s, bag, music, pair, join } = walk()
  music.use({ act: 'take' })
  bag.takePack()
  bag.buyFood('ferrit')
  music.refit('ferrit')
  music.step(.01)
  const preview = pair(deckId, 'backpack')
  assert.equal(preview.action, 'attachReceiver')
  bag.togglePack()
  assert.ok(pair(deckId, 'backpack').reason)
  assert.equal(join(deckId, preview), false)
  bag.togglePack()
  s.deck.swap = .4
  assert.equal(join(deckId, preview), false)
  s.deck.swap = 0
  s.deck.mine = false
  assert.equal(join(deckId, preview), false)
  s.deck.mine = true
  bag.buyFood('katushka')
  music.refit('katushka')
  assert.equal(join(deckId, preview), false)
  const other = pair('backpack', deckId)
  bag.giveBack(deckId)
  assert.equal(join('backpack', other), false)
  assert.ok(!bag.receiver)
  assert.equal(bag.knows('receiver'), false)
})

test('inserting a held cassette leaves the receiver on the strap, the old tape in the bag and hands free', () => {
  const { s, bag, music, pair, join, hold } = walk()
  music.use({ act: 'take' })
  bag.takePack()
  bag.buyFood('ferrit')
  music.refit('ferrit')
  music.step(.01)
  assert.equal(join(deckId, pair(deckId, 'backpack')), true)
  const [old, tape] = tapeIds
  bag.buyFood(tape)
  hold(tape)
  assert.equal(join(tape, pair(tape, deckId)), true)
  assert.equal(s.food, null)
  assert.ok(bag.receiver)
  assert.equal(s.deck.on, true)
  assert.equal(s.deck.tape, 1)
  assert.equal(bag.portions(tape), 0)
  assert.equal(bag.portions(old), 1)
  music.step(2)
  assert.equal(join('backpack', pair('backpack', deckId)), true)
  assert.ok(!bag.receiver)
  assert.equal(s.deck.on, true)
  assert.equal(s.food, null)
})
