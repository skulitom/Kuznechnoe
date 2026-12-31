import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { flow } from '../src/liquid.js'
import { packModel } from '../src/packModel.js'
import { whistle } from '../src/whistleModel.js'
import { trailWalker } from '../src/trailWalker.js'
import { trimColor, wool, woolColor } from '../src/handWool.js'
import { apparelIds } from '../src/apparel.js'
import { apparelGeometry } from '../src/apparelModel.js'
import { boot, gaiter, grip } from '../src/fittingMaterials.js'
import { workGloves } from '../src/trailGear.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()

function dressed(own = false) {
  const walker = trailWalker(false, own)
  function show(state, wave) {
    walker.update({ x: 0, y: 0, z: 0, yaw: 0, pitch: 0, depth: 0, crouch: 0, ...state }, .05, 0, null, true, wave)
    walker.root.updateMatrixWorld(true)
    const mesh = walker.root.getObjectByName('worn gear')
    return mesh?.visible ? mesh : null
  }
  return { walker, show }
}

function colours(mesh) {
  const { color } = mesh.geometry.attributes, ink = new T.Color(), palette = new Set()
  for (let i = 0; i < color.count; i++) palette.add(ink.fromBufferAttribute(color, i).getHex())
  return palette
}

test('a companion wears one skin of equipment, shared with neither the first-person view nor another player', () => {
  const { walker, show } = dressed(), other = dressed()
  const gear = { neck: 'lens', watch: 'pogoda', map: 'karta', light: 'light', ear: 'token' }
  const outfit = { gear, gloves: true, gaiters: true, shoes: 'felt', padded: true, pack: true, receiver: 'linked' }
  const model = show(outfit), original = model.geometry
  assert.equal(model.skeleton, walker.view.skeleton)
  assert.ok(original.index.count / 3 < 3200)
  const palette = colours(model)
  for (const ink of [workGloves, 0x738665, 0xc7a078, 0x99e6d5, 0x4185ab]) assert.ok(palette.has(ink))
  const bounds = new T.Box3().setFromObject(model, true)
  assert.ok(bounds.min.y > -.002 && bounds.min.y < .01 && bounds.max.y > 1.6)
  assert.ok(bounds.max.z > .4, 'receiver sits over the pack')
  assert.equal(show({ ...outfit, x: .2, gear: { ...gear } }).geometry, original)
  assert.equal(other.show({}), null)
  assert.equal(dressed(true).show(outfit), null)
  assert.equal(show({}), null)
  assert.equal(show(outfit).geometry, original)
  let disposed = 0
  original.addEventListener('dispose', () => disposed++)
  const replacement = show({ shoes: 'rubber' })
  assert.equal(replacement, model)
  assert.equal(disposed, 1)
  assert.ok(colours(replacement).has(0x51654d))
  assert.ok(!colours(replacement).has(0x99e6d5))
  assert.ok(colours(show({ shoes: 'studs' })).has(0xd87142))
  assert.equal(show({ shoes: 'street', receiver: 'day' }), null)
  assert.equal(show({ pack: true, receiver: 'day' }), model)
  assert.equal(show({ pack: true }), null)
})

test('fitting room cuffs, buckles and ice grips follow the companion wearing them', () => {
  const { walker, show } = dressed()
  for (const [shoes, { upper, rim }] of Object.entries(boot)) {
    const plain = colours(show({ shoes }))
    assert.ok(plain.has(upper) && plain.has(rim), shoes)
    const worn = show({ shoes, gaiters: true, gloves: true,
      gear: { neck: 'lens', watch: 'pogoda', map: 'karta', light: 'light', ear: 'token' }, pack: true, receiver: 'linked' })
    const dyes = colours(worn)
    assert.ok(!dyes.has(rim), 'the gaiter covers the boot collar')
    for (const ink of [...Object.values(gaiter), woolColor, trimColor]) assert.ok(dyes.has(ink))
    assert.ok(worn.geometry.index.count / 3 < 3200)
  }
  const pair = show({ shoes: 'studs' })
  const { color, position } = pair.geometry.attributes
  const ink = new T.Color(), straps = []
  for (let i = 0; i < color.count; i++) {
    if (ink.fromBufferAttribute(color, i).getHex() === grip)
      straps.push([i, pair.getVertexPosition(i, new T.Vector3())])
  }
  // Roll only the right toe. Its front strap flexes around the same pivot,
  // leaving the other shoe where it was.
  walker.limbs.find(limb => limb.side === 1).foot.userData.toe = .4
  walker.view.settle()
  const moved = new Set()
  for (const [i, before] of straps) {
    const after = pair.getVertexPosition(i, new T.Vector3())
    const distance = before.distanceTo(after)
    if (position.getX(i) < 0) assert.ok(distance < 1e-6)
    else if (distance > .002) moved.add(position.getZ(i) < -.15 ? 'front' : 'back')
  }
  assert.deepEqual(moved, new Set(['front', 'back']))
})

test('a tool moves off its clip into the hand and goes back without a second copy', () => {
  const { show } = dressed()
  for (const [place, id, inUse] of [
    ['neck', 'lens', { lens: true }],
    ['light', 'light', { torch: true }],
    ['map', 'karta', { busy: 'map' }],
    ['watch', 'pogoda', { food: 'pogoda', left: 1 }],
  ]) {
    const gear = { [place]: id }, clip = show({ gear }).geometry
    assert.equal(show({ gear, ...inUse }), null, id)
    assert.equal(show({ gear }).geometry, clip)
  }
})

test('a companion carries pocket tools only in hand, even with stale clip data', () => {
  const { walker, show } = dressed()
  const gear = { belt: 'kryuk', hip: 'nitka' }
  assert.equal(show({ gear }), null)
  for (const food of ['kryuk', 'nitka', 'verevka', 'thermos']) {
    assert.equal(show({ gear, food, left: 1 }), null)
    assert.equal(walker.limbs[1].fore.children.filter(node => node.visible && node.userData.item).length, 1, food)
  }
})

test('new and previously used grips follow work gloves without recolouring shared wool', () => {
  const { walker, show } = dressed(), wave = { lift: 1, swing: .2 }
  const scene = new T.Scene(), known = new Set()
  sceneOutput({}).attach(scene, o => known.add(o.material))
  scene.add(walker.root)
  const hand = () => walker.limbs[1].fore.getObjectsByProperty('isMesh', true)
    .find(o => o.geometry.userData.pose && o.visible && o.parent.visible)
  show({}, wave)
  assert.equal(hand().material, wool)
  show({ gloves: true }, wave)
  assert.equal(hand().material.color.getHex(), workGloves)
  assert.ok(known.has(hand().material), 'the new material has been through the scene lighting pass')
  show({ gloves: true, snowball: true })
  assert.equal(hand().material.color.getHex(), workGloves)
  show({ snowball: true })
  assert.equal(hand().material, wool)
  show({}, wave)
  assert.equal(hand().material, wool)
})

test('a friend holds one hat or folded garment and frees the right hand when it goes away', () => {
  const { walker, show } = dressed(), { fore, fist } = walker.limbs[1]
  const hands = () => fore.children.filter(node => node.visible && node.userData.item)
  for (const apparel of apparelIds) {
    show({ apparel, hat: null })
    const grips = hands()
    assert.equal(grips.length, 1, apparel)
    const item = grips[0].userData.item
    assert.equal(item.geometry, apparelGeometry(apparel, 0, { plainCanvas: false }))
    assert.ok(!fist.visible)
    const box = new T.Box3().setFromObject(item, true)
    assert.ok(box.max.z < -.12 && box.min.y > .9, apparel)
    show({ apparel, busy: 'bag' })
    assert.equal(hands().length, 0)
    show({ apparel })
    assert.equal(hands()[0], grips[0])
  }
  show({})
  assert.ok(fist.visible)
  assert.equal(hands().length, 0)
})

test('a whistle swings by its cord only in the hand that moved it', () => {
  const held = whistle(), other = whistle(), { time, still } = flow
  const pose = (model, blowing) => {
    model.show(1, blowing)
    model.group.updateMatrixWorld(true)
    return model.group.children.map(o => o.matrixWorld.clone())
  }
  try {
    flow.still = false
    flow.time = 4
    const rest = pose(held, false)
    assert.deepEqual(pose(held, true), rest)
    flow.time += .1
    const moving = pose(held, true)
    assert.deepEqual(moving[0], rest[0])
    assert.notDeepEqual(moving[1], rest[1])
    assert.deepEqual(new T.Vector3().setFromMatrixPosition(moving[1]), new T.Vector3().setFromMatrixPosition(rest[1]))
    assert.deepEqual(pose(other, false), rest)
    flow.time += 1
    assert.deepEqual(pose(held, true), rest)
    pose(held, false)
    flow.time += .1
    assert.notDeepEqual(pose(held, false), rest)
    flow.still = true
    assert.deepEqual(pose(held, false), rest)
  } finally {
    Object.assign(flow, { time, still })
  }
})

test('packs share one mesh geometry per strap layout and sit against the coat when worn', () => {
  const worn = packModel(true), loose = packModel(false)
  assert.equal(worn.geometry, packModel(true).geometry)
  assert.equal(loose.geometry, packModel(false).geometry)
  assert.equal(worn.material, loose.material)
  for (const pack of [worn, loose]) {
    assert.ok(pack.isMesh && !pack.children.length)
    const box = new T.Box3().setFromObject(pack, true)
    assert.ok(box.min.y > .1 && box.max.y < .62)
    assert.ok(box.max.z < .35 && box.max.z > .3)
    assert.ok(pack === worn ? box.min.z < -.13 : box.min.z > 0)
  }
})
