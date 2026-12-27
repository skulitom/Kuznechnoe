import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { readTown } from './townData.mjs'
import { elevations } from '../src/frontage.js'
import { schoolHomes, schoolRow } from '../src/schoolHomes.js'

// Street side of Molodyozhnaya 7, viewed from the same end as photo 186312.
const town = readTown(), id = 175525465
const [, ring] = town.buildings.find(([way]) => way === id)
const { doors, length: L } = elevations(ring, town.architecture[id].entrances)
  .find(side => !side.doors.length && side.length > 15)
const boxes = [], tubes = [], faces = [], windows = [], drains = []
schoolHomes({
  id, L, doors, eaves: 7.38, shadow() {}, local: (...p) => new Vector3(...p),
  brickWindow: (u, n, w, low, high, d) => windows.push([new Vector3(u - w / 2, low, d), new Vector3(u + w / 2, high, d)]),
  pipe: u => drains.push(u), box: (...args) => boxes.push(args),
  tube: (...args) => tubes.push(args), solid: { face: points => faces.push(points) },
}, { add() {} })
const near = (a, b) => Math.abs(a - b) < .0001
const slabs = boxes.filter(([, , , width, , depth]) => width > 1.8 && depth > .9)

test('four balcony doors meet their slabs, with clear glass and no sill across the leaves', () => {
  assert.equal(slabs.length, 4)
  assert.equal(windows.length, 20)
  for (const [u, y, , , h] of slabs) {
    const foot = y + h / 2
    const [a, b] = windows.find(([a, b]) => a.y > foot && near((a.x + b.x) / 2, u))
    const panels = boxes.filter(([x, , , w]) => near(x, u) && near(w, b.x - a.x))
    assert.ok(panels.some(([, v, , , tall]) => near(v + tall / 2, a.y) && v - tall / 2 <= foot))
    assert.ok(!boxes.some(([x, v, , , , d]) => near(x, u) && Math.abs(v - a.y) < .1 && d > .17))
  }
})

test('the first two railings are open and the other two carry pitched covers on their corner posts', () => {
  const covers = faces.filter(points => points.every(p => p.y > 6.3 && p.y < 7))
  const posts = tubes.filter(([a, b]) => b[1] - a[1] > 1)
  assert.equal(posts.length, 4)
  for (const [i, [u, , , width]] of slabs.entries()) {
    const above = posts.filter(([[x]]) => Math.abs(x - u) < width / 2)
    assert.equal(above.length, i < 2 ? 0 : 2)
    for (const [[x, y, d], [, top]] of above) {
      assert.ok(boxes.some(([a, b, c, w]) => Math.abs(a - x) < w / 2 && Math.abs(b - y) <= .021 && near(c, d)))
      const roof = covers.find(points => points.some(p => p.x < u && p.x > u - 1.2) && points.some(p => p.x > u))
      const back = roof.find(p => p.z === 0), front = roof.find(p => p.z > 1)
      assert.ok(front.y < back.y && d < front.z)
      const gap = back.y + (front.y - back.y) * d / front.z - top
      assert.ok(gap > 0 && gap < .08)
    }
  }
})

test('the screen weaves through the last railing and the cloth folds over it', () => {
  const [u, y] = slabs.at(-1)
  const screen = faces.filter(points => points.every(p => p.y < y + .8 && p.z > 0))
  assert.equal(screen.length, 8 * 12)
  for (const points of screen) {
    assert.ok(points.every(p => Math.abs(p.x - u) < 1 && p.y > y))
    assert.ok(points.some(p => p.z < .88) && points.some(p => p.z > .9))
  }
  const [, centre, , , height] = boxes.find(([x, v]) => x === u && near(v, y + 1.08))
  const fold = faces.filter(points => points.every(p => Math.abs(p.y - centre - height / 2) < .001))
  assert.ok(fold.length && fold.every(points => points.some(p => p.z < .87) && points.some(p => p.z > .91)))
})

test('the downpipe clears the photographed openings on both floors', () => {
  assert.equal(drains.length, 1)
  const [u] = drains
  assert.ok(near(u, L / 2))
  for (const [a, b] of windows) assert.ok(u + .2 < a.x || u - .2 > b.x)
})

test('every Molodyozhnaya wall is continuous around its recessed glass and door panels', () => {
  for (const [id, no] of schoolRow) {
    const [, ring] = town.buildings.find(([way]) => way === id)
    let count = 0, leaves = 0
    for (const side of elevations(ring, town.architecture[id].entrances)) {
      const eaves = no === 9 ? 7.05 : 7.38, L = side.length
      const masonry = [], openings = [], sills = [], slabs = []
      const surface = ([x, y, d], [r, top]) => {
        if (d === 0) masonry.push({ l: x, r, low: y, top })
      }
      schoolHomes({
        ...side, id, L, eaves, forward: Math.cos(side.angle) > 0, local: (...p) => p,
        shadow() {}, tube() {}, entry() {}, pipe() {}, solid: { face() {} },
        bricks: { face: points => surface(points[0], points[2]) },
        box(u, y, d, w, h, depth) {
          if (d < 0 && near(depth, .048)) {
            const glass = openings.find(g => near(g.l + g.r, 2 * u) && near(g.low, y + h / 2))
            assert.ok(glass && near(glass.r - glass.l, w))
            glass.low = y - h / 2
            leaves++
          }
          if (near(h, .144)) slabs.push({ u, top: y + h / 2 })
          if (near(h, .068) && d < depth / 2) sills.push({ u, top: y + h / 2 })
        },
        brickWindow(u, n, w, low, top, d, door) {
          assert.ok(d < -.1 && top < eaves && low > .585)
          assert.ok(u > w / 2 && u < L - w / 2)
          openings.push({ l: u - w / 2, r: u + w / 2, low, top, door })
        },
      }, { add(point) { surface(point(0, 1), point(1, 0)) } })
      for (const { l, r, low, top, door } of openings) {
        const fittings = door ? slabs : sills
        assert.ok(fittings.some(b => near(2 * b.u, l + r) && near(b.top, low)))
        assert.ok(!masonry.some(m => m.l < r - .001 && m.r > l + .001 &&
          m.low < top - .001 && m.top > low + .001))
      }
      const filled = [...masonry, ...openings].reduce((sum, b) => sum + (b.r - b.l) * (b.top - b.low), 0)
      assert.ok(near(filled, L * (eaves - .585)), 'gap at No. ' + no)
      count += openings.length
    }
    assert.equal(count, no === 9 ? 60 : 42)
    assert.equal(leaves, [3, 5, 7].includes(no) ? 4 : 0)
  }
})
