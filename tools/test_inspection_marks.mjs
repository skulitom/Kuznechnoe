import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'
import { play } from '../src/gameMode.js'
import { imprintDigits } from '../src/imprintPlan.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { inspectionView } from '../src/inspectView.js'
import { wireId } from '../src/strandTools.js'
import { dialId } from '../src/dialPlan.js'

installCanvas()
test.afterEach(() => play('explore'))

function marks(root) {
  const found = []
  root.traverse(o => { if (o.userData.imprint) found.push(o) })
  return found
}

test('inspection plates are confined to story models and stay off the other items', () => {
  for (const mode of ['explore', 'tuesday', 'explore']) {
    play(mode)
    const ordinary = inspectModel(inspectSnapshot({ watch: { time: '06:05', day: 7 } }, { noticedRepeat: true }, 'watch'))
    assert.deepEqual(marks(ordinary.root), [])
    ordinary.dispose()
    for (const id of [...imprintDigits.keys(), 'light', 'alenka', wireId]) {
      const item = inspectModel(inspectSnapshot({}, { linked: true }, id))
      let reel = 0
      item.root.traverse(o => { if (o.userData.reel) reel++ })
      assert.equal(reel, Number(mode === 'tuesday' && id === wireId))
      assert.equal(marks(item.root).length, Number(mode === 'tuesday' && imprintDigits.has(id)))
      item.dispose()
    }
  }
})

test('the stamped face is hidden on opening and reachable from the keyboard without panning', () => {
  play('tuesday')
  for (const id of [...imprintDigits.keys(), wireId]) {
    const item = inspectModel({ inspectId: id, watch: { imprint: true }, dial: 3 })
    let [mark] = marks(item.root)
    if (id === wireId) item.root.traverse(o => { if (o.userData.reel) mark = o })
    const size = new Box3().setFromObject(item.root, true).getSize(new Vector3())
    item.root.scale.setScalar(2 / Math.max(size.x, size.y, size.z))
    const direction = new Vector3()
    assert.ok(mark.getWorldDirection(direction).z < .01)
    const view = inspectionView()
    for (let i = 0; i < (id === dialId ? 6 : 12); i++) view.key(id === dialId ? 'arrowup' : 'arrowright')
    for (let i = 0; i < 3; i++) view.key('+')
    const { yaw, pitch, zoom } = view.state
    item.root.rotation.set(pitch, yaw, 0, 'XYZ')
    item.root.updateMatrixWorld(true)
    assert.ok(mark.getWorldDirection(direction).z > .999)
    // Check the edges as well as the centre against the case, switches and strap.
    const ray = new Raycaster()
    for (const u of [-.48, 0, .48]) for (const v of [-.48, 0, .48]) {
      const { width, height } = mark.geometry.parameters
      const p = mark.localToWorld(new Vector3(width * u, height * v, 0))
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) * zoom < 1.2, id)
      ray.set(new Vector3(p.x, p.y, 5), new Vector3(0, 0, -1))
      assert.ok(ray.intersectObject(item.root)[0]?.object === mark, id)
    }
    const resources = [mark.material, mark.material.map, mark.geometry]
    let count = 0
    for (const resource of resources) resource.addEventListener('dispose', () => count++)
    item.dispose()
    assert.equal(count, resources.length)
  }
})
