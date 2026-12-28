import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { paperCut, paperModel } from '../src/paperHand.js'
import { inkSheet } from '../src/paperPrint.js'
import { paperIds } from '../src/paperPlan.js'
import { faxOrigin } from '../src/mineToken.js'
import { contactTime } from '../src/pickupView.js'
import { snowPlay } from '../src/snowPlay.js'
import { snowView } from '../src/snowView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.afterEach(() => play('explore'))

test('taking the paper frees the previous grip and keeps the hand out of the snow', () => {
  const s = { mode: 'walk', season: 3, x: 0, z: 0, yaw: 0, pitch: .93, bob: 0, crouch: 0, jump: 0 }
  const snow = snowPlay(s, { surface: () => 0, snowGround: () => 0, snowTop: () => .2, snowBlocked: () => false })
  snow.takeInHand('fax')
  assert.ok(!s.paper)
  assert.equal(snow.action(), 'scoop')
  play('tuesday')
  snow.takeInHand('sparkler')
  assert.ok(snow.lightSparkler({ useSparkler: () => true }))
  snow.takeInHand('fax', 'reach', faxOrigin)
  assert.ok(!s.sparkler && !s.reaching && !s.sparkTime)
  assert.equal(s.paper, 'fax')
  assert.equal(snow.action(), undefined)
  assert.deepEqual(snow.pickupOrigin, faxOrigin)
  snow.takeInHand('dushes')
  assert.ok(!s.paper && s.food === 'dushes')
  snow.takeInHand('fax')
  assert.ok(s.paper && !s.food)
  snow.takeInHand(null, 'stow')
  assert.equal(snow.action(), 'scoop')
})

test('one page rises from the tray and rests clear of the reticle even in portrait', () => {
  play('tuesday')
  for (const [aspect, reduced] of [[16 / 9, false], [390 / 844, false], [390 / 844, true]]) {
    const camera = new T.PerspectiveCamera(73, aspect, .12, 300), origin = new T.Vector3().copy(faxOrigin)
    camera.position.copy(origin).add(new T.Vector3(.05, .5, .7))
    camera.lookAt(origin)
    const draw = snowView(new T.Scene(), camera, {}, reduced)
    const s = { mode: 'walk', season: 1, fling: Infinity }
    const snow = snowPlay(s, {}, undefined, reduced)
    snow.takeInHand('fax', 'reach', faxOrigin)
    function show() {
      draw(s, snow, true, 0)
      camera.updateMatrixWorld(true)
      const items = []
      camera.traverseVisible(o => { if (o.userData.item) items.push(o.userData.item) })
      return items
    }
    const [page] = show()
    const corner = () => new T.Vector3().fromBufferAttribute(page.geometry.attributes.position, 0)
      .applyMatrix4(page.matrixWorld).project(camera)
    const initial = corner()
    if (!reduced) {
      assert.ok(page.getWorldPosition(new T.Vector3()).distanceTo(origin) < 1e-6)
      assert.ok(page.getWorldQuaternion(new T.Quaternion()).angleTo(new T.Quaternion().copy(faxOrigin.rotation)) < 1e-6)
      snow.step(.08)
      show()
      assert.ok(page.getWorldPosition(new T.Vector3()).distanceTo(origin) < 1e-6)
      snow.step(contactTime - .08)
      show()
      const held = corner()
      assert.ok(Math.hypot(initial.x - held.x, initial.y - held.y) < 1e-5)
      assert.ok(page.getWorldQuaternion(new T.Quaternion()).angleTo(new T.Quaternion().copy(faxOrigin.rotation)) < 1e-6)
    } else assert.equal(snow.pickupOrigin, undefined)
    snow.step(.42 - snow.lift)
    assert.deepEqual(show(), [page])
    assert.ok(page.visible)
    const { position } = page.geometry.attributes
    const corners = position.clone().applyMatrix4(page.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
    const { min, max } = new T.Box3().setFromBufferAttribute(corners)
    assert.ok(min.x > 0 && max.x < 1 && min.y > -1 && max.y < -.05)
    const raised = corner()
    assert.equal(snow.step(.5), !reduced)
    show()
    if (reduced) assert.ok(corner().distanceTo(initial) < 1e-6)
    else assert.ok(corner().y < raised.y - .05)
    snow.takeInHand(null, 'stow')
    snow.step(.5)
    assert.equal(show().length, 0)
  }
})

test('one fitted page per cut, restored after handing over an item in either frame', () => {
  play('tuesday')
  for (const [aspect, reduced] of [[16 / 9, false], [390 / 844, true]]) {
    const camera = new T.PerspectiveCamera(73, aspect, .12, 300)
    const draw = snowView(new T.Scene(), camera, {}, reduced)
    const s = { mode: 'walk', season: 1, fling: Infinity }
    const snow = snowPlay(s, {}, undefined, reduced)
    const pages = new Map()
    function show() {
      draw(s, snow, true, 0)
      camera.updateMatrixWorld(true)
      const items = []
      camera.traverseVisible(o => { if (o.userData.item) items.push(o.userData.item) })
      assert.equal(items.length, 1)
      return items[0]
    }
    for (const id of paperIds) {
      snow.takeInHand(id)
      snow.step(.5)
      const page = show(), cut = paperCut(id)
      assert.equal(page.userData.paper, id)
      const { map } = page.material, version = map.version
      assert.ok(map.isCanvasTexture)
      assert.equal(show().material.map.version, version, 'idle frames reuse the print')
      const { fingers } = page.parent.children[0].geometry.userData
      for (const { curve, radius } of fingers.slice(0, 4))
        assert.ok(curve.getPoint(1).z + radius < 0, id + ' fingertip through face')
      const thumb = fingers.at(-1)
      assert.ok(Math.abs(thumb.curve.getPoint(1).z - thumb.radius) < .004, id + ' thumb contact')
      if (pages.has(cut)) assert.equal(page, pages.get(cut))
      pages.set(cut, page)
      assert.ok(page.isMesh && page.visible && !page.children.length && !Array.isArray(page.material), id)
      const position = page.geometry.attributes.position.clone()
      position.applyMatrix4(page.matrixWorld).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)
      const { min, max } = new T.Box3().setFromBufferAttribute(position)
      assert.ok(min.x > 0 && max.x < 1 && min.y > -1 && max.y < -.05, id)
    }
    assert.equal(new Set(pages.values()).size, pages.size)
    assert.ok(pages.size >= 9 && pages.size < paperIds.length)
    const last = show()
    s.handoff = { giving: true, k: 'rockets', age: .38 }
    assert.ok(![...pages.values()].includes(show()))
    s.handoff = null
    assert.equal(show(), last)
  }
})

test('a loose sheet bends away from the glove without changing the printing or the pinch', () => {
  const page = paperModel('fax'), { bend } = page.userData
  const { position } = page.geometry.attributes, { version } = page.material.map
  bend(0)
  const flat = position.clone()
  bend(1)
  let moved = 0, pinned = 0
  for (let i = 0; i < position.count; i++) {
    const distance = Math.abs(position.getZ(i) - flat.getZ(i))
    if (position.getX(i) > -.03 && Math.abs(position.getY(i)) < .016) {
      pinned++
      assert.equal(distance, 0)
    }
    if (distance > .01) moved++
  }
  assert.ok(pinned && moved)
  assert.equal(page.material.map.version, version)
  bend(0)
  assert.deepEqual(position.array, flat.array)
})

test('hand prints distinguish all papers and keep the personal strokes without transcribing clues', () => {
  function print(id, s) {
    const strokes = []
    const context = new Proxy({}, {
      get: (_, k) => (...args) => {
        if (k === 'createLinearGradient') return { addColorStop() {} }
        assert.notEqual(k, 'fillText')
        assert.notEqual(k, 'strokeText')
        strokes.push([k, ...args])
      },
      set: (_, k, value) => { strokes.push([k, value]); return true },
    })
    inkSheet({ getContext: () => context }, id, s)
    return JSON.stringify(strokes)
  }
  const mine = { claimMark: 'moon', pencil: [0, 700, -1, 3000, 16000] }
  assert.equal(new Set(paperIds.map(id => print(id, mine))).size, paperIds.length)
  for (const id of ['fax', 'duplicate', 'reply']) {
    assert.notEqual(print(id, mine), print(id, { ...mine, claimMark: 'fish' }))
    assert.notEqual(print(id, mine), print(id, { ...mine, pencil: [0, 4000] }))
    assert.equal(print(id, {}), print(id, { pencil: [-1, 10] }))
  }
  assert.notEqual(print('fax', {}), print('fax', mine))
  assert.notEqual(print('fax', mine), print('fax', { ...mine, pinnedDate: true }))
  assert.equal(print('fax', {}), print('fax', { pinnedDate: true }))
})
