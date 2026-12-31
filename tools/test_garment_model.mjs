import assert from 'node:assert/strict'
import test from 'node:test'
import { Color, Group, MeshLambertMaterial } from 'three'
import { installCanvas } from './pageParts.mjs'
import { bodyShape, boneNames, lookOf } from '../src/bodyShape.js'
import { canvasTrim } from '../src/fittingMaterials.js'
import { bottomIds, garments, summerTee, topIds } from '../src/garments.js'
import { dressSleeve, sleeveSample, wristShape } from '../src/handWool.js'
import { canvasColor, jacketColor } from '../src/partyPlayers.js'
import { sceneOutput } from '../src/sceneOutput.js'
import { sleeveView } from '../src/wave.js'
import { programKind } from '../src/warmUp.js'
import { trailWalker } from '../src/trailWalker.js'

installCanvas()

function palette({ attributes: { color } }) {
  const paint = new Color(), result = new Set()
  for (let i = 0; i < color.count; i++) result.add(paint.fromBufferAttribute(color, i).getHex())
  return result
}

test('tops and bottoms change independently on one skinned walker, including a borrowed hat', () => {
  const walker = trailWalker(true), pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, depth: 0, crouch: 0, hat: 'cap' }
  function wear(top, bottom, canvas = false) {
    walker.update({ ...pose, top, bottom, canvas }, .05, 1, null, true)
    walker.root.updateMatrixWorld(true)
    return walker.view.body.geometry
  }
  const initial = wear()
  for (const top of topIds) for (const bottom of bottomIds) {
    const geometry = wear(top, bottom), colours = palette(geometry)
    assert.ok(colours.has(garments[top].color) && colours.has(garments[bottom].color))
    assert.ok(colours.has(jacketColor(2)), 'the hat keeps its owner’s colour')
    assert.equal(geometry, wear(top, bottom))
    assert.ok(geometry.attributes.position.array.every(Number.isFinite))
    assert.ok(geometry.attributes.skinWeight.array.every(Number.isFinite))
    assert.ok(bodyShape(1, { top, bottom }).geometry.index.count / 3 < 7000)
  }
  const summer = palette(wear(summerTee.id))
  for (const dye of [summerTee.color, summerTee.stripe, summerTee.trim]) assert.ok(summer.has(dye))
  assert.ok(!palette(wear(summerTee.id, undefined, true)).has(summerTee.color))
  const covered = palette(wear('puffer', 'jeans', true))
  assert.ok(covered.has(canvasColor) && covered.has(garments.jeans.color) && covered.has(jacketColor(2)))
  assert.ok(!covered.has(garments.puffer.color))
  assert.ok(palette(wear('puffer', 'jeans')).has(garments.puffer.color))
  assert.equal(initial, wear('unknown', 'unknown'))
  assert.equal(initial, wear())
})

test('the preview keeps the chosen trousers when a canvas jacket covers the shop top', () => {
  const coat = { coat: canvasColor, bottom: 'jeans' }
  const shape = bodyShape(0, { ...coat, top: 'puffer' }).geometry
  assert.equal(shape, bodyShape(0, coat).geometry)
  const colours = palette(shape)
  assert.ok(colours.has(garments.jeans.color) && colours.has(canvasColor))
  assert.ok(!colours.has(garments.puffer.color))
})

test('canvas pockets follow the chest and both elbow patches bend with their own forearms', () => {
  const shape = bodyShape(0, { coat: canvasColor }).geometry
  const { color, position, skinIndex, skinWeight } = shape.attributes
  const tint = new Color(), leather = new Set(), trims = new Set(Object.values(canvasTrim))
  assert.ok(shape.index.count / 3 < 7000)
  for (let i = 0; i < color.count; i++) {
    const dye = tint.fromBufferAttribute(color, i).getHex()
    if (!trims.has(dye)) continue
    const joint = boneNames[skinIndex.getX(i)]
    assert.equal(skinWeight.getX(i), 1)
    if (dye === canvasTrim.leather) {
      leather.add(joint)
      const x = position.getX(i)
      assert.equal(joint, Math.abs(x) < .12 ? 'chest' : x < 0 ? 'foreL' : 'foreR')
    } else assert.equal(joint, 'chest')
  }
  assert.deepEqual(leather, new Set(['chest', 'foreL', 'foreR']))
  const plain = palette(bodyShape(0).geometry), canvas = palette(shape)
  for (const dye of trims) {
    assert.ok(canvas.has(dye))
    assert.ok(!plain.has(dye))
  }
})

test('the loading sample matches the textured sleeve used to reach for a poster', () => {
  const sample = sleeveSample()
  const { parts, jacket, dress } = sleeveView(new Group(), new Group(), 1.5, false)
  assert.equal(sample.geometry, wristShape())
  assert.equal(programKind(sample), programKind(parts[0]))
  assert.ok(sample.geometry.attributes.uv && parts[0].geometry.attributes.uv)
  const output = sceneOutput({})
  output.prepare(sample.material)
  output.prepare(jacket)
  assert.equal(jacket.type, sample.material.type)
  assert.equal(jacket.customProgramCacheKey(), sample.material.customProgramCacheKey())
  assert.ok(sample.material.map?.isDataTexture)
  for (const top of topIds) {
    dress(1, { top })
    assert.equal(jacket.map.channel, sample.material.map.channel)
    assert.equal(jacket.map.colorSpace, sample.material.map.colorSpace)
  }
  dress(1, { top: summerTee.id })
  assert.equal(jacket.map, null)
  assert.ok(sample.material.map)
})

test('close-up sleeves share knit patterns, with the canvas and original jacket available again', () => {
  const sleeve = new MeshLambertMaterial(), other = new MeshLambertMaterial()
  dressSleeve(sleeve, 1, { top: 'stripeKnit' })
  dressSleeve(other, 2, { top: 'stripeKnit' })
  assert.equal(sleeve.map, other.map)
  assert.ok(sleeve.map?.isDataTexture)
  assert.equal(sleeve.color.getHex(), garments.stripeKnit.color)
  dressSleeve(sleeve, 1, { top: 'puffer' })
  assert.notEqual(sleeve.map, other.map)
  dressSleeve(sleeve, 1, { top: summerTee.id })
  assert.equal(sleeve.map, null)
  assert.equal(sleeve.color.getHex(), lookOf(1).skin)
  dressSleeve(sleeve, 1, { top: summerTee.id, canvas: true })
  assert.equal(sleeve.map, null)
  assert.equal(sleeve.color.getHex(), canvasColor)
  dressSleeve(sleeve, 1, {})
  assert.equal(sleeve.color.getHex(), jacketColor(1))
})
