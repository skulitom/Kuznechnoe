import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { fireworks, fuseTime, lifetime, maxPlanted, readPlanted, writePlanted } from '../src/fireworks.js'
import { pocket } from '../src/pocket.js'
import { invitation, walkParty } from '../src/walkParty.js'
import { bounds } from '../src/walk.js'

function launcher(count, friends) {
  const bag = pocket(undefined, () => null)
  const s = { mode: 'walk', x: 100, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, rocket: true }
  const player = { surface: () => 7, snowBlocked: () => false, climbing: false, onRoof: false,
    dropPoint: () => ({ x: s.x - Math.sin(s.yaw) * 1.1, z: s.z - Math.cos(s.yaw) * 1.1, y: 7 }) }
  const sent = []
  const show = fireworks({ s, player, bag, friends, inside: () => false, sound: () => {}, send: shot => sent.push(shot) })
  if (count) bag.takeRockets(count)
  return { bag, s, player, show, sent }
}

test('a row of rockets stands until each one is lit', () => {
  const { bag, s, player, show, sent } = launcher(14)
  const turns = Array.from({ length: maxPlanted }, (_, i) => i * 2 * Math.PI / maxPlanted)
  for (const [i, yaw] of turns.entries()) {
    s.yaw = yaw
    assert.equal(show.target(), undefined, 'nothing here yet, so this plants')
    assert.equal(show.launch(), 'planted')
    assert.equal(s.planted.length, i + 1)
    assert.equal(show.target(), s.planted[i])
  }
  assert.equal(bag.rockets, 2)
  s.x += 5
  assert.equal(show.launch(), 'enough')
  s.x -= 5
  assert.equal(bag.rockets, 2)
  s.yaw = turns[5]
  const lit = show.target()
  assert.equal(show.launch(), 'lit')
  assert.equal(s.planted.length, maxPlanted - 1)
  assert.ok(!s.planted.includes(lit))
  assert.equal(sent[0].x, lit.x)
  assert.equal(show.launch(), undefined, 'a double click neither plants nor lights')
  show.step(.7)
  assert.equal(show.launch(), 'blocked', 'the burning one is still in the way')
  show.step(fuseTime)
  assert.equal(show.launch(), 'planted')
  // Walk away and come back.
  s.x += 40
  assert.equal(show.target(), undefined)
  s.x -= 40
  bag.takeRockets(1)
  while (bag.rockets) bag.useRocket()
  s.rocket = false
  for (let left = maxPlanted; left; left--) {
    const p = s.planted[0]
    s.yaw = Math.atan2(s.x - p.x, s.z - p.z)
    assert.equal(show.launch(), 'lit')
    show.step(.7)
    assert.equal(s.planted.length, left - 1)
  }
  assert.equal(show.launch(), 'empty')
  for (let i = 0; i < 20; i++) show.step(lifetime / 10)
  assert.equal(show.shells.length, 0)
  assert.equal(sent.length, maxPlanted + 1)
  // Something in the way hides one.
  bag.takeRockets(1)
  assert.equal(show.launch(), 'planted')
  player.snowBlocked = () => true
  assert.equal(show.target(), undefined)
  assert.equal(show.launch(), 'closer')
  player.snowBlocked = () => false
  show.take(show.target())
  assert.deepEqual(s.planted, [])
})

test('rockets can stand a step apart without lighting the last one', () => {
  const { s, show } = launcher(6)
  for (let i = 0; i < 6; i++) {
    s.yaw = i * 20 * Math.PI / 180
    assert.equal(show.launch(), 'planted')
  }
  assert.equal(s.planted.length, 6)
})

test('a free hand lights the nearest rocket without careful aim', () => {
  const { s, show } = launcher(3)
  assert.equal(show.launch(), 'planted')
  s.yaw = .8
  assert.equal(show.target(), undefined, 'with a rocket in hand this plants the next one')
  s.rocket = false
  assert.equal(show.target(), s.planted[0])
  s.yaw = Math.PI
  assert.equal(show.target(), undefined)
})

test("leave space for friends' rockets, even when their row changes under your aim", () => {
  const friends = [{ slot: 1 }, { slot: 2 }]
  const { s, player, show, bag } = launcher(3, () => friends)
  const spot = turn => ({ x: s.x - Math.sin(turn) * 1.2, z: s.z - Math.cos(turn) * 1.2, y: 7 })
  player.dropPoint = spot
  friends[1].planted = [{ ...spot(0), rare: 3 }]
  assert.equal(show.target(), undefined, "can't light someone else's rocket")
  assert.equal(show.launch(), 'planted')
  assert.deepEqual(s.planted, [spot(.35)], 'try the open side')
  show.take(s.planted[0])

  friends[0].planted = [.35, -.35, .7, -.7].map(spot)
  assert.equal(show.launch(), 'blocked')
  assert.equal(bag.rockets, 2)
  assert.deepEqual(s.planted, [])
  friends[1].planted = [{ ...spot(0), y: 11 }]
  assert.equal(show.launch(), 'planted')
  assert.deepEqual(s.planted, [spot(0)], 'a rocket upstairs leaves the ground free')
})

test('planted rockets fit one message and bad lists are ignored', () => {
  const points = Array.from({ length: maxPlanted }, (_, i) => ({ x: bounds.west + i + .1234567, y: 123.4567891, z: bounds.north + i + .7654321 }))
  const text = writePlanted(points)
  assert.ok(('from 3 planted ' + text).length <= 440)
  const read = readPlanted(text)
  assert.equal(read.length, maxPlanted)
  assert.ok(read.every((p, i) => Math.abs(p.x - points[i].x) < .001 && Math.abs(p.z - points[i].z) < .001))
  assert.deepEqual(readPlanted('[]'), [])
  for (const bad of ['', '{}', 'null', '[1]', '[[1,2]]', '[[1e9,5,0]]', '[[100,5,null]]', JSON.stringify(Array(maxPlanted + 1).fill([100, 7, 0]))])
    assert.equal(readPlanted(bad), undefined, bad)
})

function connection() {
  const c = new EventEmitter()
  c.serialization = 'raw'
  c.open = true
  c.out = []
  c.send = m => c.out.push(m)
  c.close = () => {}
  return c
}
test('the host passes on throws and standing rockets, also to people who join later', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1000 })
  const peer = Object.assign(new EventEmitter(), { open: true, destroyed: false, destroy() {} })
  let token
  const own = [], throws = [], standing = []
  const base = { x: 100, y: 7, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
  const party = walkParty({ makePeer: () => peer, sample: () => base, receive() {}, planted: () => own,
    changed: (_, code) => { token = code ?? token }, onCracker: shot => throws.push(shot), onPlanted: (points, slot) => standing.push([slot, points.length]) })
  await party.start()
  peer.emit('open')
  const planted = c => c.out.filter(m => m.includes('planted '))
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    t.mock.timers.tick(80)
    assert.deepEqual(planted(c), [], 'too early for them to accept')
    c.emit('data', JSON.stringify(base))
    t.mock.timers.tick(80)
    return c
  }
  const a = join(), b = join()
  assert.deepEqual(planted(a), [])
  const shot = { kind: 1, x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -5, left: 4, seed: 9, at: 1000 }
  a.emit('data', 'cracker ' + JSON.stringify(shot))
  a.emit('data', 'cracker ' + JSON.stringify(shot))
  assert.equal(throws.length, 1)
  assert.ok(b.out.includes('from 1 cracker ' + JSON.stringify(shot)))
  assert.ok(!a.out.some(m => m.includes('cracker')))
  a.emit('data', 'planted [[100,7,1],[101,7,1]]')
  a.emit('data', 'planted [[1e9,7,1]]')
  assert.deepEqual(standing, [[1, 2]])
  own.push({ x: 90, y: 7, z: 0 })
  t.mock.timers.tick(240)
  assert.deepEqual(planted(b), ['from 1 planted [[100,7,1],[101,7,1]]', 'planted [[90,7,0]]'])
  assert.deepEqual(planted(a), ['planted [[90,7,0]]'])
  const c = join()
  assert.deepEqual(planted(c), ['from 1 planted [[100,7,1],[101,7,1]]', 'planted [[90,7,0]]'])
  assert.ok(c.out.findIndex(m => m.startsWith('from 1 {')) < c.out.findIndex(m => m.startsWith('from 1 planted')))
  a.emit('data', 'planted []')
  own.length = 0
  t.mock.timers.tick(80)
  assert.equal(planted(b).at(-2), 'from 1 planted []')
  assert.equal(planted(b).at(-1), 'planted []')
  // Whoever takes the free place starts with nothing standing.
  a.emit('data', 'planted [[100,7,1]]')
  t.mock.timers.tick(80)
  a.emit('close')
  assert.equal(b.out.at(-1), 'left 1')
  const d = join()
  d.emit('data', 'planted [[100,7,1]]')
  t.mock.timers.tick(80)
  assert.equal(planted(b).at(-1), 'from 1 planted [[100,7,1]]')
  party.leave()
})
