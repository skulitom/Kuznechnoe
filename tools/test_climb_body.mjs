// The body on the real cliffs: it stays outside the rock on the way from ledge to ledge, gets out of cracks,
// and nowhere hands take hold of what they should not.
import test from 'node:test'
import assert from 'node:assert/strict'
import { climber } from '../src/climb.js'
import { bark, iron } from '../src/cragField.js'
import { openGround } from '../src/outskirts.js'
import { hallLevel, inTicketOffice } from '../src/ticketPlan.js'
import { seatView } from '../src/seating.js'
import { eyeHeight, walker } from '../src/walk.js'
import { crags, floor, numbers, rock, terrain, town, visitor } from './land.mjs'

const { abs, atan2, cos, hypot, max, min, PI, sin } = Math
const column = index => crags.columns.find(c => c.index === index)
// Somebody in front of a piece of cliff, with the face to it.
const facing = (c, away = 1.6, more) => {
  const d = c.reach + away
  return visitor(c.x + c.nx * d, c.z + c.nz * d, atan2(c.nx, c.nz), more)
}
// Up the wall for a while, now and then to a side, as somebody does who looks for the way.
function wander(c, seconds, watch, away) {
  const who = facing(c, away), { s, player } = who, chance = numbers(c.index * 17 + 5)
  let side = 0, left = 0
  for (let t = 0; t < seconds * 60; t++) {
    if (left-- <= 0) {
      const r = chance()
      left = 30 + 80 * chance()
      side = r < .4 ? 0 : r < .7 ? .8 : -.8
    }
    if (!player.climbing && !s.jump && t % 45 === 30) player.jump()
    player.step(1 / 60, side, -1, false)
    watch(who, t / 60)
    if (!player.climbing && !s.jump && who.feet() > c.top - 1) break
  }
  return who
}
// Whether the way from a to b goes into a drawn face of the rock from its front.
function enters(a, b) {
  const d = b.map((v, i) => v - a[i]), low = a.map((v, i) => min(v, b[i]) - .01), high = a.map((v, i) => max(v, b[i]) + .01)
  let found = false
  rock.faces(...low, ...high, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    const u = [bx - ax, by - ay, bz - az], v = [cx - ax, cy - ay, cz - az]
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
    const n = cross(u, v), k = dot(n, d)
    if (k > -1e-12) return
    const t = dot(n, [ax - a[0], ay - a[1], az - a[2]]) / k
    if (t < 0 || t >= 1) return
    const p = [a[0] + d[0] * t - ax, a[1] + d[1] * t - ay, a[2] + d[2] * t - az], g = dot(cross(u, p), n) / dot(n, n), h = dot(cross(p, v), n) / dot(n, n)
    if (g >= 0 && h >= 0 && g + h <= 1) found = true
  })
  return found
}

test('nobody is pushed through the rock or thrown out of a corner', () => {
  // Corners, chimneys and blocks one behind the other.
  let jumped = 0
  for (const index of [488, 775, 1427, 1923, 2323, 3345, 3748, 4259, 9850, 10614]) {
    let before = null
    wander(column(index), 30, ({ s, player, feet }, t) => {
      assert.ok(!s.climb, `${index}: hands on bare rock after ${t} s`)
      const now = s.jump && !player.climbing && [s.x, feet() + 1, s.z]
      if (now) jumped++
      if (now && before) {
        assert.ok(hypot(now[0] - before[0], now[2] - before[2]) < .15, `${index}: ${hypot(now[0] - before[0], now[2] - before[2])} m in one step after ${t} s`)
        assert.ok(!enters(before, now), `${index}: into the rock after ${t} s at ${now.map(v => v.toFixed(2))}`)
      }
      before = now
    })
  }
  assert.ok(jumped > 60 * 60, `${jumped}`)
})

test('hands take hold only where there is room for the body', () => {
  // Two walls that face each other, and more or less room between them.
  const between = room => (x0, y0, z0, x1, y1, z1, add) => {
    for (let y = 0; y < 6; y += .5) {
      const out = -.12 * y, near = out - .06
      add(-4, y, out, 4, y, out, 4, y + .5, out, iron)
      add(-4, y, out, 4, y + .5, out, -4, y + .5, out, iron)
      add(-4, y + .5, out, 4, y + .5, out, 4, y + .5, near, iron)
      add(-4, y + .5, out, 4, y + .5, near, -4, y + .5, near, iron)
    }
    add(-4, 0, room, -4, 6, room, 4, 6, room, iron)
    add(-4, 0, room, 4, 6, room, 4, 0, room, iron)
  }
  const begin = room => climber({ faces: between(room), floorAt: () => 0, chance: () => .999 }).begin(0, 0, .2, 0, -1)
  assert.equal(typeof begin(1.4), 'object')
  assert.equal(begin(.35), 'far')
})

test('a hold that is lost at once leaves the view whole', () => {
  // A wall that is gone in the next moment.
  let there = true
  const faces = (x0, y0, z0, x1, y1, z1, add) => {
    if (there) for (let y = 0; y < 6; y += .5) {
      const out = -.05 * y
      add(-4, y, out, 4, y, out, 4, y + .5, out, bark)
      add(-4, y, out, 4, y + .5, out, -4, y + .5, out, bark)
      add(-4, y + .5, out, 4, y + .5, out, 4, y + .5, out - .025, bark)
      add(-4, y + .5, out, 4, y + .5, out - .025, -4, y + .5, out - .025, bark)
    }
  }
  const s = { mode: 'walk', x: 0, z: .7, yaw: 0, pitch: 0, season: 1, weather: 'clear' }
  const player = walker({ buildings: [], lakes: [], roads: [] }, s, true, (x, z) => z < 0 && z > -9 ? 6 : 0, () => 0, [], null, { rock: { near: () => true, faces, wet: () => 0 }, chance: () => .999 })
  for (let i = 0; i < 240 && !s.climb; i++) {
    if (i % 40 === 20) player.jump()
    player.step(1 / 60, 0, -1, false)
  }
  assert.ok(s.climb)
  assert.ok(Number.isFinite(s.climb.turning))
  there = false
  s.climb.x = s.climb.x + 40
  for (let i = 0; i < 30; i++) {
    player.step(1 / 60, 0, -1, false)
    assert.ok(Number.isFinite(s.yaw) && Number.isFinite(s.x) && Number.isFinite(s.z), `${i}: ${s.yaw}`)
  }
  assert.ok(!s.climb)
})

test('nobody gets hold of the walls in the ticket hall', () => {
  // A wall with ledges right in front of whoever stands there, in the hall and out on the square.
  const wall = (x, z, foot) => (x0, y0, z0, x1, y1, z1, add) => {
    for (let y = foot; y < foot + 4; y += .5) {
      const out = z - .5 - .05 * (y - foot)
      add(x - 4, y, out, x + 4, y, out, x + 4, y + .5, out, bark)
      add(x - 4, y, out, x + 4, y + .5, out, x - 4, y + .5, out, bark)
      add(x - 4, y + .5, out, x + 4, y + .5, out, x + 4, y + .5, out - .025, bark)
      add(x - 4, y + .5, out, x + 4, y + .5, out - .025, x - 4, y + .5, out - .025, bark)
    }
  }
  const tries = (x, z, foot) => {
    const s = { mode: 'walk', x, z, yaw: 0, pitch: 0, season: 1, weather: 'clear', timeOfDay: 'daytime', sunUpper: false, stairStep: 0 }
    const level = (a, b) => abs(a - x) < 4 && b < z - .5 && b > z - 4 ? foot + 4 : floor(a, b)
    const player = walker(town, s, true, level, terrain, [], undefined, { rock: { near: () => true, faces: wall(x, z, foot), wet: () => 0 }, chance: () => .999 })
    let held = false
    for (let i = 0; i < 200; i++) {
      if (i % 60 === 4) player.jump()
      player.step(1 / 60, 0, -1, false)
      if (!inTicketOffice(s.x, s.z) && foot === hallLevel) break
      held ||= !!s.climb || player.climbing
      if (held) break
    }
    return held
  }
  let free = 0
  for (let x = 780; x < 830; x += 2) for (let z = 1050; z < 1090; z += 2) if (inTicketOffice(x, z)) {
    free++
    assert.ok(!tries(x, z, hallLevel), `${x} ${z}`)
  }
  assert.ok(free > 15, `${free}`)
  // The same wall in the open.
  const open = column(488), at = [open.x + open.nx * 30, open.z + open.nz * 30]
  assert.ok(tries(...at, floor(...at)))
})

test('at the foot of a cliff nobody is asked to climb down', () => {
  let faced = 0
  for (const index of [238, 271, 339, 438, 1053, 1148, 1357, 1733, 2255, 3064, 3644, 3820]) {
    const c = column(index), { s, player, feet } = facing(c)
    // Up to the wall, and the key let go before the hands take hold.
    for (let t = 0, still = 0; t < 180 && still < 6 && !s.climb; t++) {
      const { x, z } = s
      player.step(1 / 60, 0, -1, false)
      still = hypot(s.x - x, s.z - z) < .004 ? still + 1 : 0
    }
    if (s.climb) continue
    for (let i = 0; i < 30; i++) player.step(1 / 60, 0, 0, false)
    faced++
    const y = feet(), offer = player.edgeBelow()
    assert.ok(!offer || offer.y < y, `${index}: ${offer?.y} from ${y}`)
    if (player.climbDown()) for (let i = 0; i < 60; i++) player.step(1 / 60, 0, 0, false)
    assert.ok(feet() < y + .3, `${index}: ${feet() - y} m up`)
  }
  assert.ok(faced > 7, `${faced}`)
})

test('nobody is asked to climb down the bare face of a cliff', () => {
  let tried = 0
  for (const c of crags.columns.filter((c, i) => i % 211 === 0 && c.rise > 5 && openGround(c.x - c.nx * 3, c.z - c.nz * 3))) {
    const { s, player } = visitor(c.x - c.nx * 1.6, c.z - c.nz * 1.6, atan2(-c.nx, -c.nz))
    if (player.start(s.x, s.z, s.yaw, false, true).offset) continue
    tried++
    for (let i = 0; i < 90; i++) {
      // Careful steps towards the edge.
      player.step(1 / 60, 0, -1, false, undefined, true)
      assert.ok(!s.climb && !player.edgeBelow(), `${c.index}: after ${i} steps`)
    }
  }
  assert.ok(tried > 15, `${tried}`)
})

test('a crack between the blocks lets everybody out again', () => {
  // Bends of the cliffs that are narrower than the shoulders, where somebody was held for good.
  for (const [x, z, y] of [
    [-1576.878, -811.273, 26.94], [-1218.586, -1041.899, 46.6], [1089.291, -1620.428, -12.46], [-1809.183, -1409.504], [-1909.094, -1205.026],
    [1226.246, -1779.866, -3.21], [1159.062, -1654.992, -12.12], [-1538.499, -575.316, 44.14],
  ]) {
    const { s, player, feet } = visitor(x, z)
    s.x = x
    s.z = z
    if (y !== undefined) s.jump = max(0, y - player.surface(x, z))
    for (let i = 0; i < 60; i++) player.step(1 / 60, 0, 0, false)
    const from = { x: s.x, z: s.z, y: feet() }
    let out = 0
    for (let k = 0; k < 8 && out < 1.5; k++) {
      s.yaw = k * PI / 4
      for (let i = 0; i < 120 && out < 1.5; i++) {
        if (i % 60 === 20) player.jump()
        player.step(1 / 60, 0, -1, false)
        out = max(out, hypot(s.x - from.x, s.z - from.z), abs(feet() - from.y))
      }
    }
    assert.ok(out >= 1.5, `${x} ${z}: only ${out} m`)
  }
})

test('ledges lead nobody out of the open land', () => {
  for (const index of [4208, 4582, 7825, 8417, 8571, 9140, 9432])
    wander(column(index), 20, ({ s }, t) => assert.ok(openGround(s.x, s.z), `${index}: outside at ${s.x} ${s.z} after ${t} s`), 1.4)
})

test('no way down leads out of the open land', () => {
  let brows = 0, offered = 0
  for (const c of crags.columns) {
    if (c.rise < 2.5 || !openGround(c.x - c.nx * 2, c.z - c.nz * 2) || openGround(c.x + c.nx * (c.out + .4), c.z + c.nz * (c.out + .4))) continue
    const { s, player } = visitor(c.x - c.nx * 1.6, c.z - c.nz * 1.6, atan2(-c.nx, -c.nz)), start = player.start(s.x, s.z, s.yaw, false, true)
    if (start.error || start.offset) continue
    brows++
    for (let i = 0; i < 90 && !s.climb; i++) {
      const offer = player.edgeBelow()
      if (offer) offered++
      assert.ok(!offer || openGround(offer.x, offer.z), `${c.index}: down to ${offer?.x} ${offer?.z}`)
      player.step(1 / 60, 0, -1, false, undefined, true)
    }
    assert.ok(openGround(s.x, s.z), `${c.index}: outside at ${s.x} ${s.z}`)
  }
  assert.ok(brows > 10, `${brows} brows, ${offered} offers`)
})

test('the eyes follow the body on to a ledge instead of jumping there', () => {
  const eyes = ({ s, player }) => {
    const at = { x: s.x, y: player.surface(s.x, s.z) + eyeHeight(s) + s.jump, z: s.z }
    seatView(s, at, { set() {} })
    return at
  }
  let pulls = 0
  for (const c of crags.columns.filter((c, i) => i % 97 === 5 && c.rise > 3 && openGround(c.x + c.nx * (c.reach + 2), c.z + c.nz * (c.reach + 2)))) {
    const who = facing(c), { s, player } = who
    if (player.start(s.x, s.z, s.yaw, false, true).offset) continue
    let before = eyes(who), was = false
    for (let t = 0; t < 420; t++) {
      if (!player.climbing && !s.jump && t % 50 === 20) player.jump()
      player.step(1 / 60, 0, -1, false)
      const now = eyes(who)
      if (player.climbing) assert.ok(hypot(now.x - before.x, now.y - before.y, now.z - before.z) < .3, `${c.index}: the view jumps ${hypot(now.x - before.x, now.y - before.y, now.z - before.z)} m`)
      if (player.climbing && !was) pulls++
      was = player.climbing
      before = now
    }
  }
  assert.ok(pulls > 10, `${pulls} ledges`)
})

