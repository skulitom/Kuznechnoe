import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { eastGrade } from '../src/eastRidge.js'
import { footing } from '../src/footing.js'
import { play } from '../src/gameMode.js'
import { sampler } from '../src/landscape.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { fitRailLake } from '../src/railMarsh.js'
import { roadIndex } from '../src/roads.js'
import { strandPlay, traceStrand } from '../src/strandPlay.js'
import { rescueRings } from '../src/strandSites.js'
import { hookId, reach } from '../src/strandTools.js'
import { channels } from '../src/streams.js'
import { waterField } from '../src/swimming.js'
import { treadOf } from '../src/tread.js'
import { bogPlan } from '../src/volkovskoye.js'
import { eyeHeight, walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), raw = readHeights()
fitRailLake(raw, town.lakes)
const bog = bogPlan(town)
bog.fit(raw)
eastGrade(raw, town)
const H = sampler(raw), streams = channels(town, H, roadIndex(town.roads))
const ground = (x, z) => streams.floor(x, z, H(x, z))
const underfoot = footing(town), water = waterField(town.lakes)
const data = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const trees = surveyWoods(new Uint16Array(data.buffer, data.byteOffset, data.byteLength / 2))

test('the marsh shortcut spans swimming water and the steep pull gets a walker out of peat', () => {
  const [marsh, slope] = rescueRings
  const x = (marsh.from.x + marsh.land.x) / 2
  assert.ok(water(x, marsh.z).depth >= .9)
  assert.ok(bog.peat(slope.from.x, slope.from.z))
  assert.equal(underfoot({ ...slope.from, season: 1 }), 'bog')
  assert.ok(bog.rock(slope.x, slope.z))
  assert.ok(slope.land.y - ground(slope.from.x, slope.from.z) > 7)
  for (const { land } of rescueRings) {
    assert.ok(!water(land.x, land.z))
    assert.notEqual(underfoot({ ...land, season: 1 }), 'bog')
    assert.ok(Math.abs(ground(land.x, land.z) - land.y) < .001)
  }
})

test('both lines clear the trees, reach the ring and deposit the walker on dry ground', () => {
  play('tuesday')
  for (const site of rescueRings) for (const season of [1, 3]) {
    const s = { ...site.from, mode: 'walk', season, shoes: 'street', yaw: 0, pitch: 0, food: hookId, fling: Infinity, jump: 0, crouch: 0, bob: 0 }
    const tread = treadOf({ s, underfoot, stand: () => player.stand() })
    const player = walker(town, s, false, ground, H, [], undefined, { tread })
    player.reset()
    for (let i = 0; i < 72; i++) player.step(.05, 0, 0, false)
    if (season === 1 && site === rescueRings[1]) assert.equal(s.stuck, 'bog')
    const eye = () => player.surface(s.x, s.z) + s.jump + eyeHeight(s)
    const game = strandPlay({ s, player, eye, friends: () => ({ others: [], moved() {} }), sound() {} })
    const length = Math.hypot(site.x - s.x, site.z - s.z)
    assert.ok(Math.hypot(length, eye() - site.y) < reach.hook)
    const trace = traceStrand({ x: s.x, y: eye(), z: s.z }, site, (x, y, z) => {
      trees.each(x, z, 1, (a, b) => assert.ok(Math.hypot(a - x, b - z) > .66))
      return player.snowBlocked(x, y, z)
    })
    assert.equal(trace.to, site)
    s.yaw = Math.atan2(s.x - site.x, s.z - site.z)
    s.pitch = Math.atan2(eye() - site.y, length)
    assert.equal(game.target(), site)
    assert.ok(game.fire(site))
    let reeled = false
    for (let i = 0; i < 80; i++) {
      game.step(.05)
      player.step(.05, 0, 0, false)
      reeled ||= player.reeling
    }
    assert.ok(reeled && !player.reeling && !s.jump && !s.swimming && !s.wading && !s.stuck)
    assert.ok(Math.hypot(s.x - site.land.x, s.z - site.land.z) < .01)
    assert.ok(Math.abs(player.surface(s.x, s.z) - site.land.y) < .001)
  }
})
