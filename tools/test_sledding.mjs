import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { discInHand, discModel } from '../src/discModel.js'
import { sledPlay } from '../src/sledding.js'
import { winterOffer } from '../src/snowActions.js'
import { fieldOffer } from '../src/fieldActions.js'
import { resolveChoice } from '../src/offers.js'
import { rushLevel, sledReach, sledRate, sledSounds, sledTone, sledWave } from '../src/sledSound.js'
import { position, readPosition } from '../src/walkParty.js'
import { arms, behindBack, discId, grasp, isSled, shoveOf, sledId, touch, trail, ahead, behind, chase, maxTrack, ride, ropeLong, sledAt, speedOf, tow, trackLife, trackLog, tumbles } from '../src/sledPlan.js'

const { hypot, sin, cos, abs, PI } = Math
// Ground made of a height, a kind and things in the way.
const land = (level, { on = () => 'snow', stops = () => false, ...more } = {}) => ({
  level, on, stops, ...more, carry: (x, z, y) => stops(x, z, y) ? undefined : level(x, z),
})
// Down towards the north, which is ahead for a yaw of nought.
const slope = k => land((x, z) => k * z)
const flat = land(() => 0)
function go(r, ground, seconds, input = {}, crew) {
  const news = []
  for (let t = 0; t < seconds; t += 1 / 60) news.push(...ride(r, 1 / 60, typeof input === 'function' ? input(t) : input, ground, crew))
  return news
}
const start = (more, ground = flat) => { const r = sledAt({ x: 0, z: 0, y: ground.level(0, 0), yaw: 0 }); return Object.assign(r, more) }

test('it waits at the top until the first push, and then runs down by itself', () => {
  const hill = slope(.2), r = start({}, hill)
  go(r, hill, 3)
  assert.deepEqual([r.x, r.z, speedOf(r)], [0, 0, 0])
  go(r, hill, .3, { push: true })
  assert.ok(speedOf(r) > .5)
  const news = go(r, hill, 8)
  assert.ok(r.z < -35, `gone ${-r.z} m`)
  assert.ok(abs(r.x) < .01, 'straight ahead')
  assert.ok(speedOf(r) > 7 && speedOf(r) < 11, `${speedOf(r)} m/s`)
  assert.ok(abs(r.y - .2 * r.z) < .01, 'on the snow all the way')
  assert.deepEqual(news, [])
})

test('the air sets a limit on any slope, and two go a little faster', () => {
  const top = (k, crew) => { const hill = slope(k), r = start({ held: false, vz: -1 }, hill); go(r, hill, 40, {}, crew); return speedOf(r) }
  assert.ok(top(.1) < 7.5 && top(.35) < 15, `${top(.1)} and ${top(.35)}`)
  assert.ok(top(.2, 2) > top(.2) + .5)
})

test('on the level it comes to rest, sooner on grass than on snow, and hardly on ice', () => {
  const far = kind => { const ground = land(() => 0, { on: () => kind }), r = start({ held: false, vz: -5 }); go(r, ground, 60); assert.ok(speedOf(r) < .01, kind); return -r.z }
  const [ice, snow, grass, hard] = ['ice', 'snow', 'grass', 'hard'].map(far)
  assert.ok(ice > 45 && snow > 20 && snow < 34 && grass > 4 && grass < 7 && hard < 4, [ice, snow, grass, hard].join())
})

test('feet push it along at a walk, and not up a steep hill', () => {
  const r = start()
  go(r, flat, 6, { push: true })
  assert.ok(speedOf(r) > 1.8 && speedOf(r) < 2.7, `${speedOf(r)}`)
  const up = slope(-.6), s = start({}, up)
  go(s, up, 3, { push: true })
  assert.ok(s.z > -.5)
})

test('heels stop it even on a hill, and hold it there', () => {
  const hill = slope(.25), r = start({ held: false, vz: -9, vy: -2.2 }, hill)
  go(r, hill, 8, { brake: true })
  const { z } = r
  assert.ok(r.held && speedOf(r) === 0, `${speedOf(r)}`)
  assert.ok(-z > 10 && -z < 32, `${-z} m to stop`)
  go(r, hill, 3)
  assert.equal(r.z, z)
})

test('it turns to the side that is asked for, wider when it is fast', () => {
  for (const turn of [-1, 1]) {
    const r = start({ held: false, vz: -4 })
    go(r, flat, 1, { turn })
    assert.ok(r.x * turn > .8 && r.yaw * turn < -.6, `${turn}: ${r.x} ${r.yaw}`)
  }
  const turned = v => { const r = start({ held: false, vz: -v }); go(r, flat, .6, { turn: 1 }); return -r.yaw }
  assert.ok(turned(12) < .75 * turned(4), `${turned(12)} and ${turned(4)}`)
  // And the way it goes follows the way it points.
  const r = start({ held: false, vz: -7 })
  go(r, flat, 1.2, { turn: 1 })
  go(r, flat, .8)
  const f = ahead(r.yaw)
  assert.ok((r.vx * f.x + r.vz * f.z) / speedOf(r) > .995)
})

test('ice hardly holds the runners', () => {
  const ice = land(() => 0, { on: () => 'ice' }), slides = ground => { const r = start({ held: false, vz: -7 }); go(r, ground, .7, { turn: 1 }); const f = ahead(r.yaw); return abs(r.vz * f.x - r.vx * f.z) }
  assert.ok(slides(ice) > slides(flat) + .5, `${slides(ice)} and ${slides(flat)}`)
})

test('it flies over a hump and lands on the other side', () => {
  // A ski jump of snow: up a little, then a drop.
  const ramp = land((x, z) => z > -10 ? 0 : z > -13 ? .28 * (-10 - z) : -.35 * Math.min(6, -13 - z)), r = start({ held: false, vz: -9 })
  let high = 0, apart = 0
  const news = []
  for (let i = 0; i < 240; i++) {
    news.push(...ride(r, 1 / 60, {}, ramp))
    high = Math.max(high, r.air)
    apart = Math.max(apart, r.y - ramp.level(r.x, r.z))
  }
  assert.ok(high > .35 && apart > .5, `${high} s, ${apart} m`)
  assert.equal(news.filter(n => n.kind === 'landing').length, 1)
  assert.ok(!news.some(n => n.kind === 'crash'))
  assert.ok(r.z < -25 && speedOf(r) > 4, 'and it goes on')
})

test('the edge of a path does not throw it into the air, and a fence beside it does not tip it', () => {
  for (const make of [sledId, discId]) for (const up of [.03, .099]) for (const hz of [30, 60, 144]) {
    const edge = land((x, z) => z < -3 ? up : 0), r = start({ make, held: false, vz: -5 })
    let apart = 0
    for (let i = 0; i < 2 * hz; i++) {
      assert.deepEqual(ride(r, 1 / hz, {}, edge), [])
      apart = Math.max(apart, r.y - edge.level(r.x, r.z))
    }
    assert.ok(apart < .1, `${apart} m over a step of ${up} m at ${hz} Hz`)
  }
  const fence = land(x => x > .2 ? 1 : 0), r = start({ held: false, vz: -4 })
  go(r, fence, 1)
  assert.deepEqual([r.x, r.bank, r.tip], [0, 0, 0])
})

test('straight into a trunk it stops, and past its side it glances off', () => {
  const tree = (x0, z0) => land(() => 0, { stops: (x, z) => hypot(x - x0, z - z0) < .5 })
  const hit = start({ held: false, vz: -8 }), crash = go(hit, tree(0, -9), 3)
  assert.equal(crash.filter(n => n.kind === 'crash').length, 1)
  assert.ok(hit.z > -9 && speedOf(hit) < tumbles)
  const slow = start({ held: false, vz: -3 }), bump = go(slow, tree(0, -3), 2)
  assert.ok(bump.length && bump.every(n => n.kind === 'bump'), 'a gentle knock does not throw anybody off')
  const pass = start({ held: false, vz: -8 }), side = go(pass, tree(.45, -9), 3)
  assert.ok(side.some(n => n.kind === 'bump') && !side.some(n => n.kind === 'crash'), JSON.stringify(side))
  assert.ok(pass.z < -12 && pass.x < 0)
  assert.ok(hypot(pass.vx, pass.vz) > 2)
})

test('it gets over a kerb with a knock, and into the water with a splash', () => {
  const kerb = land((x, z) => z < -4 ? .2 : 0), r = start({ held: false, vz: -5 })
  assert.ok(go(r, kerb, 2).some(n => n.kind === 'bump'))
  assert.ok(r.z < -5 && abs(r.y - .2) < .02)
  const lake = land(() => 0, { deep: (x, z) => z < -5 }), w = start({ held: false, vz: -6 })
  assert.equal(go(w, lake, 3).filter(n => n.kind === 'splash').length > 0, true)
})

test('bushes slow it down', () => {
  const far = thick => { const r = start({ held: false, vz: -8 }); go(r, land(() => 0, { thick: () => thick }), 20); return -r.z }
  assert.ok(far(1) < .3 * far(0))
})

test('the same ride at any frame rate', () => {
  const hill = land((x, z) => .18 * z + .4 * sin(z / 9) + .02 * x * sin(z / 14)), end = hz => {
    const r = start({ held: false, vz: -1 }, hill)
    for (let i = 0; i < 9 * hz; i++) ride(r, 1 / hz, { turn: i >= 3 * hz && i < 4 * hz ? 1 : 0 }, hill)
    return r
  }
  const a = end(30), b = end(120)
  assert.ok(hypot(a.x - b.x, a.z - b.z) < .3, `${hypot(a.x - b.x, a.z - b.z)} m apart`)
})

test('on its rope it comes along behind, and turns after whoever pulls it', () => {
  let at = tow(null, { x: 0, z: 0, yaw: 0 })
  assert.ok(at.z > .8, 'behind the heels')
  for (let i = 0; i < 300; i++) at = tow(at, { x: 0, z: -i * .06, yaw: 0 }, 1 / 60)
  assert.ok(abs(at.x) < .06 && abs(at.yaw) < .06, `${at.x} ${at.yaw}`)
  const nose = { x: at.x + ahead(at.yaw).x * .4, z: at.z + ahead(at.yaw).z * .4 }
  assert.ok(abs(hypot(nose.x, nose.z + 299 * .06) - ropeLong) < .01, 'at the end of the rope')
  // Standing still, it does too.
  const was = { ...at }
  for (let i = 0; i < 60; i++) at = tow(at, { x: 0, z: -299 * .06, yaw: 2 }, 1 / 60)
  assert.deepEqual([at.x, at.z, at.yaw], [was.x, was.z, was.yaw])
  // Off to the east, it swings round.
  for (let i = 0; i < 300; i++) at = tow(at, { x: i * .06, z: -299 * .06, yaw: -PI / 2 }, 1 / 60)
  assert.ok(abs(at.yaw + PI / 2) < .05, `${at.yaw}`)
  // A step back onto it pushes it away.
  for (let i = 0; i < 60; i++) at = tow(at, { x: at.x, z: at.z, yaw: 0 }, 1 / 60)
  assert.ok(hypot(at.x - was.x, at.z - was.z) > 1)
})

test('a friend who comes from another place does not drag it across the town', () => {
  const at = tow({ x: 0, z: 0, yaw: 0 }, { x: 800, z: 200, yaw: 1 })
  assert.ok(hypot(at.x - 800, at.z - 200) < 1.4)
  assert.equal(at.moved, 0)
})

test('between messages a friend goes on smoothly', () => {
  // A curve at nine metres a second, told 25 times a second with some delay.
  const real = t => ({ x: 40 * sin(t * 9 / 40), y: -t, z: -40 * cos(t * 9 / 40), seatYaw: -t * 9 / 40 })
  let c = null, told = real(0), next = 0, worst = 0, last, roughest = 0
  for (let i = 0; i < 480; i++) {
    const t = i / 120
    if (t >= next) { told = real(t); next = t + .04 + .012 * sin(i) }
    c = chase(c, told, 1 / 120)
    if (t > .8) {
      worst = Math.max(worst, hypot(c.x - real(t).x, c.z - real(t).z))
      const pace = hypot(c.x - last.x, c.z - last.z) * 120
      roughest = Math.max(roughest, abs(pace - 9))
    }
    last = { x: c.x, z: c.z }
  }
  assert.ok(worst < .5, `${worst} m off`)
  assert.ok(roughest < 1.2, `the speed jumps by ${roughest}`)
  for (let i = 0; i < 240; i++) c = chase(c, told, 1 / 120)
  const rest = { ...c }
  chase(c, told, 1 / 120)
  assert.ok(hypot(c.x - rest.x, c.z - rest.z) < .01, 'and stops when the news stops')
})

test('it leaves two grooves that melt away', () => {
  const log = trackLog()
  for (let i = 0; i < 50; i++) log.mark('me', { x: 0, z: -i * .1, yaw: 0 }, true, i / 10)
  assert.ok(log.pieces.length >= 9 && log.pieces.length <= 12, `${log.pieces.length}`)
  assert.ok(log.pieces.every(({ from, to }) => to.z < from.z))
  // Nothing in the air, and a new start after it.
  const n = log.pieces.length
  log.mark('me', { x: 0, z: -6, yaw: 0 }, false, 5)
  log.mark('me', { x: 0, z: -9, yaw: 0 }, true, 5)
  assert.equal(log.pieces.length, n)
  for (let i = 0; i < 2 * maxTrack; i++) log.mark('friend', { x: 5, z: -i * .5, yaw: 0 }, true, 6)
  assert.equal(log.pieces.length, maxTrack)
  assert.ok(log.pieces.every((p, i) => !i || p.n === log.pieces[i - 1].n + 1), 'each has its own number')
  log.melt(7 + trackLife)
  assert.equal(log.pieces.length, 0)
})

test('there is room for two', () => assert.ok(behind > .3 && behind < .46))

// ----- The disc -----
test('both faces of the slider point outwards and the bar passes through the fist', () => {
  for (const riding of [false, true]) {
    const disc = discModel(riding)
    assert.equal(disc.geometry, discModel(riding).geometry)
    // From the bowl across the old join to the neck, seen from above and below.
    for (const [x, z] of [[.055, .017], [.03, -.172], [.016, -.195]]) {
      const surface = side => {
        const hits = new T.Raycaster(new T.Vector3(x, side, z), new T.Vector3(0, -side, 0)).intersectObject(disc)
        assert.equal(hits.length, 1)
        return hits[0].point.y
      }
      assert.ok(surface(1) > surface(-1))
    }
  }
  const hand = discInHand()
  hand.updateMatrixWorld(true)
  for (const y of [-.04, 0, .04]) {
    const ray = new T.Raycaster(new T.Vector3(-.02, y, 0), new T.Vector3(1, 0, 0))
    assert.ok(abs(ray.intersectObject(hand)[0].point.x) < .01)
  }
})

test('a disc slides on sideways where runners hold', () => {
  const across = make => {
    const r = sledAt({ x: 0, z: 0, y: 0, yaw: 0 }, { x: 5 }, make)
    r.held = false
    go(r, flat, .6)
    return r.x
  }
  assert.ok(across(discId) > across(sledId) * 1.4, `${across(discId)} ${across(sledId)}`)
  // It is a little slower on snow, and quicker on ice.
  const top = (make, on) => { const r = sledAt({ x: 0, z: 0, y: 0, yaw: 0 }, { z: -6 }, make); r.held = false; go(r, land(() => 0, { on: () => on }), 4); return speedOf(r) }
  assert.ok(top(discId, 'snow') < top(sledId, 'snow') && top(discId, 'ice') > top(sledId, 'ice'))
  assert.ok(isSled(discId) && isSled(sledId) && !isSled('whistle'))
})

test('a push from behind gets it going, two push harder, and from the front or from afar it does nothing', () => {
  const at = { x: 0, z: 0, yaw: 0 }, p = more => ({ x: 0, z: .6, yaw: 0, pace: 1.6, ...more })
  assert.ok(behindBack(at, p()) > .55 && !behindBack(at, p({ z: -.6 })) && !behindBack(at, p({ yaw: PI })) && !behindBack(at, p({ x: .9 })))
  assert.ok(shoveOf(at, [p()]) > 1.6 && shoveOf(at, [p(), p({ x: .2 })]) > shoveOf(at, [p()]))
  for (const far of [p({ pace: 0 }), p({ z: touch + .1 })]) assert.equal(shoveOf(at, [far]), 0)
  const r = start()
  assert.ok(r.held)
  go(r, flat, 1, { shove: 2 })
  assert.ok(speedOf(r) > 1.8 && speedOf(r) <= 2.05 && r.z < -.8, `${speedOf(r)}`)
})

test('more heels stop it sooner, and leaning together turns it sharper', () => {
  const run = (seconds, input, crew) => { const r = sledAt({ x: 0, z: 0, y: 0, yaw: 0 }, { z: -7 }); r.held = false; go(r, flat, seconds, input, crew); return r }
  assert.ok(speedOf(run(.8, { brake: 1.7 }, 2)) < speedOf(run(.8, { brake: 1 }, 2)) - .8)
  const yaw = input => abs(run(1, input, 2).yaw)
  assert.ok(yaw({ turn: 1.75 }) > 1.4 * yaw({ turn: 1 }) && yaw({ turn: .25 }) < .5 * yaw({ turn: 1 }))
  assert.ok(yaw({ turn: 1 }) < abs(run(1, { turn: 1 }).yaw), 'heavier with two')
})

test('the tail of a train keeps hold, comes along and swings out in a turn', () => {
  const lead = { x: 0, z: 0, yaw: 0 }
  let c, widest = 0
  for (let i = 0; i < 400; i++) {
    const v = 6
    if (i > 120 && i < 200) lead.yaw += .9 / 60
    lead.x -= sin(lead.yaw) * v / 60
    lead.z -= cos(lead.yaw) * v / 60
    c = trail(c, lead, 1 / 60)
    const f = ahead(lead.yaw)
    assert.ok(abs(hypot(lead.x - f.x * grasp - c.x, lead.z - f.z * grasp - c.z) - arms) < 1e-6)
    widest = Math.max(widest, abs(c.bent))
  }
  assert.ok(widest > .05 && widest < .8, `${widest}`)
  assert.ok(abs(c.bent) < .03 && abs(hypot(c.vx, c.vz) - 6) < .1, `${c.bent}`)
})

// ----- Together -----
// Players on one long slope who tell each other where they are ten times a second.
function hill(count, k = .16, drawn) {
  const level = (x, z) => k * z, everybody = []
  for (let slot = 0; slot < count; slot++) {
    const s = { x: slot, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, season: 3, mode: 'walk', fling: Infinity, seat: null, food: null, foodLeft: 1, sweep: 0 }, heard = []
    const player = {
      velocity: () => ({ x: 0, z: 0 }), surface: level, snowGround: level, waterAt: () => undefined, stand: () => 0, climbing: false, onRoof: false,
      sled: { level, stops: () => false, thick: () => 0, ice: () => false, carry(x, z) { Object.assign(s, { x, z }); return level(x, z) } },
      rest(seat) { s.seat = seat }, toggleSeat() { s.seat = null },
    }
    const me = { s, player, heard, slot, others: [], input: [0, 0] }
    me.play = sledPlay({ s, player, friends: () => me.others, slot: () => slot, underfoot: () => 'grass', drawn, sound: kind => heard.push(kind) })
    everybody.push(me)
  }
  let frame = 0
  const tell = () => everybody.forEach(me => { me.others = everybody.filter(o => o !== me).map(o => ({ ...readPosition(JSON.stringify(position(o.s, { ...o.player, surface: level }))), slot: o.slot })) })
  tell()
  return {
    everybody, tell,
    run(seconds, each = () => {}) {
      for (let i = 0; i < seconds * 60; i++) {
        if (frame++ % 6 === 0) tell()
        for (const me of everybody) {
          each(me, i / 60)
          if (me.play.active) me.play.drive(1 / 60, ...me.input)
          me.play.step(1 / 60)
        }
      }
    },
  }
}
const apart = (a, b) => hypot(a.x - b.x, a.z - b.z)

test('a stationary walker can choose a packed ride on a clear downhill run, without pushing off', () => {
  const { everybody: [{ s, play }], run } = hill(1)
  const bag = { portions: () => 1, lent: new Set() }
  const aim = angel => winterOffer(s, bag, play, () => true, angel)
  s.food = 'alenka'
  assert.equal(aim(), undefined, 'looking straight ahead')
  s.pitch = .53
  const offer = aim()
  assert.equal(offer.what, discId)
  assert.equal(offer.more[0].what, sledId)
  assert.equal(s.food, 'alenka')
  assert.equal(play.sitDown(), false)
  bag.lent.add(discId)
  assert.equal(resolveChoice(aim(), offer), undefined)
  assert.equal(aim().what, sledId)
  s.food = sledId
  bag.lent.clear()
  assert.equal(aim().what, sledId)
  s.food = null
  const angel = aim({ angel: {} })
  assert.equal(angel.kind, 'snow', 'keep the snow angel available with empty hands')
  assert.equal(resolveChoice(angel, offer).what, discId)
  s.food = discId
  assert.equal(play.sitDown(), 'sit')
  run(.7)
  assert.ok(s.ride?.disc && s.ride.own && play.status().held)
  assert.equal(play.status().far, 0)
  assert.equal(aim(), undefined)
})

test('a blocked slope, stair, cliff, roof or sprint is never advertised as a sled run', () => {
  for (const k of [0, -.2, .8]) {
    const { s, play } = hill(1, k).everybody[0]
    s.pitch = .53
    assert.equal(play.downhill(), false)
  }
  const { s, player, play } = hill(1).everybody[0]
  s.pitch = .53
  player.onRoof = true
  assert.equal(play.downhill(), false)
  player.onRoof = false
  player.sled.stops = (x, z) => z < -1.5
  assert.equal(play.downhill(), false)
  player.sled.stops = () => false
  player.snowDepth = () => 0
  assert.equal(play.downhill(), false)
  player.snowDepth = () => .14
  assert.equal(play.downhill(), true)
  player.velocity = () => ({ x: 0, z: -2 })
  assert.equal(play.downhill(), false)
  s.food = discId
  assert.equal(play.sitDown(), false)
  assert.equal(play.press(), 'go', 'a running start remains a deliberate click')
})

test('look at your feet when still on ice to change the current cleat setting', () => {
  const { s, player } = hill(1).everybody[0]
  const bag = { craftGrade: id => id === 'cleats' && 2, hasPair: () => false }
  const aim = () => fieldOffer(s, bag, player, null, () => true)
  Object.assign(s, { onIce: true, pitch: .8, cleatsGrade: 0 })
  assert.equal(aim(), undefined)
  s.pitch = 1.2
  const fit = aim()
  assert.equal(fit.what, 'fit')
  s.cleatsGrade = 2
  assert.equal(aim().what, 'unclip')
  assert.equal(resolveChoice(aim(), fit), undefined)
  player.velocity = () => ({ x: .8, z: .3 })
  assert.equal(aim(), undefined)
  player.velocity = () => ({ x: 0, z: 0 })
  s.onIce = false
  assert.equal(aim(), undefined)
  player.sled.ice = () => true
  assert.equal(aim().what, 'unclip', 'rink or frozen stream')
  player.onRoof = true
  assert.equal(aim(), undefined)
})

test('friends are drawn a moment late, but push from where they are', () => {
  const game = hill(2, 0), [a, b] = game.everybody
  a.s.food = sledId
  a.play.press()
  Object.assign(b.s, { x: 0, z: 1.1 })
  let most = 0
  game.run(1.4, me => {
    if (me === b) b.s.z -= 1.7 / 60
    else if (!a.others[0].told) a.others = a.others.map(p => ({ ...p, z: p.z + .4, told: p }))
    most = Math.max(most, a.play.status().shove)
  })
  assert.ok(most > 1 && a.play.status().riding.speed > 1.2, `${most} ${a.play.status().riding.speed}`)
})

test('a friend must be on foot and within reach with free hands to push a sled', () => {
  for (const where of ['above', 'below', 'jumping', 'shoulders', 'log', 'car', 'stone', 'fence', 'open']) {
    const game = hill(2, 0), [a, b] = game.everybody
    a.s.food = sledId
    a.play.press()
    if (['log', 'car', 'stone'].includes(where)) b.s.hold = where
    if (where === 'fence') a.player.sled.stops = (x, z) => z > .17 && z < .43
    const y = where === 'above' ? 4 : where === 'below' ? -4 : 0
    let pushed = false, hands = false
    game.run(.9, (me, t) => {
      Object.assign(b.s, { x: 0, z: Math.max(.6, 1.2 - 1.7 * t) })
      if (me !== a) return
      const p = a.others[0]
      Object.assign(p, { y, jumping: where === 'jumping', onShoulders: where === 'shoulders' })
      hands ||= !!a.play.pushing(p)
      pushed ||= a.play.status().shove > 0
    })
    assert.equal(pushed, where === 'open', where)
    assert.equal(hands, where === 'open', where)
  }
})

test('after a ride the runners can be heard again when pulling the sled uphill', () => {
  const { everybody: [{ s, play, player }], run } = hill(1)
  s.food = sledId
  play.press()
  run(.3)
  player.toggleSeat()
  run(.2)
  assert.ok(Number.isFinite(play.sleds[0].speed))
  run(2, () => { s.z += .04 })
  const sled = play.sleds[0]
  assert.ok(sled.rope && sled.speed > 2 && sledTone(sled).level > 0)
})

test('friends joining before the next message cannot share the same place on a sled or train', () => {
  for (const make of [sledId, discId]) {
    const game = hill(3, 0), [a, b, c] = game.everybody
    a.s.food = make
    a.play.press()
    for (const me of [b, c]) Object.assign(me.s, { x: 0, z: 1.3, food: make === discId ? discId : null })
    game.run(.2)
    assert.ok(c.play.join())
    assert.ok(b.play.join())
    game.run(.4)
    assert.deepEqual(a.play.status().train, [1])
    assert.equal(b.s.ride.at, 0)
    if (make === discId) assert.ok(c.s.ride.own && c.s.ride.at === c.slot)
    else assert.ok(!c.s.ride && !c.s.seat)
  }
})

test('a wall between friends blocks joining a sled, even if it appears after the prompt', () => {
  const game = hill(2, 0), [a, b] = game.everybody
  a.s.food = sledId
  a.play.press()
  Object.assign(b.s, { x: 0, z: 1.5 })
  game.run(.2)
  const offer = b.play.target()
  assert.equal(offer.act, 'behind')
  b.player.sled.stops = (x, z) => z > .5 && z < .9
  assert.equal(b.play.target(), undefined)
  assert.equal(b.play.join(offer), false)
  assert.ok(!b.s.seat && !b.s.ride)
})

test('boarding from the side needs room where the passenger will sit', () => {
  for (const make of [sledId, discId]) {
    const game = hill(2, 0), [a, b] = game.everybody
    a.s.food = make
    a.play.press()
    Object.assign(b.s, { x: 1.4, z: 0, yaw: PI / 2, food: make === discId ? discId : null })
    game.run(.2)
    const offer = b.play.target()
    assert.equal(offer.act, make === discId ? 'train' : 'behind')
    // Both players are on the open side. Only the seat is in the wall.
    b.player.sled.stops = (x, z) => z > .08
    assert.equal(b.play.target(), undefined)
    assert.equal(b.play.join(offer), false)
    assert.ok(!b.s.ride && !b.s.seat)
  }
})

test('a late position cannot pull a passenger or a trailing disc across a fence', () => {
  for (const make of [sledId, discId]) {
    const game = hill(2, 0), [a, b] = game.everybody
    a.s.food = make
    a.play.press()
    Object.assign(b.s, { x: 0, z: 1.4, food: make === discId ? discId : null })
    game.run(.2)
    assert.ok(b.play.join())
    game.run(.3)
    const before = b.s.z
    b.player.sled.stops = (x, z) => z <= -.13 && z >= -.5
    a.s.z = -6.1
    game.tell()
    b.play.step(.04)
    b.play.drive(.04, 0, 0)
    assert.equal(b.s.z, before)
    if (make === discId) assert.ok(b.s.ride.own)
    else assert.ok(!b.s.ride && !b.s.seat)
  }
})

test('a late position on another floor cannot take a rider through the platform', () => {
  for (const make of [sledId, discId]) for (const height of [-6, 6]) {
    const game = hill(2, 0), [a, b] = game.everybody
    a.s.food = make
    a.play.press()
    Object.assign(b.s, { x: 0, z: 1.4, food: make === discId ? discId : null })
    game.run(.2)
    assert.ok(b.play.join())
    game.run(.3)
    const before = b.s.seat.y
    b.player.sled.stops = (x, z, y) => abs(y - before - height / 2) < .25
    a.s.seat.y += height
    game.tell()
    b.play.step(.04)
    b.play.drive(.04, 0, 0)
    if (make === discId) {
      assert.ok(b.s.ride.own)
      assert.equal(b.s.seat.y, before)
    } else assert.ok(!b.s.ride && !b.s.seat)
  }
})

test('joining and letting go in one frame cannot launch a stationary disc', () => {
  const game = hill(2, 0), [a, b] = game.everybody
  a.s.food = discId
  a.play.press()
  Object.assign(b.s, { x: 0, z: 1.95, food: discId })
  game.run(.2)
  assert.equal(b.play.press(), 'train')
  const start = { x: b.s.x, z: b.s.z }
  assert.equal(b.play.press(), 'go')
  game.run(.5)
  assert.ok(b.s.ride.own && b.s.ride.speed === 0 && apart(start, b.s) < .01)
})

test('friends push off, jump on behind, lean and brake', () => {
  const game = hill(2, 0), [a, b] = game.everybody
  a.s.food = sledId
  assert.equal(a.play.press(), 'sit')
  Object.assign(b.s, { x: 0, z: 1.1 })
  game.run(.4)
  assert.equal(a.play.status().riding.speed, 0, 'nobody has touched it yet')
  // Walking into their back pushes them along, and never through them.
  let most = 0, hands = 0
  game.run(1.4, me => {
    if (me === b) b.s.z -= 1.7 / 60
    most = Math.max(most, a.play.status().shove)
    if (b.play.hands()) hands++
  })
  const pushed = a.play.status()
  assert.ok(pushed.riding.speed > 1.2 && pushed.riding.speed < 2.3 && most > 1 && hands > 20, `${pushed.riding.speed} ${most} ${hands}`)
  assert.ok(b.s.z - a.s.z > .45, `${b.s.z - a.s.z}`)
  assert.equal(a.play.pushing({ ...a.others[0], z: a.s.z + .6 })?.length, 2, 'the friend sees the hands on their back')
  const to = b.play.target()
  assert.deepEqual([to?.slot, to?.act], [0, 'behind'])
  assert.ok(b.play.join(to))
  game.run(.5)
  assert.deepEqual(a.play.status().train, [1])
  assert.ok(abs(apart(a.s, b.s) - behind) < .12, `${apart(a.s, b.s)}`)
  // Leaning together turns it further than steering against each other.
  const turned = (mine, theirs) => {
    a.play.press()
    const yaw = a.s.seat.yaw
    a.input = [mine, 0]
    b.input = [theirs, -1]
    game.run(1)
    return abs(a.s.seat.yaw - yaw)
  }
  const both = turned(1, 1), against = turned(-1, 1)
  assert.ok(both > 1.8 * against, `${both} ${against}`)
  // The one behind can stop it alone.
  a.input = [0, 0]
  b.input = [0, 1]
  game.run(3)
  assert.ok(a.play.status().riding.speed < .1)
})

test('whoever sits behind keeps their height when the one in front gets up', () => {
  const game = hill(2), [a, b] = game.everybody
  a.s.food = sledId
  a.play.press()
  Object.assign(b.s, { x: 0, z: 1.1 })
  game.run(.4)
  assert.ok(b.play.join(b.play.target()))
  game.run(.5)
  assert.deepEqual(a.play.status().train, [1])
  // They get up where they sit, or in the middle of the sled if that is in a wall.
  assert.ok(abs(apart(b.s.seat.exit, a.s) - behind) < .12)
  b.player.sled.stops = () => true
  game.run(.1)
  assert.ok(apart(b.s.seat.exit, a.s) < .12)
  a.s.seat = null
  let sat = 0
  game.run(1, () => {
    for (const [me, friend] of [[a, a.others[0]], [b, b.others[0]]]) {
      if (me.s.seat) {
        sat++
        assert.ok(Number.isFinite(me.s.seat.y), 'their own seat')
      }
      const { x, y, z, tip = 0, bank = 0 } = me.play.shown(friend)
      assert.ok([x, y, z, tip, bank].every(Number.isFinite), `the friend they see: ${[x, y, z, tip, bank]}`)
    }
  })
  assert.ok(sat > 0)
})

test('a nearby rider offers a packed slider only for E and still needs room behind them on joining', () => {
  const game = hill(2), [a, b] = game.everybody
  Object.assign(a.s, { food: discId, x: 0, z: 0 })
  Object.assign(b.s, { food: 'alenka', x: 0, z: 1.3 })
  assert.equal(a.play.press(), 'sit')
  game.tell()
  game.run(.2)
  assert.equal(b.play.target(), undefined)
  assert.equal(b.play.press(), undefined)
  const offer = b.play.target(true)
  assert.equal(offer.act, 'train')
  assert.equal(b.s.food, 'alenka')
  assert.equal(b.play.join(offer), false, 'no disc in hand yet')
  b.s.food = discId
  b.s.z = 5
  assert.equal(b.play.join(offer), false, 'out of reach')
  b.s.z = 1.3
  assert.equal(b.play.join(offer), true)
  game.run(.3)
  assert.deepEqual(a.play.status().train, [1])
  assert.equal(b.play.press(), 'go')
  assert.ok(b.s.ride.disc && b.s.ride.own)
})

test('a replacement in the same slot starts at their own position without inheriting a ride', () => {
  const game = hill(2), [first, observer] = game.everybody
  first.s.food = discId
  assert.equal(first.play.press(), 'sit')
  first.play.press()
  game.run(3)
  const before = observer.others[0]
  assert.ok(observer.play.sleds[0].speed > 1)
  observer.others = []
  observer.play.step(.05)
  assert.equal(observer.play.sleds.length, 0)
  const next = { ...before, x: before.x + 2, seatYaw: .82 }
  observer.others = [next]
  observer.play.step(.05)
  const shown = observer.play.shown(next)
  assert.deepEqual([shown.x, shown.z, shown.seatYaw], [next.x, next.z, next.seatYaw])
  assert.equal(observer.play.sleds[0].speed, 0)
})

test('getting off a disc keeps its tracks but leaves a gap until the next ride', () => {
  const game = hill(1, 0), [{ play, s }] = game.everybody
  Object.assign(s, { food: discId, x: 0, z: 0 })
  play.press()
  play.press()
  game.run(1)
  play.leave()
  game.run(.2)
  const count = play.tracks.pieces.length
  assert.ok(count > 0)
  s.x += 1.5
  assert.equal(play.press(), 'sit')
  game.run(.4)
  assert.equal(play.tracks.pieces.length, count)
})

test('passengers and disc trains follow the rider shown in the same frame', () => {
  for (const make of [sledId, discId]) {
    const game = hill(make === sledId ? 2 : 4, .21), [first, ...rest] = game.everybody
    for (const me of game.everybody) {
      Object.assign(me.s, { food: !me.slot || make === discId ? make : null, x: 0, z: me.slot * .92 })
      assert.ok(me.s.food ? me.play.press() : me.play.join())
      game.tell()
      game.run(.3)
    }
    first.play.press()
    // Slow frames, with a new position every other frame.
    for (let i = 0; i < 65; i++) {
      if (i % 2 === 0) game.tell()
      for (const me of game.everybody) {
        me.play.drive(.08, me === first ? .16 * sin(i * .2) : 0, 0)
        me.play.step(.08)
      }
      for (const me of rest) {
        const front = me.play.shown(me.others.find(p => p.slot === me.slot - 1)), f = ahead(front.seatYaw)
        assert.equal(me.s.ride.at, front.slot)
        const reach = make === discId ? grasp : 0
        const gap = hypot(me.s.x - front.x + reach * f.x, me.s.z - front.z + reach * f.z)
        assert.ok(abs(gap - (make === discId ? arms : behind)) < .001, make + ' gap ' + gap)
      }
    }
  }
})

test('the middle disc can let go between following and drawing the train', () => {
  const game = hill(3), [a, b, c] = game.everybody
  for (const me of game.everybody) {
    Object.assign(me.s, { food: discId, x: 0, z: me.slot })
    assert.equal(me.play.press(), me.slot ? 'train' : 'sit')
    game.tell()
    game.run(.3)
  }
  a.play.press()
  game.run(1)
  c.play.drive(.05, 0, 0)
  assert.equal(b.play.press(), 'go')
  game.tell()
  c.play.step(.05)
  assert.equal(c.play.sleds.length, 3)
  assert.equal(c.s.ride.at, b.slot)
  assert.ok(c.play.sleds.every(p => Number.isFinite(p.x + p.z)))
})

test('three on their discs hold on to each other all the way down, and whoever lets go slides on alone', () => {
  const game = hill(3), [a, b, c] = game.everybody
  for (const [i, me] of game.everybody.entries()) Object.assign(me.s, { food: discId, x: 0, z: 1.3 * i })
  assert.equal(a.play.press(), 'sit')
  game.tell()
  game.run(.2)
  assert.equal(b.play.press(), 'train')
  game.run(.3)
  assert.equal(c.play.target()?.slot, 1, 'the third holds on to the second')
  assert.equal(c.play.press(), 'train')
  game.run(.3)
  assert.deepEqual(a.play.status().train, [1, 2])
  a.play.press()
  game.run(4)
  const v = a.play.status().riding.speed
  assert.ok(v > 4, `${v}`)
  for (const me of [b, c]) assert.ok(!me.s.ride.own && abs(me.s.ride.speed - v) < 1.5, `${me.s.ride.speed}`)
  assert.ok(abs(apart(b.s, c.s) - arms - grasp) < .1 && apart(a.s, b.s) < 1.4, `${apart(a.s, b.s)} ${apart(b.s, c.s)}`)
  // Everybody sees the same train.
  for (const me of game.everybody) assert.equal(me.play.sleds.length, 3)
  const seen = a.play.shown(a.others.find(p => p.slot === 2))
  assert.ok(abs(apart(seen, a.s) - 2 * (arms + grasp)) < .12, `${apart(seen, a.s)}`)
  assert.equal(b.play.press(), 'go')
  assert.ok(b.s.ride.own && b.s.ride.speed > 3)
  game.run(.5)
  assert.deepEqual([a.play.status().train, b.play.status().train], [[], [2]], 'the third still holds on to the second')
})

test('a turn that is too sharp throws the last one off, and a late picture does not', () => {
  const ridden = () => {
    const game = hill(2), [a, b] = game.everybody
    for (const [i, me] of game.everybody.entries()) Object.assign(me.s, { food: discId, x: 0, z: 1.3 * i })
    a.play.press()
    game.run(.2)
    b.play.press()
    a.play.press()
    game.run(5)
    assert.ok(a.s.ride.speed > 5.5 && !b.s.ride.own, `${a.s.ride.speed}`)
    return game
  }
  const late = ridden(), [first, last] = late.everybody
  // The one behind sees nothing for a third of a second.
  for (let i = 0; i < 20; i++) {
    first.play.drive(1 / 60, 0, 0)
    first.play.step(1 / 60)
  }
  late.run(1)
  assert.ok(!last.s.ride.own, 'still holding on')
  assert.ok(abs(last.s.ride.speed - first.s.ride.speed) < 3)
  const sharp = ridden(), [a, b] = sharp.everybody
  a.input = [1, 0]
  let off
  sharp.run(3.5, (me, at) => { if (b.s.ride?.own) off ??= at })
  assert.ok(off > .5, `${off}`)
  // Turning a little to and fro is easy to follow.
  const easy = ridden()
  easy.run(4, (me, at) => { me.input = me === easy.everybody[0] ? [Math.sign(sin(3.5 * at)), 0] : [0, 0] })
  assert.ok(!easy.everybody[1].s.ride.own)
})

test('a crash in front leaves the others riding', () => {
  const game = hill(2), [a, b] = game.everybody
  for (const [i, me] of game.everybody.entries()) Object.assign(me.s, { food: discId, x: 0, z: 1.3 * i })
  a.play.press()
  game.run(.2)
  b.play.press()
  a.play.press()
  game.run(3)
  a.player.sled.stops = () => true
  a.input = [0, 0]
  // The land was copied when the play was made, so getting up at speed is the fall here.
  a.player.toggleSeat()
  game.run(.5)
  assert.ok(!a.s.ride && a.s.seat?.snow, 'one lies in the snow')
  assert.ok(b.s.ride?.own && b.s.ride.speed > 2, 'and the other goes on')
})

test('somebody can be pulled along on the sled, and nobody takes the seat of another', () => {
  const game = hill(3, 0), [a, b, c] = game.everybody
  a.s.food = sledId
  game.run(.3)
  Object.assign(b.s, { x: 0, z: 1.9 })
  Object.assign(c.s, { x: .5, z: 1.9 })
  game.run(.2)
  const to = b.play.target()
  assert.equal(to?.act, 'pulled')
  b.play.join(to)
  game.run(.2)
  assert.equal(c.play.target(), undefined)
  game.run(4, me => { if (me === a) a.s.z -= 1.4 / 60 })
  assert.ok(abs(a.s.z - b.s.z) < 2.4 && b.s.z < -2.5, `${a.s.z} ${b.s.z}`)
})

test('whoever is pulled stays on when the friend in front sits down', () => {
  const game = hill(2, 0), [a, b] = game.everybody
  a.s.food = sledId
  game.run(.3)
  Object.assign(b.s, { x: 0, z: 1.9 })
  game.run(.2)
  assert.ok(b.play.join())
  game.run(.3)
  assert.equal(a.play.press(), 'sit')
  game.run(.6)
  assert.ok(b.s.ride && !b.s.ride.own && b.s.seat)
  assert.deepEqual(a.play.status().train, [1])
  assert.ok(b.s.ride.last && b.s.seat.eye > 1.3, 'and looks over their hat')
})

test('a walk link ends a fast ride without throwing the traveller into the snow at the destination', () => {
  for (const make of [sledId, discId]) for (const who of [0, 1]) {
    const game = hill(2, .2), [a, b] = game.everybody
    a.s.food = make
    Object.assign(b.s, { food: make === discId ? make : null, x: 0, z: make === discId ? 1.3 : .7 })
    a.play.press()
    game.run(.2)
    assert.ok(b.play.join())
    a.play.press()
    game.run(5)
    const me = game.everybody[who], other = game.everybody[1 - who]
    assert.ok(me.s.ride.speed > tumbles)
    me.play.leave()
    assert.ok(!me.s.ride && !me.s.seat && !me.play.active)
    Object.assign(me.s, { x: 860, z: -177 })
    game.run(.5)
    assert.ok(!me.s.seat && !me.heard.includes('flop'))
    assert.equal(me.s.x, 860)
    assert.ok(abs(other.s.x) < 5, 'the other rider stays on the hill')
  }
})

test('both land in the snow when they fall off', () => {
  const game = hill(2), [a, b] = game.everybody
  a.s.food = sledId
  Object.assign(b.s, { x: 0, z: .7 })
  a.play.press()
  game.run(.2)
  assert.ok(b.play.join())
  a.play.press()
  game.run(4)
  assert.ok(a.s.ride.speed > tumbles)
  a.player.toggleSeat()
  assert.equal(a.play.press(), undefined, 'an immediate click cannot start another ride before the fall')
  game.run(.5)
  for (const me of [a, b]) assert.ok(!me.s.ride && me.s.seat?.snow, `${me.slot}`)
})

test('what friends hear about a ride is checked', () => {
  const s = { x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, immersion: 0, fling: Infinity, food: discId, foodLeft: 1, seat: { yaw: 0, y: 3 }, ride: { at: 1, own: false, disc: true, lean: -1, heels: true } }, player = { surface: () => 0, climbing: false, onRoof: false }
  const sent = position(s, player), pose = more => readPosition(JSON.stringify({ ...sent, ...more }))
  assert.equal(pose().y, 3, 'in the air the seat says how high')
  assert.deepEqual([pose().ride, pose().disc, pose().lean, pose().heels], [1, true, -1, true])
  assert.deepEqual([pose({ lean: 5 }).lean, pose({ disc: 1 }).disc, pose({ ride: 99 })?.ride, pose({ ride: -1 })?.ride], [undefined, undefined, undefined, undefined])
  assert.equal(pose({ seatYaw: undefined })?.ride, undefined)
})

test('the runners make a soft sound that goes round without a click', () => {
  for (const kind of sledSounds) {
    const wave = sledWave(kind, sledRate, 1), peak = wave.reduce((most, v) => Math.max(most, abs(v)), 0)
    assert.ok(wave.every(Number.isFinite) && peak > .05 && peak <= 1, `${kind}: ${peak}`)
    let step = 0
    for (let i = 1; i < wave.length; i++) step = Math.max(step, abs(wave[i] - wave[i - 1]))
    assert.ok(abs(wave[0] - wave.at(-1)) <= step * 1.05, `${kind} joins up`)
  }
  const level = more => { const tone = sledTone({ on: 'snow', speed: 6, ridden: true, air: 0, make: sledId, ...more }); return tone ? tone.level ?? tone.gain ?? tone.volume : 0 }
  assert.ok(level() > level({ speed: 2 }) && level({ speed: 2 }) > 0)
  assert.ok(!(level({ speed: 0 }) > 0) && !(level({ air: 1 }) > .001) && !(level({ distance: sledReach }) > .001))
  assert.ok(rushLevel(2) === 0 && rushLevel(9) > 0 && rushLevel(30) < .1)
})

test('the runners stand on a road as it is drawn, ridden or pulled, and take its edge in their stride', () => {
  // The road north of z = -3 is drawn 9 cm above the simplified ground.
  const game = hill(1, 0, (x, y, z) => z < -3 ? y + .09 : y), [{ s, play, input }] = game.everybody, heights = []
  s.food = sledId
  game.run(2, () => s.z -= .05)
  assert.ok(abs(play.sleds[0].y - .09) < 1e-6, `pulled at ${play.sleds[0].y}`)
  s.z = 0
  play.press()
  input[1] = -1
  game.run(3, () => heights.push(play.sleds[0]?.y ?? 0))
  assert.ok(s.z < -4 && abs(heights.at(-1) - .09) < 1e-6, `ridden at ${heights.at(-1)}, z ${s.z}`)
  assert.ok(heights.every((y, i) => !i || y - heights[i - 1] < .06), 'no jump at the edge')
})
