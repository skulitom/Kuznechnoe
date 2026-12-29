// Ropes on the cliffs: where one lies and hangs, who can climb it, and how friends share it.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { cragField } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { food, foodIds, single } from '../src/foodPlan.js'
import { sampler } from '../src/paving.js'
import { apart, edgeAhead, furthest, knotHigh, least, ropePath, ropeSpot } from '../src/ropePath.js'
import { longestRope, mostRopes, readKnot, readRope, ropeId, writeKnot, writeRope } from '../src/ropePlan.js'
import { ropePlay } from '../src/ropes.js'
import { ropeShape, thrown } from '../src/ropeView.js'
import { cragFaces } from '../src/rockWork.js'
import { walker } from '../src/walk.js'

const { abs, atan2, cos, hypot, max, min, sin, PI } = Math
const none = -Infinity
// A cliff that is `tall` high and faces +z, with an overhang or a ledge on demand. The rock has no
// holds at all, so whoever gets up has the rope to thank.
function cliff(tall = 12, { out = () => 0, ledge } = {}) {
  const front = y => max(0, out(y)), quads = []
  const quad = (a, b, c, d) => quads.push([a, b, c], [a, c, d])
  for (let y = 0; y < tall - 1e-9; y += .25) quad([-8, y, front(y)], [8, y, front(y)], [8, y + .25, front(y + .25)], [-8, y + .25, front(y + .25)])
  quad([-8, tall, front(tall)], [8, tall, front(tall)], [8, tall, -20], [-8, tall, -20])
  if (ledge) {
    const [y, deep] = ledge
    quad([-8, y - .4, deep], [8, y - .4, deep], [8, y, deep], [-8, y, deep])
    quad([-8, y, deep], [8, y, deep], [8, y, 0], [-8, y, 0])
  }
  const level = (x, z) => z <= front(tall) ? tall : ledge && z <= ledge[1] ? ledge[0] : 0
  return { level, faces(x0, y0, z0, x1, y1, z1, add) {
    for (const [a, b, c] of quads) if (min(a[1], b[1], c[1]) <= y1 && max(a[1], b[1], c[1]) >= y0 && min(a[2], b[2], c[2]) <= z1 && max(a[2], b[2], c[2]) >= z0) add(...a, ...b, ...c, 0)
  }, floorAt: (x, z, y) => {
    let best = none
    for (const h of [0, tall, ledge?.[0]]) if (h !== undefined && h <= y && h > best && level(x, z) >= h) best = h
    return best
  } }
}
const grove = [{ x: .4, z: -3, foot: 12, r: .14 }, { x: -3, z: -6, foot: 12, r: .2 }, { x: .1, z: -1.4, foot: 12, r: .04 }]
const near = list => (x, z, reach) => list.filter(t => hypot(t.x - x, t.z - z) < reach)

// The real walker on that cliff, with the real rope play.
function climb(rock = cliff(), { trees = grove, at = { x: 0, z: -.4, yaw: PI }, s: more, ...rest } = {}) {
  const s = { mode: 'walk', pitch: .5, season: 1, weather: 'clear', ...at, ...more }, news = []
  let play
  const player = walker({ buildings: [], lakes: [], roads: [] }, s, false, rock.level, rock.level, [], null, { chance: () => .5,
    rock: { near: () => true, faces: rock.faces, wet: () => 0, tell: kind => news.push(kind), ropes: (...v) => play.knots(...v), ropeBy: (...v) => play.by(...v) } })
  player.start(at.x, at.z, at.yaw, false, true)
  Object.assign(s, { yaw: at.yaw, pitch: .5 })
  const bag = { count: 1 }
  play = ropePlay({ s, player, trees: near(trees), faces: rock.faces, canTie: () => bag.count > 0,
    gain: () => bag.count++, spend() { bag.count--; if (s.food === ropeId) s.food = null }, ...rest })
  s.food = ropeId
  const run = (time, back = 0, fast = false, until = () => false) => {
    let t = 0
    for (; t < time && !until(); t += 1 / 60) {
      player.step(1 / 60, 0, back, fast)
      play.step(1 / 60)
    }
    return t
  }
  const height = () => player.surface(s.x, s.z) + s.jump
  return { s, player, play, news, bag, run, height, look: yaw => { s.yaw = yaw } }
}

test('a rope lies over the ground to the edge, hangs down and has a knot for every grip', () => {
  const rock = cliff(), path = ropePath({ x: 0, y: 12.75, z: -3, yaw: PI, length: 30 }, rock, .14)
  assert.ok(abs(path.drop - 12) < .05 && path.end.landed && abs(path.lip.z) < .05)
  assert.ok(abs(path.spare - (30 - 12 - hypot(2.86, .74))) < .3, 'what is left lies at the foot')
  const hanging = path.knots.filter(k => k.y < 11.9)
  for (let i = 1; i < hanging.length; i++) assert.ok(abs(hypot(hanging[i].y - hanging[i - 1].y, hanging[i].z - hanging[i - 1].z) - apart) < .02)
  assert.ok(hanging.every(k => k.z >= 0 && k.z < .05), 'close to the rock')
  // No rope goes through a bulge: it is led out round it and hangs plumb below.
  const bulge = ropePath({ x: 0, y: 12.75, z: -3, yaw: PI, length: 30 }, cliff(12, { out: y => 1.2 * max(0, 1 - abs(y - 7) / 2.5) }), .14)
  for (const p of bulge.points) if (p.y > 7.1 && p.y < 11.9) assert.ok(p.z >= 1.2 * max(0, 1 - abs(p.y - 7) / 2.5) - .03, `${p.y} ${p.z}`)
  assert.ok(bulge.points.filter(p => p.y < 6.8 && p.y > .1).every(p => abs(p.z - 1.2) < .06))
  // Over a ledge it runs on down.
  const stepped = ropePath({ x: 0, y: 12.75, z: -3, yaw: PI, length: 30 }, cliff(12, { ledge: [5, 1.1] }), .14)
  assert.ok(stepped.end.landed && stepped.end.y < .1 && abs(stepped.end.z - 1.1) < .1)
  // A short one ends in the air.
  const short = ropePath({ x: 0, y: 12.75, z: -3, yaw: PI, length: 9 }, rock, .14)
  assert.ok(!short.end.landed && abs(short.used - 9) < .05 && short.end.y > 5)
  assert.equal(ropePath({ x: 0, y: .75, z: 5, yaw: PI, length: 30 }, rock, .14), undefined, 'on level ground it hangs nowhere')
})

test('it is tied to a stout tree close behind whoever looks over the edge', () => {
  const rock = cliff(), at = { x: 0, y: 12, z: -.4, yaw: PI }
  assert.ok(abs(edgeAhead(at, rock.floorAt).z) <= .5 && !edgeAhead({ ...at, z: -3 }, rock.floorAt))
  const spot = ropeSpot(at, rock, near(grove))
  assert.deepEqual([spot.rope.x, spot.rope.z, spot.rope.y], [.4, -3, 12 + knotHigh], 'not to the sapling, and not to the one far off')
  assert.ok(hypot(spot.path.lip.x, spot.path.lip.z) < .3, 'it goes over right where they stand')
  assert.equal(ropeSpot(at, rock, () => []), 'bare')
  assert.equal(ropeSpot({ ...at, z: -6 }, rock, near(grove)), undefined, 'nobody stands at an edge there')
  assert.equal(ropeSpot({ ...at, yaw: 0 }, rock, near(grove)), undefined, 'nor looks at one')
  assert.equal(ropeSpot(at, rock, near([{ x: 0, z: -.7 - furthest, foot: 12, r: .2 }])), 'bare')
  const low = cliff(1.6)
  assert.ok(!ropeSpot({ ...at, y: 1.6 }, low, near([{ x: .4, z: -3, foot: 1.6, r: .2 }]))?.rope, `less than ${least} m needs no rope`)
})

test('a pocket rope can be tied with empty hands or another item selected, exactly once', () => {
  for (const held of [null, 'alenka']) {
    const { play, bag, s } = climb()
    s.food = held
    const here = play.target()
    assert.equal(here.act, 'tie')
    assert.equal(s.food, held)
    assert.equal(play.act(here), 'tie')
    assert.equal(play.act(here), undefined)
    assert.equal(play.target().act, 'down')
    assert.deepEqual([bag.count, s.food, play.ropes.length], [0, held, 1])
  }
})

test('a pocket rope needs a free walker, the same valid edge and a rope still in stock', () => {
  const { play, bag, s, look } = climb()
  s.food = null
  const offer = play.target()
  for (const field of ['swimming', 'hold', 'seat', 'binoculars', 'jump', 'ride', 'onShoulders']) {
    s[field] = true
    assert.equal(play.target(), undefined, field)
    assert.equal(play.act(offer), undefined)
    s[field] = false
  }
  look(0)
  assert.equal(play.target(), undefined)
  assert.equal(play.act(offer), undefined)
  assert.equal(bag.count, 1)
  look(PI)
  bag.count = 0
  assert.equal(play.target(), undefined)
  assert.equal(play.act(offer), undefined)
  assert.equal(play.ropes.length, 0)
  const bare = climb(cliff(), { trees: [] })
  bare.s.food = null
  assert.equal(bare.play.target(), undefined)
})

test('a sloping approach can reach the rope from above but not from a lower shelf or a distant edge', () => {
  const rock = cliff(), s = { mode: 'walk', x: 0, z: -.4, yaw: PI }
  let height = 13.75
  const play = ropePlay({ s, faces: rock.faces, player: { surface: () => height, floor: rock.floorAt } })
  play.restore([writeRope({ id: 1, x: 0, y: 12 + knotHigh, z: -3, yaw: PI, length: longestRope })])
  assert.equal(play.target().act, 'down')
  height = 10.25
  assert.equal(play.target(), undefined)
  height = 14.2
  assert.equal(play.target(), undefined)
  height = 12
  s.z = -1.9
  assert.equal(play.target(), undefined)
})

test('down and up a wall without a single hold, slowly or in one long run', () => {
  const t = climb()
  assert.equal(t.play.target().act, 'tie')
  assert.equal(t.play.act(t.play.target()), 'tie')
  assert.deepEqual([t.bag.count, t.s.food, t.play.ropes.length], [0, null, 1])
  assert.equal(t.play.target().act, 'down')
  assert.equal(t.play.act(t.play.target()), 'down')
  t.run(1)
  assert.ok(t.s.climb && t.height() < 11 && t.height() > 9.5, `hands on the rope below the edge, at ${t.height()}`)
  const slow = t.run(20, 1, false, () => !t.s.climb)
  assert.ok(slow > 5 && slow < 11, `down in ${slow} s`)
  assert.ok(t.height() < .1 && !t.news.includes('fall') && !t.news.includes('slip'))
  // Up again, hand over hand.
  t.look(0)
  assert.equal(t.play.target().act, 'up')
  t.play.act(t.play.target())
  t.run(.6)
  const up = t.run(20, -1, false, () => t.height() > 11.9 && !t.s.climb && !t.player.climbing)
  assert.ok(up > 5 && up < 13, `up in ${up} s`)
  assert.ok(t.s.arms > .5)
  // And down in leaps, with the rope running through both hands.
  t.look(PI)
  t.run(.3)
  t.news.length = 0
  assert.equal(t.play.act(t.play.target()), 'down')
  t.run(1)
  const fast = t.run(20, 1, true, () => !t.s.climb)
  assert.ok(fast > 2.4 && fast < 4.5, `down in ${fast} s`)
  assert.ok(t.news.filter(k => k === 'kick').length >= 2)
  assert.ok(!t.s.sore, 'and nobody gets hurt')
})

test('a jump beside a rope catches it, and tired arms rest in it instead of letting go', () => {
  const t = climb()
  t.play.act(t.play.target())
  t.play.act(t.play.target())
  t.run(1)
  t.run(20, 1, true, () => !t.s.climb)
  t.look(0)
  t.player.jump()
  t.run(.5, -1)
  assert.ok(t.s.climb?.rope, 'caught in the air')
  t.run(2, -1)
  t.s.arms = .02
  t.run(1.5, -1)
  assert.ok(t.s.climb && t.news.includes('hang') && !t.news.includes('fall'))
  const hung = t.height()
  t.run(.5, -1)
  assert.ok(abs(t.height() - hung) < .05, 'no further until the arms have rested')
  t.run(12, -1, false, () => t.height() > hung + 1)
  assert.ok(t.height() > hung + 1, 'and then on')
})

test('it is taken back at its tree, but not while somebody hangs on it', () => {
  const friends = [], t = climb(cliff(), { friends: () => friends })
  t.play.act(t.play.target())
  Object.assign(t.s, { x: .4, z: -1.8, yaw: 0 })
  assert.equal(t.play.target().act, 'untie')
  friends.push({ slot: 2, x: .2, z: .4, y: 5, grip: '…' })
  assert.ok(!t.play.act(t.play.target()))
  friends.pop()
  assert.equal(t.play.act(t.play.target()), 'untie')
  assert.deepEqual([t.bag.count, t.play.ropes.length, t.play.hung.length], [1, 0, 0])
  // With nothing to tie it to, a press says why.
  const bare = climb(cliff(), { trees: [] })
  assert.equal(bare.play.target(), undefined)
  assert.equal(bare.play.act(bare.play.tie()), 'bare')
  Object.assign(bare.s, { z: -6 })
  assert.equal(bare.play.act(bare.play.tie()), 'level')
  assert.equal(bare.bag.count, 1)
})

test('one row says it all, and only a sound one is believed', () => {
  const rope = { id: 7, x: -1512.34, y: 57.31, z: -1777.05, yaw: -2.123, length: 30 }
  assert.deepEqual(readRope(writeRope(rope)), rope)
  assert.deepEqual(readKnot(writeKnot({ ...rope, id: undefined })), { x: rope.x, y: rope.y, z: rope.z, yaw: rope.yaw, length: 30 })
  assert.deepEqual(readKnot(writeKnot({ id: 7 })), { id: 7 })
  for (const bad of ['', '7', '7 1 2 3 4', '0 1 2 3 1 30', '7 1 2 3 9 30', '7 1 2 3 1 31', '7 1 2 3 1 0', '7 1e9 2 3 1 30', '7 NaN 2 3 1 30', '-1 1 2 3 1 30', '7 1 2 3 1 30 x', '7 99999 2 3 1 30']) assert.ok(!readRope(bad), bad)
  for (const bad of ['tie', 'take', 'take 0', 'take x', 'tie 1 2 3 1 99', 'cut 7']) assert.ok(!readKnot(bad), bad)
})

// A host and a guest, joined by hand.
function pair(receipts = false) {
  const wire = [], host = climb(cliff(), { send: text => wire.push(text) })
  let online = true, answers = true
  const guest = climb(cliff(), { guest: () => online, ask(text) {
    const tell = receipts ? change => wire.push('yes ' + change) : undefined
    const done = host.play.requested(text, { x: guest.s.x, y: 12, z: guest.s.z }, tell)
    if (answers && !(receipts && done)) wire.push(done ? 'yes' : 'no')
    return true
  } })
  const deliver = () => { for (const text of wire.splice(0)) guest.play.receive(text) }
  return { host, guest, deliver, wire, leave() { online = false }, mute() { answers = false }, join() { for (const text of host.play.news()) guest.play.receive(text) } }
}

test('friends see the same rope, also those who come later', () => {
  const p = pair()
  p.guest.s.food = 'alenka'
  assert.equal(p.guest.play.act(p.guest.play.target()), 'tie')
  assert.equal(p.guest.bag.count, 0, 'paid at once')
  assert.equal(p.guest.s.food, 'alenka')
  p.deliver()
  assert.deepEqual(p.guest.play.ropes, p.host.play.ropes)
  assert.equal(p.host.play.ropes.length, 1)
  assert.deepEqual(p.guest.play.hung[0].path.end, p.host.play.hung[0].path.end, 'it hangs the same way everywhere')
  const late = pair()
  late.host.play.act(late.host.play.target())
  late.wire.length = 0
  late.join()
  assert.deepEqual(late.guest.play.ropes, late.host.play.ropes)
  // A second one on the same tree is refused, and comes back.
  late.guest.play.use({ ...late.host.play.ropes[0], id: undefined })
  assert.equal(late.guest.play.act({ act: 'untie', id: late.host.play.ropes[0].id }), 'untie')
  late.deliver()
  assert.deepEqual([late.host.play.ropes.length, late.guest.play.ropes.length, late.guest.bag.count], [0, 0, 3], 'the one that was refused and the one that was taken')
  // Out of the group the town has its own ropes again.
  p.leave()
  p.guest.play.step(.1)
  assert.equal(p.guest.play.ropes.length, 0)
})

test('taking over before or after the rope receipt keeps exactly one rope even after a timeout', () => {
  for (const take of [false, true]) for (const late of [false, true]) for (const arrived of [false, true]) {
    const p = pair(true), { play, bag } = p.guest
    assert.equal(play.act(play.target()), 'tie')
    if (take) {
      p.deliver()
      assert.equal(play.act({ act: 'untie', id: play.ropes[0].id }), 'untie')
    }
    assert.equal(p.wire.length, 1)
    if (late) play.step(3)
    if (arrived) p.deliver()
    p.leave()
    play.adopt()
    p.deliver()
    assert.equal(play.ropes.length, Number(take !== arrived))
    assert.equal(play.ropes.length + bag.count, 1)
  }
})

test('a late knot, refusal or fresh list cannot carry a rope across dawn', () => {
  for (const take of [false, true]) for (const answer of ['deliver', 'no', 'all', 'leave']) {
    const p = pair(true), { play, bag } = p.guest
    p.join()
    assert.equal(play.act(play.target()), 'tie')
    if (take) {
      p.deliver()
      assert.equal(play.act({ act: 'untie', id: play.ropes[0].id }), 'untie')
    }
    play.dawn()
    assert.equal(play.status().waiting, 0)
    if (answer === 'deliver') p.deliver()
    if (answer === 'no') play.receive('no')
    if (answer === 'all') play.receive('all')
    if (answer === 'leave') {
      p.leave()
      play.step(.1)
    }
    assert.equal(bag.count, 0)
  }
})

test('a timed-out knot cannot reclaim this morning’s rope', () => {
  const p = pair(), { play, bag } = p.guest
  assert.equal(play.act(play.target()), 'tie')
  play.step(3)
  assert.equal(bag.count, 1)
  play.dawn()
  bag.count = 1
  p.deliver()
  assert.equal(bag.count, 1)
})

test('an older host never answers, and nobody loses a rope', () => {
  const p = pair()
  p.mute()
  p.host.play.requested = () => false
  p.guest.play.act(p.guest.play.target())
  assert.equal(p.guest.bag.count, 0)
  p.guest.run(3)
  assert.equal(p.guest.bag.count, 1)
})

test('an answer that comes late, over a bad line, neither doubles a rope nor loses one', () => {
  const p = pair(), all = () => p.host.play.ropes.length + p.guest.bag.count
  p.guest.play.act(p.guest.play.target())
  p.guest.run(3)
  assert.equal(p.guest.bag.count, 1, 'back in the bag so far')
  p.deliver()
  assert.deepEqual([p.host.play.ropes.length, p.guest.play.ropes.length, all()], [1, 1, 1], 'tied, and out of it again')
  // The same with one that is taken back.
  p.guest.play.act({ act: 'untie', id: p.host.play.ropes[0].id })
  p.guest.run(3)
  assert.equal(p.guest.bag.count, 0)
  p.deliver()
  assert.deepEqual([p.host.play.ropes.length, p.guest.play.ropes.length, all()], [0, 0, 1])
  // A late no changes nothing, and the next answer belongs to the next question.
  p.guest.play.use({ x: 300, y: 12.75, z: 0, yaw: 3, length: 30 })
  p.guest.run(3)
  const before = p.guest.bag.count
  p.guest.s.food = ropeId
  p.guest.play.act(p.guest.play.target())
  p.deliver()
  assert.deepEqual([p.guest.bag.count, p.host.play.ropes.length], [before - 1, 1])
  // On a new line nobody answers what was asked on the old one.
  p.guest.play.act({ act: 'untie', id: p.host.play.ropes[0].id })
  p.wire.length = 0
  p.guest.run(3)
  p.join()
  const now = p.guest.bag.count
  p.guest.play.receive('yes')
  assert.equal(p.guest.bag.count, now)
})

test('the host only believes what could be true, and a refresh keeps every rope', () => {
  const { play } = climb(), at = { x: 0, y: 12, z: 0 }
  assert.ok(!play.requested('tie 300 12.75 0 3.14 30', at), 'far from whoever asks')
  assert.ok(!play.requested('take 5', at))
  assert.ok(play.requested('tie 0.4 12.75 -3 3.14 30', at))
  assert.ok(!play.requested('tie 0.9 12.75 -3 3.14 30', at), 'right beside another')
  for (let i = 0; i < 20; i++) play.requested(`tie ${i * 2 - 8} 12.75 -6 3.14 30`, { x: i * 2 - 8, y: 12, z: 0 })
  assert.equal(play.ropes.length, mostRopes)
  const after = climb().play
  after.restore(play.keep())
  assert.deepEqual(after.ropes, play.ropes)
  after.restore('rubbish')
  after.restore([1, null, '9 x'])
  assert.equal(after.ropes.length, mostRopes)
})

test('its picture runs out over the ground and falls, and is whole in the end', () => {
  const rock = cliff(), rope = { id: 1, x: 0, y: 12.75, z: -3, yaw: PI, length: 30 }, path = ropePath(rope, rock, .14), shape = ropeShape({ rope, path, r: .14 }), { upTo, whole } = shape.userData
  const p = shape.attributes.position.array
  assert.ok(p.every(Number.isFinite) && shape.attributes.normal.array.every(Number.isFinite))
  let last = -1
  for (let l = 0; l <= whole + .1; l += .5) {
    assert.ok(upTo(l) >= last)
    last = upTo(l)
  }
  assert.equal(upTo(whole + .01), shape.index.count)
  assert.ok(shape.index.count / 3 < 7000, 'cheap to draw')
  assert.ok(thrown(0, 5) === 0 && abs(thrown(.4, 5) - 5) < .1 && thrown(2, 5) > 15)
  // The coil at the foot lies on the ground.
  for (let i = 0; i < p.length; i += 3) assert.ok(p[i + 1] > -.02)
})

test('it is a thing like any other: sold, carried once and explained', () => {
  assert.equal(foodIds[477], ropeId, 'friends with an older page know it and all the things before it by the same number')
  assert.ok(single(ropeId) && food(ropeId).price > 0)
  assert.ok(longestRope === 30)
})

test('on the real cliffs a rope gets everybody down and up again', () => {
  const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url)), H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
  const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))), plan = cragPlan(cragFaces(town.crags, H), H), field = cragField(plan)
  const level = (x, z) => field.level(x, z, H(x, z))
  let done = 0
  for (const index of [83, 285, 3910, 10505, 10847, 1433, 9108]) {
    const c = plan.columns[index], at = { x: c.x - c.nx, z: c.z - c.nz, yaw: atan2(-c.nx, -c.nz) }
    const t = climb({ level, faces: field.faces }, { at, trees: [] })
    t.run(3, -.5, false, () => t.player.floor(t.s.x - sin(t.s.yaw) * .5, t.s.z - cos(t.s.yaw) * .5, t.height() + .5) < t.height() - 1.5)
    const foot = t.player.floor(t.s.x + 3 * sin(t.s.yaw), t.s.z + 3 * cos(t.s.yaw), 300), trees = [{ x: t.s.x + 3 * sin(t.s.yaw), z: t.s.z + 3 * cos(t.s.yaw), foot, r: .15 }]
    const u = climb({ level, faces: field.faces }, { at: { x: t.s.x, z: t.s.z, yaw: at.yaw }, trees })
    assert.equal(u.play.act(u.play.tie()), 'tie', `column ${index}`)
    const top = u.height()
    assert.equal(u.play.act(u.play.target()), 'down', `column ${index}`)
    u.run(1)
    u.run(30, 1, true, () => !u.s.climb && !u.s.jump)
    assert.ok(u.height() < top - 5, `column ${index}: ${top - u.height()} m down`)
    const { path } = u.play.hung[0]
    u.look(atan2(path.dx, path.dz))
    u.run(1)
    if (u.play.target()?.act !== 'up') continue
    u.play.act(u.play.target())
    u.run(60, -1, false, () => {
      if (!u.s.climb && !u.player.climbing && !u.s.jump && u.height() < path.lip.y - 1) u.player.jump()
      return !u.s.climb && !u.player.climbing && u.height() > path.lip.y - 1
    })
    assert.ok(u.height() > path.lip.y - 1, `column ${index}: still ${path.lip.y - u.height()} m below the edge`)
    assert.ok(!u.news.includes('fall'))
    done++
  }
  assert.ok(done >= 6)
})
