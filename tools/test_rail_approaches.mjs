import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { stationRoads } from '../src/stationRoads.js'
import { pavedTo, station, stationRoute, stationStreet, works, worksWidth } from '../src/stationRoadsPlan.js'

const { roads } = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const strips = [], lots = []
const kit = {
  H: (x, z) => x * .12 + z * .03,
  roads: { vertices: [], colours: [], uv: [], index: [], outline(points, h) { lots.push({ points, h }) } },
  gravel: 'gravel', northRoad: 'coat',
  strip: (target, path, width, h) => strips.push({ target, path, width, h }),
}
for (const [line, , , name] of roads) stationRoads(line, name, kit)

test('the gravel and the sand behind No. 9 share the exact junction with the through drive', () => {
  const end = stationRoute.at(-1)
  const atEnd = p => p[0] === end[0] && p[1] === end[1]
  assert.ok(roads.some(([path, , , name]) => name !== stationStreet && path.some(atEnd)))
  const drive = strips.find(s => s.target === kit.gravel && s.width === 4.8)
  assert.deepEqual(drive.path.at(-1), end)
  assert.ok(strips.some(s => s.target === kit.roads && atEnd(s.path.at(-1))))
})

test('the two station access lanes run above yard sand and underneath the continuous tar', () => {
  const coat = strips.find(s => s.target === kit.northRoad && s.width < worksWidth)
  for (const x of [766.1, 790.1]) {
    const lane = strips.find(s => s.path[0][0] === x && s.target === kit.gravel)
    const [u, v] = lane.path.at(-1)
    const [s] = station.along(u, v)
    const mouth = lots.filter(p => p.points.some(([x, z]) => {
      const [along, off] = station.along(x, z)
      return Math.abs(along - s) < 12 && off > 3 && off < 15
    }))
    assert.ok(mouth.length && mouth.every(p => p.h < lane.h) && lane.h < coat.h)
  }
})

test('the last sand shoulders feather into the drive at No. 7 and both sides of the haul road', () => {
  for (const [line, s, half] of [[station, pavedTo, 3.1], [works, 640, (worksWidth + 1.1) / 2]]) {
    for (const sign of [-1, 1]) {
      assert.ok(lots.some(({ points }) => {
        const [[a], [, b], [c, d]] = (sign === 1 ? points : [...points].reverse()).map(p => line.along(...p))
        return Math.abs(a - s) < 1 && c > s + 3 && sign * b > half + .9 && Math.abs(d - sign * half) < .001
      }))
    }
  }
})
