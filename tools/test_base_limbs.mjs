import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { boneNames, lookOf } from '../src/bodyShape.js'
import { carryView } from '../src/carryHand.js'
import { petModel } from '../src/catModel.js'
import { climbView } from '../src/climbView.js'
import { baseColors, baseLayers, summerTee, trainers } from '../src/garments.js'
import { gripView } from '../src/gripView.js'
import { trimColor, wool, woolColor } from '../src/handWool.js'
import { jacketColor } from '../src/partyPlayers.js'
import { pointView } from '../src/pointView.js'
import { trailWalker, walkerClothes } from '../src/trailWalker.js'
import { waveView } from '../src/wave.js'
import { wristView } from '../src/wristView.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const still = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, depth: 0, crouch: 0 }
const bare = { socks: true, bareHands: true }
const wave = { lift: 1, swing: .2 }
function visible(root) {
  const parts = []
  root.traverseVisible(o => { if (o.isMesh) parts.push(o) })
  return parts
}
const grips = root => visible(root).filter(o => o.geometry.userData.pose)
const colour = mesh => mesh.material.color.getHex()

test('boots and gloves change independently, with socks on the ground at both ends of each foot', () => {
  for (const own of [true, false]) {
    const walker = trailWalker(true, own), slot = own ? 2 : 1, skin = lookOf(slot).skin
    const show = state => {
      const outfit = { ...baseLayers, ...state }
      walker.update({ ...still, ...(own ? walkerClothes(outfit, slot) : outfit) }, .02, slot, null, true)
      walker.root.updateMatrixWorld(true)
      return walker.view.body.geometry
    }
    const equipped = show({}), socks = show({ socks: true }), both = show(bare), hands = show({ bareHands: true })
    assert.equal(new Set([equipped, socks, both, hands]).size, 4)
    assert.equal(equipped, show({ socks: false, bareHands: false }))
    assert.equal(both, show(bare))
    const { position, color, skinIndex } = both.attributes, dye = new T.Color(), point = new T.Vector3()
    const contacts = new Set(), palms = new Set()
    for (let i = 0; i < position.count; i++) {
      const joint = boneNames[skinIndex.getX(i)], paint = dye.fromBufferAttribute(color, i).getHex()
      assert.ok(![woolColor, trimColor, 0x6a4a35, 0x2a2522].includes(paint))
      if (joint.startsWith('hand')) {
        assert.equal(paint, skin)
        palms.add(joint)
      }
      if (joint.startsWith('toe') || joint.startsWith('foot')) {
        assert.equal(paint, baseColors.socks)
        const { y } = walker.view.body.getVertexPosition(i, point)
        assert.ok(y > -1e-6)
        if (y < 1e-6) contacts.add(joint)
      }
    }
    assert.deepEqual(contacts, new Set(['footL', 'footR', 'toeL', 'toeR']))
    assert.deepEqual(palms, new Set(['handL', 'handR']))
  }
})

test('trainers can be swapped for boots while the T-shirt leaves both forearms bare', () => {
  for (const own of [true, false]) {
    const walker = trailWalker(true, own), slot = own ? 0 : 3
    const show = shoes => {
      const outfit = { top: summerTee.id, bareHands: true, shoes }
      walker.update({ ...still, ...(own ? walkerClothes(outfit, slot) : outfit) }, .02, slot, null, true)
      return walker.view.body.geometry
    }
    const summer = show(trainers.id), paint = new T.Color()
    const { color, skinIndex } = summer.attributes, footwear = new Set(), arms = new Set()
    for (let i = 0; i < color.count; i++) {
      const joint = boneNames[skinIndex.getX(i)], dye = paint.fromBufferAttribute(color, i).getHex()
      if (/^(foot|toe)/.test(joint)) footwear.add(dye)
      if (joint.startsWith('fore')) arms.add(dye)
    }
    assert.deepEqual(footwear, new Set([trainers.color, trainers.sole]))
    assert.deepEqual(arms, new Set([lookOf(slot).skin]))
    assert.notEqual(show(), summer)
    assert.equal(show(trainers.id), summer)
  }
})

test('each walker keeps their own skin on new and previously fitted grips', () => {
  const walker = trailWalker(), friend = trailWalker()
  function show(who, slot, state, gesture) {
    who.update({ ...still, ...state }, .05, slot, null, true, gesture)
    return grips(who.root)
  }
  const [other] = show(friend, 2, {}, wave)
  const [palm] = show(walker, 3, bare, wave)
  assert.equal(palm.geometry, other.geometry)
  assert.equal(colour(palm), lookOf(3).skin)
  assert.equal(other.material, wool)
  const phone = show(walker, 3, { ...bare, busy: 'phone' })
  assert.deepEqual(phone.map(colour), [lookOf(3).skin, lookOf(3).skin])
  assert.equal(colour(show(walker, 1, bare, wave)[0]), lookOf(1).skin)
  assert.equal(show(walker, 1, {}, wave)[0].material, wool)
  assert.ok(phone.every(hand => hand.material === wool))
})

test('the close-up palm and both hands holding a packet lose their cuffs and recover the same grips', () => {
  const camera = new T.PerspectiveCamera(64, 1.5, .02, 50), greet = waveView(camera)
  const draw = carryView(camera, new T.Mesh())
  function show(slot, state, holding) {
    greet(holding ? null : { ...wave, slot }, state)
    draw({ food: 'mishka', foodLeft: 5, mealAge: .3, fling: Infinity, eating: 1, ...state },
      { lift: 1, release: 9 }, holding, slot, false)
    const hands = grips(camera), colours = visible(camera).map(colour)
    assert.equal(hands.length, holding ? 2 : 1)
    assert.ok(hands.every(hand => colour(hand) === (state.bareHands ? lookOf(slot).skin : woolColor)))
    assert.equal(colours.includes(trimColor), !state.bareHands)
    assert.equal(colours.includes(woolColor), !state.bareHands)
    return hands
  }
  const summer = { top: summerTee.id, bareHands: true }
  for (const holding of [true, false]) {
    show(1, summer, holding)
    const arms = visible(camera).filter(o => o.geometry.parameters?.radiusTop === .057)
    assert.ok(arms.length && arms.every(o => colour(o) === lookOf(1).skin && o.scale.x < 1))
  }
  show(1, bare, false)
  const [grip] = show(1, bare, true)
  assert.equal(show(1, {}, true)[0], grip)
  assert.equal(show(3, bare, true)[0], grip)
  show(3, {}, false)
  assert.equal(wool.color.getHex(), woolColor)
})

test('pointing, checking a watch and hanging from a bar switch both the hand and the wrist', () => {
  const camera = new T.PerspectiveCamera(), scene = new T.Scene()
  const aim = pointView(scene, camera), watch = wristView(camera), hang = gripView(scene, camera)
  for (const state of [bare, {}]) {
    aim.draw([], 1, 720, { x: 0, y: 0, z: -1, lift: 1 }, 1, state)
    watch({ lift: 1, wrist: 'empty' }, 1, state)
    hang({ ...still, y: 2, lift: .4 }, 1, state)
    const dye = state.bareHands ? lookOf(1).skin : woolColor
    for (const root of [scene, camera]) {
      assert.deepEqual(grips(root).map(colour), [dye, dye])
      const colours = visible(root).map(colour)
      assert.equal(colours.filter(c => c === dye).length, 4)
      assert.equal(colours.includes(trimColor), !state.bareHands)
    }
  }
})

test('climbing bare-handed keeps gloves, laces and boot soles off the holds', () => {
  const scene = new T.Scene(), climb = climbView(scene), camera = new T.PerspectiveCamera()
  camera.position.set(0, 1.7, .48)
  const wall = { nx: 0, nz: 1, limbs: [true, false].flatMap(hand => [-1, 1].map(side => ({
    hand, side, t: 1, x: .22 * side, y: hand ? 1.8 : .4, z: 0, fx: 0, fy: 0, fz: 0,
    ax: 0, ay: 0, az: 1, bx: 0, by: 0, bz: 1,
  }))) }
  for (const hold of ['edge', 'rope', 'rock']) {
    for (const limb of wall.limbs) Object.assign(limb, { cord: hold === 'rope', bare: hold === 'rock' })
    climb(wall, null, camera, 2, null, null, null, bare)
    const colours = visible(scene).map(colour)
    assert.equal(colours.filter(c => c === baseColors.socks).length, 2)
    assert.ok(colours.includes(lookOf(2).skin))
    for (const dye of [woolColor, trimColor, 0x523e32, 0x18242e, 0xb79c79]) assert.ok(!colours.includes(dye))
  }
  climb(wall, null, camera, 2, null, null, null, { top: summerTee.id, shoes: trainers.id, bareHands: true })
  const summer = visible(scene).map(colour)
  for (const dye of [summerTee.color, trainers.color, trainers.sole, lookOf(2).skin]) assert.ok(summer.includes(dye))
  climb(wall, null, camera, 2)
  assert.ok(visible(scene).map(colour).includes(0x523e32))
  assert.ok(!visible(scene).map(colour).includes(baseColors.socks))
})

test('the hand petting a cat follows the player even when it shares the same pose', () => {
  const root = new T.Group(), pet = petModel(root, new T.MeshLambertMaterial(), new T.MeshBasicMaterial())
  for (const slot of [2, 0]) {
    pet(1, 0, .1, 0, null, 0, slot, bare)
    const hand = visible(root).find(o => o.geometry.userData.fingers)
    const { color } = hand.geometry.attributes, tint = new T.Color()
    const paints = new Set(Array.from({ length: color.count }, (_, i) => tint.fromBufferAttribute(color, i).getHex()))
    assert.deepEqual(paints, new Set([jacketColor(slot), lookOf(slot).skin]))
  }
})
