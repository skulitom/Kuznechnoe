import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { openings } from '../src/bins.js'
import { binKey, collectionStop } from '../src/collection.js'
import { neighbourhoodCats } from '../src/cats.js'
import { foragePlay, foragePosition } from '../src/forage.js'
import { play } from '../src/gameMode.js'
import { newOpenings, oldSet } from '../src/litterPlan.js'
import { lostPlay } from '../src/lostPlan.js'
import { mapperId, mapperSpot } from '../src/mapperPlan.js'
import { choose, sameOffer, tappedOffer } from '../src/offers.js'
import { partField, partSpots } from '../src/partField.js'
import { partGeometry } from '../src/partModel.js'
import { pocket } from '../src/pocket.js'
import { shiftAt, shiftTarget } from '../src/shiftReader.js'
import { shiftReaderView } from '../src/shiftReaderModel.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { dice } from '../src/synth.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), { H } = walkingTerrain(readHeights(), town)
const at = shiftAt(H), point = new T.Vector3().copy(at)
const position = { x: 1190, z: 113.816, mode: 'walk', neural: true, season: 1, jump: 0, bob: 0, crouch: 0, pitch: 0, yaw: 0 }
play('tuesday')
const board = partSpots().find(p => p.foot?.[0] === oldSet.x)

test('either approach to the TV leaves the plate, the board and the map separately within reach', () => {
  play('tuesday')
  const s = { ...position }, player = walker(town, s, false, H, H)
  const bag = pocket(undefined, null, null)
  const finds = lostPlay({ s, player, bag, ground: H })
  assert.ok(finds.gone(mapperId, mapperSpot))
  assert.ok(collectToken(bag) && bag.installChip())
  assert.ok(!finds.gone(mapperId, mapperSpot))
  const pets = neighbourhoodCats(new T.Scene(), H, undefined, dice(3), dice(12))
  const parts = foragePlay({ s, player, plants: [], more: partField(H) })
  const direction = new T.Vector3(), eye = new T.Vector3()
  const off = p => direction.angleTo(new T.Vector3().copy(p).sub(eye))
  const aim = p => {
    direction.copy(p).sub(eye)
    s.pitch = Math.atan2(-direction.y, Math.hypot(direction.x, direction.z))
    s.yaw = Math.atan2(-direction.x, -direction.z)
    return choose([
      () => shiftTarget(s, H, off),
      () => {
        const cat = pets.action(s, player.surface)
        return cat && { kind: 'cat', what: cat, off: off({ ...cat, y: cat.y + .2 }) }
      },
      () => {
        const what = finds.target()
        return what && { kind: 'find', what, off: off({ ...what, y: what.y + what.tall }) }
      },
      () => {
        const what = parts.target()
        return what && { kind: 'plant', what, off: off(foragePosition(what)) }
      },
    ])
  }
  for (const [x, z] of [[1190, 113.816], [1190.238, 113.716]]) {
    assert.deepEqual(player.start(x, z, 0, false), { x, z })
    Object.assign(s, { x, z })
    player.reset()
    player.step(.05, 0, 0, false)
    eye.set(s.x, player.surface(x, z) + eyeHeight(s), s.z)
    const [cx, cz] = oldSet.point(-.192, -.016)
    assert.equal(aim({ x: cx, z: cz, y: H(oldSet.x, oldSet.z) + .772 }).what.name, 'Vintik')
    assert.equal(aim(at).kind, 'shift')
    assert.equal(aim({ ...mapperSpot, y: H(mapperSpot.x, mapperSpot.z) + mapperSpot.up + mapperSpot.tall }).what.id, mapperId)
    assert.equal(aim(foragePosition({ ...board, y: H(...board.foot) + board.up })).what.food, board.food)
  }
})

test('a check needs a walker looking at the plate and disappears once anyone clocks in', () => {
  const offer = changes => shiftTarget({ ...position, ...changes }, H, () => 0)
  play('explore')
  assert.equal(offer(), undefined)
  play('tuesday')
  assert.equal(shiftTarget(position, H, () => .5), undefined)
  for (const changes of [{ mode: 'map' }, { neural: false }, { x: 1180 }, { jump: .1 }, { seat: {} }, { overnight: { gear: true } }]) {
    assert.equal(offer(changes), undefined)
  }
  const mark = { getBoundingClientRect: () => ({ left: 10, top: 25, width: 16, height: 16 }) }
  for (const first of [offer(), { kind: 'parcel', what: true, at }]) {
    assert.equal(tappedOffer(first, mark, { clientX: 20, clientY: 30 }), first)
    assert.ok(sameOffer(first, { ...first }))
    assert.ok(!sameOffer(first, undefined))
  }
})

test('the reader sits flush on the wood clear of the loose board, with its face under the cursor', () => {
  const scene = new T.Scene(), show = shiftReaderView(scene, H, () => {}, false)
  play('explore')
  show(position, 0)
  play('tuesday')
  show({ ...position, x: 20 }, 0)
  assert.equal(scene.children.length, 0)
  show(position, 0)
  scene.updateMatrixWorld()
  const origin = new T.Vector3(position.x, H(position.x, position.z) + 1.77, position.z)
  const ray = new T.Raycaster(origin, point.clone().sub(origin).normalize())
  assert.ok(ray.intersectObject(scene)[0].point.distanceTo(point) < .01)
  const root = scene.children[0]
  root.position.sub(new T.Vector3(oldSet.x, H(oldSet.x, oldSet.z), oldSet.z))
  scene.rotation.y = oldSet.a
  const bounds = new T.Box3().setFromObject(scene, true)
  assert.ok(Math.abs(bounds.min.y - oldSet.height - .072) < 1e-6)
  assert.ok(bounds.max.x < oldSet.w / 2 && bounds.max.z < oldSet.d / 2)
  const loose = partGeometry(board.food).clone().scale(board.size, board.size, board.size).rotateY(board.yaw)
    .translate(board.x - oldSet.x, board.up, board.z - oldSet.z).rotateY(oldSet.a)
  loose.computeBoundingBox()
  assert.ok(bounds.min.x > loose.boundingBox.max.x)
  show({ ...position, mode: 'map' }, 1)
  assert.equal(root.visible, false)
})

test('the pilot changes and the brass tag slides across, or snaps into place with reduced motion', () => {
  play('tuesday')
  for (const reduced of [false, true]) {
    const scene = new T.Scene(), show = shiftReaderView(scene, H, () => {}, reduced)
    const s = { ...position, overnight: { gear: false } }
    show({ ...s, neural: false }, 0)
    const tag = scene.getObjectByName('brass tally'), lamp = scene.getObjectByName('shift light')
    const colour = () => lamp.material.color.getHex()
    const dark = colour(), left = tag.position.x
    show(s, .25)
    const amber = colour()
    assert.notEqual(amber, dark)
    s.overnight.gear = true
    show(s, 1)
    assert.notEqual(colour(), amber)
    show(s, 1.18)
    if (!reduced) assert.ok(Math.abs(tag.position.x) < .001)
    else assert.equal(tag.position.x, -left)
    show(s, 2)
    assert.equal(tag.position.x, -left)
  }
})

test('every collection point has its own address and a different destination after dawn', () => {
  const bins = openings(H, town.roads, newOpenings(town))
  assert.ok(bins.length > 1)
  assert.equal(new Set(bins.map(binKey)).size, bins.length)
  for (const from of bins) {
    const source = binKey(from)
    const to = collectionStop(bins, from, { source, ready: true })
    assert.ok(to && from !== to)
    assert.equal(collectionStop(bins, to, { source, ready: false }), from)
  }
})

test('the player can recognise their own carbon mark on the old set from the path', () => {
  play('tuesday')
  const scene = new T.Scene(), show = shiftReaderView(scene, H, () => {}, false)
  const s = { ...position, neural: false, claimStage: 'posted', claimMark: 'pine' }
  show(s, 0)
  assert.equal(scene.getObjectByName('carbon pine'), undefined)
  const origin = new T.Vector3(s.x, H(s.x, s.z) + 1.77, s.z)
  for (const claimMark of ['moon', 'pine', 'fish']) {
    show({ ...s, claimStage: 'copy', claimMark }, 1)
    scene.updateMatrixWorld()
    const paper = scene.getObjectByName('carbon ' + claimMark)
    const direction = paper.getWorldPosition(new T.Vector3()).sub(origin).normalize()
    const ray = new T.Raycaster(origin, direction)
    const hits = ray.intersectObject(scene).filter(hit => hit.object.visible)
    assert.ok(paper.visible && hits[0].object === paper)
    assert.equal(paper.parent.children.filter(c => c.name.startsWith('carbon ') && c.visible).length, 1)
    show({ ...s, claimStage: 'pending' }, 2)
    assert.ok(!paper.visible)
  }
})
