import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { railwayNote, ticketTrays } from '../src/railwayLead.js'
import { sideSteps, stationPoint } from '../src/railwayPath.js'
import { depot, planCoordinates, walkingLevel } from '../src/plazas.js'
import { datum, nameBoards, railLocal, railPoint, stationFloor } from '../src/stationPlan.js'
import { entry, ticketBlocked } from '../src/ticketPlan.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const bag = { issued: true, neural: true, matched: true }
const read = (spot, railway, patch) => {
  let point
  railwayNote({ ...spot, watch: { day: 2 }, mode: 'walk' }, { ...bag, railway, ...patch }, (at, precise) => {
    assert.equal(precise, true)
    point = at
    return '10 m'
  })
  return point
}
function platform(u, w) {
  const [x, z] = railPoint(u, w)
  return { x, z }
}
const near = (a, b) => assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < .001)
const porch = stationPoint(entry.x, entry.w + 1.15)

test('the print leads around the timber hall to its working doorway before locating either tray', () => {
  const home = { x: 1188, z: 114 }
  near(read(home, 0), porch)
  assert.equal(read(home, 0, { matched: false }), undefined)
  assert.equal(read(home, 0, { neural: false }), undefined)
  for (const side of [-1, 1]) {
    let p = stationPoint(3 * side, -5.3)
    for (let i = 0; i < 3; i++) {
      const next = read(p, 0)
      for (let j = 0; j <= 40; j++) {
        const x = p.x + (next.x - p.x) * j / 40, z = p.z + (next.z - p.z) * j / 40
        assert.ok(!ticketBlocked(x, z, {}))
      }
      p = next
    }
    near(p, porch)
  }
  for (const tray of ticketTrays) {
    const [u] = planCoordinates(depot, tray.x, tray.z)
    const spot = stationPoint(u, 0)
    for (const stage of [0, 2, 3]) assert.equal(read(spot, stage), tray)
    assert.equal(read(spot, 3, { bay: true }), undefined)
    assert.equal(read(spot, 3, { matched: false }), undefined)
    near(read(spot, 1), porch)
  }
})

test('both sign readings use the side stair gap in both directions and allow independent arrivals', () => {
  const lower = read(porch, 1), upper = read(lower, 1)
  const [u0, w0] = railLocal(lower.x, lower.z), [u1, w1] = railLocal(upper.x, upper.z)
  assert.ok(Math.abs(u0 - sideSteps.u) < .01 && Math.abs(u1 - u0) < .01)
  assert.ok(w0 < sideSteps.w && w1 > sideSteps.w + sideSteps.length)
  const height = w => {
    const [x, z] = railPoint(u0, w)
    return stationFloor(x, z, walkingLevel(x, z, datum))
  }
  let last = height(w0)
  for (let j = 1; j < 80; j++) {
    const w = w0 + (w1 - w0) * j / 80, h = height(w)
    assert.ok(Math.abs(h - last) < .17)
    last = h
    if (w >= sideSteps.w && w < sideSteps.w + sideSteps.length - .1) {
      near(read(platform(u0, w), 1), upper)
      near(read(platform(u0, w), 2), lower)
    }
  }
  for (const u of nameBoards) {
    const s = platform(u, 0)
    near(read(s, 1, { matched: false }), platform(u, -2.45))
    near(read(s, 2), upper)
  }
  near(read(upper, 2), lower)
  near(read(lower, 2), porch)
})
