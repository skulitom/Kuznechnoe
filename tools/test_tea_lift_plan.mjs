import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { play } from '../src/gameMode.js'
import { choose } from '../src/offers.js'
import { partySize } from '../src/partyPlayers.js'
import { dispatchPoint, quarryBlocks, scalePoint } from '../src/quarryPath.js'
import { worksTarget } from '../src/quarryShift.js'
import { snowCatch, snowField } from '../src/snowDepth.js'
import { teaLandings, teaLiftSite, teaLiftTarget, teaLower, teaUpper } from '../src/teaLiftPlan.js'
import { eyeHeight } from '../src/walk.js'
import { trunkRadius } from '../src/woodFloorPlan.js'
import { floor, land, roads, terrain, trees, visitor, water } from './land.mjs'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const cups = [[teaLower, scalePoint, 'lower'], [teaUpper, dispatchPoint, 'upper']]
const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z)
const snowDepth = snowField(terrain, snowCatch({ trodden: roads, landKind: land,
  clear: water, walks: { pavingDistance: () => Infinity } }))

function walker(at, season) {
  const { s, player } = visitor(at.x, at.z, 0, {
    season, freshSnow: 1, snowDepth, shoes: 'street', neural: true,
    round(x, z, visit) {
      trees.each(x, z, .9, (a, b, tall) => visit(a, b, trunkRadius(tall)))
    },
  })
  snowDepth.weather(s)
  assert.deepEqual(player.start(s.x, s.z, 0), { x: s.x, z: s.z })
  player.reset()
  player.step(1 / 30, 0, 0, false)
  assert.ok(!s.swimming && !s.stuck && !player.climbing && !player.sliding)
  const eye = () => player.surface(s.x, s.z) + eyeHeight(s)
  return { s, eye, to: p => new Vector3(p.x - s.x, p.y - eye(), p.z - s.z) }
}

test('both cup stands touch the ground and leave the southern approaches clear', () => {
  for (const [cup] of cups) {
    assert.ok(Math.abs(cup.y - floor(cup.x, cup.z) - 1.2) < .01)
    for (const side of [-1, 1]) {
      assert.ok(quarryBlocks(cup.x + .2 * side, cup.z + .14 * side))
      assert.ok(!quarryBlocks(cup.x + .7 * side, cup.z))
    }
    assert.ok(!quarryBlocks(cup.x, cup.z + .72))
    assert.ok(!water(cup.x, cup.z))
  }
  play('explore')
  for (const [cup] of cups) assert.ok(!quarryBlocks(cup.x, cup.z))
})

test('the first four places face the rim cup, with room to spare if someone is already there', () => {
  assert.ok(teaLandings.length > partySize)
  for (const [i, p] of teaLandings.entries()) {
    for (const q of teaLandings.slice(0, i)) assert.ok(distance(p, q) > 1)
    assert.ok(distance(p, dispatchPoint) > 1.9)
    for (const season of [0, 1, 2, 3]) {
      const { s, eye, to } = walker(p, season)
      assert.equal(teaLiftSite(s), 'upper')
      const aim = new Vector3(-Math.sin(p.yaw), -Math.tan(p.pitch), -Math.cos(p.yaw))
      const off = at => aim.angleTo(to(at))
      assert.ok(off(teaUpper) < .12)
      if (i < partySize) assert.equal(teaLiftTarget(s, eye, off)?.what, 'upper')
      assert.ok(!worksTarget(s, eye, off))
    }
  }
})

test('the cage, plate and glass share a target and the adjacent work panel keeps its own', () => {
  for (const [cup, panel, what] of cups) {
    for (const side of [-1, 1]) {
      const { s, eye, to } = walker({ x: cup.x + side * .6, z: cup.z + 1.5 }, 3)
      const plate = { x: cup.x, y: cup.y - .131, z: cup.z + .16 }
      const cage = { x: cup.x - .143, y: cup.y + .214, z: cup.z }
      for (const point of [cup, plate, cage]) {
        const off = at => to(point).angleTo(to(at))
        const hit = choose([() => worksTarget(s, eye, off), () => teaLiftTarget(s, eye, off)])
        assert.deepEqual(hit, { kind: 'teaLift', what, at: cup, off: off(cup) })
      }
    }
    // Stand between them, within reach of both.
    const mid = walker({ x: (panel.x + cup.x) / 2, z: cup.z + 1.5 }, 3)
    for (const point of [panel, cup]) {
      const aim = at => mid.to(point).angleTo(mid.to(at))
      const work = worksTarget(mid.s, mid.eye, aim)
      const tea = teaLiftTarget(mid.s, mid.eye, aim)
      assert.equal(work?.at, point === panel ? panel : undefined)
      assert.equal(tea?.at, point === cup ? cup : undefined)
    }
  }
})

test('friends can see the cup beyond arm’s reach, never through its back or from another level', () => {
  for (const [cup, , what] of cups) {
    const here = { x: cup.x, y: cup.y - 1.2, z: cup.z + 1.2, mode: 'walk' }
    const far = { ...here, z: cup.z + 2.8 }
    const target = s => teaLiftTarget(s, () => cup.y + .57, () => 0)
    assert.equal(teaLiftSite(far), what)
    assert.ok(!target(far))
    for (const change of [{ z: cup.z - .8 }, { z: cup.z + 4 }, { y: cup.y + 2 }, { roof: true }, { stairStep: 1 }]) {
      assert.ok(!teaLiftSite({ ...here, ...change }))
    }
    for (const change of [{ mode: 'map' }, { seat: {} }, { jump: .1 }, { climb: true }, { ride: true },
      { hold: true }, { onShoulders: true }, { binoculars: true }]) assert.ok(!target({ ...here, ...change }))
    assert.ok(!teaLiftTarget(here, () => cup.y + .57, () => .3))
    play('explore')
    assert.ok(!teaLiftSite(here) && !target(here))
    play('tuesday')
  }
})
