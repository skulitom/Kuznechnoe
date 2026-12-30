import test from 'node:test'
import assert from 'node:assert/strict'
import { heavyPlay } from '../src/heavy.js'
import { carAt, carBlocks, hutTop, ladder, lid, logHome, logLength, onHut, places, plank, readHeavy, writeHeavy } from '../src/heavyPlan.js'
import { readHeights, readTown } from './townData.mjs'
import { sampler } from '../src/paving.js'
import { leaves } from '../src/doorAudio.js'
import { choose } from '../src/offers.js'
import { roofField } from '../src/roofWalk.js'
import { walker } from '../src/walk.js'
import { position, readPosition } from '../src/walkParty.js'

const { hypot, sin, cos, atan2, PI } = Math
const flat = () => 5
const player = { surface: flat, snowGround: flat, climbing: false, onRoof: false, wallAt: () => false, blockedAt: () => false, scale() {}, stepTo() {} }

// Several people who tell one another where they stand and what they hold.
function party(count = 2, more = {}) {
  const people = Array.from({ length: count }, (_, slot) => {
    const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .3, jump: 0, crouch: 0, burs: 0, immersion: 0 }, own = { ...player, stepTo: at => Object.assign(s, at) }
    return { s, own, slot, others: [] }
  })
  const fires = [{ id: 7, x: 631.7, z: -140, y: 5, wood: 4 }]
  for (const p of people) p.play = heavyPlay({ s: p.s, player: p.own, friends: () => p.others, slot: () => p.slot, guest: () => p.slot > 0, fires: () => fires, feed: f => { f.wood += 12 }, reduced: true, ...more })
  const share = () => {
    for (const p of people) p.others = people.filter(q => q !== p && !q.gone).map(q => {
      const pose = readPosition(JSON.stringify(position({ mealAge: Infinity, fling: Infinity, snowballAge: Infinity, ...q.s }, q.own)))
      assert.ok(pose, 'the pose is understood')
      return { ...pose, slot: q.slot }
    })
    for (const p of people.slice(1)) assert.ok(p.play.match(people[0].play.row()))
  }
  const wait = seconds => { for (let t = 0; t < seconds; t += .05) { share(); for (const p of people) p.play.step(.05) } }
  const goTo = (p, kind, i) => {
    const at = places(kind, p.s.heavy)[i], mid = kind === 'log' ? p.s.heavy.log : kind === 'car' ? carAt(p.s.heavy.car) : lid
    Object.assign(p.s, { x: at.x, z: at.z, yaw: atan2(at.x - mid.x, at.z - mid.z) })
  }
  return { people, fires, wait, goTo, share }
}

test('simultaneous grabs count each grip once, even when the other players arrive in reverse order', () => {
  for (const kind of ['car', 'stone', 'log']) for (const both of [false, true]) {
    const { people, share, goTo } = party(4)
    for (const p of people) {
      goTo(p, kind, both && p.slot === 2 ? 1 : 0)
      assert.equal(p.play.use(), kind)
    }
    share()
    for (const p of people) {
      p.others.reverse()
      p.play.step(.1)
      assert.equal(p.s.hold, p.slot === 0 || both && p.slot === 2 ? kind : null)
      const state = p.s.heavy
      if (kind === 'car') assert.equal(state.crew, both ? 2 : 1)
      if (kind === 'stone') assert.equal(state.stone === 1, both)
      if (kind === 'log') {
        assert.equal(state.lift.every(h => h > .5), both)
        assert.ok(hypot(state.log.x - logHome.x, state.log.z - logHome.z) < .02)
      }
    }
    for (const p of people) for (const q of people) if (p !== q)
      assert.ok(hypot(p.s.x - q.s.x, p.s.z - q.s.z) > .6, kind)
  }
})

test('losing a grip cannot step through a fence', () => {
  const { people, wait, goTo } = party()
  for (const p of people) {
    goTo(p, 'log', 0)
    p.play.use()
  }
  const { own, s } = people[1], { x, z } = s
  const distance = (a, b) => hypot(x - a, z - b)
  own.blockedAt = (a, b) => distance(a, b) > .2 && distance(a, b) < .5
  wait(.15)
  assert.equal(s.hold, null)
  assert.ok(distance(s.x, s.z) <= .2)
})

test('a delayed pull on the log respects the ground between the two footsteps', () => {
  for (const ground of ['fence', 'ditch', 'lake', 'bridge', 'ice', 'step']) {
    const { people: [a, b], goTo, share } = party()
    a.s.heavy.log.a = b.s.heavy.log.a = 0
    for (const p of [a, b]) {
      goTo(p, 'log', p.slot)
      p.play.use()
    }
    const { x } = a.s, middle = u => u > x + .2 && u < x + .8
    a.s.season = ground === 'ice' ? 3 : 0
    a.own.blockedAt = u => ground === 'fence' && middle(u)
    a.own.surface = u => middle(u) && ground === 'ditch' ? 4 : ground === 'step' && u > x + .2 ? 5.2 : 5
    if (['lake', 'bridge', 'ice'].includes(ground))
      a.own.waterAt = u => middle(u) && { level: ground === 'bridge' ? 3 : 5, depth: 1 }
    b.s.x += 1.2
    share()
    a.play.step(.05)
    if (['fence', 'ditch', 'lake'].includes(ground)) assert.equal(a.s.x, x, ground)
    else assert.ok(a.s.x > x + 1, ground)
  }
})

test('one can only rock the car, two push it out, and everybody agrees where it is', () => {
  const { people: [a, b, late], wait, goTo } = party(3)
  goTo(a, 'car', 0)
  goTo(b, 'car', 1)
  assert.equal(a.play.target()?.act, 'car')
  a.play.use()
  assert.equal(a.s.hold, 'car')
  wait(20)
  assert.equal(a.s.heavy.car, 0, 'not on your own')
  assert.ok(carBlocks(0, carAt(0).x, carAt(0).z))
  b.play.use()
  wait(3)
  assert.ok(a.s.heavy.car > .1 && a.s.heavy.car < 1)
  b.play.use()
  assert.equal(b.s.hold, null)
  wait(12)
  assert.equal(a.s.heavy.car, 0, 'it slides back when one of them lets go')
  b.play.use()
  // It pushes whoever stands in front of it along, and the two behind go with it.
  const was = [a, b].map(({ s }) => ({ x: s.x, z: s.z })), way = hypot(carAt(2).x - carAt(1).x, carAt(2).z - carAt(1).z)
  Object.assign(late.s, { x: carAt(1).x + 2.6 * (carAt(2).x - carAt(1).x) / way, z: carAt(1).z + 2.6 * (carAt(2).z - carAt(1).z) / way })
  wait(14)
  for (const [i, { s }] of [a, b].entries()) assert.ok(hypot(s.x - was[i].x, s.z - was[i].z) > .8, `${i} came along`)
  assert.ok(!carBlocks(2, late.s.x, late.s.z), 'nobody is inside it')
  assert.equal(a.s.heavy.car, 2)
  assert.ok(!a.s.hold && !b.s.hold, 'there is nothing left to push')
  assert.equal(late.s.heavy.car, 2)
  assert.ok(!carBlocks(2, carAt(0).x, carAt(0).z) && carBlocks(2, carAt(2).x, carAt(2).z))
  assert.equal(b.play.target(), undefined)
})

test('a guest rolls the car on smoothly, though word of it comes ten times a second, and hears it come free', () => {
  const heard = [], { people, share, goTo } = party(2, { reduced: false, sound: name => heard.push(name) }), [a, b] = people
  for (const [i, p] of people.entries()) {
    goTo(p, 'car', i)
    p.play.use()
  }
  let most = 0
  for (let i = 0; i < 60 * 15; i++) {
    if (i % 6 === 0) share()
    const { x, z } = b.s
    for (const p of people) p.play.step(1 / 60)
    most = Math.max(most, hypot(b.s.x - x, b.s.z - z))
  }
  assert.ok(a.s.heavy.car === 2 && b.s.heavy.car === 2)
  assert.ok(most > 0 && most < .03, `${most} m in one frame`)
  assert.equal(heard.filter(name => name === 'splash').length, 2)
  assert.equal(heard.filter(name => name === 'grasp').length, 2)
  assert.ok(heard.includes('squelch'))
})

test('a running jump ends in front of the car and not inside it', () => {
  for (let i = 0; i < 24; i++) for (const early of [1.5, 2.5, 3.5]) {
    const { x, z } = carAt(0), a = i * PI / 12, s = { mode: 'walk', x: x + 9 * sin(a), z: z + 9 * cos(a), yaw: a, season: 1 }
    const p = walker({ buildings: [], lakes: [] }, s, true, () => 0, () => 0, [], undefined, { blocked: (x, z) => carBlocks(0, x, z) })
    for (let t = 0, jumped; t < 180; t++) {
      if (!jumped && carBlocks(0, s.x - early * sin(a), s.z - early * cos(a))) jumped = p.jump() ?? true
      p.step(1 / 60, 0, -1, true)
      assert.ok(!carBlocks(0, s.x, s.z), `from ${i * 15}°, jumping ${early} m before it`)
    }
  }
})

test('two carry the log to a fire, one alone lifts an end and walks off without it', () => {
  const heard = [], { people: [a, b, late], wait, goTo, fires } = party(3, { sound: name => heard.push(name) })
  goTo(a, 'log', 0)
  a.play.use()
  wait(1)
  assert.ok(a.s.heavy.lift[0] > .1 && a.s.heavy.lift[0] < .25 && !a.s.heavy.lift[1], 'one end off the ground')
  assert.deepEqual(a.play.steer(0, -1), [0, -1])
  assert.equal(a.s.hold, null)
  assert.equal(a.s.heavy.log.x, logHome.x)
  assert.deepEqual(heard, ['grasp', 'logDrop'])
  heard.length = 0
  goTo(a, 'log', 0)
  a.play.use()
  goTo(b, 'log', 1)
  wait(.1)
  // The other end is the only one left.
  assert.equal(b.play.target()?.act, 'log')
  b.play.use()
  wait(1)
  assert.ok(a.s.heavy.lift[0] > .5 && a.s.heavy.lift[1] > .5)
  for (const p of [a, b]) {
    const pace = hypot(...p.play.steer(0, -1))
    for (const [x, z] of [[1, -1], [0, -2], [-1.5, 2], [.3, -.4]]) {
      const [right, back] = p.play.steer(x, z)
      assert.ok(Math.abs(hypot(right, back) - pace * Math.min(1, hypot(x, z))) < 1e-9)
      assert.ok(Math.abs(right * z - back * x) < 1e-9)
    }
  }
  for (let i = 0; i < 600 && hypot(a.s.heavy.log.x - fires[0].x, a.s.heavy.log.z - fires[0].z) > 1.4; i++) {
    for (const p of [a, b]) {
      const dx = fires[0].x - p.s.x, dz = fires[0].z - p.s.z, d = hypot(dx, dz), [, back] = p.play.steer(0, -1)
      assert.ok(back > -1 && back < 0, 'slowly')
      p.s.x -= dx / d * back * .1
      p.s.z -= dz / d * back * .1
    }
    wait(.05)
    assert.ok(hypot(a.s.x - b.s.x, a.s.z - b.s.z) < logLength + 1.2, 'they stay at its ends')
  }
  assert.ok(hypot(late.s.heavy.log.x - a.s.heavy.log.x, late.s.heavy.log.z - a.s.heavy.log.z) < .3)
  assert.equal(a.play.target()?.act, 'feed')
  a.play.use()
  wait(.3)
  assert.equal(fires[0].wood, 16)
  assert.equal(late.s.heavy.log.fire, 7)
  assert.equal(heard.filter(name => name === 'logDrop').length, 3, 'one landing per listener')
  assert.ok(!a.s.hold && !b.s.hold)
  goTo(b, 'log', 1)
  assert.equal(b.play.target(), undefined, 'nobody takes it out of the fire')
  // When it has burnt down there is another one in the forest.
  fires[0].wood = 0
  wait(.2)
  assert.deepEqual([late.s.heavy.log.x, late.s.heavy.log.z, late.s.heavy.log.fire], [logHome.x, logHome.z, 0])
})

test('the host can send the landing before either set of hands lets go on this screen', () => {
  for (const fire of [0, 7]) {
    const { people: [a, b, watching], goTo, wait } = party(3)
    const log = { x: fire ? 631.7 : 641.7, z: -140, a: .5, fire }
    for (const p of [a, b, watching]) Object.assign(p.s.heavy.log, { x: log.x - .6, z: log.z })
    for (const p of [a, b]) {
      goTo(p, 'log', p.slot)
      p.play.use()
    }
    wait(.2)
    for (const p of [b, watching]) {
      const { play, s } = p
      // A new report replaces the earlier one, and a stationary log is never sent twice.
      play.match(writeHeavy({ log: { ...log, x: log.x - .3, fire: 0 }, car: 0 }))
      play.match(writeHeavy({ log, car: 0 }))
      play.step(.05)
      if (fire) {
        assert.equal(s.hold, null)
        assert.deepEqual(s.heavy.log, log)
      } else assert.ok(s.heavy.lift.every(l => l > .5))
      p.others.find(q => q.slot === a.slot).hold = null
      play.step(.05)
      assert.deepEqual(s.heavy.log, log)
      assert.equal(s.hold, !fire && p === b ? 'log' : null)
    }
  }
})

test('taking over before the first frame after a landing does not feed the same log twice', () => {
  let guest = true
  const { people: [a, b], fires: [fire], goTo, wait } = party(2, { guest: () => guest })
  for (const p of [a, b]) {
    Object.assign(p.s.heavy.log, { x: fire.x, z: fire.z })
    goTo(p, 'log', p.slot)
    p.play.use()
  }
  wait(.2)
  fire.wood += 12
  b.play.match(writeHeavy({ log: { ...a.s.heavy.log, fire: fire.id }, car: 0 }))
  guest = false
  b.others = []
  b.play.step(.05)
  assert.equal(fire.wood, 16)
  assert.equal(b.s.heavy.log.fire, fire.id)
})

test('a log carried head first goes on the fire as soon as its end is there', () => {
  const { people: [a, b], wait, goTo, fires: [fire] } = party(2)
  goTo(a, 'log', 0)
  a.play.use()
  goTo(b, 'log', 1)
  wait(.1)
  b.play.use()
  wait(1)
  // One behind the other, on a line that leads to the fire.
  const stand = away => {
    Object.assign(a.s, { x: fire.x + away, z: fire.z })
    Object.assign(b.s, { x: fire.x + away + 2.9, z: fire.z })
    wait(.3)
  }
  stand(3.5)
  assert.equal(a.play.target()?.act, 'release')
  stand(1.6)
  assert.ok(hypot(a.s.heavy.log.x - fire.x, a.s.heavy.log.z - fire.z) > 2.5, 'its middle is still far')
  assert.equal(a.play.target()?.act, 'feed')
  a.play.use()
  wait(.3)
  assert.equal(fire.wood, 16)
})

test('the stone opens for two and closes again, and a friend who leaves lets go', () => {
  const heard = [], { people: [a, b, late], wait, goTo } = party(3, { sound: name => heard.push(name) })
  goTo(a, 'stone', 0)
  a.play.use()
  wait(1)
  assert.ok(late.s.heavy.stone < .12, 'it only rocks')
  assert.deepEqual(heard, ['grasp'])
  goTo(b, 'stone', 1)
  b.play.use()
  wait(1)
  assert.equal(late.s.heavy.stone, 1)
  assert.equal(late.play.hands(late.others.find(p => p.hold)).length, 2)
  b.gone = true
  wait(1)
  assert.ok(late.s.heavy.stone < .12)
  assert.equal(heard.filter(name => name === 'stoneSlide').length, 3)
  assert.equal(heard.filter(name => name === 'stoneDrop').length, 2, 'both remaining listeners hear the drop')
  // Jumping or sitting down lets go as well.
  a.s.jump = .4
  wait(.1)
  assert.equal(a.s.hold, null)
})

test('what the host says about heavy things is checked, and a hold is part of the pose', () => {
  const state = { log: { x: 631.72, z: -140.01, a: -1.2, fire: 3 }, car: 1.5 }
  assert.deepEqual(readHeavy(writeHeavy(state)), state)
  for (const bad of ['', '1 2 3', '1 2 3 4 5 6', '1 2 3 4 x', '99999 0 0 0 0', '1 2 3 .5 0', '1 2 3 0 9', '1 2 3 0 -1', 'NaN 0 0 0 0']) assert.equal(readHeavy(bad), undefined, bad)
  const { people: [a] } = party(1), pose = position({ mealAge: Infinity, fling: Infinity, snowballAge: Infinity, ...a.s, hold: 'car' }, a.own)
  assert.equal(readPosition(JSON.stringify(readPosition(JSON.stringify(pose)))).hold, 'car', 'passed on by the host too')
  assert.ok(!readPosition(JSON.stringify({ ...pose, hold: 'moon' }))?.hold)
})

const town = readTown()
const H = sampler(readHeights())
const corners = [[-4.24, -6.26], [4.24, -6.26], [4.24, 6.26], [-4.24, 6.26]].map(([u, w]) => { const { x, z } = onHut(u, w); return [x, hutTop, z] })
function climber(x, z) {
  const roof = roofField(H), s = { mode: 'walk', x, z, yaw: 0, pitch: 0, season: 1 }
  roof.face(corners)
  const p = walker(town, s, true, H, H, [], roof)
  p.reset()
  return { s, p, roof }
}

test('nobody gets onto the hut alone, but a friend on their shoulders does and lets the ladder down', () => {
  let tries = 0
  for (const [u0, w0, u1, w1] of [[-4.7, -6.8, 4.7, -6.8], [4.7, -6.8, 4.7, 6.8], [4.7, 6.8, -4.7, 6.8], [-4.7, 6.8, -4.7, -6.8]]) for (let t = 0; t <= 1; t += .05) {
    const at = onHut(u0 + (u1 - u0) * t, w0 + (w1 - w0) * t), mid = onHut(0, 0), { s, p } = climber(at.x, at.z)
    s.yaw = atan2(at.x - mid.x, at.z - mid.z)
    p.jump()
    for (let i = 0; i < 30; i++) p.step(.05, 0, -1, true)
    assert.ok(!p.onRoof && !p.climbing, `alone at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`)
    tries++
  }
  assert.ok(tries > 70)
  // From a friend's shoulders by the end wall, where the note is.
  const at = onHut(1.2, -6.75), mid = onHut(1.2, 0), { s, p } = climber(at.x, at.z), y = p.surface(at.x, at.z)
  const mate = { ...position({ ...s, crouch: .67, jump: 0, mealAge: Infinity, fling: Infinity }, p), slot: 1, crouch: .67 }
  s.yaw = atan2(at.x - mid.x, at.z - mid.z)
  p.jump()
  for (let i = 0; i < 16; i++) p.step(.05, 0, 0, false, undefined, false, mate)
  assert.ok(s.onShoulders)
  for (let i = 0; i < 10; i++) p.step(.05, 0, 0, false, undefined, false, { ...mate, crouch: 0 })
  p.jump()
  for (let i = 0; i < 80 && !p.onRoof; i++) p.step(.05, 0, -1, false, undefined, false, { ...mate, crouch: 0 })
  for (let i = 0; i < 40; i++) p.step(.05, 0, 0, false)
  assert.ok(p.onRoof, `up from ${y.toFixed(1)}`)
  Object.assign(s, { x: ladder.top.x, z: ladder.top.z })
  const own = heavyPlay({ s, player: p, reduced: true })
  assert.equal(own.target()?.act, 'lower')
  own.use()
  own.step(.05)
  assert.ok(s.ladderDown && s.ladder === 1)
  assert.equal(own.target()?.act, 'raise')
  assert.ok(leaves.some(l => l.open === 'ladderDown'), 'shared like a door')
})

test('the ladder leads up onto the roof, and there are two places on the bench', () => {
  const { s, p } = climber(ladder.foot.x, ladder.foot.z), own = heavyPlay({ s, player: p, reduced: true })
  s.yaw = ladder.yaw
  assert.equal(own.target(), undefined, 'out of reach until somebody lets it down')
  s.ladderDown = true
  assert.equal(own.target()?.act, 'climb')
  own.use()
  assert.ok(p.climbing)
  for (let i = 0; i < 70; i++) p.step(.05, 0, 0, false)
  assert.ok(p.onRoof && Math.abs(p.surface(s.x, s.z) - hutTop) < .1)
  const front = [-sin(plank.a) * .5, cos(plank.a) * .5].map(v => v * -1)
  Object.assign(s, { x: plank.x + front[0], z: plank.z + front[1] })
  assert.ok(p.seatAction())
  p.toggleSeat()
  assert.ok(s.seat && s.seat.y > hutTop)
  const mine = { ...position({ ...s, mealAge: Infinity, fling: Infinity }, p), slot: 1 }
  p.toggleSeat()
  assert.ok(p.onRoof, 'standing up does not drop them through the roof')
  s.yaw += PI
  assert.ok(p.seatAction([mine]), 'the other half is still free')
})

function onBench(offset = 0, others) {
  const { p, s, roof } = climber(plank.x + sin(plank.a) * .5 + cos(plank.a) * offset,
    plank.z - cos(plank.a) * .5 + sin(plank.a) * offset)
  p.standOnRoof(hutTop)
  assert.ok(p.onRoof && p.toggleSeat(others))
  const pose = position({ ...s, mealAge: Infinity, fling: Infinity }, p)
  return { s, p, roof, pose }
}

test('three guests joining a sitter on the railway hut meet up on the roof', () => {
  const { p, roof, pose } = onBench()
  const sitter = { ...pose, slot: 0 }
  assert.ok(sitter.roof && sitter.y > hutTop)
  const guests = []
  for (const slot of [1, 2, 3]) {
    const at = p.beside(sitter, [], slot)
    assert.ok(at.roof && Math.abs(at.y - hutTop) < .1)
    for (const d of [-.35, .35]) {
      assert.ok(Math.abs(roof.height(at.x + d, at.z) - hutTop) < .1)
      assert.ok(Math.abs(roof.height(at.x, at.z + d) - hutTop) < .1)
    }
    assert.deepEqual(p.beside({ ...sitter, yaw: sitter.yaw - PI }, [], slot), at)
    for (const friend of [sitter, ...guests]) assert.ok(hypot(at.x - friend.x, at.z - friend.z) > .94)
    guests.push(at)
  }
})

test('standing on the railway hut clears a newly occupied exit without stepping off the roof', () => {
  const { s, p } = onBench()
  const { exit } = s.seat
  const friend = { ...exit, roof: true, y: hutTop }
  s.yaw += PI // Looking back must not send the sitter through the bench.
  assert.ok(p.toggleSeat([{ ...friend, x: friend.x + 4, told: friend }]))
  assert.ok(hypot(s.x - friend.x, s.z - friend.z) > .6)
  assert.ok(Math.abs((s.x - exit.x) * sin(plank.a) - (s.z - exit.z) * cos(plank.a)) < .01)
  for (let i = 0; i < 15; i++) p.step(.04, 0, 0, false, undefined, false, [friend])
  assert.ok(p.onRoof && Math.abs(p.surface(s.x, s.z) - hutTop) < .1)
})

test('neighbours on the roof bench can stand together even if two guests block one end', () => {
  const a = onBench(-.6), b = onBench(-.6, [a.pose])
  const { x, z } = a.s.seat.exit
  const guests = [1, 2.1].map(d => ({ x: x + d * cos(plank.a), z: z + d * sin(plank.a), y: hutTop, roof: true }))
  a.p.toggleSeat([b.pose, ...guests])
  b.p.toggleSeat([...guests, a.pose])
  assert.ok(!a.s.seat && !b.s.seat && a.p.onRoof && b.p.onRoof)
  assert.ok(hypot(a.s.x - b.s.x, a.s.z - b.s.z) > .6)
  for (const guest of guests) for (const { s } of [a, b]) assert.ok(hypot(guest.x - s.x, guest.z - s.z) > .6)
})

test('three sitters stand apart even when rounded positions change the nearest free step', () => {
  const middle = onBench(.029), left = onBench(-.61, [middle.pose])
  const right = onBench(.61, [middle.pose, left.pose])
  const sitters = [middle, left, right]
  const standing = [{ x: 496.945, z: 512.309, y: hutTop, roof: true }]
  for (const rider of sitters) {
    const others = sitters.filter(other => other !== rider).map(other => other.pose)
    rider.p.toggleSeat([standing[0], ...others])
    for (const at of standing) assert.ok(hypot(rider.s.x - at.x, rider.s.z - at.z) > .5)
    standing.push(rider.s)
  }
})

test('E takes what is in the middle of the view, and the first in line when two are as close', () => {
  const asked = [], thing = (kind, off) => () => { asked.push(kind); return off == null ? undefined : { kind, off } }
  assert.equal(choose([thing('door', .5), thing('berry', .05)]).kind, 'berry')
  assert.equal(choose([thing('door', .3), thing('berry', .25)]).kind, 'door')
  assert.equal(choose([thing('door', .4), thing('berry', .2)]).kind, 'door', 'neither is really looked at')
  assert.equal(choose([thing('friend'), thing('seat', .12)]).kind, 'seat')
  assert.equal(choose([thing('bottle', .3), thing('seat', .12)]).kind, 'seat', 'a bottle well to the side does not keep anybody from sitting')
  assert.equal(choose([thing('bottle', .15), thing('seat', .12)]).kind, 'bottle')
  assert.equal(choose([thing('backpack', .19), thing('fire', 0)]).kind, 'fire', 'a little to the side is not looked at')
  asked.length = 0
  assert.equal(choose([thing('cat', .09), thing('door', 0)]).kind, 'cat')
  assert.deepEqual(asked, ['cat'])
  assert.equal(choose([thing('cat'), thing('door')]), undefined)
})
