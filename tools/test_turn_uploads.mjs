import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { paintLater } from '../src/latePaint.js'
import { alreadyDrawn, drawAgain } from '../src/sameAgain.js'
import { drawLater, largeFacades, portions } from '../src/warmUp.js'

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
  const room = wall(5000)
  let painted = false
  paintLater(room, (function* () { painted = true })())
  const steps = largeFacades({ initTexture(map) { sent.push(map) } }, scene, 6500000)
  steps.next()
  assert.deepEqual(sent, [front])
  steps.next()
  assert.deepEqual(sent, [front, end])
  assert.ok(steps.next().done)
  assert.ok(!painted && !sent.includes(small) && !sent.includes(back))
  assert.equal(room.image.width, 5000) // finish this fixture before the next walk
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

test('a first view and a quick turn free their upload slots for the unseen street', async () => {
  const scene = new T.Scene(), camera = new T.Camera(), visits = []
  let bound
  const program = { getUniforms: () => ({ map: {} }) }
  const renderer = {
    domElement: new EventTarget(), shadowMap: {}, properties: { get: () => ({ currentProgram: program }) },
    getContext: () => ({ getParameter: () => bound }), getRenderTarget() {}, setRenderTarget() {},
    renderBufferDirect() { bound = {} },
    render(scene) { visits.push(scene.children.map(object => object.name)) },
  }
  drawAgain(renderer)
  const street = ['front', 'left', 'right', 'far'].map(name => {
    const position = new T.Float32BufferAttribute(7000 * 3, 3)
    const mesh = new T.Mesh(new T.BufferGeometry().setAttribute('position', position))
    mesh.name = name
    scene.add(mesh)
    return mesh
  })
  const see = o => renderer.renderBufferDirect(camera, scene, o.geometry, o.material, o, null)
  const [front, , right, far] = street
  see(front)
  assert.ok(alreadyDrawn(renderer, front))
  let frames = 0
  await drawLater(renderer, scene, camera, { there: () => true }, () => street, [], undefined, async () => {
    if (++frames === 2) see(right)
  }, () => 0)
  assert.deepEqual(visits, [['left'], ['far']])
  assert.equal(frames, 3)
  assert.ok(!alreadyDrawn(renderer, far))
  right.material.needsUpdate = true
  assert.ok(!alreadyDrawn(renderer, right))
  front.geometry.setIndex([0, 1, 2])
  assert.ok(!alreadyDrawn(renderer, front))
  see(front)
  assert.ok(alreadyDrawn(renderer, front))
  front.onBeforeShadow = () => {}
  assert.ok(!alreadyDrawn(renderer, front))
  renderer.domElement.dispatchEvent(new Event('webglcontextrestored'))
  delete front.onBeforeShadow
  assert.ok(!alreadyDrawn(renderer, front))
})
