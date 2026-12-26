import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bankRise, bed, bowls, canopy, door, duty, dutyTrees, flight, flightEnd, flightLine, flightTop, handrail, treads, windows } from '../src/dutyPlan.js'
import { dutyPost } from '../src/dutyPost.js'
import { eastGrade, eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/paving.js'
import { roadIndex } from '../src/roads.js'
import { byTracks, formerToilets, railOffice, stationSteps } from '../src/railPlots.js'
import { datum, deck, lower, railLocal, railPoint, stationFloor, stationSurface, wirePosts } from '../src/stationPlan.js'
import { walker } from '../src/walk.js'

const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
const heights = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))
const town = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))))
eastGrade(heights, town)
const H = sampler(heights)
const rise = (u, w) => H(...railPoint(u, w)) - datum

test('duty office nets vary between tall windows, leaving the high lights and signs clear', () => {
  const noop = () => {}, boxes = [], sheets = []
  const frame = () => ({
    local: (x, y, z) => ({ x, y, z }), box: (...b) => boxes.push(b), laid: noop,
  })
  class Batch {
    faces = []
    face(points, colour, uv) { this.faces.push({ points, uv }) }
    finish() {
      sheets.push(this)
      return { geometry: { setAttribute: (name, attr) => { this[name] = attr } }, material: { userData: {} } }
    }
  }
  dutyPost({ H, frame, rod: noop, solid: { face: noop }, tops: { face: noop }, plants: { meadow: [], trees: [] },
    petals: { face: noop }, Batch, surface: noop, scene: {}, roadLookup: { blocked: () => true } })
  const { faces, room } = sheets[1]
  const tall = new Set(), count = Object.values(windows).flat().length
  assert.equal(faces.length, count + 3)
  assert.equal(room.count, 4 * faces.length)
  faces.forEach(({ points, uv }, i) => {
    if (i >= count) {
      assert.ok(uv[5] < .28)
      assert.equal(room.getZ(i * 4), 0)
      return
    }
    const tile = Math.floor(4 * uv[0])
    assert.ok(uv[1] > .3 && uv[2] < (tile + 1) / 4)
    if (points[2].y - points[0].y < 1) assert.equal(tile, 3)
    else tall.add(tile)
  })
  assert.deepEqual([...tall].sort(), [0, 1, 2])
  const way = door[0] - duty.deep / 2
  const step = boxes.find(([x, y, , , , d]) => x === way && y < 0 && d > 1)
  const screen = boxes.find(([x, , , w, h, d]) => x > way && w < .1 && h > 2 && d > 1)
  assert.ok(screen[0] - screen[3] / 2 > step[0] + step[3] / 2)
  assert.ok(screen[0] + screen[3] / 2 < canopy.to - duty.deep / 2)
})

test('the duty office stands where the map has it, on a level place at the top of its bank', () => {
  const ring = town.buildings.find(([id]) => id === railOffice)[1].map(p => railLocal(...p))
  for (const [k, middle, size] of [[0, duty.u, duty.long], [1, duty.w, duty.deep]]) {
    const all = ring.map(p => p[k]), low = Math.min(...all), high = Math.max(...all)
    assert.ok(Math.abs((low + high) / 2 - middle) < .4 && Math.abs(high - low - size) < 1)
  }
  for (let u = 136; u < 158; u += 2) {
    const front = rise(u, -12.8)
    assert.ok(front > 2.6 && front < duty.floor, `${u}: ${front}`)
    // The yard behind is higher, but stays below the window sills.
    assert.ok(rise(u, -25.6) < duty.floor + windows.yard[0][2] - .2)
  }
  assert.ok(duty.high > duty.wall && Math.max(...Object.values(windows).flat().map(w => w[3])) < duty.wall)
  for (const [side, long] of [['track', duty.long], ['yard', duty.long], ['north', duty.deep], ['south', duty.deep]]) {
    const row = side === 'south' ? [...windows.south, door] : windows[side]
    row.forEach(([u, w], i) => {
      assert.ok(u - w / 2 > .4 && u + w / 2 < long - .4)
      if (i) assert.ok(u - w / 2 > row[i - 1][0] + row[i - 1][1] / 2 + .3)
    })
  }
})

test('the bank follows the survey: level by the platform, three metres at the office, nearly four in the yards', () => {
  for (const u of [138, 146, 160, 180, 200]) {
    assert.ok(Math.abs(rise(u, 1)) < .02)
    let last = -1
    for (let w = -2; w > -34; w -= 1) { const h = rise(u, w); assert.ok(h > last - .12, `${u},${w}`); last = h }
  }
  for (const [u, w, survey] of [[176, -8, 1.6], [184, -12, 2.3], [192, -16, 3.3], [200, -20, 3.7], [152, -38, 3.9], [144, -44, 3.8], [168, -44, 3.9]])
    assert.ok(Math.abs(rise(u, w) - survey) < .55, `${u},${w}: ${rise(u, w)}`)
  // The tracks, the platform and the old toilets keep their level.
  for (let u = -100; u < 300; u += 9) for (const w of [0, 4, 10, 20]) if (u < 205) assert.equal(bankRise(u, w), 0)
  for (const [x, z] of formerToilets.ring) assert.ok(H(x, z) - datum < .75)
  for (const step of stationSteps) assert.equal(stationFloor(step.x, step.z, H(step.x, step.z)), datum + step.rise)
  const plot = byTracks[0].ring.map(p => H(...p))
  assert.ok(Math.min(...plot) > datum + 3.5 && Math.max(...plot) - Math.min(...plot) < .2)
})

test('sixteen even steps lie on the slope and lead from the platform to the office', () => {
  assert.equal(treads.length, 19)
  assert.equal(treads[0][2], lower)
  assert.ok(Math.abs(flightTop - 2.9) < .05)
  treads.forEach(([from, to, y], i) => {
    if (i) { assert.ok(Math.abs(from - treads[i - 1][1]) < 1e-9); assert.ok(y - treads[i - 1][2] < flight.rise + 1e-9) }
    for (const du of [-.8, 0, .8]) for (const out of [from + .01, (from + to) / 2, to - .01]) {
      const ground = rise(flight.u + du, -out)
      assert.ok(ground < y + .12, `ground over the step at ${out}: ${ground} ${y}`)
      assert.ok(i === 0 || ground > y - .7, `step in the air at ${out}: ${ground} ${y}`)
      assert.equal(stationSurface(flight.u + du, -out), y)
    }
  })
  assert.equal(stationSurface(flight.u + 1, -8), 0)
  for (const out of handrail.posts) assert.ok(flightLine(out) >= lower && flightLine(out) <= flightTop)
})

test('walk up the steps between the handrails, past the door and round to the yard', () => {
  const [x, z] = railPoint(159, -1), s = { mode: 'walk', season: 1, x, z, yaw: 0, pitch: 0 }
  const floor = (x, z) => stationFloor(x, z, H(x, z)), player = walker(town, s, true, floor, H)
  assert.ok(!player.start(x, z, 0).error)
  for (const [u, w] of [[160.5, -1.4], [160.5, -4], [160.5, -13.4], [160.4, -18], [160.2, -24.5], [158, -27.6], [146, -27.6], [131, -27.5]]) {
    const [X, Z] = railPoint(u, w), left = () => Math.hypot(s.x - X, s.z - Z)
    for (let i = 0; i < 400 && left() > .4; i++) { s.yaw = Math.atan2(s.x - X, s.z - Z); player.step(.05, 0, -1, false) }
    assert.ok(left() <= .4, `stopped at ${railLocal(s.x, s.z)} before ${u},${w}`)
  }
  for (const k of [-1, 1]) assert.ok(player.start(...railPoint(flight.u + k * handrail.off, -(flight.from + flightEnd) / 2), 0).error)
  assert.ok(player.start(...railPoint(duty.u, duty.w), 0).error)
})

test('flowers, trees and poles of the bank keep clear of the steps, the walls and the road', () => {
  const roads = roadIndex(town.roads)
  for (const [u, w, r] of [...bowls.map(p => [...p, .6]), ...dutyTrees.map(([u, w]) => [u, w, .15]), ...wirePosts.slice(5).map(p => [...p, .2]),
    ...bed.u.flatMap(u => bed.w.map(w => [u, w, .1]))]) {
    assert.ok(Math.abs(u - flight.u) > flight.half + r || w < -flight.reach - r, `on the steps: ${u},${w}`)
    assert.ok(Math.abs(u - duty.u) > duty.long / 2 + r || Math.abs(w - duty.w) > duty.deep / 2 + r, `in the wall: ${u},${w}`)
    assert.ok(!roads.blocked(...railPoint(u, w), null, r), `on a road: ${u},${w}`)
  }
  assert.equal(wirePosts.length, 7)
  assert.ok(deck > lower)
})
