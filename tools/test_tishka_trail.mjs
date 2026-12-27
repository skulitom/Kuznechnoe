import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { pitch, stairBlocked, stairFloor, stairPoint } from '../src/stairPlan.js'
import { stairwell } from '../src/stairwell.js'
import { tishkaClues, tishkaTarget } from '../src/tishkaPlan.js'
import { tishkaTrail } from '../src/tishkaTrail.js'
import { eyeHeight } from '../src/walk.js'

function lookingAt(clue, u, w) {
  const [x, z] = stairPoint(u, w), s = { x, z, stairStep: clue.step, bob: 0 }
  const y = stairFloor(x, z, clue.step)
  const dx = clue.x - x, dz = clue.z - z, dy = clue.y - y - eyeHeight(s)
  return { ...s, y, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(-dy, Math.hypot(dx, dz)) }
}

test('each clue is visible from a walkable spot, in front of the actual porch, stairs and fittings', () => {
  const scene = new T.Scene(), trail = new T.Group()
  stairwell(scene, () => new T.Texture())
  scene.add(trail)
  const update = tishkaTrail(trail)
  scene.updateMatrixWorld(true)
  const spots = { prints: [.42, 1.87], thread: [.83, -5.43], spool: [-.74, -1.15] }
  for (const clue of tishkaClues) {
    const s = lookingAt(clue, ...spots[clue.id])
    assert.equal(stairBlocked(s.x, s.z, s), false)
    assert.equal(tishkaTarget(s, s.y), clue)
    assert.equal(tishkaTarget({ ...s, pitch: 0, yaw: s.yaw + Math.PI }, s.y), undefined)
    assert.equal(tishkaTarget(s, s.y + pitch), undefined)

    const eye = new T.Vector3(s.x, s.y + eyeHeight(s), s.z)
    const direction = new T.Vector3(clue.x, clue.y, clue.z).sub(eye)
    const ray = new T.Raycaster(eye, direction.normalize(), 0, 3)
    update(s)
    const [hit] = ray.intersectObject(scene)
    assert.ok(hit && trail.getObjectById(hit.object.id), clue.id)
    assert.ok(hit.point.distanceTo(clue) < .1, clue.id)
    update(s, false)
    let showing = false
    trail.traverseVisible(o => { if (o.isMesh) showing = true })
    assert.equal(showing, false)
  }
})

test('the front door separates indoor and outdoor prompts', () => {
  const [prints] = tishkaClues
  const fromInside = lookingAt(prints, .72, -.61)
  assert.equal(tishkaTarget(fromInside, fromInside.y), undefined)
})
