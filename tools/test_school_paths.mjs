import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { sampler } from '../src/paving.js'
import { toLine } from '../src/highway.js'
import { mix } from '../src/lineGeometry.js'
import { molodyozhnayaRoad } from '../src/molodyozhnayaStreet.js'
import { along, gapPath, kerbs, molodyozhnaya, onStreet, plotFences, roadWidth, rocks, route, spot, trails, trodden, wicket, wicketPath, zebras } from '../src/molodyozhnayaPlan.js'
import { along as alongPioneer, footpath } from '../src/pionerskayaPlan.js'

const H = sampler(new Int16Array(readFileSync(new URL('../public/geo/height.bin', import.meta.url)).buffer))
const batch = () => ({ vertices: [], index: [], uv: [], colours: [] })
const asphalt = batch(), strips = []
molodyozhnayaRoad(route, molodyozhnaya, roadWidth, {
  asphalt, roads: batch(), gravel: batch(), footway: 'path', strip: (...args) => strips.push(args), H,
})
function points(lift) {
  const result = []
  for (let i = 0; i < asphalt.vertices.length; i += 3) {
    const [x, y, z] = asphalt.vertices.slice(i, i + 3)
    if (Math.abs(y - H(x, z) - lift) < .0001) result.push([x, z])
  }
  return result
}

test('the four pavement ends follow the stone returns on both sides of each dirt drive', () => {
  const ends = points(.068).map(p => along(...p))
  for (const turn of [kerbs[3].slice(-4), kerbs[4].slice(0, 4), kerbs[4].slice(-4), kerbs[5].slice(0, 4)])
    for (const [s, edge] of turn) if (edge < 4.8) {
      assert.ok(ends.some(([u, off]) => Math.abs(u - s) < .01 && Math.abs(off - edge - .075) < .01))
    }
  assert.ok(ends.every(([s]) => Math.abs(s - 95) > 2 && Math.abs(s - 139.6) > 2))
})

test('the upper zebra has two paved landings and the east one meets the Pionerskaya footpath', () => {
  const { s, long } = zebras[1], ramps = points(.062)
  for (const side of [-1, 1]) {
    const ends = ramps.map(p => along(...p)).filter(([, off]) => side * off > 0)
    for (const k of [-1, 1]) assert.ok(ends.some(([u, off]) =>
      Math.abs(u - s - k * long / 2) < .01 && side * off < roadWidth / 2))
  }
  assert.ok(ramps.map(p => alongPioneer(...p)).some(([u, off]) =>
    u > footpath.from + .2 && Math.abs(off - footpath.off) < footpath.wide / 2 - .3))
})

test('the two footworn approaches are clear of grass and the school path fits through the open wicket', () => {
  for (const path of [gapPath, wicketPath]) {
    const [, , width] = strips.find(([kind, line]) => kind === 'path' && line === path)
    for (let i = 1; i < path.length; i++) for (let k = 0; k <= 12; k++)
      assert.ok(trodden(...mix(path[i - 1], path[i], k / 12)))
    if (path === wicketPath) {
      for (const post of wicket) assert.ok(toLine(path, ...post) > width / 2 + .055)
      assert.ok(toLine(path, ...mix(...wicket, .5)) < .01)
    }
  }
  assert.ok(!trodden(...spot(92, -6)))
})

test('the garden fork skirts the granite and passes between the ends of the board fence', () => {
  const path = trails[1], posts = [plotFences[0].at(-1), plotFences[1][0]]
  const [, , width] = strips.find(([kind, line]) => kind === 'path' && line === path)
  assert.ok(toLine(trails[0], ...path[0]) < .01)
  assert.ok(toLine(path, ...mix(...posts, .5)) < .01)
  for (const p of posts) assert.ok(toLine(path, ...p) > width / 2 + .15)
  for (const [x, z, w] of rocks) assert.ok(toLine(path, x, z) > (w + width) / 2, [x, z])
  for (const trail of trails) for (let i = 1; i < trail.length; i++) for (let k = 0; k <= 16; k++) {
    const p = mix(trail[i - 1], trail[i], k / 16)
    assert.ok(trodden(...p) && onStreet(...p), p)
  }
})
