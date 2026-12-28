import assert from 'node:assert/strict'
import test from 'node:test'
import { Group } from 'three'
import { sledPlay } from '../src/sledding.js'
import { discId, sledId } from '../src/sledPlan.js'
import { sledView } from '../src/sledView.js'
import { snowField } from '../src/snowDepth.js'
import { walker } from '../src/walk.js'

const floor = () => 5
const near = (a, b) => assert.ok(Math.abs(a - b) < .002, `${a} vs ${b}`)
function hill(food, frozen) {
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 3, freshSnow: 1, food, fling: Infinity }
  const snowDepth = snowField(floor, () => 1)
  snowDepth.weather(s)
  const player = walker({ buildings: [], lakes: [] }, s, false, floor, floor, [], undefined, { snowDepth, frozen })
  const play = sledPlay({ s, player })
  const ride = () => {
    play.drive(1 / 60, 0, -1)
    play.step(1 / 60)
    return play.sleds[0]
  }
  return { s, player, play, ride }
}

test('sitting on a sled or a disc cannot cancel a fall from a cliff', () => {
  for (const food of [sledId, discId]) {
    const s = { mode: 'walk', x: 0, z: 1, yaw: 0, pitch: 0, season: 1, food, fling: Infinity }
    const player = walker({ buildings: [], lakes: [] }, s, true, (x, z) => z < 0 ? 0 : 12)
    const play = sledPlay({ s, player })
    for (let i = 0; i < 10; i++) player.step(.1, 0, -1, false)
    assert.ok(s.jump > 6 && player.velocity().up < -10)
    assert.equal(play.press(), undefined)
    assert.ok(!s.seat && !s.ride)
    for (let i = 0; i < 10; i++) player.step(.1, 0, 0, false)
    assert.ok(!s.jump && s.limp > 0)
  }
})

test('a pulled sled follows fresh snow and both rides follow drifts down to the tracks', () => {
  for (const make of [sledId, discId]) {
    const { s, player, play, ride } = hill(make)
    if (make === sledId) {
      play.step(.02)
      const pulled = play.sleds[0]
      assert.ok(pulled.y >= player.snowTop(pulled.x, pulled.z))
      s.freshSnow = 0
      play.step(.02)
      assert.ok(play.sleds[0].y < pulled.y - .05)
      s.freshSnow = 1
    }
    assert.equal(play.press(), 'sit')
    near(s.seat.y, player.snowTop(0, 0))
    assert.ok(s.seat.y > floor() + .4)
    for (let i = 0; i < 240; i++) {
      const sled = ride()
      near(s.seat.y, player.snowTop(s.x, s.z))
      assert.ok(sled.y >= player.snowTop(sled.x, sled.z) - .01)
    }
    assert.ok(s.z < -4 && play.tracks.pieces.length > 8)
  }
})

test('frozen water keeps its own running height even next to a high drift', () => {
  const { s, player, play, ride } = hill(sledId, floor)
  assert.ok(player.snowTop(0, 0) > floor() + .4)
  play.press()
  for (let i = 0; i < 90; i++) near(ride().y, floor())
  assert.equal(play.status().on, 'ice')
  near(play.trackHeight(s.x, s.z, false), floor() + .016)
})

test('groove vertices follow the snow surface as it settles', t => {
  const { s, player, play } = hill(sledId)
  // Only the fill of the groove texture needs a canvas.
  globalThis.document = { createElement: () => ({ getContext: () => ({ fillRect() {} }) }) }
  t.after(() => { delete globalThis.document })
  const draw = sledView(new Group(), { blocked: () => false })
  play.tracks.mark(0, { x: 0, z: 0, yaw: 0 }, true, 0)
  play.tracks.mark(0, { x: 0, z: -.5, yaw: 0 }, true, .1)
  for (const fresh of [1, .4, 0]) {
    s.freshSnow = fresh
    draw(s, play, 0, () => null, player.surface, 1)
    const pos = draw.group.children.find(c => c.visible).geometry.attributes.position
    for (let i = 8; i < 16; i++) near(pos.getY(i), player.snowTop(pos.getX(i), pos.getZ(i)) + .016)
  }
})
