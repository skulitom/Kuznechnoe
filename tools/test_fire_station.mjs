import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { audit } from './check_grades.mjs'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import { walker } from '../src/walk.js'
import {
  annex, annexRoof, base, chest, doors, entrance, fencePosts, fireStationFloor, fireStationId, fireStationPlot, flagpoles,
  forecourt, front, garden, gardenLevel, gardenTrees, gate, gradeFireStation, landing, main, mainRoof, oldAsphalt,
  onFireStation, outside, parapet, pavingLift, ridge, southWall, stair, stairEnd, stationCars, stationCoords,
  stationGrounds, stationPoint, streetLamps, streetPole, treadLevel, trees, wallCorner, westWall, yard, yardLevel, yieldSign,
} from '../src/fireStationPlan.js'

const mapped = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const town = eastMap(structuredClone(mapped))
const file = readFileSync('public/geo/height.bin')
const source = new Int16Array(file.buffer, file.byteOffset, file.length / 2)
const raw = source.slice()
gradeFireStation(raw)
const H = sampler(raw), before = sampler(source)
const floor = (x, z) => fireStationFloor(x, z, H(x, z))
const paved = [...forecourt, ...oldAsphalt]
const on = (shapes, u, w) => shapes.some(shape => !outside(shape, u, w))
// Walking bearing for a direction in the plan's own axes.
const facing = (u, w) => {
  const [x, z] = stationPoint(0, 0), [X, Z] = stationPoint(u, w)
  return Math.atan2(x - X, z - Z)
}
function visitor(u, w, yaw) {
  const [x, z] = stationPoint(u, w), s = { x, z, yaw }
  const player = walker(town, s, true, floor, H)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  return { s, player, at: () => stationCoords(s.x, s.z), height: () => player.surface(s.x, s.z) }
}
// Follow a list of points and check every step of the way.
function follow(points) {
  const { s, player, at, height } = visitor(...points[0], 0)
  let last = height()
  for (const [u, w] of points.slice(1)) {
    for (let i = 0; i < 400; i++) {
      const [p, q] = at()
      if (Math.hypot(u - p, w - q) < 0.2) break
      s.yaw = facing(u - p, w - q)
      player.step(0.04, 0, -1, false)
      assert.ok(Math.abs(height() - last) < 0.37, `step of ${height() - last} at ${at()}`)
      last = height()
    }
    assert.ok(Math.hypot(u - at()[0], w - at()[1]) < 0.2, `stopped at ${at()} on the way to ${u},${w}`)
  }
  return last
}
function* inside(shape, step = 0.6) {
  const us = shape.map(p => p[0]), ws = shape.map(p => p[1])
  for (let u = Math.min(...us); u <= Math.max(...us); u += step)
    for (let w = Math.min(...ws); w <= Math.max(...ws); w += step)
      if (!outside(shape, u, w)) yield [u, w]
}

test('the station follows its mapped footprint and the doors fit the front', () => {
  const corners = [[0, 0], [annex.right, 0], [annex.right, -annex.depth], [main.length, -annex.depth], [main.length, -main.depth], [0, -main.depth]]
  const [, ring] = town.buildings.find(([id]) => id === fireStationId)
  for (const [x, z] of ring) {
    const [u, w] = stationCoords(x, z)
    assert.ok(corners.some(([U, W]) => Math.hypot(U - u, W - w) < 0.9), `corner ${u},${w}`)
  }
  let last = 0
  for (const [l, r, , top] of [doors.old, doors.first, doors.second]) {
    assert.ok(l > last && r > l && r < annex.right)
    assert.ok(top < (r > main.length ? annexRoof(r) : mainRoof(l)))
    last = r
  }
  assert.ok(ridge.y > annexRoof(main.length))
})

test('the drive, yard and garden cover the graded ground', () => {
  for (const shape of paved)
    for (const [u, w] of inside(shape)) {
      const p = stationPoint(u, w)
      if (on(yard, u, w)) continue
      assert.ok(Math.abs(floor(...p) - H(...p) - pavingLift) < 1e-9, `${u},${w}`)
      // Fire engines leave over a level apron.
      if (u > 0 && u < annex.right && w > 0 && w < 1.2) assert.ok(Math.abs(H(...p) - base) < 0.09, `apron ${u},${w}: ${H(...p) - base}`)
    }
  for (const [shapes, level] of [[yard, yardLevel], [garden, gardenLevel]])
    for (const shape of shapes)
      for (const [u, w] of inside(shape, 0.45)) {
        const p = stationPoint(u, w)
        assert.ok(H(...p) < base + level - 0.03, `ground through the slab at ${u},${w}`)
        // Slabs share their edges, and a walker stands on one of the two.
        assert.ok(floor(...p) >= base + yardLevel - 1e-9 && floor(...p) <= base + Math.max(level, entrance.step) + 1e-9)
      }
  // The drive dips toward the steps. It still meets the yard at a low edge.
  for (let u = annex.right; u < 25.3; u += 0.2) {
    const rise = floor(...stationPoint(u, -10.1)) - floor(...stationPoint(u, -9.9))
    assert.ok(rise > -0.03 && rise < 0.25, `edge of ${rise} at ${u}`)
  }
  // The retaining wall holds the garden well above the street.
  const [u, w] = wallCorner
  assert.ok(base - H(...stationPoint(u + 0.6, w - 0.6)) > 1.2)
})

test('grading stays on the plot and the roads keep gentle slopes', () => {
  const n = Math.sqrt(raw.length)
  for (let k = 0; k < raw.length; k++) {
    if (raw[k] === source[k]) continue
    const [u, w] = stationCoords((k % n) * 4 - 2800, Math.floor(k / n) * 4 - 2800)
    assert.ok(u > -14 && u < 44 && w > -41 && w < 24, `${u},${w}`)
  }
  for (const [line, , , name] of town.roads)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1], [X, Z] = line[j], length = Math.hypot(X - x, Z - z)
      const at = d => [x + (X - x) * d / length, z + (Z - z) * d / length]
      for (let d = 0; d + 3 <= length; d += 0.5) {
        const grade = ground => Math.abs(ground(...at(d + 3)) - ground(...at(d))) / 3
        if (Math.abs(grade(H) - grade(before)) < 0.005) continue
        assert.ok(grade(H) < 0.15, `${name} ${at(d)} ${grade(before)} -> ${grade(H)}`)
      }
    }
})

test('both streets stay level from side to side where they were moved', () => {
  const { issues } = audit(town, H)
  for (const id of [15, 137]) {
    const [, , , , across, where, grade, , bump] = issues.find(([i]) => i === id)
    assert.ok(across <= 0.18 && grade < 0.09 && bump <= 0.05, `${id}: ${across} at ${where}, ${grade}, ${bump}`)
  }
})

test('Sadovaya clears the retaining wall and still joins the side street', () => {
  const [lane] = town.roads.find(([line]) => line[0][0] === 1249.8 && line[0][1] === -147.8)
  const [, side] = [lane, town.roads.find(([line]) => line.at(-1)[0] === 1389.8 && line.at(-1)[1] === -192.8)[0]]
  assert.ok(lane.some(([x, z]) => Math.hypot(x - side[0][0], z - side[0][1]) < 1e-9))
  const sadovaya = town.roads.find(([line]) => line[0][0] === 1029.1 && line[0][1] === -348.2)[0]
  assert.ok(lane.some(([x, z]) => Math.hypot(x - sadovaya.at(-1)[0], z - sadovaya.at(-1)[1]) < 1e-9))
  const [[near, foot], [far, end]] = southWall
  const face = u => foot + (end - foot) * (u - near) / (far - near)
  for (const line of [lane, side])
    for (let j = 1; j < line.length; j++)
      for (let t = 0; t <= 1; t += 0.05) {
        const [u, w] = stationCoords(...line[j - 1].map((v, i) => v + (line[j][i] - v) * t))
        if (u > -0.2 && u < wallCorner[0] + 1 && w < 0) assert.ok(w < face(u) - 2.2, `wall in the street at ${u},${w}`)
        if (w > wallCorner[1] && w < stair.near) assert.ok(u > stairEnd + 2, `steps in the lane at ${u},${w}`)
      }
  // Only the three roads around the plot move.
  const moved = mapped.roads.filter(([line]) => !town.roads.some(([other]) => String(other) === String(line)))
  assert.ok(moved.filter(([line]) => line.some(([x, z]) => fireStationPlot(x, z) || Math.hypot(x - 1290, z + 245) < 40)).length <= 3)
})

test('visitors reach every door, the yard and the steps on foot', () => {
  const wait = 0.75
  for (const [l, r] of [doors.first, doors.second]) {
    const u = (l + r) / 2
    assert.ok(Math.abs(follow([[u, 16], [u, wait]]) - base) < 0.2)
  }
  // Past both parked cars to the boarded gate.
  const edge = doors.old[1] - 0.2
  follow([[9, 9], [7.4, 1.1], [edge, 0.7]])
  // Along the drive, through the yard to the staff door.
  const door = (entrance.near + entrance.far) / 2
  const height = follow([[23, 12], [23, -10.8], [18, -14], [15.4, door], [main.length + 0.6, door]])
  assert.ok(Math.abs(height - base - entrance.step) < 1e-6)
  // Up from Sadovaya through the open gate.
  const middle = (stair.near + stair.far) / 2
  const top = follow([[stairEnd + 1.2, middle], [stair.top - 0.7, middle], [22, -13.5]])
  assert.ok(Math.abs(top - base - yardLevel) < 1e-6)
  for (let u = stair.top + 0.01; u < stairEnd; u += 0.02)
    assert.ok(Math.abs(treadLevel(u) - treadLevel(u + 0.02)) <= stair.rise + 1e-9)
})

test('walls, fences, trunks and poles stop walkers', () => {
  const wall = visitor(6.8, 5, facing(0, -1))
  wall.player.step(3, 0, -1, false)
  assert.ok(wall.at()[1] > 0.3 && wall.at()[1] < 0.6, String(wall.at()))
  const drive = visitor(23.5, -5, facing(1, 0))
  drive.player.step(3, 0, -1, false)
  assert.ok(drive.at()[0] < fencePosts[2][0], `through the fence at ${drive.at()}`)
  // A visitor in the yard cannot drop two metres into the street.
  const corner = visitor(23, -16, facing(1, -0.25))
  corner.player.step(4, 0, -1, false)
  assert.ok(corner.at()[0] < westWall[1][0] + 0.6 && corner.height() > base - 0.1, String(corner.at()))
  assert.ok(parapet > 0.5 && gate.height > 1.8)
  const player = walker(town, {}, true, floor, H)
  for (const p of [streetPole, yieldSign, ...flagpoles, ...streetLamps, chest]) assert.ok(player.start(...stationPoint(p[0], p[1]), 0).error, String(p))
  for (const p of [...trees, ...gardenTrees].filter(([, , h]) => h > 5.5)) assert.ok(player.start(...stationPoint(p[0], p[1]), 0).error, String(p))
})

test('planting, lamps and cars leave the drives and working doors clear', () => {
  for (const shape of [...paved, ...yard, ...garden, landing])
    for (const p of inside(shape, 1.3)) assert.ok(onFireStation(...stationPoint(...p)))
  assert.ok(onFireStation(...stationPoint(7, -9)) && onFireStation(...stationPoint(17, -5)))
  for (const [u, w] of trees) {
    const p = stationPoint(u, w)
    assert.equal(onFireStation(...p), false, `trunk on the paving at ${u},${w}`)
  }
  for (const p of [[-3, -8], [28, 5], [30, -18]]) assert.ok(stationGrounds(...stationPoint(...p)))
  assert.equal(stationGrounds(...stationPoint(10, 40)), false)
  for (const [x, z] of roadLampSites(town.roads)) {
    if (Math.hypot(x - front.x, z - front.z) > 60) continue
    assert.equal(onFireStation(x, z, 1), false, `street lamp on the apron at ${stationCoords(x, z)}`)
  }
  for (const [x, z] of stationCars) {
    const [u] = stationCoords(x, z)
    assert.ok(u + 2.3 < doors.first[0] || u - 2.3 > 26)
  }
})

test('both fire station viewpoints stand on the paving and face the building', () => {
  const place = places.at(-1)
  assert.equal(place.id, 'fire-station')
  const player = walker(town, {}, true, floor, H)
  for (const { walk, heading } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    const [u, w] = stationCoords(...walk)
    assert.ok(on([...paved, ...yard], u, w), `${u},${w}`)
    const a = heading * Math.PI / 180, ray = d => stationCoords(walk[0] + Math.sin(a) * d, walk[1] - Math.cos(a) * d)
    assert.ok(Array.from({ length: 60 }, (_, i) => ray(i / 2)).some(([U, W]) =>
      U > 0 && W < 0 && (U < main.length && W > -main.depth || U < annex.right && W > -annex.depth)), 'looks past the station')
  }
})
