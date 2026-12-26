import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'
import { eastMap } from '../src/eastRidge.js'
import { elevations } from '../src/frontage.js'
import { wingId, upperOutline } from '../src/novostroyekPlan.js'
import { pitch, stairBay, stairLights, ceiling, yardOpening, gableOpening } from '../src/stairPlan.js'
import { yardWindows, cactusWindow } from '../src/flatPlan.js'
import { eaves, endFoot, endPitch, endPlan, joint, levels, openings, paintStrips, plinthTop, scale, stairWidth, storeys, tiledEnd, wallPlan } from '../src/tiledPlan.js'
import { addressCells, marksSheet, paneCells, paneSheet, rustCell, sealantCells, stains } from '../src/tiledPaint.js'
import { tiledBlock } from '../src/tiledBlock.js'
import { panelBlocks } from '../src/panelBlocks.js'
import { panels, photoPlane } from '../src/projection.js'

const town = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))))
const base = stairBay.sill - 0.232
const near = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) <= t, `${a} is not ${b}`)
const walls = (() => {
  const ring = town.buildings.find(([id]) => id === wingId)[1]
  const upper = upperOutline(ring, town.architecture[wingId].entrances)
  return elevations(upper.ring, upper.entrances)
})()
const { floor, step, parapet } = levels(base)

// Draw one wall flat: a point is [along, up, out] and nothing is rendered.
function draw(sides, end = false) {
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
  const boxes = [], solid = new Batch(), concrete = new Batch(), skip = () => {}
  for (const side of sides)
    block[end ? 'end' : 'wall']({
      ...side, L: side.length, base, bottom: -1.5, eaves: end ? 15.97 : eaves, solid, concrete,
      local: (u, y, w) => Object.assign([u, y, w], { x: u, y, z: w }),
      box: (...b) => boxes.push(b), tube: skip, shadow: skip, terrace: skip, at: () => 0, entry: () => 2.62,
    })
  const [mosaic, brown, plinth, panes, marks] = batches
  block.finish()
  return { mosaic, brown, plinth, panes, marks, solid, concrete, boxes, room: panes.mesh.room }
}
const extent = points => {
  const [us, ys, ws] = [0, 1, 2].map(k => points.map(p => p[k]))
  return { left: Math.min(...us), right: Math.max(...us), low: Math.min(...ys), high: Math.max(...ys), out: Math.max(...ws), flat: Math.max(...ws) - Math.min(...ws) < 1e-9 }
}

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
  let lit = 0
  for (const side of walls) {
    const { panes, room } = draw([side]), holes = openings(side, base).filter(h => !h.own)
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

test('the joints of Gagarina 7 and 8 run on round the corner', () => {
  const joints = new Set()
  for (const side of gagarina.filter(({ id, length }) => length > 1.24 && !tiledEnd(id, length))) {
    const skip = () => {}
    panelBlocks({
      ...side, L: side.length, eaves: 15.97, forward: Math.cos(side.angle) > 0, solid: { face: skip },
      shadow: skip, tube: skip, surface: skip, entry: () => 2.6, local: () => [0, 0, 0], box: skip,
      // Panels are one storey high. The glass of the loggias is lower.
      wall: (k, corners, u, w, lo, hi) => Math.abs(hi - lo - endPitch) < 0.01 && joints.add(lo.toFixed(3)),
    })
  }
  const { floor } = endPlan(ends[0])
  for (let n = 0; n < storeys; n++) assert.ok(joints.has(floor(n).toFixed(3)), `no joint beside storey ${n}`)
  near(floor(0), endFoot)
})

test('tiles fill the ends of Gagarina 7 and 8 once, with light only inside the windows', () => {
  for (const side of ends) {
    const { mosaic, panes, marks, room } = draw([side], true), { holes } = endPlan(side), { length: L } = side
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

test('night light at Gagarina 7 and 8 stays above the sills in the photographed panes', () => {
  // Measured in the 1500 by 1000 originals: left, right, top and bottom of
  // the glass and its frame as fractions of each printed panel.
  const measured = [[0.19, 0.8, 0.08, 0.565], [0.206, 0.731, 0.106, 0.575], [0.231, 0.825, 0.3, 0.7375], [0.275, 0.85, 0.2875, 0.7125]]
  const seen = new Set()
  for (const id of [175525466, 69713250]) {
    const building = town.buildings.find(b => b[0] === id), skip = () => {}
    for (const side of elevations(building[1], town.architecture[id].entrances)) {
      const sills = [], lights = []
      panelBlocks({
        ...side, id, L: side.length, eaves: 15.97, forward: Math.cos(side.angle) > 0, solid: { face: skip },
        shadow: skip, tube: skip, surface: skip, entry: () => 2.6, local: () => [0, 0, 0],
        box: (u, y, d, w, h) => sills.push({ u, w, top: y + h / 2, h }),
        wall: (k, corners, u, w, lo, hi, off, n, m, glass) => glass && glass.length === 4 && lights.push({ u, w, lo, hi, glass }),
      })
      for (const { u, w, lo, hi, glass: [cx, cy, a, b] } of lights) {
        const shown = [cx - a / 2, cx + a / 2, cy - b / 2, cy + b / 2]
        const i = measured.findIndex(m => m.every((v, k) => Math.abs(v - shown[k]) < 0.002))
        assert.notEqual(i, -1, 'light does not match the panes in the picture')
        seen.add(i)
        const bottom = hi - (hi - lo) * shown[3], sill = sills.find(s => Math.abs(s.u - u - w / 2) < 0.01 && s.top > lo && s.top < lo + 1 && Math.abs(s.h - 0.071) < 1e-6)
        assert.ok(sill && bottom > sill.top, 'light spills below the sill')
      }
    }
  }
  assert.deepEqual([...seen].sort(), [0, 1, 2, 3])
})

test('every stair window at Gagarina 7 and 8 is lit, and only its glass', () => {
  // Corners of the two panes in one storey of the staircase, measured in the
  // 1500 by 1000 photograph 186307.
  const storey = [[917, 200], [988, 186], [988, 316], [917, 329]]
  const across = photoPlane(...storey), panes = [[0.175, 0.905, 0.19, 0.447], [0.195, 0.905, 0.61, 0.862]]
  for (const id of [175525466, 69713250]) {
    const building = town.buildings.find(b => b[0] === id), skip = () => {}
    let stairs = 0
    for (const side of elevations(building[1], town.architecture[id].entrances)) {
      const parts = []
      let door = null
      panelBlocks({
        ...side, id, L: side.length, eaves: 15.97, forward: Math.cos(side.angle) > 0, solid: { face: skip },
        shadow: skip, tube: skip, surface: skip, entry: (u) => { door = u; return 2.6 }, local: () => [0, 0, 0], box: skip,
        wall: (k, corners, u, w, lo, hi, off, n, m, glass) => glass?.length === 5 && parts.push({ k, corners, u, w, lo, hi, glass }),
      })
      if (!parts.length) continue
      stairs++
      parts.sort((a, b) => b.hi - a.hi)
      assert.equal(parts.length, 8, 'two windows on each of the four storeys above the door')
      parts.forEach(({ k, corners, u, w, lo, hi, glass: [cx, cy, a, b, always] }, i) => {
        assert.equal(k, 307)
        near(u + w / 2, door)
        // The two halves of a storey meet, and so do the storeys.
        if (i) near(hi, parts[i - 1].lo)
        const top = parts[i - i % 2].hi, height = top - parts[i - i % 2 + 1].lo, [left, right, head, foot] = panes[i % 2]
        near(height, endPitch)
        near(cx - a / 2, left, 0.002)
        near(cx + a / 2, right, 0.002)
        const from = (top - hi + (hi - lo) * (cy - b / 2)) / height, to = (top - hi + (hi - lo) * (cy + b / 2)) / height
        near(from, head, 0.002)
        near(to, foot, 0.002)
        // The picture is cut where the wall is, so neither half is stretched.
        const cut = [top - hi, top - hi, top - lo, top - lo].map(v => v / height)
        corners.forEach((corner, j) => across([0, 1, 1, 0][j], cut[j]).forEach((v, n) => near(corner[n], v, 1e-6)))
        assert.ok(always > 0.98 && always < 1, 'the staircase is lit all night')
      })
    }
    assert.equal(stairs, 3, 'one staircase behind each entrance')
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
