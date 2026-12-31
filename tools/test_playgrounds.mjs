import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { walker } from '../src/walk.js'
import { worldCamera } from '../src/worldCamera.js'
import { playgrounds } from '../src/playgrounds.js'
import { benchAngle } from '../src/playgroundPlan.js'
import { rides, pointOn, seatAt, turn } from '../src/ridePlan.js'
import { passOn, position, readPosition, shorten } from '../src/walkParty.js'
import { readPlay, writePlay } from '../src/ridePose.js'

const H = () => 21, dt = 1 / 60
function visitor(slot, key, seat = 0) {
  const s = { mode: 'walk', pitch: .28, jump: 0, immersion: 0, crouch: 0, fling: Infinity }
  const others = [], angles = {}, events = []
  const hinges = new Map(Object.keys(rides).map(name => [name, q => { angles[name] = q }]))
  const player = {
    surface: H, onRoof: false, climbing: false, start: (x, z) => ({ x, z }),
    rest(at) { Object.assign(s, { seat: at, x: at.x, z: at.z, yaw: at.yaw, pitch: at.pitch }) },
    toggleSeat() { Object.assign(s, s.seat.exit); s.seat = null },
  }
  const yard = playgrounds({ s, H, player, hinges, friends: () => others, slot: () => slot,
    blocked: () => events.push('lost'), sound: name => events.push(name) })
  function stand(key, seat) {
    const r = rides[key], angle = benchAngle(seat)
    const at = r.track ? pointOn(r, r.track.steps[0][0] - 1.2, 0, 0, 0, -Math.PI / 2)
      : key === 'roundabout' ? pointOn(r, 2 * Math.cos(angle), 2 * Math.sin(angle), 0, 0, Math.PI / 2 - angle)
        : pointOn(r, key === 'seesaw' ? seat ? 1.38 : -1.38 : r.u, 1.28)
    Object.assign(s, at)
  }
  stand(key, seat)
  const send = () => {
    const row = JSON.stringify(position(s, player))
    assert.ok(row.length < 420)
    const pose = readPosition(passOn(shorten(row), readPosition(shorten(row), true)))
    assert.ok(pose)
    assert.equal(pose.play?.key, s.seat?.play?.key)
    return { ...pose, slot }
  }
  function see(...players) {
    others.length = 0
    for (const p of players) if (p.slot !== slot) others.push(p.send())
  }
  function use(act) {
    const what = yard.target()
    assert.equal(what?.act, act, key)
    assert.equal(what.key, key)
    assert.ok(yard.use(what))
  }
  return { s, slot, yard, player, others, events, angles, send, see, use, stand,
    step: (back = 0, right = 0) => yard.step(dt, right, back) }
}

test('each actual playground has an approach and a safe way back to walking', () => {
  for (const [key, ride] of Object.entries(rides)) for (let i = 0; i < ride.count; i++) {
    const a = visitor(0, key, i)
    a.use(ride.track ? 'slide' : 'sit')
    assert.equal(a.s.seat.play.seat, i)
    for (let j = 0; j < 300; j++) {
      a.step(-1)
      if (!(j % 5)) a.send()
    }
    if (ride.track) {
      assert.ok(!a.s.seat)
      assert.ok(a.events.includes('land'))
      const foot = pointOn(ride, ride.track.chute.at(-1)[0], 0)
      assert.ok(Math.hypot(foot.x - a.s.x, foot.z - a.s.z) >= .8)
      assert.ok(!a.yard.target())
    } else {
      assert.equal(a.s.seat.play.q, a.angles[key])
      a.yard.leave()
      assert.ok(!a.s.seat)
    }
  }
})

test('a simultaneous claim keeps one occupant and returns the other to open ground', () => {
  const a = visitor(0, 'hillRight'), b = visitor(1, 'hillRight')
  a.use('sit')
  b.use('sit')
  a.see(b)
  b.see(a)
  a.step()
  b.step()
  assert.ok(a.s.seat)
  assert.ok(!b.s.seat)
  assert.deepEqual(b.events, ['sit', 'lost'])
  assert.equal(b.yard.target().act, 'push')
  a.see()
  for (let i = 0; i < 100; i++) a.step(-1)
  assert.ok(Math.abs(a.s.seat.play.q) > .02)
})

test('simultaneous riders keep every seat on one roundabout and settle in a single exchange', () => {
  for (const seats of [[0, 0, 0, 0], [1, 1, 3, 3], [3, 2, 2, 2]]) {
    const party = seats.map((seat, slot) => visitor(slot, 'roundabout', seat))
    for (const p of party) p.use('sit')
    // Nobody has heard back yet. Deliver the four poses in reverse order.
    for (const p of party) p.see(...party.slice().reverse())
    for (const p of party) p.step()
    const after = party.map(p => p.send().play.seat)
    assert.deepEqual([...after].sort(), [0, 1, 2, 3])
    seats.forEach((seat, slot) => {
      if (seats.indexOf(seat) === slot) assert.equal(after[slot], seat)
    })
    for (const p of party) p.see(...party)
    for (let i = 0; i < 40; i++) for (const p of party) p.step(-1)
    for (const p of party) {
      assert.equal(p.s.seat.play.seat, after[p.slot])
      assert.deepEqual(p.events, ['sit'])
    }
  }
})

test('a simultaneous seesaw start fills the opposite end and leaves the third player on the ground', () => {
  const a = visitor(0, 'seesaw', 1), b = visitor(1, 'seesaw', 1), c = visitor(2, 'seesaw', 1)
  for (const p of [a, b, c]) p.use('sit')
  for (const p of [a, b, c]) p.see(c, b, a)
  for (const p of [a, b, c]) p.step()
  assert.equal(a.send().play.seat, 1)
  assert.equal(b.send().play.seat, 0)
  assert.ok(!c.send().play)
  assert.deepEqual(c.events, ['sit', 'lost'])
  assert.ok(Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z) > 2.5)
})

test('friends displaced from one ride land apart even before they hear about each other', () => {
  for (const [key, ride] of Object.entries(rides)) {
    if (ride.count === 4) continue
    const party = [0, 1, 2, 3].map(slot => visitor(slot, key, slot < ride.count ? slot : 0))
    for (const p of party) p.use(ride.track ? 'slide' : 'sit')
    for (const p of party) p.see(...party.slice(0, ride.count))
    for (const p of party) p.step()
    for (const p of party.slice(ride.count)) {
      assert.ok(!p.s.seat, key)
      for (const q of party) if (q !== p) assert.ok(Math.hypot(p.s.x - q.s.x, p.s.z - q.s.z) > .62, key)
    }
  }
})

test('a swing already in motion leaves room for two friends getting off on the same frame', () => {
  const [a, b, c] = [0, 1, 2].map(slot => visitor(slot, 'hillLeft'))
  for (const p of [a, b, c]) {
    p.use('sit')
    p.s.seat.play.q = .44
    Object.assign(p.s, seatAt(p.s.seat.play, H()))
  }
  b.see(a)
  c.see(a)
  b.step()
  c.step()
  assert.ok(!b.s.seat && !c.s.seat)
  assert.ok(Math.hypot(b.s.x - c.s.x, b.s.z - c.s.z) > .62)
})

test('a late claim continues from the camera mid-glide, including when no seat is free', () => {
  for (const key of ['hillLeft', 'seesaw', 'roundabout']) {
    const first = visitor(0, key), { s, others } = visitor(1, key)
    Object.assign(s, { season: 1, bob: 0 })
    const player = walker({ buildings: [], lakes: [], roads: [] }, s, false, H, H)
    const camera = new PerspectiveCamera()
    const view = worldCamera(camera, { H, floor: player.surface, cats: { draw: () => 65 } })
    const yard = playgrounds({ s, H, player, friends: () => others, slot: () => 1 })
    first.use('sit')
    assert.ok(yard.use(yard.target()))
    s.seatMotion.remaining = .72
    view.place(s, 0)
    const position = camera.position.clone(), angle = camera.quaternion.clone()
    others.push(first.send())
    yard.step(0)
    assert.equal(s.seat?.play?.seat, key === 'hillLeft' ? undefined : 1)
    view.place(s, 0)
    assert.ok(camera.position.distanceTo(position) < .001, key)
    assert.ok(camera.quaternion.angleTo(angle) < .001, key)
  }
})

test('one push over a repeated relay makes one impulse on the right swing', () => {
  const a = visitor(1, 'hillLeft'), b = visitor(0, 'hillLeft'), c = visitor(2, 'hillRight')
  a.use('sit')
  c.use('sit')
  b.see(a, c)
  b.use('push')
  // Do not replace Push with a high five or another seat for half a
  // second between shoves, or allow rapid taps to multiply a shove.
  assert.equal(b.yard.target().act, 'push')
  assert.equal(b.yard.use(b.yard.target()), false)
  assert.equal(b.s.nudge.slot, a.slot)
  for (let i = 0; i < 60; i++) {
    a.see(b, c)
    c.see(b, a)
    a.step()
    b.step()
    c.step()
  }
  assert.ok(a.s.seat.play.q > .2)
  assert.equal(c.s.seat.play.q, 0)
  assert.equal(a.events.filter(e => e === 'push').length, 1)
  assert.ok(!b.s.nudge)
  b.use('push')
  a.see(b)
  a.step()
  assert.equal(a.events.filter(e => e === 'push').length, 2)
})

test('two visitors in one slot can each give a first push, even between frames', () => {
  const rider = visitor(1, 'hillLeft')
  rider.use('sit')
  for (const count of [1, 2]) {
    const friend = visitor(0, 'hillLeft'), visit = {}
    friend.see(rider)
    friend.use('push')
    assert.equal(friend.s.nudge.seq, 1)
    for (let i = 0; i < 10; i++) {
      const told = friend.send()
      // The same shove can briefly disappear from a jumping pose.
      if (i === 4) delete told.nudge
      rider.others[0] = { slot: friend.slot, visit, told }
      rider.step()
    }
    assert.equal(rider.events.filter(e => e === 'push').length, count)
  }
})

test('a push aimed at the last rider cannot be used on a new arrival in the same seat', () => {
  const friend = visitor(0, 'hillLeft'), first = visitor(1, 'hillLeft'), next = visitor(1, 'hillLeft')
  first.use('sit')
  next.use('sit')
  friend.others[0] = { slot: 1, visit: {}, told: first.send() }
  const what = friend.yard.target()
  assert.equal(what.act, 'push')
  friend.others[0] = { slot: 1, visit: {}, told: next.send() }
  assert.equal(friend.yard.use(what), false)
  assert.equal(friend.s.nudge, undefined)
  friend.use('push')
})

test('a push reaches each roundabout seat after half a turn, but not from across the yard', () => {
  const ride = rides.roundabout
  for (let seat = 0; seat < ride.count; seat++) {
    const a = visitor(0, 'roundabout', seat), b = visitor(1, 'roundabout', seat)
    a.use('sit')
    for (let i = 0; i < 300 && Math.cos(a.s.seat.play.q) > -.98; i++) a.step(0, 1)
    assert.ok(Math.cos(a.s.seat.play.q) <= -.98)
    const angle = benchAngle(seat) + a.s.seat.play.q
    const stand = radius => Object.assign(b.s, pointOn(ride, radius * Math.cos(angle), radius * Math.sin(angle), 0, 0, Math.PI / 2 - angle))
    stand(2.8)
    b.see(a)
    b.step()
    b.use('push')
    a.see(b)
    a.step()
    assert.equal(a.events.filter(e => e === 'push').length, 1)
    stand(5)
    assert.equal(b.send().nudge, undefined)
  }
})

test('two riders and a late spectator see one board even with missed positions', () => {
  for (const key of ['seesaw', 'roundabout']) {
    const a = visitor(0, key), b = visitor(1, key, key === 'seesaw' ? 1 : 2), c = visitor(3, key)
    a.use('sit')
    b.see(a)
    b.use('join')
    for (let i = 0; i < 450; i++) {
      if (i % 5 === 0 && (i < 128 || i > 152)) {
        a.see(b)
        b.see(a)
        if (i >= 180) c.see(a, b)
      }
      a.step()
      b.step(-1)
      c.step()
      if (i > 190) {
        assert.ok(Math.abs(turn(a.angles[key] - b.angles[key])) < .08)
        assert.ok(Math.abs(turn(a.angles[key] - c.angles[key])) < .08)
        for (const p of c.others) {
          const shown = c.yard.shown(p)
          const here = seatAt({ ...p.play, q: c.angles[key] }, H())
          assert.equal(shown.x, here.x)
          assert.equal(shown.y, here.y)
          assert.equal(shown.z, here.z)
          assert.equal(shown.seatYaw, here.yaw)
        }
      }
    }
    const before = b.angles[key]
    b.see()
    b.step(-1)
    assert.ok(Math.abs(turn(b.angles[key] - before)) <= .03)
    for (let i = 0; i < 120; i++) b.step(-1)
    assert.ok(b.s.seat)
  }
})

test('losing sight of a push, losing a seat and malformed attachments cannot move another player', () => {
  const a = visitor(0, 'seesaw'), b = visitor(1, 'seesaw')
  const target = b.yard.target()
  a.use('sit')
  b.see(a)
  assert.equal(b.yard.use(target), false)
  const pose = a.send(), row = writePlay(pose.play)
  for (const invalid of [null, 5, [], [0, 0, 0], [-1, 0, 0, 0], [999, 0, 0, 0], [row[0] + 2, 0, 0, 0],
    [row[0], 205, 1, 1], [row[0], 0, 9999, 0], [row[0], 0, 0, -2], [row[0], null, 0, 0]]) {
    assert.equal(readPlay(invalid, pose), undefined)
  }
  assert.ok(!readPlay(row, { ...pose, z: pose.z + .25 }))
  const raw = JSON.stringify({ ...position(a.s, a.player), x: 480 })
  assert.ok(!readPosition(passOn(raw)).play)
})

test('stepping off during the forward stroke keeps the direction of travel', () => {
  const a = visitor(0, 'hillLeft')
  a.use('sit')
  for (let i = 0; i < 38; i++) a.step(-1)
  assert.ok(a.s.seat.play.q > .05)
  a.s.yaw += .6
  const yaw = a.s.yaw
  a.yard.leave()
  assert.ok(Math.abs(turn(a.s.yaw - yaw)) < 1e-6)
})

test('an unattended control cannot keep a swing pumping, or override an active passenger', () => {
  const a = visitor(0, 'roundabout', 0), b = visitor(1, 'roundabout', 2)
  a.use('sit')
  a.step(-1)
  b.see(a)
  b.use('join')
  b.others[0].busy = 'away'
  for (let i = 0; i < 140; i++) b.step(0, -1)
  assert.ok(b.s.seat.play.v < -1)
  const swing = visitor(0, 'street'), friend = visitor(1, 'street')
  swing.use('sit')
  for (let i = 0; i < 300; i++) swing.step(-1)
  friend.see(swing)
  friend.others[0].busy = 'away'
  for (let i = 0; i < 3900; i++) friend.step()
  assert.equal(friend.angles.street, 0)
})

test('the mechanism makes one sound per stroke, once down the chute and none at rest', () => {
  for (const [key, cue] of [['hillLeft', 'chainSwing'], ['seesaw', 'rockBoard'], ['roundabout', 'turnHub'], ['tower', 'downSlide']]) {
    const a = visitor(0, key)
    a.use(key === 'tower' ? 'slide' : 'sit')
    if (key === 'hillLeft' || key === 'roundabout') {
      for (let j = 0; j < 90; j++) a.step()
      assert.deepEqual(a.events, ['sit'])
    }
    for (let j = 0; j < 430; j++) a.step(-1)
    const n = a.events.filter(name => name === cue).length
    assert.ok(n > 0 && n < 11, `${key} made ${n} sounds`)
    if (key === 'tower') assert.equal(n, 1)
  }
})
