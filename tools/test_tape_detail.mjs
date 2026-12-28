import test from 'node:test'
import assert from 'node:assert/strict'
import { Scene } from 'three'
import { measure } from './measure_things.mjs'
import { cassetteModel, deckModel, innards, syncDecks } from '../src/tapeModel.js'
import { cassettes, fresh, home, side, swapping } from '../src/tapePlan.js'
import { tapeView } from '../src/tapeView.js'

test('the prepared player keeps its glass hidden until a visit and follows the regular range checks', () => {
  const scene = new Scene(), update = tapeView(scene), state = { deck: fresh() }
  const player = update.prepare()
  assert.equal(player.visible, false)
  let glass = 0
  player.traverse(o => {
    if (!o.isMesh || !o.material.transparent) return
    assert.ok(o.material.userData.late && !o.castShadow)
    glass++
  })
  assert.ok(glass)
  update(state, home, 0)
  assert.ok(player.visible)
  update(state, null, 1)
  assert.ok(!player.visible)
  update(state, home, 2)
  assert.ok(player.visible)
  assert.deepEqual(scene.children, [player])
})

test('the player and loose tapes keep their footprint and share one printed sheet', () => {
  assert.deepEqual(measure('magnitofon'), [81, 193, 309])
  const { group } = deckModel()
  let meshes = 0, triangles = 0
  group.traverseVisible(o => {
    if (!o.isMesh) return
    meshes++
    triangles += (o.geometry.index ?? o.geometry.attributes.position).count / 3
  })
  assert.ok(meshes <= 8 && triangles <= 5134)
  for (const [i, tape] of cassettes.entries()) {
    const model = cassetteModel(i)
    assert.deepEqual(measure(tape.id), [11, 64, 100])
    assert.equal(model.geometry, cassetteModel(i).geometry)
    assert.equal(model.material, group.children[0].material)
    assert.ok(model.geometry.attributes.uv.array.every(v => v >= 0 && v <= 1))
  }
})

test('the mechanical counter carries between digits and the two reels trade speeds', () => {
  const { group } = deckModel(), [body, , door] = group.children
  const [left, right] = door.children.filter(o => o.position.x)
  const { uv } = body.geometry.attributes
  assert.equal(uv, deckModel().group.children[0].geometry.attributes.uv)
  const state = { ...fresh(), on: true }
  const show = t => syncDecks({ ...state, at: t }, t)
  show(0)
  show(0.08)
  assert.ok(right.rotation.z > left.rotation.z && left.rotation.z > 0)
  for (const [start, places] of [[0, 1], [9, 2], [99, 3]]) {
    show(start)
    const before = uv.array.slice()
    show(start + 1)
    assert.equal(uv.array.filter((v, i) => v !== before[i]).length, 6 * places)
  }
  show(side - 1)
  const l = left.rotation.z, r = right.rotation.z
  show(side - 0.92)
  assert.ok(left.rotation.z - l > right.rotation.z - r)
  const paused = [left.rotation.z, right.rotation.z, uv.version]
  syncDecks({ ...state, on: false, at: side - 0.92 }, side)
  assert.deepEqual([left.rotation.z, right.rotation.z, uv.version], paused)
})

test('play travels with the finger before the lamp comes on', () => {
  const state = { ...fresh(), on: true, old: 0, tape: 1 }
  const during = t => innards({ ...state, swap: swapping - t })
  assert.equal(during(1.2).inside, null)
  assert.equal(during(2.4).travel, 0)
  assert.ok(Math.abs(during(2.54).travel - .5) < 1e-6 && !during(2.54).down)
  assert.ok(during(2.6).travel === 1 && during(2.6).down && !during(2.6).runs)
})
