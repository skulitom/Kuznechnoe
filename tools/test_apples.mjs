// Apple trees by the street: where the apples hang and how they are picked.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { appleTree, appleView } from '../src/appleTree.js'
import { food, isFood } from '../src/foodPlan.js'
import { foragePlay } from '../src/forage.js'
import { crops, ripe } from '../src/foragePlan.js'
import { timber } from '../src/undergrowth.js'
import { eyeHeight, walker } from '../src/walk.js'
import * as pionerskaya from '../src/pionerskayaPlan.js'
import * as yubileynaya from '../src/yubileynayaPlan.js'
import { sampler } from '../src/paving.js'
import { readHeights, readTown } from './townData.mjs'

const { atan2, cos, hypot, sin } = Math
const town = readTown(), H = sampler(readHeights())
const frame = (x, y, z, a) => ({ local: (u, v, w) => new T.Vector3(x + cos(a) * u - sin(a) * w, y + v, z + sin(a) * u + cos(a) * w) })
// As the streets plant them.
const trees = [yubileynaya, pionerskaya].flatMap(({ appleTrees, spot }) => appleTrees.map(([s, off, h]) => {
  const [x, z, angle] = spot(s, off), plants = { shrubs: [] }, apples = [], { wood, buffers } = timber()
  appleTree(frame(x, H(x, z), z, angle), h, Math.min(.55 * h, -off - 3.8), { wood, plants, apples })
  return { x, z, h, s, off, spot, apples, plants, bark: buffers() }
}))

function picker(apples, more = {}) {
  const bag = [], s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, jump: 0, crouch: 0, bob: 0, season: 1, eating: 9, burThrow: 9, ...more }
  const player = { surface: H, climbing: false, velocity: () => ({ x: 0, z: 0 }), snowBlocked: () => false, waterAt: () => null }
  const play = foragePlay({ s, player, plants: [], more: (x, z, r) => apples.filter(p => hypot(p.x - x, p.z - z) < r), basket: id => bag.length < 40 && !!bag.push(id) })
  return { s, play, bag, look(p) {
    const y = H(s.x, s.z) + s.jump + eyeHeight(s)
    s.yaw = atan2(s.x - p.x, s.z - p.z)
    s.pitch = -atan2(p.y - y, hypot(p.x - s.x, p.z - s.z))
  } }
}

test('every tree is hung with apples that stay the same for everybody', () => {
  for (const { x, z, h, apples, plants, bark } of trees) {
    assert.ok(apples.length > 30 && apples.length < 80, String(apples.length))
    assert.equal(new Set(apples.map(p => p.x + ' ' + p.y + ' ' + p.z)).size, apples.length)
    for (const p of apples) {
      assert.ok([p.x, p.y, p.z, p.yaw].every(Number.isFinite) && p.seed >= 0 && p.seed < 1)
      assert.ok(p.y > H(p.x, p.z) + 1.6 && p.y < H(x, z) + 1.05 * h && hypot(p.x - x, p.z - z) < .75 * h, [p.y - H(x, z), h])
    }
    assert.ok(plants.shrubs.length % 8 === 0 && [...plants.shrubs, ...bark.positions].every(Number.isFinite))
  }
})

test('from the grass by the road a hand reaches some of them, and a jump many more', () => {
  const player = walker(town, {}, true, H)
  for (const { s: along, off, spot, apples } of trees) {
    const { s, play, look } = picker(apples), low = new Set(), high = new Set()
    for (let i = -3; i <= 3; i++) for (let out = off + 1.2; out < off + 3.4; out += .3) {
      const [x, z] = spot(along + i * .5, out)
      if (player.start(x, z, 0).error) continue
      Object.assign(s, { x, z })
      for (const [jump, found] of [[0, low], [1.3, high]]) {
        s.jump = jump
        for (const p of apples) {
          look(p)
          if (play.target() === p) found.add(p)
        }
      }
    }
    assert.ok(low.size >= 5, `${along}: ${low.size} from the ground`)
    assert.ok(high.size > low.size, `${along}: ${high.size} with a jump`)
  }
})

test('an apple goes into the bag as food, leaves its place empty and grows again', () => {
  const p = { kind: 'apple', food: 'aport', x: 0, y: H(0, 0) + 2.3, z: -1, seed: .5, yaw: 0, size: 1.2, crop: 1 }, { s, play, bag, look } = picker([p])
  look(p)
  assert.equal(play.target(), p)
  assert.equal(play.pick(), 'aport')
  assert.deepEqual([bag, play.target(), play.pick()], [['aport'], undefined, undefined])
  assert.ok(isFood('aport') && food('aport').ask[1] === 'red apple')
  s.x = 60
  play.step(crops.apple.regrow + 1)
  s.x = 0
  assert.equal(play.target(), p)
})

test('what hangs too high needs a jump or shoulders, and in the air nothing else is picked', () => {
  const high = { kind: 'apple', food: 'aport', x: 0, y: H(0, 0) + 3.4, z: -.8, seed: .5, yaw: 0, size: 1.2, crop: 1 }
  const berry = { kind: 'strawberry', x: 0, y: H(0, 0), z: -1, seed: .5, yaw: 0, size: 1, crop: 1 }
  const { s, play, look } = picker([high, berry])
  look(high)
  assert.equal(play.target(), undefined)
  s.jump = 1.2
  look(high)
  assert.equal(play.target(), high)
  s.onShoulders = true
  assert.equal(play.target(), high)
  look(berry)
  assert.equal(play.target(), undefined)
  Object.assign(s, { jump: 0, onShoulders: false })
  look(berry)
  assert.equal(play.target(), berry)
})

test('a picker reaches apples one metre higher or farther, one at a time even with the comb', () => {
  for (const [height, distance] of [[3.5, .8], [2.2, 2.85]]) {
    const apple = { kind: 'apple', food: 'aport', x: 0, y: H(0, 0) + height, z: -distance, crop: 1 }
    const { s, play, look, bag } = picker([apple])
    look(apple)
    assert.equal(play.target(), undefined)
    s.pickerGrade = 1
    assert.equal(play.target(), apple)
    s.pickerGrade = 2
    assert.equal(play.pick(), 'aport')
    assert.equal(play.pick(), undefined)
    assert.deepEqual(bag, ['aport'])
  }
  const above = { kind: 'apple', food: 'aport', x: 0, y: H(0, 0) + 3.6, z: -1, crop: 1 }
  const { play, look } = picker([above], { pickerGrade: 2 })
  look(above)
  assert.equal(play.target(), undefined)
})

test('they hang from summer on, a few are left in the snow, and a picked one is no longer drawn', () => {
  const { apples } = trees[2], count = season => apples.filter(p => ripe(p, season)).length
  assert.deepEqual([count(0), count(1), count(2)], [0, apples.length, apples.length])
  assert.ok(count(3) > 0 && count(3) < .45 * apples.length, String(count(3)))
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(), season = { value: new T.Vector3() }, all = trees.flatMap(t => t.apples)
  const view = appleView(scene, camera, all, season, true), drawn = () => scene.children.reduce((n, mesh) => n + mesh.count, 0)
  assert.equal(scene.children.length, 2, 'one mesh for each street')
  const gone = new Set(), play = { revision: 0, taken: p => gone.has(p) ? 1 : 0 }
  camera.position.set(trees[2].x, apples[0].y, trees[2].z)
  view.draw(play)
  assert.deepEqual([drawn(), scene.children.map(mesh => mesh.visible)], [all.length, [true, false]])
  gone.add(apples[0])
  play.revision++
  view.draw(play)
  assert.equal(drawn(), all.length - 1)
  season.value.x = 1
  view.draw(play)
  assert.deepEqual([drawn(), scene.children.some(mesh => mesh.visible)], [0, false])
  assert.ok(view.near(trees[0].x, trees[0].z, 4).length >= trees[0].apples.length / 2)
})
