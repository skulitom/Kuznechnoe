import { collectToken } from './tokenFixture.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canSet, contacts, dialId, dialTrials, readSockets, sharedDial, sockets } from '../src/dialPlan.js'
import { dialMenu, socketRows } from '../src/dialMenu.js'
import { tr } from '../src/language.js'
import { dawnConditions, loadPreferences, savePreference } from '../src/conditions.js'
import { storyClock } from '../src/storyClock.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { dialSpot, fits, lostPlay } from '../src/lostPlan.js'
import { level, powerHouse } from '../src/powerHousePlan.js'
import { oldSet } from '../src/litterPlan.js'
import { partField, partSpots } from '../src/partField.js'
import { foragePlay } from '../src/forage.js'
import { food, foodCount, foodIds, roomFor, single } from '../src/foodPlan.js'
import { passOn, position, readPosition, walkParty } from '../src/walkParty.js'
import { tossPlay } from '../src/toss.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { installCanvas } from './pageParts.mjs'

const memory = () => {
  const saved = new Map()
  return { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) }
}
const stand = { mode: 'walk', season: 1, x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, bob: 0, fling: Infinity }
const player = { surface: () => level, climbing: false, onRoof: false }
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('only the finished season control carries the chosen season into a clear morning', () => {
  const s = { season: 3, timeOfDay: 'night', weather: 'mist', event: 'new-year' }
  assert.deepEqual(dawnConditions(s, []), { timeOfDay: 'morning' })
  s.watch = { day: 2 }
  const usual = { season: 1, timeOfDay: 'morning', weather: 'clear', event: 'none' }
  for (const dial of [undefined, 0, 1, 2]) assert.deepEqual(dawnConditions({ ...s, dial }, [{ dial: 2 }]), usual)
  for (const season of [0, 1, 2, 3]) {
    assert.deepEqual(dawnConditions({ ...s, season, dial: 3 }, []), { ...usual, season })
    assert.deepEqual(dawnConditions({ ...s, season }, [{ dial: 3 }]), { ...usual, season })
  }
})

test('story links cannot turn the controls, including on a returning walk', () => {
  const browser = { localStorage: memory(), sessionStorage: memory(), location: new URL('https://example.test/?game=tuesday&time=night&weather=rain&season=winter&event=new-year') }
  const fresh = { season: 1, timeOfDay: 'morning', weather: 'clear', event: 'none', labels: true }
  assert.deepEqual(loadPreferences(browser), fresh)
  storyClock(browser).set('evening')
  savePreference('season', 2, browser)
  savePreference('timeOfDay', 'evening', browser)
  assert.deepEqual(loadPreferences(browser), { ...fresh, season: 2, timeOfDay: 'evening' })
  play('explore')
  assert.deepEqual(loadPreferences(browser), { season: 3, timeOfDay: 'night', weather: 'rain', event: 'new-year', labels: true })
})

test('an instrument is in reach from the room, never through the wall, and a full bag can take it', () => {
  const bag = pocket(undefined, null, null), ground = player.surface
  const [x, z] = powerHouse.point(2.18, 2.3)
  const s = { ...stand, x, z, yaw: 3.103, pitch: .584 }
  const finds = lostPlay({ s, player, bag, ground })
  assert.equal(finds.target(), undefined)
  assert.ok(collectToken(bag))
  assert.equal(finds.target(), undefined)
  assert.ok(bag.installChip())
  assert.equal(finds.target()?.id, dialId)
  const outside = powerHouse.point(2.18, -.2)
  assert.equal(dialSpot.reachable(...outside), false)
  play('explore')
  assert.equal(finds.target(), undefined)
  play('tuesday')
  for (const id of foodIds.slice(0, 30)) bag.buyFood(id)
  assert.ok(single(dialId) && fits(s, bag, dialId))
  assert.ok(bag.takeDial())
  assert.equal(finds.target(), undefined)
  assert.ok(!bag.takeDial())
  assert.equal(bag.portions(dialId), 1)
})

test('every socket has alternative sources, with a reachable first part in the room', () => {
  const all = partSpots()
  play('explore')
  const old = partSpots()
  for (const id of sockets) assert.ok(old.filter(p => p.food === id).length > 1)
  // On the old TV only, the same board turns to clear the reader and the cat.
  const board = old.findIndex(p => p.foot?.[0] === oldSet.x && p.foot[1] === oldSet.z)
  assert.ok(board >= 0)
  assert.equal(old[board].food, sockets[1])
  const [u, d] = oldSet.point(.008, .082)
  const expected = old.slice()
  expected[board] = { ...old[board], x: u, z: d, yaw: -oldSet.a - Math.PI / 2 }
  assert.deepEqual(all.slice(0, old.length), expected)
  play('tuesday')
  const more = partField(player.surface, undefined, all)
  const first = all[old.length]
  const [x, z] = powerHouse.point(2.18, 2.3)
  const s = { ...stand, x, z, yaw: Math.atan2(x - first.x, z - first.z), pitch: .64 }
  const playParts = foragePlay({ s, player, plants: [], more, basket: () => true })
  assert.equal(playParts.target()?.food, sockets[0])
  assert.equal(playParts.pick(), sockets[0])
  assert.equal(playParts.target(), undefined)
})

test('parts click in and come back one at a time, with one save per operation', () => {
  const save = memory(), load = () => pocket(undefined, () => save)
  let bag = load()
  sockets.forEach(id => bag.buyFood(id))
  assert.equal(bag.fitDial(sockets[0]), false)
  bag.takeDial()
  assert.equal(bag.fitDial(sockets[1]), false)
  assert.equal(bag.fitDial(), false)
  for (const [i, part] of sockets.entries()) {
    assert.ok(bag.fitDial(part))
    assert.equal(bag.fitDial(part), false)
    bag = load()
    assert.equal(bag.dial, i + 1)
    assert.equal(bag.portions(part), 0)
    assert.equal(bag.portions(dialId), 1)
    assert.deepEqual(bag.state().dialParts, sockets.slice(0, i + 1))
  }
  for (const part of sockets.toReversed()) {
    assert.ok(bag.fitDial())
    bag = load()
    assert.equal(bag.portions(part), 1)
  }
  assert.equal(bag.dial, 0)
  assert.equal(bag.fitDial(), false)
  assert.deepEqual(readSockets([sockets[0], {}, sockets[2]]), [sockets[0]])
  for (const value of [null, 2, '0', {}, sockets.toReversed()]) assert.deepEqual(readSockets(value), [])
})

test('a vacant socket describes its contacts until there is a part to compare', () => {
  const bag = pocket(undefined, null, null)
  bag.takeDial()
  for (const [i, id] of sockets.entries()) {
    const rows = () => socketRows(bag, () => '', '')
    assert.ok(rows().includes(tr(...contacts[i])))
    assert.ok(!rows().includes(tr(...food(id).name)))
    bag.buyFood(id)
    assert.ok(rows().includes(tr(...food(id).name)))
    assert.ok(bag.fitDial(id))
  }
})

test('a dial entry needs a local trial and an actual change, including a confirmed guest edit', () => {
  let time = 0
  const s = { ...stand, weather: 'clear', watch: { day: 2 }, timeOfDay: 'morning', event: 'none' }
  const earned = [], bag = { neural: true, learn: id => earned.push(id) }
  const { request, confirm } = dialTrials(s, bag, () => time)
  confirm({ timeOfDay: 'night' })
  request('season', 1)
  confirm({ season: 1 })
  request('season', 2)
  confirm({ season: 1 })
  confirm({ season: 2 })
  request('timeOfDay', 'night')
  s.watch.day++
  confirm({ timeOfDay: 'night' })
  request('weather', 'mist')
  time += 12000
  confirm({ weather: 'mist' })
  request('weather', 'rain')
  bag.neural = false
  confirm({ weather: 'rain' })
  assert.deepEqual(earned, [])
  bag.neural = true
  request('timeOfDay', 'night')
  request('weather', 'rain')
  confirm({ weather: 'rain', timeOfDay: 'night', event: 'new-year' })
  confirm({ weather: 'rain' })
  assert.deepEqual(earned, ['dial-hour', 'dial-sky'])
})

test('the whole walk can use the best device, only while someone carries it', () => {
  const keys = ['timeOfDay', 'weather', 'season', 'event']
  assert.equal(sharedDial(undefined, []), -1)
  for (let dial = 0; dial <= 3; dial++) {
    const text = JSON.stringify(position({ ...stand, dial }, player))
    const friend = readPosition(passOn(text))
    assert.equal(friend.dial, dial)
    const level = sharedDial(undefined, [{ dial: -1 }, { dial: 4 }, friend])
    assert.equal(level, dial)
    assert.deepEqual(keys.filter(key => canSet(level, key)), keys.slice(0, dial === 3 ? 4 : dial))
    assert.equal(canSet(level, 'constructor'), false)
  }
  for (const dial of [-2, 4, .1, '3', true, null]) assert.equal(readPosition(JSON.stringify({ ...position(stand, player), dial })).dial, undefined)
})

test('shared forecast controls require the local chip, even with a fully repaired device nearby', () => {
  installCanvas()
  const bag = pocket(undefined, null, null), friend = { dial: 3 }
  const menu = { parentElement: {}, hidden: true, prepend() {}, querySelectorAll: () => [] }
  const dial = dialMenu({ s: stand, bag, menu, company: () => [friend], icon: () => '' })
  dial.sync()
  assert.equal(dial.level(), -1)
  assert.ok(menu.parentElement.hidden && collectToken(bag))
  assert.equal(dial.level(), -1)
  assert.ok(bag.installChip())
  dial.sync()
  assert.equal(dial.level(), 3)
  assert.ok(!menu.parentElement.hidden)
  assert.equal(bag.dial, undefined)
  friend.dial = undefined
  dial.sync()
  assert.equal(dial.level(), -1)
  assert.ok(menu.parentElement.hidden)
})

test('a laid-down or handed-on device keeps the parts fitted to it', () => {
  const s = { ...stand }, bag = pocket()
  bag.takeDial(2)
  const options = { bag, s, player, drops: () => new Map(), hold() {} }
  const toss = tossPlay(options)
  Object.assign(s, { food: dialId, foodLeft: 1 })
  const item = { ...toss.inHand(), x: 10, y: 15, z: -3, s: 1 }
  assert.equal(item.dial, 2)
  const gift = readThing(writeThing(item))
  const other = pocket(undefined, null, null)
  const receiving = tossPlay({ ...options, bag: other })
  assert.equal(receiving.refuses(gift), 'unlinked')
  assert.ok(collectToken(other) && other.installChip())
  assert.ok(!receiving.refuses(gift))
  receiving.collect(gift)
  assert.equal(other.dial, 2)
  assert.ok(other.fitDial())
  assert.equal(other.portions(sockets[1]), 1)
  assert.equal(readThing(writeThing({ ...item, dial: 5 })), undefined)
  bag.eatFood(dialId)
  assert.equal(bag.dial, undefined)
  assert.equal(bag.fitDial(), false)
  assert.ok(bag.noted.devices.has(dialId))
  bag.buyFood(dialId)
  assert.equal(bag.dial, 2)
})

test('the catches and pointer on two devices move independently', async () => {
  installCanvas()
  const { dialModel } = await import('../src/dialModel.js')
  const first = dialModel(), other = dialModel()
  const untouched = other.children.at(-1).geometry
  first.userData.setSlots(3)
  assert.notEqual(first.children.at(-1).geometry, untouched)
  assert.equal(other.children.at(-1).geometry, untouched)
})

test('a full food bag can recover a device but cannot take a second one', () => {
  const bag = pocket(undefined, null, null), s = { ...stand }, item = { k: dialId, r: 1, dial: 3 }
  const toss = tossPlay({ s, player, bag, drops: () => new Map(), fits: id => fits(s, bag, id) })
  bag.buyFood('plata', roomFor)
  assert.equal(toss.refuses({ k: 'plata' }), 'bag')
  assert.equal(toss.refuses(item), 'unlinked')
  assert.ok(collectToken(bag) && bag.installChip())
  assert.ok(!toss.refuses(item))
  toss.collect(item)
  assert.equal(toss.refuses(item), 'hand')
  assert.equal(foodCount(bag), roomFor)
  assert.equal(bag.dial, 3)
})

test('ground limits leave both instruments for their owners', () => {
  const party = walkParty({}), spot = { x: 10, y: 15, z: -3 }
  for (const k of [dialId, 'karta', 'plata']) assert.ok(party.toss({ ...spot, k, s: 1, r: 1, ...(k === dialId && { dial: 3 }) }))
  for (let i = 0; i < 398; i++) assert.ok(party.dropRocket(spot))
  assert.equal(party.drops.size, 400)
  assert.deepEqual([...party.drops.values()].filter(i => i.k).map(i => i.k), [dialId, 'karta'])
  assert.equal(party.drops.get(1).dial, 3)
  assert.ok(!party.dropRocket(spot))
})
