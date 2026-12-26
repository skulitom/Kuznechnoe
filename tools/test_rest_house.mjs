import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { eastMap } from '../src/eastRidge.js'
import { parked } from '../src/eastLayout.js'
import { outside } from '../src/hospitalPlan.js'
import { sampler } from '../src/landscape.js'
import { places } from '../src/places.js'
import { restPorch } from '../src/restHouse.js'
import { walker } from '../src/walk.js'
import {
  backWindows, bench, birches, door, eaves, endWindows, front, frontWindows, groundLevel, levels, onRestHouse, onTurning,
  pavingLift, porch, porchLevel, restCoords, restGrove, restHouseFloor, restHouseId, restPoint, ridge, roofAt, saplings, sideDoor,
  stairWindows, storey, tower, towerRoof, turning, visitorCar,
} from '../src/restHousePlan.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const H = sampler(new Int16Array(file.buffer, file.byteOffset, file.length / 2))
const floor = (x, z) => restHouseFloor(x, z, H(x, z))
const ring = town.buildings.find(([id]) => id === restHouseId)[1]
const facing = (u, w) => {
  const [x, z] = restPoint(0, 0), [X, Z] = restPoint(u, w)
  return Math.atan2(x - X, z - Z)
}
function visitor(u, w, yaw) {
  const [x, z] = restPoint(u, w), s = { x, z, yaw }
  const player = walker(town, s, true, floor, H)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  return { s, player, at: () => restCoords(s.x, s.z), height: () => player.surface(s.x, s.z) }
}

test('the rest house follows its mapped outline, apart from the narrower tower', () => {
  for (const [x, z] of ring) {
    const [u, w] = restCoords(x, z)
    assert.ok(Math.min(Math.abs(w), Math.abs(w + front.depth), Math.abs(w - tower.out)) < 0.08, `side ${w}`)
    if (w < -1) assert.ok(Math.min(Math.abs(u), Math.abs(u - front.length)) < 0.08, `end ${u}`)
  }
  const mapped = ring.map(p => restCoords(...p)).filter(p => p[1] > 1).map(p => p[0])
  assert.ok(Math.abs(Math.min(...mapped) - tower.left) < 0.15)
  assert.ok(tower.right < Math.max(...mapped) && door[0] > tower.right)
})

test('windows and doors fit their walls without touching one another', () => {
  const spans = (centres, extra = []) => [...centres.map(c => [c - 0.65, c + 0.65]), ...extra].sort((a, b) => a[0] - b[0])
  const doors = [[door], []]
  frontWindows.forEach((centres, i) => {
    const row = spans(centres, [[tower.left, tower.right], ...doors[i]])
    row.forEach(([l], k) => assert.ok(l > (k ? row[k - 1][1] : 0) + 0.1, `front ${i} at ${l}`))
    assert.ok(row.at(-1)[1] < front.length - 0.3)
  })
  for (const [list, length] of [[backWindows, front.length], [endWindows, front.depth]])
    list.forEach((centres, i) => {
      const row = spans(centres, list === backWindows && !i ? [sideDoor] : [])
      row.forEach(([l], k) => assert.ok(l > (k ? row[k - 1][1] : 0) + 0.3))
      assert.ok(row.at(-1)[1] < length - 0.3)
    })
  assert.ok(levels[0][1] < storey && levels[1][0] > storey && levels[1][1] < eaves - 0.4)
  stairWindows.forEach(([sill, head], i) => assert.ok(sill > (i ? stairWindows[i - 1][1] + 0.2 : 0.6) && head < tower.brick))
})

test('the tower rises above the eaves but stays below the main ridge', () => {
  assert.ok(Math.abs(roofAt(0) - eaves) < 1e-9)
  assert.ok(tower.brick > eaves && tower.ridge > tower.brick && tower.ridge < ridge)
  assert.ok(towerRoof(tower.left) > tower.brick)
})

test('the porch folds meet the sloping roof and all tread caps follow the walking surface', () => {
  const boxes = [], sides = [], roofs = []
  const main = { local: (...p) => p, box: (...b) => boxes.push(b) }
  restPorch(main, { face: p => sides.push(p) }, { face: p => roofs.push(p) }, () => {})
  assert.equal(roofs.length, 1)
  const [[l, peak, reach], [r, foot]] = roofs[0]
  assert.equal(l, tower.right)
  assert.ok(r >= porch.right && reach > porch.landing && peak > foot)
  const folds = sides.filter(points => points.some(p => p[2] > reach))
  assert.ok(folds.length > 2)
  for (const face of folds) {
    for (const [x, y] of face) {
      const roof = peak + (x - l) / (r - l) * (foot - peak)
      assert.ok(y <= roof + 1e-6 && y > porch.top - groundLevel + 2.1)
    }
  }
  const caps = boxes.filter(([, y, , w, h, d]) => y < 1 && w >= porch.right - porch.left && h < .1 && d >= porch.run)
  assert.equal(caps.length, porch.treads + 1)
  for (const [, y, w, , h] of caps)
    assert.ok(Math.abs(y + h / 2 + groundLevel - porchLevel(w)) < 1e-6)
})

test('visitors can walk from the drive up the steps to the entrance', () => {
  const centre = (door[0] + door[1]) / 2
  const { player, at, height } = visitor(centre, 9, facing(0, -1))
  let last = height()
  for (let i = 0; i < 120 && at()[1] > 0.6; i++) {
    player.step(0.05, 0, -1, false)
    assert.ok(Math.abs(height() - last) < 0.37, `step of ${height() - last} at ${at()}`)
    last = height()
  }
  const [u, w] = at()
  assert.ok(Math.abs(u - centre) < 0.1 && w > 0 && w < 0.75, `${u},${w}`)
  assert.ok(Math.abs(last - porch.top) < 1e-6)
  for (let d = 0; d < porch.landing + porch.treads * porch.run; d += 0.05) {
    const rise = porchLevel(d) - porchLevel(d + 0.05)
    assert.ok(rise > -1e-9 && rise < 0.2)
  }
})

test('the walls, tower, bench and parked car stop walkers', () => {
  const wall = visitor(6, 4, facing(0, -1))
  wall.player.step(3, 0, -1, false)
  assert.ok(wall.at()[1] > 0.3 && wall.at()[1] < 0.6, String(wall.at()))
  const nose = visitor(12.9, 5, facing(0, -1))
  nose.player.step(3, 0, -1, false)
  assert.ok(nose.at()[1] > tower.out + 0.2, String(nose.at()))
  const player = walker(town, {}, true, floor, H)
  assert.ok(player.start(...bench.slice(0, 2), 0).error)
  assert.ok(parked.includes(visitorCar) && player.start(...visitorCar.slice(0, 2), 0).error)
  // The drive carries on past the car towards the far end of the house.
  const past = visitor(13.5, 6.3, facing(1, 0))
  past.player.step(4, 0, -1, false)
  assert.ok(past.at()[0] > 21, String(past.at()))
})

test('the turning area joins the drive, and planting stays off it', () => {
  const drive = town.roads.filter(([line]) => line.some(([x, z]) => outside(turning[0], ...restCoords(x, z)) === 0))
  assert.equal(drive.length, 1)
  for (const shape of turning)
    for (const [u, w] of shape) {
      const inner = shape.reduce((s, p) => [s[0] + p[0] / shape.length, s[1] + p[1] / shape.length], [0, 0])
      const p = restPoint(u + (inner[0] - u) * 0.02, w + (inner[1] - w) * 0.02)
      assert.ok(onRestHouse(...p) && onTurning(...restCoords(...p)))
      if (w > 2.2) assert.ok(Math.abs(floor(...p) - H(...p) - pavingLift) < 1e-9)
    }
  assert.ok(onRestHouse(...restPoint(14, -6)))
  for (const p of [[6, 7], [-3, -4], [24, 9]]) assert.equal(onRestHouse(...restPoint(...p)), false)
  for (const p of [...birches, ...saplings]) assert.equal(onRestHouse(...restPoint(...p), 0.5), false)
  assert.ok(restGrove(...restPoint(10, -25)) > 0 && restGrove(...restPoint(10, -25)) < restGrove(...restPoint(5, 30)))
  assert.equal(restGrove(900, 900), 0)
})

test('the entrance landing meets the ground at every step', () => {
  for (const u of [porch.left + 0.1, porch.right - 0.1])
    assert.ok(porchLevel(9) - floor(...restPoint(u, 2.1)) < 0.4)
  assert.ok(Math.abs(groundLevel - H(...restPoint(14.4, 2))) < 0.1)
})

test('both rest house viewpoints stand clear and face the building', () => {
  const place = places.find(p => p.id === 'resthouse')
  const player = walker(town, {}, true, floor, H)
  for (const { walk, heading } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    const a = heading * Math.PI / 180
    const ahead = d => restCoords(walk[0] + d * Math.sin(a), walk[1] - d * Math.cos(a))
    const hit = Array.from({ length: 60 }, (_, i) => ahead(i / 2))
      .some(([u, w]) => u > 1 && u < front.length && w < 0 && w > -front.depth)
    assert.ok(hit, `${walk} looks past the house`)
  }
})
