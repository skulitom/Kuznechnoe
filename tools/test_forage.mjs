// Wild strawberries, burdock, and burs that stick to clothes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { burdockStands, clearPatches, crops, cropAt, dryBurs, handful, isFind, strawberryPatches, wildSpots } from '../src/foragePlan.js'
import { bodyParts, eatTime, foragePlay, looseLife, maxWorn, readBur, readStick, readWorn, throwTime, wornLife, writeStick, writeWorn } from '../src/forage.js'
import { forageView } from '../src/forageView.js'
import { forageLevel, forageSound, forageSounds } from '../src/forageSound.js'
import { eastMap } from '../src/eastRidge.js'
import { footing } from '../src/footing.js'
import { heldItem, pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { staffClothes } from '../src/staffPlan.js'
import { inShop } from '../src/marketPlan.js'
import { atShop } from '../src/shopPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, position, readPosition, walkParty } from '../src/walkParty.js'
import { bounds } from '../src/walk.js'

const none = () => null
const berry = { kind: 'strawberry', x: 0, z: -1.2, y: 7, size: 1, seed: .4, yaw: 0, crop: 0b111 }
const bush = { kind: 'burdock', x: 0, z: -1.6, y: 7, size: 1, seed: .4, yaw: 0, crop: (1 << crops.burdock.most) - 1 }
function gatherer({ season = 1, plants = [berry, bush], wall = () => false, lake = none, chance = .9, ...more } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .9, crouch: 0, jump: 0, bob: 0, season }
  const player = { surface: () => 7, snowBlocked: wall, waterAt: lake, velocity: () => ({ x: 0, z: 0 }), climbing: false }
  const heard = [], sent = [], stuck = []
  const play = foragePlay({ s, player, plants, random: () => chance, sound: kind => heard.push(kind),
    send: shot => sent.push(shot), stick: (...hit) => stuck.push(hit), ...more })
  const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) play.step(1 / 60) }
  return { s, player, play, heard, sent, stuck, run }
}
// Look at a point on the way ahead.
const canvas = t => {
  const pen = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  globalThis.Path2D ??= class { constructor() { return pen } }
  t.after(() => { delete globalThis.document })
}
const lookAt = (s, p, y) => {
  s.yaw = Math.atan2(s.x - p.x, s.z - p.z)
  s.pitch = Math.atan2(7 + 1.7 - y, Math.hypot(p.x - s.x, p.z - s.z))
}

test('every patch grows on open ground that can be reached', () => {
  const under = footing(eastMap(JSON.parse(readFileSync('public/geo/town.json'))))
  const plants = wildSpots()
  assert.ok(strawberryPatches.length > 60 && burdockStands.length > 50)
  assert.deepEqual(plants, wildSpots(), 'the same for everyone')
  const hard = new Map()
  for (const p of plants) {
    assert.ok(p.x > bounds.west + 2 && p.x < bounds.east - 2 && p.z > bounds.north + 2 && p.z < bounds.south - 2, `${p.kind} ${p.x} ${p.z}`)
    assert.ok(p.crop > 0 && p.crop < 1 << crops[p.kind].most)
    const ground = under({ x: p.x, z: p.z, season: 1 })
    if (!['grass', 'litter', 'earth'].includes(ground)) hard.set(ground, [...hard.get(ground) ?? [], [p.kind, Math.round(p.x), Math.round(p.z)]])
  }
  assert.deepEqual([...hard], [])
  for (const [list, gap] of [[strawberryPatches, 8], [burdockStands, 8]])
    list.forEach(([x, z], i) => list.slice(i + 1).forEach(([a, b]) => assert.ok(Math.hypot(x - a, z - b) > gap, `${x} ${z}`)))
  assert.ok(wildSpots((x, z, kind) => kind === 'burdock').every(p => p.kind === 'burdock'))
})

test('tall grass makes way for a patch and the rest stays', () => {
  const [x, z] = strawberryPatches[0], rows = [x, 5, z, .5, x + .3, 5, z, .1, x + 30, 5, z, .5]
  clearPatches(rows)
  assert.deepEqual(rows, [x + .3, 5, z, .1, x + 30, 5, z, .5])
})

test('each plant has its season', () => {
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('strawberry', n)), [false, true, false, false])
  assert.deepEqual([0, 1, 2, 3].map(n => cropAt('burdock', n)), [false, true, true, true])
  assert.deepEqual([1, 2, 3].map(dryBurs), [false, true, true])
  for (const season of [0, 1, 2, 3]) {
    const { s, play } = gatherer({ season })
    lookAt(s, berry, 7.1)
    assert.equal(play.target()?.kind === 'strawberry', season === 1)
    lookAt(s, bush, 8)
    assert.equal(play.target()?.kind === 'burdock', season > 0)
  }
})

test('berries are picked one at a time, eaten, and grow back', () => {
  const { s, play, heard, run } = gatherer({ plants: [berry] })
  lookAt(s, berry, 7.1)
  for (let i = 1; i <= 3; i++) {
    assert.equal(play.pick(), 'berries')
    assert.equal(s.berries, i)
  }
  assert.equal(play.target(), undefined, 'picked clean')
  assert.equal(play.pick(), undefined)
  assert.equal(play.use(), undefined, 'nothing in hand yet')
  s.finds = 'berries'
  assert.ok(play.use())
  assert.equal(play.use(), undefined, 'one at a time')
  run(eatTime + .1)
  assert.equal(s.berries, 2)
  assert.deepEqual(heard, ['pluck', 'pluck', 'pluck', 'munch'])
  run(crops.strawberry.regrow)
  assert.equal(play.target(), undefined, 'not while someone stands beside it')
  s.x = 30
  run(1)
  s.x = 0
  run(.1)
  assert.equal(play.target(), berry)
})

test('a handful is the most you carry, and it stays in the season it came from', () => {
  const { s, play } = gatherer()
  lookAt(s, bush, 8)
  for (let i = 0; i < 4; i++) assert.equal(play.pick(), 'burs')
  assert.equal(s.burs, handful)
  assert.equal(play.target(), undefined)
  lookAt(s, berry, 7.1)
  s.berries = handful
  assert.equal(play.pick(), 'full')
  assert.equal(s.berries, handful)
  assert.equal(s.burDry, false)
  s.season = 2
  s.burs = 0
  play.step(1 / 60)
  lookAt(s, bush, 8)
  assert.equal(play.pick(), 'burs')
  assert.equal(s.burDry, true)
})

test('a thrown bur drops where it lands, floats, and is gone in the end', () => {
  const { s, play, sent, heard, run } = gatherer({ plants: [] })
  s.finds = 'burs'
  s.burs = 3
  s.pitch = 0
  assert.ok(play.use())
  assert.equal(play.use(), undefined, 'the arm is still moving')
  assert.equal(s.burs, 2)
  assert.ok(readBur(JSON.stringify(sent[0])))
  run(2)
  const [bur] = play.loose
  assert.ok(bur.rest && Math.abs(bur.y - 7.02) < .02 && bur.z < -4 && bur.z > -9, JSON.stringify(bur))
  assert.deepEqual(heard, ['toss', 'patter'])
  run(looseLife)
  assert.equal(play.loose.length, 0)
  const pond = gatherer({ plants: [], lake: () => ({ level: 7.6 }) })
  Object.assign(pond.s, { finds: 'burs', burs: 1, pitch: 0 })
  pond.play.use()
  pond.run(2)
  assert.equal(pond.play.loose[0].y, 7.6)
  const fence = gatherer({ plants: [], wall: (x, y, z) => z < -2 })
  Object.assign(fence.s, { finds: 'burs', burs: 1, pitch: 0 })
  fence.play.use()
  fence.run(2)
  assert.ok(fence.play.loose[0].z >= -2)
})

test('burs hold on to a friend’s clothes, at the point where they land', t => {
  canvas(t)
  const avatar = trailWalker(true)
  const scene = new T.Scene()
  scene.add(avatar.root)
  const friend = { slot: 1, x: 0, z: -4, y: 7, yaw: Math.PI, pitch: 0, crouch: 0, depth: 0 }
  avatar.update(friend, 1 / 60, 1, { x: 0, z: 0, y: 7 }, true)
  const { s, play, stuck, run } = gatherer({ plants: [], friends: () => [friend], touch: (_, p) => avatar.touch(p) })
  Object.assign(s, { finds: 'burs', burs: 8, pitch: .06 })
  for (let i = 0; i < 4; i++) {
    play.use()
    run(1)
    s.pitch += .07
  }
  assert.equal(stuck.length, 4)
  assert.equal(play.loose.length, 0)
  for (const [to, bur, seed] of stuck) {
    assert.equal(to, 1)
    const read = readStick(writeStick(to, bur, seed))
    assert.ok(read && read.bur.part === bur.part && Math.abs(read.bur.y - bur.y) < .006)
  }
  s.yaw = .5
  play.use()
  run(1)
  assert.equal(stuck.length, 4, 'a miss lands on the ground')
  assert.equal(play.loose.length, 1)
  const count = () => { let n = 0; avatar.root.traverse(o => { n += o.isMesh ? 1 : 0 }); return n }
  const bare = count()
  avatar.wear(stuck.map(([, bur]) => bur))
  assert.equal(count(), bare + 4)
  avatar.wear()
  assert.equal(count(), bare)
})

test('shop staff wear them too, on the right floor', () => {
  const staff = staffClothes()
  assert.ok(staff.length > 1)
  assert.ok(atShop(staff[0].x, staff[0].z))
  assert.ok(staff.slice(1).every(c => inShop(c.x, c.z)))
  for (const upper of [true, false]) {
    const { s, play, run } = gatherer({ plants: [], clothes: [{ x: 0, z: -3, r: .27, low: .55, high: 1.42, upper: true }] })
    Object.assign(s, { finds: 'burs', burs: 1, pitch: .1, sunUpper: upper })
    play.use()
    run(1)
    assert.equal(!!play.loose[0].cloth, upper)
  }
  // Behind a counter that nobody can walk through.
  const till = gatherer({ plants: [], wall: (x, y, z) => z < -1.4, clothes: [{ x: 0, z: -3, r: .27, low: .55, high: 1.42 }] })
  Object.assign(till.s, { finds: 'burs', burs: 2, pitch: .1 })
  till.play.use()
  till.run(1)
  assert.ok(till.play.loose[0].cloth)
  till.s.yaw = .35
  till.play.use()
  till.run(2)
  const missed = till.play.loose[1]
  assert.ok(missed.rest && !missed.cloth && missed.y < 7.1 && missed.z > -6, JSON.stringify(missed))
})

test('burs on your own clothes come off into your hand, wash off, or fall off', () => {
  const { s, play, run } = gatherer({ plants: [] })
  const bur = { part: 0, x: .1, y: .3, z: -.15, dry: true }
  for (let i = 0; i < maxWorn + 4; i++) play.wear(bur, i)
  assert.equal(s.worn.length, maxWorn)
  s.worn = s.worn.slice(0, 3)
  assert.equal(play.pullOff(), 3)
  assert.equal(s.burs, 3)
  assert.equal(s.burDry, true)
  assert.equal(play.pullOff(), undefined)
  play.wear(bur, 1)
  s.swimming = true
  run(.1)
  assert.equal(s.worn.length, 0)
  s.swimming = false
  play.wear(bur, 1)
  run(wornLife + 1)
  assert.equal(s.worn.length, 0)
})

test('walking through burdock catches a bur once per visit', () => {
  let caught = 0
  const { s, run } = gatherer({ plants: [bush], chance: .3, onCaught: () => caught++ })
  run(.2)
  assert.equal(caught, 0)
  s.z = -1.5
  run(1)
  assert.equal(caught, 1)
  assert.equal(s.worn.length, 1)
  assert.ok(readWorn(writeWorn(s.worn)))
  s.z = 2
  run(.2)
  s.z = -1.5
  run(.2)
  assert.equal(caught, 2)
  const spring = gatherer({ season: 0, plants: [bush], chance: .3 })
  spring.s.z = -1.5
  spring.run(1)
  assert.equal(spring.s.worn.length, 0)
})

test('a handful goes in the hand like any other item', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, immersion: 0, season: 1, berries: 2, burs: 1 }
  const bag = pocket(undefined, none)
  assert.equal(bag.itemAt('0'), 'finds')
  assert.ok(isFind('burs') && !isFind('rockets'))
  const player = { surface: () => 7, snowBlocked: () => false, waterAt: none, velocity: () => ({ x: 0, z: 0 }), climbing: false, onRoof: false }
  const snow = snowPlay(s, player)
  snow.takeInHand('berries')
  assert.equal(heldItem(s), 'finds')
  s.eating = .2
  assert.deepEqual((({ finds, eating, dry }) => ({ finds, eating, dry }))(readPosition(JSON.stringify(position(s, player)))), { finds: 'berries', eating: true, dry: undefined })
  Object.assign(s, { finds: 'burs', burDry: true, eating: eatTime })
  assert.deepEqual((({ finds, eating, dry }) => ({ finds, eating, dry }))(readPosition(JSON.stringify(position(s, player)))), { finds: 'burs', eating: undefined, dry: true })
  assert.equal(readPosition(JSON.stringify({ ...position(s, player), finds: 9 })).finds, undefined)
  snow.takeInHand(null)
  assert.ok(!heldItem(s))
})

test('messages about burs are checked', () => {
  const shot = { x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -9, dry: 1, seed: 9, at: 1000 }
  assert.deepEqual(readBur(JSON.stringify(shot)), shot)
  for (const bad of [{ x: 1e9 }, { y: null }, { vx: 90 }, { dry: 2 }, { seed: -1 }, { at: 1.5 }]) assert.equal(readBur(JSON.stringify({ ...shot, ...bad })), undefined, JSON.stringify(bad))
  assert.equal(readBur('nonsense'), undefined)
  assert.equal(readBur('null'), undefined)
  const all = Array.from({ length: maxWorn + 3 }, (_, i) => ({ part: i % bodyParts, x: -.2034, y: -.2756, z: -.1561, dry: true }))
  const text = writeWorn(all)
  assert.ok(('from 3 worn ' + text).length <= 440)
  assert.equal(readWorn(text).length, maxWorn)
  assert.deepEqual(readWorn('[]'), [])
  for (const bad of ['', '{}', 'null', '[1]', '[[1,2,3,4]]', '[[99,1,1,1,0]]', '[[1,900,1,1,0]]', '[[1,1,1,1,7]]', JSON.stringify(Array(maxWorn + 1).fill([0, 1, 1, 1, 0]))])
    assert.equal(readWorn(bad), undefined, bad)
  assert.deepEqual(readStick('2 77 [1,2,-3,4,0]'), { to: 2, seed: 77, bur: { part: 1, x: .02, y: -.03, z: .04, dry: false } })
  for (const bad of ['', '7 1 [1,2,3,4,0]', '1 99999999999 [1,2,3,4,0]', '1 5 [1,2,3,4,0]x', '1 5 [1,,,,,,,,0]', '1 5 [1,2,-,4,0]', '1 5 [99,2,3,4,0]']) assert.equal(readStick(bad), undefined, bad)
})

function connection() {
  const c = new EventEmitter()
  return Object.assign(c, { serialization: 'raw', open: true, out: [], send: m => c.out.push(m), close() {} })
}
test('the host passes burs on, and late joiners see who is wearing them', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1000 })
  const peer = Object.assign(new EventEmitter(), { open: true, destroyed: false, destroy() {} })
  let token
  const own = [], throws = [], hits = [], dressed = []
  const base = { x: 100, y: 7, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
  const party = walkParty({ makePeer: () => peer, sample: () => base, receive() {}, worn: () => own,
    changed: (_, code) => { token = code ?? token }, onBur: (shot, slot) => throws.push([shot, slot]),
    onStick: (hit, slot) => hits.push([hit.bur.part, slot]), onWorn: (burs, slot) => dressed.push([slot, burs.length]) })
  await party.start()
  peer.emit('open')
  const worn = c => c.out.filter(m => m.includes('worn '))
  const join = () => {
    const c = connection()
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    t.mock.timers.tick(80)
    assert.deepEqual(worn(c), [], 'too early for them to accept')
    c.emit('data', JSON.stringify(base))
    t.mock.timers.tick(80)
    return c
  }
  const a = join(), b = join()
  const shot = { x: 100, y: 8, z: 0, vx: 0, vy: 3, vz: -9, dry: 0, seed: 9, at: 1000 }
  a.emit('data', 'bur ' + JSON.stringify(shot))
  a.emit('data', 'bur ' + JSON.stringify(shot))
  assert.deepEqual(throws, [[shot, 1]])
  assert.ok(b.out.includes('from 1 bur ' + JSON.stringify(shot)))
  assert.ok(!a.out.some(m => m.includes('bur ')))
  // Only the player who was hit is told that it stuck to them.
  a.emit('data', 'stick 0 9 [3,1,1,1,0]')
  assert.deepEqual(hits, [[3, 1]])
  t.mock.timers.tick(240)
  a.emit('data', 'stick 2 10 [4,1,1,1,0]')
  assert.equal(hits.length, 1)
  assert.ok(b.out.includes('from 1 stick 2 10 [4,1,1,1,0]'))
  t.mock.timers.tick(240)
  a.emit('data', 'stick 1 11 [4,1,1,1,0]')
  assert.ok(!b.out.some(m => m.includes(' 11 [')), 'nobody hits themselves')
  b.emit('data', 'worn [[4,1,1,1,0]]')
  b.emit('data', 'worn [[4,1,1,1]]')
  assert.deepEqual(dressed, [[2, 1]])
  own.push({ part: 3, x: .01, y: .01, z: .01, dry: false })
  t.mock.timers.tick(160)
  assert.deepEqual(worn(a), ['from 2 worn [[4,1,1,1,0]]', 'worn [[3,1,1,1,0]]'])
  assert.deepEqual(worn(b), ['worn [[3,1,1,1,0]]'])
  const c = join()
  assert.deepEqual(worn(c), ['from 2 worn [[4,1,1,1,0]]', 'worn [[3,1,1,1,0]]'])
  own.length = 0
  t.mock.timers.tick(80)
  assert.equal(worn(c).at(-1), 'worn []')
  party.stickBur(1, { part: 2, x: .1, y: .1, z: 0, dry: true }, 5)
  assert.equal(a.out.at(-1), 'stick 1 5 [2,10,10,0,1]')
  party.leave()
})

test('the drawn plants stay within their buffers in every season', t => {
  canvas(t)
  const scene = new T.Scene(), camera = new T.PerspectiveCamera()
  const plants = wildSpots()
  const view = forageView(scene, camera, plants, () => 7, { value: new T.Vector3() }, { value: 0 }, false)
  assert.ok(plants.every(p => p.y === 7))
  const { play, s, run } = gatherer({ plants })
  let most = 0
  for (const season of [0, 1, 2, 3]) for (const p of plants.filter((_, i) => i % 40 === 0)) {
    s.season = season
    camera.position.set(s.x = p.x + 1, 8.7, s.z = p.z)
    camera.updateMatrixWorld()
    play.receive({ x: p.x, y: 8, z: p.z, vx: 0, vy: 0, vz: 0, dry: season % 2, seed: most, at: 0 })
    run(.1)
    view.draw(play)
    scene.traverse(o => {
      if (!o.isInstancedMesh) return
      assert.ok(o.count <= o.instanceMatrix.count, 'within its buffer')
      most = Math.max(most, o.count)
    })
  }
  assert.ok(most > 5)
  let marks = 0
  view.stamp(() => marks++)
  assert.ok(marks > 0)
})

test('the small sounds are clean and stay close to where they happen', () => {
  const context = { sampleRate: 48000, createBuffer: (_, length) => { const data = new Float32Array(length); return { length, getChannelData: () => data } } }
  for (const kind of forageSounds) {
    const wave = forageSound(context, kind).getChannelData(0)
    const peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
    assert.ok(peak > .5 && peak <= .81, `${kind} ${peak}`)
    assert.ok(Math.abs(wave[0]) < .02 && Math.abs(wave.at(-1)) < .02, kind)
    assert.ok(forageLevel(kind, 0) > forageLevel(kind, 3) && forageLevel(kind, 40) === 0)
  }
  assert.ok(throwTime < 1)
})
