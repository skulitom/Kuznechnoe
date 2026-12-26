import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bathhouse } from '../src/bathhouse.js'

// Capture the elevations in their own coordinates, as seen from the drive.
const data = JSON.parse(readFileSync('public/geo/town.json', 'utf8'))
const faces = [], walls = []
const noop = () => {}, blank = { face: noop }
bathhouse({
  data, frame: () => {
    walls.push({ panels: [], pipes: [] })
    return { local: (u, y, d) => new T.Vector3(u, y, d), box: noop }
  },
  solid: { face: (points, colour, uv, indices) => faces.push({ points, indices }) },
  glazing: { face: points => walls.at(-1).panels.push(points) }, atlas: { uv: noop },
  rod: (a, b, r) => { if (b.y - a.y > 6) walls.at(-1).pipes.push([a.x, r]) },
  tops: blank, apron: blank, redWalls: blank, steps: { add: noop },
})

test('the nine rooftop letters are solid, with an open centre in О', () => {
  const letters = faces.filter(f => f.points.length > 4 && f.points.every(p => p.y > 34.5))
  const fronts = letters.filter(f => f.points[0].z > -.34)
  assert.equal(fronts.length, 9)
  assert.equal(letters.length, 18)
  for (const { points, indices } of letters)
    for (let i = 0; i < indices.length; i += 3) {
      const t = new T.Triangle(...indices.slice(i, i + 3).map(k => points[k]))
      assert.ok(t.getArea() > 1e-6)
      assert.ok(!t.containsPoint(new T.Vector3(14.67, 35.18, points[0].z)))
    }
})

test('the downpipes pass outside the two end windows of the recessed front', () => {
  const { panels, pipes } = walls.find(w => w.panels.length === 22)
  assert.equal(pipes.length, 2)
  for (const [l, r] of panels)
    for (const [x, radius] of pipes)
      assert.ok(x + radius < l.x || x - radius > r.x)
})
