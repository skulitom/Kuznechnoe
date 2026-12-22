import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { audit } from './check_grades.mjs'
import { parked as cars } from '../src/eastLayout.js'
import { eastMap } from '../src/eastRidge.js'
import { sampler } from '../src/landscape.js'
import { roadIndex } from '../src/roads.js'
import { channels } from '../src/streams.js'
import { roadLampSites } from '../src/lampPosts.js'
import { places } from '../src/places.js'
import { walker } from '../src/walk.js'
import {
  hotel, hotelPath, hotelStep, hotelTrees, serviceHouse, serviceTrees, vergePost,
  annex, attic, beds, cornerCars, cornerFloor, cornerPlot, cornerShops, cornerTrees, crates, drive, everest, everestDoor, everestWindows,
  fruitTrees, gradeTsentralnaya, greenhouses, grocery, groceryDoor, groceryWindows, muddyTrack, onCorner, outside, outsideYard,
  pavingLift, poles, porches, porchTrack, veranda, workshop, workshopDoor, workshopWindows, yard, yardLevel,
} from '../src/tsentralnayaPlan.js'

const town = eastMap(JSON.parse(readFileSync('public/geo/town.json', 'utf8')))
const file = readFileSync('public/geo/height.bin')
const source = new Int16Array(file.buffer, file.byteOffset, file.length / 2)
const raw = source.slice()
gradeTsentralnaya(raw)
const H = sampler(raw), before = sampler(source)
const floor = (x, z) => cornerFloor(x, z, H(x, z))
const paved = [...yard, ...drive]
const on = (x, z) => paved.some(ring => !outside(ring, x, z))
const shops = [workshop, grocery, everest]

function visitor(x, z, yaw = 0) {
  const s = { x, z, yaw }, player = walker(town, s, true, floor, H)
  assert.deepEqual(player.start(x, z, 0), { x, z })
  return { s, player, height: () => player.surface(s.x, s.z) }
}
// Follow a list of points and check every step of the way.
function follow(points) {
  const { s, player, height } = visitor(...points[0])
  let last = height()
  for (const [x, z] of points.slice(1)) {
    for (let i = 0; i < 700 && Math.hypot(x - s.x, z - s.z) > 0.2; i++) {
      s.yaw = Math.atan2(s.x - x, s.z - z)
      player.step(0.04, 0, -1, false)
      assert.ok(Math.abs(height() - last) < 0.25, `step of ${height() - last} at ${s.x},${s.z}`)
      last = height()
    }
    assert.ok(Math.hypot(x - s.x, z - s.z) < 0.21, `stopped at ${s.x},${s.z} on the way to ${x},${z}`)
  }
  return last
}

test('the three buildings follow their mapped outlines', () => {
  for (const shop of shops) {
    const [, ring] = town.buildings.find(([id]) => id === shop.id)
    assert.ok(cornerShops.has(shop.id))
    for (const [x, z] of ring) {
      const [u, w] = shop.from(x, z)
      const edge = Math.min(Math.abs(u), Math.abs(u - shop.length), Math.abs(w), Math.abs(w + shop.depth))
      // The map cuts a step into the workshop, all of it inside the real walls.
      if (shop !== workshop) assert.ok(edge < 0.35, `${shop.id} ${u},${w}`)
      assert.ok(u > -0.35 && u < shop.length + 0.35 && w > -shop.depth - 0.35 && w < 0.35)
      const [X, Z] = shop.at(u, w)
      assert.ok(Math.hypot(X - x, Z - z) < 1e-3)
    }
  }
})

test('windows and doors fit their walls without touching one another', () => {
  const { southwest, southeast, northeast, northwest } = workshopWindows
  for (const [holes, length, top] of [
    [[...southwest, workshopDoor], workshop.length, 2.98], [southeast, annex.left, 2.98], [northeast, workshop.length, 2.98], [northwest, workshop.depth, 2.98],
    [[...groceryWindows, groceryDoor], grocery.length, grocery.brick], [[...everestWindows, everestDoor], everest.length, everest.eaves],
  ]) {
    const row = holes.toSorted((a, b) => a[0] - b[0])
    row.forEach(([l, r, lo, hi], i) => {
      assert.ok(l > (i ? row[i - 1][1] : 0) + 0.3 && r > l + 0.8 && hi > lo + 1 && hi < top, `${l}..${r}`)
    })
    assert.ok(row.at(-1)[1] < length - 0.3)
  }
  assert.ok(attic[2] > annex.high && annex.high < workshop.eaves && annex.low > veranda.eave && veranda.right < workshop.depth)
  for (const { place, left, right } of porches) {
    const [l, r] = place === grocery ? groceryDoor : everestDoor
    assert.ok(left < l && right > r)
  }
})

test('the ground meets every wall below the windows and covers the foundations', () => {
  for (const shop of shops) {
    const sides = [[0, 0, shop.length, 0], [shop.length, 0, shop.length, -shop.depth], [shop.length, -shop.depth, 0, -shop.depth], [0, -shop.depth, 0, 0]]
    for (const [u, w, U, W] of sides)
      for (let t = 0; t <= 1; t += 0.05) {
        const level = H(...shop.at(u + (U - u) * t, w + (W - w) * t)) - shop.base
        assert.ok(level < 0.45 && level > -0.72, `${shop.id}: ${level} at ${u + (U - u) * t},${w + (W - w) * t}`)
      }
  }
})

test('the yard falls gently from the lane to Tsentralnaya', () => {
  for (const ring of paved) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    for (let x = Math.min(...xs); x < Math.max(...xs); x += 0.7)
      for (let z = Math.min(...zs); z < Math.max(...zs); z += 0.7) {
        if (outside(ring, x, z)) continue
        assert.ok(onCorner(x, z))
        if (!porches.some(({ place }) => place.from(x, z)[1] < 2.1 && place.from(x, z)[1] > -0.3))
          assert.ok(Math.abs(floor(x, z) - H(x, z) - pavingLift) < 1e-9)
        if (yard.includes(ring)) assert.ok(Math.abs(H(x, z) - yardLevel(x, z)) < 0.25, `${H(x, z) - yardLevel(x, z)} at ${x},${z}`)
        if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => on(x + a, z + b))) assert.ok(Math.hypot(H(x + 1, z) - H(x - 1, z), H(x, z + 1) - H(x, z - 1)) / 2 < 0.135, `slope at ${x},${z}`)
      }
  }
})

test('grading stays on this corner and keeps the streets smooth', () => {
  const n = Math.sqrt(raw.length)
  for (let k = 0; k < raw.length; k++) {
    if (raw[k] === source[k]) continue
    const x = (k % n) * 4 - 2800, z = Math.floor(k / n) * 4 - 2800
    assert.ok(x > -128 && x < 76 && z > -300 && z < -138, `${x},${z}`)
    assert.ok(Math.abs(raw[k] - source[k]) < 420, `${(raw[k] - source[k]) / 100} m at ${x},${z}`)
  }
  for (const [line, , , name] of town.roads)
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1], [X, Z] = line[j], length = Math.hypot(X - x, Z - z)
      const at = d => [x + (X - x) * d / length, z + (Z - z) * d / length]
      for (let d = 0; d + 3 <= length; d += 0.5) {
        const grade = ground => Math.abs(ground(...at(d + 3)) - ground(...at(d))) / 3
        if (Math.abs(grade(H) - grade(before)) < 0.005) continue
        assert.ok(grade(H) < 0.155 || grade(H) < grade(before), `${name} ${at(d)} ${grade(before)} -> ${grade(H)}`)
      }
    }
  // The panoramas show the houses, the yard and Tsentralnaya almost level.
  const drop = ground => (ground(-55, -193) + ground(-96, -232)) / 2 - (ground(-49, -245) + ground(-22, -254)) / 2
  assert.ok(drop(H) > 1 && drop(H) < 2.9, `${drop(H)}`)
  // Cameras along the side street see the workshop eaves from these heights.
  for (const [x, z, below] of [[-26, -180.9, 0.3], [1, -203, 1.4], [15.7, -215.1, 1.7]])
    assert.ok(Math.abs(workshop.base - H(x, z) - below) < 0.5, `${x},${z} ${workshop.base - H(x, z)}`)
})

test('service roads stop at the yard and the drive clears shop 3А', () => {
  let trimmed = 0
  for (const [line] of town.roads) {
    const drawn = outsideYard(line)
    if (drawn === line) continue
    trimmed++
    assert.ok(on(...drawn.at(-1)), String(drawn.at(-1)))
    assert.deepEqual(drawn[0], line[0])
  }
  assert.equal(trimmed, 3)
  const [lane] = town.roads.find(([line]) => line[0][0] === -84.3 && line[0][1] === -207.6)
  for (const [x, z] of lane.slice(4)) {
    const [u] = grocery.from(x, z)
    assert.ok(u > grocery.length + 4, `${u}`)
    assert.ok(paved.some(ring => outside(ring, x, z) < 0.5), `${x},${z}`)
  }
})

test('visitors reach both shops from either entrance and the workshop porch', () => {
  const step = ({ place, left, right, top }) => {
    const point = place.at((left + right) / 2, 0.6)
    return { point, level: place.base + top }
  }
  const [food, high] = porches.map(step)
  assert.ok(Math.abs(follow([[-15.8, -258.2], [-22, -254.9], [-36, -249], [-47, -252], grocery.at(6.1, 4), food.point]) - food.level) < 1e-6)
  assert.ok(Math.abs(follow([muddyTrack[0], ...muddyTrack.slice(1), [-54, -254], everest.at(5.85, 4), high.point]) - high.level) < 1e-6)
  follow([porchTrack[0], ...porchTrack.slice(1)])
  // Along the lane between the houses, across the yard and out to the street.
  follow([[-73.8, -217.7], [-60, -231], [-50, -238], [-36, -249], [-22, -254.9]])
})

test('walls, greenhouses, trunks and poles stop walkers', () => {
  const player = walker(town, {}, true, floor, H)
  for (const shop of shops) {
    // Both groceries can be entered, so only their walls are solid.
    const spots = shop !== workshop ? [[0.1, -6], [shop.length - 0.1, -6], [2, -0.1], [shop.length / 2, 0.1 - shop.depth]] : [[shop.length / 2, -shop.depth / 2]]
    for (const at of spots) assert.ok(player.start(...shop.at(...at), 0).error, `${shop.id} ${at}`)
  }
  assert.ok(player.start(...workshop.at(workshop.length + 4.5, -11), 0).error, 'veranda')
  for (const [x, z] of [...greenhouses, ...crates, ...poles, ...cornerTrees.filter(([, , h]) => h > 8)]) assert.ok(player.start(x, z, 0).error, `${x},${z}`)
  // The step in the mapped outline of the workshop is not there in reality.
  const [x, z] = workshop.at(6, -2)
  assert.ok(player.start(x, z, 0).error)
})

test('trees, lamps and cars leave the yard and the doors clear', () => {
  for (const [x, z] of [...cornerTrees, ...fruitTrees, ...poles]) {
    assert.equal(onCorner(x, z, 0.15), false, `${x},${z}`)
    assert.ok(cornerPlot(x, z) || onCorner(x, z, 9), `${x},${z}`)
    for (const [line, width] of town.roads) {
      const drawn = outsideYard(line)
      for (let i = 1; i < drawn.length; i++) {
        const [a, b] = drawn[i - 1], du = drawn[i][0] - a, dw = drawn[i][1] - b
        const t = Math.min(1, Math.max(0, ((x - a) * du + (z - b) * dw) / (du * du + dw * dw)))
        assert.ok(Math.hypot(x - a - t * du, z - b - t * dw) > width / 2 + 0.3, `${x},${z} stands in the road from ${line[0]}`)
      }
    }
  }
  for (const [x, z] of [...greenhouses, ...beds]) assert.ok(cornerPlot(x, z) && !onCorner(x, z, 0.8), `${x},${z}`)
  for (const [x, z] of roadLampSites(town.roads)) assert.equal(onCorner(x, z, 0.4), false, `street lamp at ${x},${z}`)
  for (const [x, z] of cornerCars) {
    assert.ok(cars.some(([a, b]) => a === x && b === z))
    for (const { place, left, right } of porches) {
      const [u, w] = place.from(x, z)
      assert.ok(w < -4 || w > 5 || u < left - 2.6 || u > right + 2.6, `car at the door ${u},${w}`)
    }
  }
})

test('both viewpoints stand in the open and face a building', () => {
  const place = places.find(({ id }) => id === 'tsentralnaya')
  const player = walker(town, {}, true, floor, H)
  for (const { walk, heading } of [place, place.otherWalk]) {
    assert.deepEqual(player.start(...walk, 0), { x: walk[0], z: walk[1] })
    // Yaw from the viewpoint to the middle of a building, within the picture.
    const seen = shops.filter(shop => {
      const [x, z] = shop.at(shop.length / 2, -shop.depth / 2), dx = x - walk[0], dz = z - walk[1]
      const turn = (Math.atan2(dx, -dz) * 180 / Math.PI - heading + 540) % 360 - 180
      return Math.hypot(dx, dz) < 45 && Math.abs(turn) < 32
    })
    assert.ok(seen.length > (walk === place.walk ? 0 : 1), 'looks past the shops')
  }
})

test('the lanes around the two houses stay level from side to side', () => {
  const drawn = { ...town, roads: town.roads.map(([line, ...rest]) => [outsideYard(line), ...rest]) }
  const old = new Map(audit(drawn, before).issues.map(row => [row[0], row]))
  for (const [id, name, , , across, where, grade, , bump] of audit(drawn, H).issues) {
    const row = old.get(id)
    if (row && row[4] === across && row[6] === grade && row[8] === bump) continue
    assert.ok(across <= 0.2 && grade < 0.16 && bump <= 0.07, `${id} ${name}: ${across} at ${where}, ${grade}, ${bump}`)
  }
})

test('No. 12 and the turquoise gable sit on their mapped walls and leave the lanes open', () => {
  const roads = roadIndex(town.roads)
  const player = walker(town, {}, true, floor, H)
  for (const place of [hotel, serviceHouse]) {
    const [, ring] = town.buildings.find(([id]) => id === place.id)
    for (const u of [0, place.length]) for (const w of [0, -place.depth]) {
      const [x, z] = place.at(u, w)
      assert.ok(ring.some(([X, Z]) => Math.hypot(x - X, z - Z) < 0.12))
    }
    assert.ok(player.start(...place.at(place.length / 2, -place.depth / 2), 0).error)
  }
  for (const [x, z, h = 9] of [...hotelTrees, ...serviceTrees, vergePost]) {
    assert.ok(!roads.blocked(x, z, null, 0.5), `verge at ${x},${z}`)
    assert.ok(outside(hotelPath, x, z) > 0.45)
    if (h > 8) assert.ok(player.start(x, z, 0).error)
  }
  const entrance = hotel.at(18, 0.74)
  const level = follow([[-27.86, -109.17], [-12.2, -115.38], hotel.at(39, 2.25),
    hotel.at(35, 2.25), hotel.at(18, 2.25), entrance])
  assert.equal(level, hotel.base + hotelStep.top)
  follow([[15.7, -215.1], [30.9, -195], [33.2, -192], [52.7, -166.3]])
})

test('the spring drain ends before the crossing and leaves both road edges level', () => {
  const roads = roadIndex(town.roads), water = channels(town, H, roads)
  const drain = water.lines.find(l => town.waterways[l.index][0] === 'drain' && l.pts[0].x === 14.8)
  assert.ok(drain.seasonal)
  for (const { x, z, y, w } of drain.pts) {
    assert.ok(w > 0.25 && w < 0.55)
    assert.ok(!roads.blocked(x, z, null, w + 0.7))
    assert.ok(water.floor(x, z, H(x, z)) < y - 0.12)
  }
  for (const [a, b] of [[[15.7, -215.1], [33.2, -192]], [[33.2, -192], [28, -188.3]]]) {
    const dx = b[0] - a[0], dz = b[1] - a[1]
    for (let i = 0; i <= 32; i++) {
      const x = a[0] + dx * i / 32, z = a[1] + dz * i / 32
      for (const side of [-1, 0, 1]) {
        const f = side * (dx < 0 ? 0.72 : 2.29) / Math.hypot(dx, dz)
        const X = x - dz * f, Z = z + dx * f
        assert.equal(water.floor(X, Z, H(X, Z)), H(X, Z))
      }
    }
  }
})
