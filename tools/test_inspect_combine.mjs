import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'
import { campfirePlay } from '../src/campfire.js'
import { dialId, sockets } from '../src/dialPlan.js'
import { onStick } from '../src/firePlan.js'
import { fitIds } from '../src/fitPlan.js'
import { food, foodIds, roomFor } from '../src/foodPlan.js'
import { play } from '../src/gameMode.js'
import { combineChoices, joinPair, receiverName } from '../src/inspectCombine.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { fitsSkewer, kinds, space } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { deckId, tapeIds } from '../src/tapeList.js'
import { writeDeck } from '../src/tapePlan.js'
import { tapePlay } from '../src/tapePlay.js'
import { watchParts } from '../src/watchPlan.js'

function walk(game = 'tuesday', links = {}) {
  play(game)
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, get dial() { return bag.dial } }
  bag.bindForage(s)
  const hold = id => { s.food = id }
  const music = tapePlay({ s, bag, hold, ...links })
  const fire = campfirePlay({ s, bag, player: { surface: () => 0 }, hold, fits: (_, from) => fitsSkewer(s, bag, from) })
  const combine = {
    skewer: fire.skewer,
    music: () => music, hold, fitDial: part => bag.fitDial(part), fitWatch: part => bag.fitWatch(part),
    changeTape: tape => music.change(1, tape), fitPart: part => music.refit(part),
    attachReceiver: () => bag.attachReceiver(s.deck.fit), detachReceiver: () => bag.detachReceiver(),
  }
  const choices = id => combineChoices(s, bag, id, combine)
  const pair = (a, b) => choices(a).find(row => row.id === b)
  const join = (a, selected) => joinPair(s, bag, a, selected, combine)
  return { s, bag, music, choices, pair, join, hold }
}

test('Combine offers each campfire food from either side of the pair before reaching a fire', () => {
  for (const game of ['tuesday', 'explore']) {
    const { s, bag, choices, pair, join } = walk(game)
    s.sticks = 2
    for (const from of [...Object.keys(onStick), 'muhomor', 'potato', 'alenka']) bag.buyFood(from)
    const rows = choices('sticks')
    const first = rows.slice(0, Object.keys(onStick).length)
    assert.deepEqual(new Set(first.map(row => row.id)), new Set(Object.keys(onStick)))
    for (const row of first) {
      const other = pair(row.id, 'sticks')
      assert.equal(row.action, 'skewer')
      assert.equal(row.result, other.result)
      assert.ok(food(onStick[row.id]).name.includes(row.result))
    }
    for (const id of ['muhomor', 'potato', 'alenka']) assert.ok(pair('sticks', id).reason)
    const chosen = pair('osinovik', 'sticks')
    assert.ok(join('osinovik', chosen))
    assert.equal(s.food, 'fire-mushroom')
    assert.equal(bag.portions('osinovik'), 0)
    assert.equal(bag.portions('maslenok'), 1)
    assert.equal(join('osinovik', chosen), false)
    assert.ok(pair('sticks', 'maslenok').reason)
    assert.ok(join('sticks', pair('sticks', 'sosiski')))
    assert.equal(s.food, 'fire-sausage')
    assert.equal(s.sticks, 0)
    assert.equal(pair('maslenok', 'sticks'), undefined)
  }
})

test('a changed pairing never uses a different mushroom or spends a missing stick', () => {
  const { s, bag, pair, join } = walk()
  s.sticks = 1
  bag.buyFood('maslenok')
  bag.buyFood('osinovik')
  const selected = pair('sticks', 'maslenok')
  s.mode = 'map'
  assert.equal(join('sticks', selected), false)
  s.mode = 'walk'
  s.sticks = 0
  assert.equal(join('sticks', selected), false)
  s.sticks = 1
  bag.eatFood('maslenok')
  assert.equal(join('sticks', selected), false)
  assert.deepEqual([s.sticks, bag.portions('osinovik'), bag.portions('fire-mushroom')], [1, 1, 0])
})

test('a full inventory counts the slot actually freed by skewering', () => {
  const { s, bag, pair, join } = walk()
  s.sticks = 2
  bag.buyFood('maslenok')
  const chosen = pair('sticks', 'maslenok')
  for (const id of foodIds.slice(0, space(bag) - 2)) bag.buyFood(id)
  assert.equal(kinds(s, bag).length, space(bag))
  assert.ok(pair('sticks', 'maslenok').action)
  bag.buyFood('osinovik')
  assert.ok(pair('sticks', 'maslenok').reason, 'the other mushroom still occupies the slot')
  assert.equal(join('sticks', chosen), false)
  s.sticks = 1
  assert.ok(join('sticks', chosen), 'the last stick frees a slot')
  assert.equal(kinds(s, bag).length, space(bag))
  const other = walk()
  other.s.sticks = 1
  other.bag.buyFood('sosiski')
  other.bag.buyFood('maslenok', roomFor - 1)
  assert.ok(other.pair('sticks', 'sosiski').reason, 'an opened packet would exceed the food limit')
  assert.ok(other.pair('sticks', 'maslenok').action)
})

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

test('ordinary spare parts give no hints in Explore or before noticing a repeated date', () => {
  for (const game of ['explore', 'tuesday']) {
    const { bag, pair, join } = walk(game)
    if (game === 'tuesday') bag.observeDate(1)
    const other = sockets[0]
    bag.buyFood(other)
    for (const id of watchParts) {
      bag.buyFood(id)
      const row = pair('watch', id)
      assert.equal(row.reason, pair('watch', other).reason)
      assert.equal(row.result, undefined)
      assert.equal(pair(id, 'watch').action, undefined)
      assert.equal(join('watch', row), false)
      assert.equal(bag.portions(id), 1)
    }
  }
})

test('only the part from an observed packet points to the date, from either end of the pair', () => {
  const { s, bag, pair, choices, join } = walk()
  const [first, second] = watchParts
  s.watch = { day: 3 }
  bag.buyFood(second)
  assert.ok(bag.takeThread(first, 3))
  const plain = pair('watch', second), clue = pair('watch', first)
  assert.equal(plain.trace, undefined)
  assert.ok(clue.trace && clue.reason && !clue.action)
  assert.equal(choices('watch')[0].id, first)
  assert.equal(pair(first, 'watch').trace, clue.trace)
  assert.equal(join('watch', clue), false)
  assert.equal(bag.portions(first), 1)
  bag.observeDate(3)
  assert.notEqual(pair(first, 'watch').reason, clue.reason)
  s.watch.day++
  assert.equal(pair(first, 'watch').reason, clue.reason)
  assert.ok(bag.observeDate(4))
  assert.equal(pair('watch', first).action, 'fitWatch')
  assert.equal(pair('watch', first).trace, undefined)
})

test('the watch bezel reveals only uncovered contacts, in the same positions as the fittings', () => {
  installCanvas()
  for (const [game, threadMask, watchGrade, visible] of [
    ['explore', 3, 0, 0], ['tuesday', 4, 0, 0], ['tuesday', 1, 0, 1], ['tuesday', 2, 0, 2],
    ['tuesday', 3, 0, 3], ['tuesday', 3, 1, 2], ['tuesday', 3, 2, 0],
  ]) {
    play(game)
    const s = { watch: { time: '09:20', day: 3 } }
    const snap = inspectSnapshot(s, { threadMask, watchGrade, noticedRepeat: watchGrade > 0 }, 'watch')
    const { root, dispose } = inspectModel(structuredClone(snap))
    const contacts = root.getObjectByName('watchContacts')
    assert.equal(!!contacts, !!visible)
    if (contacts) {
      for (const [bit, x, y] of [[1, -28, -25], [1, 2, -25], [2, 0, 25], [2, 4, 25]]) {
        const p = contacts.localToWorld(new Vector3((x + 1) / 1000, y / 1000, 1))
        const hit = new Raycaster(p, new Vector3(0, 0, -1)).intersectObject(root)[0]
        assert.equal(hit.object === contacts, !!(visible & bit))
      }
    }
    dispose()
  }
})

test('watch fittings require the worn watch, in order, and recheck the exact part on confirmation', () => {
  const { bag, pair, join, s } = walk()
  const [first, second] = watchParts
  bag.observeDate(1)
  bag.observeDate(2)
  for (const id of watchParts) bag.buyFood(id)
  assert.ok(pair('watch', second).reason)
  const preview = pair(first, 'watch')
  assert.equal(preview.action, 'fitWatch')
  bag.clip('watch', null)
  assert.ok(pair('watch', first).reason)
  assert.equal(join(first, preview), false)
  bag.clip('watch', 'watch')
  s.mode = 'map'
  assert.equal(join(first, preview), false)
  s.mode = 'walk'
  bag.eatFood(first)
  assert.equal(join(first, preview), false)
  assert.equal(bag.portions(second), 1)
  assert.equal(bag.watchGrade, 0)
  bag.buyFood(first)
  bag.buyFood(first)
  assert.equal(join(first, pair(first, 'watch')), true)
  assert.equal(join(first, preview), false)
  assert.equal(bag.watchGrade, 1)
  assert.equal(bag.portions(first), 1)
  assert.ok(pair('watch', first).reason)
  const last = pair('watch', second)
  assert.notEqual(last.result, preview.result)
  assert.equal(join('watch', last), true)
  assert.equal(bag.portions(second), 0)
  assert.equal(bag.watchTier, 2)
  bag.clip('watch', null)
  assert.equal(bag.watchGrade, 2)
  assert.equal(bag.watchTier, 0)
})

test('the inspection copy carries the fitted components and keeps the original clock face and stamp', () => {
  installCanvas()
  play('tuesday')
  const s = { watch: { time: '07:42', day: 2 } }
  for (const grade of [0, 1, 2]) {
    const snap = inspectSnapshot(s, { linked: true, noticedRepeat: true, watchGrade: grade }, 'watch')
    const { root, dispose } = inspectModel(structuredClone(snap))
    assert.equal(snap.watch.time, s.watch.time)
    assert.equal(snap.watch.day, s.watch.day)
    let stamped = false
    root.traverse(node => { if (node.userData.imprint) stamped = true })
    assert.ok(stamped)
    assert.deepEqual(watchParts.filter(id => root.getObjectByName(id)), watchParts.slice(0, grade))
    dispose()
  }
})

test('the maker’s mark only comes into view on the reverse of the matching pair in story', () => {
  installCanvas()
  for (const game of ['explore', 'tuesday', 'explore']) {
    play(game)
    for (const id of [deckId, 'ferrit', 'katushka', 'dinamik']) {
      const { root, dispose } = inspectModel({ inspectId: id })
      const stamp = root.getObjectByName('maker')
      assert.equal(!!stamp, game === 'tuesday' && [deckId, 'ferrit'].includes(id))
      if (stamp) {
        const ray = new Raycaster()
        for (const angle of [0, Math.PI]) {
          root.rotation.y = angle
          root.updateMatrixWorld(true)
          // The dot and all three arcs are behind the case until turned.
          for (const x of [-3, -.6, 1.5, 3.6]) {
            const p = stamp.localToWorld(new Vector3(x, 0, .06))
            ray.set(new Vector3(p.x, p.y, 1), new Vector3(0, 0, -1))
            const hit = ray.intersectObject(root)[0]
            assert.ok(hit)
            assert.equal(hit.object === stamp && hit.point.distanceTo(p) < .00001, angle !== 0, id)
          }
        }
      }
      dispose()
    }
  }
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
  assert.equal(bag.takeToken(), false)
  assert.ok(bag.takePaper('duplicate', '14,4') && bag.fileClaim('feed'))
  assert.ok(bag.takePaper('fax') && bag.readFax(1))
  bag.observeDate(1)
  bag.observeDate(2)
  assert.ok(!bag.takeToken() && bag.liftSlip(2))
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
