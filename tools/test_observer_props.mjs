import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Scene, Vector3 } from 'three'
import { bed, radioAt } from '../src/observerPlan.js'
import { observerProps } from '../src/observerProps.js'
import { observerView } from '../src/observerView.js'
import { play } from '../src/gameMode.js'

test('the bed and radio fit the bay and the lit scale faces someone following the sound', () => {
  const root = observerProps()
  const { min, max } = new Box3().setFromObject(root)
  assert.ok(min.x > -1.3 && max.x < 1.3 && min.z > .02 && max.z < 1)
  assert.ok(min.y >= 0 && max.y < .7)
  assert.ok(root.children.length <= 3, 'merge the stationary props')
  root.rotation.y = bed.face
  root.position.set(bed.x, bed.y, bed.z)
  root.updateMatrixWorld()
  const dial = root.children.find(m => m.material.isMeshBasicMaterial && !m.material.transparent)
  const edge = new Box3().setFromObject(dial).getCenter(new Vector3())
  edge.y += .007 // clear of the black ticks on the scale
  assert.ok(edge.distanceTo(new Vector3(radioAt.x, radioAt.y, radioAt.z)) < .1)
  const eye = root.localToWorld(new Vector3(.12, 1.77, 1.86))
  const [hit] = new Raycaster(eye, edge.sub(eye).normalize()).intersectObject(root)
  assert.ok(hit?.object === dial)
  // From the same spot, neither the blanket nor the fallen tin hides the chalk.
  for (const [x, z] of [[1.103, .856], [1.166, .833]]) {
    const centre = root.localToWorld(new Vector3(x, .026, z))
    const [piece] = new Raycaster(eye, centre.clone().sub(eye).normalize()).intersectObject(root)
    assert.ok(piece && piece.point.y > bed.y + .03 && piece.point.distanceTo(centre) < .016)
  }
})

test('a single set of marks lasts through a walk, with two fresh cuts at dawn', t => {
  const { document } = globalThis
  t.after(() => { globalThis.document = document; play('explore') })
  let cuts = 0
  const pen = new Proxy({}, { get: (_, key) => key === 'stroke' ? () => cuts++ : () => {} })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  const scene = new Scene(), show = observerView(scene)
  const s = { ...bed, mode: 'walk', watch: { day: 1 } }
  play('explore')
  show(s)
  play('tuesday')
  show({ ...s, mode: 'map' })
  show({ ...s, x: bed.x + 40 })
  assert.equal(scene.children.length, 0)
  show(s)
  const [camp] = scene.children, first = cuts
  assert.ok(first > 200)
  show(s)
  assert.equal(cuts, first)
  show({ ...s, x: bed.x + 40 })
  assert.ok(!camp.visible)
  s.watch.day++
  cuts = 0
  show(s)
  assert.equal(cuts, first + 2)
  assert.ok(camp.visible && scene.children.length === 1)
  cuts = 0
  s.watch.day = 999999
  show(s)
  assert.ok(cuts < 500, 'an old save takes bounded work')
})

test('the wrapped spoon appears on the empty corner of the carton after the radio reply', t => {
  const { document } = globalThis
  t.after(() => { globalThis.document = document; play('explore') })
  const pen = { clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {} }
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  const scene = new Scene(), show = observerView(scene)
  const wallChalk = { day: 2, line: [12], strip: 'joined', signal: { day: 3, keys: 13, time: '14:17' } }
  const s = { ...bed, mode: 'walk', watch: { day: 3 }, wallChalk }
  play('tuesday')
  show(s)
  const [camp] = scene.children
  camp.updateMatrixWorld()
  const eye = camp.localToWorld(new Vector3(.12, 1.77, 1.86))
  function surface(x, z) {
    const above = camp.localToWorld(new Vector3(x, 1, z))
    const [hit] = new Raycaster(above, new Vector3(0, -1, 0)).intersectObject(camp)
    const [seen] = new Raycaster(eye, hit.point.clone().sub(eye).normalize()).intersectObject(camp)
    assert.ok(seen.point.distanceTo(hit.point) < .002, 'clear view from the foot of the bed')
    return camp.worldToLocal(hit.point).y
  }
  const bowl = () => surface(.56, .803)
  const box = bowl()
  assert.ok(box > .034 && box < .036)
  s.watch.day++
  show(s)
  const cloth = surface(.56, .833), handle = surface(.69, .788)
  assert.ok(bowl() > cloth && handle > cloth && cloth > box)
  assert.ok(surface(.548, .805) > bowl(), 'raised bowl rim')
  assert.ok(surface(.632, .795) > handle, 'fold over the shank')
  show({ ...s, wallChalk: undefined })
  assert.equal(bowl(), box)
  play('explore')
  show(s)
  assert.ok(!camp.visible)
})
