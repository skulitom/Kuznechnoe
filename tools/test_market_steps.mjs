import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { market, marketLift, shopFloor } from '../src/novostroyekPlan.js'
import { serviceEntrances } from '../src/pyaterochka.js'
import { sampler } from '../src/paving.js'

test('both sets of supermarket service steps meet the apron with even rises and supported rails', () => {
  const heights = readFileSync('public/geo/height.bin')
  const H = sampler(new Int16Array(heights.buffer, heights.byteOffset, heights.byteLength / 2))
  const boxes = [], rods = []
  serviceEntrances((...p) => p, (...b) => boxes.push(b), (a, b) => rods.push([a, b]), H)
  const landings = boxes.filter(([, , , , , d]) => d > 1)
  assert.equal(landings.length, 2)
  for (const [u, y, , w, h] of landings) {
    const steps = boxes.filter(([x, , , , height]) => x === u && height === .048)
    assert.equal(steps.length, 2)
    const ground = H(...market.point(u, 2.146)) + marketLift - shopFloor
    const levels = [y + h / 2, ...steps.map(([, top, , , thick]) => top + thick / 2), ground]
    const rise = levels[0] - levels[1]
    assert.ok(rise > .105 && rise < .18)
    for (let i = 1; i < 4; i++) assert.ok(Math.abs(levels[i - 1] - levels[i] - rise) < 1e-6)
    const posts = rods.filter(([[x, a, z], [, b]]) => z > 1.9 && b - a > .8 && Math.abs(x - u) < w / 2)
    assert.equal(posts.length, 2)
    for (const [[, a]] of posts) assert.equal(a, levels[2])
  }
})
