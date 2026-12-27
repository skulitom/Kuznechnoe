import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apartment } from '../src/apartment.js'
import { breakfastAt, breakfastPlaces, fresh, full, places, tableTop } from '../src/teaPlan.js'

function kitchen() {
  const root = new T.Group(), update = apartment(root, () => new T.Texture())
  const tea = { ...fresh(), since: places.map(() => Infinity), placemat: true, breakfast: 1, day: 1 }
  function draw(changes) {
    update({ tea: Object.assign(tea, changes), season: 1 }, 3)
    root.updateMatrixWorld(true)
  }
  return { root, draw }
}

test('a single set of overlapping tea rings builds up over three mornings and clears on a new story', () => {
  const { root, draw } = kitchen()
  draw({ placemat: false, breakfast: 0 })
  assert.ok(!root.getObjectByName('tea rings'))
  draw({ placemat: true, breakfast: 1 })
  const rings = root.getObjectByName('tea rings')
  assert.ok(rings.visible)
  assert.equal(rings.count, 1)
  draw({ breakfast: 0, day: 2 })
  assert.equal(rings.count, 2, 'lifting the cup leaves the marks behind')
  draw({ settings: [1, 0, 1, 1], day: 3 })
  assert.equal(rings.count, 3)
  const centres = Array.from({ length: rings.count }, (_, i) => {
    const matrix = new T.Matrix4()
    rings.getMatrixAt(i, matrix)
    return new T.Vector3().setFromMatrixPosition(matrix)
  })
  for (const p of centres) {
    assert.ok(p.y > tableTop && p.y < tableTop + .001)
    for (const q of centres) if (q !== p) assert.ok(p.distanceTo(q) > .01 && p.distanceTo(q) < .07)
  }
  draw({ settings: [null, 0, null, null], day: 96 })
  assert.equal(rings.count, 3)
  assert.ok(rings.visible)
  draw({ settings: null, placemat: false })
  assert.ok(!rings.visible)
  draw({ placemat: true, breakfast: 1, day: 1 })
  assert.equal(rings.count, 1)
  assert.deepEqual(root.children.filter(o => o.name === 'tea rings'), [rings])
})

test('a shudder rocks breakfast and shared glasses inside their holders, then settles exactly', () => {
  const { root, draw } = kitchen()
  for (const settings of [null, [1, 1, 1, 1]]) {
    for (const jolt of [0, .003, -.003, 0]) {
      draw({ settings, jolt, cups: places.map(() => full) })
      const personal = settings ? breakfastPlaces.map(p => p.cup) : [breakfastAt]
      for (const [x, d] of [...personal, ...places]) {
        const holder = root.children.find(o => o.isGroup && o.visible && Math.hypot(o.position.x - x, o.position.z + d) < .00001)
        assert.ok(holder, 'the holder stays on the pickup point')
        let glass
        holder.traverseVisible(o => { if (o.isMesh && o.material.transparent) glass = o })
        const rim = new T.Vector3(x, tableTop + .115, -d).applyMatrix4(glass.matrixWorld)
        assert.ok(Math.abs(rim.x - x - jolt) < .00001)
        assert.ok(Math.abs(rim.z + d) < .00001)
      }
    }
  }
})
