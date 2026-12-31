import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { campfirePlay } from '../src/campfire.js'
import { addStick, light, makeFire, readFire, writeFire } from '../src/firePlan.js'
import { townBook } from '../src/resume.js'
import { readThing } from '../src/tossPlan.js'
import { invitation, position, walkParty } from '../src/walkParty.js'
import { readDoor, readDoors, sharedDoors } from '../src/sharedDoors.js'
import { doorWatch } from '../src/doorAudio.js'
import { chance, readCats, writeCats } from '../src/sharedCats.js'
import { cats, neighbourhoodCats } from '../src/cats.js'
import { advancePowerDoor, powerPoint } from '../src/substationPlan.js'
import { trailWalker } from '../src/trailWalker.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }

test('a door opened by one walker opens for the others, on the same side', () => {
  const host = {}, guest = {}, a = sharedDoors(host), b = sharedDoors(guest)
  Object.assign(host, { sunOpen: true, sunOut: true })
  const [[i, way]] = a.changes()
  assert.equal(way, 2)
  assert.deepEqual(readDoor(i + ' ' + way), [i, way])
  b.turn(i, way, { x: 1190, z: 66 })
  assert.deepEqual([guest.sunOpen, guest.sunOut], [true, true])
  assert.deepEqual(b.changes(), [], 'and it is not passed back')
  assert.deepEqual(a.changes(), [])
  guest.sunSwing = 1
  guest.sunOpen = false
  assert.deepEqual(b.changes(), [[i, 0]])
})

test('late joiners find doors and windows as they are, without a sound', () => {
  let now = 0
  const host = { grocerOpen: true, grocerOut: true, windows: { living: { open: true, swing: 1 } } }, guest = { stairOpen: true, stairSwing: 1 }
  const a = sharedDoors(host, () => now), b = sharedDoors(guest, () => now), watch = doorWatch()
  watch(guest)
  assert.equal(readDoors(a.row()), a.row())
  assert.equal(b.match(a.row(), true), true)
  assert.deepEqual([guest.grocerOpen, guest.grocerSwing, guest.stairOpen, guest.stairSwing], [true, 1, false, 0])
  assert.deepEqual(guest.windows.living, { open: true, swing: 1 })
  assert.equal(a.row(), b.row())
  assert.ok(watch(guest).every(({ from }) => from.x === Infinity), 'nothing to hear')
  assert.deepEqual(b.changes(), [])
})

test('the host’s row does not undo a door that was moved here a moment ago', () => {
  let now = 5000
  const s = {}, doors = sharedDoors(s, () => now), shut = doors.row()
  s.ticketOpen = true
  assert.equal(doors.changes().length, 1)
  assert.equal(doors.match(shut), false)
  assert.equal(s.ticketOpen, true)
  now += 1300
  assert.equal(doors.match(shut), true)
  assert.equal(s.ticketOpen, false)
})

test('nonsense about doors is ignored', () => {
  for (const bad of ['', '99 1', '1 3', '-1 1', '1', '1 1 1']) assert.equal(readDoor(bad), undefined)
  const row = sharedDoors({}).row()
  for (const bad of [undefined, '', row + '0', row.slice(1), row.replace(/0/, '7')]) assert.equal(readDoors(bad), undefined)
  // Windows have no outside.
  assert.equal(readDoor(row.length - 1 + ' 2'), undefined)
})

test('the substation gate waits for a friend who is still in it', () => {
  const [x, z] = powerPoint(0, 1), s = { x: 0, z: 0, mode: 'walk', yaw: 0, powerOpen: true, powerSwing: 1 }
  advancePowerDoor(s, .05, false, [{ x, z }])
  assert.equal(s.powerOpen, true)
  advancePowerDoor(s, .05, false, [{ x: x + 20, z }])
  assert.equal(s.powerOpen, false)
})

const walk = (x, z, more) => ({ mode: 'walk', x, z, yaw: 0, pitch: 0, season: 1, weather: 'clear', timeOfDay: 'day', ...more })
const positions = (town, s) => new Map(town.locations(s).map(c => [c.name, c]))
const apart = (a, b, s) => Math.max(...[...positions(a, s)].map(([name, c]) => {
  const d = positions(b, s).get(name)
  return Math.hypot(c.x - d.x, c.z - d.z)
}))

test('friends see the cats in the same places, and stay with them', () => {
  const host = neighbourhoodCats(new T.Scene(), () => 0), guest = neighbourhoodCats(new T.Scene(), () => 0)
  const h = walk(1210, 80), g = walk(700, 700)
  // The guest arrives after a walk of their own.
  for (let i = 0; i < 4000; i++) host.step(h, .05)
  for (let i = 0; i < 900; i++) guest.step(g, .05)
  assert.ok(apart(host, guest, h) > 8, 'they start out apart')
  const tell = all => { for (const text of host.news()) guest.hear(readCats(text), g, all) }
  tell(true)
  // A gap of less than half a metre is walked off.
  assert.ok(apart(host, guest, h) < .6)
  let worst = 0
  for (let i = 1; i < 24000; i++) {
    host.step(h, .05, [g])
    guest.step(g, .05, [h])
    if (i % 20 === 0) tell()
    if (i > 200) worst = Math.max(worst, apart(host, guest, h))
  }
  assert.ok(worst < 1.6, 'never more than a couple of steps apart in twenty minutes: ' + worst.toFixed(2))
})

test('a cat in full view does not jump to a new place', () => {
  const host = neighbourhoodCats(new T.Scene(), () => 0), guest = neighbourhoodCats(new T.Scene(), () => 0)
  const h = walk(0, 0)
  for (let i = 0; i < 6000; i++) host.step(h, .05)
  const [home] = cats, near = walk(home.x, home.z + 5)
  guest.step(near, .05)
  const before = positions(guest, near).get('Ryzhik')
  for (const text of host.news()) guest.hear(readCats(text), near)
  const after = positions(guest, near).get('Ryzhik')
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < .1)
  near.yaw = Math.PI
  for (const text of host.news()) guest.hear(readCats(text), near)
  assert.ok(apart(host, guest, h) < .6, 'it does once nobody is looking')
})

test('a cat stops for whichever friend strokes it', () => {
  const town = neighbourhoodCats(new T.Scene(), () => 0), me = walk(900, 900)
  for (let i = 0; i < 1200; i++) town.step(me, .05)
  const at = town.at(0), friend = { ...walk(at.x + 1, at.z), pet: 0 }
  for (let i = 0; i < 40; i++) town.step(me, .05, [friend])
  const still = town.at(0)
  for (let i = 0; i < 60; i++) town.step(me, .05, [friend])
  assert.deepEqual(town.at(0), still)
  for (let i = 0; i < 400; i++) town.step(me, .05, [])
  assert.notDeepEqual(town.at(0), still, 'and walks on afterwards')
})

test('word of the cats is short and checked', () => {
  const town = neighbourhoodCats(new T.Scene(), () => 0)
  town.step(walk(0, 0, { season: 3, weather: 'snow', timeOfDay: 'night' }), .05)
  const news = town.news()
  assert.ok(news.length && news.every(text => text.length <= 430 && readCats(text)))
  for (const bad of ['', '1,2,3', '1,2,2,0,0,0,0', '50,2,1,0,0,0,0', '1,2,1,0,0,0,x', '1,2,1,0,0,0,0;', 'a'.repeat(500)]) assert.equal(readCats(bad), undefined, bad)
  const spread = Array.from({ length: 4000 }, (_, i) => chance(i))
  assert.ok(Math.abs(spread.reduce((a, b) => a + b) / 4000 - .5) < .02)
  assert.deepEqual(writeCats([]), [])
})

test('a friend who strokes a cat kneels with a hand on its head', () => {
  const friend = trailWalker(), cat = { x: 0, y: .36, z: -1.5 }
  const p = { x: 0, y: 0, z: 0, yaw: .4, pitch: 0, crouch: 0, depth: 0 }
  const height = () => { friend.root.updateMatrixWorld(true); return new T.Box3().setFromObject(friend.root).max.y }
  friend.update(p, .05, 1, null, true)
  const tall = height()
  for (let i = 0; i < 40; i++) friend.update({ ...p, pet: 0 }, .05, 1, null, false, undefined, 0, null, Infinity, cat)
  assert.ok(height() < tall - .35, 'on one level with the cat')
  let closest = Infinity
  const at = new T.Vector3()
  for (const { fist } of friend.limbs) closest = Math.min(closest, fist.getWorldPosition(at).distanceTo(new T.Vector3(cat.x, cat.y, cat.z)))
  assert.ok(closest < .13, 'the hand reaches it: ' + closest.toFixed(2))
  // The coat and the pack come along when only what has changed is redrawn.
  assert.equal(friend.root.matrixWorldNeedsUpdate, false)
  friend.update({ ...p, pet: 0 }, .05, 1, null, false, undefined, 0, null, Infinity, cat)
  assert.equal(friend.root.matrixWorldNeedsUpdate, true)
  for (let i = 0; i < 60; i++) friend.update(p, .05, 1, null, false)
  assert.ok(Math.abs(height() - tall) < .03, 'and gets up again')
})

const lyingAt = (k, x, more) => ({ x, y: 27, z: 60, k, n: 1, a: 1, s: 7, ...more })
test('things on the ground outlast a refresh of the host, and friends get them again', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'Date'], now: 1000 })
  const before = walkParty({ sample: () => null, receive() {}, changed() {} })
  before.toss(lyingAt('baikal', 1190, { r: 3, legs: [[0, 1, 0, 1, 1, 1, .5]] }))
  before.toss(lyingAt('sticks', 1191))
  before.toss(lyingAt('lens', 1192))
  before.toss(lyingAt('sprayRed', 1193))
  before.dropRocket({ x: 1194, y: 27, z: 60 })
  const kept = before.lying()
  assert.equal(kept.length, 5)
  const peer = new EventEmitter(), out = [], seen = []
  let ticket
  peer.destroy = () => {}
  const after = walkParty({ makePeer: () => peer, sample: () => null, receive() {}, changed: (_, code) => { ticket = code ?? ticket }, onItems: item => seen.push(item) })
  t.after(() => after.leave())
  after.layOut(JSON.parse(JSON.stringify(kept)))
  assert.deepEqual(after.lying(), kept)
  after.layOut(['{"k":"baikal"}', 7, null, 'x'.repeat(500)])
  after.layOut('nonsense')
  assert.equal(after.drops.size, 5)
  after.start()
  peer.emit('open')
  const conn = new EventEmitter()
  Object.assign(conn, { open: true, serialization: 'raw', send: text => out.push(text), close() {} })
  peer.emit('connection', conn)
  conn.emit('data', 'join ' + invitation(ticket).key)
  conn.emit('data', JSON.stringify(position({ x: 1190, z: 60, yaw: 0, pitch: 0, crouch: 0, sunUpper: false, immersion: 0, jump: 0 }, { surface: () => 27, climbing: false, onRoof: false })))
  const items = out.filter(text => text.startsWith('item '))
  assert.equal(items.length, 5)
  const drink = readThing(items[0].replace(/^item \d+ /, ''))
  assert.deepEqual([drink.k, drink.r, drink.legs, drink.x], ['baikal', 3, undefined, 1190])
})

test('a campfire burns on after a refresh', () => {
  const bag = { toast: () => 0, keepToast() {} }, player = { surface: () => 20 }
  const make = () => campfirePlay({ s: { mode: 'walk', x: 0, z: 0 }, player, bag })
  const fire = makeFire(104, 1300, 20, 90)
  for (let i = 0; i < 5; i++) addStick(fire)
  light(fire)
  const play = make()
  play.rekindle([writeFire(fire), 'nonsense', 4])
  const [text] = play.keep()
  assert.deepEqual([readFire(text).id, readFire(text).lit], [104, true])
  play.rekindle('nonsense')
  const again = make()
  again.rekindle(play.keep())
  assert.ok(again.fires.get(104).lit)
})

// Two tabs of one browser: each has a storage of its own, and one that they share.
const browserOf = () => {
  const shared = new Map(), storage = map => ({ getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: k => map.delete(k) })
  const tab = () => {
    const own = new Map()
    return type => ({ performance: { getEntriesByType: () => [{ type }] }, document: {}, sessionStorage: storage(own), localStorage: storage(shared) })
  }
  return { tab, shared }
}
test('the town is there again after a refresh, and on every later visit', () => {
  const { tab } = browserOf(), first = tab(), town = { items: ['a'], doors: '1' }
  const book = townBook(first('navigate'))
  assert.deepEqual(book.last(), {})
  book.begin({ items: [] })
  book.keep({ ...town, sketch: 'theirs' }, town)
  assert.deepEqual(townBook(first('reload')).last(), { ...town, sketch: 'theirs' })
  assert.deepEqual(townBook(first('navigate')).last(), town, 'the drawings of friends are only for a refresh')
  assert.deepEqual(townBook(tab()('navigate')).last(), town)
  const shut = { get performance() { return { getEntriesByType: () => [{ type: 'reload' }] } }, document: {}, get sessionStorage() { throw new Error('blocked') }, get localStorage() { throw new Error('blocked') } }
  assert.deepEqual(townBook(shut).last(), {})
  townBook(shut).keep(town)
})

test('a town that is only led for a friend comes back after a refresh and not on the next visit', () => {
  const { tab } = browserOf(), here = tab(), mine = { items: ['mine'] }
  townBook(here('navigate')).keep({ items: ['theirs'], own: mine }, mine)
  assert.deepEqual(townBook(here('reload')).last(), { items: ['theirs'], own: mine })
  assert.deepEqual(townBook(here('navigate')).last(), mine)
})

test('a second tab that nobody touches does not put an old town over a newer one', () => {
  const { tab } = browserOf(), old = { items: ['old'] }, one = townBook(tab()('navigate')), two = townBook(tab()('navigate'))
  one.begin(old)
  two.begin(old)
  one.keep({ items: ['new'] })
  two.keep({ items: ['old'] })
  assert.deepEqual(townBook(tab()('navigate')).last(), { items: ['new'] })
})

test('a busy store cannot reset the private town, even on a forced save', () => {
  for (const misses of [1, 2, Infinity]) {
    const { tab } = browserOf(), first = tab()('navigate'), other = tab()('navigate')
    const home = { doors: '102', items: ['hat'] }
    assert.ok(townBook(first).keep(home))
    const read = other.localStorage.getItem
    let calls = 0
    other.localStorage.getItem = key => {
      if (calls++ < misses) throw new Error('busy')
      return read(key)
    }
    const walking = townBook(other)
    const now = walking.last()
    walking.begin(now)
    assert.equal(walking.keep({ ...now, fires: 'lit' }, undefined, true), misses === 1)
    assert.deepEqual(townBook(first).last(), misses === 1 ? { ...home, fires: 'lit' } : home)
  }
})

test('a visit only stores the private fields that differ, but checks the entire town on disk', () => {
  for (const changed of [false, true]) {
    const { tab } = browserOf(), guest = tab(), owner = tab()
    const mine = { items: ['hat'], doors: '102', tea: 'full' }
    const visit = { items: ['hat'], doors: '001', tea: 'empty', sketch: 'lake', watch: '2 50', own: { doors: '102', tea: 'full' } }
    assert.ok(townBook(guest('navigate')).keep(visit, mine))
    const other = townBook(owner('navigate'))
    other.begin(other.last())
    const newer = { ...mine, items: ['cap'] }
    if (changed) assert.ok(other.keep(newer))
    const back = townBook(guest('reload'))
    assert.deepEqual(back.last(), visit)
    back.begin(mine)
    const after = { ...mine, tea: 'empty' }
    assert.equal(back.keep(after, after, true), !changed)
    assert.deepEqual(townBook(owner('navigate')).last(), changed ? newer : after)
  }
})

test('a guest can refresh the shared town without writing an older private one back', () => {
  const { tab } = browserOf(), guest = tab(), owner = tab()
  const mine = { doors: '102' }, shared = { doors: '001', own: mine, watch: '2 50' }
  const visit = townBook(guest('navigate'))
  assert.ok(visit.keep(shared, mine))
  const newer = townBook(owner('navigate'))
  newer.begin(newer.last())
  assert.ok(newer.keep({ doors: '010' }))
  const resumed = townBook(guest('reload'))
  assert.deepEqual(resumed.last(), shared)
  resumed.begin(mine)
  assert.equal(resumed.keep(shared, mine, true), false)
  assert.deepEqual(townBook(owner('navigate')).last(), { doors: '010' })
})
