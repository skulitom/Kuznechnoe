import test from 'node:test'
import assert from 'node:assert/strict'
import { gardenPaths, gardenRoad } from '../src/gardenStreets.js'
import { streets, sands, lines, landing, piers } from '../src/gardenStreetsPlan.js'
import { gravelWidth } from '../src/roadSurface.js'
import { dist } from '../src/lineGeometry.js'

function collect(line) {
  const strips = [], kit = { strip: (_, points, width, lift) => strips.push({ points, width, lift }) }
  if (line) assert.ok(gardenRoad(line, kit))
  else gardenPaths(kit)
  return strips
}

test('garden tracks turn at the surveyed points and keep their paired wheel treads', () => {
  for (const [name, line] of Object.entries(streets)) {
    const runs = collect(line)
    const points = runs.flatMap(run => run.points)
    // The lakeside end of Beryozovaya is the separately laid turning area.
    for (const p of line.slice(name === 'beryozovaya' ? 1 : 0))
      assert.ok(points.some(q => dist(p, q) < .001), [name, p])
    for (const run of runs) {
      assert.ok(gravelWidth(run.width) >= gravelWidth(2.5))
      assert.ok(run.points.length > 1)
    }
  }
})

test('the fan of sand meets Beryozovaya without gaps or coplanar joints', () => {
  const sand = collect().slice(0, sands.length)
  let last = collect(streets.beryozovaya)[0].lift
  let seam = lines.beryozovaya.spot(landing)
  for (const { points: [start, end], lift } of sand) {
    assert.ok(lift < last)
    assert.ok(dist(start, seam) > .3 && dist(start, seam) + dist(seam, end) < dist(start, end) + .001)
    last = lift
    seam = end
  }
})

test('both footpaths spread out over the last steps onto the plank piers', () => {
  const paths = collect().filter(p => p.width < 2)
  for (const pier of piers) {
    const apron = paths.find(p => dist(p.points.at(-1), pier.from) < .01)
    assert.ok(apron)
    assert.ok(paths.some(p => p.width < apron.width && dist(p.points.at(-1), apron.points[0]) < .01))
  }
})
