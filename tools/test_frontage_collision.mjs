import assert from 'node:assert/strict'
import test from 'node:test'
import { site } from '../src/allotmentPlan.js'
import { elevations } from '../src/frontage.js'
import { sampler } from '../src/paving.js'
import { bearing, datum, deck, railPoint, stationBins, stationFloor } from '../src/stationPlan.js'
import { shopPad } from '../src/terracePlan.js'
import { flight } from '../src/toss.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const town = readTown(), H = sampler(readHeights())
const floor = (x, z) => stationFloor(x, z, H(x, z))
const state = {}, player = walker(town, state, true, floor, H)
const kiosk = site(shopPad[0], shopPad[1], 0, 0, shopPad[2])
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < .025, `${actual} expected near ${expected}`)

// Walk from one metre outside the line of posts towards the façade.
function approach({ point, a }, u, w) {
  const [x, z] = point(u, w + 1)
  Object.assign(state, { x, z, yaw: -a })
  player.reset()
  player.step(.8, 0, -1, false)
  return w + 1 + (state.z - z) * Math.cos(a) - (state.x - x) * Math.sin(a)
}

test('the kiosk has two solid posts and a clear way up the centre of the porch', () => {
  for (const u of [6.777, 8.569]) {
    assert.ok(player.start(...kiosk.point(u, 1.26), 0).error)
    near(approach(kiosk, u, 1.26), 1.26 + .037 + .42)
  }
  near(approach(kiosk, 7.673, 1.26), .42)
})

test('the corner canopy at No. 11 is open between its three uprights', () => {
  const [, ring] = town.buildings.find(([id]) => id === 24877938)
  const { x, z, angle } = elevations(ring, []).find(s => s.length < 16 && Math.cos(s.angle) > 0)
  const end = site(x, z, 0, 0, angle)
  for (const u of [-.49, 1.47, 3.56]) near(approach(end, u, 2.43), 2.43 + .052 + .42)
  for (const u of [.49, 2.515]) assert.ok(approach(end, u, 2.43) < 1.5)
})

test('the kiosk planters, bin and individual retaining wall caps follow their own ground', () => {
  for (const [u, w, height] of [[-1.07, 4.362, .409], [4.018, 4.362, .409], [9.522, 1, .871],
    [16.103, -10.097, .603], [16.103, .19, .603]]) {
    const p = kiosk.point(u, w)
    near(player.surface(...p), H(...p) + height)
    near(player.surface(...kiosk.point(u + .14, w + .1)), H(...p) + height)
  }
})

test('the station shelter has gaps between its front posts and room beside the bench', () => {
  const level = (u, w) => player.surface(...railPoint(u, w)) - datum - deck
  for (const u of [29.84, 31.45, 33.06]) near(level(u, -1.072), 2.36)
  for (const u of [30.65, 32.26]) near(level(u, -1.072), 0)
  near(level(31.45, -2.019), .481)
  near(level(31.91, -2.206), .954)
  for (const u of [30.18, 32.72]) near(level(u, -2.019), 0)
  for (const [u, w, h] of stationBins) near(player.surface(...railPoint(u, w)), datum + h + .699)
})

test('a throw clears the edge of a bin where a foot still has support', () => {
  const [u, w, h] = stationBins[0], top = datum + h + .699
  const [x, z] = railPoint(u, w), [a, b] = railPoint(u + .29, w)
  near(player.surface(a, b), top)
  for (const blocked of [player.wallAt, player.snowBlocked]) {
    assert.ok(blocked(x, top - .04, z), 'just below the lip')
    assert.ok(!blocked(x, top + .04, z), 'over the lip')
    assert.ok(!blocked(a, top - .3, b), 'beside the bin')
    assert.ok(!blocked(x, top - .04, z, true), 'the drawn faces take over once measured')
  }
  assert.ok(player.blockedAt(x, z, top - .2), 'no stacking objects inside the bin')
  assert.ok(!player.blockedAt(x, z, top + .1))
  const drop = (x, z) => flight({ x, z, y: top + .4, vx: 0, vy: -1, vz: 0 },
    { surface: player.throwSurface, wallAt: player.wallAt, roofTop: player.roofTop }).y
  near(drop(x, z), top)
  near(drop(a, b), datum + deck)
  const [sx, sz] = railPoint(u + .29, w + 1.2)
  Object.assign(state, { x: sx, z: sz, yaw: -bearing })
  player.reset()
  const at = player.dropPoint()
  near(at.x, a)
  near(at.z, b)
  near(at.y, datum + deck)
})
