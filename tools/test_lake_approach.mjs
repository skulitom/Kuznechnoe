import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { lakeApproach, lakeRoad } from '../src/lakeRoad.js'
import { centreLinks } from '../src/centrePlan.js'
import { pathLift } from '../src/footpaths.js'
import { crossSection, sampler } from '../src/paving.js'

const read = name => readFileSync(new URL('../public/geo/' + name, import.meta.url))
const plan = lakeApproach(JSON.parse(read('town.json')))
const H = sampler(new Int16Array(read('height.bin').buffer))

test('the two gravel lips and the start of the footpath share their grade with the walk', () => {
  const caps = plan.walkLinks.filter(s => s.capStart || s.capEnd)
  assert.equal(caps.length, 3)
  for (const link of caps) {
    const u = link.capStart ? 0 : link.size
    const expected = link === caps.at(-1) ? pathLift : .068
    assert.ok(Math.abs(link.lift(link.start + u) - expected) < .001)
  }
  for (const s of plan.walkLinks) {
    for (let u = 0; u <= s.size; u += .04) {
      const h = s.lift(s.start + u)
      assert.ok(Math.abs(plan.height(s.x + u * s.dx, s.z + u * s.dz, 0) - h) < .001)
      assert.ok(Math.abs(h - s.lift(s.start + u + .04)) <= .0024)
    }
  }
})

test('the shore kerbs meet at shared mitres and continue into the bus stop path', () => {
  for (const k of [-.995, -.835, .835, .995]) {
    let edge = crossSection(centreLinks[0].a, -k)
    for (const link of plan.walkLinks) {
      if (!link.capStart) assert.deepEqual(crossSection(link.a, k), edge)
      edge = crossSection(link.b, k)
    }
  }
})

test('the edge line breaks at the drive, and the five white blocks follow the rock cut', () => {
  const faces = [], strips = []
  class Batch {
    vertices = []; index = []; uv = []; colours = []; draped = []
    face(...args) { faces.push(args) }
    finish() { return { material: {} } }
  }
  const frame = (x, y, z, a) => ({
    local: (u, v, w) => new Vector3(x + u * Math.cos(a) - w * Math.sin(a), y + v, z + u * Math.sin(a) + w * Math.cos(a)),
    box() {}, lamp() {},
  })
  lakeRoad(plan, {
    H, frame, Batch, roseRoad: new Batch(), roads: new Batch(), solid: new Batch(), tops: new Batch(),
    strip: (...args) => strips.push(args), assets: {}, roadLookup: { blocked: () => true },
    plants: { grass: [], shrubs: [], meadow: [], trees: [] }, rod() {}, cable() {}, rocks() {},
  })
  const near = (p, r) => Math.hypot(p[0] - 924.9, p[1] - 431) < r
  const crossing = strips.filter(([, line, width]) => width === .11 && line.some(p => near(p, 3)))
  assert.deepEqual(crossing.map(s => s[6]).sort(), [-3.47, 0])
  const breaks = strips.filter(s => s[6] === 3.47 && (near(s[1][0], 5) || near(s[1].at(-1), 5)))
  assert.equal(breaks.length, 2)
  const tops = faces.filter(([, col]) => col === 0xd9dad2)
  assert.equal(tops.length, 5)
  for (const [points] of tops) {
    for (const p of points) assert.ok(Math.abs(p.y - H(p.x, p.z) - .803) < .04)
    assert.ok(Math.abs(points[0].y - points[2].y) > .025)
  }
})
