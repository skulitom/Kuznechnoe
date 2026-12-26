import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cats, neighbourhoodCats, visitors } from '../src/cats.js'
import { pawPrints } from '../src/pawPrints.js'
import { hiders } from '../src/hiders.js'
import { offPath } from '../src/sharedCats.js'
import { dice } from '../src/synth.js'

const home = cats[0], ground = () => 10, dt = 1 / 60
function street(snowDepth) {
  const scene = new T.Scene(), life = neighbourhoodCats(scene, ground, undefined, dice(5))
  life.explore({ snowDepth })
  const s = { mode: 'walk', season: 3, x: home.x, z: home.z + 1.2, yaw: 0, pitch: .65 }
  return { scene, life, s }
}

test('the cat, petting view and a friend’s hand all meet above the same drift', () => {
  const depth = x => .58 + .1 * (x - home.x)
  depth.surface = x => 10.01 + depth(x)
  const { scene, life, s } = street(depth)
  const bed = cats.length + visitors.length, room = life.at(bed), perch = life.at(bed + 1)
  life.step(s, dt)
  assert.ok(life.pet(s, ground))
  for (let i = 0; i < 60; i++) life.step(s, dt)
  const camera = new T.Vector3(s.x, 12, s.z), view = new T.Vector3()
  life.draw(s, 1, camera, view, 60, true, 1.5)
  const body = scene.children.find(o => o.visible && o.position.x === home.x)
  const y = body.position.y
  assert.ok(y > 10.54 && y < 10.59)
  assert.ok(new T.Vector3(0, 1, 0).applyQuaternion(body.quaternion).x < -.08)
  assert.equal(life.status(s, ground).y, y)
  assert.equal(life.at(0).y, y + .36)
  assert.equal(view.y, y + .303)
  assert.equal(camera.y, y + .695)
  assert.deepEqual(life.at(bed), room)
  assert.deepEqual(life.at(bed + 1), perch)
})

test('the fireside cat sits above a buried log and returns to it at the thaw', () => {
  const depth = () => .58
  depth.surface = () => 10.58
  const { life, s } = street(depth)
  const i = hiders.findIndex(c => c.name === 'Ugolyok')
  const slot = cats.length + visitors.length + 1 + i
  const perch = life.at(slot)
  Object.assign(s, { x: perch.x, z: perch.z + .8, bob: 0, snowDepth: .58, snowLift: .23 })
  s.pitch = Math.atan2(1.77 + s.snowLift - .547 - .22, .8)
  life.step(s, dt)
  assert.ok(Math.abs(life.at(slot).y - (10.58 - .033 + .36)) < .001)
  assert.equal(life.action(s, ground)?.name, 'Ugolyok')
  Object.assign(s, { season: 0, snowDepth: 0, snowLift: 0 })
  life.step(s, dt)
  assert.deepEqual(life.at(slot), perch)
})

test('the guest’s cat crosses the snow edge without snapping and still leaves a paw trail', () => {
  const { life, s } = street(x => x > home.x + .5 ? .56 : 0)
  s.z = home.z + 5
  const trail = pawPrints(s, { snowGround: ground, surface: ground }, 180)
  const away = [0, 0, 1, 0, 18, 400, 1, 0, 0, offPath + Math.round(10 * (home.x + 4)), offPath + Math.round(10 * home.z)]
  life.step(s, dt, [], false)
  let high = false
  for (let i = 0; i < 7 / dt; i++) {
    const old = life.at(0)
    if (i % 12 === 0) life.hear([away], s)
    life.step(s, dt, [], false)
    const at = life.at(0)
    assert.ok(Math.abs(at.y - old.y) < .05)
    high ||= at.y > 10.84
    trail.step(dt, life.roaming)
  }
  assert.ok(high)
  assert.ok(trail.prints.some(p => p.x > home.x + 1))
  life.explore({ places: { low: () => ({ floor: 10 }) } })
  for (let i = 0; i < 60; i++) life.step(s, dt, [], false)
  assert.equal(life.at(0).y, life.roaming[0].y + .36)
})

test('cleared paths, the carton and thawed ground keep their own height', () => {
  let depth = .06
  const { life, s } = street(() => depth)
  const step = () => life.step(s, dt, [], false)
  step()
  const bare = life.at(0).y
  assert.equal(bare, 10 + home.lift + .36)
  depth = .51
  life.explore({ places: { carton: home, low: () => null } })
  step()
  assert.equal(life.at(0).y, bare)
  life.explore({ places: null })
  for (let i = 0; i < 30; i++) step()
  assert.ok(life.at(0).y > bare + .35)
  s.season = 1
  step()
  assert.equal(life.at(0).y, bare)
})
