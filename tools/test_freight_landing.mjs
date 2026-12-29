import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { indoors } from '../src/ambience.js'
import { binAhead, openings } from '../src/bins.js'
import { freightLanding } from '../src/freightLanding.js'
import { play } from '../src/gameMode.js'
import { newOpenings } from '../src/litterPlan.js'
import { surveyWoods } from '../src/mushroomPlan.js'
import { partySize } from '../src/partyPlayers.js'
import { datum, deck, railPoint, stationBins, stationFloor } from '../src/stationPlan.js'
import { walkingTerrain } from '../src/terrainPlan.js'
import { walker } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { readHeights, readTown } from './townData.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const town = readTown(), { H } = walkingTerrain(readHeights(), town)
const ground = (x, z) => stationFloor(x, z, H(x, z))
const bins = openings(H, town.roads, newOpenings(town))
const raw = readFileSync(new URL('../public/geo/trees.bin', import.meta.url))
const trees = surveyWoods(new Uint16Array(raw.buffer, raw.byteOffset, raw.byteLength / 2))
const platform = railPoint(...stationBins.find(([, , level]) => level === deck))
const top = bins.find(b => b.x === platform[0] && b.z === platform[1])

test('every source in town can receive a party on dry ground looking into the actual opening', () => {
  const s = { x: 1206, z: 90, mode: 'walk', yaw: 0, pitch: 0, season: 1, weather: 'clear' }
  const player = walker(town, s, true, ground, H, [], undefined, {
    round(x, z, visit) {
      trees.each(x, z, .9, (a, b, h) => visit(a, b, trunkRadius(h), ground(a, b) + h))
    },
  })
  assert.ok(top)
  for (const season of [1, 3]) {
    s.season = season
    for (const b of bins) {
      const others = []
      for (let i = 0; i < partySize; i++) {
        const at = freightLanding(b, player, others)
        assert.ok(at, [b.i, i, season].join(' '))
        const { x, z, yaw, pitch, stairStep } = at
        assert.equal(stairStep, 0)
        if (b === top) assert.equal(player.surface(x, z), datum + deck)
        assert.ok(!indoors(x, z) && !player.waterAt(x, z) && !player.stand(x, z).ice)
        assert.ok(others.every(p => Math.hypot(x - p.x, z - p.z) >= 1))
        assert.deepEqual(player.start(x, z, 0), { x, z })
        const eye = { x, z, y: player.surface(x, z) + 1.77 }
        assert.equal(binAhead(bins, eye, yaw, pitch), b)
        others.push(at)
      }
    }
  }
})

test('a friend blocking two adjacent places leaves three distinct freight arrivals', () => {
  const s = { x: 1206, z: 90, mode: 'walk', yaw: 0, pitch: 0, season: 1, weather: 'clear' }
  const player = walker(town, s, true, ground, H)
  for (const b of bins) {
    const first = freightLanding(b, player), second = freightLanding(b, player, [first])
    if (Math.hypot(first.x - second.x, first.z - second.z) >= 2) continue
    const between = { x: (first.x + second.x) / 2, z: (first.z + second.z) / 2 }
    const group = [0, 1, 2, 3].map(slot => ({ slot, x: b.x + 20, z: b.z }))
    group[0].told = between
    const arrived = [between]
    for (let slot = 1; slot < partySize; slot++) {
      const at = freightLanding(b, player, group.filter(p => p.slot !== slot), slot)
      assert.ok(at && arrived.every(p => Math.hypot(at.x - p.x, at.z - p.z) >= 1), String(b.i))
      arrived.push(at)
    }
  }
})

test('no arrival beyond an obstruction, on ice or on an occupied platform', () => {
  const s = { x: 1206, z: 90, mode: 'walk', yaw: 0, pitch: 0, season: 3, weather: 'clear' }
  const player = walker(town, s, true, ground, H)
  assert.equal(freightLanding(undefined, player), undefined)
  assert.equal(freightLanding({ ...top, y: NaN }, player), undefined)
  const from = { ...s }
  for (const changes of [
    { start: () => ({ error: 'wall' }) }, { wallAt: () => true }, { blockedAt: () => true },
    { wallAt: (x, y, z) => Math.abs(Math.hypot(x - top.x, z - top.z) - .995) <= .03 },
    { stand: () => ({ ice: true }) }, { surface: () => datum }, { waterAt: () => ({ depth: .2 }) },
  ]) assert.equal(freightLanding(top, { ...player, ...changes }), undefined)
  const occupied = []
  for (let i = 0; i < 16; i++) {
    const angle = i * Math.PI / 8
    occupied.push({ x: top.x + 1.4 * Math.sin(angle), z: top.z + 1.4 * Math.cos(angle) })
  }
  assert.equal(freightLanding(top, player, occupied), undefined)
  assert.deepEqual(s, from)
})
