import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { crossing, levelCrossing, trackPosition } from '../src/levelCrossing.js'
import { sampler } from '../src/paving.js'
import { streetProps } from '../src/streetProps.js'
import { readHeights, readTown } from './townData.mjs'

const data = readTown(), H = sampler(readHeights())
function fixture(scene, reduced = false) {
  const plants = { posts: [], shrubs: [] }
  const batch = { vertices: [], uv: [], colours: [], index: [], face() {} }
  const props = streetProps(scene, H, plants.posts)
  return levelCrossing({
    data, H, scene, reduced, ...props, plants,
    apron: batch, roads: batch, gravel: batch, asphalt: batch, solid: batch, tops: batch,
  })
}
const approach = (u, w) => [
  crossing.x + Math.cos(crossing.angle) * u - Math.sin(crossing.angle) * w,
  crossing.z + Math.sin(crossing.angle) * u + Math.cos(crossing.angle) * w,
]
const bulbs = post => post.children.slice(1).map(lamp => lamp.material.emissiveIntensity > 0)

test('paired warnings alternate before the arms descend and clear after the last wagon', () => {
  const scene = new Scene(), { update } = fixture(scene)
  assert.equal(scene.children.length, 2)
  const [a, b] = scene.children, raised = a.children[0].rotation.x
  assert.equal(update(0, Infinity, Infinity), false)
  assert.deepEqual(bulbs(a), [false, false])
  assert.equal(update(1, 15, -35), true)
  assert.deepEqual(bulbs(a), [true, false])
  assert.deepEqual(bulbs(b), bulbs(a))
  assert.equal(update(1.1, 14.9, -34.9), false)
  assert.equal(update(1.5, 14.5, -34.5), true)
  assert.deepEqual(bulbs(a), [false, true])
  assert.equal(a.children[0].rotation.x, raised)
  update(8, 8, -28)
  const halfway = a.children[0].rotation.x
  assert.ok(raised < halfway && halfway < Math.PI / 2)
  for (const t of [11, 16, 30, 36, 39]) {
    update(t, 16 - t, t - 36)
    for (const post of scene.children) {
      assert.equal(post.children[0].rotation.x, Math.PI / 2)
      assert.equal(bulbs(post).filter(Boolean).length, 1)
    }
  }
  update(42, -26, 6)
  assert.equal(a.children[0].rotation.x, halfway)
  update(45, -29, 9)
  assert.equal(a.children[0].rotation.x, raised)
  assert.deepEqual(bulbs(b), [false, false])
})

test('joining mid-passage sets both incoming gates on the spindles and leaves the exit lanes open', () => {
  const scene = new Scene(), { update, blocked } = fixture(scene)
  update(120, -4, -12)
  for (const post of scene.children) {
    const arm = post.children[0]
    const pivot = arm.localToWorld(new Vector3())
    const [u, w] = trackPosition(pivot.x, pivot.z), side = Math.sign(u)
    assert.ok(Math.abs(u - side * 19.787) < .001 && Math.abs(w + side * 4.53) < .001)
    arm.geometry.computeBoundingBox()
    const end = arm.localToWorld(new Vector3(0, arm.geometry.boundingBox.max.y, 0))
    assert.ok(Math.abs(end.y - pivot.y) < .001)
    assert.ok(trackPosition(end.x, end.z)[1] * side > .55)
    assert.equal(blocked(end.x, end.z), true)
    assert.equal(blocked(...approach(u, -side * 2)), true)
    assert.equal(blocked(...approach(u + .3, -side * 2), .28), true)
    assert.equal(blocked(...approach(u + .4, -side * 2), .28), false)
    assert.equal(blocked(...approach(u, side * 2), .28), false)
  }
  update(121, Infinity, Infinity)
  assert.equal(blocked(...approach(19.787, -2), .28), false)
})

test('reduced motion holds both red lenses steady and headless contact still follows the arm', () => {
  const scene = new Scene(), { update } = fixture(scene, true)
  update(1, 12, -31)
  assert.deepEqual(bulbs(scene.children[0]), [true, true])
  assert.equal(update(1.5, 11.5, -30.5), false)
  const headless = fixture()
  const point = approach(-19.787, 2)
  for (const [t, contact] of [[0, false], [7, false], [10, true], [25, true], [41, false]]) {
    headless.update(t, 15 - t, t - 35)
    assert.equal(headless.blocked(...point, .25), contact)
  }
})

test('a freight stopping on approach cannot leave the booms half down or open them over the deck', () => {
  const scene = new Scene(), signals = fixture(scene)
  const boom = scene.children[0].children[0], raised = boom.rotation.x
  signals.update(0, 15, -25)
  signals.update(6, 10, -20)
  assert.ok(raised < boom.rotation.x && boom.rotation.x < Math.PI / 2)
  signals.update(10, 10, -20)
  assert.equal(boom.rotation.x, Math.PI / 2)
  signals.update(120, -10, .4)
  assert.equal(boom.rotation.x, Math.PI / 2)
  signals.update(130, -10.5, .5)
  signals.update(135, -11, .8)
  assert.ok(raised < boom.rotation.x && boom.rotation.x < Math.PI / 2)
  assert.equal(signals.warning, true)
  signals.update(139, -11, .8)
  assert.equal(boom.rotation.x, raised)
  assert.equal(signals.warning, false)
  signals.update(150, -11, .8)
  assert.equal(signals.warning, false)
  signals.update(270, 38, -48)
  signals.update(293, 15, -25)
  assert.equal(signals.warning, true)
})
