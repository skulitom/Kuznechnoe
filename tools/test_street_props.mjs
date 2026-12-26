import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { streetProps } from '../src/streetProps.js'
import { drawStretches } from '../src/stretches.js'

test('a pole built in sections has a single obstacle all the way up to its tip', () => {
  const posts = []
  const { block, rod } = streetProps(new T.Scene(), () => 5, posts)
  block(3, 6, 2, .2, 2, .2, 0)
  rod(new T.Vector3(3.1, 9, 2), new T.Vector3(3, 7, 2), .08, 0)
  rod(new T.Vector3(3.1, 9, 2), new T.Vector3(3.2, 11, 2), .08, 0)
  block(8, 10, 2, .2, 4, .2, 0) // clear of the ground
  assert.deepEqual(posts, [3, 11, 2, .1])
})

test('a rotated street frame fits a board to the slope and places its lights in world coordinates', () => {
  const scene = new T.Scene()
  const props = streetProps(scene, (x, z) => x + z / 2, [])
  const { laid, lamp, flood } = props.frame(5, 8, 6, Math.PI / 2)
  laid(0, .5, 0, 4, .1, 1, 0)
  lamp([0, 4, 0], [2, 4, 0])
  flood(0, 3, 1, -1)
  props.finish()
  const matrix = new T.Matrix4()
  scene.children[0].getMatrixAt(0, matrix)
  const e = matrix.elements
  assert.deepEqual([e[12], e[13], e[14], e[1], e[9]], [5, 8.5, 6, 2, -1])
  assert.deepEqual(props.lamps[0].bulb.toArray(), [5, 11.865, 8])
  assert.deepEqual(props.lamps[1], { bulb: new T.Vector3(4, 11, 6), angle: 0, size: 1, flood: true })
})

test('separate fittings stay out of the permanent batches while cables span the whole street', () => {
  const scene = new T.Scene()
  const { block, rod, cable, beginBatch, fixtureGroup, finish } = streetProps(scene, () => 0, [])
  block(1, 1, 1, 1, 1, 1, 0)
  const endYard = beginBatch()
  block(2, 1, 1, 1, 1, 1, 0)
  const post = new T.Vector3(2, 3, 1)
  rod(post, new T.Vector3(2, 0, 1), .05, 0)
  cable(post, [7, 3, 1], 0xff0000)
  endYard()
  const beach = fixtureGroup(() => block(3, 1, 1, 1, 1, 1, 0))
  block(4, 1, 1, 1, 1, 1, 0)
  finish()
  const [yard, pole, group, street, wires] = scene.children
  assert.equal(group, beach)
  assert.deepEqual([yard.count, pole.count, beach.children[0].count, street.count], [1, 1, 1, 2])
  assert.equal(yard.instanceMatrix.array[12], 2)
  assert.equal(beach.children[0].instanceMatrix.array[12], 3)
  assert.ok(street.material.userData.streetObjects && street.castShadow && street.receiveShadow)
  assert.deepEqual([...wires.geometry.attributes.position.array], [2, 3, 1, 7, 3, 1])
  assert.deepEqual([...wires.geometry.attributes.color.array], [1, 0, 0, 1, 0, 0])
})

for (const n of [5, 6]) test(`turns keep cable pairs in order across gaps of 4, ${n} and ${11 - n} blocks`, () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(60, 1, .1, 100)
  const { cable, finish } = streetProps(scene, () => 0, [])
  // At the end a long cable crosses the view with both ends outside it.
  const step = 512
  for (const [runs, z] of [[1, 20], [1, -20], [4, 20], [1, -20], [n, 20], [1, -20], [11 - n, 20]])
    for (let i = 0; i < step * runs; i++) cable([0, 0, z], [1, 0, z])
  cable([-60, 0, -20], [60, 0, -20])
  finish()
  const wires = scene.children.at(-1), { geometry, material } = wires
  const { position, color } = geometry.attributes, ranges = []
  let mirror = false
  const renderer = {
    info: { render: { frame: 0 } }, getRenderTarget: () => mirror,
    renderBufferDirect() {
      const { start, count } = geometry.drawRange
      assert.equal(start % 2, 0)
      ranges.push([start / 2, Math.min(count, position.count - start) / 2])
    },
  }
  drawStretches(renderer, scene, { revision: 1, hidden: () => assert.fail('no hill queries for wires') })
  function draw(yaw) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    renderer.info.render.frame++
    const args = [renderer, scene, camera, geometry, material, null]
    wires.onBeforeRender(...args)
    renderer.renderBufferDirect()
    wires.onAfterRender(...args)
    assert.deepEqual(geometry.drawRange, { start: 0, count: Infinity })
    return ranges.splice(0)
  }
  const front = [[step, 6 * step], [(7 + n) * step, step], [19 * step, 1]]
  assert.deepEqual(draw(0), front)
  assert.deepEqual(draw(.01), front)
  assert.deepEqual(draw(Math.PI), [[0, 19 * step]])
  assert.deepEqual(draw(0), front)
  mirror = true
  const all = [[0, position.count / 2]]
  assert.deepEqual(draw(0), all)
  assert.equal(geometry.index, null)
  assert.equal(position.version + color.version, 0)
  mirror = false
  position.needsUpdate = true
  assert.deepEqual(draw(0), all)
})

test('a dense street on software separates fittings without losing or doubling a post', () => {
  function blocks(software, count) {
    const scene = new T.Scene()
    const props = streetProps(scene, () => 0, [], software)
    for (let i = 0; i < count; i++) props.block(i % 160, 4, 2, .1, 1, .2, 0)
    props.finish()
    const batches = scene.children.filter(mesh => mesh.isInstancedMesh)
    assert.equal(batches.reduce((total, mesh) => total + mesh.count, 0), count)
    return batches.length
  }
  assert.equal(blocks(true, 120), 1)
  assert.equal(blocks(false, 3200), 1)
  assert.equal(blocks(true, 3200), 4)
})
