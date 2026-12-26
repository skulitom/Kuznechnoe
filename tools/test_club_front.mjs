import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { club } from '../src/plazas.js'
import { clubFront } from '../src/landmarks.js'
import { photoPlane } from '../src/projection.js'

const boxes = [], rods = [], awnings = []
clubFront({
  box: (...b) => boxes.push(b),
  local: (...v) => new Vector3(...v),
  rod: (a, b) => rods.push([a, b]),
  roof: { awning: (_, ...b) => awnings.push(b) },
}, { add() {} })

test('the nine glazed bays and six door leaves line up with the mullions in town.jpg', () => {
  const photo = photoPlane([28, 46], [929, 62], [937, 439], [27, 448])
  for (const [h, edges] of [
    [5.28, [74, 145, 214, 284, 353, 421, 488, 555, 621, 687]],
    [1.16, [285, 319, 355, 389, 424, 457, 492]],
  ]) {
    const posts = boxes.filter(([, y, , w, height]) => w < 0.07 && Math.abs(y - h) < height / 2 && (h > 3 || height < 3))
    assert.equal(posts.length, edges.length)
    for (const [i, [x]] of posts.entries()) {
      const [pixel] = photo(x / club.width, 1 - h / 10.7)
      assert.ok(Math.abs(pixel - edges[i]) < 3)
    }
  }
})

test('pulls face in pairs and the canopy underside sits over the same six leaves as the walkable slab', () => {
  const pulls = rods.filter(([a, b]) => a.y < b.y)
  assert.equal(pulls.length, 6)
  for (let i = 0; i < pulls.length; i += 2) {
    const gap = pulls[i + 1][0].x - pulls[i][0].x
    assert.ok(gap > 0.17 && gap < 0.25)
  }
  const [[x, y, z, w, d]] = awnings
  assert.ok(boxes.some(([u, h, v, width, height, depth]) =>
    x === u && z === v && w === width && d === depth && Math.abs(y - h - height / 2) < 1e-6))
  const fittings = boxes.filter(([u, h, v, width, height, depth]) =>
    Math.abs(x - u) + width / 2 < w / 2 && v > 0.5 && v + depth / 2 < z + d / 2 &&
    height < 0.08 && h + height / 2 > y - 0.18)
  assert.equal(fittings.length, 6)
})
