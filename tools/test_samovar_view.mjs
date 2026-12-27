import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Texture, Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { railwayClues } from '../src/railwayClues.js'
import { ticketTrays } from '../src/railwayLead.js'
import { stationPoint } from '../src/railwayPath.js'
import { samovarAt, samovarGlass, samovarStamp, samovarTap } from '../src/samovarPlan.js'
import { samovarView } from '../src/samovarView.js'
import { ticketHall } from '../src/ticketHall.js'
import { hallLevel } from '../src/ticketPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const here = { mode: 'walk', ...stationPoint(.91, .25), season: 3, railStage: 0, timeOfDay: 'daytime' }

test('only a nearby story walker needs the samovar and the meshes survive repeat visits', () => {
  const scene = new Scene(), show = samovarView(scene)
  const distant = { ...here, x: here.x + 35 }
  play('explore')
  show(here)
  play('tuesday')
  show({ mode: 'walk' })
  show(distant)
  show({ ...here, mode: 'map' })
  assert.equal(scene.children.length, 0)
  show(here)
  const [root] = scene.children
  assert.ok(root.visible && root.position.distanceTo(samovarAt) < .00001)
  assert.ok(root.children.length <= 8)
  show(distant)
  assert.ok(!root.visible)
  show(here)
  assert.equal(scene.children.length, 1)
  assert.ok(root.visible)
  play('explore')
  show(here)
  assert.ok(!root.visible)
})

test('the tap, tea glass and changing digits are in sight at the furnished ticket window', () => {
  const scene = new Scene(), show = samovarView(scene)
  const eye = new Vector3(here.x, hallLevel + 1.62, here.z)
  ticketHall(scene, () => new Texture())(eye, here)
  railwayClues(scene)(here, eye.y)
  const visible = o => !o || (o.visible && visible(o.parent))
  const hit = at => {
    const ray = new Raycaster(eye, new Vector3().subVectors(at, eye).normalize())
    return ray.intersectObject(scene).find(h => visible(h.object))?.object
  }
  for (const hot of [false, true]) {
    show({ ...here, samovarHot: hot })
    scene.updateMatrixWorld()
    const root = scene.getObjectByName('station samovar'), plate = root.getObjectByName('time plate')
    assert.ok(plate.getWorldPosition(new Vector3()).distanceTo(samovarStamp) < .00001)
    assert.equal(plate.material.color.getHex(), hot ? 0xaf3024 : 0x294a81)
    // Cast through the lower left of the second digit and middle of the fourth.
    // 05:59 has only the latter stroke, 06:01 has only the former.
    const ink = (x, y) => hit(plate.localToWorld(new Vector3(x, y, 0))) === plate
    assert.equal(ink(-19.78, -6.45), hot)
    assert.equal(ink(33.54, 0), !hot)
    assert.ok(hit(samovarTap)?.parent === root)
    assert.equal(hit(samovarGlass)?.name, 'tea glass')
    assert.ok(hit(ticketTrays[0])?.isInstancedMesh)
  }
})

test('a cold tap rattles, then heat lifts one sugar lump, melts the frost and starts the steam', () => {
  const scene = new Scene(), show = samovarView(scene)
  show(here)
  const key = scene.getObjectByName('tap handle'), sugar = scene.getObjectByName('sugar')
  const ring = scene.getObjectByName('thaw'), ice = ring.geometry
  const steam = scene.getObjectByName('samovar steam')
  const stream = scene.getObjectByName('trickle')
  assert.ok(!steam.visible && !stream.visible && ring.visible)
  const down = sugar.position.y
  show({ ...here, samovarRattle: .45 }, .15)
  assert.ok(key.rotation.y && !stream.visible)
  const hot = { ...here, samovarHot: true }
  show(hot, 1)
  assert.ok(steam.visible && ring.geometry !== ice && sugar.position.y > down + 20)
  const curl = steam.geometry.attributes.position.array.slice()
  show({ ...hot, samovarPour: .95 }, 2)
  assert.notDeepEqual(curl, steam.geometry.attributes.position.array)
  assert.ok(!stream.visible)
  show({ ...hot, samovarPour: .55 })
  assert.ok(key.rotation.y > 1 && stream.visible)
  assert.equal(stream.position.y, 32)
  assert.equal(stream.position.y + stream.scale.y, 148)
  show({ ...hot, samovarPour: .07 })
  assert.ok(stream.visible && stream.scale.y < 116)
  show(here)
  assert.ok(!steam.visible && !stream.visible && !key.rotation.y && ring.geometry === ice)
  assert.equal(sugar.position.y, down)
  show({ ...hot, season: 1 })
  assert.ok(!ring.visible)
})

test('reduced motion keeps the hot cues and open tap still', () => {
  const scene = new Scene(), show = samovarView(scene, true)
  const state = { ...here, samovarHot: true, samovarPour: .93 }
  show(state, 1)
  const [root] = scene.children
  const pose = () => root.children.map(m => [m.visible, ...m.position, m.rotation.y, m.scale.y, m.geometry.attributes.position.version])
  const initial = pose()
  assert.ok(root.getObjectByName('trickle').visible)
  assert.ok(root.getObjectByName('tap handle').rotation.y > 1)
  show({ ...state, samovarPour: .42 }, 1.51)
  assert.deepEqual(pose(), initial)
})
