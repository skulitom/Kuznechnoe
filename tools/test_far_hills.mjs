import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { drawStretches } from '../src/stretches.js'
import { farGround, farHills, farShape } from '../src/farHills.js'

const read = (name) => {
  const b = readFileSync(new URL('../public/geo/' + name, import.meta.url))
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length)
}
const heights = new Int16Array(read('height.bin')), far = farGround(read('far.bin'))
const pieces = farShape(heights, far)
const corners = function* () {
  for (const { positions: p } of pieces) for (let i = 0; i < p.length; i += 3) yield [p[i], p[i + 1], p[i + 2]]
}

test('the hills beyond the map are as low as the real ones', () => {
  let top = -Infinity
  for (const [x, y, z] of corners()) {
    assert.ok(Number.isFinite(x + y + z))
    top = Math.max(top, y)
  }
  // The highest ground within 6.4 km is about 75 m, and trees stand on it.
  assert.ok(top > 65 && top < 100, `${top}`)
})

test('Ladoga lies in the north-east and the hills in the west', () => {
  let bay = 0, hills = 0
  for (let a = 3000; a <= 6200; a += 200) for (let b = -6200; b <= 0; b += 200) {
    bay += far.water(a, b)
    hills += far.water(-a, b)
  }
  assert.ok(bay > 3 * hills && bay > 100, `${bay} ${hills}`)
})

test('trees close the edge of the map without a gap', () => {
  for (const { positions: p } of pieces.slice(0, 4))
    for (let i = 0; i < p.length; i += 12) {
      const x = Math.max(-2800, Math.min(2800, p[i])), z = Math.max(-2800, Math.min(2800, p[i + 2]))
      const ground = heights[Math.round((z + 2800) / 4) * 1401 + Math.round((x + 2800) / 4)] / 100
      assert.ok(p[i + 1] < ground - 1, `foot of the wood shows at ${x}, ${z}`)
      assert.ok(p[i + 7] > p[i + 1], `no trees at ${x}, ${z}`)
    }
})

test('every slope can be seen from above, within the budget', () => {
  let count = 0
  for (const { positions: p, index } of pieces) {
    count += index.length / 3
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
      const up = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])
      assert.ok(up > 0)
    }
  }
  assert.ok(count < 70000, `${count}`)
})

test('turns trim the distant rings together without losing faces at the wrap', () => {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(72, 16 / 9, .1, 6300)
  farHills(scene, heights, read('far.bin'), {})
  const [mesh] = scene.children, { geometry } = mesh
  const { index, attributes: { position }, drawRange } = geometry
  assert.equal(index.count, pieces.reduce((n, piece) => n + piece.index.length, 0))
  const renderer = { info: { render: { frame: 0 } }, getRenderTarget: () => null }
  drawStretches(renderer, scene, { revision: 0 })
  const view = new T.Frustum(), point = new T.Vector3()
  camera.position.set(500, 25, -120)
  let sent = 0
  for (let i = 0; i < 12; i++) {
    camera.rotation.y = i * Math.PI / 6
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    renderer.info.render.frame++
    mesh.onBeforeRender(renderer, scene, camera, geometry, mesh.material)
    const { start, count } = drawRange, end = Math.min(index.count, start + count)
    sent += end - start
    for (let k = 0; k < index.count; k++) if (k < start || k >= end) {
      if (view.containsPoint(point.fromBufferAttribute(position, index.array[k]))) assert.fail('visible hill skipped')
    }
    mesh.onAfterRender(renderer, scene, camera, geometry, mesh.material)
    assert.deepEqual(drawRange, { start: 0, count: Infinity })
  }
  assert.ok(sent < 12 * index.count * .7)
})
