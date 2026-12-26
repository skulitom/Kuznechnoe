import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { grandmaPick } from '../src/grandmaOutdoors.js'
import { grandmaPlay } from '../src/grandmaPlay.js'
import { apartmentDoor, stairDoor } from '../src/stairPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

// Two walkers in the yard, within earshot of both the stairs and the patch.
function outing() {
  const walkers = [0, 1].map(slot => ({ slot, mode: 'walk', season: 1, timeOfDay: 'morning',
    weather: 'clear', x: 1201 + slot, y: 26, z: 102, stairStep: 0 }))
  const gathered = [], delivered = []
  let owner = 0, frame
  const [host, guest] = walkers.map(s => grandmaPlay({
    s, slot: () => s.slot, guest: () => owner !== s.slot,
    friends: () => owner === 0 ? [walkers[1 - s.slot]] : [],
    terrain: () => 26, feet: () => s.y, sound() {},
    gather(p) { gathered.push([s.slot, p]); return true },
    leave() { delivered.push(s.slot) },
    send(text) {
      assert.equal(s.slot, owner)
      assert.ok(('home grandma ' + text).length <= 440)
      frame = text
      assert.ok(guest.match(text), text)
    },
  }))
  const [a, b] = walkers.map(s => s.grandma)
  function until(done) {
    for (let i = 0; i < 180 * 20; i++) {
      if (!owner) host.step(.05)
      guest.step(.05)
      for (const s of walkers) {
        stairDoor.advance(s, .05, false)
        apartmentDoor.advance(s, .05, false)
      }
      if (done()) return frame
    }
    assert.fail('Timed out at ' + a.stop + ' and ' + b.stop)
  }
  function promote() {
    owner = 1
    guest.adopt(0)
  }
  return { host, guest, a, b, until, promote, gathered, delivered }
}

test('a nearby friend sees the descent, the picking gesture and the basket coming back', () => {
  const { a, b, until, gathered, delivered } = outing()
  until(() => a.y < 30 && a.y > 29)
  assert.ok(Math.abs(a.y - b.y) < .18)
  assert.ok(b.visible && b.basket && !b.picked && !b.cup)
  until(() => b.stop === 'gather' && b.progress > .2)
  assert.equal(b.y, 26)
  assert.equal(b.act, 'gather')
  assert.ok(b.basket && !b.picked)
  assert.ok(Math.abs(b.progress - a.progress) < .05)
  assert.deepEqual(gathered, [])
  until(() => b.stop === 'lift' && b.progress > .7)
  assert.ok(b.visible && b.basket && b.picked)
  assert.ok(Math.abs(b.progress - a.progress) < .05)
  until(() => a.y > 29)
  assert.ok(Math.abs(a.y - b.y) < .18)
  assert.ok(b.basket && b.picked)
  until(() => b.stop === 'table')
  assert.ok(!b.visible && !b.basket && !b.picked)
  // The mushroom disappears once in each copy of the wood. Only the host
  // leaves food on the shared table.
  assert.deepEqual(gathered, [[0, grandmaPick], [1, grandmaPick]])
  assert.deepEqual(delivered, [0])
})

test('a friend taking over with a full basket finishes the trip without picking twice', () => {
  const { host, guest, b, until, promote, gathered, delivered } = outing()
  until(() => b.stop === 'lift' && b.progress > .6)
  const before = { ...b }
  assert.ok(guest.match(host.row()))
  promote()
  assert.deepEqual(b, before)
  until(() => b.stop === 'table')
  assert.deepEqual(gathered, [[0, grandmaPick], [1, grandmaPick]])
  assert.deepEqual(delivered, [1])
})

test('a guest rejects frames off the route or at the patch with a forged position', () => {
  const { host, guest, a, b, until } = outing()
  for (const ready of [() => a.y < 30, () => b.stop === 'gather' && b.progress > .1]) {
    const frame = until(ready)
    const before = { ...b }
    assert.ok(!host.match(frame))
    const list = JSON.parse(frame)
    for (const [field, value] of [[0, 'out999'], [1, list[1] + 2], [2, list[2] + 2], [2, null], [8, 'stir']]) {
      const bad = [...list]
      bad[field] = value
      assert.ok(!guest.match(JSON.stringify(bad)))
    }
    assert.ok(!guest.match(JSON.stringify([...list, 50])))
    assert.deepEqual(b, before)
  }
})
