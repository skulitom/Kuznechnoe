import assert from 'node:assert/strict'
import test from 'node:test'
import { site } from '../src/allotmentPlan.js'
import { breadDoor, pavilions, thresholds } from '../src/fairPlan.js'
import { shopPavilions } from '../src/streetMarket.js'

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
