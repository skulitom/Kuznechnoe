import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { play } from '../src/gameMode.js'
import { ascent, fireworks, fuseTime, nearbyThing, readRocket, rocketPath } from '../src/fireworks.js'
import { fireworkView } from '../src/fireworkView.js'
import { oldSouth, openGround } from '../src/outskirts.js'
import { climbWood } from '../src/climbPlan.js'
import { flight, tossPlay } from '../src/toss.js'
import { along, readThing, writeThing } from '../src/tossPlan.js'
import { walker } from '../src/walk.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { thingView } = await import('../src/thingView.js')
const start = { mode: 'walk', x: 0, z: oldSouth - .6, yaw: Math.PI, pitch: 0, season: 1, crouch: 0, jump: 0 }
const walk = (s, floor = () => 0) => walker({ buildings: [], lakes: [] }, s, true, floor)
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('a slide off a ledge cannot skip the last few steps of the walk', () => {
  const s = { ...start }, player = walk(s, (x, z) => z > oldSouth - .1 ? 0 : 1)
  const end = flight({ x: s.x, z: s.z, y: 1.06, vx: 0, vy: 0, vz: 9 }, player)
  const item = readThing(writeThing({ ...end, k: 'rockets', s: 1 }))
  for (let t = 0; t <= item.time + .01; t += .01) {
    const { x, z } = along(item, t, {})
    assert.ok(openGround(x, z), z)
  }
  item.age = item.time
  assert.equal(nearbyThing(new Map([[1, item]]), s, player), 1)
})

test('a measured surface beyond walking distance cannot take a thing from the hand', () => {
  const s = { ...start, rocket: true }, player = walk(s)
  const rooms = { touch: () => ({ ny: 1, distance: 1.7, y: 0 }) }
  const toss = tossPlay({ s, player, rooms, bag: { rockets: 1 }, send: () => assert.fail('out of reach') })
  assert.equal(toss.put(), 'nowhere')
})

test('rounding a landing to centimetres keeps it on the open side of a lane', () => {
  const at = { x: -731.5947, y: 0, z: -2505.4757, k: 'rockets', s: 1 }
  assert.ok(openGround(at.x, at.z) && !openGround(-731.59, -2505.48))
  const item = readThing(writeThing(at))
  assert.ok(openGround(item.x, item.z))
  assert.ok(Math.hypot(item.x - at.x, item.z - at.z) < .01)
  assert.deepEqual(readThing(writeThing(item)), item)
})

test('a thrown thing comes back from the edge with a brief mark visible on either copy', () => {
  const s = { ...start, x: -734, z: -2500, yaw: -Math.PI / 2 }, player = walk(s)
  const shot = { x: s.x, z: s.z, y: 1.6, vx: 12, vy: 2, vz: 0 }
  const end = flight(shot, player)
  assert.ok(openGround(end.x, end.z) && end.x < -731)
  const text = writeThing({ ...end, k: 'rockets', s: 5 })
  for (const reduced of [true, false]) {
    const item = readThing(text), items = new Map([[1, item]])
    const toss = tossPlay({ s, player, drops: () => items })
    const scene = new T.Scene(), draw = thingView(scene, reduced)
    toss.step(item.touch + .01)
    draw(items, s, 0)
    const mark = scene.children.find(o => o.geometry?.type === 'RingGeometry')
    assert.ok(mark?.visible && mark.position.x < -730 && mark.position.x > -732)
    assert.ok(mark.material.transparent && !mark.material.depthWrite && mark.userData.loose)
    const size = mark.scale.x
    toss.step(.1)
    draw(items, s, .1)
    assert.equal(mark.scale.x === size, reduced)
    toss.step(2)
    draw(items, s, 2)
    assert.ok(!mark.visible)
  }
})

const launch = { x: -734, y: 9, z: -2500, yaw: 0, angle: 1.48, seed: 5, at: 0, fuse: true }
function fire(shot) {
  const heard = [], show = fireworks({ sound: (kind, p) => heard.push([kind, p]) })
  show.receive(shot)
  return { show, heard, shell: show.shells[0] }
}
test('a rocket can cross the side of a lane and curve back in before the top', () => {
  const top = rocketPath(launch, ascent, {}), bend = rocketPath(launch, .7, {})
  assert.ok(openGround(top.x, top.z) && !openGround(bend.x, bend.z))
  const { show, heard, shell } = fire(launch)
  assert.ok(shell.peakAt > .35 && shell.peakAt < .7)
  assert.ok(openGround(shell.peak.x, shell.peak.z))
  assert.deepEqual(rocketPath(shell, ascent, {}), shell.peak)
  const guest = fire(readRocket(JSON.stringify(launch)))
  assert.deepEqual(guest.shell.peak, shell.peak)
  show.step(fuseTime + shell.peakAt - .01)
  assert.deepEqual(heard.map(([k]) => k), ['fuse', 'launch'])
  show.step(.02)
  assert.deepEqual(heard.at(-1), ['burst', shell.peak])
  const scene = new T.Scene(), draw = fireworkView(scene, true)
  draw(show.shells)
  assert.ok(scene.getObjectByName('Fireworks').geometry.drawRange.count > 128)
  show.step(4)
  assert.equal(show.shells.length, 0)
  assert.equal(heard.length, 3)
  play('explore')
  assert.deepEqual(fire(launch).shell.peak, top)
})

test('the same shot can go past the old rectangle where a road continues', () => {
  const shot = { ...launch, x: 414, z: oldSouth - 2, yaw: Math.PI }
  const { shell } = fire(shot)
  assert.ok(shell.peak.z > oldSouth)
  assert.deepEqual(shell.peak, rocketPath(shot, ascent, {}))
})

test('a tube right against a wall breaks at lift-off, with one sound even after a delayed frame', () => {
  const shot = { ...launch, x: climbWood.east - .005, z: 0 }
  const { show, heard, shell } = fire(shot)
  assert.equal(shell.peakAt, 0)
  assert.ok(openGround(shell.peak.x, shell.peak.z))
  assert.deepEqual(rocketPath(shell, .01, {}), shell.peak)
  show.step(fuseTime + .15)
  show.step(ascent)
  assert.deepEqual(heard.map(([kind]) => kind), ['fuse', 'launch', 'burst'])
  assert.equal(readRocket(JSON.stringify({ ...shot, x: climbWood.east + .1 })), undefined)
})
