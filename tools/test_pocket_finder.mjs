import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { finderWalk, makeFinder } from '../src/pocketFinder.js'
import { walkParty } from '../src/walkParty.js'

const item = (extra = {}) => ({ x: 3, y: 10, z: 4, by: 0, k: 'cap', s: 74, ...extra })

function walk(slot = 0) {
  const s = { mode: 'walk', x: 0, z: 0 }
  const bag = { grade: 2, craftGrade(key) { return key === 'finder' ? this.grade : 0 } }
  const group = {
    drops: new Map(), slot, active: true, others: [], schedulesBlasts: slot === 0,
    nameOf: slot => 'Walker ' + slot,
  }
  const visits = new Map(), away = new Set()
  group.finder = finderWalk({ party: () => group, visit: slot => visits.get(slot), online: slot => !away.has(slot) })
  const arrive = (slot, x = 6) => {
    visits.set(slot, {})
    group.others = group.others.filter(p => p.slot !== slot)
    group.others.push({ slot, x, y: 7, z: 0 })
  }
  const drop = (key, extra) => {
    const thing = item(extra)
    group.drops.set(key, thing)
    group.finder.dropped(thing)
    return thing
  }
  const finder = makeFinder({ s, bag, friends: () => group })
  return { s, bag, group, away, arrive, drop, finder }
}

test('a saved personal finder reads real landed tosses in both games without changing the ground', t => {
  t.after(() => play('explore'))
  for (const game of ['explore', 'tuesday']) {
    play(game)
    const stored = JSON.stringify({ crafts: { finder: 1 } })
    const bag = pocket(undefined, () => ({ getItem: () => stored }), null)
    const group = walkParty({})
    const s = { x: 0, z: 0, mode: 'walk' }
    const finder = makeFinder({ s, bag, friends: () => group })
    assert.ok(group.windfall(item({ by: undefined, k: 'sticks' })))
    assert.ok(group.toss(item({ k: 'sticks', n: 2, legs: [[0, 1, 0, 0, 0, 0, .5]] })))
    assert.deepEqual(finder.list(), [])
    const stick = group.drops.get(2)
    stick.age = .5
    const before = structuredClone(group.drops)
    const [row] = finder.list()
    assert.match(row.id, /^[a-z0-9]+$/)
    assert.deepEqual(row, { id: row.id, kind: 'drop', k: 'sticks', slot: 0, count: 2, x: 3, y: 10, z: 4, distance: 5 })
    assert.ok(finder.follow(row.id))
    s.x = 3
    assert.deepEqual(finder.current(), { ...row, distance: 4 })
    assert.deepEqual(group.drops, before)
    group.pickUp(2)
    assert.equal(finder.current(), null)
    assert.ok(!finder.follow(row.id))
  }
})

test('the finder ignores unconfirmed, unowned, airborne, broken, binned and story items', () => {
  const { bag, finder, drop } = walk()
  bag.grade = 0
  drop(1, { k: 'lens' })
  assert.deepEqual(finder.list(), [])
  assert.ok(!finder.follow('f1'))
  bag.grade = 1
  drop(-45, {})
  let key = 1
  for (const missing of [
    { by: undefined, k: 'sticks' }, { k: undefined }, { k: 'mystery' }, { b: 0 }, { g: 1 },
    { x: Infinity }, { y: NaN }, { by: 1 }, { held: true }, { time: 1 }, { age: 1, time: 2 },
    { k: 'pogoda' }, { k: 'karta' }, { k: 'plata' }, { k: 'magnitofon' }, { k: 'tape-cat' },
    { to: 3, time: 2, age: 3.99 },
  ]) drop(++key, missing)
  assert.deepEqual(finder.list().map(e => e.k), ['lens'])
  const [lens] = finder.list()
  assert.ok(finder.follow(lens.id))
  bag.grade = 0
  assert.equal(finder.current(), null)
  bag.grade = 1
  assert.ok(!finder.follow(lens.id))
})

test('only confirmed personal drops belong to a guest, even if the previous occupant left an identical hat', t => {
  const peer = new EventEmitter(), link = new EventEmitter()
  Object.assign(peer, { connect: () => link, destroy: () => peer.emit('close') })
  Object.assign(link, { serialization: 'raw', open: true, send() {}, close() {} })
  const s = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0,
    upper: false, roof: false, jumping: false, swimming: false, climbing: false }
  const bag = { grade: 1, craftGrade() { return this.grade } }
  const host = {}, roster = finderWalk({ party: () => group, visit: () => host, online: () => true })
  const group = walkParty({ makePeer: () => peer, changed() {}, receive() {}, sample: () => s, onItems: roster.dropped })
  t.after(() => group.leave())
  Object.assign(group, { finder: roster, others: [{ ...s, slot: 0 }] })
  const finder = makeFinder({ s, bag, friends: () => group })
  group.start('K1-' + 'a'.repeat(32) + '-' + 'b'.repeat(32))
  peer.emit('open')
  link.emit('open')
  for (const message of ['welcome 2', JSON.stringify(s), 'item 6 ' + JSON.stringify(item({ by: 2 })),
    'item 7 ' + JSON.stringify(item())]) link.emit('data', message)
  assert.equal(finder.slot(), 2)
  assert.ok(group.toss(item({ by: undefined })))
  assert.deepEqual(finder.list(), [])
  link.emit('data', 'item 8 ' + JSON.stringify(item({ by: 2 })))
  assert.deepEqual(finder.list().map(e => e.slot), [2])
  bag.grade = 2
  assert.deepEqual(finder.list().map(e => e.slot), [0, 0, 2])
})

test('friends come first, distances are live, rows keep their identity as walkers change places', () => {
  const { s, group, arrive, drop, finder } = walk()
  arrive(1, 28)
  arrive(2, 16)
  drop(1, { by: 1, x: 9, z: 0 })
  drop(2, {})
  const rows = finder.list()
  assert.deepEqual(rows.map(r => [r.kind, r.slot, r.distance]), [
    ['friend', 2, 16], ['friend', 1, 28], ['drop', 0, 5], ['drop', 1, 9],
  ])
  assert.equal(new Set(rows.map(e => e.id)).size, 4)
  assert.ok(finder.follow(rows[1].id))
  group.others[0] = { ...group.others[0], x: 12, y: 13 }
  assert.deepEqual(finder.current(), { id: rows[1].id, slot: 1, name: 'Walker 1', kind: 'friend', x: 12, y: 13, z: 0, distance: 12 })
  assert.equal(finder.list()[0].id, rows[1].id)
  s.x = 12
  assert.equal(finder.current().distance, 0)
  finder.stop()
  assert.equal(finder.current(), null)
})

test('a hidden, absent or disconnected walker loses both their target and their drops, even for a stale click', () => {
  for (const kind of ['friend', 'drop']) for (const why of ['self', 'friend', 'away', 'absent', 'searching', 'leave', 'waiting', 'downgrade']) {
    const { s, bag, group, arrive, away, drop, finder } = walk()
    arrive(1)
    drop(1, { by: 1 })
    const rows = finder.list()
    assert.ok(finder.follow(rows.find(r => r.kind === kind).id))
    if (why === 'self') s.hid = true
    if (why === 'friend') group.others[0].hid = true
    if (why === 'away') group.others[0].busy = 'away'
    if (why === 'absent') s.busy = 'away'
    if (why === 'searching') away.add(1)
    if (why === 'leave') group.others = []
    if (why === 'waiting') group.waiting = true
    if (why === 'downgrade') bag.grade = 1
    assert.equal(finder.current(), null, why)
    for (const row of rows) assert.ok(!finder.follow(row.id), why)
    assert.deepEqual(finder.list(), [])
  }
})

test('reusing a slot or an item number never redirects an old selection, even between frames', () => {
  const { finder, arrive, drop, group } = walk()
  arrive(1)
  drop(5, { by: 1 })
  const [guest, hat] = finder.list()
  assert.ok(finder.follow(guest.id))
  arrive(1)
  assert.equal(finder.current(), null)
  assert.ok(!finder.follow(hat.id))
  assert.equal(finder.list().length, 1)
  assert.notEqual(finder.list()[0].id, guest.id)
  drop(5, { by: 1 })
  const [, again] = finder.list()
  assert.ok(finder.follow(again.id))
  drop(5, { by: 1 })
  assert.equal(finder.current(), null)
  assert.ok(!finder.follow(again.id))
  for (const swap of [() => group.finder.reset(), () => { group.drops = new Map(group.drops) }]) {
    const [person, target] = finder.list()
    assert.ok(finder.follow(target.id))
    swap()
    assert.equal(finder.current(), null)
    assert.ok(!finder.follow(person.id))
    assert.notEqual(finder.list()[1].id, target.id)
  }
})

test('an idle HUD does not poll the crew or bag before a row has been chosen', () => {
  const finder = makeFinder({ s: {}, bag: {}, friends: () => assert.fail('not looking for anything') })
  assert.equal(finder.current(), null)
})
