import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { places } from '../src/places.js'
import { walker } from '../src/walk.js'
import {
  bay, bays, birches, courtLevel, fencedYard, forecourt, forecourtLevel, front, gradeHospital, groundFloor,
  hospitalCoords, hospitalFloor, hospitalId, hospitalPoint, hospitalYardId, lampPole, onHospital, outside,
  pavingLift, porchLevel, porches, rearApron, retaining, serviceCourt, throat, yardHut,
} from '../src/hospitalPlan.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const source = new Int16Array(file.buffer, file.byteOffset, file.length / 2)
const raw = source.slice()
gradeHospital(raw)
const H = sampler(raw), before = sampler(source)
const floor = (x, z) => hospitalFloor(x, z, H(x, z))
const ring = id => town.buildings.find(([ref]) => ref === id)[1]
// Walking bearing for a direction in the plan's own axes.
const facing = (u, w) => {
  const [x, z] = hospitalPoint(0, 0), [X, Z] = hospitalPoint(u, w)
  return Math.atan2(x - X, z - Z)
}
function visitor(u, w, yaw) {
  const [x, z] = hospitalPoint(u, w), s = { x, z, yaw }
  const player = walker(town, s, true, floor, H)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  return { s, player, at: () => hospitalCoords(s.x, s.z), height: () => player.surface(s.x, s.z) }
}
function* inside(shape, step = 0.6) {
  const us = shape.map(p => p[0]), ws = shape.map(p => p[1])
  for (let u = Math.min(...us); u <= Math.max(...us); u += step)
    for (let w = Math.min(...ws); w <= Math.max(...ws); w += step)
      if (!outside(shape, u, w)) yield [u, w]
}

test('the hospital plan follows its mapped footprint and the yard outline', () => {
  for (const [x, z] of ring(hospitalId)) {
    const [u, w] = hospitalCoords(x, z)
    assert.ok(Math.min(Math.abs(u), Math.abs(u - front.length)) < 0.45, `end ${u}`)
    assert.ok(Math.min(Math.abs(w), Math.abs(w + front.depth)) < 0.45, `side ${w}`)
  }
  for (const [u, w] of fencedYard) {
    const [x, z] = hospitalPoint(u, w)
    assert.ok(ring(hospitalYardId).some(([X, Z]) => Math.hypot(x - X, z - Z) < 0.3))
  }
  const [u, w] = hospitalCoords(yardHut.x, yardHut.z)
  assert.equal(outside(fencedYard, u, w), 0)
  assert.ok(Math.abs(bays * bay - front.length) < 1e-9)
})

test('the forecourt is one even plane above the terrain and the service court is lower', () => {
  for (const shape of forecourt)
    for (const [u, w] of inside(shape)) {
      const p = hospitalPoint(u, w), slab = forecourtLevel(u) + pavingLift
      assert.ok(H(...p) < slab - 0.03, `terrain through the slab at ${u},${w}: ${H(...p) - slab}`)
      assert.ok(floor(...p) >= slab - 1e-9)
    }
  for (const [u, w] of inside(serviceCourt[0]))
    if (u > 44) assert.ok(Math.abs(H(...hospitalPoint(u, w)) - courtLevel) < 0.12, `${u},${w}`)
  assert.ok(forecourtLevel(retaining[0][0]) - courtLevel > 2)
})

test('grading stays within the grounds and every drive keeps a gentle slope', () => {
  const n = Math.sqrt(raw.length)
  for (let k = 0; k < raw.length; k++) {
    if (raw[k] === source[k]) continue
    const [u, w] = hospitalCoords((k % n) * 4 - 2800, Math.floor(k / n) * 4 - 2800)
    assert.ok(u > -14 && u < front.length + 14 && w > -24 && w < 41, `${u},${w}`)
  }
  let changed = 0
  for (const [line, , , name] of town.roads)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1], [X, Z] = line[j], length = Math.hypot(X - x, Z - z)
      const at = d => [x + (X - x) * d / length, z + (Z - z) * d / length]
      for (let d = 0; d + 3 <= length; d += 0.5) {
        const grade = ground => Math.abs(ground(...at(d + 3)) - ground(...at(d))) / 3
        if (Math.abs(grade(H) - grade(before)) < 0.005) continue
        changed++
        assert.ok(grade(H) < 0.15, `${name} ${at(d)} ${grade(before)} -> ${grade(H)}`)
      }
    }
  assert.ok(changed, 'the drives reach the hospital')
})

test('visitors can walk from the forecourt to the doors without jumping', () => {
  for (const [p, from] of [[porches[0], 7], [porches[1], 7], [porches[2], 7]]) {
    const u = (p.left + p.right) / 2
    const { player, at, height } = visitor(u, from, facing(0, -1))
    let last = height()
    for (let i = 0; i < 90 && at()[1] > 0.6; i++) {
      player.step(0.05, 0, -1, false)
      assert.ok(Math.abs(height() - last) < 0.37, `step of ${height() - last} at ${at()}`)
      last = height()
    }
    const [x, w] = at()
    assert.ok(Math.abs(x - u) < 0.1 && w < 0.75 && w > 0, `${x},${w}`)
    assert.ok(Math.abs(last - p.top) < 1e-6)
    assert.ok(groundFloor - p.top >= 0 && groundFloor - p.top < 0.06)
    for (let d = 0; d < p.landing + p.treads * p.run; d += 0.05) {
      const rise = porchLevel(p, d) - porchLevel(p, d + 0.05)
      assert.ok(rise > -1e-9 && rise < 0.18)
    }
    assert.ok(p.top - p.rise * (p.treads + 1) <= floor(...hospitalPoint(u, p.landing + p.treads * p.run + 0.1)) + 0.03)
  }
})

test('the parapet, walls, lamp and birches stop walkers', () => {
  const west = visitor(38, 5, facing(1, 0))
  west.player.step(3, 0, -1, false)
  // Walking on slides along it, for it stands askew.
  const [[u, w], [U, W]] = retaining
  assert.ok(west.at()[0] < u + (U - u) * (west.at()[1] - w) / (W - w), `through the parapet at ${west.at()}`)
  assert.ok(west.height() > forecourtLevel(38) - 0.2)
  const wall = visitor(20, 5, facing(0, -1))
  wall.player.step(3, 0, -1, false)
  assert.ok(wall.at()[1] > 0.3 && wall.at()[1] < 0.6)
  const player = walker(town, {}, true, floor, H)
  for (const p of [lampPole, ...birches]) assert.ok(player.start(...hospitalPoint(...p), 0).error)
  // The lower yard is reached along its own drive, clear to the back wall.
  const yard = visitor(52, 22, facing(0, -1))
  yard.player.step(8, 0, -1, false)
  assert.ok(yard.at()[1] < 0.7, String(yard.at()))
})

test('planting stays off the paving, building and enclosure', () => {
  for (const shape of [...forecourt, ...serviceCourt, rearApron, throat, fencedYard])
    for (const p of inside(shape, 1.3)) assert.ok(onHospital(...hospitalPoint(...p)))
  assert.ok(onHospital(...hospitalPoint(40, -7)))
  for (const p of [[-8, 4], [30, 16], [40, -21], [70, 14]]) assert.equal(onHospital(...hospitalPoint(...p), 0.5), false)
  for (const p of birches) assert.equal(onHospital(...hospitalPoint(...p)), false)
})

test('both hospital viewpoints stand on the forecourt and face the building', () => {
  const place = places.find(p => p.id === 'hospital')
  const player = walker(town, {}, true, floor, H)
  for (const { walk, heading } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    const [u, w] = hospitalCoords(...walk)
    assert.ok(forecourt.some(shape => !outside(shape, u, w)))
    const a = heading * Math.PI / 180
    const [U, W] = hospitalCoords(walk[0] + Math.sin(a), walk[1] - Math.cos(a))
    assert.ok(U > u && W < w + 0.1)
  }
})
