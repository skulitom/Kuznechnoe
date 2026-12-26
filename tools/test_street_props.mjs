import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { streetProps } from '../src/streetProps.js'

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
