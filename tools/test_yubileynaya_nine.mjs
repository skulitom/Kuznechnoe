import assert from 'node:assert/strict'
import test from 'node:test'
import { elevations, windowBays } from '../src/frontage.js'
import { shopRuns, yubileynayaNine } from '../src/yubileynayaNine.js'
import { readTown } from './townData.mjs'

const town = readTown(), id = 23155801
const [, ring, , n] = town.buildings.find(b => b[0] === id)
const floor = .56, pitch = 2.96, eaves = floor + n * pitch + .48
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} should be near ${b}`)

// Keep the coordinates local to each face of the 1-528КП-10.
function draw(side) {
  const { length: L, doors } = side
  const bays = windowBays(side, { id })
  const end = L < 14 && side.x > 1050
  const rear = doors.some(d => d.type === 'staircase')
  const retail = doors.filter(d => d.type === 'shop' || d.type === 'yes').map(d => [d.u - 2.7, d.u + 2.7])
  if (end) retail.push([0, L])
  else if (L > 45) retail.push(rear ? [0, 6.7] : [L - 7.5, L])
  const shops = shopRuns(retail, bays, L)
  const brick = [], panes = [], boxes = []
  const record = room => (style, u, y, w, h, d) => panes.push({ style, u, y, w, h, d, room })
  const wall = yubileynayaNine({
    L, floor, n, pitch, eaves, numberTile: 32, image: record(false), roomImage: record(true),
    local: (...p) => p, face: (l, r, a, b, d) => [[l, a, d], null, [r, b, d]],
    solid: { face() {} }, bricks: { face: (pts, tint, uv) => brick.push({ pts, uv }) },
    box: (u, y, z, w, h, d) => boxes.push({ u, y, z, w, h, d }), shadow() {},
  })
  if (end) wall.shopEnd()
  for (const { u, stair, balcony, wide, end: gable } of bays) {
    for (let i = 0; i < n; i++) {
      if (!i && (stair || end || (rear && u < 3) || doors.some(d => Math.abs(d.u - u) < 1.86))) continue
      const onBalcony = balcony && i >= (gable ? 2 : 1)
      const shopWindow = !i && shops.some(([l, r]) => u >= l - .4 && u <= r + .4)
      const sill = shopWindow ? .88 : floor + pitch * i + (stair ? -.28 : .84)
      const width = shopWindow ? 2.18 : stair ? 1.19 : wide || onBalcony ? 2.13 : 1.58
      const height = shopWindow ? 1.93 : stair ? 1.25 : 1.59
      wall.window({ i, u, pane: wide || onBalcony ? 8 : 0, sill, width, height, stair, onBalcony, shopWindow })
    }
  }
  wall.finish(shops)
  return { L, shops, brick, panes, boxes }
}
const walls = elevations(ring, town.architecture[id].entrances).map(draw)

test('9 Yubileynaya keeps the two street canopies distinct and joins the corner shop to its return', () => {
  const [, court, , street] = walls
  assert.equal(street.shops.length, 2)
  assert.equal(court.shops.length, 1)
  assert.ok(street.shops[0][1] < street.shops[1][0])
  near(street.shops[1][1], street.L)
  const panes = walls.flatMap(w => w.panes)
  assert.equal(panes.filter(p => p.style === 24).length, 2)
  assert.equal(panes.filter(p => p.style === 25).length, 1)
  assert.equal(panes.filter(p => p.style === 16).length, 5)
  assert.equal(panes.filter(p => p.style === 3).length, 9)
  assert.equal(panes.filter(p => p.room).length, 141)
})

test('the red bands, brick courses and balcony sills leave the full glass and door opening clear', () => {
  let doors = 0
  for (const { L, brick, panes, boxes } of walls) {
    const glass = panes.filter(p => p.style <= 24)
    const holes = glass.map(({ u, y, w, h, d }) => {
      assert.ok(d < -.1)
      return { left: u - w / 2, right: u + w / 2, low: y, high: y + h }
    })
    for (const leaf of boxes.filter(b => b.d === .032)) {
      const left = leaf.u - leaf.w / 2, right = leaf.u + leaf.w / 2
      const low = leaf.y - leaf.h / 2, high = leaf.y + leaf.h / 2
      const pane = glass.find(p => Math.abs(p.u - p.w / 2 - left) < 1e-6 && Math.abs(p.y - high) < 1e-6)
      assert.ok(pane)
      near(right, left + pane.w * (94 - 6.4) / 243.2)
      near(low, high - .84 + .02 + .147 / 2)
      assert.ok(boxes.some(b => b.h === .072 && Math.abs(b.y - high + .036) < .001 &&
        Math.abs(b.u - b.w / 2 - right) < .001))
      holes.push({ left, right, low, high })
      doors++
    }
    let area = 0
    for (const { pts: [[a, lo, d], , [b, hi]], uv } of brick) {
      near(uv[0] * 10.4, a)
      near(uv[5] * 2.1, hi)
      assert.ok(!holes.some(h => h.left < b - 1e-6 && h.right > a + 1e-6 && h.low < hi - 1e-6 && h.high > lo + 1e-6))
      if (d === 0) area += (hi - lo) * (b - a)
    }
    for (const h of holes) area += (h.right - h.left) * (h.high - h.low)
    near(area, L * (eaves - .585))
  }
  assert.equal(doors, 44)
})
