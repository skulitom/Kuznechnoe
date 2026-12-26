import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as T from 'three'
import { snowmanView } from '../src/snowmanView.js'
import { radius, snowPlay } from '../src/snowPlay.js'
import { height } from '../src/snowmanPlan.js'
import { snowmanPlay } from '../src/snowmen.js'
import { packedDepth } from '../src/snowDepth.js'
import { walker } from '../src/walk.js'

function drift() {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: 1, jump: 0, crouch: 0, bob: 0, snowDepth: .25, snowLift: .14 }
  const base = () => 5
  const player = { surface: base, soil: base, snowGround: base, snowTop: () => 5.25, snowBlocked: () => false, blockedAt: () => false }
  return { s, player }
}

test('scooping checks the visible powder under the crosshair, not the ground under the walker', () => {
  const { s } = drift()
  const base = () => 5, events = []
  let cover = 0
  const snowDepth = (x, z) => z < -.5 ? cover : z <= 0 ? .25 : 0
  snowDepth.surface = (x, z) => base() + snowDepth(x, z)
  const player = walker({ buildings: [], lakes: [] }, s, true, base, base, [], undefined, { snowDepth })
  const play = snowPlay(s, player, kind => events.push(kind))
  for (cover of [0, .018, packedDepth]) {
    assert.equal(play.action(), undefined)
    assert.equal(play.use(), undefined)
    assert.ok(!s.hasSnowball && !s.snowball && !play.pickupOrigin)
  }
  assert.deepEqual(events, [])
  // Step back onto hard ground. The thin bank ahead is within reach.
  s.z = .25
  s.snowLift = s.snowDepth = 0
  cover = .06
  assert.equal(play.action(), 'scoop')
  cover = 0
  assert.equal(play.use(), undefined)
  cover = .06
  assert.equal(play.use(), 'scoop')
  assert.ok(play.pickupOrigin.z < -.5)
  assert.equal(play.pickupOrigin.y, 5 + cover + radius)
  cover = 0
  assert.equal(play.use(), 'throw')
  assert.deepEqual(events, ['scoop', 'throw'])
})

test('bare ice, a raised slab and roofs cannot provide snowballs or trigger the scoop animation', () => {
  for (const change of [{ snowTop: () => 5 }, { surface: () => 5.35 }, { onRoof: true }, { snowTop: undefined }]) {
    const { s, player } = drift()
    const play = snowPlay(s, Object.assign(player, change))
    assert.equal(play.action(), undefined)
    assert.equal(play.use(), undefined)
    assert.ok(!play.pickupOrigin && !s.hasSnowball)
  }
})

test('the glove can reach straight down through the final sightline interval into a thin layer', () => {
  const { s } = drift()
  const snowDepth = Object.assign(() => .05, { surface: () => 5.05 })
  const player = walker({ buildings: [], lakes: [] }, s, true, () => 5, undefined, [], undefined, { snowDepth })
  s.pitch = 1.48
  const play = snowPlay(s, player)
  assert.equal(play.use(), 'scoop')
  assert.ok(play.pickupOrigin.z < -.1 && play.pickupOrigin.z > -.2)
})

test('scooping and writing meet the snow while footprints keep their bare ground reference', () => {
  const { s, player } = drift(), play = snowPlay(s, player)
  assert.equal(play.ground(0, 0), 5)
  assert.equal(play.use(), 'scoop')
  const { y, z } = play.pickupOrigin
  assert.equal(y, 5.25 + radius)
  assert.ok(Math.abs(1.77 + s.snowLift + z * Math.tan(s.pitch) - .25) < .041)
  play.takeInHand('sparkler')
  s.sparkTime = 2
  s.reaching = true
  play.step(.01)
  assert.equal(play.marks[0].y, 5.25)
})

test('a throw starts at the supported height and bursts on snow or a higher solid surface', () => {
  for (const measured of [false, true]) for (const top of [5.25, 5.7]) {
    const { s, player } = drift()
    if (top > 5.25) player.soil = player.surface = (x, z) => z < -.2 ? top : 5
    const play = snowPlay(s, player, undefined, false, measured ? { touch: () => null } : undefined)
    play.takeInHand('snowball')
    assert.equal(play.use(10), 'throw')
    assert.equal(play.balls[0].y, 5 + s.snowLift + 1.63)
    play.step(.4)
    assert.equal(play.balls.length, 0)
    const [burst] = play.bursts
    assert.ok(burst.y >= top && burst.y <= top + radius)
  }
})

test('a ball rolls over a drift and rests where feet and other snowballs meet it', () => {
  const { s, player } = drift()
  player.snowTop = (x, z) => 5.25 - .08 * z
  const men = snowmanPlay({ s, player, offBy: () => 0, empty: () => { s.snowball = false } })
  s.snowball = true
  assert.equal(men.target().act, 'start')
  men.use()
  men.step(.02)
  const [ball] = men.list, start = ball.z
  s.z -= .4
  men.step(.1)
  const { x, z, balls } = ball, top = player.snowTop(x, z)
  assert.ok(z < start - .3)
  for (const hand of men.hands(s)) assert.ok(Math.abs(hand.y - top - 1.32 * balls[0]) < 1e-6)
  men.release()
  const summit = top + height(balls)
  assert.ok(Math.abs(men.footing(x, z, Infinity) - summit) < 1e-6)
  assert.equal(men.struck({ x, z, y: summit }, radius).id, ball.id)
  assert.equal(men.struck({ x, z, y: player.snowGround(x, z) }, radius), undefined)
})

test('the rolling track settles with the ball as the loose snow melts', () => {
  const { s, player } = drift()
  const draw = snowmanView(new T.Scene(), { reduced: true })
  const from = { n: 0, x: 0, z: 0, w: .12, along: 0 }
  const men = { list: [{ id: 1, x: 0, z: -.2, balls: [.2], tip: 0 }], centre: h => h, revision: 1,
    marks: [from, { ...from, n: 1, z: -.2, from, along: .2 }] }
  const ground = () => 5.25 + .1 * s.freshSnow, sun = new T.Vector3(0, 1, 0)
  for (const fresh of [1, 0]) {
    s.freshSnow = fresh
    draw(s, men, ground, { x: 0, z: 1 }, 2 - fresh, sun, 1)
    const track = draw.group.children.find(o => o.geometry?.attributes.way)
    assert.ok(Math.abs(track.geometry.attributes.position.getY(4) - ground() - .012) < 1e-5)
  }
  s.mode = 'aerial'
  draw(s, men, player.snowGround, null, 3, sun, 1)
})

test('only steps in deep snow flick up loose powder, with no extra motion in reduced mode', () => {
  for (const [depth, reduced, expected] of [[.04, false, 0], [.48, false, 1], [.48, true, 0]]) {
    const { s, player } = drift()
    player.snowTop = () => 5 + depth
    const play = snowPlay(s, player, undefined, reduced)
    play.step(.1)
    s.z--
    play.step(.1)
    assert.equal(play.prints.length, 1)
    assert.equal(play.bursts.length, expected)
    if (expected) assert.equal(play.bursts[0].y, 5 + depth)
    play.step(.5)
    assert.equal(play.bursts.length, 0)
  }
})

test('walking on top leaves the drift intact for both the wearer and a friend', () => {
  const { s, player } = drift(), play = snowPlay(s, player)
  const friend = { x: 2, y: 5.25, z: 0, yaw: 0 }
  s.shoes = 'felt'
  for (let i = 0; i < 3; i++) {
    s.z = friend.z = -i
    play.step(.1, { ...friend })
  }
  assert.equal(play.prints.length, 0)
  assert.equal(play.bursts.length, 0)
  s.shoes = 'street'
  friend.y = 5.1
  play.step(.1, { ...friend })
  s.z = friend.z = -3
  play.step(.1, { ...friend })
  assert.equal(play.prints.length, 2)
  assert.equal(play.bursts.length, 2)
})
