import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readTown, readHeights } from './townData.mjs'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/paving.js'
import { powerHouse, useHouse } from '../src/powerHousePlan.js'
import { sharedDoors } from '../src/sharedDoors.js'
import { serviceGate } from '../src/serviceGate.js'
import { advancePowerDoor, crossedDrive, driveGap, powerDoorBlocked, yardDrive } from '../src/substationPlan.js'
import { walker } from '../src/walk.js'

const town = readTown(), H = sampler(readHeights())
const [x, z] = yardDrive[0], junction = { x, z }
const road = town.route.find(([a, b]) => a === x && b < z)
const start = () => ({ mode: 'walk', x, z: road[1], yaw: Math.PI, timeOfDay: 'morning', season: 1 })
const blocked = s => powerDoorBlocked(x, z, s)
const step = (s, friends) => advancePowerDoor(s, 1, true, friends)

test('the drive stays fenced in Explore and starts closed in Tuesday', () => {
  for (const mode of ['explore', 'tuesday']) {
    play(mode)
    const s = start(), p = walker(town, s, true, H)
    if (mode === 'explore') Object.assign(s, { timeOfDay: 'night', dutyCorridorOpen: true, dutyRoomsOpen: true, mains: 0 })
    step(s)
    p.reset()
    p.step(2, 0, -1, true)
    assert.ok(s.z < z && s.z > z - .7)
    assert.ok(p.start(x, z, 0).error)
  }
})

test('only crossing the open drive counts, even when a sprint skips the threshold', () => {
  play('tuesday')
  const s = { x, z: z + 1, timeOfDay: 'night' }
  assert.ok(crossedDrive(s, [x, z - 1.3]))
  assert.ok(crossedDrive({ ...s, z: z - 1 }, [x, z + 1]))
  assert.ok(!crossedDrive(s, [x, s.z + 1]))
  assert.ok(!crossedDrive({ ...s, x: x + 3 }, [x + 3, z - 1]))
  assert.ok(!crossedDrive({ ...s, driveSlide: .1 }, [x, z - 1]))
  play('explore')
  assert.ok(!crossedDrive(s, [x, z - 1]))
})

test('the clear opening follows the moving leaves, keeping the sides solid', () => {
  play('tuesday')
  const s = start()
  step(s)
  s.timeOfDay = 'night'
  assert.ok(advancePowerDoor(s, .45, false))
  assert.ok(!blocked(s) && powerDoorBlocked(x + 1.2, z, s))
  step(s)
  assert.ok(!powerDoorBlocked(x + 1.2, z, s))
  for (const side of [-1, 1]) assert.ok(powerDoorBlocked(x + 2.2 * side, z, s))
  s.timeOfDay = 'daytime'
  step(s, [{ ...start(), told: junction }])
  assert.ok(!blocked(s))
  step(s, [junction])
  assert.ok(!blocked(s))
  Object.assign(s, junction)
  step(s)
  assert.ok(!blocked(s))
  Object.assign(s, start())
  step(s)
  assert.ok(blocked(s))
  s.mains = 0
  step(s)
  assert.ok(!blocked(s))
})

test('switches operated by different walkers agree after joining and reloading', () => {
  play('tuesday')
  const host = start(), guest = start(), a = sharedDoors(host), b = sharedDoors(guest)
  useHouse(host, { act: 'light', n: 0 })
  b.turn(...a.changes()[0])
  step(guest)
  assert.ok(blocked(guest))
  useHouse(guest, { act: 'light', n: 1 })
  a.turn(...b.changes()[0])
  const late = start()
  sharedDoors(late).match(a.row(), true)
  for (const s of [host, guest, late]) {
    step(s)
    assert.ok(!blocked(s))
  }
  useHouse(guest, { act: 'dark', n: 1 })
  step(guest)
  assert.ok(blocked(guest))
})

test('the panels nest inside the posts and the signal follows each circuit', () => {
  play('tuesday')
  const scene = new T.Scene(), s = start()
  class Batch {
    points = []
    face(points) { this.points.push(...points.map(p => new T.Vector3(...p))) }
    finish(parent) {
      const mesh = new T.Mesh(new T.BufferGeometry().setFromPoints(this.points))
      parent.add(mesh)
      return mesh
    }
  }
  const surface = (w, h, draw) => {
    draw(new Proxy({}, { get: () => () => {} }))
    return new T.Texture()
  }
  const { update, pilot } = serviceGate({ scene, Batch, H, surface, frame: () => ({ box() {} }) })
  const panels = scene.children[0].children.filter(p => p.material !== pilot)
  const version = pilot.map.version
  update(s)
  assert.equal(pilot.map.version, version)
  for (const n of [0, 1]) {
    useHouse(s, { act: 'light', n })
    update(s)
    assert.equal(pilot.map.version, version + n + 1)
  }
  for (const t of [0, .25, .5, .75, 1]) {
    s.driveSlide = t
    update(s)
    const boxes = panels.map(panel => {
      panel.updateMatrix()
      return new T.Box3().setFromBufferAttribute(panel.geometry.attributes.position).applyMatrix4(panel.matrix)
    })
    assert.equal(boxes.length, 4)
    for (const [i, box] of boxes.entries()) assert.ok(boxes.slice(i + 1).every(other => !box.intersectsBox(other)))
    const gap = Math.min(...boxes.flatMap(b => [Math.abs(b.min.x), Math.abs(b.max.x)]))
    assert.ok(Math.abs(driveGap(s) - gap) < .005)
  }
})

test('one can walk from the house onto the road and back along the drive', () => {
  play('tuesday')
  const [a, b] = powerHouse.point(7.6, 1.2)
  const s = { ...start(), x: a, z: b, powerHouseOpen: true, powerHouseSwing: 1, timeOfDay: 'night' }
  const p = walker(town, s, true, (x, z) => powerHouse.floor(x, z) ?? H(x, z), H)
  p.reset()
  function walk([a, b]) {
    for (let i = 0; i < 500 && Math.hypot(a - s.x, b - s.z) > .2; i++) {
      s.yaw = Math.atan2(s.x - a, s.z - b)
      step(s)
      p.step(.05, 0, -1, true)
    }
    assert.ok(Math.hypot(a - s.x, b - s.z) <= .2, [a, b, s.x, s.z])
    p.stop()
  }
  const route = [[a, -99], [394, -99], [394, -111], [x, -111], road, ...yardDrive.slice(0, 9)]
  route.forEach(walk)
})
