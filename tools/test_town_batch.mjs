import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { batchesFor } from '../src/townBatch.js'
import { drape } from '../src/paving.js'

test('a finished mesh keeps its own triangles, colours and roof outline when a batch is reused', () => {
  const scene = new T.Scene(), Batch = batchesFor(() => 0), batch = new Batch(Float64Array)
  const corner = new T.Vector3(0, 0, 0), outlines = []
  batch.roof = { face: (points, indices) => outlines.push(indices) }
  batch.face([corner, [0, 0, 1], [1, 0, 1], [1, 0, 0]], 0xffffff, [0, 0, 0, 1, 1, 1, 1, 0])
  batch.face([corner, [0, 0, 1], [1, 0, 0]], new T.Color(0x00ff00), [0, 0, 0, 1, 1, 0], [0, 1, 2])
  const mesh = batch.finish(scene, null, {}, true)
  assert.equal(mesh.castShadow && mesh.receiveShadow, true)
  assert.deepEqual(outlines, [[0, 1, 2, 0, 2, 3], [0, 1, 2]])
  batch.face([corner, [0, 1, 0], [0, 0, 1]], 0, null, [0, 1, 2])
  const next = batch.finish(scene)
  assert.deepEqual([...mesh.geometry.index.array], [0, 1, 2, 0, 2, 3, 4, 5, 6])
  assert.deepEqual([...next.geometry.index.array], [0, 1, 2])
  assert.equal(next.geometry.attributes.uv, undefined)
  const { position, color, normal, uv } = mesh.geometry.attributes
  assert.ok(position.array instanceof Float32Array)
  assert.equal(uv.count, 7)
  assert.deepEqual([...color.array.slice(-3)], [0, 1, 0])
  assert.equal(normal.getY(0), 1)
})

test('interleaved towns smooth only the paving laid on their own terrain', () => {
  const slope = x => x, flat = () => 0
  const Hill = batchesFor(slope), Yard = batchesFor(flat)
  const hill = new Hill(), yard = new Yard()
  const pave = (batch, height) => drape(batch, [[0, 0, 0, 0], [0, 1, 0, 1], [1, 0, 1, 0]], .04, new T.Color(), height)
  pave(hill, slope)
  pave(yard, flat)
  pave(hill, slope)
  pave(hill, flat)
  assert.deepEqual(hill.draped, [{ from: 0, to: 6, height: slope }])
  assert.deepEqual(yard.draped, [{ from: 0, to: 3, height: flat }])
  const { normal } = hill.finish(new T.Scene()).geometry.attributes
  assert.ok(Math.abs(normal.getX(0) + Math.SQRT1_2) < 1e-6)
  assert.equal(normal.getY(6), 1)
  assert.deepEqual(hill.draped, [])
})
