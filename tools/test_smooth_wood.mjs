import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { bent, smoothWood } from '../src/smoothWood.js'

const V = (...p) => new T.Vector3(...p)
const points = [V(0, 0, 0), V(.2, 1, 0), V(.1, 2, .3), V(.6, 2.9, .4), V(.7, 4, .1)], radii = [.4, .3, .25, .2, .1], colours = [0x202020, 0x606060]
function skin(...stem) {
  const wood = smoothWood()
  wood.stem(...stem)
  const { geometry } = wood.finish(new T.Scene(), new T.MeshBasicMaterial())
  const read = (name) => Array.from({ length: geometry.attributes[name].count }, (_, i) => V().fromBufferAttribute(geometry.attributes[name], i))
  return { geometry, at: read('position'), normal: read('normal'), colour: read('color') }
}

test('a bend passes through every given point', () => {
  const way = bent(points, 3)
  assert.equal(way.length, 13)
  points.forEach((p, i) => assert.ok(way[3 * i][0].distanceTo(p) < 1e-9 && way[3 * i][1] === i))
})

test('a trunk is one closed skin, with no step in width or colour', () => {
  const sides = 8, { geometry, at, normal, colour } = skin(points, radii, colours, { parts: 3, sides })
  const ring = (i) => at.slice(i * (sides + 1), (i + 1) * (sides + 1)), rings = at.length / (sides + 1), way = bent(points, 3)
  assert.equal(rings, way.length)
  const wide = Array.from({ length: rings }, (_, i) => ring(i).map((p) => p.distanceTo(way[i][0])))
  for (const [i, around] of wide.entries()) {
    assert.ok(Math.max(...around) - Math.min(...around) < 1e-6, 'round')
    assert.ok(ring(i)[0].distanceTo(ring(i)[sides]) < 1e-6, 'closed behind')
    if (!i) continue
    assert.ok(around[0] < wide[i - 1][0] && wide[i - 1][0] - around[0] < .04, `width at ${i}`)
    assert.ok(Math.abs(colour[i * (sides + 1)].x - colour[(i - 1) * (sides + 1)].x) < .05, `colour at ${i}`)
    // The skin does not twist: each line of it runs straight on.
    ring(i).forEach((p, s) => assert.ok(p.distanceTo(ring(i - 1)[s]) < .55, `twist at ${i}`))
  }
  // Every piece uses the rings of its neighbours, and faces outwards.
  const index = geometry.index.array, a = V(), b = V()
  assert.equal(index.length, 6 * sides * (rings - 1))
  assert.equal(new Set(index).size, at.length)
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = index.slice(i, i + 3)
    a.subVectors(at[q], at[p]).cross(b.subVectors(at[r], at[p]))
    assert.ok(a.dot(normal[p]) > 0, `piece ${i / 3}`)
  }
  assert.ok(normal.every((n) => Math.abs(n.length() - 1) < 1e-5))
})

test('a stem may run any way, straight along an axis too', () => {
  for (const way of [V(1, 0, 0), V(-1, 0, 0), V(0, 1, 0), V(0, -1, 0), V(0, 0, 1)]) {
    const { at, normal } = skin([V(), way.clone(), way.clone().multiplyScalar(2)], [.1, .08, .002], [0x555555])
    assert.ok([...at, ...normal].every((p) => Number.isFinite(p.x + p.y + p.z)))
  }
})
