import assert from 'node:assert/strict'
import test from 'node:test'
import { hut, huts } from '../src/pondGardens.js'
import { centreHuts } from '../src/centrePlan.js'
import { cornerHuts } from '../src/crossroads.js'

test('the gables close up to the roof lining and each door fits under the actual roof', () => {
  let low = 0
  for (const spec of [...huts, ...centreHuts, ...cornerHuts]) {
    const [plan, , , , kind] = spec
    const sheets = [], ends = [], doors = []
    hut(spec, {
      H: () => 0, rod() {}, solid: { face() {} },
      cover: (ridge, _, lip) => sheets.push([ridge, lip]),
      frame: () => ({
        local: (x, y, z) => ({ x, y, z }),
        box: (x, y, z, w, h) => { if (w === .892) doors.push([Math.abs(x) + w / 2, y + h / 2]) },
      }),
      wood: { face(points, paint, uv) {
        if (points.length !== 3) return
        assert.ok(uv.filter((_, i) => i % 2).every(v => v > 100 / 640 && v < 1))
        ends.push(points)
      } },
    })
    assert.equal(ends.length, 2)
    assert.equal(sheets.length, 2)
    const [[ridge, lip]] = sheets, height = x => ridge.y + Math.abs(x / lip.x) * (lip.y - ridge.y)
    for (const face of ends) for (const p of face) assert.ok(Math.abs(height(p.x) - p.y - .035) < 1e-6)
    assert.equal(doors.length, kind === 'booth' || kind === 'hill' ? 0 : 1)
    for (const [jamb, top] of doors) {
      assert.ok(jamb < plan.w / 2)
      assert.ok(top < height(jamb) - .035)
      if (top < 1.9) low++
    }
  }
  assert.equal(low, 2)
})
