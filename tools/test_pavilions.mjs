import assert from 'node:assert/strict'
import test from 'node:test'
import { site } from '../src/allotmentPlan.js'
import { breadDoor, counters, pavilions, thresholds } from '../src/fairPlan.js'
import * as T from 'three'
import { marketFruit, shopPavilions } from '../src/streetMarket.js'

test('the bread kiosk has a single glazed leaf on the open side of the planned hinge', () => {
  const panes = [], pulls = [], signs = [], fronts = []
  function frame(x, y, z, a) {
    const plane = site(x, z, 0, 0, a)
    function point(u, h, v) {
      const [X, Z] = plane.point(u, v)
      return [X, y + h, Z]
    }
    const front = { point, boxes: [] }
    fronts.push(front)
    return {
      local: point,
      box(...box) {
        front.boxes.push(box)
        const [u, h, v, width, height] = box
        if (width < 0.09 && u < 0 && height > 0.28 && height < 0.4 && h > 1 && h < 1.3) pulls.push(point(u, h, v))
      },
    }
  }
  shopPavilions({
    frame, tops: { face() {} }, glass: { face: (points) => panes.push(points) }, rod() {},
  }, (point, u, h, v, w, d, title) => { if (title === 'ОТКРЫТО') signs.push(point(u, h, v)) })

  const atDoor = ([x, , z]) => breadDoor.contains(x, z, 0.1)
  assert.equal(panes.length, 3 * pavilions.length)
  assert.equal(panes.filter((pane) => pane.every(atDoor)).length, 1)
  assert.equal(signs.filter(atDoor).length, 1)
  assert.equal(pulls.length, 2)
  assert.equal(pulls.filter(atDoor).length, 1)
  for (const [i, step] of thresholds.entries()) {
    const { point, boxes } = fronts[i]
    assert.equal(Math.max(...boxes.map(([, y, , , h]) => point(0, y + h / 2, 0)[1])), step.top)
  }
})

test('market fruit keeps a closed outline at a distance and full detail nearby, through binoculars and in shadows', () => {
  const fruit = marketFruit(counters.map(({ x, z }) => [
    new T.Matrix4().makeScale(.05, .07, .12).setPosition(x, 16, z), new T.Color(0x50a944),
  ]))
  const camera = new T.PerspectiveCamera(74), sphere = fruit.geometry, full = sphere.index
  const draw = () => fruit.onBeforeRender(null, null, camera)
  camera.position.set(1321.55, 21.8, 18.91)
  draw()
  assert.equal(sphere.index.count, full.count / 6)
  assert.equal(sphere.userData.full, full)
  assert.equal(fruit.count, counters.length)
  // Every edge has exactly one opposite edge, with the faces pointing out.
  const edges = new Set(), indices = sphere.index.array
  const point = i => new T.Vector3().fromBufferAttribute(sphere.attributes.position, i)
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.subarray(i, i + 3)
    assert.ok(point(a).cross(point(b)).dot(point(c)) > 0)
    for (const [u, v] of [[a, b], [b, c], [c, a]]) edges.add(u + ',' + v)
  }
  assert.equal(edges.size, indices.length)
  for (const edge of edges) assert.ok(edges.has(edge.split(',').reverse().join(',')))
  fruit.onBeforeShadow()
  assert.equal(sphere.index, full)
  draw()
  camera.zoom = 5
  camera.updateProjectionMatrix()
  draw()
  assert.equal(sphere.index, full)
  camera.zoom = 1
  camera.updateProjectionMatrix()
  draw()
  camera.position.copy(fruit.boundingSphere.center)
  draw()
  assert.equal(sphere.index, full)
})
