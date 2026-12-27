import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { depot, planCoordinates } from '../src/plazas.js'
import { railwayClues } from '../src/railwayClues.js'
import { sideSteps, stationPoint } from '../src/railwayPath.js'
import { holes, railwayTarget, ticketTrays } from '../src/railwayLead.js'
import { datum, deck, nameBoards, railLocal, railPoint } from '../src/stationPlan.js'
import { ticketHall } from '../src/ticketHall.js'
import { booths, entry, hallLevel } from '../src/ticketPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))
const inside = hallLevel + 1.77, outside = datum + deck + 1.77
const booth = (i, w = 0) => {
  const u = booths.left + (i + .5) * booths.width
  const x = depot.x + u * Math.cos(depot.angle) - w * Math.sin(depot.angle)
  const z = depot.z + u * Math.sin(depot.angle) + w * Math.cos(depot.angle)
  return { x, z, mode: 'walk' }
}
const platform = u => {
  const [x, z] = railPoint(u, 0)
  return { x, z, mode: 'walk' }
}
const point = (s, y) => new T.Vector3(s.x, y, s.z)
const rayTo = (eye, p) => new T.Raycaster(eye, new T.Vector3().copy(p).sub(eye).normalize())
function aimed(s, eye, stage, ray) {
  return railwayTarget(s, { neural: true, issued: true, railway: stage }, () => eye.y,
    at => ray.ray.direction.angleTo(point(at, at.y).sub(eye)))
}

test('the ticket, eyelets and punch follow personal progress and leave the luggage trays clear', () => {
  const scene = new T.Scene(), show = railwayClues(scene)
  const visible = () => scene.children.filter(m => m.visible && m.name !== 'station ticket plates')
  const s = booth(0), rail = platform(nameBoards[0])
  show(s, inside)
  show({ ...s, railStage: 0 }, inside + 4)
  show({ ...booth(0, -2), railStage: 0 }, inside)
  assert.equal(scene.children.length, 0)
  for (const railStage of [0, 1, 2, 3, 0]) {
    const player = railStage === 1 ? rail : s, eye = railStage === 1 ? outside : inside
    const walk = { ...player, railStage }
    show(walk, eye)
    if (railStage === 3) {
      assert.equal(visible().length, 0)
      continue
    }
    assert.equal(visible().length, 1)
    const [pair] = visible()
    assert.ok(pair.isInstancedMesh && pair.count === 2)
    assert.equal(!!pair.userData.lamplit, railStage !== 1)
    show({ ...walk, mode: 'map' }, eye)
    assert.equal(visible().length, 0)
    show({ ...walk, z: s.z + 220 }, eye)
    assert.equal(visible().length, 0)
    play('explore')
    show(walk, eye)
    assert.equal(visible().length, 0)
    play('tuesday')
    show(walk, eye)
    assert.deepEqual(visible(), [pair])
  }
  assert.equal(scene.children.length, 4)
})

test('the hall and stair plates follow only the local postmark, ticket and pending tag', () => {
  const scene = new T.Scene(), show = railwayClues(scene)
  const s = platform(sideSteps.u)
  const count = patch => {
    show({ ...s, ...patch }, outside)
    const plates = scene.getObjectByName('station ticket plates')
    return plates?.visible ? plates.count : 0
  }
  assert.equal(count({ railPrint: true }), 0)
  assert.equal(count({ railStage: 0, sharedJournal: true }), 0)
  assert.equal(count({ railStage: 0, railPrint: true }), 1)
  assert.equal(count({ railStage: 1 }), 3)
  assert.equal(count({ railStage: 2 }), 3)
  assert.equal(count({ railStage: 3, luggageTag: true }), 1)
  assert.equal(count({ railStage: 3 }), 0)
  assert.equal(count({ railStage: 2, mode: 'map' }), 0)
  assert.equal(count({ railStage: 1, x: 1188 }), 0)
  play('explore')
  assert.equal(count({ railStage: 1 }), 0)
})

test('the plates fit above the doorway and outside the stair opening, with the three punches legible both ways', () => {
  const scene = new T.Scene(), show = railwayClues(scene)
  show({ ...platform(sideSteps.u), railStage: 1 }, outside)
  const plates = scene.getObjectByName('station ticket plates')
  const proxy = new T.Mesh(plates.geometry, plates.material)
  for (let i = 0; i < 3; i++) {
    const pose = new T.Matrix4()
    plates.getMatrixAt(i, pose)
    proxy.matrixWorld.copy(pose)
    const centre = new T.Vector3().setFromMatrixPosition(pose)
    if (!i) {
      const door = stationPoint(entry.x, 5.999)
      assert.ok(centre.distanceTo(point(door, datum + 3.45)) < .0001)
      assert.ok(centre.y - .078 > hallLevel + entry.height)
    } else {
      const [u, w] = railLocal(centre.x, centre.z)
      assert.ok(Math.abs(w + 2.47) < .0001)
      assert.ok(Math.abs(u - sideSteps.u) - .362 > sideSteps.width / 2)
      assert.ok(Math.abs(centre.y + .078 - (datum + deck + 1.009)) < .033)
    }
    for (const side of [-1, 1]) for (let j = 0; j < 9; j++) {
      const at = z => new T.Vector3((j - 4) * .073 * side, .014, side * z).applyMatrix4(pose)
      const aim = rayTo(at(1), at(0))
      const [hit] = aim.intersectObject(proxy)
      const colour = new T.Color().fromBufferAttribute(proxy.geometry.attributes.color, hit.face.a)
      assert.equal(colour.getHex(), holes.includes(j) ? 0x253e52 : 0xffe8b9)
      assert.deepEqual(aim.intersectObject(plates), [])
    }
  }
})

test('each folded ticket and punch rests on the blanks, entirely in front of the glass', () => {
  const room = new T.Scene(), scene = new T.Scene(), show = railwayClues(scene)
  ticketHall(room, () => new T.Texture())
  room.updateMatrixWorld()
  for (const [i, tray] of ticketTrays.entries()) for (const railStage of [0, 2]) {
    const s = booth(i), eye = point(s, inside), u = booths.left + (i + .5) * booths.width
    show({ ...s, railStage }, inside)
    const pair = scene.children.find(m => m.visible), pose = new T.Matrix4(), p = new T.Vector3()
    pair.getMatrixAt(i, pose)
    const { position } = pair.geometry.attributes
    let low = Infinity
    for (let j = 0; j < position.count; j++) {
      p.fromBufferAttribute(position, j).applyMatrix4(pose)
      const [along, w] = planCoordinates(depot, p.x, p.z)
      assert.ok(Math.abs(u - along) < .148 && Math.abs(w - booths.front - .129) < .0655)
      low = Math.min(low, p.y)
    }
    const ray = rayTo(eye, point(tray, tray.y + .036))
    assert.equal(aimed(s, eye, railStage, ray).at, tray)
    const [art] = ray.intersectObject(pair), [counter] = ray.intersectObject(room)
    const [stack] = rayTo(eye, tray).intersectObject(room)
    assert.equal(art.instanceId, i)
    assert.ok(art.distance < counter.distance)
    assert.ok(Math.abs(stack.point.y - low) < .00001)
  }
})

test('three brass loops hang under the same letters, visible from either safe boarding spot', () => {
  const scene = new T.Scene(), show = railwayClues(scene)
  for (const [i, u] of nameBoards.entries()) {
    const s = platform(u), eye = point(s, outside)
    show({ ...s, railStage: 1 }, outside)
    const [pair] = scene.children
    const at = (column, h) => {
      const [x, z] = railPoint(u + (column - 4) * .38457, -2.396)
      return rayTo(eye, point({ x, z }, datum + deck + h))
    }
    for (let j = 0; j < 9; j++) {
      assert.equal(at(j, 2.6).intersectObject(pair).length, 0)
      assert.equal(at(j, 1.98).intersectObject(pair).length, 0)
      const ray = at(j, 1.897)
      const [rim] = ray.intersectObject(pair)
      if (holes.includes(j)) {
        assert.equal(rim.instanceId, i)
        assert.equal(aimed(s, eye, 1, ray).at.y, datum + deck + 2.6)
      } else assert.equal(rim, undefined)
    }
  }
})

test('the cutouts in the card match the three raised keys on the punch', () => {
  const scene = new T.Scene(), show = railwayClues(scene)
  for (const railStage of [0, 2]) {
    show({ ...booth(0), railStage }, inside)
    const pair = scene.children.find(m => m.visible), pose = new T.Matrix4()
    pair.getMatrixAt(0, pose)
    const face = new T.Matrix4().makeRotationX(-.51).setPosition(0, railStage ? .011 : 0, .044)
    pose.multiply(face)
    for (let j = 0; j < 9; j++) {
      const p = z => new T.Vector3((j - 4) * .028, .056, z).applyMatrix4(pose)
      const [hit] = rayTo(p(.2), p(0)).intersectObject(pair)
      if (!holes.includes(j)) assert.ok(Math.abs(hit.distance - .199) < .00001)
      else if (railStage === 0) assert.ok(hit.distance > .21)
      else assert.ok(hit.distance < .196)
    }
  }
})
