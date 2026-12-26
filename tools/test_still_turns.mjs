import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BoxGeometry, Mesh, PerspectiveCamera, Scene } from 'three'
import { cullByBox } from '../src/spatialBatches.js'
import { skipStill } from '../src/stillScene.js'

for (const batch of [true, false]) test(`turning past a hidden ${batch ? 'batch' : 'sphere'} skips the mesh until the walker or mesh moves`, () => {
  const scene = new Scene(), camera = new PerspectiveCamera(70, 1, .1, 500)
  scene.matrixAutoUpdate = false
  const shape = new BoxGeometry(4, 4, 4).translate(0, 0, -100), mesh = new Mesh(shape)
  shape.computeBoundingBox()
  shape.computeBoundingSphere()
  mesh.matrixAutoUpdate = false
  if (batch) cullByBox(mesh, shape.boundingBox)
  scene.add(mesh)

  let reads = 0, queries = 0, visible = true
  Object.defineProperty(mesh, 'visible', { get() { reads++; return visible } })
  const renderer = { shadowMap: {}, renderLists: {} }
  const land = {
    revision: 1,
    hidden(box) {
      queries++
      return this.revision !== 2 && box.max.z < -50
    },
  }
  skipStill(scene)(renderer, land)
  function turn(angle) {
    camera.rotation.y = angle
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    reads = 0
    scene.onBeforeRender(renderer, scene, camera)
    const drawn = scene.children.includes(mesh)
    scene.onAfterRender(renderer, scene, camera)
    return drawn
  }
  assert.equal(turn(Math.PI), false)
  assert.equal(queries, 0, 'wait until the first look')
  assert.equal(turn(0), false)
  for (const angle of [Math.PI, .15, -.15, 0]) {
    assert.equal(turn(angle), false)
    assert.equal(reads, 0, 'do not visit the mesh again even inside the frustum')
  }
  assert.equal(queries, 1)
  land.revision = 0
  assert.equal(turn(0), true, 'the reflection gets its own view')
  land.revision = 2
  assert.equal(turn(0), true, 'a step beyond the obstruction')
  visible = false
  assert.equal(turn(0), false)
  visible = true
  assert.equal(turn(0), true)
  assert.equal(queries, 2)
  land.revision = 3
  assert.equal(turn(0), false)
  // A moved batch loses its fixed bounds. A single mesh gets a new sphere.
  mesh.matrix.makeTranslation(0, 0, 80)
  mesh.matrixWorldNeedsUpdate = true
  for (let i = 0; i < 8; i++) turn(0)
  assert.equal(turn(0), true, 'the old hiding place no longer applies')
})
