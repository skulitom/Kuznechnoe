import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferGeometry, Float32BufferAttribute, LineSegments, LineBasicMaterial, OrthographicCamera, PerspectiveCamera, Scene } from 'three'
import { fadeTwigs } from '../src/spatialBatches.js'
import { fineTwigs } from '../src/squareTrees.js'

const draw = (lines, camera, paint = lines.material) => {
  camera.updateMatrixWorld()
  lines.updateMatrixWorld()
  const original = { ...lines.geometry.drawRange }
  lines.onBeforeRender(null, lines.parent, camera, lines.geometry, paint)
  const range = { ...lines.geometry.drawRange }
  lines.onAfterRender()
  assert.deepEqual(lines.geometry.drawRange, original)
  return range
}

test('one transparent drawing keeps the original line order from the first visible shoot to the last', () => {
  const scene = new Scene(), camera = new PerspectiveCamera(80, 2, .1, 2000)
  const shoots = []
  const run = (x, z) => {
    for (let i = 0; i < 1024; i++) shoots.push(x, 0, z, x, 1, z)
  }
  run(0, -200)
  // The endpoints are both off screen, but the shoot crosses the whole picture.
  shoots.push(-50, 0, -12, 50, 0, -12)
  for (let i = 1; i < 1024; i++) shoots.push(0, 0, -200, 0, 1, -200)
  run(0, 22)
  run(100, -80) // In sight despite being over 95 metres from the eye.
  shoots.push(0, 0, 33, 0, 1, 33)
  const lines = fineTwigs(scene, shoots, 0x2b251f, 95, .72, .0125)
  const { geometry } = lines, { position } = geometry.attributes
  geometry.computeBoundingSphere()
  const sphere = geometry.boundingSphere.clone()
  assert.deepEqual(Array.from(position.array), shoots)
  Object.defineProperty(position, 'array', { get() { assert.fail('reading positions back from a phone') } })
  assert.deepEqual(draw(lines, camera), { start: 2048, count: 6144 })
  camera.rotation.y = Math.PI
  assert.deepEqual(draw(lines, camera), { start: 4096, count: 4098 })
  assert.equal(scene.children.length, 1)
  assert.equal(geometry.index, null)
  assert.deepEqual(geometry.boundingSphere, sphere)
  lines.onBeforeShadow()
  assert.deepEqual(geometry.drawRange, { start: 0, count: Infinity })
})

test('fade uses the current camera and applies only to the original non-depth-writing material', () => {
  const camera = new OrthographicCamera(-10, 10, 10, -10, .1, 2000)
  const lines = fineTwigs(new Scene(), [0, 0, -100, 0, 1, -100], 0x2b251f, 95)
  assert.equal(draw(lines, camera).count, 0)
  assert.equal(draw(lines, camera, new LineBasicMaterial()).count, Infinity)
  lines.material.depthWrite = true
  assert.equal(draw(lines, camera).count, 2)
  lines.material.depthWrite = false
  lines.position.z = 6
  assert.equal(draw(lines, camera).count, 2)
  camera.position.z = 20
  assert.equal(draw(lines, camera).count, 0)
  lines.geometry.attributes.position.needsUpdate = true
  assert.equal(draw(lines, camera).count, Infinity, 'the original bounds are no longer assured')
})

test('another pass can choose a shorter list and keep it afterwards', () => {
  const camera = new PerspectiveCamera(80, 1, .1, 2000)
  const lines = fineTwigs(new Scene(), [0, 0, -120, 0, 1, -120, 0, 1, -120, 1, 2, -120], 0x2b251f, 95)
  assert.equal(draw(lines, camera).count, 0)
  for (const [start, count] of [[2, 2], [0, 2], [2, Infinity]]) {
    lines.geometry.setDrawRange(start, count)
    assert.deepEqual(draw(lines, camera), { start, count })
    assert.deepEqual(draw(lines, camera, new LineBasicMaterial()), { start, count })
  }
})

test('software walks fade the last subpixel twigs and restore them for zoom, larger targets and close views', () => {
  const geo = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([0, 0, 0, 0, .1, 0, 0, 0, 0, 1, 0, 0], 3))
  const paint = new LineBasicMaterial({ transparent: true, opacity: .7 })
  const lines = fadeTwigs(new LineSegments(geo, paint))
  const camera = new PerspectiveCamera(90, 1, .12, 6300)
  const renderer = { software: true, domElement: { height: 400 }, getRenderTarget: () => null }
  function run(distance, fov = 90) {
    camera.position.z = distance
    camera.fov = fov
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    lines.onBeforeRender(renderer, null, camera, geo, paint)
    const result = [geo.drawRange.count, paint.opacity]
    lines.onAfterRender()
    assert.equal(paint.opacity, .7)
    assert.equal(geo.drawRange.count, Infinity)
    return result
  }
  assert.deepEqual(run(320), [0, 0])
  const [count, opacity] = run(200)
  assert.ok(count === Infinity && opacity > 0 && opacity < .7)
  for (const args of [[320, 15], [120], [0]]) assert.deepEqual(run(...args), [Infinity, .7])
  renderer.getRenderTarget = () => ({ height: 900 })
  assert.deepEqual(run(320), [Infinity, .7])
  renderer.getRenderTarget = () => null
  renderer.software = false
  assert.deepEqual(run(320), [Infinity, .7])
  renderer.software = true
  geo.attributes.position.needsUpdate = true
  assert.deepEqual(run(320), [Infinity, .7])
})
