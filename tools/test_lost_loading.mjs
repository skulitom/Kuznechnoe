import './measure_things.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { atOnce } from '../src/frameBudget.js'
import { play } from '../src/gameMode.js'
import { lostView } from '../src/lostModel.js'
import { lost } from '../src/lostPlan.js'
import { rareSpots } from '../src/rarePlan.js'
import { tapeSpots } from '../src/tapeSpots.js'
import { surfacesOf } from '../src/warmUp.js'

for (const mode of ['explore', 'tuesday']) test(mode + ' prepares fixed finds once, unseen until a player comes near', () => {
  play(mode)
  const spots = [...lost, ...rareSpots(1), ...tapeSpots].map(spot => ({ ...spot, y: 1 }))
  const wanted = spots.filter(spot => !spot.story || mode === 'tuesday')
  const scene = new Scene(), show = lostView(scene)
  const steps = show.prepare(spots)
  assert.equal(steps.next().done, false)
  assert.equal(scene.children.length, 1)
  const models = atOnce(steps)
  assert.equal(models.length, wanted.length)
  assert.ok(models.every(object => !object.visible && object.parent === scene))
  const shapes = surfacesOf(models)
  assert.ok(shapes.length >= models.length)
  const tape = spots.at(-2), model = models[wanted.indexOf(tape)]
  const draw = (metres, gone) => show(spots, { x: tape.x + metres, z: tape.z }, () => gone, 0)
  draw(61, false)
  assert.equal(model.visible, false)
  draw(59, false)
  assert.ok(model.visible)
  draw(0, true)
  assert.equal(model.visible, false)
  assert.equal(scene.children.length, wanted.length)
  assert.ok(surfacesOf(scene.children).every(mesh => shapes.includes(mesh)))
})
