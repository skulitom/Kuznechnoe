import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'
import { site } from '../src/allotmentPlan.js'
import { gagarinaCourt } from '../src/gagarinaCourt.js'
import { sampler } from '../src/paving.js'
import { streetProps } from '../src/streetProps.js'
import { batchesFor } from '../src/townBatch.js'
import { readHeights } from './townData.mjs'

const H = sampler(readHeights()), Batch = batchesFor(H)
const scene = new Scene(), props = streetProps(scene, H, []), finish = props.beginBatch()
const gravel = new Batch(), other = new Batch()
gagarinaCourt({
  ...props, H, gravel, solid: other, asphalt: other, apron: other, footway: other,
  data: { buildings: [] }, strip() {}, roadLookup: { blocked: () => true },
})
finish()
const sand = gravel.finish(scene)

function top([x, z], expected, object = scene) {
  const ray = new Raycaster(new Vector3(x, expected + 3, z), new Vector3(0, -1, 0))
  const y = ray.intersectObject(object)[0]?.point.y
  assert.ok(Math.abs(y - expected) < .001, `expected ${expected} at ${x}, ${z}, got ${y}`)
}

test('the sand reaches the inside corners and the boards stay level above it', () => {
  const pit = site(992.56, -59.1, 2.26, 1.76, .362), base = H(pit.x, pit.z)
  for (const u of [-.988, 0, .988]) for (const w of [-.76, 0, .76]) {
    const p = pit.point(u, w)
    top(p, H(...p) + .169, sand)
  }
  for (const s of [-1, 1]) {
    top(pit.point(s * 1.036, 0), base + .295)
    for (const w of [.75, .87]) top(pit.point(.52, s * w), base + .326)
  }
})

test('each end of the monkey bars has its own footing under a level rail', () => {
  const bars = site(984.67, -52.82, 2.94, 1.05, .362)
  for (const u of [-1.427, 1.427]) for (const w of [-.492, .492]) {
    const p = bars.point(u, w)
    top(p, H(bars.x, bars.z) + 2.014)
    // Look down outside the hanging rungs.
    top(bars.point(u, Math.sign(w) * .552), H(...p) + .082)
  }
})
