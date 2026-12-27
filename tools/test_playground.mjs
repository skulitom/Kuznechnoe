import assert from 'node:assert/strict'
import test from 'node:test'
import { site } from '../src/allotmentPlan.js'
import { sampler } from '../src/paving.js'
import { playYard } from '../src/stationGardens.js'
import { walker } from '../src/walk.js'
import { readHeights, readTown } from './townData.mjs'

const H = sampler(readHeights())
const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 1 }
const player = walker(readTown(), s, true, H, H)

function place(frame, u, v) {
  const [x, z] = frame.point(u, v)
  Object.assign(s, { x, z, yaw: 0 })
  player.reset()
}
function checkTop(frame, u, v, y) {
  const [x, z] = frame.point(u, v)
  assert.ok(Math.abs(player.surface(x, z) - y) < .001, 'surface at ' + [x, z])
  assert.ok(player.blockedAt(x, z, y - .01), 'missing surface at ' + [x, z])
  assert.ok(!player.blockedAt(x, z, y + .01), 'wall above ' + [x, z])
}

test('both station slides and the Gagarina slide carry a walker from the ladder down the chute', () => {
  const court = site(988.46, -59.01, 4.37, 1.22, 1.14)
  for (const b of [court, playYard[0], playYard[3]]) {
    const [x, z] = b.point(0, 0), base = H(x, z), a = b.angle ?? b.a
    const positions = b === court
      ? [[-1.246, .252], [-.771, 1.352], [0, 1.5735], [1.38, 1.1155], [2.962, .34]]
      : [[-1.77, .192], [-1.465, 1.102], [-1.08, 1.3175], [.325, .8], [1.88, .22]]
    for (const [u, top] of positions) checkTop(b, u, 0, base + top)
    const [deck, height] = positions[2]
    assert.ok(player.blockedAt(...b.point(deck, b === court ? .5 : .37), base + height + .4))
    assert.ok(player.start(x, z, 0).error, 'map start inside the slide')
    place(b, -2.5, 0)
    let peak = 0
    for (let i = 0; i < 150; i++) {
      player.step(1 / 60, Math.cos(a), Math.sin(a), false)
      peak = Math.max(peak, player.surface(s.x, s.z) - base)
      const along = (s.x - x) * Math.cos(a) + (s.z - z) * Math.sin(a)
      if (along > positions.at(-1)[0] + .4) break
    }
    assert.ok(Math.abs(peak - height) < .01, 'missed deck at ' + [x, z])
    const end = b.point(positions.at(-1)[0] + .4, 0)
    assert.ok(Math.hypot(s.x - end[0], s.z - end[1]) < .1, 'stuck on slide at ' + [x, z])
  }
})

test('station swing approaches are open up to the seats and the end frames stop movement', () => {
  for (const b of [playYard[1], playYard[4]]) {
    const [x, z] = b.xz, base = H(x, z), a = b.angle
    place(b, 0, -1.7)
    player.step(1.1, -Math.sin(a), Math.cos(a), false)
    assert.ok((s.z - z) * Math.cos(a) - (s.x - x) * Math.sin(a) > 1, 'gap between swings')
    for (const side of [-1, 1]) {
      checkTop(b, side * .61, 0, base + .5075)
      assert.ok(player.blockedAt(...b.point(side * .85, 0), base + 1), 'chain')
      const [u, v] = b.point(side * .61, .72)
      assert.deepEqual(player.start(u, v, 0), { x: u, z: v })
      for (const [offset, edge] of [[.61, .285], [1.32, .867]]) {
        place(b, side * offset, -1.7)
        player.step(1.1, -Math.sin(a), Math.cos(a), false)
        assert.ok(Math.abs((s.z - z) * Math.cos(a) - (s.x - x) * Math.sin(a) + edge) < .03)
      }
    }
  }
  for (const b of [playYard[2], playYard[5]]) checkTop(b, 0, 0, H(...b.xz) + 3.175)
})

test('the Gagarina sandpit has level boards and lower sand that a walker can step across', () => {
  const pit = site(992.56, -59.1, 2.26, 1.76, .362), base = H(pit.x, pit.z)
  for (const side of [-1, 1]) {
    checkTop(pit, side * 1.036, 0, base + .295)
    checkTop(pit, 0, side * .81, base + .326)
    checkTop(pit, side * .5, 0, H(...pit.point(side * .5, 0)) + .169)
  }
  place(pit, -2, 0)
  player.step(1.2, Math.cos(pit.a), Math.sin(pit.a), false)
  assert.ok((s.x - pit.x) * Math.cos(pit.a) + (s.z - pit.z) * Math.sin(pit.a) > 1.3)
})
