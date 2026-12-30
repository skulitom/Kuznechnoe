import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { apparelIds, inPocket, packedApparel } from '../src/apparel.js'
import { carryView } from '../src/carryHand.js'
import { play } from '../src/gameMode.js'
import { jacketIds, allGarments, baseLayers, garments } from '../src/garments.js'
import { hatIds } from '../src/hats.js'
import { inspectedId } from '../src/inspectModel.js'
import { pockets } from '../src/items.js'
import { changeWear, kinds } from '../src/lostPlan.js'
import { heldItem, pocket } from '../src/pocket.js'
import { layerRack, shoeRack, starterPairs } from '../src/shoes.js'
import { snowPlay } from '../src/snowPlay.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

test('each packed item has one pocket, a matching inspection and an independent hand pose', t => {
  play('tuesday')
  t.after(() => play('explore'))
  const save = {
    wardrobe: Object.keys(garments), outfit: baseLayers, layers: layerRack.map(i => i.id),
    homeKit: 'both', shoes: 'socks', pairs: shoeRack.map(i => i.id), bareHands: true,
    hat: null, hats: Object.fromEntries(hatIds.map(id => [id, 1])),
    clothes: Object.fromEntries(jacketIds.map(id => [id, 1])),
    pack: true, packedBag: true, hasToken: true, clips: { neck: null, watch: null, light: null },
  }
  const bag = pocket(undefined, () => ({ getItem: () => JSON.stringify(save), setItem() {} }))
  const s = { mode: 'walk', season: 3, x: 0, z: 0, pitch: .93, yaw: 0, jump: 0, bob: 0, crouch: 0 }
  bag.bindForage(s)
  s.packedHelmet = 3
  const snow = snowPlay(s, {})
  const expected = [...hatIds, ...Object.keys(allGarments), ...Object.values(starterPairs), 'trainers', ...save.layers, ...save.pairs,
    'helmet', 'backpack', 'watch', 'light', 'token']
  assert.deepEqual([...apparelIds].sort(), expected.sort())
  assert.deepEqual(packedApparel(bag).map(i => i.id).sort(), expected)
  for (const id of apparelIds) {
    snow.takeInHand('lens')
    snow.takeInHand(id)
    assert.equal(s.lens, false)
    assert.equal(heldItem(s), id)
    assert.equal(inspectedId(s), id)
    assert.equal(snow.action(), undefined)
    assert.deepEqual(pockets(s, bag).filter(i => i.held).map(i => i.id), [id])
    assert.equal(kinds(s, bag).filter(i => i.id === id).length, 1)
    snow.takeInHand(null, 'stow')
    assert.ok(!heldItem(s))
    assert.ok(inPocket(bag, id))
  }
})

test('saved numbered gear cells become shortcuts and follow swaps without duplicating hats', () => {
  let row = JSON.stringify({ layout: { starterBoots: 9, brim: 4 }, shoes: 'socks', hats: { brim: 2 } })
  const load = () => pocket(undefined, () => ({ getItem: () => row, setItem: (_, text) => { row = text } }))
  const bag = load(), s = { mode: 'walk' }
  pockets(s, bag)
  assert.equal(bag.itemAt('0'), 'starterBoots')
  assert.equal(bag.itemAt('5'), 'brim')
  assert.ok(changeWear(s, bag, 'feet', 'starterBoots'))
  assert.equal(bag.itemAt('0'), undefined)
  assert.ok(changeWear(s, bag, 'head', 'brim'))
  assert.equal(bag.hats('brim'), 1)
  assert.equal(bag.itemAt('5'), 'brim')
  pockets(s, bag)
  bag.assignSlot('pompom', '0')
  assert.ok(changeWear(s, bag, 'head', 'pompom'))
  assert.equal(load().itemAt('5'), 'brim')
  assert.equal(load().hats('brim'), 2)
  assert.equal(load().itemAt('0'), undefined)
})

test('one piece stays in view below the crosshair on desktop and portrait screens', () => {
  for (const aspect of [16 / 9, 390 / 844]) {
    const camera = new T.PerspectiveCamera(73, aspect, .12, 300)
    const draw = carryView(camera, new T.Mesh())
    for (const apparel of apparelIds) {
      draw({ mode: 'walk', season: 1, apparel, fling: Infinity }, { lift: 1 }, true, 0, false)
      camera.updateMatrixWorld(true)
      const shown = []
      camera.traverseVisible(o => { if (o.userData.item) shown.push(o.userData.item) })
      assert.deepEqual(shown.map(item => item.name), [apparel])
      const [item] = shown
      const points = item.geometry.attributes.position.clone().applyMatrix4(item.matrixWorld).applyMatrix4(camera.projectionMatrix)
      const { min, max } = new T.Box3().setFromBufferAttribute(points)
      assert.ok(min.x > 0 && max.x < 1 && min.y > -1 && max.y < 0, apparel)
    }
  }
})
