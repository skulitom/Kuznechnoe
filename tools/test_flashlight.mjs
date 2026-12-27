import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Color, Raycaster, Scene, Vector3, Vector4 } from 'three'
import { beamMode } from '../src/atmosphere.js'
import { torchHand } from '../src/busyModel.js'
import { walkPicture } from '../src/frameBudget.js'
import { play } from '../src/gameMode.js'
import { inspectModel, inspectSnapshot } from '../src/inspectModel.js'
import { thingView } from '../src/thingView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

test('a fitted flashlight changes the walk picture, and is dark when switched off or outside walk mode', () => {
  const state = { mode: 'walk', flashlight: true }
  const picture = walkPicture()
  assert.equal(beamMode(state), 1)
  for (const lightGrade of [0, 1, 2]) {
    state.lightGrade = lightGrade
    assert.equal(beamMode(state), 1 + lightGrade)
    assert.equal(beamMode({ ...state, flashlight: false }), 0)
    assert.equal(beamMode({ ...state, mode: 'aerial' }), 0)
    picture.drawn(state)
    picture.drawn({ mode: 'map' }, true)
    assert.ok(!picture.uncover({ ...state, lightGrade: (lightGrade + 1) % 3 }))
  }
})

test('the worker sees both fittings on a stowed light and the bulb stays visible through the diffuser', () => {
  const heights = []
  for (const grade of [0, 1, 2, 0]) {
    const bag = { craftGrade: id => id === 'light' ? grade : 0 }
    const snap = inspectSnapshot({}, bag, 'light')
    assert.deepEqual(snap, inspectSnapshot({ flashlight: true, lightGrade: grade }))
    const { root, dispose } = inspectModel(structuredClone(snap))
    assert.equal(!!root.getObjectByName('reflector'), grade >= 1)
    assert.equal(!!root.getObjectByName('diffuser'), grade >= 2)
    const [light] = root.children
    const origin = light.localToWorld(new Vector3(0, .2, 0))
    const ray = new Raycaster(origin, new Vector3(0, -1, 0).transformDirection(light.matrixWorld))
    assert.ok(ray.intersectObject(root)[0].object.material.isMeshBasicMaterial)
    heights.push(new Box3().setFromObject(root, true).getSize(new Vector3()).y)
    dispose()
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2])
  assert.equal(heights[0], heights[3])
})

test('the charged lens shows the bolt and letter in Inspect only, including through the fitted diffuser', t => {
  t.after(() => play('explore'))
  for (const grade of [0, 1, 2]) {
    play('tuesday')
    const bag = { craftGrade: () => grade, flashCell: false }
    const snapshot = () => inspectSnapshot({}, bag, 'light')
    const bare = snapshot()
    bag.flashCell = true
    const charged = snapshot()
    assert.deepEqual(charged, inspectSnapshot({ flashlight: true, lightGrade: grade }, bag))
    assert.notEqual(JSON.stringify(bare), JSON.stringify(charged))
    const { root, dispose } = inspectModel(structuredClone(charged))
    const stamp = root.getObjectByName('flash-cell')
    assert.ok(stamp)
    // Four downward key presses turn the lens towards the inspection camera.
    root.rotation.x = Math.PI / 3
    root.updateMatrixWorld(true)
    function ink(x, y) {
      const at = stamp.localToWorld(new Vector3(x / 1000, y / 1000, 0))
      const [hit] = new Raycaster(at.setZ(5), new Vector3(0, 0, -1)).intersectObject(root)
      assert.equal(hit.object, stamp)
      return new Color().fromBufferAttribute(stamp.geometry.attributes.color, hit.face.a).getHex()
    }
    assert.equal(ink(-5.25, 0), 0xac3424)
    assert.equal(ink(5, -2), 0xfff2bf)
    assert.equal(ink(7, 1), 0x1d3f4b)
    const bulb = root.children[0].localToWorld(new Vector3(0, .0905, 0))
    const [hit] = new Raycaster(bulb.setZ(5), new Vector3(0, 0, -1)).intersectObject(root)
    assert.equal(hit.object, stamp.parent)
    dispose()
    assert.equal(torchHand(grade).getObjectByName('flash-cell'), undefined)
    bag.flashCell = false
    assert.deepEqual(snapshot(), bare)
    const spent = inspectModel(snapshot())
    assert.equal(spent.root.getObjectByName('flash-cell'), undefined)
    spent.dispose()
    play('explore')
    bag.flashCell = true
    assert.deepEqual(snapshot(), bare)
    const stale = inspectModel(charged)
    assert.equal(stale.root.getObjectByName('flash-cell'), undefined)
    stale.dispose()
  }
})

test('the trail beam finds my drop and a friend’s once it lands, without moving either pickup', () => {
  const scene = new Scene(), eye = new Vector3(0, 1.6, 0), lamp = { value: new Vector4() }
  const draw = thingView(scene, false, null, lamp)
  const mine = { k: 'cap', x: -1, y: 0, z: -3, a: 0, s: 1, by: 0, time: 0, touch: 0, age: 1 }
  const gift = { ...mine, k: 'berries', x: 1, by: 2, age: .5, time: 1, legs: [[0, 1, 0, 0, 0, 0, 1]] }
  const drops = new Map([[1, mine], [2, gift]])
  const light = grade => {
    lamp.value.w = beamMode({ mode: 'walk', flashlight: grade > -1, lightGrade: grade })
    draw(drops, eye, 0)
    return scene.getObjectByName('dropGlints')
  }
  for (const grade of [-1, 0, 1]) assert.equal(light(grade), undefined)
  const grip = draw.pickupOrigin(mine), marks = light(2)
  assert.ok(marks.visible && marks.material.depthTest && !marks.material.depthWrite)
  assert.equal(marks.geometry.drawRange.count, 1)
  gift.age = 1
  assert.equal(light(2), marks)
  assert.equal(marks.geometry.drawRange.count, 2)
  assert.equal(marks.geometry.attributes.position.getX(1), gift.x)
  assert.deepEqual(draw.pickupOrigin(mine), grip)
  assert.equal(light(-1).visible, false)
  drops.delete(1)
  assert.equal(light(2).geometry.drawRange.count, 1)
  drops.clear()
  assert.equal(light(2).visible, false)
})

test('the trail beam ignores distant items, windfalls, story parts, bins, shards and pending pickups', () => {
  const scene = new Scene(), draw = thingView(scene, true, null, { value: new Vector4(0, 0, 1, 3) })
  const ordinary = { k: 'berries', x: 1, y: 0, z: -2, a: 0, s: 3, by: 1, time: 0, touch: 0, age: 2 }
  const items = [{ z: -8.1 }, { y: 10 }, { k: 'sticks', by: undefined }, { k: 'ferrit', r: 1 },
    { k: 'pogoda', r: 1 }, { b: 0 }, { k: 'buratino', r: 1, g: 1, crash: 1 }, { held: true }, { asked: 2 }]
  draw(new Map(items.map((change, i) => [i + 1, { ...ordinary, ...change }])), new Vector3(0, 1, 0), 0)
  assert.equal(scene.getObjectByName('dropGlints'), undefined)
})
