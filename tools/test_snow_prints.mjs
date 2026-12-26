import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { angelPlay } from '../src/angels.js'
import { angelView } from '../src/angelView.js'
import { groundMemory } from '../src/groundMemory.js'
import { printLife, snowPlay } from '../src/snowPlay.js'
import { footsteps, pawSteps, snowView } from '../src/snowView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const open = { blocked: () => false }
const near = (a, b) => assert.ok(Math.abs(a - b) < .00001, a + ' ≈ ' + b)

test('restored boots and paws follow fresh drifts without changing their age, or floating above cleared paving', () => {
  const s = { mode: 'walk', season: 3, freshSnow: 0 }
  const player = { snowGround: () => 10 }
  const play = snowPlay(s, player), memory = groundMemory(s, play, snowPlay(s, player), { now: () => 200000 })
  const mark = [0, 0, 700, -1, 200000 - (printLife - 3) * 1000]
  memory.restore({ winter: true, boots: [mark], paws: [mark] })
  const scene = new T.Scene(), roads = { blocked: () => true }
  let samples = 0
  const depth = () => {
    samples++
    return s.freshSnow * .42
  }
  const draw = snowView(scene, new T.PerspectiveCamera(), roads, true, depth)
  const show = () => draw(s, play, false, 0)
  show()
  const trails = scene.children[0].children.slice(0, 2)
  const check = (y, pressure) => {
    for (const { geometry, visible } of trails) {
      assert.ok(visible && geometry.drawRange.count === 6)
      const { position, color } = geometry.attributes
      near(position.getY(0), y)
      near(color.getZ(0), -pressure)
      assert.ok(color.getW(0) > 0 && color.getW(0) < 1)
    }
  }
  check(10.104, 0)
  const before = samples
  show()
  assert.equal(samples, before)
  const stamp = memory.keep().boots
  s.freshSnow = 1
  show()
  check(10.434, 1)
  assert.deepEqual(memory.keep().boots, stamp)
  s.freshSnow = 0
  show()
  check(10.104, 0)
})

test('the boot and paw meet each snow triangle across ridges in every direction', () => {
  const depth = () => .37
  // Four neighbouring cells meeting at a crest. The steeper diagonal cuts
  // through two of them, right under the arch of each foot.
  depth.surface = (x, z) => 9 - .6 * Math.abs(x) - .45 * Math.abs(z) - .35 * Math.abs(x + z)
  for (const side of [-1, 1]) for (const paws of [true, false]) {
    const scene = new T.Scene()
    const draw = paws ? pawSteps(scene, open, printLife, depth) : footsteps(scene, open, { snowDepth: depth })
    const print = { x: .007, z: -.004, side, yaw: .46, born: 0 }
    draw({ prints: [print], ground: () => 8.6, time: 1, revision: 1 })
    assert.equal(scene.children.length, 1)
    const { index, attributes: { position }, drawRange } = scene.children[0].geometry
    assert.ok(drawRange.count > 6)
    let area = 0
    for (let k = 0; k < drawRange.count; k += 3) {
      const [a, b, c] = [0, 1, 2].map(i => new T.Vector3().fromBufferAttribute(position, index.getX(k + i)))
      const p = a.clone().add(b).add(c).divideScalar(3)
      near(p.y, depth.surface(p.x, p.z) + .014)
      area += Math.abs(b.sub(a).cross(c.sub(a)).y) / 2
    }
    near(area, paws ? .104 * .112 : .238 * .4)
  }
})

test('lying down checks obstacles against bare ground but follows the powder as it settles', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .8, freshSnow: 0 }
  const player = {
    velocity: () => ({ x: 0, z: 0 }), surface: () => 2, snowGround: () => 2,
    snowTop: () => 2.35 + .1 * s.freshSnow,
    blockedAt(x, z, y) {
      near(y, 2.3)
      return false
    },
    rest(seat) { s.seat = seat },
  }
  const play = angelPlay({ s, player })
  near(play.target().y, 2.35)
  s.freshSnow = 1
  assert.ok(play.use())
  near(s.seat.y, 2.45)
  s.freshSnow = .5
  play.step(.1)
  near(s.seat.y, 2.4)
})

test('the snow under a swept angel changes height without starting the sweep again', () => {
  const s = { mode: 'walk', season: 3, freshSnow: 0 }, scene = new T.Scene()
  const snowDepth = () => .12 + .1 * s.freshSnow
  snowDepth.surface = (x, z) => 3 + .02 * x - .04 * z + snowDepth()
  const draw = angelView(scene, { reduced: true, snowDepth })
  const angels = { list: [{ x: 0, z: 0, yaw: .5, arm: 17, leg: 15, rub: 3 }] }
  const player = { snowGround: () => 3, waterAt: () => false }
  draw(s, angels, player, 1, 0)
  const { position, made } = scene.children[0].geometry.attributes
  const before = position.getY(0), sweep = made.version
  s.freshSnow = 1
  draw(s, angels, player, 1, .1)
  near(position.getY(0), before + .1)
  near(position.getY(0), snowDepth.surface(position.getX(0), position.getZ(0)) + .014)
  assert.equal(made.version, sweep)
  s.mode = 'aerial'
  draw(s, angels, player, 1, .2)
  near(position.getY(0), 3.014)
  s.mode = 'walk'
  draw(s, angels, player, 1, .3)
  near(position.getY(0), before + .1)
})
