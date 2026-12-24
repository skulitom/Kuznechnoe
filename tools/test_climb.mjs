import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { climber, wallView } from '../src/climb.js'
import { blockCorners, cragBlocks, frontLines } from '../src/cragBlocks.js'
import { cragField, natural, quarried } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { outcropFaces, outcropLevel, outcropShape } from '../src/outcropShape.js'
import { cragFaces } from '../src/rockWork.js'
import { hillRock } from '../src/lookout.js'
import { sampler } from '../src/landscape.js'
import { walker } from '../src/walk.js'

const town = JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url)))
const raw = readFileSync(new URL('../public/geo/height.bin', import.meta.url))
const H = sampler(new Int16Array(raw.buffer, raw.byteOffset, raw.length / 2))
const plan = cragPlan(cragFaces(town.crags, H), H), field = cragField(plan)
const tall = (cut, rise, count) => {
  const all = plan.columns.filter(c => c.cut === cut && c.rise > rise && Math.abs(c.x) < 1900 && Math.abs(c.z) < 2050)
  return all.filter((_, i) => i % Math.floor(all.length / count) === 0).slice(0, count)
}
const still = () => .999

// A wall that faces +z from y = 0 up. Each strip is [width, foot, top, how far out], and `kind` is the rock.
function strips(list, kind = natural) {
  return (x0, y0, z0, x1, y1, z1, add) => {
    for (const [left, right, foot, top, out] of list) {
      add(left, foot, out, right, foot, out, right, top, out, kind)
      add(left, foot, out, right, top, out, left, top, out, kind)
      // The ledge on top.
      add(left, top, out, right, top, out, right, top, -3, kind)
      add(left, top, out, right, top, -3, left, top, -3, kind)
    }
  }
}
const steps = Array.from({ length: 12 }, (_, i) => [-4, 4, i * .5, (i + 1) * .5, -.06 * i])
const highest = list => (x, z, y) => {
  let top = 0
  for (const [left, right, , up, out] of list) if (up <= y && x > left && x < right && z <= out && z > -3) top = Math.max(top, up)
  return top
}
function go(hands, c, seconds, side, lift, arms = 1) {
  for (let t = 0; t < seconds; t += 1 / 60) {
    const event = hands.advance(c, 1 / 60, side, lift, false, arms)
    if (event && !event.slip) return event
  }
}

test('hands reach from ledge to ledge up a wall and the body goes over the top', () => {
  const hands = climber({ faces: strips(steps), floorAt: highest(steps), chance: still })
  const c = hands.begin(0, 0, .6, 0, -1)
  assert.equal(typeof c, 'object', c)
  assert.ok(Math.abs(c.nx) < .05 && c.nz > .99)
  // All four hold a real place on the wall, the left ones on the left.
  for (const { side, hand, x, y, z } of c.limbs) {
    assert.ok(x * side > -.06, [side, x])
    assert.ok(hand ? y > 1.1 && y < 2.3 : y < .7, [hand, y])
    assert.ok(z < .02 && z > -.5)
  }
  let highestHand = 0
  let event
  for (let t = 0; t < 20 && !event; t += 1 / 60) {
    const before = c.y
    event = hands.advance(c, 1 / 60, 0, 1, false, 1)
    assert.ok(c.y >= before - .001 && c.y - before < .05)
    for (const limb of c.limbs) if (limb.hand) {
      highestHand = Math.max(highestHand, limb.y)
      // Nobody hangs further from a hold than an arm is long.
      if (limb.t === 1) assert.ok(Math.hypot(limb.x - c.x, limb.y - c.y - 1.44, limb.z - c.z) < 1.25)
    }
    // The body stays outside the wall.
    assert.ok(c.z > -.06 * Math.floor((c.y + .3) / .5) + .2)
  }
  assert.ok(event?.over, 'the climber never got over the edge')
  assert.equal(event.over.top, 6)
  assert.ok(highestHand > 5.5)
})

test('smooth walls give nothing to hold, slopes are walked up and nothing is grabbed out of reach', () => {
  const plain = [[-4, 4, 0, 9, 0]], at = (faces, z = .6, dx = 0, dz = -1) => climber({ faces, floorAt: () => 0 }).begin(0, 0, z, dx, dz)
  // The same wall in plaster and in coarse granite.
  assert.equal(at(strips(plain, 0)), 'smooth')
  assert.equal(typeof at(strips(plain, natural)), 'object')
  assert.equal(at(strips(plain), 2.2), 'far')
  assert.equal(at(strips(plain), .6, 0, 1), 'far')
  // Leaning back by more than 45 degrees, it is walked up.
  assert.equal(typeof at((...box) => {
    box.at(-1)(-4, 0, 0, 4, 0, 0, 4, 9, -10, natural)
    box.at(-1)(-4, 0, 0, 4, 9, -10, -4, 9, -10, natural)
  }, .1), 'string')
})

test('a climber on bare rock tires, rests on a ledge, and rain makes it harder', () => {
  const plain = [[-4, 4, 0, 30, 0]], hands = climber({ faces: strips(plain, quarried), floorAt: () => 0, chance: still })
  const c = hands.begin(0, 0, .6, 0, -1)
  go(hands, c, 6, 0, 1)
  assert.ok(c.y > 2, c.y)
  const dry = hands.strain(c, true, false), hurry = hands.strain(c, true, true), still_ = hands.strain(c, false, false)
  assert.ok(dry > .03 && hurry > 1.5 * dry && still_ < dry && still_ > 0, [dry, hurry, still_])
  const wet = climber({ faces: strips(plain, quarried), floorAt: () => 0, wet: () => 1, chance: still })
  const w = wet.begin(0, 0, .6, 0, -1)
  go(wet, w, 6, 0, 1)
  assert.ok(w.y < c.y - .3, [w.y, c.y])
  assert.ok(wet.strain(w, true, false) > dry)
  // Feet on a ledge take the weight.
  const ledges = climber({ faces: strips(steps.map(([...row], i) => [...row.slice(0, 4), -.12 * i])), floorAt: () => 0, chance: still }), l = ledges.begin(0, 0, .6, 0, -1)
  go(ledges, l, 3, 0, 1)
  go(ledges, l, 1.5, 0, 0)
  assert.ok(l.foot > .6 && ledges.strain(l, false, false) < 0, l.foot)
})

test('climbing along a wall follows it round an outer corner and stops where it ends', () => {
  const faces = (x0, y0, z0, x1, y1, z1, add) => {
    for (let y = 0; y < 6; y += .5) {
      const out = y % 1 ? -.05 : 0
      const quad = (ax, az, bx, bz) => {
        add(ax, y, az, bx, y, bz, bx, y + .5, bz, natural)
        add(ax, y, az, bx, y + .5, bz, ax, y + .5, az, natural)
      }
      quad(-4, out, 1, out)
      quad(1 + out, 0, 1 + out, -5)
      for (const [a, b] of [[-4, 1]]) {
        add(a, y + .5, 0, b, y + .5, 0, b, y + .5, -.3, natural)
        add(a, y + .5, 0, b, y + .5, -.3, a, y + .5, -.3, natural)
      }
    }
  }
  const hands = climber({ faces, floorAt: () => 0, chance: still }), c = hands.begin(-1, .0, .6, 0, -1)
  go(hands, c, 2, 0, 1)
  let turned = 0
  for (let t = 0; t < 12 && c.z > -2; t += 1 / 60) {
    hands.advance(c, 1 / 60, 1, 0, false, 1)
    turned += c.turning
  }
  // The wall now faces +x, and so the climber has turned left by a quarter.
  assert.ok(c.nx > .9 && c.x > 1.2 && c.z < -.5, [c.nx, c.x, c.z])
  assert.ok(Math.abs(turned - Math.PI / 2) < .35, turned)
})

test('every block of a cliff is drawn, walked on and climbed from the same corners', () => {
  const blocks = field.blocks
  assert.equal(blocks.first.length, plan.columns.length + 1)
  assert.ok(blocks.count > 40000 && blocks.first.at(-1) === blocks.count)
  for (const i of [0, 777, 20000, blocks.count - 1]) {
    const at = blockCorners(blocks, i), m = new T.Matrix4().fromArray(blocks.matrix, 16 * i), back = m.clone().invert()
    const size = new T.Vector3().setFromMatrixScale(m), p = new T.Vector3()
    for (let k = 0; k < 40; k++) {
      p.fromArray(at, 3 * k).applyMatrix4(back)
      // Never wider or taller than the block itself. The front bulges out by less than 60 cm.
      assert.ok(Math.abs(p.x) < 1.001 && Math.abs(p.y) < 1.001, [i, k, p.x, p.y])
      if (k >= 36) assert.ok(Math.abs(p.z + 1) < 1e-4)
      else assert.ok((p.z - 1) * size.z < .66 && (p.z - 1) * size.z > -.2, [i, k, (p.z - 1) * size.z])
    }
  }
  assert.equal(frontLines.length ** 2, 36)
  // Boots stand on the highest face under them, which the hands get as well.
  for (const c of [...tall(0, 8, 6), ...tall(1, 10, 6)]) for (const d of [-.6, .1, .5]) {
    const x = c.x + c.nx * (c.out + d), z = c.z + c.nz * (c.out + d), top = field.top(x, z)
    if (top === -Infinity) continue
    let y = -Infinity
    field.faces(x, -99, z, x, 199, z, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (det > -1e-6) return
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
      if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, ay + u * (by - ay) + v * (cy - ay))
    })
    assert.ok(Math.abs(Math.max(y, plan.crest(x, z)) - Math.max(top, plan.crest(x, z))) < .06, [x, z, y, top])
  }
})

const world = (faces = field.faces) => ({ near: field.near, faces, wet: () => 0 })
function atFoot(c, rock, away = 2.5) {
  const d = c.reach + away
  const s = { x: c.x + c.nx * d, z: c.z + c.nz * d, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk' }
  const p = walker({ ...town, roads: [], buildings: [] }, s, true, (x, z) => field.level(x, z, H(x, z)), H, [], null, { rock, chance: still })
  return { s, p }
}

test('anybody can walk up to a natural cliff, jump, and climb to the top of it', () => {
  let topped = 0
  const list = tall(0, 8.5, 12)
  for (const c of list) {
    const { s, p } = atFoot(c, world())
    let climbed = 0
    for (let t = 0; t < 60; t += 1 / 60) {
      const v = p.velocity()
      if (!p.climbing && !s.jump && t > .5 && Math.hypot(v.x, v.z) < .5) p.jump()
      p.step(1 / 60, 0, -1, false)
      if (s.climb) climbed += 1 / 60
      assert.ok(Number.isFinite(s.x + s.z + s.jump + s.yaw) && s.arms >= 0 && s.arms <= 1)
      if (!s.climb && !s.jump && !p.climbing && p.surface(s.x, s.z) > c.top - 1) {
        assert.ok(climbed > 2, 'the walker ran up the wall')
        topped++
        break
      }
    }
  }
  assert.ok(topped >= list.length - 1, `${topped} of ${list.length}`)
})

test('steep rock cannot simply be walked up, and a long push against it is enough to take hold', () => {
  for (const c of tall(0, 9, 5)) {
    // Without hands.
    const none = atFoot(c, { ...world(), faces() {} }), foot = none.p.surface(none.s.x, none.s.z)
    for (let t = 0; t < 8; t += 1 / 60) none.p.step(1 / 60, 0, -1, true)
    assert.ok(none.p.surface(none.s.x, none.s.z) < foot + .55 * c.rise, [c.index, none.p.surface(none.s.x, none.s.z) - foot, c.rise])
  }
  let held = 0
  for (const c of tall(0, 9, 5)) {
    const { s, p } = atFoot(c, world())
    for (let t = 0; t < 6 && !s.climb; t += 1 / 60) p.step(1 / 60, 0, -1, false)
    if (s.climb) held++
  }
  assert.ok(held >= 4, held)
})

test('letting go drops the climber to the foot, and a push off the wall carries further', () => {
  const c = tall(0, 11, 4)[1], land = leave => {
    const { s, p } = atFoot(c, world())
    for (let t = 0; t < 20 && !(s.climb && s.jump > 3); t += 1 / 60) {
      if (!s.climb && !s.jump) p.jump()
      p.step(1 / 60, 0, -1, false)
    }
    assert.ok(s.climb, 'not on the wall')
    const from = { x: s.x, z: s.z }, { nx, nz } = s.climb
    leave(s, p)
    assert.ok(!s.climb)
    for (let t = 0; t < 4; t += 1 / 60) p.step(1 / 60, 0, 0, false)
    assert.ok(!s.jump && !s.climb)
    return (s.x - from.x) * nx + (s.z - from.z) * nz
  }
  const dropped = land((s, p) => p.step(1 / 60, 0, 0, false, undefined, true))
  const pushed = land((s, p) => {
    s.yaw += Math.PI
    p.jump()
  })
  assert.ok(dropped > -.6 && pushed > dropped + 1, [dropped, pushed])
})

test('nobody stands in the middle of a steep face', () => {
  for (const c of tall(0, 9, 6)) {
    const { s, p } = atFoot(c, { ...world(), faces() {} })
    const foot = p.surface(s.x, s.z)
    // From above the lip.
    Object.assign(s, { x: c.x - c.nx * 1.5, z: c.z - c.nz * 1.5, yaw: Math.atan2(-c.nx, -c.nz) })
    const top = p.surface(s.x, s.z)
    for (let t = 0; t < 6; t += 1 / 60) p.step(1 / 60, 0, t < 2 ? -1 : 0, false)
    assert.ok(!s.jump)
    const rest = p.surface(s.x, s.z)
    assert.ok(rest < top - 2 || rest < foot + 3, [c.index, top, rest, foot])
    const d = .1, fall = Math.hypot(p.surface(s.x - d, s.z) - p.surface(s.x + d, s.z), p.surface(s.x, s.z - d) - p.surface(s.x, s.z + d)) / (2 * d)
    assert.ok(fall < 14)
  }
})

test('a climber can also start from the top, face to the rock, and get down', () => {
  let down = 0
  const list = tall(0, 9, 8)
  for (const c of list) {
    const { s, p } = atFoot(c, world())
    const foot = p.surface(s.x, s.z)
    Object.assign(s, { x: c.x - c.nx * 2, z: c.z - c.nz * 2, yaw: Math.atan2(-c.nx, -c.nz) })
    for (let t = 0; t < 3 && !p.edgeBelow(); t += 1 / 60) p.step(1 / 60, 0, -.5, false)
    if (!p.climbDown()) continue
    for (let t = 0; t < 1; t += 1 / 60) p.step(1 / 60, 0, 0, false)
    if (!s.climb) continue
    // Facing the wall now.
    assert.ok(Math.cos(s.yaw - Math.atan2(c.nx, c.nz)) > .5)
    for (let t = 0; t < 40 && s.climb; t += 1 / 60) p.step(1 / 60, 0, s.arms < .3 ? 0 : 1, false)
    if (p.surface(s.x, s.z) + s.jump < foot + 5) down++
  }
  assert.ok(down >= list.length / 2, `${down} of ${list.length}`)
})

test('outcrops and boulders hand over the triangles that boots stand on', () => {
  const shape = outcropShape(hillRock, H), level = outcropLevel(hillRock, shape), faces = outcropFaces(hillRock, shape)
  const [west, north, east, south] = hillRock.box
  let found = 0
  for (let i = 0; i < 400; i++) {
    const x = west + (east - west) * ((i * .618) % 1), z = north + (south - north) * ((i * .7549) % 1), y = level(x, z, -Infinity)
    if (y === -Infinity) continue
    let near = Infinity
    faces(x, y - .5, z, x, y + .5, z, (ax, ay, az, bx, by, bz, cx, cy, cz) => {
      const det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      assert.ok(det < 0, 'a face of the outcrop looks down')
      const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((z - az) * (bx - ax) - (x - ax) * (bz - az)) / det
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) near = Math.min(near, Math.abs(ay + u * (by - ay) + v * (cy - ay) - y))
    })
    assert.ok(near < 1e-4, [x, z, y, near])
    found++
  }
  assert.ok(found > 60, found)
})
