import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'

// Three's own methods have to be put aside before the quick ones take their place.
const kinds = { computeBoundingBox: T.InstancedMesh, setFromBufferAttribute: T.Box3, applyMatrix4: T.BufferAttribute, applyNormalMatrix: T.BufferAttribute, setHex: T.Color, clone: T.BufferGeometry, computeBoundingSphere: T.BufferGeometry, computeVertexNormals: T.BufferGeometry }
const own = Object.fromEntries(Object.entries(kinds).map(([name, { prototype }]) => [name, prototype[name]]))
await import('../src/quickShapes.js')

let seed = 3
const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
function shape(corners, faces) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: 3 * corners }, () => rand() < .1 ? -0 : rand() * 900 - 300), 3))
  if (faces) g.setIndex(Array.from({ length: 3 * faces }, () => Math.floor(rand() * corners)))
  return g
}

test('quick sums over a shape give the very same numbers as Three', () => {
  const lean = new T.Matrix4().compose(new T.Vector3(4, -2, 9), new T.Quaternion().setFromEuler(new T.Euler(.3, 1, -2)), new T.Vector3(1, 2, .3))
  const lens = new T.PerspectiveCamera(50, 1, 1, 90).projectionMatrix
  for (const make of [() => shape(1), () => shape(300), () => shape(200, 500), () => new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3))]) {
    const start = seed, quick = make()
    seed = start
    const slow = make(), list = quick.attributes.position
    const box = new T.Box3().setFromBufferAttribute(list), same = own.setFromBufferAttribute.call(new T.Box3(), list)
    assert.deepEqual([...box.min, ...box.max], [...same.min, ...same.max])
    quick.computeBoundingSphere()
    own.computeBoundingSphere.call(slow)
    assert.deepEqual(quick.boundingSphere, slow.boundingSphere)
    // The second time the old normals are written over.
    for (const move of [lean, lens]) {
      quick.computeVertexNormals()
      own.computeVertexNormals.call(slow)
      assert.deepEqual(quick.attributes.normal, slow.attributes.normal)
      quick.attributes.position.applyMatrix4(move)
      own.applyMatrix4.call(slow.attributes.position, move)
      assert.deepEqual(quick.attributes.position, slow.attributes.position)
      const turn = new T.Matrix3().getNormalMatrix(move)
      quick.attributes.normal.applyNormalMatrix(turn)
      own.applyNormalMatrix.call(slow.attributes.normal, turn)
      assert.deepEqual(quick.attributes.normal, slow.attributes.normal)
    }
  }
})

test('woven lists are measured too, and lists of another kind still go to Three', () => {
  const woven = new T.InterleavedBuffer(new Float32Array([7, 0, 0, 0, 9, 4, 0, 0, 9, 0, 0, 2]), 4)
  const bytes = new T.BufferAttribute(new Uint8Array([0, 255, 51, 255, 0, 0]), 3, true)
  for (const list of [new T.InterleavedBufferAttribute(woven, 3, 1), new T.InterleavedBufferAttribute(woven, 3, 0), new T.BufferAttribute(woven.array, 4), bytes])
    assert.deepEqual(new T.Box3().setFromBufferAttribute(list), own.setFromBufferAttribute.call(new T.Box3(), list))
  const mixed = new T.BufferGeometry().setAttribute('position', new T.InterleavedBufferAttribute(woven, 3, 1))
  mixed.computeBoundingSphere()
  mixed.computeVertexNormals()
  assert.equal(mixed.boundingSphere.radius, Math.sqrt(5))
  assert.deepEqual([...mixed.attributes.normal.array], [0, -1, 0, 0, -1, 0, 0, -1, 0])
  const swaying = shape(4)
  swaying.morphAttributes.position = [new T.BufferAttribute(new Float32Array(12).fill(5000), 3)]
  swaying.computeBoundingSphere()
  assert.ok(swaying.boundingSphere.containsPoint(new T.Vector3(5000, 5000, 5000)))
})

test('the box around many copies is the one that Three finds', () => {
  const place = new T.Matrix4(), turn = new T.Quaternion(), about = (far) => new T.Vector3(rand() - .5, rand() - .5, rand() - .5).multiplyScalar(far)
  for (const [shapes, copies] of [[shape(7), 200], [shape(1), 1], [shape(4), 0], [new T.BoxGeometry(), 40], [new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(0), 3)), 3]]) {
    const quick = new T.InstancedMesh(shapes, null, copies), slow = new T.InstancedMesh(shapes, null, copies)
    for (const skew of [false, true]) {
      for (let i = 0; i < copies; i++) {
        place.compose(about(4000), turn.setFromEuler(new T.Euler(rand() * 6, rand() * 6, rand() * 6)), about(3))
        // Copies that are drawn in perspective still go to Three.
        if (skew) place.elements[11] = .001
        quick.setMatrixAt(i, place)
        slow.setMatrixAt(i, place)
      }
      quick.computeBoundingBox()
      own.computeBoundingBox.call(slow)
      assert.deepEqual(quick.boundingBox, slow.boundingBox)
    }
  }
})

test('a copied shape and a colour are as Three makes them', () => {
  for (const g of [new T.BoxGeometry(1, 2, 3), new T.SphereGeometry(2, 5, 4).scale(1, 2, 1), new T.InstancedBufferGeometry(), shape(5, 4)]) {
    const quick = g.clone(), slow = own.clone.call(g)
    assert.equal(quick.constructor, slow.constructor)
    assert.deepEqual({ ...quick, uuid: 0 }, { ...slow, uuid: 0 })
  }
  for (const hex of [0, 0xffffff, 0x336699, 0xc4b7a3, 1234567.8, -1]) {
    assert.deepEqual(new T.Color().setHex(hex), own.setHex.call(new T.Color(), hex))
    assert.deepEqual(new T.Color().setHex(hex, T.LinearSRGBColorSpace), own.setHex.call(new T.Color(), hex, T.LinearSRGBColorSpace))
  }
  for (let i = 0; i < 256; i++) assert.equal(new T.Color(i * 0x10101).r, own.setHex.call(new T.Color(), i * 0x10101).g)
})
