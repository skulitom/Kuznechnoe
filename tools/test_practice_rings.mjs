import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene, Vector3 } from 'three'
import { readHeights, readTown } from './townData.mjs'
import { eastGrade } from '../src/eastRidge.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/landscape.js'
import { lostPlay } from '../src/lostPlan.js'
import { gradeServiceYard } from '../src/novostroyekPlan.js'
import { pocket } from '../src/pocket.js'
import { strandMarkers } from '../src/strandMarkers.js'
import { strandPlay } from '../src/strandPlay.js'
import { hookSpots, practiceRings } from '../src/strandSites.js'
import { hookId, wireId } from '../src/strandTools.js'
import { eyeHeight, walker } from '../src/walk.js'

const town = readTown(), raw = readHeights()
eastGrade(raw, town)
gradeServiceYard(raw)
const ground = sampler(raw)
const approach = i => ({ mode: 'walk', x: hookSpots[i].x, z: hookSpots[i].z + (i ? 1.5 : -1.5), jump: 0 })

test.afterEach(() => play('explore'))

test('a first hook can be tried on the spot and the pull ends on dry land', () => {
  play('tuesday')
  assert.equal(practiceRings.length, hookSpots.length)
  for (const [i, ring] of practiceRings.entries()) {
    const s = { ...approach(i), season: 1, yaw: 0, pitch: 0, bob: 0, crouch: 0, immersion: 0, fling: Infinity }
    const player = walker(town, s, false, ground)
    const eye = () => player.surface(s.x, s.z) + s.jump + eyeHeight(s)
    const game = strandPlay({ s, player, eye, friends: () => ({ others: [], moved() {} }), sound() {} })
    function aim({ x, y, z }) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      s.pitch = Math.atan2(eye() - y, Math.hypot(s.x - x, s.z - z))
    }
    const bag = pocket(), lost = lostPlay({ s, player, bag, ground })
    const { x, z, up, tall } = hookSpots[i]
    aim({ x, y: ground(x, z) + up + tall, z })
    const found = lost.target()
    assert.equal(found?.id, hookId)
    bag.buyFood(found.id)
    aim(ring)
    s.food = wireId
    assert.equal(game.target(), undefined)
    s.food = hookId
    play('explore')
    assert.equal(game.target(), undefined)
    play('tuesday')
    assert.equal(game.target(), ring)
    assert.ok(game.fire(ring))
    let pulled = false
    for (let frame = 0; frame < 100; frame++) {
      game.step(.04)
      player.step(.04, 0, 0, false)
      pulled ||= player.reeling
    }
    assert.ok(pulled && !player.reeling && !s.swimming && !s.jump)
    assert.ok(Math.hypot(s.x - ring.land.x, s.z - ring.land.z) < .01)
    assert.ok(Math.abs(player.surface(s.x, s.z) - ring.land.y) < .001)
    assert.ok(!s.strandPower && !s.strandLatch)
    aim(ring)
    assert.equal(game.target(), undefined)
  }
})

test('the nearest practice ring faces the walker and disappears in Explore or on the map', () => {
  const scene = new Scene(), draw = strandMarkers(scene, ground, () => {}, true)
  const visible = () => {
    const items = []
    scene.traverseVisible(o => { if (o.isMesh) items.push(o) })
    return items
  }
  play('explore')
  draw(approach(0), 0)
  assert.equal(scene.children.length, 0)
  for (const [i, site] of practiceRings.entries()) {
    play('tuesday')
    const s = approach(i), eye = new Vector3(s.x, ground(s.x, s.z) + 1.77, s.z)
    draw(s, 1, eye.y)
    const shown = visible()
    assert.equal(shown.length, 4)
    const face = shown.find(o => o.parent.position.x === site.x).parent
    const gaze = face.getWorldDirection(new Vector3())
    assert.ok(gaze.dot(eye.sub(face.position).normalize()) > .999)
    const scales = shown.map(o => o.scale.toArray())
    draw(s, 4)
    assert.deepEqual(visible().map(o => o.scale.toArray()), scales)
    draw({ ...s, mode: 'map' }, 5)
    assert.equal(visible().length, 0)
    play('explore')
    draw(s, 6)
    assert.equal(visible().length, 0)
  }
})
