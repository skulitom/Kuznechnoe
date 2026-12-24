// The host goes home, and the walk goes on: whole pages with their links and servers, on a small
// internet of their own. tools/test_rejoin.mjs has the rules one by one.
import assert from 'node:assert/strict'
import test from 'node:test'
import { internet, stopwatch, until, wait } from './coopNetwork.mjs'
import { writeAngel } from '../src/angelPlan.js'
import { angelPlay } from '../src/angels.js'
import { campfirePlay } from '../src/campfire.js'
import { makeFire, writeFire } from '../src/firePlan.js'
import { heavyPlay } from '../src/heavy.js'
import { pocket } from '../src/pocket.js'
import { ropePlay } from '../src/ropes.js'
import { sharedDoors } from '../src/sharedDoors.js'
import { teaPlay } from '../src/teaPlay.js'
import { position, walkParty } from '../src/walkParty.js'
import { walkPeer } from '../src/walkPeer.js'

const player = { surface: () => 10, snowGround: () => 10, climbing: false, onRoof: false }
// What of src/together.js matters here.
function page(net, name, x) {
  const { Peer, Socket } = net.on(name)
  const s = { mode: 'walk', x, z: 0, yaw: 0, pitch: 0, crouch: 0, immersion: 0, jump: 0, season: 3, weather: 'clear', fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }
  const me = { s, x, seen: new Map(), states: [], doors: sharedDoors(s) }, guest = () => !!me.party && !me.party.schedulesBlasts
  me.fires = campfirePlay({ s, player, bag: pocket(() => {}, null, null), guest, send: text => me.party.tellFire(text), ask: deed => me.party.askFire(deed) })
  me.ropes = ropePlay({ guest, send: text => me.party.tellRope(text), ask: deed => me.party.askRope(deed) })
  me.tea = teaPlay({ s, bag: pocket(() => {}, null, null), offBy: () => 1, guest, send: text => me.party.tellTea(text), ask: deed => me.party.askTea(deed) })
  me.heavy = heavyPlay({ s, player, guest })
  me.angels = angelPlay({ s, player, guest, send: text => me.party.tellAngel(text), ask: text => me.party.askAngel(text) })
  me.party = walkParty({
    makePeer: (id, pass) => walkPeer(Peer, id, pass, { Socket }), clock: () => performance.now(), sample: () => position(s, player),
    receive: (p, first, slot) => me.seen.set(slot, p), removed: slot => me.seen.delete(slot),
    changed(state, code) {
      me.states.push(state)
      me.code = code ?? me.code
      if (!['connected', 'returning', 'waiting'].includes(state)) me.seen.clear()
    },
    onFire: (text, pose) => pose ? me.fires.requested(text, pose) : me.fires.receive(text), fireNews: () => me.fires.news(),
    onRope: (text, pose) => pose ? me.ropes.requested(text, pose) : me.ropes.receive(text), ropeNews: () => me.ropes.news(),
    onTea: (text, pose, slot) => pose ? me.tea.requested(text, pose, slot) : me.tea.match(text), teaNow: () => me.tea.row(),
    onHeavy: text => me.heavy.match(text), heavyNow: () => me.heavy.row(),
    onAngel: (text, pose) => pose ? me.angels.requested(text, pose) : me.angels.receive(text), angelNews: () => me.angels.news(),
    onDoor: (i, way) => me.doors.turn(i, way), onDoors: (row, first) => me.doors.match(row, first), doorsNow: () => me.doors.row(),
    onHeir: (next, left, mine) => {
      me.news = [next, left, mine]
      if (mine) for (const kept of [me.fires, me.ropes, me.angels]) kept.adopt()
    },
  })
  me.town = () => ({
    fires: Array.from(me.fires.fires.values(), f => [f.id, Math.round(f.wood), f.lit]).filter(f => f[1]).sort((a, b) => a[0] - b[0]),
    angels: me.angels.list.map(writeAngel).sort(), ropes: me.ropes.ropes, doors: me.doors.row(), tea: me.tea.row(), heavy: me.heavy.row(), things: Array.from(me.party.drops.values(), i => [i.k, i.x, i.by]).sort((a, b) => a[1] - b[1]),
  })
  return me
}
const numbers = p => [...p.seen.keys()].sort()

for (const [how, strict] of [['over direct links', []], ['through a server', ['one', 'two', 'three', 'four']]]) test(`the walk goes on when the host leaves, ${how}`, async () => {
  const net = internet(), all = ['one', 'two', 'three', 'four'].map((name, i) => page(net, name, 10 * i)), [one, two, three, four] = all
  strict.forEach(name => net.strict.add(name))
  try {
    one.party.start()
    await until(() => one.code)
    for (const p of [two, three]) p.party.start(one.code)
    await until(() => [one, two, three].every(p => p.seen.size === 2), 9000)
    // A town with something in it.
    const fire = makeFire(140, 3, 10, 4)
    Object.assign(fire, { wood: 5, lit: true, heat: 1 })
    one.fires.rekindle([writeFire(fire)])
    one.party.tellFire(writeFire(fire))
    assert.ok(one.ropes.use({ x: 1, y: 11, z: 1, yaw: 0, length: 9 }, one.s ? { x: 1, y: 10, z: 1 } : null))
    one.doors.turn(3, 1)
    one.party.turnDoor(3, 1)
    // Four glasses left in the pot, one on the table, and the log and the car are not where they were.
    const poured = '- 4 02000', moved = '650.1 -140.2 0.3 0 2'
    one.tea.match(poured)
    one.party.tellTea(one.tea.row())
    one.heavy.match(moved)
    // Somebody else has lain in the snow.
    const lain = ['11 0.5 2 9 9 1', '21.5 0.5 1 20 20 4']
    assert.ok(two.party.askAngel(lain[0]) && three.party.askAngel(lain[1]))
    const number = Object.fromEntries([one, two, three].map((p, i) => [i, p.party.slot]))
    three.party.toss({ k: 'sticks', x: 22, y: 10, z: 1, a: 0, s: 7 })
    two.party.toss({ k: 'leaves', x: 12, y: 10, z: 1, a: 0, s: 8 })
    await until(() => [two, three].every(p => p.town().things.length === 2 && p.town().angels.length === 2 && p.town().fires.length && p.town().ropes.length && p.doors.row() === one.doors.row() && p.heavy.row() === moved && p.tea.row() === poured))
    const town = one.town()
    assert.deepEqual([town.fires, town.ropes.length, town.doors[3], town.tea, town.heavy, town.angels], [[[140, 5, true]], 1, '1', poured, moved, lain])

    // Whoever joined second leads now. They may have found their way in either order.
    const heir = [two, three].find(p => p.party.slot === one.party.heir), other = heir === two ? three : two, clock = stopwatch()
    one.party.handOver()
    await until(() => heir.party.leads && other.states.at(-1) === 'connected' && heir.seen.size === 1 && other.town().things.length === 2, 9000)
    const took = clock()
    assert.ok(took < 6000, `they stood there for ${took} ms`)
    assert.deepEqual([heir.news, other.news], [[1, 0, true], [1, 0, false]])
    assert.deepEqual([heir.party.slot, other.party.slot, heir.party.lead, other.party.lead], [1, 2, 1, 1])
    assert.deepEqual([numbers(heir), numbers(other)], [[2], [1]])
    for (const p of [heir, other]) assert.deepEqual(p.town(), town)
    // They all still act on the same town.
    other.s.x = 1
    assert.ok(other.ropes.use({ id: town.ropes[0].id }, { x: 1, y: 10, z: 1 }))
    await until(() => !heir.ropes.ropes.length && !other.ropes.ropes.length)
    // Somebody comes late, by the link that was sent at the beginning.
    four.party.start(one.code)
    await until(() => [four, heir, other].every(p => p.seen.size === 2) && four.party.slot === 0, 9000)
    await until(() => four.town().things.length === 2 && four.town().fires.length === 1 && four.heavy.row() === moved)
    assert.deepEqual({ ...four.town(), ropes: town.ropes }, town)
    assert.deepEqual([numbers(four), numbers(heir), numbers(other)], [[1, 2], [0, 2], [0, 1]])
    assert.deepEqual([one.party.active, one.town().things.length, number[0]], [false, 2, 0])
  } finally {
    all.forEach(p => p.party.leave())
    net.close()
  }
})

test('nobody takes over while the host only refreshes the page', async () => {
  const net = internet(), one = page(net, 'one', 0), two = page(net, 'two', 10)
  let again
  try {
    one.party.start()
    await until(() => one.code)
    two.party.start(one.code)
    await until(() => two.seen.size && one.seen.size)
    const { session } = one.party
    one.party.pause()
    await until(() => two.states.at(-1) === 'returning')
    await wait(2500)
    assert.equal(two.party.session.host, false)
    assert.deepEqual(numbers(two), [0], 'the host still stands where they were')
    again = page(net, 'one', 1)
    again.party.start(session.code, session)
    await until(() => two.states.at(-1) === 'connected' && two.seen.get(0).x === 1, 9000)
    assert.deepEqual([again.party.session.host, two.party.session.host, two.party.slot], [true, false, 1])
  } finally {
    for (const p of [one, two, again]) p?.party.leave()
    net.close()
  }
})
