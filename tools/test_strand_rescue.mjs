import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { rescueSites, reelBeside } from '../src/strandRescue.js'
import { hookId, wireId } from '../src/strandTools.js'
import { treadOf } from '../src/tread.js'
import { strandPlay } from '../src/strandPlay.js'
import { eyeHeight, walker } from '../src/walk.js'
import { position, readPosition } from '../src/walkParty.js'

test.afterEach(() => play('explore'))

function field(season = 1) {
  play('tuesday')
  const floor = () => 5, town = { buildings: [], lakes: [] }
  function visit(z, yaw) {
    const s = { mode: 'walk', x: 0, z, yaw, pitch: 0, season, shoes: 'street', fling: Infinity }
    const tread = treadOf({ s, underfoot: () => s.z < -4 ? 'grass' : 'bog', stand: () => p.stand() })
    const p = walker(town, s, false, floor, floor, [], undefined, { tread })
    return { s, p }
  }
  const { s, p } = visit(0, 0), friend = visit(-13, Math.PI)
  s.food = hookId
  if (season === 3) s.jump = 3
  p.step(3, 0, 0, false)
  friend.p.step(.5, 0, 0, false, undefined, true)
  const other = { ...readPosition(JSON.stringify(position(friend.s, friend.p))), slot: 0 }
  return { s, p, other }
}

test('a crouched friend can brace for a hook in mud or deep snow, without a second tool', () => {
  for (const season of [1, 3]) {
    const { s, p, other } = field(season)
    const before = { ...other }
    assert.equal(s.stuck, season === 3 ? 'snow' : 'bog')
    const [site] = rescueSites(s, p, [other])
    assert.equal(site.act, 'rescue')
    assert.equal(site.slot, 0)
    assert.ok(reelBeside(site, s, p, [other]))
    assert.ok(!s.stuck && !s.struggle && p.reeling)
    for (let i = 0; i < 40; i++) p.step(.05, 0, 0, false, undefined, false, [other])
    const apart = Math.hypot(s.x - other.x, s.z - other.z)
    assert.ok(apart > .7 && apart < 1 && !s.stuck && !s.jump && !p.reeling)
    assert.deepEqual(other, before)
    assert.deepEqual(rescueSites(s, p, [other]), [])
  }
})

test('standing up, turning away or leaving during the flight cancels the rescue', () => {
  const { s, p, other } = field()
  const [site] = rescueSites(s, p, [other])
  for (const pose of [{ crouch: .4 }, { yaw: 0 }, { z: -29 }, { depth: .4 }, { jumping: true },
    { y: 6 }, { climbing: true }, { sliding: true }, { seatYaw: 0 }, { busy: 'away' }, { up: 'hand' }]) {
    const moved = { ...other, ...pose }
    assert.deepEqual(rescueSites(s, p, [moved]), [])
    assert.equal(reelBeside(site, s, p, [moved]), false)
  }
  assert.equal(reelBeside(site, s, p, []), false)
  assert.equal(reelBeside(site, s, p, [{ ...other, slot: 2 }]), false)
  assert.equal(reelBeside(site, s, p, [{ ...other, x: .5 }]), false)
  assert.equal(reelBeside(site, s, p, [{ ...other, told: { ...other, crouch: 0 } }]), false)
  assert.ok(s.stuck && !p.reeling)
  s.food = wireId
  assert.deepEqual(rescueSites(s, p, [other]), [])
  s.food = hookId
  play('explore')
  assert.deepEqual(rescueSites(s, p, [other]), [])
  assert.equal(reelBeside(site, s, p, [other]), false)
})

test('the landing moves to the free side at the bank and refuses a flooded or blocked spot', () => {
  const { s, p, other } = field()
  const [site] = rescueSites(s, p, [other])
  p.waterAt = () => ({ level: 5, depth: 1 })
  assert.deepEqual(rescueSites(s, p, [other]), [])
  assert.equal(reelBeside(site, s, p, [other]), false)
  p.waterAt = x => x < 0 && { level: 5, depth: 1 }
  const testWall = p.blockedAt
  p.blockedAt = () => true
  assert.deepEqual(rescueSites(s, p, [other]), [])
  p.blockedAt = testWall
  assert.ok(reelBeside(site, s, p, [other]))
  p.step(2, 0, 0, false)
  assert.ok(s.x > .7 && Math.abs(s.z - other.z) < .4)
})

test('aim and fire at a friend away from the fixed rings, with a clear shot and the same helper at impact', () => {
  for (const withdraw of [false, true]) {
    const { s, p, other } = field()
    const group = { awake: [other], others: [other], moved() {} }
    const facts = []
    const game = strandPlay({ s, player: p, friends: () => group, sound() {}, learned: id => facts.push(id),
      eye: () => p.surface(s.x, s.z) + eyeHeight(s) + s.jump })
    const clear = p.snowBlocked
    p.snowBlocked = (x, y, z) => z < -4 && z > -5
    assert.equal(game.target(), undefined)
    p.snowBlocked = clear
    const aim = game.target()
    assert.equal(aim.act, 'rescue')
    assert.equal(game.fire({ ...aim, slot: 1 }), false)
    assert.ok(game.fire(aim) && s.cast && !p.reeling)
    if (withdraw) other.crouch = 0
    for (let i = 0; i < 60; i++) {
      game.step(.05)
      p.step(.05, 0, 0, false, undefined, false, group.others)
    }
    assert.deepEqual(facts, withdraw ? [] : ['hook-brace'])
    assert.equal(!!s.stuck, withdraw)
    assert.equal(s.z < -12, !withdraw)
    assert.ok(!p.reeling && !s.cast)
  }
})

test('E borrows a packed hook only for a braced helper who still owns the same visit', () => {
  for (const change of ['none', 'leave', 'stand']) {
    const { s, p, other } = field()
    s.food = 'alenka'
    let visit = 1, ready = true
    const group = { awake: [other], others: [other], moved() {}, visit: () => visit }
    const game = strandPlay({ s, player: p, friends: () => group, sound() {},
      eye: () => p.surface(s.x, s.z) + eyeHeight(s) + s.jump,
      canBorrow: id => ready && id === hookId,
      borrow(id) { assert.equal(id, hookId); s.food = id; return true },
      release(id) { assert.equal(id, hookId); s.food = 'alenka' },
    })
    assert.equal(game.target(false), undefined)
    assert.equal(game.fire(), false)
    const aim = game.target()
    assert.equal(aim.act, 'rescue')
    assert.equal(s.food, 'alenka')
    ready = false
    assert.equal(game.fire(aim), false)
    ready = true
    visit++
    assert.equal(game.fire(aim), false)
    other.told = { ...other, crouch: 0 }
    assert.equal(game.target(), undefined)
    delete other.told
    assert.ok(game.fire(game.target()))
    assert.equal(s.food, hookId)
    if (change === 'leave') visit++
    if (change === 'stand') other.crouch = 0
    for (let i = 0; i < 60; i++) {
      game.step(.05)
      p.step(.05, 0, 0, false, undefined, false, group.others)
    }
    assert.equal(s.z < -12, change === 'none')
    assert.equal(s.food, 'alenka')
    assert.ok(!s.cast)
  }
})
