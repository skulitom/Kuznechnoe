// Nettles and plantain: where they grow, the sting, and the leaf that is laid on it.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import * as T from 'three'
import { carryView } from '../src/carryHand.js'
import { readTown } from './townData.mjs'
import { firstAid } from '../src/firstAid.js'
import { footing } from '../src/footing.js'
import { plantainLeaf } from '../src/forageModel.js'
import { foragePlay } from '../src/forage.js'
import { crops, cropAt, findIds, finds, handful, ripe } from '../src/foragePlan.js'
import { ruinsLocal, ruinsZone, wallDistance } from '../src/forestPlan.js'
import { play } from '../src/gameMode.js'
import { openGround } from '../src/outskirts.js'
import { palPlay, signs } from '../src/pals.js'
import { pocket } from '../src/pocket.js'
import { brushes, gripFactor, layTime, lookTime, pressAt, remedyPlay, smartTime, soreness } from '../src/remedy.js'
import { roadIndex } from '../src/roads.js'
import { soreView } from '../src/soreView.js'
import { askFor, isThing, readThing, writeThing } from '../src/tossPlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { invitation, poseActions, position, readPosition, walkParty } from '../src/walkParty.js'
import { nettleBed, nettleBeds, nettleStands, plantainSpots, verge } from '../src/weedPlan.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : () => {}, set: () => true })
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
const town = readTown(), roads = roadIndex(town.roads)
const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('nettles stand on rich ground beside the paths, never on them', () => {
  const under = footing(town), wrong = []
  assert.ok(nettleStands.length > 60)
  nettleStands.forEach((stand, i) => {
    const [x, z] = stand, bed = nettleBed(stand)
    assert.ok(openGround(x, z), `${x} ${z}`)
    assert.ok(bed.length > 5 && bed.length < 60, `${x} ${z}: ${bed.length}`)
    assert.deepEqual(bed, nettleBed(stand), 'the same for everyone')
    for (const [a, b] of nettleStands.slice(i + 1)) assert.ok(Math.hypot(a - x, b - z) > 5, `${x} ${z}`)
    for (const p of bed) assert.ok(Math.hypot(p.x - x, p.z - z) < (stand[3] ?? 1.6) + 1)
    const kept = nettleBed(stand, (a, b) => !roads.blocked(a, b, null, .3))
    // Anything a path crosses would leave a hole in the bed.
    if (kept.length < .6 * bed.length) wrong.push(['path', x, z])
    const ruin = ruinsZone(x, z)
    if (!ruin && !['grass', 'litter', 'earth'].includes(under({ x, z, season: 1 }))) wrong.push([under({ x, z, season: 1 }), x, z])
    if (ruin) assert.ok(wallDistance(...ruinsLocal(x, z)) > .3, 'beside a wall of the ruin, not in it')
  })
  assert.deepEqual(wrong, [])
  assert.equal(nettleStands.filter(([x, z]) => ruinsZone(x, z)).length, 2)
})

test('a bed is only worked out when somebody comes near', () => {
  let asked = 0
  const beds = nettleBeds(() => 7, () => { asked++; return true }), [x, z] = nettleStands[0]
  assert.deepEqual(beds(x + 300, z + 300, 40), [])
  assert.equal(asked, 0)
  const near = beds(x, z, 8)
  assert.ok(near.length > 5 && near.every(p => p.y === 7 && p.kind === 'nettle'))
  const before = asked
  beds(x + 1, z, 8)
  assert.equal(asked, before, 'and only once')
})

test('plantain keeps to the trodden edge of roads and paths', () => {
  let asked = 0
  const grown = [], clear = (x, z) => { asked++; return !roads.blocked(x, z, null, .08) }
  const make = () => plantainSpots(roads.near, () => 7, clear, () => .85, plants => grown.push(...plants))
  const spots = make(), found = []
  for (const [x, z] of [[1085, 190], [600, 250], [720, 28], [1200, -200]]) found.push(...spots(x, z, 40))
  assert.ok(found.length > 40, `${found.length}`)
  assert.deepEqual(make()(600, 250, 40), spots(600, 250, 40), 'the same for everyone')
  for (const p of found) {
    assert.ok(!roads.blocked(p.x, p.z, null, .08), 'never on the path itself')
    assert.ok(roads.blocked(p.x, p.z, null, verge + .02), `${p.x} ${p.z} is at the edge`)
    assert.equal(p.crop, (1 << crops.plantain.most) - 1)
    assert.ok(grown.includes(p) || grown.some(q => far(p, q) < .001), 'the grass makes room')
  }
  // Cheap to ask again, and nothing far away is looked at.
  const before = asked
  spots(600, 250, 40)
  assert.equal(asked, before)
  const alone = plantainSpots(roads.near, () => 7, () => { asked++; return true })
  asked = 0
  alone(600, 250, 10)
  assert.ok(asked < 400, `${asked}`)
  // Steps have no verge.
  const stairs = plantainSpots(() => [{ x: 0, z: 0, dx: 60, dz: 0, d2: 3600, width: 2, stairs: true }], () => 0)
  assert.deepEqual(stairs(10, 0, 30), [])
})

test('leaves are there from spring to autumn, and nobody picks nettles', () => {
  const leaf = { kind: 'plantain', x: 0, z: -.9, y: 7, size: 1, seed: .4, yaw: 0, crop: 7 }, nettle = { ...leaf, kind: 'nettle', crop: 0 }
  for (const season of [0, 1, 2]) assert.equal(ripe(leaf, season), 7)
  assert.equal(ripe(leaf, 3), 0)
  assert.ok(!cropAt('nettle', 1))
  // Friends on an earlier version know the others by their numbers.
  assert.equal(findIds.at(-1), finds.plantain)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: Math.atan2(1.6, .9), crouch: 0, jump: 0, bob: 0, season: 1 }
  const play = foragePlay({ s, player: { surface: () => 7, climbing: false }, plants: [], more: () => [nettle, leaf] })
  assert.equal(play.target(), leaf)
  for (let n = 1; n <= crops.plantain.most; n++) {
    assert.equal(play.pick(), 'leaves')
    assert.equal(s.leaves, n)
  }
  assert.equal(play.target(), undefined, 'some of the plant stays')
  assert.ok(handful.leaves >= 10)
  assert.ok(isThing('leaves') && askFor('leaves')[0] === 'лист подорожника')
  const thing = { x: 10, y: 7, z: 10, k: 'leaves', a: 1, s: 4 }
  assert.equal(readThing(writeThing(thing)).k, 'leaves')
})

const clump = { kind: 'nettle', x: 0, z: -2, y: 7, size: 1, seed: .4 }
function walkerIn({ plants = [clump], season = 1, chance = .1, ...more } = {}) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, season, leaves: 0, finds: null, ...more }
  const player = { climbing: false, onRoof: false }, heard = [], said = [], eased = [], cried = [], others = []
  const remedy = remedyPlay({ s, player, near: () => plants, friends: () => others, sound: kind => heard.push(kind), said: kind => said.push(kind), eased: by => eased.push(by), cried: p => cried.push(p.slot), random: () => chance })
  const run = seconds => { for (let t = 0; t < seconds - 1e-9; t += 1 / 60) remedy.step(1 / 60) }
  const go = (x, z, pace = 1.4) => {
    for (let left = Math.hypot(x - s.x, z - s.z); left > 1e-6;) {
      const step = Math.min(left, pace / 60)
      s.x += (x - s.x) * step / left
      s.z += (z - s.z) * step / left
      left -= step
      remedy.step(1 / 60)
    }
  }
  return { s, player, remedy, heard, said, eased, cried, others, run, go }
}

test('wading into nettles stings once, holds nobody up and passes by itself', () => {
  const { s, remedy, heard, said, run, go } = walkerIn()
  go(0, -1.3)
  assert.equal(soreness(s), 0, 'close by is not in them')
  go(0, -2)
  assert.deepEqual([s.sore, heard, said], ['sting', ['sting'], ['sting']])
  assert.equal(soreness(s), 2, 'the hand is shaken and looked at')
  assert.ok(Math.abs(s.z + 2) < 1e-6, 'the way on is free')
  go(.2, -2.1)
  go(-.2, -1.9)
  run(lookTime)
  assert.equal(soreness(s), 1)
  assert.equal(heard.length, 1, 'one sting for the whole bed')
  go(0, 0)
  assert.ok(s.smart > .8)
  run(smartTime + 1)
  assert.deepEqual([s.smart, s.sore, soreness(s)], [0, null, 0])
  assert.equal(remedy.status().healed, 0)
  assert.equal(heard.length, 1)
})

test('story stings pause, survive waking and stop costing grip after a leaf or a new day', t => {
  play('tuesday')
  t.after(() => play('explore'))
  let paused = false
  const bag = { saveCare(record) { this.care = record } }
  function visit() {
    const s = { x: 0, z: 0, mode: 'walk', season: 1 }
    const aid = firstAid({ s, bag })
    const remedy = remedyPlay({ s, player: {}, paused: () => paused })
    function step(dt) {
      remedy.step(dt)
      aid.step(dt)
    }
    return { s, aid, remedy, step }
  }
  const a = visit()
  a.remedy.hurt('graze')
  a.step(10)
  assert.equal(gripFactor(a.s), 1)
  a.remedy.hurt('sting')
  a.step(5)
  assert.equal(bag.care.sting, smartTime - 5)
  const b = visit()
  assert.equal(gripFactor(b.s), .75)
  b.s.seat = { woken: true }
  b.step(20)
  b.s.seat = null
  b.s.mode = 'map'
  b.step(20)
  b.s.mode = 'walk'
  paused = true
  b.step(20)
  paused = false
  assert.equal(bag.care.sting, smartTime - 5)
  Object.assign(b.s, { finds: 'leaves', leaves: 1 })
  assert.equal(b.remedy.lay(), true)
  b.step(pressAt)
  assert.equal(b.s.leaves, 0)
  assert.equal(gripFactor(visit().s), 1, 'a spent leaf stays effective on reload')
  b.step(layTime)
  assert.equal(gripFactor(b.s), 1)
  b.remedy.hurt('sting')
  b.step(1)
  assert.equal(gripFactor(b.s), .75)
  b.aid.dawn()
  assert.equal(gripFactor(b.s), 1)
  assert.equal(bag.care, null)
})

test('nothing stings in winter, on a roof, on a seat, in the air or while standing still', () => {
  for (const more of [{ season: 3 }, { seat: {} }, { jump: .4 }, { onShoulders: true }, { swimming: true }, { mode: 'map' }]) {
    const { s, go } = walkerIn(more)
    go(0, -2)
    assert.equal(soreness(s), 0, JSON.stringify(more))
  }
  const roof = walkerIn()
  roof.player.onRoof = true
  roof.go(0, -2)
  assert.equal(soreness(roof.s), 0)
  // A link that lands in the middle of a bed.
  const guest = walkerIn({ x: 0, z: -2 })
  guest.run(3)
  assert.equal(soreness(guest.s), 0)
  Object.assign(guest.s, { x: 40, z: 40 })
  guest.run(.1)
  Object.assign(guest.s, { x: 0, z: -2 })
  guest.run(3)
  assert.equal(soreness(guest.s), 0, 'nor does a jump on the map')
  assert.equal(brushes({ ...clump, kind: 'burdock' }, 1), 0)
  assert.ok(brushes(clump, 0) < brushes(clump, 1), 'young ones are smaller')
})

test('a leaf laid on the sting takes it away and is used up', () => {
  const { s, remedy, heard, eased, run, go } = walkerIn()
  assert.equal(remedy.lay(), undefined, 'no leaf in the hand')
  Object.assign(s, { finds: 'leaves', leaves: 2 })
  assert.equal(remedy.lay(), 'well')
  assert.ok(!remedy.ready())
  go(0, -2)
  go(0, 0)
  assert.ok(remedy.ready())
  assert.equal(remedy.lay(), true)
  assert.equal(remedy.lay(), undefined, 'one at a time')
  assert.equal(soreness(s), 3)
  run(pressAt - .1)
  assert.deepEqual([s.leaves, s.smart > .9], [2, true])
  run(.2)
  assert.equal(s.leaves, 1)
  assert.deepEqual(heard, ['sting', 'soothe'])
  run(layTime)
  assert.deepEqual([s.smart, s.sore, soreness(s), eased], [0, null, 0, [false]])
  assert.equal(remedy.lay(), 'well')
  assert.ok(layTime < 5 && layTime < smartTime / 10)
})

test('putting the leaf away before it touches keeps it', () => {
  const { s, remedy, run } = walkerIn({ finds: 'leaves', leaves: 1 })
  remedy.hurt('sting')
  remedy.lay()
  run(pressAt / 2)
  s.finds = null
  run(1)
  assert.deepEqual([s.leaves, soreness(s) < 3, s.smart > .9], [1, true, true])
  s.finds = 'leaves'
  assert.ok(remedy.lay())
  run(pressAt + .1)
  // The last one is on the hand by now.
  s.finds = null
  run(layTime)
  assert.deepEqual([s.leaves, s.smart], [0, 0])
})

test('somebody who takes hold of a rock has both hands there', () => {
  const { s, player, remedy, run } = walkerIn({ finds: 'leaves', leaves: 1 })
  remedy.hurt('sting')
  player.climbing = true
  run(.1)
  assert.equal(soreness(s), 1)
  player.climbing = false
  assert.ok(remedy.lay())
  run(pressAt + .2)
  player.climbing = true
  run(.3)
  assert.deepEqual([soreness(s), s.smart, s.leaves], [0, 0, 0], 'the leaf has helped all the same')
})

test('a slip on the stones scrapes a hand now and then, but not in winter', () => {
  const slip = (options = {}) => {
    const w = walkerIn({ plants: [], ...options })
    w.s.slips = 1
    w.run(.1)
    return w
  }
  const { s, heard, said, remedy, run } = slip()
  assert.deepEqual([s.sore, heard, said], ['graze', ['graze'], ['graze']])
  Object.assign(s, { finds: 'leaves', leaves: 1 })
  assert.ok(remedy.lay())
  run(layTime + .1)
  assert.equal(s.smart, 0)
  assert.equal(soreness(slip({ chance: .9 }).s), 0, 'most slips end well')
  assert.equal(soreness(slip({ season: 3 }).s), 0)
})

test('friends see the sore hand and the leaf, and an older or odd message does no harm', () => {
  const { s, remedy, run } = walkerIn({ immersion: 0, bob: 0, crouch: 0, fov: 60, fling: Infinity, burs: 0, worn: [] }), player = { surface: () => 7, climbing: false, onRoof: false }, changed = poseActions()
  const seen = () => readPosition(JSON.stringify(position(s, player)))
  assert.equal('sore' in seen(), false)
  changed(s, player, null)
  remedy.hurt('sting')
  assert.equal(seen().sore, 2)
  assert.ok(changed(s, player, null), 'told at once')
  run(lookTime + .1)
  assert.equal(seen().sore, 1)
  Object.assign(s, { finds: 'leaves', leaves: 2 })
  remedy.lay()
  assert.deepEqual([seen().sore, seen().finds], [3, 'leaves'])
  const raw = position(s, player)
  for (const sore of [0, 4, 1.5, 'x', null, true]) assert.equal(readPosition(JSON.stringify({ ...raw, sore })).sore, undefined)
})

test('somebody else’s sting is heard once, close by', () => {
  const { others, cried, run } = walkerIn({ plants: [] })
  others.push({ slot: 1, x: 5, z: 0, sore: 2 }, { slot: 2, x: 90, z: 0, sore: 2 })
  run(1)
  assert.deepEqual(cried, [1])
  others[0].sore = 1
  run(.1)
  others[0].sore = 2
  run(.1)
  assert.deepEqual(cried, [1, 1])
})

test('a leaf can be laid on a friend’s hand', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: .1, jump: 0, crouch: 0, immersion: 0, season: 1, fov: 60, bob: 0, burs: 0, worn: [], finds: 'leaves', leaves: 2 }
  const player = { surface: () => 5, climbing: false, seatAction: () => undefined, wallAt: () => false, blockedAt: () => false, snowBlocked: () => false, stepTo() {} }
  const other = { slot: 1, x: 0, y: 5, z: -1.4, crouch: 0, burs: 2, sore: 1 }, signed = []
  let spent = 0
  const pals = palPlay({ s, player, bag: pocket(() => {}, () => ({ getItem: () => null, setItem() {} })), friends: () => [other], tosses: () => ({ inHand: () => ({ k: 'leaves' }) }), sign: (...a) => signed.push(a), spend: () => spent++ })
  assert.equal(pals.target().act, 'leaf')
  assert.equal(pals.use(), 'leaf')
  assert.deepEqual([signed, spent], [[['leaf', 1]], 1])
  other.sore = 3
  assert.notEqual(pals.target()?.act, 'leaf', 'there is one on it already')
  delete other.sore
  assert.equal(pals.target().act, 'give', 'else it is handed over like anything else')
  // At the other end it goes on by itself, without a leaf of their own.
  const mine = walkerIn()
  assert.equal(mine.remedy.tend(), undefined, 'nothing to lay it on')
  mine.remedy.hurt('sting')
  assert.ok(mine.remedy.tend())
  mine.run(layTime + .1)
  assert.deepEqual([mine.s.smart, mine.s.leaves, mine.eased], [0, 0, [true]])
})

test('the host passes the sign on', async t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1000 })
  const peer = Object.assign(new EventEmitter(), { open: true, destroyed: false, destroy() {} }), heard = []
  const base = { x: 100, y: 7, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0, upper: false, roof: false, jumping: false, swimming: false, climbing: false }
  let token
  const party = walkParty({ makePeer: () => peer, sample: () => base, receive() {}, changed: (_, code) => { token = code ?? token }, onSign: (...a) => heard.push(a) })
  await party.start()
  peer.emit('open')
  const join = () => {
    const out = [], c = Object.assign(new EventEmitter(), { serialization: 'raw', open: true, out, send: m => out.push(m), close() {}, dataChannel: { bufferedAmount: 0 }, peerConnection: new EventEmitter() })
    peer.emit('connection', c)
    c.emit('data', 'join ' + invitation(token).key)
    t.mock.timers.tick(80)
    c.emit('data', JSON.stringify(base))
    t.mock.timers.tick(80)
    return c
  }
  const a = join(), b = join()
  a.emit('data', 'sign leaf 2')
  assert.deepEqual(heard, [['leaf', 2, 1]])
  assert.ok(b.out.includes('from 1 sign leaf 2'))
  assert.ok(signs.includes('leaf'))
  party.leave()
})

test('both hands meet over the leaf, on a friend and in your own view', () => {
  const still = { x: 0, y: 0, z: 0, yaw: 0, crouch: 0, depth: 0 }
  for (const [name, more] of Object.entries({ standing: {}, 'looking down': { pitch: .6 }, 'looking up': { pitch: -.6 }, crouching: { crouch: .67 } })) {
    const avatar = trailWalker(true)
    for (let i = 0; i < 4; i++) avatar.update({ pitch: 0, ...still, ...more, finds: 'leaves', sore: 3 }, .1, 1, null, true)
    avatar.root.updateWorldMatrix(true, true)
    const [left, right] = avatar.limbs.map(({ fore }) => fore.localToWorld(new T.Vector3(0, -.3, 0)))
    assert.ok(left.distanceTo(right) < .26, `${name}: ${left.distanceTo(right)}`)
    const back = avatar.chest.worldToLocal(left.clone())
    assert.ok(back.z < -.2 && back.y > -.05 && back.y < .6, `${name}: in front of the chest`)
    // And down again.
    for (let i = 0; i < 4; i++) avatar.update({ pitch: 0, ...still, ...more }, .1, 1, null, true)
    avatar.root.updateWorldMatrix(true, true)
    assert.ok(avatar.limbs[0].fore.localToWorld(new T.Vector3(0, -.3, 0)).distanceTo(left) > .15, name)
  }
  // Your own view, on a wide screen and on a phone.
  for (const aspect of [1.7, .46]) {
    const camera = new T.PerspectiveCamera(60, aspect, .05, 100), sore = soreView(camera), carry = carryView(camera, new T.Group())
    const s = { mode: 'walk', finds: 'leaves', leaves: 2, sore: 'sting', smart: 1, ache: lookTime, laying: pressAt + .3, tended: false, eating: Infinity, blowing: Infinity, burThrow: Infinity, fling: Infinity, season: 1, fluff: 0 }
    carry(s, { release: 9, lift: 9 }, true, 0, false)
    sore(s, 0, false)
    camera.updateMatrixWorld(true)
    const leaves = [], blade = plantainLeaf()
    camera.traverseVisible(o => {
      if (o.isMesh && o.geometry === blade) {
        const middle = o.localToWorld(new T.Vector3(0, .09, 0)).project(camera)
        leaves.push(middle)
      }
    })
    assert.ok(leaves.length >= 2, `${leaves.length}`)
    for (const p of leaves) assert.ok(Math.abs(p.x) < .9 && p.y > -.95 && p.y < 0, `${aspect}: ${p.x} ${p.y}`)
    const spread = Math.max(...leaves.map(p => Math.hypot((p.x - leaves[0].x) * aspect, p.y - leaves[0].y)))
    assert.ok(spread < .34, `${aspect}: ${spread}`)
    sore(null, 0, false)
    assert.equal(camera.children.some(o => o.visible && o.children.some(c => c.scale.x === -1)), false)
  }
})

test('a single leaf crosses from the fingers onto the palm without doubling or moving at contact', () => {
  for (const aspect of [1.78, .46, 2.35]) {
    const camera = new T.PerspectiveCamera(58, aspect, .02, 80)
    const draw = carryView(camera, new T.Group()), sore = soreView(camera)
    const s = { mode: 'walk', finds: 'leaves', smart: 1, sore: 'sting', ache: lookTime }
    const at = age => {
      s.laying = age
      s.leaves = Number(age < pressAt)
      draw(s, { lift: 2, release: 2, time: age }, true, 1, false)
      sore(s, 1, false)
      camera.updateMatrixWorld(true)
      const seen = []
      camera.traverseVisible(o => { if (o.geometry === plantainLeaf()) seen.push(o.matrixWorld.clone()) })
      assert.equal(seen.length, 1)
      return seen[0]
    }
    at(pressAt - .07)
    const before = at(pressAt - .00001), after = at(pressAt)
    assert.ok(before.elements.every((v, i) => Math.abs(v - after.elements[i]) < .00001))
    at(pressAt + .05)
    at(2.7)
  }
})

test('work gloves protect palms on slips, gaiters protect against nettles and neither heals a previous hurt', () => {
  const a = walkerIn({ gloves: true, gaiters: true })
  a.s.slips = 1
  a.go(0, -2)
  assert.deepEqual(a.said, [])
  a.s.gaiters = false
  a.go(0, -2.1)
  assert.deepEqual(a.said, ['sting'])
  a.s.gaiters = true
  a.run(1)
  assert.equal(a.s.sore, 'sting')

  const b = walkerIn({ gloves: true, gaiters: true })
  b.s.slips = 1
  b.run(.1)
  b.s.gloves = false
  b.run(.1)
  assert.deepEqual(b.said, [])
  b.s.slips++
  b.run(.1)
  assert.deepEqual(b.said, ['graze'])
  b.s.gloves = true
  b.run(1)
  assert.equal(b.s.sore, 'graze')
})
