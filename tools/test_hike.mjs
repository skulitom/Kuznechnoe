import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { eastMap } from '../src/eastRidge.js'
import {
  deck, deckLevel, deckSpot, fallen, hikeBlocked, hikeBlocks, hikeBoards, hikeClearing, hikeFloor, hikeRoots, hikeTrees, hikeUndergrowth, hikeWood,
  oldWest, plate, poleRise, poles, quarryTrack, trailDistance, trailEnd, trailLength, trailLine, trailName, trailSpot, westward,
} from '../src/hikePlan.js'
import { footing } from '../src/footing.js'
import { sampler } from '../src/paving.js'
import { roadIndex as mapRoads, searchIndex } from '../src/mapLayout.js'
import { outlineDistance } from '../src/outline.js'
import { covers, patch, woodland } from '../src/patches.js'
import { places } from '../src/places.js'
import { plantQuarryWood, quarryRoad, quarryWood, spoilBasin } from '../src/quarryWood.js'
import { streetLine } from '../src/streetLine.js'
import { bounds, walker } from '../src/walk.js'

const raw = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const town = eastMap(structuredClone(raw))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const track = streetLine(quarryTrack)

test('the trail keeps to the mapped line and ends inside the map', () => {
  const line = raw.roads.filter(r => r[3] === trailName).flatMap(r => r[0])
  for (const [x, z] of trailLine) assert.ok(line.some(([a, b]) => Math.hypot(a - x, b - z) < .2), [x, z])
  assert.ok(trailLength > 160 && trailEnd > -2800 && trailEnd < -2760)
  assert.equal(bounds.west, trailEnd)
})

test('a walker can follow the quarry track and the trail to the far side of the footbridge', () => {
  const s = { mode: 'walk', x: -1920, z: -457.7, yaw: 0, pitch: 0, season: 1 }
  const p = walker(town, s, true, (x, z) => hikeFloor(x, z, H(x, z), H), H)
  p.reset()
  const route = [...track.beside(10, track.length, 0, 6), ...Array.from({ length: 130 }, (_, i) => trailSpot(trailLength - 1 - i).slice(0, 2))]
  for (const [x, z] of route) {
    for (let i = 0; i < 90 && Math.hypot(x - s.x, z - s.z) > .6; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      p.step(.1, 0, -1, false)
    }
    assert.ok(Math.hypot(x - s.x, z - s.z) < 1.2, `stopped at ${s.x.toFixed(1)}, ${s.z.toFixed(1)} before ${x.toFixed(1)}, ${z.toFixed(1)}`)
  }
})

test('the far west is open only beside the track and the trail', () => {
  assert.ok(westward(-2200, -600) && westward(...trailSpot(90)) && westward(...trailSpot(90, 20)))
  for (const [x, z] of [[-2200, -300], [-2400, -600], [-2300, -900], [-2790, -829], [-2500, 400]]) assert.ok(!westward(x, z), [x, z])
  // Nothing east of the old limit changes.
  assert.ok(!hikeBlocked(oldWest + 1, -460) && !hikeClearing(oldWest + 1, -460) && !hikeBoards(oldWest + 1, -460))
})

test('no trunk, boulder or fallen log closes the path before the end', () => {
  for (let s = 24; s < trailLength; s += .15) assert.ok(!hikeBlocked(...trailSpot(s)), s)
  for (const { x, z, r } of hikeBlocks()) assert.ok(trailDistance(x, z) > r + .6 && outlineDistance(hikeWood, x, z) > .5, [x, z, r])
  const { stems, trees } = hikeTrees()
  assert.ok(stems.length > 40 && trees.length > 1000)
  for (const t of stems) assert.ok(trailDistance(t.x, t.z) > 1.5, [t.x, t.z])
  // The toppled spruce lies across the path near the end of the walk.
  assert.ok(hikeBlocked(...trailSpot(19.3)))
  assert.ok(fallen.some(f => f.a[0] < trailLength && Math.sign(f.a[1]) !== Math.sign(f.b[1])))
})

test('the footbridge clears the ground and feet stand on it and on the poles', () => {
  for (let s = deck.from + .1; s < deck.to; s += .3) {
    const [x, z] = trailSpot(s)
    assert.equal(hikeBoards(x, z), 'deck')
    assert.ok(hikeFloor(x, z, H(x, z), H) >= deckLevel(s, H) - 1e-9)
  }
  const [from, to, off] = poles[1], [x, z] = trailSpot((from + to) / 2, off)
  assert.equal(hikeBoards(x, z), 'poles')
  assert.ok(Math.abs(hikeFloor(x, z, 5, H) - 5 - poleRise) < 1e-9)
  assert.equal(hikeFloor(...trailSpot(100).slice(0, 2), 7, H), 7)
  assert.ok(plate.high > 2.4 && plate.high < 3.4)
})

test('the footbridge spans the bend in one straight run, including the floor under both ends of each board', () => {
  const a = trailSpot(deck.from), b = trailSpot(deck.to)
  for (let i = 0; i < deck.planks; i++) {
    const t = (i + .5) / deck.planks, s = deck.from + t * (deck.to - deck.from)
    const [x, z] = deckSpot(s)
    assert.ok(Math.hypot(x - a[0] - t * (b[0] - a[0]), z - a[1] - t * (b[1] - a[1])) < 1e-8)
    for (const side of [-1, 1]) {
      const [u, v] = deckSpot(s, side * (deck.half - .04))
      assert.equal(hikeBoards(u, v), 'deck')
      assert.ok(Math.abs(hikeFloor(u, v, H(u, v), H) - deckLevel(s, H)) < 1e-8)
      assert.equal(hikeBoards(...deckSpot(s, side * (deck.half + .15))), null)
    }
  }
})

test('plants stay off the tread and sedge is shorter near the bridge than on the banks', () => {
  const { ferns, tufts, bushes, verge } = hikeUndergrowth()
  for (const [x, z] of [...ferns, ...tufts, ...bushes, ...verge]) assert.ok(trailDistance(x, z) > .7 && x > -2800, [x, z])
  assert.ok(ferns.length > 100 && bushes.length > 100)
  const close = tufts.filter(([x, z]) => trailDistance(x, z) < .95)
  assert.ok(close.length > 10 && close.every(([, , h]) => h < .4))
  assert.ok(tufts.some(([, , h]) => h > .8))
})

test('roots follow their own course across bends without jumping at trail vertices', () => {
  const roots = hikeRoots()
  assert.ok(roots.length > 40)
  for (const points of roots) {
    for (let i = 1; i < points.length; i++) {
      const [x, z, r] = points[i - 1], [u, v, t] = points[i]
      const step = Math.hypot(u - x, v - z)
      assert.ok(step > .15 && step <= .221 && r > t && t > 0, [x, z, step])
    }
  }
})

test('the quarry wood stands south of the track, clear of the basin and the marsh', () => {
  const kind = k => { const list = raw.areas.filter(a => a[0] === k).map(patch); return (x, z) => list.some(p => covers(p, x, z)) }
  const plants = { trees: [], shrubs: [], meadow: [] }
  const low = plantQuarryWood({ H, plants, marsh: kind(3), scrub: kind(2), blocked: () => false })
  assert.ok(plants.trees.length > 2000 && plants.trees.length < 4000 && low.length % 5 === 0)
  for (const [x, z, h] of plants.trees) {
    const off = track.along(x, z)[1]
    assert.ok(h > 1 && h < 21 && Math.abs(off) > 7, [x, z, h, off])
    assert.ok(outlineDistance(spoilBasin, x, z) < 0, [x, z])
  }
  // Close to the track the wood is closed. Beyond it, on the rim, only scrub stands.
  const south = plants.trees.filter(([x, z]) => { const o = track.along(x, z)[1]; return o < -9 && o > -56 })
  assert.ok(south.length > 900, south.length)
  assert.ok(plants.trees.every(([x, z, h]) => track.along(x, z)[1] < 0 || h < 7.1))
})

test('the map data knows both woods as woodland', () => {
  const wood = woodland(raw.areas)
  assert.ok(wood(...trailSpot(80)) && wood(-2198, -540) && !wood(-2198, -700))
  assert.ok(raw.areas.some(([k, p]) => k === 1 && p.length === hikeWood.length) && raw.areas.some(([k, p]) => k === 1 && p.length === quarryWood.length))
})

test('search leads to the trail and the place starts on it', () => {
  const { streets } = mapRoads(town.roads)
  const street = streets.find(s => s.ru === trailName)
  assert.ok(street && westward(...street.pose), street?.pose)
  const place = places.find(p => p.id === 'hike')
  // New places are added at the end, so that the numbers of the others stay the same.
  assert.deepEqual(places.slice(58, 75).map(p => p.id), [
    'zelyonaya', 'town-stone', 'zaozyornaya', 'ladozhskaya', 'reed-lake', 'shkolnaya', 'almaz', 'garden-streets', 'granite-steps',
    'hill-playground', 'gagarina-yard', 'north-yard', 'south-yard', 'club-bars', 'gagarina-bars', 'umka', 'sweet-shop',
  ])
  for (const [x, z] of [place.walk, place.otherWalk.walk]) assert.ok(trailDistance(x, z) < .5 && !hikeBlocked(x, z) && westward(x, z), [x, z])
  assert.ok(searchIndex)
})

test('the quarry roads are crushed stone, on the map and underfoot', () => {
  const inside = raw.roads.filter(([line, w, , name]) => quarryRoad(line, w, name))
  assert.ok(inside.length > 8)
  assert.deepEqual(inside.filter(([, , dirt]) => !dirt), [])
  const underfoot = footing(raw)
  for (const [x, z] of quarryTrack.slice(1, -1)) assert.equal(underfoot({ x, z, season: 1 }), 'gravel', `${x} ${z}`)
})
