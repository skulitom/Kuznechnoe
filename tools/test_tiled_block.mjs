import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { readTown } from './townData.mjs'
import { eastObstacles } from '../src/eastLayout.js'
import { elevations } from '../src/frontage.js'
import { wingId, upperOutline } from '../src/novostroyekPlan.js'
import { pitch, stairBay, stairLights, ceiling, yardOpening, gableOpening } from '../src/stairPlan.js'
import { yardWindows, cactusWindow } from '../src/flatPlan.js'
import { kitchen } from '../src/yardNeighbours.js'
import { eaves, endFoot, endPitch, endPlan, joint, levels, openings, paintStrips, plinthTop, scale, stairWidth, storeys, tiledEnd, wallPlan } from '../src/tiledPlan.js'
import { addressCells, marksSheet, paneCells, paneSheet, rustCell, sealantCells, stains } from '../src/tiledPaint.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { panelBlocks } from '../src/panelBlocks.js'
import { panels } from '../src/projection.js'

const town = readTown()
const base = stairBay.sill - 0.232
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not ${b}`)
const walls = (() => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  return elevations(upper.ring, upper.entrances)
})()
const { floor, step, parapet } = levels(base)

// Draw one wall flat: a point is [along, up, out] and nothing is rendered.
function draw(sides, kind = 'wall') {
  const batches = []
  class Batch {
    faces = []
    constructor() { batches.push(this) }
    face(points, colour, uv) { this.faces.push({ points, uv }) }
    finish() {
      const mesh = { material: { userData: {} }, geometry: { setAttribute: (name, { array }) => { mesh[name] = array } } }
      this.mesh = mesh
      return mesh
    }
  }
  const block = tiledBlock({ scene: {}, surface: () => ({}), Batch })
  const boxes = [], photos = [], rods = [], solid = new Batch(), concrete = new Batch(), skip = () => {}
  for (const side of sides) {
    const data = {
      ...side, L: side.length, base, bottom: -1.5, eaves: kind === 'wall' ? eaves : 15.97, solid, concrete,
      local: (u, y, w) => Object.assign([u, y, w], { x: u, y, z: w }),
      box: (...b) => boxes.push(b), tube: (...r) => rods.push(r), shadow: skip, terrace: skip, at: () => 0, entry: () => 2.62,
      forward: Math.cos(side.angle) > 0, surface: skip,
      wall: (k, corners, u, w, lo, hi, off, n, m, glass) => photos.push({ k, corners, u, w, lo, hi, off, glass }),
    }
    if (kind === 'panels') panelBlocks(data, block.panels(data))
    else if (kind === 'brick') {
      const { brickWindow, loggiaWindow } = block.brickWindows(data)
      for (const opening of side.openings ?? []) brickWindow(...opening)
      for (const glazing of side.loggias ?? []) loggiaWindow(...glazing)
    } else block[kind](data)
  }
  const [mosaic, brown, plinth, panes, marks] = batches
  block.finish()
  return { mosaic, brown, plinth, panes, marks, solid, concrete, boxes, photos, rods, room: panes.mesh.room }
}
const extent = points => {
  const [us, ys, ws] = [0, 1, 2].map(k => points.map(p => p[k]))
  return { left: Math.min(...us), right: Math.max(...us), low: Math.min(...ys), high: Math.max(...ys), out: Math.max(...ws), flat: Math.max(...ws) - Math.min(...ws) < 1e-9 }
}

test('brick balcony glazing turns the narrow sash towards the door and lights each pair as one room', () => {
  const openings = [
    [3, 1, 1.917, 4.216, 5.706, -.135, -1],
    [8, 1, 1.917, 4.216, 5.706, -.135, 1],
    [6, 2, 1.346, 7.161, 8.651, -.135, 1],
  ]
  const { panes, room } = draw([{ x: 914.3, z: -19.2, length: 12.98, angle: 1.94, openings }], 'brick')
  assert.equal(panes.faces.length, openings.length)
  for (const [i, { uv, points }] of panes.faces.entries()) {
    const [u, , w, low, high, depth, direction] = openings[i]
    const e = extent(points)
    near(e.left, u - w / 2)
    near(e.out, depth)
    const cells = w > 1.8 ? paneCells.sash : paneCells.pair
    const left = Math.min(uv[0], uv[2]) * paneSheet, top = (1 - uv[5]) * paneSheet
    assert.ok(cells.some(([x, y]) => Math.abs(x - left) + Math.abs(y - top) < 1e-6))
    assert.equal(Math.sign(uv[0] - uv[2]), direction)
    for (let j = 0; j < 4; j++) {
      const v = 4 * i + j
      near(panes.mesh.roomAspect[v], w / (high - low))
      near(room[3 * v + 2], room[12 * i + 2])
    }
  }
})

test('adjacent flats on each floor have different curtains or plants even when drawn column by column', () => {
  const openings = Array.from({ length: 12 }, (_, j) => [0, 1].map(n =>
    [(j + .5) * 3.2, n, 1.969, 1.483 + n * 2.84, 3.197 + n * 2.84, -.12, 0])).flat()
  const { panes } = draw([{ x: 1216.6, z: -20.62, length: 38.4, openings }], 'brick')
  const pictures = panes.faces.map(({ uv }) => Math.min(uv[0], uv[2]))
  for (let i = 2; i < pictures.length; i++) assert.notEqual(pictures[i], pictures[i - 2])
})

test('adjoining loggias use separate room lights with no silhouettes on the outer glass', () => {
  const loggias = [12.315, 15.225].map((u, i) => [u, 0, 2.84, 1.699, 3.396, .305, i])
  const { panes, room } = draw([{ x: 1020.4, z: -27.7, length: 33.36, loggias }], 'brick')
  assert.equal(panes.faces.length, 2)
  assert.notEqual(room[2], room[14])
  for (const [i, { uv }] of panes.faces.entries()) {
    const [x, y] = paneCells.loggia[i]
    near(Math.min(uv[0], uv[2]) * paneSheet, x)
    near((1 - uv[5]) * paneSheet, y)
    for (let j = 0; j < 4; j++) {
      const v = 4 * i + j
      assert.equal(panes.mesh.roomAspect[v], 0)
      near(room[3 * v + 2], room[12 * i + 2])
    }
  }
})

test('4 Novostroyek has every window in a level row and an upright column on all sides', () => {
  assert.equal(walls.filter(w => wallPlan(w).role === 'gable').length, 2)
  assert.equal(walls.filter(w => wallPlan(w).role === 'entrance').length, 6)
  const heads = new Set()
  for (const side of walls) {
    const holes = openings(side, base).filter(h => h.style !== 'stair')
    const { columns } = wallPlan(side)
    assert.equal(holes.length, columns.length * storeys)
    for (const { u } of columns) {
      const column = holes.filter(h => h.u === u).sort((a, b) => a.n - b.n)
      assert.deepEqual(column.map(h => h.n), [0, 1, 2, 3, 4])
      for (const h of column) {
        near(h.sill - column[0].sill, h.n * pitch)
        near(h.left, column[0].left)
        near(h.right, column[0].right)
        assert.ok(h.left > 0.1 && h.right < side.length - 0.1, 'a window runs off the wall')
      }
      heads.add((column[0].head - floor(0)).toFixed(6))
    }
    // Windows on one wall stay clear of each other and of the brown panel.
    const spans = columns.map(c => [c.u - c.width / 2, c.u + c.width / 2])
    const { stair } = wallPlan(side)
    if (stair !== undefined) spans.push([stair - stairWidth / 2, stair + stairWidth / 2])
    spans.sort((a, b) => a[0] - b[0])
    for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] > spans[i - 1][1] + 0.15)
  }
  assert.equal(heads.size, 1, 'the heads do not line up round the corner')
})

test('the painted windows continue the rows of the flat that can be walked into', () => {
  const own = walls.flatMap(side => openings(side, base).filter(h => h.own && h.style !== 'stair').map(h => ({ side, h })))
  assert.equal(own.length, 5)
  let real = 0
  for (const { side, h } of own) {
    assert.equal(h.n, 1)
    const hole = yardOpening(side, base) || gableOpening(side, base)
    if (!hole) continue
    real++
    for (const k of ['left', 'right', 'sill', 'head']) near(h[k], hole[k], 0.002)
  }
  assert.equal(real, 3)
  assert.equal(yardWindows.kitchen.sill, yardWindows.computer.sill)
  assert.equal(yardWindows.kitchen.head, cactusWindow.head)
})

test('panel joints and stair windows of number 4 agree with the floors', () => {
  for (const side of walls) {
    const { seams, stair } = wallPlan(side), holes = openings(side, base)
    for (const u of seams) for (const h of holes) assert.ok(u + joint < h.left - 0.1 || u - joint > h.right + 0.1, 'a joint runs into a window')
    for (let n = 1; n <= storeys; n++)
      for (const h of holes.filter(h => h.style !== 'stair')) assert.ok(floor(n) < h.sill - 0.5 || floor(n) > h.head + 0.4, 'a floor crosses a window')
    if (stair === undefined) continue
    const lights = holes.filter(h => h.style === 'stair').sort((a, b) => a.sill - b.sill)
    assert.equal(lights.length, 9)
    lights.forEach((h, i) => i && near(h.sill - lights[i - 1].sill, pitch / 2))
    assert.ok(lights[0].sill > step + 2.75 && lights[8].head < parapet - 0.3)
  }
  // From the stairs, no landing or ceiling cuts across a pane.
  for (const { low, high } of stairLights) {
    for (let n = 0; n < 5; n++) assert.ok(high <= n * pitch - 0.2 || low >= n * pitch + 0.1)
    assert.ok(high < ceiling)
  }
})

test('the cladding of number 4 fills each wall once and leaves every opening clear', () => {
  for (const side of walls) {
    const { mosaic, brown, solid, boxes } = draw([side]), holes = openings(side, base), { length: L } = side
    const flat = [...mosaic.faces, ...brown.faces, ...solid.faces].map(f => extent(f.points)).filter(f => f.flat && Math.abs(f.out) < 1e-9)
      .map(f => ({ ...f, low: Math.max(f.low, plinthTop) })).filter(f => f.high > f.low)
    const area = list => list.reduce((sum, f) => sum + (f.right - f.left) * (f.high - f.low), 0)
    const walkable = side.doors[0]?.node === 28
    // The porch in stairwell.js covers the wall beside the open door.
    const porch = walkable ? (stairWidth - joint) * (step + 2.66 - plinthTop) : 0
    near(area(flat) + area(holes.map(h => ({ ...h, low: h.sill, high: h.head }))) + porch, L * (eaves - plinthTop), 1e-6)
    for (const f of flat) {
      assert.ok(f.left > -1e-9 && f.right < L + 1e-9)
      for (const h of holes)
        assert.ok(f.right <= h.left + 1e-9 || f.left >= h.right - 1e-9 || f.high <= h.sill + 1e-9 || f.low >= h.head - 1e-9, 'cladding covers a window')
    }
    // Nothing bulky stands in the view from the rooms of the flat.
    for (const h of holes.filter(h => h.own && h.style !== 'triple'))
      for (const [u, y, , w, high] of boxes)
        assert.ok(u + w / 2 <= h.left + 0.05 || u - w / 2 >= h.right - 0.05 || y + high / 2 <= h.sill + 0.05 || y - high / 2 >= h.head - 0.05, 'a box blocks the flat')
  }
})

test('light at number 4 only shows inside window openings', () => {
  let lit = 0, working = 0
  for (const side of walls) {
    const { panes, room } = draw([side]), windows = openings(side, base)
    for (const h of windows.filter(h => h.neighbour)) {
      near(side.x + Math.cos(side.angle) * h.u, kitchen[0], .01)
      near(side.z + Math.sin(side.angle) * h.u, kitchen[1], .01)
      near(h.sill, floor(1) + yardWindows.kitchen.sill)
      working++
    }
    const holes = windows.filter(h => !h.own && !h.neighbour)
    const { loggias } = wallPlan(side)
    assert.equal(panes.faces.length, holes.length + loggias.length * storeys)
    panes.faces.forEach(({ points, uv }, i) => {
      const e = extent(points)
      const hole = holes.find(h => Math.abs(h.left - e.left) + Math.abs(h.right - e.right) + Math.abs(h.sill - e.low) + Math.abs(h.head - e.high) < 1e-6)
      const loggia = loggias.find(({ u, w }) => e.left > u - w / 2 && e.right < u + w / 2)
      assert.ok(hole || loggia, 'a lit pane has no opening')
      if (hole) assert.ok(e.out < -0.05, 'the glass is not set back in the wall')
      const corners = Array.from(room.slice(i * 12, i * 12 + 12))
      for (let k = 0; k < 4; k++) {
        // The night light stops at half a room from the middle, past the frame.
        near(Math.abs(corners[k * 3]), 0.42, 1e-5)
        near(Math.abs(corners[k * 3 + 1]), 0.42, 1e-5)
        assert.equal(corners[k * 3 + 2], corners[2])
      }
      assert.ok(corners[2] >= 0 && corners[2] < 1)
      if (hole?.style === 'stair') assert.ok(corners[2] > 0.99, 'a staircase is dark')
      lit += corners[2] > 0.52
      // The picture is one whole window from the sheet.
      const x = uv[0] * paneSheet, w = (uv[2] - uv[0]) * paneSheet
      assert.ok(Object.values(paneCells).flat().some(c => Math.abs(c[0] - x) + Math.abs(c[2] - w) < 1e-3))
    })
  }
  assert.ok(lit > 100 && lit < 260, `${lit} windows are lit`)
  assert.equal(working, 1)
})

test('graffiti on number 4 is within reach, clear of windows and never overlaps on its sheet', () => {
  const { marks } = draw(walls)
  const strips = marks.faces.filter(f => Math.abs(f.points[0][2] - 0.006) < 1e-9)
  assert.equal(strips.length, paintStrips.length)
  for (const { wall, left, low, width, height, at: [x, y] } of paintStrips) {
    assert.ok(low > plinthTop + 0.02 && low + height < 2.25, 'out of reach')
    assert.ok(x >= 0 && y >= 0 && x + width * scale <= marksSheet[0] && y + height * scale < stains[0][1])
    const sides = walls.filter(w => wallPlan(w).role === wall && w.length >= left + width + 0.05)
    assert.ok(sides.length)
    for (const side of sides) for (const h of openings(side, base))
      assert.ok(low + height < h.sill - 0.05 || left + width < h.left || left > h.right || h.style === 'stair', 'paint runs over a window')
  }
  for (const a of paintStrips) for (const b of paintStrips) if (a !== b) {
    const apart = (i, size) => a.at[i] + a[size] * scale <= b.at[i] || b.at[i] + b[size] * scale <= a.at[i]
    assert.ok(apart(0, 'width') || apart(1, 'height'), `${a.id} and ${b.id} overlap`)
  }
  // The stains under the sills are fainter pictures from the same sheet.
  for (const { points, uv } of marks.faces) {
    assert.ok(uv.every(v => v >= 0 && v <= 1))
    assert.ok(extent(points).out < 0.01)
  }
})

const gagarina = [175525466, 69713250].flatMap(id => {
  const building = town.buildings.find(b => b[0] === id)
  return elevations(building[1], town.architecture[id].entrances).map(side => ({ ...side, id }))
})
const ends = gagarina.filter(({ id, length }) => tiledEnd(id, length))

test('the ends of Gagarina 7 and 8 follow the measured photograph, level and upright', () => {
  assert.deepEqual(ends.map(({ id }) => id), [175525466, 175525466, 69713250, 69713250])
  assert.ok(!tiledEnd(wingId, 12.5), 'number 4 has its own plan')
  for (const side of ends) {
    const { floor, seam, attic, holes, address, parapet } = endPlan(side), photographed = Math.cos(side.angle) > 0
    const across = u => (photographed ? u : side.length - u)
    // Read from 186306 and 186307 with the storey joints as the scale.
    for (const measured of [5.86, 5.8]) near(across(seam), measured, 0.1)
    for (const h of holes) {
      near(across(h.u), 7.46, 0.1)
      near(h.right - h.left, 1.93, 0.1)
      near(h.sill, holes[0].sill + h.n * endPitch)
      near(h.head, holes[0].head + h.n * endPitch)
      near(h.left, holes[0].left)
      assert.ok(h.sill > floor(h.n) + 0.5 && h.head < floor(h.n + 1) - 0.3, 'a joint crosses a window')
      assert.ok(seam < h.left - 0.4 || seam > h.right + 0.4, 'the upright joint crosses a window')
    }
    assert.equal(holes.length, storeys)
    assert.ok(attic.includes(seam) && attic.every((u, i) => !i || u > attic[i - 1] + 2))
    assert.ok(parapet < 15.97 - 0.5)
    // Only the photographed end carries the address, each its own number.
    assert.equal(address?.number, photographed ? (side.id === 175525466 ? '7' : '8') : undefined)
  }
})

const longWalls = gagarina.filter(({ id, length }) => !tiledEnd(id, length))
test('the joints of Gagarina 7 and 8 run on round the corner', () => {
  const { floor } = endPlan(ends[0])
  for (const side of longWalls) {
    const { marks } = draw([side], 'panels')
    const joints = marks.faces.map(f => extent(f.points)).filter(m => m.right - m.left > .75)
    for (let n = 1; n <= storeys; n++) {
      assert.ok(joints.some(j => Math.abs((j.low + j.high) / 2 - floor(n)) < 1e-6), `no joint at floor ${n}`)
    }
  }
  near(floor(0), endFoot)
})

test('tiles fill the ends of Gagarina 7 and 8 once, with light only inside the windows', () => {
  for (const side of ends) {
    const { mosaic, panes, marks, room } = draw([side], 'end'), { holes } = endPlan(side), { length: L } = side
    const flat = mosaic.faces.map(f => extent(f.points)), low = endFoot + 0.025, top = 15.97
    const area = list => list.reduce((sum, f) => sum + (f.right - f.left) * (f.high - f.low), 0)
    near(area(flat) + area(holes.map(h => ({ ...h, low: h.sill, high: h.head }))), L * (top - low), 1e-6)
    for (const f of flat) for (const h of holes)
      assert.ok(f.right <= h.left + 1e-9 || f.left >= h.right - 1e-9 || f.high <= h.sill + 1e-9 || f.low >= h.head - 1e-9, 'tiles cover a window')
    assert.equal(panes.faces.length, storeys)
    panes.faces.forEach(({ points }, i) => {
      const e = extent(points), h = holes[i]
      for (const [a, b] of [[e.left, h.left], [e.right, h.right], [e.low, h.sill], [e.high, h.head]]) near(a, b)
      assert.ok(e.out < -0.05, 'the glass is not set back in the wall')
      for (let k = 0; k < 4; k++) for (const c of [0, 1]) near(Math.abs(room[i * 12 + k * 3 + c]), 0.42, 1e-5)
    })
    for (const { points, uv } of marks.faces) {
      const e = extent(points)
      assert.ok(e.left > -1e-9 && e.right < L + 1e-9 && e.high < top + 1e-9 && e.out < 0.01)
      assert.ok(uv.every(v => v >= 0 && v <= 1))
      for (const h of holes)
        assert.ok(e.right <= h.left || e.left >= h.right || e.high <= h.sill || e.low >= h.head, 'sealant or dirt lies over a window')
    }
  }
})

test('the pictures on the paint sheet of the tiled walls keep apart', () => {
  const cells = [
    ...paintStrips.map(({ at, width, height }) => [...at, width * scale, height * scale]), ...stains, ...sealantCells, rustCell, ...Object.values(addressCells),
  ]
  cells.forEach(([x, y, w, h], i) => {
    assert.ok(x >= 0 && y >= 0 && x + w <= marksSheet[0] && y + h <= marksSheet[1])
    for (const [a, b, c, d] of cells.slice(i + 1)) assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y, 'two pictures overlap')
  })
})

test('Gagarina 7 and 8 have continuous tiles up to the reveals and sills directly against the glass', () => {
  const area = e => (e.right - e.left) * (e.high - e.low)
  const { floor } = endPlan(ends[0])
  for (const side of longWalls) {
    const { mosaic, panes, boxes, room } = draw([side], 'panels')
    const glass = panes.faces.map(({ points }, index) => ({ ...extent(points), index })).filter(e => e.out < 0)
    const tiles = mosaic.faces.map(f => extent(f.points))
    const columns = side.length < 1.24 ? 0 : side.length > 43 ? 6 : side.length > 4 ? 2 : 1
    assert.equal(glass.length, columns * storeys + (side.doors.length ? 8 : 0))
    near([...glass, ...tiles].reduce((sum, e) => sum + area(e), 0), side.length * (15.97 - endFoot - .025))
    for (const [i, e] of glass.entries()) {
      if (i < columns * storeys) {
        near(e.low, floor(i % storeys) + .94)
        near(e.high, floor(i % storeys) + 2.45)
      }
      assert.ok(e.out < -.1, 'glass is recessed')
      const centre = (e.left + e.right) / 2
      const sill = boxes.find(([u, y, d, w, h]) => Math.abs(u - centre) < .001 && Math.abs(y + h / 2 - e.low) < .001)
      assert.ok(sill && sill[3] > e.right - e.left && sill[2] - sill[5] / 2 <= e.out, 'sill runs the full width and depth')
      for (const t of tiles) assert.ok(t.right <= e.left || t.left >= e.right || t.high <= e.low || t.low >= e.high, 'tiles overlap a pane')
      for (let k = 0; k < 4; k++) {
        const j = e.index * 12 + k * 3
        near(Math.abs(room[j]), .42)
        near(Math.abs(room[j + 1]), .42)
        near(room[j + 2], room[e.index * 12 + 2])
      }
    }
  }
})

test('the fifteen attic vents, loggias and walking boundaries agree with the two garden fronts', () => {
  for (const side of longWalls.filter(s => s.length > 43)) {
    const { id, x, z, angle, length } = side, w = length / 15
    const { boxes, panes } = draw([side], 'panels')
    const balconies = panes.faces.map(({ points, uv }, index) => ({ ...extent(points), uv, index })).filter(e => e.out > 0)
    assert.equal(balconies.length, 45)
    assert.equal(balconies.filter(e => e.out < .2).length, id === 175525466 ? 5 : 15)
    let wood = 0
    const projections = [0, 1, 4, 5, 6, 9, 10, 13, 14]
    const vents = boxes.filter(([, , , width]) => width === .222)
    assert.equal(vents.length, 15)
    vents.forEach(([u, , d], j) => {
      near(u, (j + .5) * w)
      assert.equal(d > 1.28, projections.includes(j))
    })
    const building = town.buildings.find(b => b[0] === id)
    const along = ([a, b]) => (a - x) * Math.cos(angle) + (b - z) * Math.sin(angle)
    const obstacles = eastObstacles({ buildings: [building], architecture: town.architecture })
      .filter(({ ring }) => ring && Math.abs(Math.hypot(ring[1][0] - ring[2][0], ring[1][1] - ring[2][1]) - w) < .001)
    assert.equal(obstacles.length, projections.length)
    for (const [i, j] of projections.entries()) {
      near(along(obstacles[i].ring[0]), w * j)
      near(along(obstacles[i].ring[2]), w * (j + 1))
      const stack = balconies.filter(e => Math.floor((e.left + e.right) / (2 * w)) === j)
      assert.equal(stack.length, 5)
      // The doors behind open balconies appear a metre behind the outer frames.
      // The top storey is clear of the trees in both July 2020 pictures.
      const open = id === 175525466 ? [5, 13, 14] : [1, 6, 9, 10]
      assert.equal(stack[4].out < .2, open.includes(j))
      if (j === 0) assert.equal(stack[3].out < .2, id === 69713250)
      for (const [n, e] of stack.entries()) {
        const { index, uv, out } = e, open = out < .2
        const x = Math.min(uv[0], uv[2]) * paneSheet, y = (1 - uv[5]) * paneSheet
        const cell = (open ? paneCells.sash : paneCells.loggia).findIndex(([l, t]) => Math.abs(l - x) + Math.abs(t - y) < 1e-6)
        assert.ok(cell >= 0)
        if (!open && cell === 1) wood++
        near(e.low, .653 + n * endPitch + (open ? 1.03 : .99))
        near(e.right - e.left, open ? 2.2 : w - .19)
        near(out, open ? .131 : 1.168)
        const aspect = open ? (e.right - e.left) / (e.high - e.low) : 0
        for (let k = 0; k < 4; k++) near(panes.mesh.roomAspect[4 * index + k], aspect)
        if (open) assert.equal(Math.sign(uv[0] - uv[2]), j % 2 ? 1 : -1)
      }
    }
    assert.equal(wood, id === 175525466 ? 3 : 9)
  }
})

test('the curved joints follow each soffit without a rod per segment, and only No. 8 has the outdoor washing line', () => {
  for (const side of longWalls.filter(s => s.length > 43)) {
    const { solid, rods } = draw([side], 'panels')
    const joints = solid.faces.map(f => extent(f.points)).filter(e => e.flat && Math.abs(e.out - 1.254) < .0001)
    assert.equal(joints.length, 9 * 5 * 14)
    assert.ok(rods.length < 45, 'only the dishes and outdoor washing need rods')
    const lines = rods.filter(([[a], [b]]) => Math.abs(b - a) > 2)
    assert.equal(lines.length, side.id === 69713250 ? 1 : 0)
    for (const [[left, y], [right]] of lines) {
      near((left + right) / 2, side.length / 30)
      near(y, .653 + 3 * endPitch + 2.16)
    }
  }
})

test('the two landing lights per floor at Gagarina 7 and 8 follow photo 186307 and stay lit', () => {
  // Horizontal and vertical bounds on the 2.58 m strip, measured from
  // its left edge and the TOP of one storey in the original photograph.
  const bounds = [[.195, .905, .61, .862], [.175, .905, .19, .447]]
  for (const id of [175525466, 69713250]) {
    const stairs = longWalls.filter(s => s.id === id && s.doors.length)
    assert.equal(stairs.length, 3)
    for (const side of stairs) {
      const { panes, room, photos } = draw([side], 'panels')
      const left = side.doors[0].u - 1.29
      assert.ok(!photos.some(p => p.k === 307))
      const lights = panes.faces.map(({ points, uv }, i) => ({ ...extent(points), uv, i }))
        .filter(e => e.left > left && e.right < left + 2.58).sort((a, b) => a.low - b.low)
      assert.equal(lights.length, 8)
      for (const [j, e] of lights.entries()) {
        const top = endFoot + (2 + Math.floor(j / 2)) * endPitch
        const [l, r, a, b] = bounds[j % 2]
        near(e.left, left + l * 2.58)
        near(e.right, left + r * 2.58)
        near(e.low, top - b * endPitch)
        near(e.high, top - a * endPitch)
        const [x, y] = paneCells.landing[j % 2]
        near(e.uv[0] * paneSheet, x)
        near((1 - e.uv[5]) * paneSheet, y)
        for (let k = 0; k < 4; k++) {
          const v = 4 * e.i + k
          near(room[3 * v + 2], .999)
          assert.equal(panes.mesh.roomAspect[v], 0)
        }
      }
    }
  }
})

test('a room lights by its place and a staircase always does', () => {
  const lit = (glass) => {
    let made = null
    const skin = panels({ add: (mesh) => { made = mesh } }, { image: { width: 4, height: 4 } })
    skin.add((s, t) => [s * 2, 3 - t, 1], (s, t) => [s, t], 2, 2, glass)
    skin.finish()
    return [...made.geometry.getAttribute('room').array].filter((_, i) => i % 3 === 2)
  }
  const room = lit([0.5, 0.5, 0.5, 0.5]), stairs = lit([0.5, 0.5, 0.5, 0.5, 0.999])
  assert.equal(new Set(room).size, 1)
  assert.ok(room[0] >= 0 && room[0] < 1 && Math.abs(room[0] - 0.999) > 0.01)
  for (const v of stairs) near(v, 0.999, 1e-6)
})

test('the unused photograph of 4 Novostroyek stays off the eastern sheet', async () => {
  const listed = readFileSync(new URL('../src/eastHomes.js', import.meta.url), 'utf8').match(/const tiles = \[([^\]]+)\]/)[1].split(',').map(v => v.trim())
  assert.equal(listed.length, 16)
  assert.equal(listed[6], 'null')
  assert.ok(!listed.includes('316'))
  const recipe = readFileSync(new URL('./highway_materials.py', import.meta.url), 'utf8')
  assert.doesNotMatch(recipe, /186316\s*:/)
  const { data, info: { width, height, channels } } = await sharp(readFileSync(new URL('../public/textures/eastwork.jpg', import.meta.url))).raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([width, height, channels], [4096, 3072, 3])
  for (const [i, name] of listed.entries()) {
    // The background is #b5b3ae, give or take the picture compression.
    let painted = 0
    for (let y = 0; y < 768; y++)
      for (let x = 0; x < 1024; x++) {
        const k = ((Math.floor(i / 4) * 768 + y) * 4096 + i % 4 * 1024 + x) * 3
        if (Math.abs(data[k] - 181) > 8 || Math.abs(data[k + 1] - 179) > 8 || Math.abs(data[k + 2] - 174) > 8) painted++
      }
    if (name === 'null') assert.equal(painted, 0, 'something is painted in the empty place')
    else assert.ok(painted > 50000, `place ${i} on the sheet has lost its photograph`)
  }
})

test('people appear in the windows of flats, clear of the landings and the outer glass of the loggias', () => {
  let windows = 0, stairs = 0
  for (const side of walls) {
    const { panes } = draw([side]), { roomAspect } = panes.mesh
    assert.equal(roomAspect.length, 4 * panes.faces.length)
    for (const [i, { points }] of panes.faces.entries()) {
      const e = extent(points)
      const hole = openings(side, base).find(h => Math.abs(e.left - h.left) + Math.abs(e.low - h.sill) < .001)
      const aspect = roomAspect[i * 4]
      for (let j = 1; j < 4; j++) assert.equal(roomAspect[i * 4 + j], aspect)
      if (hole?.style === 'stair') stairs++
      if (e.out > 1 || hole?.style === 'stair') assert.equal(aspect, 0)
      else if (aspect) {
        near(aspect, (e.right - e.left) / (e.high - e.low))
        assert.ok(!hole?.own)
        windows++
      }
    }
  }
  assert.ok(windows > 100 && stairs > 0)
})

test('the size of a window in a photograph comes from the part that is glass', () => {
  const skin = panels({ add() {} }, { image: { width: 4, height: 4 } })
  for (const glass of [[.5, .5, .55, .5], [.5, .5, .55, .5, .999], [.5, .5, .55, .2], null])
    skin.add((s, t) => [1.8 * s, 3 - 3 * t, 2.4 * s], (s, t) => [s, t], 2, 2, glass)
  const aspect = skin.finish().geometry.getAttribute('roomAspect')
  assert.equal(aspect.count, 36)
  for (let i = 0; i < aspect.count; i++) near(aspect.getX(i), i < 9 ? 1.1 : 0)
})
