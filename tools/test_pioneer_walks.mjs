import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sampler } from '../src/paving.js'
import { pathLift } from '../src/footpaths.js'
import { toLine } from '../src/highway.js'
import { dist, mix } from '../src/lineGeometry.js'
import { pionerskayaRoad } from '../src/pionerskayaStreet.js'
import { pionerskaya, route, roadWidth, kerbs, wornPath, gravelPath, lawnPath, trodden, spot } from '../src/pionerskayaPlan.js'

const read = file => readFileSync(new URL('../public/geo/' + file, import.meta.url))
const { roads } = JSON.parse(read('town.json'))
const H = sampler(new Int16Array(read('height.bin').buffer))
const [walk] = roads.find(([line, w]) => w === 1.55 && line[0][0] === 1175.1)
const asphalt = { vertices: [], index: [], uv: [], colours: [] }, strips = []
const kit = { H, asphalt, footway: 'path', roads: 'sand', strip: (...args) => strips.push(args) }
pionerskayaRoad(walk, '', 1.55, kit)
pionerskayaRoad(route, pionerskaya, roadWidth, kit)

test('the gravel becomes a single tread round the kerb and meets the drive on the way to Sadovaya', () => {
  const paths = strips.filter(([batch]) => batch === 'path')
  const [, turn, wide] = paths.find(([, line]) => dist(line[0], spot(...gravelPath.at(-1))) < .01)
  assert.deepEqual(turn.at(-1), walk[0])
  assert.ok(paths.some(([, line]) => dist(line[0], walk[0]) < .01))
  for (const p of kerbs[5]) assert.ok(toLine(turn, ...spot(...p)) > wide / 2 + .075)
})

test('the footworn lines show through the sand with grass still beside them', () => {
  for (const route of [gravelPath, wornPath, lawnPath]) {
    const path = route.map(p => spot(...p))
    for (let i = 1; i < path.length; i++) for (let k = 0; k <= 10; k++) {
      const [x, z] = mix(path[i - 1], path[i], k / 10)
      if (route !== gravelPath) assert.ok(trodden(x, z))
      for (const [batch, line, width, lift] of strips)
        if (batch === 'sand' && width > .5 && toLine(line, x, z) < width / 2) assert.ok(lift < pathLift, [x, z])
    }
  }
  for (const [s, off] of [[245, -7.7], [170, 5.8], [205, 5.7]]) assert.ok(!trodden(...spot(s, off)))
})

test('the east return of the drive beside No. 1 has asphalt against each kerbstone at the local grade', () => {
  const points = []
  for (let k = 0; k < asphalt.vertices.length; k += 3) {
    const [x, y, z] = asphalt.vertices.slice(k, k + 3)
    assert.ok(Number.isFinite(y))
    if (Math.abs(y - H(x, z) - .06) < .001) points.push([x, z])
  }
  for (const p of kerbs[0].slice(0, 5)) assert.ok(points.some(q => dist(spot(...p), q) < .001))
})
