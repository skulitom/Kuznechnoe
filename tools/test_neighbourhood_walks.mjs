import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gagarina, maples, streetLine, streetPoint } from '../src/gagarinaPlan.js'
import { driveKerb, gagarinaRoad } from '../src/gagarinaStreet.js'
import { toLine } from '../src/highway.js'
import { dist, mix } from '../src/lineGeometry.js'
import { pathTiles } from '../src/pathTiles.js'
import { roadSections } from '../src/paving.js'
import { walker } from '../src/walk.js'
import { backLane, plotTrees } from '../src/zelyonayaPlan.js'
import { plotAccess, zelyonayaRoad } from '../src/zelyonayaStreet.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const player = walker(town, {}, true)
const street = streetLine(town.roads)
const strips = []
const kit = {
  asphalt: 'asphalt', roads: 'roads', footway: 'footway', gravel: 'gravel', apron: 'apron',
  strip: (batch, line, width) => strips.push({ batch, line, width }),
}
gagarinaRoad(street, gagarina, town.roads.find(([line]) => line === street)[1], kit)
zelyonayaRoad(backLane, '', 5.8, kit)
plotAccess(kit)

function walk(line) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.ceil(dist(a, b) * 2)
    for (let k = 0; k <= n; k++) {
      const [x, z] = mix(a, b, k / n)
      assert.deepEqual(player.start(x, z, 0), { x, z })
    }
  }
}

test('the earth under the hall maples laps under the kerb and the asphalt', () => {
  const bed = strips.find(s => s.batch === 'roads' && s.width > 1 && s.line[0][1] < -140)
  const covered = p => assert.ok(toLine(bed.line, ...p) < bed.width / 2 - .12, p)
  for (const p of driveKerb(street).slice(1, -1)) covered(p)
  for (const [z, off] of maples) if (z < -110) {
    covered(streetPoint(street, z, off))
    covered(streetPoint(street, z, -3.5))
  }
})

test('the hospital shoulder skirts the field stones without crossing the road', () => {
  const bank = strips.find(s => s.batch === 'roads' && s.line[0][1] > -25)
  const reaches = bank.line.map(p => toLine(street, ...p) + bank.width / 2)
  assert.ok(Math.max(...reaches) > 5.3 && Math.max(...reaches) < 5.7)
  for (const [z, off] of [[-10.4, -5.4], [-2.4, -5.2], [4.9, -5.4], [12.6, -5.3]]) {
    assert.ok(toLine(bank.line, ...streetPoint(street, z, off)) > bank.width / 2)
    assert.ok(toLine(bank.line, ...streetPoint(street, z, -3.25)) < bank.width / 2)
  }
  walk(bank.line)
})

test('both treads join the gravel at each end and leave grass along the middle', () => {
  const tiles = pathTiles()
  for (const { line, width } of strips.filter(s => s.batch === 'footway')) {
    tiles.add(roadSections(line, width / 2), width)
    walk(line)
  }
  const grass = ([x, z]) => {
    const rows = [x, 0, z, .15]
    tiles.trim(rows)
    return rows.length > 0
  }
  for (const p of [backLane[6], backLane[15]]) assert.ok(!grass(p))
  const track = backLane.slice(6, 16)
  for (const [i, b] of track.slice(1).entries()) {
    const a = track[i], [x, z] = mix(a, b, .5)
    assert.ok(grass([x, z]))
    for (const side of [-.79, .79]) {
      const t = side / dist(a, b)
      assert.ok(!grass([x - t * (b[1] - a[1]), z + t * (b[0] - a[0])]))
    }
  }
})

test('the pale drive passes clear of trunks and meets the lane, and the turning place touches its drive', () => {
  const drive = strips.find(s => s.batch === 'apron')
  for (const p of plotTrees) assert.ok(toLine(drive.line, ...p) > drive.width / 2 + .3)
  assert.ok(toLine(backLane, ...drive.line.at(-1)) < .05)
  walk(drive.line)
  const pad = strips.find(s => s.width > 10)
  const [lane] = town.roads.find(([line]) => line[0][0] === 482.8 && line[0][1] === 322)
  for (const p of pad.line) assert.ok(toLine(lane, ...p) < pad.width / 2 + .6)
  walk(pad.line)
})
