// Snowmen: how a ball grows and where it can go, how balls go on top of each
// other, what they are dressed in, and that everybody on the walk sees the same.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { alone, apply, both, centres, dots, finished, fitting, grown, hats, height, largest, liftable, most, pace, placed, readDeed, readHeap, readList, smallest, spots, tall, thing, worn, writeDeed, writeHeap, writeList } from '../src/snowmanPlan.js'
import { snowmanPlay } from '../src/snowmen.js'
import { snowOffer, snowLabel } from '../src/snowActions.js'
import { resolveChoice } from '../src/offers.js'
import { snowmanView } from '../src/snowmanView.js'
import { surfaces } from '../src/surfaces.js'
import { snowPlay } from '../src/snowPlay.js'
import { food } from '../src/foodPlan.js'
import { isFind } from '../src/foragePlan.js'
import { isPart } from '../src/partPlan.js'
import { bounds, walker } from '../src/walk.js'
import { movables } from '../src/solid.js'

const { hypot, abs, PI, sin, cos, max } = Math
const lake = [5, [[-90, -90], [90, -90], [90, 90], [-90, 90]], []]
const wall = (x, z, w, d) => [2, [[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]]]

// Somebody on level snow, with a small bag that only counts.
function walk({ season = 3, x = 0, z = 0, yaw = 0, buildings = [], height = () => 5, mates = [], ...rest } = {}) {
  const s = { mode: 'walk', x, z, yaw, pitch: .8, season, jump: 0, crouch: 0, burs: 20, sticks: 5, carrot: 2 }, heard = [], sent = [], asked = [], told = [], puffs = []
  let men, finishes = 0
  const player = walker({ buildings, lakes: [lake] }, s, true, height, height, [], undefined, { blocked: (x, z, drawn) => !drawn && !!men?.blocks(x, z) })
  player.start(x, z, yaw, false, true)
  s.pitch = .8
  const eye = () => player.surface(s.x, s.z) + 1.77 - s.crouch
  const offBy = at => {
    const dx = at.x - s.x, dy = at.y - eye(), dz = at.z - s.z, far = hypot(dx, dy, dz)
    return Math.acos(Math.min(1, (-sin(s.yaw) * cos(s.pitch) * dx - sin(s.pitch) * dy - cos(s.yaw) * cos(s.pitch) * dz) / far))
  }
  men = snowmanPlay({ s, player, offBy, reduced: true, friends: () => mates, sound: kind => heard.push(kind), send: text => sent.push(text), ask: text => !!asked.push(text), tell: why => told.push(why), done: () => finishes++,
    puff: at => puffs.push(at), empty: () => { s.snowball = s.finds = s.food = null }, whole: (id, n) => (s[id] ?? 0) >= n,
    spend: (id, n) => { if (id !== 'snowball') s[id] -= n }, give: (id, n) => { s[id] = (s[id] ?? 0) + n }, ...rest })
  const run = (time, right = 0, back = 0) => {
    for (let t = 0; t < time - 1e-6; t += .02) {
      const [a, b] = men.steer(right, back)
      player.step(.02, a, b, false)
      men.step(.02)
    }
  }
  const look = at => {
    s.yaw = Math.atan2(s.x - at.x, s.z - at.z)
    s.pitch = Math.atan2(eye() - at.y, hypot(at.x - s.x, at.z - s.z))
  }
  const start = () => {
    s.snowball = true
    s.pitch = .9
    assert.equal(men.target()?.act, 'start')
    men.use()
    men.step(.02)
    s.pitch = .5
    return men.list.at(-1)
  }
  // Roll it round in the open until it is as big as that.
  const roll = r => {
    const ball = start()
    for (let i = 0; i < 4000 && ball.balls[0] < r; i++) {
      s.yaw += .012
      run(.02, 0, -1)
    }
    assert.ok(ball.balls[0] >= r, `${ball.balls[0]} of ${r}`)
    return ball
  }
  return { s, player, men, heard, sent, asked, told, puffs, run, look, start, roll, get finishes() { return finishes } }
}
// Heaps as they would be after some work.
const heap = (more = {}) => ({ id: 1, x: 0, z: -2, yaw: 0, balls: [.4], by: [-1, -1], tip: 0, arms: 0, nose: 0, eyes: 0, buttons: 0, hat: 0, ...more })
const place = (t, ...heaps) => { assert.ok(t.men.match(writeList(heaps))); t.men.step(.02); return t.men.list }

test('a ball grows with the way it has gone, and more slowly as it gets bigger', () => {
  assert.equal(grown(.2, 0), .2)
  const after = (r, metres) => { for (let i = 0; i < metres * 10; i++) r = grown(r, .1); return r }
  assert.ok(after(smallest, 5) > .22 && after(smallest, 5) < .3)
  assert.ok(after(.3, 1) - .3 < after(.15, 1) - .15)
  assert.equal(after(smallest, 200), largest)
  assert.ok(abs(after(smallest, 10) - grown(smallest, 10)) < 1e-9, 'however often it is counted')
  for (let r = smallest; r < largest; r += .05) {
    assert.ok(pace(r + .05) < pace(r) && pace(r) > .2)
    assert.ok(pace(r, 2) >= pace(r) && pace(r, 2) < 1)
  }
})

test('one person can finish a small snowman, and two a tall one', () => {
  const small = [.38, .29, .22], big = [largest, .42, .32]
  for (const r of small.slice(1)) assert.ok(liftable(r) && r <= alone)
  assert.ok(!liftable(big[1]) && liftable(big[1], 2) && big[1] <= both)
  assert.ok(height(small) > 1.3 && height(small) < 1.7, `${height(small)}`)
  assert.ok(height(big) > 1.9 && height(big) < 2.3, `${height(big)}`)
  assert.ok(!liftable(largest, 2), 'nobody lifts the biggest')
  const up = centres(small)
  assert.ok(up[0] < up[1] && up[1] < up[2])
})

test('a snowball in the hand and fresh snow start one', () => {
  const t = walk()
  assert.ok(!t.men.target(), 'not with empty hands')
  t.s.snowball = true
  assert.equal(t.men.target().act, 'start')
  assert.equal(t.men.target().off, Infinity, 'after everything else')
  for (const change of [{ season: 0 }, { pitch: .1 }, { seat: {} }, { jump: .2 }, { mode: 'map' }, { onShoulders: true }, { binoculars: true }, { swimming: true }, { hold: 'log' }]) {
    const other = walk()
    Object.assign(other.s, { snowball: true }, change)
    assert.ok(!other.men.target(), JSON.stringify(change))
  }
  for (const no of [{ soft: () => false }, { open: () => false }, { buildings: [wall(0, -1, 3, .4)] }, { mates: [{ slot: 1, x: 0, z: -.6, y: 5 }] }]) {
    const other = walk(no)
    other.s.snowball = true
    assert.ok(!other.men.target(), JSON.stringify(Object.keys(no)))
  }
  const ball = t.start()
  assert.ok(t.men.rolling && !t.s.snowball)
  assert.deepEqual([ball.balls, ball.by], [[smallest], [0, -1]])
})

test('it rolls ahead of the walker, grows, slows down and leaves a track', () => {
  const t = walk(), ball = t.start(), from = { ...t.s }
  t.run(2, 0, -1)
  const quick = hypot(t.s.x - from.x, t.s.z - from.z)
  assert.ok(quick > 3 && quick < 7.6, `${quick}`)
  assert.ok(ball.balls[0] > .2)
  assert.ok(ball.z < t.s.z && abs(hypot(ball.x - t.s.x, ball.z - t.s.z) - ball.balls[0] - .38) < .06, 'in front')
  t.run(12, 0, -1)
  const at = t.s.z
  t.run(2, 0, -1)
  assert.ok(at - t.s.z < quick * .7, 'a big one is slow')
  assert.ok(t.men.marks.length > 60)
  assert.ok(t.men.marks.at(-1).w > t.men.marks[2].w, 'and leaves a wider track')
  assert.ok(t.heard.filter(k => k === 'pack').length > 10)
  assert.ok(t.men.step(.02), 'the picture has to be drawn')
})

test('no snow, no growth: on a road, and where one has been rolled before', () => {
  const road = walk({ soft: (x, z) => z > -3 }), a = road.start()
  road.run(1.2, 0, -1)
  road.run(1, 0, -1)
  const r = a.balls[0]
  assert.ok(a.z < -3.4)
  road.run(2, 0, -1)
  assert.equal(a.balls[0], r)

  const t = walk(), ball = t.start()
  t.run(4, 0, -1)
  t.run(.1, 0, 1)
  assert.ok(!t.men.rolling, 'a step back lets go')
  t.run(1)
  // From the other end along the same way.
  Object.assign(t.s, { x: ball.x, z: ball.z - 1, yaw: PI })
  t.look({ x: ball.x, y: 5.2, z: ball.z })
  assert.equal(t.men.target()?.act, 'roll')
  t.men.use()
  t.men.step(.02)
  const before = ball.balls[0], from = ball.z
  t.run(1.5, 0, -1)
  // Only its edges find any, where the track was still narrow.
  const usual = grown(before, ball.z - from) - before
  assert.ok(ball.z - from > 1.5 && ball.balls[0] - before < .5 * usual, `${ball.balls[0] - before} of ${usual}`)
})

test('it stops at walls, water, people, steep ground and other balls', () => {
  for (const [name, options, limit] of [
    ['wall', { buildings: [wall(0, -6, 4, .5)] }, -5.4],
    ['water', { open: (x, z) => z > -5 }, -5],
    ['friend', { mates: [{ slot: 2, x: 0, z: -5, y: 5 }] }, -4.5],
    ['slope', { height: (x, z) => z < -5 ? 5 - 2 * (z + 5) : 5, x: 0, z: 0 }, -5.4],
  ]) {
    const t = walk(options), ball = t.start()
    t.run(6, 0, -1)
    assert.ok(ball.z >= limit && ball.z < limit + 1.4, `${name}: ${ball.z}`)
    assert.ok(t.s.z > ball.z + ball.balls[0] + .1, `${name}: the walker stays behind it, ${t.s.z - ball.z - ball.balls[0]}`)
    assert.ok(t.men.rolling, name)
  }
  const t = walk()
  place(t, heap({ z: -6, balls: [.45, .3] }))
  const ball = t.start()
  t.run(6, 0, -1)
  assert.ok(hypot(ball.x, ball.z + 6) > .9 * (.45 + ball.balls[0]) - .01)
  assert.equal(t.men.list.length, 2)
})

test('nobody walks through a snowman, but nobody is stuck in one', () => {
  const t = walk()
  place(t, heap({ z: -3 }))
  t.run(3, 0, -1)
  assert.ok(t.s.z > -2.7 && t.s.z < -2.2, `${t.s.z}`)
  t.s.z = -3.1
  t.run(2, 0, -1)
  assert.ok(t.s.z < -4, 'out of the middle')
})

test('letting go: a step back, a seat, summer, something in the hand, or walking off', () => {
  for (const change of [{ seat: { exit: {} } }, { jump: .3 }, { mode: 'aerial' }, { food: 'carrot' }, { swimming: true }, { x: 9 }]) {
    const t = walk()
    t.start()
    t.run(.5, 0, -1)
    assert.ok(t.men.rolling)
    Object.assign(t.s, change)
    t.men.step(.02)
    assert.ok(!t.men.rolling, JSON.stringify(change))
    assert.equal(t.men.list.length, 1, 'the ball stays')
  }
  const t = walk()
  t.start()
  t.run(1, 0, -1)
  assert.equal(t.men.target().act, 'drop')
  t.men.use()
  t.men.step(.02)
  assert.ok(!t.men.rolling)
})

test('one person makes a snowman from three balls, dresses it and undresses it', () => {
  const t = walk(), { s, men } = t
  const low = t.roll(.37)
  men.use()
  // Two more, each rolled somewhere else and brought here.
  for (const r of [.28, .2]) {
    Object.assign(s, { x: low.x + 4, z: low.z + 4 })
    const ball = t.roll(r)
    // Carry on as if it had been pushed up to the first one.
    const yaw = PI / 2, gap = .95 * (low.balls[0] + ball.balls[0]) + .05
    Object.assign(ball, { x: low.x + gap, z: low.z })
    Object.assign(s, { x: ball.x + ball.balls[0] + .38, z: low.z, yaw })
    men.release()
    t.look({ x: ball.x, y: 5 + ball.balls[0], z: ball.z })
    assert.equal(men.target()?.act, 'roll')
    men.use()
    men.step(.02)
    s.yaw = yaw
    const to = men.target()
    assert.deepEqual([to.act, to.onto, to.no], ['top', low.id, undefined])
    men.use()
    men.step(.02)
  }
  assert.equal(men.list.length, 1)
  const [man] = men.list
  assert.equal(man.balls.length, tall)
  const face = placed(man, 5, spots(man).nose[0])
  assert.ok(hypot(face.x - s.x, face.z - s.z) < hypot(man.x - s.x, man.z - s.z), 'it looks at whoever made it')

  const up = centres(man.balls), at = i => ({ x: man.x, y: 5 + up[i], z: man.z })
  for (const [hand, item, part] of [['finds', 'sticks', 'arms'], ['finds', 'sticks', 'arms'], ['food', 'carrot', 'nose'], ['finds', 'burs', 'eyes'], ['finds', 'burs', 'buttons']]) {
    s[hand] = item
    t.look(at(1))
    const to = men.target()
    assert.deepEqual([to?.act, to?.part], ['wear', part])
    men.use()
    men.step(.02)
    s[hand] = null
  }
  assert.deepEqual([s.sticks, s.carrot, s.burs], [3, 1, 15], 'two eyes and three buttons')
  assert.ok(finished(man))
  assert.equal(t.finishes, 1)
  s.finds = 'sticks'
  assert.ok(!men.target(), 'two arms are enough')
  s.finds = null
  s.food = 'tarelka'
  s.tarelka = 1
  t.look(at(2))
  assert.equal(men.target()?.part, 'hat')
  men.use()
  s.food = null
  // The nose comes off when it is looked at, and goes back into the bag.
  t.look(placed(man, 5, spots(man).nose[0]))
  assert.deepEqual([men.target()?.act, men.target()?.part], ['bare', 'nose'])
  men.use()
  assert.deepEqual([man.nose, s.carrot], [0, 2])
})

test('too heavy, or too big for the one below', () => {
  const near = r => ({ id: 2, x: 0, z: -.38 - r, balls: [r] }), far = (r, R) => ({ z: -.38 - 2 * r - R })
  for (const [r, R, no] of [[.25, .4, undefined], [.36, .5, 'heavy'], [.36, .37, 'big']]) {
    const t = walk()
    place(t, heap({ ...far(r, R), balls: [R] }), heap(near(r)))
    t.look({ x: 0, y: 5 + r, z: -.38 - r })
    t.men.use()
    t.men.step(.02)
    assert.ok(t.men.rolling)
    assert.equal(t.men.target().no, no, `${r} on ${R}`)
    t.men.use()
    assert.deepEqual(t.told, no ? [no] : [])
    assert.equal(t.men.list.length, no ? 2 : 1)
  }
})

test('the top ball comes off again if nothing is on it', () => {
  const t = walk()
  place(t, heap({ z: -1.2, balls: [.4, .27] }))
  t.look({ x: 0, y: 5 + centres([.4, .27])[1], z: -1.2 })
  assert.equal(t.men.target().act, 'off')
  t.men.use()
  t.men.step(.02)
  assert.deepEqual(t.men.list.map(h => h.balls.length), [1, 1])
  assert.ok(t.men.rolling)
  assert.ok(!apply([heap({ balls: [.4, .27], nose: 1 })], { act: 'off', id: 1, x: 0, z: 0 }, 0))
})

test('looking at a snowman offers only complete decorations, with the exact material and cost', () => {
  const t = walk(), { men, s } = t
  const [man] = place(t, heap({ z: -1.2, balls: [.4, .27] }))
  t.look({ x: 0, y: 5.4, z: -1.2 })
  Object.assign(s, { food: 'alenka', blueberries: 1, lingonberries: 2, rezistory: 1, ledyanka: 1 })
  const find = () => snowOffer(men.options(true))
  assert.deepEqual(men.options(false), [])
  const show = find()
  assert.deepEqual([show, ...show.more].map(o => o.what.item),
    ['sticks', 'carrot', 'lingonberries', 'burs', 'rezistory', 'ledyanka'])
  const eyes = show.more.find(o => o.what.item === 'burs')
  assert.match(snowLabel(eyes)[0], /× 2/)
  assert.equal(s.burs, 20)
  assert.equal(men.use(eyes.what), 'wear')
  assert.equal(s.burs, 18)
  assert.equal(s.food, 'alenka')
  assert.ok(man.eyes)
  const next = find()
  assert.equal(resolveChoice(next, eyes), undefined, 'two eyes cannot become three buttons')
  assert.ok(!next.more.some(o => o.what.item === 'lingonberries'))
  const buttons = next.more.find(o => o.what.item === 'burs')
  assert.match(snowLabel(buttons)[0], /× 3/)
  s.burs = 2
  assert.equal(men.use(buttons.what), undefined)
  assert.equal(man.buttons, 0)
  assert.equal(s.burs, 2)
  s.food = 'carrot'
  assert.equal(find().what.item, 'carrot')
  s.food = null
  t.look(placed(man, 5, spots(man).eyes[0]))
  assert.equal(find().what.act, 'bare')
  assert.ok(find().more.some(o => o.what.item === 'carrot'))
})

test('a stale snowman offer cannot turn other berries into the eyes we saw or use a vanished heap', () => {
  const given = [], t = walk({ give: (...pair) => given.push(pair) })
  const before = heap({ z: -1.2, balls: [.4, .3], eyes: 1 })
  const [man] = place(t, before)
  t.look(placed(man, 5, spots(man).eyes[0]))
  const take = t.men.target()
  assert.equal(take.act, 'bare')
  place(t, { ...before, eyes: 2 })
  assert.equal(t.men.use(take), undefined)
  assert.equal(t.men.list[0].eyes, 2)
  place(t)
  for (const action of [take, { act: 'off', id: 1 }, { act: 'top', id: 2, onto: 1 }]) {
    assert.equal(t.men.use(action), undefined)
  }
  assert.deepEqual(given, [])
})

test('the entire decoration must fit, including all three buttons', () => {
  let room = 2
  const given = [], t = walk({ give: (...pair) => given.push(pair), fits: (_, n) => n <= room })
  const [man] = place(t, heap({ z: -1.2, balls: [.4, .3], eyes: 2, buttons: 1 }))
  t.look(placed(man, 5, spots(man).buttons[0]))
  const take = t.men.target()
  assert.equal(take.part, 'buttons')
  assert.equal(t.men.use(take), undefined)
  assert.equal(man.buttons, 1)
  room = 3
  assert.equal(t.men.use(take), 'bare')
  assert.deepEqual(given, [['blueberries', 3]])
  assert.equal(man.buttons, 0)
})

test('decoration receipts survive unrelated snow, long delays and losing the host during a trade', () => {
  for (const put of [false, true]) for (const how of ['yes', 'no', 'failed', 'all', 'adopt', 'leave']) {
    let guest = true, held = 0, message
    const { men, s } = walk({ guest: () => guest, slot: () => 1, ask: text => {
      message = text
      return how !== 'failed'
    }, reserve(id, n) {
      assert.equal(id, 'blueberries')
      held += n
      return () => { held -= n }
    } })
    const eyes = put ? 0 : 1
    const row = (eyes, nose = 0) => writeList([heap({ z: -1.2, balls: [.4, .3], eyes, nose })])
    assert.ok(men.match('all ' + row(eyes)))
    s.blueberries = 2 * Number(put)
    const act = put ? 'wear' : 'bare', deed = { act, part: 'eyes', id: 1, kind: 1, item: 'blueberries' }
    assert.equal(men.use(deed), how === 'failed' ? undefined : act)
    assert.equal(readDeed(message).kind, 1)
    if (how !== 'failed') {
      assert.equal(held, 2)
      assert.equal(s.blueberries, 0)
      assert.ok(men.match(row(eyes, 1)), 'another friend added the nose')
      men.step(3)
      assert.equal(men.use(deed), undefined)
      assert.equal(held, 2)
      if (how === 'yes') men.match('yes ' + row(1 - eyes, 1))
      if (how === 'no') {
        men.match(row(1 - eyes, 1)) // A competing guest got there first.
        assert.equal(s.blueberries, 0)
        men.match('no')
      }
      if (how === 'all') men.match('all ' + row(eyes))
      if (how === 'adopt') men.adopt()
      if (how === 'leave') {
        guest = false
        men.step(.01)
      }
    }
    assert.equal(held, 0)
    assert.equal(s.blueberries, 2 * Number(put !== (how === 'yes')))
  }
})

test('a late decoration cannot be paid back or decide a new trade after dawn', () => {
  for (const put of [false, true]) for (const reply of ['yes', 'no', 'all', 'disconnect']) {
    let held = 0
    const { men, s } = walk({ guest: () => true, slot: () => 1, ask: () => true, reserve(id, n) {
      held += n
      return () => { held -= n }
    } })
    const row = eyes => writeList([heap({ z: -1.2, balls: [.4, .3], eyes })])
    const first = 'all ' + row(put ? 0 : 1), yes = 'yes ' + row(put ? 1 : 0)
    const act = put ? 'wear' : 'bare', deed = { act, part: 'eyes', id: 1, kind: 1, item: 'blueberries' }
    assert.ok(men.match(first))
    s.blueberries = put ? 2 : 0
    assert.equal(men.use(deed), act)
    men.dawn()
    assert.equal(held, 0)
    if (reply === 'disconnect') men.disconnect()
    if (reply === 'all' || reply === 'disconnect') men.match(first)
    assert.equal(s.blueberries, 0)
    s.blueberries = put ? 2 : 0
    assert.equal(men.use(deed), act)
    if (reply === 'yes' || reply === 'no') men.match(reply === 'yes' ? yes : 'no')
    assert.equal(held, 2)
    assert.equal(s.blueberries, 0)
    men.match(yes)
    assert.equal(held, 0)
    assert.equal(s.blueberries, put ? 0 : 2)
  }
})

test('the host checks the exact material the guest tried to remove', () => {
  const host = walk()
  const [man] = place(host, heap({ z: -1.2, balls: [.4, .3], eyes: 2 }))
  const take = { act: 'bare', part: 'eyes', id: 1, kind: 1 }
  assert.equal(host.men.requested(writeDeed(take), host.s, 1), false)
  assert.equal(man.eyes, 2)
  assert.equal(host.men.requested(writeDeed({ ...take, kind: 2 }), host.s, 1), true)
  assert.equal(man.eyes, 0)
})

test('an older host can send other snow updates before the decoration changes', () => {
  let message
  const { men, s } = walk({ guest: () => true, ask: text => !!(message = text) })
  const row = (eyes, nose) => writeList([heap({ z: -1.2, balls: [.4, .3], eyes, nose })])
  men.match(row(1, 0))
  assert.equal(men.use({ act: 'bare', part: 'eyes', id: 1, kind: 1 }), 'bare')
  assert.equal(message, 'bare 1 2')
  men.match(row(1, 1))
  men.step(.1)
  men.match(row(0, 1))
  assert.equal(s.blueberries, 2)
})

test('a snowball tips the head, never knocks it down, and somebody puts it straight', () => {
  const t = walk(), { s, player, men } = t
  const [man] = place(t, heap({ z: -7, balls: [.42, .31, .23], nose: 1 }))
  const snow = snowPlay(s, player)
  snow.men = men
  const throwAt = y => {
    s.hasSnowball = s.snowball = true
    // It falls a little on the way.
    t.look({ x: 0, y: y + .97, z: -7 })
    assert.equal(snow.use(), 'throw')
    for (let i = 0; i < 60; i++) snow.step(.02, [])
    assert.ok(!snow.balls.length)
  }
  const head = 5 + centres(man.balls)[2]
  throwAt(head)
  assert.equal(man.tip, 1)
  throwAt(5.4)
  assert.equal(man.tip, 1, 'the bottom one only puffs')
  for (let i = 0; i < 5; i++) throwAt(head)
  assert.deepEqual([man.tip, man.balls.length, man.nose], [3, 3, 1])
  Object.assign(s, { z: -5.8, snowball: null })
  t.look({ x: 0, y: head, z: -7 })
  assert.equal(men.target()?.act, 'fix')
  men.use()
  assert.equal(man.tip, 0)
})

test('what is on it are things that can be carried', () => {
  for (const id of [...hats, ...dots].filter(Boolean)) assert.ok(isFind(id) || isPart(id) || food(id), id)
  assert.equal(thing('nose', 1), 'carrot')
  const bare = heap({ balls: [.4, .3] })
  assert.deepEqual(fitting(bare, 'sticks'), ['arms', 1])
  assert.equal(fitting(heap(), 'carrot'), undefined, 'not on a single ball')
  assert.equal(fitting(bare, 'mishka'), undefined)
  assert.equal(new Set(worn).size, 5)
})

test('all of them fit into one message, and nothing else is read', () => {
  const list = Array.from({ length: most }, (_, i) => heap({ id: 60 + i, x: -bounds.west + i * 3.37, z: bounds.south - i * 7.7, yaw: i / 3 - 2, balls: [.52, .43, .3], arms: 2, nose: 1, eyes: 4, buttons: 3, hat: 2, tip: 3 }))
  const text = writeList(list)
  assert.ok(('home snow ' + text).length < 440, `${text.length}`)
  const again = readList(text)
  assert.equal(writeList(again), text)
  again.forEach((h, i) => {
    assert.ok(hypot(h.x - list[i].x, h.z - list[i].z) < .02 && abs(h.yaw - list[i].yaw) < .01)
    assert.deepEqual([h.balls, h.arms, h.nose, h.eyes, h.buttons, h.hat, h.tip], [[.52, .43, .3], 2, 1, 4, 3, 2, 3])
  })
  assert.deepEqual(readList(''), [])
  for (const [x, z] of [[bounds.west, bounds.north], [bounds.east, bounds.south]]) assert.ok(readHeap(writeHeap(heap({ x, z }))), 'anywhere in the town')
  for (const bad of ['x', text + ' ' + text, text.slice(1), writeHeap(heap({ balls: [.3, .4] })), writeHeap(heap({ nose: 1 })), writeHeap(heap({ by: [1, 1] })), writeHeap(heap({ balls: [.05] })), undefined, 7]) assert.equal(readList(bad), undefined, String(bad))
  for (const deed of [{ act: 'start', x: 1.25, z: -400.5 }, { act: 'move', id: 3, x: 0, z: 1, r: .31 }, { act: 'top', id: 3, onto: 4, yaw: -1.5 }, { act: 'wear', id: 2, part: 'eyes', kind: 4, yaw: 3 }, { act: 'bare', id: 2, part: 'arms' }, { act: 'hit', id: 9 }]) assert.deepEqual(readDeed(writeDeed(deed)), deed)
  for (const bad of ['', 'melt 1', 'start 1', 'move 1 0 0 900', 'wear 1 0 3 0', 'wear 1 9 1 0', 'constructor 1', 'start 9999999 0', null]) assert.equal(readDeed(bad), undefined, String(bad))
})

test('the oldest loose ball makes room for a new one, then the oldest snowman', () => {
  const list = Array.from({ length: most }, (_, i) => heap({ id: i + 1, x: i * 3, balls: i === 4 ? [.3] : [.4, .3] }))
  apply(list, { act: 'start', x: 0, z: 9 }, 0)
  assert.equal(list.length, most)
  assert.ok(!list.some(h => h.id === 5 && h.balls[0] === .3))
  apply(list, { act: 'start', x: 0, z: 12 }, 1)
  assert.equal(list.length, most)
  assert.equal(list[0].id, 2, 'the ones being pushed stay')
})

// Two walkers whose messages reach each other at once.
function pair(options) {
  const pose = t => ({ slot: t.slot, x: t.s.x, z: t.s.z, y: 5, yaw: t.s.yaw })
  const seenByHost = [], seenByGuest = []
  let guest
  const host = walk({ ...options, x: 0, z: 0, mates: seenByHost, send: text => guest?.men.match(text) })
  guest = walk({ ...options, x: 3, z: 0, mates: seenByGuest, slot: () => 1, guest: () => true, ask: text => { guest.asked.push(text); host.men.requested(text, pose(guest), 1); return true } })
  host.slot = 0
  guest.slot = 1
  const share = () => { seenByHost.splice(0, 1, pose(guest)); seenByGuest.splice(0, 1, pose(host)) }
  share()
  const run = (time, a = [0, 0], b = [0, 0]) => { for (let t = 0; t < time - 1e-6; t += .02) { share(); host.run(.02, ...a); share(); guest.run(.02, ...b) } }
  const same = () => assert.equal(writeList(guest.men.list), writeList(host.men.list))
  return { host, guest, run, same, share }
}

test('a guest rolls one, and both see the same', () => {
  const { host, guest, run, same } = pair()
  guest.start()
  run(3, [0, 0], [0, -1])
  assert.deepEqual(host.men.list[0].by, [1, -1])
  const [mine] = guest.men.list, [theirs] = host.men.list, seen = host.men.centre(theirs)
  assert.ok(hypot(seen.x - mine.x, seen.z - mine.z) < .35, 'where the host sees it')
  assert.ok(host.men.marks.length > 10, 'with the track behind it')
  assert.ok(guest.asked.length < 12, `${guest.asked.length} messages in three seconds`)
  guest.men.use()
  run(.1)
  assert.ok(!guest.men.rolling && !host.men.rolling)
  same()
  assert.ok(abs(host.men.list[0].balls[0] - mine.balls[0]) < .001)
})

test('two push faster than one, and lift what one cannot', () => {
  const { host, guest, run, same } = pair({ soft: () => false }), r = .38
  const base = heap({ id: 1, x: 0, z: -9, balls: [.5] }), ball = heap({ id: 2, x: 0, z: -.8, balls: [r] })
  place(host, base, ball)
  guest.men.match(host.men.row())
  Object.assign(guest.s, { x: .9, z: -.2 })
  host.look({ x: 0, y: 5.3, z: -.8 })
  host.men.use()
  run(.1)
  const started = host.men.list[1].z
  run(1.5, [0, -1])
  const slow = started - host.men.list[1].z
  Object.assign(guest.s, { x: .9, z: host.s.z })
  run(.04)
  guest.look({ x: host.men.list[1].x, y: 5.3, z: host.men.list[1].z })
  assert.deepEqual([guest.men.target()?.act, guest.men.target()?.help], ['roll', true])
  guest.men.use()
  run(.3)
  assert.deepEqual(host.men.list[1].by, [0, 1])
  assert.ok(guest.men.hands(guest.s).length === 2 && host.men.hands({ slot: 1, x: guest.s.x, z: guest.s.z }).length === 2)
  const again = host.men.list[1].z
  run(1.5, [0, -1], [0, -1])
  const fast = again - host.men.list[1].z
  assert.ok(fast > slow * 1.25, `${fast} against ${slow}`)
  assert.ok(hypot(guest.s.x - host.s.x, guest.s.z - host.s.z) < 1.3, 'side by side')
  run(9, [0, -1], [0, -1])
  assert.deepEqual([host.men.target().act, host.men.target().no], ['top', undefined])
  // One of them lets go, and it is too heavy.
  guest.men.release()
  run(.1)
  assert.equal(host.men.target().no, 'heavy')
  guest.look({ x: host.men.list[1].x, y: 5.3, z: host.men.list[1].z })
  guest.men.use()
  run(.1)
  host.men.use()
  run(.1)
  assert.deepEqual(host.men.list.map(h => h.balls.length), [2])
  assert.ok(!guest.men.rolling)
  same()
  // The guest puts a nose on it, once the host has said yes.
  guest.s.food = 'carrot'
  const [man] = guest.men.list
  Object.assign(guest.s, { x: man.x, z: man.z + 1.2 })
  run(.04)
  guest.look({ x: man.x, y: 5 + centres(man.balls)[1], z: man.z })
  assert.equal(guest.men.use(), 'wear')
  assert.equal(guest.s.carrot, 1)
  assert.equal(host.men.list[0].nose, 1)
  same()
})

test('whoever leaves lets go, and the other steers on', () => {
  const { host, guest, run } = pair()
  guest.start()
  run(1, [0, 0], [0, -1])
  const [ball] = host.men.list
  Object.assign(host.s, { x: ball.x + .8, z: ball.z })
  run(.04)
  host.look({ x: host.men.centre(ball).x, y: 5.2, z: host.men.centre(ball).z })
  assert.ok(host.men.target()?.help)
  host.men.use()
  run(.1)
  assert.deepEqual(host.men.list[0].by, [1, 0])
  const alone = walk()
  alone.men.match(host.men.row())
  assert.deepEqual(alone.men.list[0].by, [-1, -1], 'nobody after a refresh')
  guest.men.release()
  run(.1)
  assert.deepEqual(host.men.list[0].by, [0, -1])
  host.men.release()
  assert.deepEqual(host.men.list[0].by, [-1, -1])
})

test('a host does not believe everything', () => {
  const t = walk()
  place(t, heap({ z: -2 }), heap({ id: 2, z: 50, balls: [.4, .3] }))
  const pose = { x: 0, z: 0, y: 5 }
  for (const no of ['move 1 0 0 400', 'roll 2', 'bare 2 1', 'fix 2', 'start 100000 0', 'top 1 2 0', 'nonsense', 'hit 7']) assert.ok(!t.men.requested(no, pose, 1), no)
  assert.ok(t.men.requested('roll 1', pose, 1))
  assert.ok(!t.men.requested('roll 1', pose, 1), 'not twice')
  assert.ok(!t.men.requested('move 1 600 -200 400', pose, 1), 'nor far away')
  t.s.season = 0
  assert.ok(!t.men.requested('drop 1 0 -200 400', pose, 1))
})

test('late joiners and a refresh get them all, and a walk with a friend leaves your own alone', () => {
  const t = walk(), row = writeList([heap({ balls: [.42, .3, .21], arms: 2, nose: 1, eyes: 3, tip: 1 }), heap({ id: 2, x: 5 })])
  assert.ok(t.men.match(row))
  assert.equal(t.men.row(), row)
  assert.ok(!t.men.match('rubbish'))
  assert.equal(t.men.row(), row)
  t.men.step(.02)
  assert.deepEqual([t.heard, t.finishes], [[], 0], 'nothing is heard of what was there before')
  let visiting = true
  const other = walk({ guest: () => visiting })
  visiting = false
  other.men.match(row)
  visiting = true
  other.men.match('')
  assert.equal(other.men.list.length, 0)
  assert.equal(other.men.row(), row, 'what is kept is my own')
  visiting = false
  other.men.step(.02)
  assert.equal(other.men.list.length, 2)
})

test('whoever leads on after the host has them all, and does not lose the ball in front', () => {
  const sent = []
  let visiting = false
  const t = walk({ slot: () => 1, guest: () => visiting, send: text => sent.push(text), ask: () => true })
  t.men.match(writeList([heap({ id: 7, x: 9 })]))
  visiting = true
  t.men.match(writeList([heap({ balls: [.42, .3, .21], arms: 2, nose: 1, x: 6 }), heap({ id: 2, x: 0, z: -.6, balls: [.2], by: [1, -1] }), heap({ id: 3, x: -6, balls: [.3], by: [0, -1] })]))
  t.men.step(.02)
  t.men.adopt()
  visiting = false
  t.run(1, 0, -1)
  const [man, ball, left] = t.men.list
  assert.deepEqual([t.men.list.length, man.balls.length, man.nose], [3, 3, 1])
  assert.ok(t.men.rolling && ball.by[0] === 1 && ball.balls[0] > .2 && ball.z < -1, 'still pushed')
  assert.deepEqual(left.by, [-1, -1], 'the host is no longer there to push')
  assert.equal(readList(sent.at(-1)).length, 3, 'and the others hear of them')
})

test('they are gone with the snow, and back with the next', () => {
  const t = walk()
  t.start()
  t.run(2, 0, -1)
  place(t, heap({ balls: [.4, .3, .2] }))
  t.s.season = 0
  t.men.step(.02)
  assert.deepEqual([t.men.list.length, t.men.marks.length, t.men.rolling, t.men.blocks(0, -2)], [0, 0, false, false])
  assert.ok(!t.men.target() && !t.men.struck({ x: 0, y: 5.4, z: -2 }, .08))
  t.s.season = 3
  t.men.step(.02)
  assert.equal(t.men.list.length, 1)
})

test('its arms and its hat are not walls of the town, which would stay behind when they are taken away', () => {
  const paint = new Proxy({}, { get: (_, key) => key === 'createLinearGradient' || key === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}, set: () => true })
  globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
  const scene = new T.Scene(), draw = snowmanView(scene, { reduced: true }), s = { season: 3, mode: 'walk' }, man = heap({ x: 0, z: 0, balls: [.42, .3, .21], arms: 2, nose: 1, hat: 1 })
  draw(s, { list: [man], marks: [], revision: 0, centre: h => h }, () => 0, { x: 0, z: 3 }, 1, new T.Vector3(.4, .8, .4), 1)
  let worn = 0
  draw.group.traverse(o => { if (o.isMesh && o.frustumCulled) worn++ })
  assert.ok(worn >= 4, `${worn} things on it`)
  const seen = surfaces(scene)
  while (!seen.prepare(50));
  assert.equal(seen.collect(-2, -1, -2, 2, 3, 2, false, false).count, 0)
})

test('a rolled ball carries whoever jumps on it, and a snowman is too high', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 3, stairStep: 0 }
  let men
  const player = walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 5, () => 5, [], undefined, {
    movable: movables({ s, lying: () => {}, heavy: () => {}, fort: () => {}, snowmen: () => men }) })
  men = snowmanPlay({ s, player, offBy: () => 1 })
  const heap = (id, z, balls) => ({ id, x: 0, z, yaw: 0, balls, by: [-1, -1], arms: 0, nose: 0, eyes: 0, buttons: 0, hat: 0, tip: 0 })
  const set = (...list) => assert.ok(men.match(writeList(list)))
  const feet = () => player.surface(s.x, s.z) + s.jump - 5
  const go = (time, back = 0) => { for (let t = 0; t < time - 1e-6; t += 1 / 60) player.step(1 / 60, 0, back, false) }
  player.start(0, 0, 0, false, true)
  Object.assign(s, { x: 0, z: 0, yaw: 0 })
  set(heap(1, -1.2, [.45]))
  go(1.2, -1)
  assert.ok(s.z > -.9 && feet() === 0, `stopped by it at ${s.z}, ${feet()}`)
  player.jump()
  for (let i = 0; i < 70 && s.z > -1.15; i++) go(1 / 60, -1)
  go(.6)
  assert.ok(feet() > .75 && feet() < .87, `stands on it ${feet()}`)
  assert.equal(s.jump, 0)
  // Somebody takes it away.
  set()
  go(.8)
  assert.ok(Math.abs(feet()) < .001, String(feet()))
  // Two on top of each other are out of reach.
  Object.assign(s, { x: 0, z: 0 })
  set(heap(2, -1.2, [.5, .42]))
  go(.8, -1)
  player.jump()
  go(1.2, -1)
  assert.ok(s.z > -.9 && feet() === 0, `${s.z} ${feet()}`)
})
