import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { installCanvas } from './pageParts.mjs'
import { carryView } from '../src/carryHand.js'
import { crackerKinds, strikeTime } from '../src/crackerPlan.js'
import { swallow } from '../src/foodPlan.js'
import { popperId } from '../src/popperPlan.js'

installCanvas()
const origin = mesh => mesh.getWorldPosition(new T.Vector3())
function hands(aspect) {
  const camera = new T.PerspectiveCamera(60, aspect, .02, 50)
  const view = carryView(camera, new T.Mesh(new T.BufferGeometry()))
  const [right, left] = camera.children
  function draw(state, reduced = false) {
    view({ fling: Infinity, ...state }, { lift: 1, release: 9 }, true, 1, reduced)
    camera.updateMatrixWorld(true)
    const item = right.children.find(o => o.visible && o.userData.item).userData.item
    const helper = left.children.find(o => o.visible && o.userData.wrist)?.children[1]
    return { item, helper }
  }
  return { draw, camera, right, left }
}

for (const aspect of [16 / 9, .46]) {
  for (const cracker of ['petards', 'owls']) test(`${cracker} makes contact before a queued throw at aspect ${aspect}`, () => {
    const { draw, camera, right, left } = hands(aspect)
    const light = age => ({ cracker, crackerLit: crackerKinds[cracker].fuse - age })
    draw({ cracker })
    const idle = right.matrix.clone()
    draw(light(0))
    assert.deepEqual(right.matrix, idle)
    for (const age of [.146, .18, .2, .229]) {
      const { item, helper } = draw({ ...light(age), pull: .5 })
      assert.ok(left.visible)
      const sparks = item.children.at(-1), tip = origin(sparks)
      const point = tip.clone().project(camera)
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1)
      assert.equal(sparks.visible, age > .19)
      if (cracker === 'petards') {
        const local = helper.worldToLocal(tip)
        assert.ok(Math.abs(local.x - .0325) < .001 && Math.abs(local.z) < .01)
        if (age === .146) assert.ok(local.y < -.025)
        if (age === .229) assert.ok(local.y > .025)
      } else {
        const [flame] = helper.children
        assert.ok(flame.visible)
        const gap = tip.sub(origin(flame)).divideScalar(left.scale.x)
        assert.ok(Math.abs(gap.x) < .001 && Math.abs(gap.z) < .001)
        assert.ok(gap.y > .015 && gap.y < .8 * flame.scale.y)
      }
    }
    draw(light(strikeTime))
    const ready = right.position.clone()
    draw({ cracker, crackerThrow: 0 })
    assert.ok(right.position.distanceTo(ready) < 1e-6)
    assert.equal(draw({ cracker, crackerThrow: .12 }).item.visible, false)
    draw(light(.2), true)
    assert.equal(left.visible, false)
  })

  test(`popper tab stays pinched through release at aspect ${aspect}`, () => {
    const { draw, left } = hands(aspect)
    const pop = mealAge => ({ food: popperId, mealAge, foodLeft: +(mealAge < swallow.pop) })
    const { item } = draw(pop(swallow.pop - .00001))
    const attached = item.getObjectByName('string')
    const top = mesh => mesh.localToWorld(new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, 0))
    const start = top(attached), tab = origin(left)
    assert.ok(attached.visible && left.visible)
    const { helper } = draw(pop(swallow.pop + .00001))
    assert.ok(!attached.visible && helper.visible)
    assert.ok(origin(helper).distanceTo(tab) < 1e-5)
    assert.ok(top(helper).distanceTo(start) < 1e-5)
    draw(pop(swallow.pop + .32))
    assert.ok(top(helper).y < origin(helper).y)
    draw(pop(.5), true)
    assert.equal(left.visible, false)
  })
}
