import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { luggageTagView } from '../src/luggageTag.js'
import { depot, planCoordinates } from '../src/plazas.js'
import { railwayTarget, ticketTrays } from '../src/railwayLead.js'
import { ticketHall } from '../src/ticketHall.js'
import { booths, hallLevel, ticketBlocked } from '../src/ticketPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const eye = hallLevel + 1.77
function at(u, w = 0) {
  const x = depot.x + u * Math.cos(depot.angle) - w * Math.sin(depot.angle)
  const z = depot.z + u * Math.sin(depot.angle) + w * Math.cos(depot.angle)
  return { x, z, mode: 'walk', luggageTag: true, claimMark: 'fish' }
}

test('checks appear together near the counter and leave both trays on collection', () => {
  const scene = new T.Scene(), show = luggageTagView(scene), s = at(1.5)
  for (const walker of [at(-4), at(1, -2), at(4, 5), { ...s, mode: 'map' }, { ...s, luggageTag: false }])
    show(walker, eye)
  show(s, eye + 4)
  play('explore')
  show(s, eye)
  assert.equal(scene.children.length, 0)
  play('tuesday')
  show(s, eye)
  const [tags] = scene.children
  assert.ok(tags.isInstancedMesh && tags.count === 2 && tags.visible)
  for (const walker of [at(-4), { ...s, luggageTag: false }, { ...s, mode: 'map' }]) {
    show(walker, eye)
    assert.ok(!tags.visible)
    show(s, eye)
    assert.ok(tags.visible)
  }
  play('explore')
  show(s, eye)
  assert.ok(!tags.visible)
  assert.equal(scene.children.length, 1)
})

test('each check rests on its paper ticket, clear of the glass and visible from the hall', () => {
  const room = new T.Scene(), scene = new T.Scene(), show = luggageTagView(scene)
  ticketHall(room, () => new T.Texture())
  room.updateMatrixWorld()
  for (const [i, tray] of ticketTrays.entries()) {
    const u = booths.left + (i + .5) * booths.width, walker = at(u)
    assert.ok(!ticketBlocked(walker.x, walker.z, walker))
    show(walker, eye)
    const [pair] = scene.children, matrix = new T.Matrix4(), p = new T.Vector3(), bounds = new T.Box3()
    pair.getMatrixAt(i, matrix)
    const { position } = pair.geometry.attributes
    for (let n = 0; n < position.count; n++) {
      p.fromBufferAttribute(position, n).applyMatrix4(matrix)
      const [along, w] = planCoordinates(depot, p.x, p.z)
      assert.ok(Math.abs(along - u) < .148 && Math.abs(w - booths.front - .129) < .0655)
      bounds.expandByPoint(p)
    }
    const origin = new T.Vector3(walker.x, eye, walker.z)
    const ray = new T.Raycaster(origin, new T.Vector3().copy(tray).sub(origin).normalize())
    const action = railwayTarget(walker, { neural: true, issued: true, railway: 3, matched: true }, () => eye,
      point => ray.ray.direction.angleTo(new T.Vector3().copy(point).sub(origin)))
    assert.equal(action.at, tray)
    const [metal] = ray.intersectObject(pair), [paper] = ray.intersectObject(room)
    assert.equal(metal.instanceId, i)
    assert.ok(metal.distance < paper.distance)
    assert.ok(Math.abs(bounds.min.y - paper.point.y) < .00001 && bounds.max.y < tray.y)
    const hole = at(u, booths.front + .13 - .035)
    const through = new T.Raycaster(new T.Vector3(hole.x, eye, hole.z), new T.Vector3(0, -1, 0))
    assert.equal(through.intersectObject(pair).length, 0)
    assert.ok(Math.abs(through.intersectObject(room)[0].point.y - bounds.min.y) < .00001)
  }
})

test('the player’s carbon drawing changes with their save, old checks have no stray ink', () => {
  const scene = new T.Scene(), show = luggageTagView(scene)
  const shapes = new Set()
  for (const claimMark of ['fish', undefined, 'pine', 'constructor', 'moon']) {
    show({ ...at(1.5), claimMark }, eye)
    const { color, position } = scene.children[0].geometry.attributes
    const blue = new T.Color(0x243763), points = new T.Box3(), p = new T.Vector3()
    for (let i = 0; i < color.count; i++) {
      if (new T.Color().fromBufferAttribute(color, i).getHex() === blue.getHex())
        points.expandByPoint(p.fromBufferAttribute(position, i))
    }
    if (!claimMark || claimMark === 'constructor') assert.ok(points.isEmpty())
    else {
      assert.ok(points.min.y > .0038)
      shapes.add(points.max.x)
    }
  }
  assert.equal(shapes.size, 3)
  assert.equal(scene.children.length, 1)
})
