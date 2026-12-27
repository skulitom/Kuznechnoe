import { collectToken } from './tokenFixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { readHeights, readTown } from './townData.mjs'
import { foldRoom } from '../src/foldRoomPlan.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/paving.js'
import { lostPlay } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { gradePowerHouse, yardLevel } from '../src/powerHousePlan.js'
import { strandMarkers } from '../src/strandMarkers.js'
import { hookSpots, plates, strandFloor, strandSites, wireSpots } from '../src/strandSites.js'
import { hookId, reach, wireId } from '../src/strandTools.js'
import { walker } from '../src/walk.js'

const town = readTown(), raw = readHeights(), ground = sampler(raw)
gradePowerHouse(raw)

function visit() {
  play('tuesday')
  const s = { mode: 'walk', x: 462.5, z: -99, season: 1, pitch: 0, yaw: 0, jump: 0, crouch: 0 }
  const player = walker(town, s, true, ground)
  function walk(x, z) {
    const far = () => Math.hypot(x - s.x, z - s.z)
    for (let i = 0; i < 600 && far() > .17; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      player.step(.05, 0, -1, false)
    }
    player.stop()
    assert.ok(far() <= .17, `stopped at ${s.x},${s.z} on the way to ${x},${z}`)
    assert.ok(!s.swimming)
  }
  return { s, player, walk }
}

test('both sets of bins and the garage have dry approaches within pickup range', () => {
  const { s, player, walk } = visit()
  const bag = pocket(undefined, null, null), finds = lostPlay({ player, s, ground, bag })
  assert.ok(collectToken(bag))
  for (const id of [hookId, wireId]) assert.ok(finds.gone(id))
  assert.ok(bag.installChip())
  function aim({ x, z, up, tall }, id) {
    const dx = s.x - x, dz = s.z - z
    assert.ok(!player.start(s.x, s.z, 0).error)
    s.yaw = Math.atan2(dx, dz)
    s.pitch = Math.atan2(player.surface(s.x, s.z) + 1.55 - (ground(x, z) + up + tall), Math.hypot(dx, dz))
    assert.equal(finds.target()?.id, id)
    play('explore')
    assert.equal(finds.target(), undefined)
    play('tuesday')
  }
  walk(435, -99)
  walk(435, -108.5)
  aim(wireSpots[0], wireId)
  for (const [i, spot] of hookSpots.entries()) {
    s.x = spot.x
    s.z = spot.z + (i ? 1.5 : -1.5)
    player.reset()
    aim(spot, hookId)
  }
})

test('the plate joints carry feet up to the balcony, back down and underneath', () => {
  const { s, player, walk } = visit()
  walk(438, -99)
  for (const p of plates) assert.equal(strandFloor(p.x, p.z, s), -Infinity)
  s.strandPower = true
  for (const { x, y, z } of plates) {
    assert.equal(strandFloor(x, z, s), y)
    assert.equal(player.floor(x, z, y + .01), y)
    assert.equal(player.floor(x, z, y - .01), ground(x, z))
  }
  for (const [x, z] of [[423, -99], [423, -93.5], [422, -93.1], [423, -99]]) {
    walk(x, z)
    assert.equal(player.surface(s.x, s.z), foldRoom.balcony)
  }
  walk(438, -99)
  assert.equal(player.surface(s.x, s.z), yardLevel)
  walk(438, -102)
  walk(423, -102)
  walk(423, -94)
  assert.equal(player.surface(s.x, s.z), yardLevel)
})

test('each grapple has a clear approach, a continuous arc and a firm landing', () => {
  const { s, player } = visit()
  for (const { x, y, z, land, powered } of strandSites.filter(p => p.land)) {
    s.x = powered ? 438 : x < 423 ? 430 : 437
    s.z = -99
    s.strandPower = !!powered
    player.reset()
    const eye = player.surface(s.x, s.z) + 1.65
    assert.ok(Math.hypot(x - s.x, z - s.z, y - eye) < reach.hook)
    for (let i = 0; i <= 100; i++) {
      const t = i / 100
      assert.ok(!player.snowBlocked(s.x + t * (x - s.x), eye + t * (y - eye), s.z + t * (z - s.z)))
    }
    const level = powered ? foldRoom.balcony : yardLevel
    assert.ok(player.reelTo(land, level))
    for (let i = 0; i < 150 && player.reeling; i++) player.step(.05, 0, 0, false)
    assert.ok(!player.reeling)
    assert.ok(Math.hypot(s.x - land.x, s.z - land.z) < .01)
    assert.equal(player.surface(s.x, s.z), level)
  }
})

test('the pins deploy with the deck and stay centred in reduced motion', () => {
  const scene = new Scene(), show = strandMarkers(scene, ground, () => {}, true)
  const s = { mode: 'walk', x: 438, z: -99 }
  play('explore')
  show(s, 0)
  play('tuesday')
  show({ ...s, x: 900 }, 0)
  assert.equal(scene.children.length, 0)
  show(s, .5)
  let pins
  scene.traverse(o => {
    if (o.isMesh) assert.ok(o.material.isMeshLambertMaterial)
    if (o.isInstancedMesh) pins = o
    if (o.isMesh) for (const key of ['position', 'normal', 'color'])
      assert.ok(o.geometry.attributes[key].array.every(Number.isFinite))
  })
  function visible() {
    let shown = false
    scene.traverseVisible(o => { if (o === pins) shown = true })
    return shown
  }
  assert.equal(pins.count, plates.length)
  assert.ok(!visible())
  s.strandPower = true
  show(s, 1)
  assert.ok(visible())
  const frames = pins.instanceMatrix.array.slice()
  assert.ok(frames.every(Number.isFinite))
  show({ ...s, x: 423, z: -98 }, 2)
  assert.deepEqual(pins.instanceMatrix.array, frames)
  show({ ...s, mode: 'map' }, 2)
  assert.ok(!visible())
})

test('the locking pins follow a walker within each slot without moving the treads', () => {
  play('tuesday')
  const scene = new Scene(), show = strandMarkers(scene, ground, () => {}, false)
  const s = { mode: 'walk', x: 440, z: -97, strandPower: true }
  show(s, 0)
  let pins
  scene.traverseVisible(o => { if (o.isInstancedMesh) pins = o })
  const first = pins.instanceMatrix.array.slice()
  show({ ...s, x: 410, z: -103 }, 1)
  const last = pins.instanceMatrix.array
  for (const [i, { x, y, z, w, d }] of plates.entries()) {
    const k = 16 * i + 12, wide = w >= d
    for (const frame of [first, last]) {
      assert.ok(Math.abs(frame[k] - x) <= (wide ? .236 : .001))
      assert.ok(Math.abs(frame[k + 1] - y) < .001)
      assert.ok(Math.abs(frame[k + 2] - z) <= (wide ? .001 : .236))
    }
    const along = wide ? k : k + 2
    assert.ok(first[along] > last[along])
    assert.equal(strandFloor(x, z, s), y)
  }
})
