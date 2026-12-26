import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { carryView, findsHand, foodHand, letOpen } from '../src/carryHand.js'
import { crackerPlay } from '../src/crackers.js'
import { limits } from '../src/handGrip.js'
import { flingTime } from '../src/tossPlan.js'
import { pocket } from '../src/pocket.js'
import { snowPlay } from '../src/snowPlay.js'
import { cans } from '../src/sprayPlan.js'
import { burrUp, flickTime, leavesAt, swingTime, throwPose, throwWay, thumbOut } from '../src/throwPose.js'
import { tossPlay } from '../src/toss.js'
import { trailWalker } from '../src/trailWalker.js'
import { position, readPosition } from '../src/walkParty.js'

const paint = new Proxy({}, { get: (_, k) => /Gradient$/.test(k) ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 40 }) : k === 'getImageData' || k === 'createImageData' ? (...a) => ({ data: new Uint8ClampedArray(4 * a.at(-1) * a.at(-2)) }) : () => {}, set: () => true })
globalThis.Path2D ??= class { moveTo() {} lineTo() {} quadraticCurveTo() {} bezierCurveTo() {} closePath() {} arc() {} ellipse() {} rect() {} addPath() {} }
globalThis.document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) }
const { model } = await import('../src/thingView.js')

const ways = ['arm', 'scoop', 'dart', 'disc', 'flick'], idle = { eating: 1, blowing: 9, burThrow: 9, crackerThrow: 9, canAge: 1, mealAge: Infinity, fling: Infinity }
const values = ({ x, y, z, pitch, yaw, roll }) => [x, y, z, pitch, yaw, roll]

test('the arm goes through a throw without a jump, and ends out of sight', () => {
  for (const way of ways) for (const force of [0, .2, .5, 1]) {
    const pull = .35 + .65 * force, label = `${way} ${force}`
    let last = values(throwPose(way, 0, -1, force))
    assert.ok(last.every(v => Math.abs(v) < 1e-9), label)
    for (let p = 0; p <= pull; p += .01) {
      const now = values(throwPose(way, p, -1, force))
      now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < .035, `${label}: drawing back ${p}`))
      last = now
    }
    for (let age = 0; age < swingTime + .05; age += 1 / 480) {
      const now = values(throwPose(way, pull, age, force))
      // Ten units in a second and a half turn in a tenth is as quick as an arm gets.
      now.forEach((v, i) => assert.ok(Math.abs(v - last[i]) < .06, `${label}: ${age} ${v} ${last[i]}`))
      last = now
    }
    if (way === 'flick') assert.ok(last.every(v => Math.abs(v) < 1e-9), 'the hand is back where it was')
    else assert.ok(last[1] <= -1, label)
  }
})

test('a gentle toss comes from below and a hard throw from over the shoulder', () => {
  const low = throwPose('arm', .35, -1), high = throwPose('arm', 1, -1)
  assert.ok(low.y < -.08 && low.pitch < 0 && low.over === 0)
  assert.ok(high.y > .3 && high.pitch > .5 && high.over === 1)
  // The hand swings up as it lets go, or comes down.
  assert.ok(throwPose('arm', .35, .17, 0).pitch > .3)
  assert.ok(throwPose('arm', 1, .17, 1).pitch < -.6)
  assert.deepEqual(['burs', 'samolyotik', 'tarelka', 'blueberries', 'dushes', undefined].map(throwWay), ['flick', 'dart', 'disc', 'scoop', 'arm', 'arm'])
  assert.equal(flingTime, swingTime)
})

test('the fingers hold on until the thing leaves, and open after that', () => {
  for (const way of ways.slice(0, 4)) for (const force of [0, 1]) {
    const at = leavesAt(way, force)
    assert.ok(at > .04 && at < .1)
    assert.ok(throwPose(way, 1, -1, force).holds && throwPose(way, 1, at - .001, force).holds && !throwPose(way, 1, at, force).holds)
    assert.equal(throwPose(way, 1, at - .03, force).open, 0)
    assert.equal(throwPose(way, 1, at + .06, force).open, 1)
  }
  const reach = hand => {
    // How far the ends of the fingers are from the wrist.
    const { geometry } = hand.children[0], p = geometry.attributes.position, { wrist } = hand.userData, at = new T.Vector3()
    let far = 0
    for (let i = 0; i < p.count; i++) far = Math.max(far, at.fromBufferAttribute(p, i).distanceTo(wrist))
    return far
  }
  for (const make of [() => foodHand('dushes'), () => foodHand('semerenko'), () => findsHand('sticks')]) {
    const hand = make(), closed = hand.children[0].geometry, before = reach(hand)
    letOpen(hand, 1)
    assert.ok(reach(hand) > before + .01, `${before} ${reach(hand)}`)
    letOpen(hand, 0)
    assert.equal(hand.children[0].geometry, closed)
  }
})

test('a bur is flicked by the thumb from behind the first finger', () => {
  const hand = findsHand('burs'), [mitten, burs] = hand.children, tips = () => mitten.geometry.userData.fingers.map(f => f.curve.getPoint(1)), base = mitten.geometry
  hand.userData.show(4, false)
  assert.deepEqual(burs.children.map(b => b.visible), [true, true, true])
  const [index, , , , thumb] = tips()
  // The thumb is caught: its end touches the inside of the first finger.
  assert.ok(index.distanceTo(thumb) < .04, `${index.distanceTo(thumb)}`)
  const radius = .0158, on = burs.children[0].position, top = base.userData.fingers.at(-1).curve.getPoints(20)
  const rests = Math.min(...top.map(p => p.distanceTo(on)))
  assert.ok(rests > radius + .008 && rests < radius + .03, `it lies on the thumb: ${rests}`)
  // Out within a twenty-fifth of a second, as straight as a real thumb goes.
  assert.equal(thumbOut(0), 0)
  assert.equal(thumbOut(.04), 1)
  assert.equal(thumbOut(.12), 1)
  assert.equal(thumbOut(flickTime), 0)
  assert.equal(burrUp(flickTime), 1)
  hand.userData.show(3, false, .05)
  assert.deepEqual(burs.children.map(b => b.visible), [false, true, true], 'the one on the thumb is gone')
  const poses = base.userData.kept.flick.slice(1).map(g => g.userData)
  for (const { pose, fingers } of poses) {
    for (const [angles, { low, high }] of [...pose.fingers.map(f => [f, limits.finger]), [pose.thumb, limits.thumb]]) angles.forEach((a, i) => assert.ok(a > low[i] - 1e-6 && a < high[i] + 1e-6, `${angles}`))
    assert.equal(fingers.length, 5)
  }
  const out = poses.at(-1).fingers.at(-1).curve, end = out.getPoint(1), others = poses.at(-1).fingers.slice(0, 4)
  assert.ok(end.distanceTo(thumb) > .05 && end.y > thumb.y + .03 && end.z < hand.userData.wrist.z - .03, `up and ahead: ${end.toArray()} ${thumb.toArray()}`)
  const nearest = Math.min(...others.flatMap(({ curve }) => curve.getPoints(16).slice(3).flatMap(p => out.getPoints(16).slice(8).map(q => p.distanceTo(q)))))
  assert.ok(nearest > .024, `past the fingers, not through them: ${nearest}`)
  // The next one is on the thumb before another flick, and the last leaves it empty.
  hand.userData.show(3, false, flickTime)
  assert.deepEqual(burs.children.map(b => b.visible), [true, true, true])
  hand.userData.show(1, true, Infinity)
  assert.deepEqual(burs.children.map(b => b.visible), [true, false, false])
  for (const age of [0, .1, .2, .4]) {
    hand.userData.show(0, true, age)
    assert.ok(burs.children.every(b => !b.visible))
  }
})

test('your own view shows the thing until it leaves, and then an open hand', () => {
  const camera = new T.PerspectiveCamera(60, 16 / 9, .02, 50), view = carryView(camera, model({ k: 'snowball' })), group = camera.children[0]
  const draw = (state, play = {}) => {
    view({ ...idle, ...state }, { lift: 1, release: 9, ...play }, true, 0, false)
    camera.updateMatrixWorld(true)
    const shown = group.children.find(o => o.userData.wrist && o.visible)
    return { shown, seen: group.visible, item: shown?.userData.item.visible, at: shown && new T.Vector3().setFromMatrixPosition(shown.matrixWorld).project(camera) }
  }
  // Only the snowball hand is prepared before the first click.
  const before = group.children.length
  view.prepareBall()
  const palm = group.children.at(-1)
  assert.equal(group.children.length, before + 1)
  assert.equal(draw({ snowball: true }).shown, palm)
  view.prepareBall()
  assert.equal(group.children.length, before + 1)
  for (const [state, thrown] of [
    [{ food: 'dushes', foodLeft: 4 }, t => ({ fling: t, food: 'dushes' })], [{ rocket: true }, t => ({ fling: t, rocket: true })],
    [{ finds: 'sticks', sticks: 1 }, t => ({ finds: 'sticks', sticks: 0, fling: t })], [{ can: cans[0].id }, t => ({ can: cans[0].id, fling: t })],
    [{ cracker: 'petards', crackerLit: 2 }, t => ({ cracker: 'petards', crackerLit: 0, crackerThrow: t })],
  ]) {
    draw({ ...state, pull: 1, flung: 1 })
    const label = JSON.stringify(state)
    assert.equal(draw({ ...state, ...thrown(.03), flung: 1 }).item, true, label)
    const after = draw({ ...state, ...thrown(.12), flung: 1 })
    assert.equal(after.item, false, label)
    assert.ok(Math.abs(after.at.x) < 1 && Math.abs(after.at.y) < 1, `${label}: the arm follows through in sight`)
    assert.ok(draw({ ...state, ...thrown(.34), flung: 1 }).at.y < -1, label)
  }
  // A snowball is no longer carried once it is thrown.
  draw({ snowball: true, pull: 1 })
  assert.equal(draw({ flung: 1 }, { release: .03 }).item, true)
  assert.equal(draw({ flung: 1 }, { release: .12 }).item, false)
  assert.equal(draw({ flung: 1 }, { release: swingTime + .01 }).seen, false)
  // The hand that flicks stays where it is.
  const rest = draw({ finds: 'burs', burs: 3 }).at
  for (const t of [.02, .1, .2, .3]) assert.ok(draw({ finds: 'burs', burs: 2, burThrow: t }).at.distanceTo(rest) < .25)
  // With less motion there is no swing at all.
  view({ ...idle, food: 'dushes', foodLeft: 4, fling: .03 }, { lift: 1, release: 9 }, true, 0, true)
  assert.equal(group.children.find(o => o.userData.wrist && o.visible).userData.item.visible, false)
})

const open = { surface: () => 0, wallAt: () => false, snowBlocked: () => false, roofTop: () => -Infinity, climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, snowGround: () => 0, stand: () => 0 }
test('what you throw is not seen in the air while it is still in the hand', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, immersion: 0, ...idle, burs: 3, finds: 'burs' }, lying = new Map(), held = []
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const toss = tossPlay({ s, player: open, bag, self: () => 1, hold: item => { held.push(item); toss.changed() }, drops: () => lying, send: item => lying.set(lying.size + 1, { ...item, by: 1, time: 1, touch: 1 }) })
  const throwOne = () => {
    toss.press()
    assert.equal(toss.release(), s.finds ?? s.food)
    lying.set(99, { k: 'dushes', x: 5, y: 0, z: 0, by: 2, age: 0, time: 1, touch: 1, legs: [[0, 1, 0, 0, 0, 0, 1]] })
    return lying.get([...lying.keys()].filter(k => k !== 99).at(-1))
  }
  // A bur springs off at once, and the hand stays up for the next one.
  let item = throwOne()
  toss.step(1 / 60)
  assert.equal(item.held, false)
  assert.equal(readPosition(JSON.stringify(position(s, open))).finds, 'burs', 'friends still see the others in your hand')
  for (let t = 0; t < .4; t += 1 / 60) toss.step(1 / 60)
  assert.deepEqual([held, s.fling, s.finds], [[], Infinity, 'burs'])
  // A bottle goes along with the hand first. That of a friend is seen at once.
  lying.clear()
  Object.assign(s, { finds: null, food: 'dushes', foodLeft: 4 })
  bag.buyFood('dushes')
  item = throwOne()
  assert.equal(s.flung, 0)
  toss.step(1 / 60)
  assert.deepEqual([item.held, lying.get(99).held], [true, false])
  assert.equal(readPosition(JSON.stringify(position(s, open))).food, undefined)
  for (let t = 0; t < .1; t += 1 / 60) toss.step(1 / 60)
  assert.equal(item.held, false)
})

test('snowballs and crackers wait for the arm as well', () => {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 3, crackerLit: 0, crackerThrow: Infinity }, snow = snowPlay(s, open)
  s.snowball = s.hasSnowball = true
  s.flung = .5
  assert.equal(snow.use(12), 'throw')
  const [ball] = snow.balls
  assert.equal(ball.held, leavesAt('arm', .5))
  assert.ok(ball.aside[0] > .1 && ball.aside[1] < 0, 'from the right hand')
  snow.receive({ x: 0, y: 0, z: 0, yaw: Math.PI, pitch: 0, crouch: 0 }, 2)
  assert.ok(snow.balls[1].held === 0 && snow.balls[1].aside[0] < -.1)
  const bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null), sent = []
  bag.takeCrackers('petards', 1)
  s.cracker = 'petards'
  s.snowball = false
  const petards = crackerPlay({ s, player: open, bag, send: shot => sent.push(shot) })
  assert.equal(petards.use(), 'lit')
  petards.hurl(1.56)
  assert.ok(Math.abs(s.flung - 1) < 1e-9 && petards.live[0].held === leavesAt('arm', s.flung))
  assert.equal(sent[0].held, undefined, 'friends see it at once')
})

test('friends swing low or high, and flick a bur with the thumb', () => {
  const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, depth: 0 }, avatar = trailWalker(false), wrist = new T.Vector3()
  avatar.update({ ...still, snowball: true }, .1, 1, null, true)
  const [, right] = avatar.limbs, at = (p, time) => {
    for (let t = 0; t < time; t += 1 / 120) avatar.update({ ...still, ...p }, 1 / 120, 1, null, false)
    avatar.root.updateWorldMatrix(true, true)
    return right.fore.localToWorld(wrist.set(0, -.3, 0)).clone()
  }
  const low = at({ snowball: true, pull: .25 }, .6), high = at({ snowball: true, pull: 1 }, .6)
  assert.ok(high.y > low.y + .5 && high.z > 0, `${low.toArray()} ${high.toArray()}`)
  const top = force => {
    at({}, 1)
    avatar.fling(force)
    const way = Array.from({ length: 24 }, () => at({}, 1 / 60))
    assert.ok(Math.min(...way.map(p => p.z)) < -.4, 'the hand ends in front')
    return way.slice(0, 8).reduce((most, p) => Math.max(most, p.y), 0)
  }
  assert.ok(top(1) > top(0) + .15)
  // It is gone from the hand at once, though word of that comes a little later.
  const full = () => { let n = 0; avatar.root.traverseVisible(o => { n += o.userData.wrist ? 1 : 0 }); return n }
  at({ snowball: true }, .5)
  assert.equal(full(), 1)
  avatar.fling(1)
  at({ snowball: true }, .05)
  assert.equal(full(), 0)
  // The thumb goes up, and the hand is held out in front all the while.
  at({ finds: 'burs' }, .3)
  avatar.flick()
  const out = at({ finds: 'burs' }, .1), hands = []
  avatar.root.traverse(o => { if (o.userData.wrist && o.visible) hands.push(o) })
  assert.equal(hands.length, 1)
  assert.equal(hands[0].userData.item.children[0].visible, false)
  assert.ok(out.z < -.25, `${out.z}`)
  at({ finds: 'burs' }, .5)
  assert.equal(hands[0].userData.item.children[0].visible, true)
})
