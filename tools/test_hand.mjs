// A hand down from the top of something steep: who can give and take one, how the friend below comes
// up, and what everybody sees of it.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clasp } from '../src/gripPlan.js'
import { deep, handTime, helpUp, inReach, shallow } from '../src/helpUp.js'
import { palPlay, signs } from '../src/pals.js'
import { roofField } from '../src/roofWalk.js'
import { passOn, position, readPosition } from '../src/walkParty.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { walker } = await import('../src/walk.js'), { trailWalker } = await import('../src/trailWalker.js'), { climbView } = await import('../src/climbView.js')

const { abs, hypot, max, min, PI } = Math
// A smooth block, `tall` high, that nobody gets up without help. Its edge is at z = 0.
function block(tall) {
  const quads = [[[-8, 0, 0], [8, 0, 0], [8, tall, 0], [-8, tall, 0]], [[-8, tall, 0], [8, tall, 0], [8, tall, -20], [-8, tall, -20]]]
  const level = (x, z) => z <= 0 ? tall : 0
  return { tall, level, faces(x0, y0, z0, x1, y1, z1, add) {
    for (const [a, b, c, d] of quads) if (min(a[1], c[1]) <= y1 && max(a[1], c[1]) >= y0 && min(a[2], c[2]) <= z1 && max(a[2], c[2]) >= z0) {
      add(...a, ...b, ...c, 0)
      add(...a, ...c, ...d, 0)
    }
  } }
}
// Two friends, each with a page of their own: the first is on top and the second at the foot.
function pair(tall = 2.1, { high = {}, low = {}, buildings = [], terrain, handrails = [], roof } = {}) {
  const rock = block(tall), wire = []
  const level = terrain ?? rock.level
  const page = (slot, at) => {
    const s = { mode: 'walk', season: 1, weather: 'clear', pitch: .6, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity, immersion: 0, crouch: 0, ...at }
    const player = walker({ buildings, lakes: [], roads: [] }, s, false, level, level, handrails, roof, { chance: () => .5, rock: { near: () => true, faces: rock.faces, wet: () => 0 } })
    player.start(at.x, at.z, at.yaw, false, true)
    Object.assign(s, { pitch: .6, ...at })
    const me = { slot, s, player, sounds: [] }
    me.pose = () => readPosition(JSON.stringify(position(s, player)))
    me.help = helpUp({ s, player, slot: () => slot, friends: () => me.others.map(o => ({ ...o.pose(), slot: o.slot, visit: o })),
      sign: (what, to) => wire.push([what, to, slot]), sound: kind => me.sounds.push(kind) })
    me.pals = palPlay({ s, player, bag: { eatFood() {} }, friends: () => me.others.map(o => ({ ...o.pose(), slot: o.slot })), slot: () => slot, tosses: () => ({ inHand: () => null }), sign() {} })
    return me
  }
  const top = page(0, { x: 0, z: -.4, yaw: PI, ...high }), foot = page(1, { x: .1, z: .42, yaw: 0, ...low })
  top.others = [foot]
  foot.others = [top]
  const run = (time, { ahead = 0, walks = 0, until = () => false } = {}) => {
    let t = 0
    for (; t < time && !until(); t += 1 / 60) {
      for (const [me, forward] of [[top, walks], [foot, ahead]]) {
        me.help.step(1 / 60, forward, !!forward)
        me.player.step(1 / 60, 0, -forward, false, undefined, me.s.offer === 'hand', me.others.map(o => o.pose()))
        me.pals.step(1 / 60)
        if (me.s.use && (me.s.use.left -= 1 / 60) <= 0) me.s.use = null
      }
      for (const [what, to, from] of wire.splice(0)) for (const me of [top, foot]) if (me.slot === to && what === 'hand') {
        const friend = me.others.find(o => o.slot === from)
        me.help.met({ ...friend.pose(), slot: from, visit: friend })
      }
    }
    return t
  }
  const height = me => me.player.surface(me.s.x, me.s.z) + me.s.jump
  return { top, foot, run, height, rock, page }
}

test('a hand is in reach of a friend who is a step too high, and nowhere else', () => {
  const at = (far, up) => [{ x: 0, y: 0, z: far }, { x: 0, y: up, z: 0 }]
  assert.ok(inReach(...at(.8, 2.1)) && inReach(...at(.8, 1.2)))
  assert.ok(!inReach(...at(.8, deep + .1)) && !inReach(...at(.8, shallow - .1)) && !inReach(...at(1.9, 2.1)))
  assert.ok(!inReach(...at(1.6, 1)), 'a slope to walk up')
  for (const up of [1, 1.4, 1.8, 2.1, 2.4]) {
    const [low, high] = at(.84, up), hands = clasp(low, high)
    assert.ok(hands.y <= low.y + 2.07 && hands.y >= high.y - .4 && hands.y <= high.y + 1, `${up}`)
    // Never inside the block: its edge is halfway between them.
    if (hands.y < high.y) assert.ok(hands.z > .42, `${up}: ${hands.z}`)
  }
})

test('a friend cannot pull somebody through a solid wall between two clear footholds', () => {
  const wall = [[-3, -.05], [3, -.05], [3, .05], [-3, .05]]
  const positions = { high: { z: -.62 }, low: { z: .6 } }
  const clear = pair(1.8, positions)
  assert.equal(clear.top.help.target()?.act, 'give')
  const { top, foot } = pair(1.8, { ...positions, buildings: [[1, wall]] })
  assert.ok(inReach(foot.pose(), top.pose()))
  assert.equal(top.help.target()?.act, undefined)
  top.s.offer = 'hand'
  assert.equal(foot.help.target()?.act, undefined)
  assert.equal(foot.player.takeHand(top.pose()), false)
})

test('a ridge higher than both friends cannot be crossed by holding out a hand', () => {
  const terrain = (x, z) => abs(z) < .14 ? 5 : z < 0 ? 1.8 : 0
  const { top, foot } = pair(1.8, { high: { z: -.62 }, low: { z: .6 }, terrain })
  assert.equal(top.help.target()?.act, undefined)
  assert.equal(foot.player.takeHand(top.pose()), false)
})

test('a clear handhold still leads around an obstruction on the way to one landing', () => {
  const positions = { high: { z: -.62 }, low: { z: .6 } }
  const landing = ({ top, foot }) => foot.player.roomBeside(foot.pose(), top.pose())
  assert.ok(landing(pair(1.8, positions)).x > .5)
  const post = [[.52, -.1], [.72, -.1], [.72, .06], [.52, .06]]
  const p = pair(1.8, { ...positions, buildings: [[1, post]] })
  assert.equal(p.top.help.target()?.act, 'give')
  assert.ok(landing(p).x < -.5)
})

test('a hand up leaves room for the head under beams and awnings', () => {
  const landing = ({ top, foot }) => foot.player.roomBeside(foot.pose(), top.pose())
  const low = { x: 0 }
  // Both feet would fit at the first landing. The beam is at chest height.
  const beam = { ring: [[.61, -.3], [1.4, -.3], [1.4, -.9], [.61, -.9]], underside: 2.9, to: 3 }
  assert.ok(landing(pair(1.8, { low, handrails: [beam] })).x < -.5)
  // A narrow awning over the lip is between two clear places.
  for (const [y, clear] of [[2.9, false], [4.1, true]]) {
    const roof = roofField()
    roof.face([[-3, y, -.03], [3, y, -.03], [3, y, .03], [-3, y, .03]], undefined, false)
    const p = pair(1.8, { low, roof })
    assert.equal(p.top.help.target()?.act, clear ? 'give' : undefined)
    assert.equal(p.foot.player.takeHand(p.top.pose()), clear)
  }
})

test('a hand up skips a sloping rock face for the ledge on the other side', () => {
  // At x = .66 the drop is still within reach, but too steep to stand on.
  const terrain = (x, z) => z > 0 ? 0 : 1.8 - min(.6, max(0, x - .56) * 3)
  const { top, foot, run, height } = pair(1.8, { low: { x: 0 }, terrain })
  run(.2)
  assert.equal(top.help.use(), 'give')
  run(.35)
  assert.equal(foot.help.use(), 'take')
  run(2)
  assert.ok(foot.s.x < -.5)
  assert.equal(height(foot), 1.8)
})

test('somebody at the foot of a smooth wall takes the hand and stands on top beside the friend', () => {
  for (const tall of [1.2, 1.7, 2.1, 2.35]) {
    const { top, foot, run, height, rock } = pair(tall)
    run(.3)
    const offer = top.help.target()
    assert.equal(offer?.act, 'give', `${tall}`)
    assert.equal(offer.friend.slot, 1)
    assert.equal(foot.help.target(), undefined, 'no hand is out yet')
    top.help.use(offer)
    run(.7)
    assert.ok(top.s.offer === 'hand' && top.s.crouch > .6 && top.s.help.lift > .95 && top.s.use, 'on their knees with the hand out')
    assert.equal(top.pose().up, 'hand')
    assert.equal(top.help.target()?.act, 'rest', 'the same key takes it back')
    const taken = foot.help.target()
    assert.equal(taken?.act, 'take')
    foot.s.arms = .1
    assert.equal(foot.help.use(taken), 'take')
    assert.ok(foot.player.climbing && foot.s.press.held)
    const time = run(4, { until: () => !foot.player.climbing })
    assert.ok(time > .4 && time < 1.4, `${tall}: up in ${time.toFixed(2)} s`)
    assert.ok(abs(height(foot) - rock.tall) < .02 && foot.s.z < -.1)
    const apart = hypot(foot.s.x - top.s.x, foot.s.z - top.s.z)
    assert.ok(apart > .55 && apart < 1.1, `${tall}: ${apart.toFixed(2)} m from each other`)
    assert.ok(foot.s.arms > .35, 'they have done half of the work')
    run(1.5)
    assert.ok(!top.s.offer && !top.s.help && top.s.crouch < .01, 'and the friend gets up again')
    assert.deepEqual([top.sounds, foot.sounds], [['clap'], ['clap']])
    assert.equal(top.help.target(), undefined)
  }
})

test('whoever climbs on towards a hand is pulled up without a key', () => {
  const { top, foot, run, height } = pair(2.1)
  run(.2)
  top.help.use(top.help.target())
  run(.5)
  // Hanging on the wall somewhere below it.
  Object.assign(foot.s, { climb: { x: .1, y: .15, z: .3, nx: 0, nz: 1, age: 2, limbs: [], lift: 1, side: 0 } })
  assert.equal(foot.help.target()?.act, 'take')
  let steps = 0
  while (foot.s.climb && steps++ < 60) foot.help.step(1 / 60, 1, true)
  assert.ok(steps > 10 && steps < 22, `${steps} frames`)
  run(3, { until: () => !foot.player.climbing })
  assert.ok(height(foot) > 2)
  // Resting there does not count.
  const calm = pair(2.1)
  calm.top.help.use(calm.top.help.target())
  calm.run(.4)
  Object.assign(calm.foot.s, { climb: { x: .1, y: .15, z: .3, nx: 0, nz: 1, age: 2, limbs: [], lift: 0, side: 0 } })
  for (let i = 0; i < 120; i++) calm.foot.help.step(1 / 60, 0, false)
  assert.ok(calm.foot.s.climb)
})

test('a hand is only given with firm ground below, to somebody who can take it', () => {
  const act = (tall, more) => {
    const p = pair(tall, more)
    p.run(.2)
    return p.top.help.target()?.act
  }
  assert.equal(act(2.1), 'give')
  assert.equal(act(3), undefined, 'too deep')
  assert.equal(act(.7), undefined, 'a step')
  assert.equal(act(2.1, { high: { yaw: 0 } }), undefined, 'they look the other way')
  assert.equal(act(2.1, { high: { pitch: -.6 } }), undefined, 'or into the sky')
  assert.equal(act(2.1, { low: { z: 1.6 } }), undefined, 'too far from the wall')
  for (const [key, value] of [['seat', { yaw: 0 }], ['binoculars', true], ['onShoulders', 1], ['hold', 'log'], ['swimming', true]]) {
    const p = pair()
    p.run(.2)
    p.top.s[key] = value
    assert.equal(p.top.help.target(), undefined, key)
  }
  // Whoever holds a friend on a rope lets go of it for nothing but the prompt that says so.
  const busy = pair()
  busy.run(.2)
  busy.top.s.offer = 'belay'
  assert.equal(busy.top.help.target(), undefined)
  // With something over the head of the one below there is a floor between them.
  const p = pair()
  p.run(.2)
  const { roomBeside } = p.top.player, low = { x: .1, y: 0, z: .42 }, high = { x: 0, y: 2.1, z: -.4 }
  assert.ok(roomBeside(low, high))
  assert.equal(roomBeside({ ...low, z: -.2 }, high), undefined)
})

test('a hand goes back when nobody comes, when the friend leaves, and when they walk on', () => {
  const start = () => {
    const p = pair()
    p.run(.2)
    p.top.help.use(p.top.help.target())
    p.run(.5)
    assert.equal(p.top.s.offer, 'hand')
    return p
  }
  let p = start()
  const time = p.run(20, { until: () => !p.top.s.offer })
  assert.ok(abs(time - handTime + .5) < .2, `${time}`)
  p = start()
  p.run(2, { ahead: -1 })
  assert.equal(p.top.s.offer, null)
  p = start()
  p.run(.1, { walks: -1 })
  assert.equal(p.top.s.offer, null)
  p = start()
  assert.equal(p.top.help.use(p.top.help.target()), 'rest')
  assert.equal(p.top.s.offer, null)
  p.run(1)
  assert.ok(!p.top.s.help && !p.top.s.use && p.top.s.crouch < .01)
  // A friend down at the foot is too far below for a high five.
  assert.equal(p.top.pals.target(), undefined)
  // Move their actual network pose onto the ledge. Walking cancels
  // the climbing aid above, but leaves this greeting alone.
  Object.assign(p.foot.s, { x: 0, z: -1.65, yaw: PI })
  p.top.s.yaw = 0
  assert.equal(p.top.pals.use(), 'five')
  p.top.help.step(1 / 60, 0, true)
  p.top.pals.step(1 / 60)
  assert.equal(p.top.s.offer, 'five')
})

test('only the named friend can take the hand, even when somebody else steps into the middle', () => {
  const { top, foot, page, run } = pair(1.8)
  const other = page(2, { x: -.5, z: .42, yaw: 0 })
  top.others.push(other)
  foot.others.push(other)
  other.others = [top, foot]
  run(.2)
  assert.equal(top.help.target().friend.slot, foot.slot)
  assert.equal(top.help.use(), 'give')
  run(.3)
  assert.equal(other.help.target(), undefined)
  assert.equal(other.help.use(), undefined)
  assert.equal(readPosition(passOn(JSON.stringify(position(top.s, top.player)))).upTo, foot.slot)
  other.s.x = 0
  run(.1)
  assert.equal(top.s.help.to.x, foot.pose().x)
  top.help.met({ ...other.pose(), slot: other.slot, visit: other })
  run(.1)
  assert.equal(top.s.help.held, false)
  assert.equal(foot.help.use(), 'take')
  run(.1)
  assert.equal(top.s.help.held, true)
})

test('an outstretched hand goes back when a replacement arrives in the same slot', () => {
  for (const lifting of [false, true]) {
    const { top, foot, page, run } = pair()
    run(.2)
    assert.equal(top.help.use(), 'give')
    run(.3)
    if (lifting) top.help.met({ ...foot.pose(), slot: foot.slot, visit: foot })
    const next = page(foot.slot, { x: foot.s.x, z: foot.s.z, yaw: 0 })
    top.others = [next]
    next.others = [top]
    run(.1)
    assert.equal(top.s.offer, null)
    assert.equal(top.pose().upTo, undefined)
    assert.equal(next.help.target(), undefined)
    assert.equal(top.help.use(), 'give')
    assert.equal(next.help.target()?.act, 'take')
  }
})

test('friends are told of it, and older pages see somebody who kneels and reaches down', () => {
  const p = pair()
  p.run(.2)
  p.top.help.use(p.top.help.target())
  p.run(.6)
  const raw = JSON.stringify(position(p.top.s, p.top.player)), pose = readPosition(raw)
  assert.ok(raw.length < 420 && signs.includes('hand'))
  assert.equal(pose.up, 'hand')
  assert.ok(pose.crouch > .6 && pose.use && abs(pose.use.y - 2.06) < .1)
  assert.deepEqual(readPosition(passOn(raw)), pose, 'the host passes it on')
  assert.equal(readPosition(raw.replace('"up":"hand"', '"up":"foot"')).up, undefined)
  // The one who is pulled has the right hand in the friend's.
  p.foot.help.use(p.foot.help.target())
  p.run(.3)
  const low = p.foot.pose(), at = clasp(low, p.top.pose())
  assert.ok(low.grip && hypot(low.x + low.grip[4] / 100 - at.x, low.y + low.grip[5] / 100 - at.y, low.z + low.grip[6] / 100 - at.z) < .06)
})

test('the figure bends until its hand gets there, and gets up without a jump', () => {
  for (const drop of [1, 1.4, 1.8, 2.1, 2.35]) {
    const figure = trailWalker(false), low = { x: .1, y: -drop, z: .42 }
    const high = { x: 0, y: 0, z: -.42, yaw: PI, pitch: .7, crouch: .67, depth: 0, up: 'hand' }
    high.use = clasp(low, high)
    const palm = new T.Vector3(), last = new T.Vector3()
    let quickest = 0, crouch = 0
    const step = pose => {
      // As quickly as the walker gets down and up.
      crouch += (pose.crouch - crouch) * (1 - Math.exp(-22 / 60))
      figure.update({ ...pose, crouch }, 1 / 60, 1, undefined, false, undefined, 0, null, Infinity, null, 0, null, 40, { ground: () => 0 })
      figure.root.updateMatrixWorld(true)
      figure.head.getWorldPosition(palm)
      if (last.lengthSq()) quickest = max(quickest, palm.distanceTo(last) * 60)
      last.copy(palm)
    }
    const standing = { ...high, crouch: 0, up: undefined, use: undefined }
    for (let i = 0; i < 40; i++) step(standing)
    for (let i = 0; i < 120; i++) step(high)
    figure.limbs[1].fore.localToWorld(palm.set(0, -.38, 0))
    const off = palm.distanceTo(high.use)
    assert.ok(off < .12, `${drop}: ${off.toFixed(2)} m from the friend's hand`)
    figure.head.getWorldPosition(palm)
    assert.ok(palm.y > .2, 'the head stays above the ground')
    for (let i = 0; i < 90; i++) step(standing)
    assert.ok(quickest < 6, `${drop}: the head moves at ${quickest.toFixed(1)} m/s`)
    figure.head.getWorldPosition(palm)
    assert.ok(palm.y > 1.4, 'upright again')
  }
})

test('the own hand reaches down, closes round their wrist, and is gone afterwards', () => {
  const scene = new T.Scene(), view = climbView(scene), group = scene.getObjectByName('climbing'), camera = new T.PerspectiveCamera(70, 1, .05, 100)
  camera.position.set(0, 1.1, 0)
  camera.lookAt(0, -.6, .9)
  camera.updateMatrixWorld()
  const shown = () => group.children.filter(o => o.visible).length, at = { x: 0, y: .1, z: .8, to: { x: 0, y: -.6, z: .9 }, side: 1, held: false, lift: 1 }
  view(null, null, camera, 0, at)
  assert.ok(group.visible)
  assert.equal(shown(), 3, 'one arm: a hand, a sleeve and an upper arm')
  // The hand has three shapes.
  const hands = group.children.filter(o => o.children.length === 3 && o.children.every(c => c.isGroup)), turn = hands.find(o => o.visible)
  assert.ok(turn.position.distanceTo(new T.Vector3(0, .1, .8)) < .01)
  const open = turn.children.findIndex(o => o.visible)
  view(null, null, camera, 0, { ...at, held: true })
  assert.notEqual(turn.children.findIndex(o => o.visible), open)
  view(null, null, camera, 0, { ...at, side: -1 })
  assert.ok(!turn.visible && hands.some(o => o.visible), 'the left one while the right one is full')
  for (const o of group.children) o.traverse(n => assert.ok(n.matrixWorld.elements.every(Number.isFinite) && n.quaternion.toArray().every(Number.isFinite)))
  view(null, null, camera, 0, null)
  assert.ok(!group.visible)
})
