import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { eastGrade } from '../src/eastRidge.js'
import { footing } from '../src/footing.js'
import { cutExcavation } from '../src/forestPlan.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/paving.js'
import { openGround } from '../src/outskirts.js'
import { strandPlay } from '../src/strandPlay.js'
import { wireId } from '../src/strandTools.js'
import { surveyBoxView } from '../src/surveyBox.js'
import { surveyBlocks, surveyPoint, surveyTurn } from '../src/surveyPlan.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), raw = readHeights()
cutExcavation(raw)
eastGrade(raw, town)
const H = sampler(raw), lookout = { x: 953, z: -1519, mode: 'walk' }
const { x, y, z } = surveyPoint
const front = new T.Vector3(Math.sin(surveyTurn), 0, Math.cos(surveyTurn))

test('the cabinet stands on open quarry ground with space to reach the switch', () => {
  play('tuesday')
  assert.ok(openGround(x, z) && openGround(lookout.x, lookout.z))
  assert.equal(footing(town)({ x, z, season: 1 }), 'gravel')
  assert.ok(Math.abs(y - H(x, z) - 1.39) < .02)
  const inside = () => surveyBlocks(x - .49 * front.x, z - .49 * front.z)
  assert.ok(inside())
  assert.ok(!surveyBlocks(x + .5 * front.x, z + .5 * front.z))
  play('explore')
  assert.ok(!inside())
})

test('a wire shot from the lookout and a walk down to reset it by hand', () => {
  const s = { ...lookout, season: 1, yaw: surveyTurn, jump: 0, bob: 0, crouch: 0, pitch: 0, fling: Infinity }
  play('tuesday')
  const player = walker(town, s, false, H, H)
  player.reset()
  player.step(.05, 0, 0, false)
  const eye = () => player.surface(s.x, s.z) + s.jump + eyeHeight(s)
  const facts = []
  const game = strandPlay({ s, player, eye, learned: id => facts.push(id), friends: () => ({ others: [], moved() {} }), sound() {} })
  const distance = () => Math.hypot(s.x - x, s.z - z)
  s.pitch = Math.atan2(eye() - y, distance())
  assert.equal(game.target(), undefined)
  s.food = wireId
  play('explore')
  assert.equal(game.target(), undefined)
  play('tuesday')
  assert.ok(game.fire(surveyPoint))
  assert.ok(!s.surveyOn)
  for (let i = 0; i < 25; i++) game.step(.05)
  assert.ok(s.surveyOn)
  assert.deepEqual(facts.splice(0), ['wire-survey'])
  s.food = undefined
  for (let i = 0; i < 120 && distance() > 1.2; i++) player.step(.035, 0, -1, false)
  assert.ok(distance() <= 1.2 && !surveyBlocks(s.x, s.z))
  s.pitch = Math.atan2(eye() - y, distance())
  assert.ok(game.fire(surveyPoint))
  assert.equal(s.surveyOn, false)
  assert.deepEqual(facts, [], 'turning it off by hand teaches no wire use')
})

test('a pulse lifts the samples, a held switch keeps them up and the porcelain aligns with the target', () => {
  const scene = new T.Scene(), s = { ...lookout }
  const draw = surveyBoxView(scene, H, () => {}, false)
  play('explore')
  draw(s, 0)
  play('tuesday')
  draw({ ...s, x: 0 }, 0)
  assert.equal(scene.children.length, 0)
  draw(s, 0)
  scene.updateMatrixWorld()
  const contact = new T.Vector3(x, y, z)
  const ray = new T.Raycaster(contact.clone().add(front), front.clone().negate())
  assert.ok(ray.intersectObject(scene)[0].point.distanceTo(contact) < .01)
  const legs = scene.getObjectByProperty('isInstancedMesh', true)
  assert.equal(legs.count, 12)
  const upright = () => legs.instanceMatrix.array[5]
  assert.ok(upright() < .001)
  s.quarryPulse = true
  draw(s, .1)
  assert.ok(upright() > 0 && upright() < 1)
  for (let i = 2; i <= 6; i++) draw(s, i / 10)
  assert.equal(upright(), 1)
  s.surveyOn = true
  s.quarryPulse = false
  draw(s, .7)
  assert.equal(upright(), 1)
  s.surveyOn = false
  for (let i = 8; i <= 14; i++) draw(s, i / 10)
  assert.ok(upright() < .001)
  draw({ ...s, mode: 'map' }, 2)
  assert.equal(scene.children[0].visible, false)
})

test('reduced motion skips the lift and holds the dial still', () => {
  play('tuesday')
  const scene = new T.Scene(), draw = surveyBoxView(scene, H, () => {}, true)
  draw(lookout, 0)
  const s = { ...lookout, surveyOn: true }
  draw(s, .01)
  assert.equal(scene.getObjectByProperty('isInstancedMesh', true).instanceMatrix.array[5], 1)
  const angles = () => scene.children[0].children.map(m => m.rotation.z)
  const still = angles()
  draw(s, 2)
  assert.deepEqual(angles(), still)
})
