import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { paintLater } from '../src/latePaint.js'
import { largeFacades, portions } from '../src/warmUp.js'

test('large painted walls get separate loading pauses within the pixel limit', () => {
  const scene = new T.Scene(), sent = []
  function wall(width) {
    const map = new T.Texture({ nodeName: 'CANVAS', width, height: 1000 })
    map.needsUpdate = true
    scene.add(new T.Mesh(undefined, new T.MeshBasicMaterial({ map })))
    return map
  }
  const small = wall(1000), end = wall(2000), front = wall(4000), back = wall(3000)
  scene.add(new T.Mesh(undefined, new T.MeshBasicMaterial({ map: front })))
  paintLater(wall(5000), (function* () { assert.fail('entered a closed room') })())
  const steps = largeFacades({ initTexture(map) { sent.push(map) } }, scene, 6500000)
  steps.next()
  assert.deepEqual(sent, [front])
  steps.next()
  assert.deepEqual(sent, [front, end])
  assert.ok(steps.next().done)
  assert.ok(!sent.includes(small) && !sent.includes(back))
})

test('small shapes with large instance or index buffers get their own upload budget', () => {
  const shape = new T.BoxGeometry(), first = new T.InstancedMesh(shape, undefined, 6000)
  const second = new T.InstancedMesh(shape, undefined, 6000)
  const many = new T.Mesh(new T.BoxGeometry())
  many.geometry.setIndex(new T.Uint32BufferAttribute(90000, 1))
  assert.deepEqual(portions([first, second, many]), [[first], [second], [many]])
})

test('neighbouring cells pay once for shared interleaved data and never read arrays back', () => {
  const shared = new T.InterleavedBuffer(new Float32Array(8000 * 6), 6)
  function cell() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.InterleavedBufferAttribute(shared, 3, 0))
    geometry.setAttribute('normal', new T.InterleavedBufferAttribute(shared, 3, 3))
    geometry.setIndex([0, 1, 2])
    return new T.Mesh(geometry)
  }
  const a = cell(), b = cell(), c = cell()
  c.geometry.index.numberSize = 2
  Object.defineProperty(c.geometry.index, 'array', { get() { assert.fail('read back') } })
  assert.deepEqual(portions([a, b, c], 24, 12000, shared.array.byteLength + 12), [[a, b, c]])
  assert.deepEqual(portions([a, b, c], 24, 12000, shared.array.byteLength + 6), [[a], [b, c]])
})
