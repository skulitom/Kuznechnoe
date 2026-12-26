import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { shopperView, shopperViews } from '../src/shopperView.js'
import { atOnce } from '../src/frameBudget.js'
import { shopperModel } from '../src/shopperModel.js'

const shoppers = ['vera', 'tamara', 'pavel']
test('all the clothes, features and shopping of each neighbour share one bounded mesh', () => {
  const heights = []
  for (const id of shoppers) {
    const { geometry, names, size } = atOnce(shopperModel(id))
    heights.push(size)
    assert.equal(new Set(names).size, names.length)
    assert.equal(names.includes('goods'), id !== 'pavel')
    assert.ok(geometry.index.count / 3 < 21000)
    for (const attribute of Object.values(geometry.attributes)) assert.ok(attribute.array.every(Number.isFinite))
    const { position, skinIndex, skinWeight } = geometry.attributes
    for (let i = 0; i < position.count; i++) {
      assert.ok(skinIndex.getX(i) < names.length)
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) - 1) < 1e-6)
    }
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2])
})

test('idle work gives back the actual poseable figures, even on early arrival', () => {
  assert.equal(shopperViews.length, shoppers.length)
  for (const [i, make] of shopperViews.entries()) {
    const where = make.at.getWorldPosition(new T.Vector3())
    assert.equal(where.x, 1195)
    assert.equal(where.z, 70)
    const work = make.ahead()
    if (i === 0) assert.ok(Array.from(work).length > 16)
    else assert.equal(work.next().done, false)
    const { root } = shopperView(shoppers[i])
    assert.equal(make(), root)
    assert.equal(work.next().done, true)
    const next = shopperView(shoppers[i]).root
    assert.notEqual(next, root)
    assert.equal(root.children.at(-1).geometry, next.children.at(-1).geometry)
  }
})

const dry = { x: 1200, y: 27, z: 90, yaw: 0, speed: 0, time: 2, loaded: false, winter: false }
const point = (root, name) => root.getObjectByName(name).getWorldPosition(new T.Vector3())
const pose = (view, state, frames = 1) => {
  for (let n = 0; n < frames; n++) view.update({ ...dry, ...state }, 1 / 60)
  view.root.updateMatrixWorld(true)
}

test('the last step into the stairwell fades and the next outing starts fully visible', () => {
  const view = shopperView('tamara')
  const { material } = view.root.getObjectByProperty('isSkinnedMesh', true)
  pose(view, { action: 'home', pause: 1 })
  assert.ok(material.transparent && material.opacity > 0 && material.opacity < 1)
  pose(view, { action: 'home', pause: 1.4 })
  assert.equal(material.opacity, 0)
  pose(view, dry)
  assert.equal(material.opacity, 1)
})

test('the feet stand on the pavement, wave and feeding reach track the right hand, bags stay on the left', () => {
  for (const id of shoppers) {
    const view = shopperView(id), { root, hand } = view
    root.visible = false
    pose(view, dry)
    assert.equal(root.visible, false, 'visibility belongs to the street')
    root.visible = true
    const mesh = root.getObjectByProperty('isSkinnedMesh', true)
    assert.equal(mesh.skeleton.bones.length, mesh.skeleton.boneInverses.length)
    for (const yaw of [0, 1, Math.PI]) {
      pose(view, { yaw }, 60)
      mesh.computeBoundingBox()
      assert.ok(Math.abs(mesh.boundingBox.min.y) < .005)
      assert.ok(mesh.boundingBox.max.y * root.scale.y > 1.6)
      pose(view, { wave: 1, yaw })
      assert.ok(point(root, 'handR').y > point(root, 'coat').y + .6)
      assert.ok(point(root, 'parcel').distanceTo(point(root, 'handL')) < .001)
      pose(view, { feed: 1, yaw }, 30)
      const toss = hand.getWorldPosition(new T.Vector3()).sub(root.position).applyAxisAngle(new T.Vector3(0, 1, 0), -yaw)
      assert.ok(toss.y > .42 && toss.y < .61 && toss.z < -.58 && toss.x > .15)
      if (id === 'vera') assert.ok(toss.distanceTo(new T.Vector3(.19, .51, -.65)) < .035)
      mesh.computeBoundingBox()
      assert.ok(Math.abs(mesh.boundingBox.min.y) < .005)
    }
  }
})

test('winter layers, return shopping, conversation and reduced motion', () => {
  for (const id of shoppers) {
    for (const still of [false, true]) {
      const view = shopperView(id, still), { root } = view
      pose(view, dry)
      const hidden = id === 'pavel' ? ['scarf'] : id === 'tamara' ? ['goods', 'scarf', 'hat'] : ['goods', 'scarf']
      for (const key of hidden) assert.equal(root.getObjectByName(key).scale.y, 0)
      const open = { loaded: true, winter: true, talk: 1, wave: .14, look: -.25, pitch: .1 }
      pose(view, open, 30)
      for (const key of hidden) assert.equal(root.getObjectByName(key).scale.y, 1)
      const mouth = root.getObjectByName('mouth'), lips = mouth.scale.y, wave = point(root, 'handR')
      pose(view, { ...open, time: 3 })
      assert.equal(lips === mouth.scale.y, still)
      assert.equal(wave.distanceTo(point(root, 'handR')) < .0001, still)
      root.traverse(node => assert.ok(node.matrixWorld.elements.every(Number.isFinite), node.name))
    }
  }
})

test('soles plant during a stride, shoulders stay connected and pupils follow the turn', () => {
  const view = shopperView('tamara'), { root } = view
  const previous = new T.Vector3()
  let planted = 0, lifted = 0
  for (let i = 0; i < 180; i++) {
    pose(view, { time: i / 60, speed: 1.27, z: dry.z - 1.27 * i / 60, loaded: true })
    const toe = point(root, 'bootR')
    if (toe.distanceTo(previous) < .002) planted++
    if (toe.y > dry.y + .18) lifted++
    previous.copy(toe)
    const lower = point(root, 'foreR')
    assert.ok(Math.abs(lower.distanceTo(point(root, 'handR')) - .321 * root.scale.y) < 1e-5)
    assert.ok(Math.abs(lower.distanceTo(point(root, 'armR')) - .299 * root.scale.y) < 1e-5)
    assert.ok(point(root, 'handL').x < dry.x - .25)
  }
  assert.ok(planted > 20 && lifted > 5, [planted, lifted])
  pose(view, { look: .55, pitch: .26 }, 50)
  const forward = new T.Vector3(0, 0, -1).transformDirection(root.getObjectByName('head').matrixWorld)
  assert.ok(forward.y < -.2 && forward.x < -.39)
})

test('the closed coat covers the upper thighs from both sides of the placket', () => {
  for (const id of shoppers) {
    const view = shopperView(id), { root } = view
    pose(view, { x: 0, y: 0, z: 0, wave: id === 'vera' ? 1 : 0 })
    const mesh = root.getObjectByProperty('isSkinnedMesh', true)
    const joint = hit => mesh.skeleton.bones[mesh.geometry.attributes.skinIndex.getX(hit.face.a)].name
    const hips = root.getObjectByName('hips')
    for (const s of [-1, 1]) for (const across of [.075, .103, .129]) {
      const from = new T.Vector3(s * across, hips.position.y - .042, -1).multiplyScalar(root.scale.y)
      const ray = new T.Raycaster(from, new T.Vector3(0, 0, 1))
      const cloth = ray.intersectObject(mesh).map(joint).find(piece => ['legR', 'legL', 'coat', 'hips'].includes(piece))
      assert.equal(cloth, 'coat', id)
    }
  }
})

test('a startle bends planted knees and protects each shopper’s belongings', () => {
  for (const id of shoppers) {
    const view = shopperView(id), { root } = view
    const normal = { ...dry, loaded: true, winter: true }
    pose(view, normal, 30)
    const before = point(root, 'head'), hand = point(root, 'handR')
    const startled = { ...normal, flinch: 1, attention: 1, pitch: .5 }
    pose(view, startled, 24)
    const right = point(root, 'handR'), left = point(root, 'handL'), head = point(root, 'head')
    assert.ok(before.y - head.y > .09)
    assert.ok(root.getObjectByName('eyes').scale.y < .3)
    assert.ok(left.distanceTo(point(root, 'parcel')) < .001)
    const mesh = root.getObjectByProperty('isSkinnedMesh', true)
    mesh.computeBoundingBox()
    assert.ok(Math.abs(mesh.boundingBox.min.y) < .005)
    if (id === 'vera') {
      assert.ok(right.y > head.y - .24 && right.y < head.y - .12)
      assert.ok(right.x < dry.x + .1)
    } else if (id === 'tamara') {
      assert.ok(right.y > head.y && right.z < head.z - .18)
    } else {
      const paper = root.getObjectByName('parcel')
      assert.ok(paper.localToWorld(new T.Vector3(.221, 0, 0)).distanceTo(right) < .03)
    }
    pose(view, normal, 50)
    assert.ok(point(root, 'head').distanceTo(before) < .003)
    assert.ok(point(root, 'handR').distanceTo(hand) < .003)
  }
})

test('a startle never moves the releasing palm or animates a quiet walk', () => {
  for (const reduced of [false, true]) {
    const view = shopperView('vera', reduced)
    const at = { ...dry, feed: reduced ? 0 : 1 }
    pose(view, at, 40)
    const hand = point(view.root, 'handR')
    pose(view, { ...at, attention: 1, flinch: 1 }, 24)
    assert.ok(point(view.root, 'handR').distanceTo(hand) < .001)
  }
})
