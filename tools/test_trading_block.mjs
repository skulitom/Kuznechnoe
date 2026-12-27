import assert from 'node:assert/strict'
import test from 'node:test'
import { elevations } from '../src/frontage.js'
import { tradingBlock } from '../src/tradingBlock.js'
import { easternHeights } from '../src/eastHomes.js'
import { sweetShop, panes, opening, along, sill } from '../src/sweetShopPlan.js'
import { glazing } from '../src/retailPlan.js'
import { readTown } from './townData.mjs'

const town = readTown(), id = sweetShop.id, eaves = easternHeights.get(id)
const [, ring] = town.buildings.find(b => b[0] === id)
const near = (a, b) => Math.abs(a - b) < .0001
const openings = [{ ...opening, low: 0, high: opening.top }, ...panes]
  .map(p => ({ left: along + p.left, right: along + p.right, sill: sill + p.low, top: sill + p.high }))

const walls = elevations(ring, town.architecture[id].entrances).map(({ length: L, doors, angle }) => {
  const gaps = near(angle, sweetShop.angle) ? openings : []
  const boxes = [], windows = [], brick = [], porches = [], vents = []
  const pane = stair => (u, n, w, low, high, d) => windows.push({ u, n, w, low, high, d, stair })
  tradingBlock({
    L, eaves, doors, gaps, brickWindow: pane(false), stairWindow: pane(true),
    local: (...p) => p, at: () => -.12, image() {}, shadow() {}, tube() {}, pipe() {},
    entry(u, _, { threshold }) { porches.push(u); return threshold + 2.389 },
    solid: { face() {} }, bricks: { face: (pts, tint, uv) => brick.push({ pts, uv }) },
    box(u, y, d, w, h, depth) {
      assert.ok(w > 0 && h > 0 && depth > 0)
      boxes.push({ u, left: u - w / 2, right: u + w / 2, low: y - h / 2, high: y + h / 2,
        back: d - depth / 2, front: d + depth / 2 })
    },
  }, { add: point => vents.push([point(0, 1), point(1, 0)]) })
  return { L, doors, gaps, boxes, windows, brick, porches, vents }
})

test('four brick floors at 1 Yubileynaya have continuous courses around all 216 openings', () => {
  let flats = 0
  for (const { L, boxes, windows, brick } of walls) {
    // Each landing shares one opening with the panel or fanlight above.
    const holes = windows.filter(p => p.high - p.low > 1).map(({ u, n, w, low, high, d, stair }) => {
      if (!stair) flats++
      assert.ok(d < -.1)
      assert.ok(boxes.some(b => near(b.u, u) && near(b.high, low) && b.right - b.left > w && b.back <= d + .0001 && b.front > .12))
      return { left: u - w / 2, right: u + w / 2, low, top: stair ? 4.04 + 2.94 * n + 2.42 : high }
    })
    let area = 0
    for (const { pts: [[l, lo], , [r, hi]], uv } of brick) {
      assert.ok(near(uv[0] * 10.4, l) && near(uv[5] * 2.1, hi))
      assert.ok(!holes.some(h => h.left < r - .001 && h.right > l + .001 && h.low < hi - .001 && h.top > lo + .001))
      area += (r - l) * (hi - lo)
    }
    for (const h of holes) area += (h.right - h.left) * (h.top - h.low)
    assert.ok(near(area, L * (eaves - 4.04)))
  }
  assert.equal(flats, 200)
})

test('four porches line up with three blind transoms and a glazed one above each staircase', () => {
  const { porches, doors, windows, boxes, vents } = walls.find(w => w.doors.length)
  assert.deepEqual(porches, doors.map(d => d.u))
  assert.equal(porches.length, 4)
  for (const u of porches) {
    const lights = windows.filter(p => p.stair && near(p.u, u))
    assert.equal(lights.length, 5)
    for (const p of lights.slice(0, 3)) assert.ok(boxes.some(b =>
      near(b.u, u) && near(b.low, p.high) && near(b.high, p.high + .63) && b.front < 0))
    assert.ok(near(lights[3].high, lights[4].low))
    assert.ok(!boxes.some(b => near(b.front, .191) && b.left < u + .763 && b.right > u - .763))
  }
  assert.equal(vents.length, 6)
  for (const [[l, lo, depth], [r, hi]] of vents) {
    assert.ok(depth < 0)
    assert.ok(!boxes.some(b => b.front > depth && b.left < r - .05 && b.right > l + .05 && b.high > lo + .05 && b.low < hi - .05))
  }
})

test('the arcade wall leaves the sweet shop door and six panes unobstructed', () => {
  const { gaps, boxes } = walls.find(w => w.gaps.length)
  assert.equal(gaps.length, 7)
  for (const { left, right, sill, top } of gaps) {
    const crossing = boxes.filter(b => b.front > -.1 && b.left < right - .075 && b.right > left + .075 &&
      b.high > sill + .075 && b.low < top - .075)
    // Only the shop's existing transom may cross its glass.
    assert.equal(crossing.length, top > glazing.transom ? 1 : 0)
    for (const b of crossing) assert.ok(near((b.low + b.high) / 2, glazing.transom) && b.high - b.low < .07)
  }
})
