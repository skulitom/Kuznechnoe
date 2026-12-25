import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { climber, wallView } from '../src/climb.js'
import { blockCorners, cragBlocks, frontLines, lipDrop } from '../src/cragBlocks.js'
import { cragField, natural, quarried } from '../src/cragField.js'
import { cragPlan } from '../src/cragPlan.js'
import { eastMap } from '../src/eastRidge.js'
import { outcropFaces, outcropLevel, outcropShape } from '../src/outcropShape.js'
import { cragFaces } from '../src/rockWork.js'
import { hillRock } from '../src/lookout.js'
import { sampler } from '../src/landscape.js'
import { walker } from '../src/walk.js'

const town = eastMap(JSON.parse(readFileSync(new URL('../public/geo/town.json', import.meta.url))))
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
  assert.ok(w.y < c.y - .2, [w.y, c.y])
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
  // A hand finds each block by the corner that sticks out farthest on each side.
  for (let i = 0; i < blocks.count; i += 211) {
    const at = blockCorners(blocks, i), corners = Array.from({ length: 40 }, (_, k) => at.slice(3 * k, 3 * k + 3))
    for (const k of [0, 2]) for (const side of [-1, 1]) {
      const [x, y, z] = corners.reduce((a, b) => side * (b[k] - a[k]) > 0 ? b : a)
      let found = false
      field.faces(x - .01, y - .01, z - .01, x + .01, y + .01, z + .01, (...face) => {
        for (let j = 0; j < 9; j += 3) found ||= face[j] === x && face[j + 1] === y && face[j + 2] === z
      })
      assert.ok(found, `block ${i} at ${[x, y, z]}`)
    }
  }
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

// Cliffs all over the map, natural ones and old workings, as far as people can get to them.
const numbers = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647
function visit(c, look = {}, rock = {}) {
  const d = c.reach + 1.1, news = []
  const s = { x: c.x + c.nx * d, z: c.z + c.nz * d, yaw: Math.atan2(c.nx, c.nz), pitch: 0, season: 1, weather: 'clear', mode: 'walk', ...look }
  const p = walker(town, s, false, (x, z) => field.level(x, z, H(x, z)), H, [], undefined, { rock: { ...world(), tell: kind => news.push(kind), ...rock }, chance: numbers(11) })
  return { s, p, news, y: () => p.surface(s.x, s.z) + s.jump }
}
const open = plan.columns.filter((c, i) => i % 97 === 0 && c.rise > 3.5 && Math.hypot(c.x - 1200, c.z) < 2600).filter(c => {
  const { s, p, y } = visit(c), from = [s.x, s.z]
  p.step(.3, 0, 1, false)
  return c.top - y() > 3 && Math.hypot(s.x - from[0], s.z - from[1]) > .4
})
const press = ({ p }, seconds, right, back, watch = () => {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    p.step(1 / 60, right, back, false)
    if (watch(t) === false) return t
  }
  return seconds
}
function climb(v, seconds = 60, watch) {
  press(v, .5, 0, -1)
  v.p.jump()
  return press(v, seconds, 0, -1, watch)
}
const inside = ({ s, y }, up) => field.top(s.x, s.z) > y() + up

test('cliffs all over the map can be climbed by pushing forward, never inside the rock', () => {
  assert.ok(open.length > 25, String(open.length))
  let deep = 0, topped = 0, high = -Infinity
  const list = open.slice(0, 26)
  for (const c of list) {
    const v = visit(c)
    let next = 0, held = false
    const took = press(v, 60, 0, -1, t => {
      if (!v.p.climbing && !v.s.jump && t > next) {
        v.p.jump()
        next = t + .9
      }
      held ||= !!v.s.climb
      deep += !!v.s.climb && inside(v, .6)
      // Nobody floats up past the edge.
      if (v.s.climb) high = Math.max(high, v.y() - Math.max(c.top, field.level(v.s.x - c.nx, v.s.z - c.nz, -Infinity)))
      return v.s.jump || v.p.climbing || v.y() < c.top - .75
    })
    if (held && took < 60) topped++
  }
  assert.ok(topped >= list.length - 1, `${topped} of ${list.length}`)
  assert.ok(deep < 6, `${deep} frames inside the rock`)
  assert.ok(high < 1.2, `${high} over the top`)
})

test('the climber can rest, move along the face, and climb down to the foot', () => {
  let tried = 0
  for (const c of open.filter(c => c.rise > 8 && c.before)) {
    const v = visit(c), foot = v.y()
    if (climb(v, 12, () => !(v.s.climb && v.y() > foot + 3)) >= 12) continue
    tried++
    // The body comes to rest and stays there.
    press(v, .5, 0, 0)
    const y = v.y()
    press(v, 2, 0, 0)
    assert.ok(v.s.climb && Math.abs(v.y() - y) < .01, `resting keeps the hold: ${v.y() - y}`)
    const from = [v.s.x, v.s.z]
    press(v, 1.2, 1, 0)
    if (v.s.climb) assert.ok(Math.hypot(v.s.x - from[0], v.s.z - from[1]) > .1 || v.s.climb.stuck > .5, 'along the face')
    press(v, 14, 0, 1, () => !!v.s.climb || !!v.s.jump)
    assert.ok(!v.s.climb && v.y() < y - .4, 'down on the ground or a ledge')
    if (tried === 6) break
  }
  assert.equal(tried, 6)
})

test('a tree on a cliff stands on a ledge that is drawn, with rock or soil all round its foot', () => {
  let asked = 0, loose = 0, sunk = 0, moved = 0
  const level = (x, z) => field.level(x, z, H(x, z))
  for (const c of plan.columns.filter((_, i) => i % 37 === 0)) for (const d of [c.out - 1, c.out, (c.out + c.reach) / 2, c.reach]) {
    const x = c.x + c.nx * d, z = c.z + c.nz * d, [a, b] = field.foothold(x, z, H), y = level(a, b)
    assert.ok(Math.hypot(a - x, b - z) < 1.001)
    asked++
    if (a !== x || b !== z) moved++
    if ([0, 1, 2, 3, 4, 5].some(k => level(a + .3 * Math.cos(k * 1.047), b + .3 * Math.sin(k * 1.047)) < y - .6)) loose++
    if (level(x, z) - plan.level(x, z, H(x, z)) > .5) sunk++
  }
  assert.ok(asked > 300 && moved > asked / 5, `${moved} of ${asked}`)
  assert.ok(loose < asked / 25, `${loose} of ${asked} stand over an edge`)
  // The plain steps of the plan would have left many of them in the middle of a block.
  assert.ok(sunk > asked / 20, `${sunk}`)
  // Away from the face nothing changes, and it costs nothing.
  assert.deepEqual(field.foothold(1000, 1000, H), [1000, 1000])
})

test('letting go falls down the face, outside of the blocks, and the hands can catch hold again', () => {
  const list = open.filter(c => c.rise > 9 && !c.cut).slice(0, 4), scrapes = []
  let caught = 0
  for (const c of list) {
    const v = visit(c), foot = v.y()
    if (climb(v, 14, () => !(v.s.climb && v.y() > foot + 5)) >= 14) continue
    const y = v.y()
    let deep = 0
    v.p.step(1 / 60, 0, 0, false, undefined, true)
    assert.ok(!v.s.climb)
    const t = press(v, 8, 0, 0, () => {
      deep += inside(v, .6)
      return !!v.s.jump
    })
    assert.ok(t < 8 && v.y() < y - 1.5, `${v.y() - y} in ${t} s`)
    assert.ok(deep < 4, `${deep} frames inside the rock`)
    const again = visit(c)
    if (climb(again, 14, () => !(again.s.climb && again.y() > foot + 6)) >= 14) continue
    const high = again.y()
    again.p.step(1 / 60, 0, 0, false, undefined, true)
    press(again, .25, 0, 0)
    again.p.jump()
    press(again, .6, 0, -1)
    if (again.s.climb && again.y() < high - .3) caught++
    // Sharp rock scrapes the hands of whoever catches it late.
    const late = visit(c)
    if (climb(late, 14, () => !(late.s.climb && late.y() > foot + 7)) >= 14) continue
    late.p.step(1 / 60, 0, 0, false, undefined, true)
    press(late, .42, 0, 0)
    late.p.jump()
    press(late, .5, 0, -1)
    if (late.s.climb) scrapes.push(late.s.slips)
  }
  assert.ok(caught >= 2, caught)
  assert.ok(scrapes.length && scrapes.every(n => n >= 1), `${scrapes}`)
})

test('wet and icy rock is slower, boots slip a little way, and ledges give rest even in rain', () => {
  const list = open.filter(c => c.rise > 9 && !c.cut).slice(0, 5)
  const height = (look, wet) => {
    let sum = 0, slips = 0
    for (const c of list) {
      const v = visit(c, look, { wet: () => wet }), foot = v.y()
      climb(v, 5)
      sum += v.y() - foot
      slips += v.news.filter(kind => kind === 'slip').length
    }
    return [sum, slips]
  }
  const [dry, few] = height({}, 0), [rain, more] = height({}, 1), [ice] = height({ season: 3 }, 0)
  assert.ok(rain < dry - 1 && ice < dry - .5, `${dry} ${rain} ${ice}`)
  assert.ok(more > few, `${few} ${more}`)
  // Whoever rests in time gets up in the rain as well.
  let topped = 0
  for (const c of list) {
    const v = visit(c, {}, { wet: () => 1 })
    let next = 0, resting = false
    for (let t = 0; t < 120; t += 1 / 60) {
      if (v.s.arms < .25) resting = true
      if (v.s.arms > .8 || !v.s.climb) resting = false
      v.p.step(1 / 60, 0, resting ? 0 : -1, false)
      if (!v.p.climbing && !v.s.jump && t > next) {
        if (v.y() > c.top - .75) break
        v.p.jump()
        next = t + .9
      }
    }
    if (v.y() > c.top - .75) topped++
  }
  assert.ok(topped >= 4, topped)
})

test('arms that have given out need a rest before they hold again', () => {
  const c = open.find(c => c.rise > 9 && !c.cut), v = visit(c)
  assert.ok(climb(v, 8, () => !(v.s.climb && v.s.jump > 1)) < 8)
  v.s.arms = 0
  press(v, .1, 0, -1)
  assert.ok(!v.s.climb && v.news.includes('fall'))
  press(v, 3, 0, 0, () => !!v.s.jump)
  v.p.jump()
  press(v, .5, 0, -1)
  assert.ok(!v.s.climb && v.news.includes('spent') || v.s.arms > .5)
  press(v, 5, 0, 0)
  assert.equal(v.s.arms, 1)
  assert.ok(climb(v, 8, () => !v.s.climb) < 8, 'holds again')
})

test('the view does not tremble on the way up', () => {
  const c = open.find(c => c.rise > 9 && !c.cut), v = visit(c)
  let before, turns = 0, way = 0, frames = 0
  climb(v, 5, () => {
    const out = (v.s.x - c.x) * c.nx + (v.s.z - c.z) * c.nz, step = before === undefined ? 0 : out - before
    if (v.s.climb && Math.abs(step) > .002) {
      turns += way * step < 0
      way = Math.sign(step)
    }
    frames++
    before = out
  })
  assert.ok(turns < 14, `${turns} times in and out in ${frames} frames`)
})

test('at rest the view stays where it is, and nothing has to be drawn again', () => {
  let rests = 0, sways = 0
  for (const c of open.slice(0, 26)) {
    const v = visit(c)
    climb(v, 4)
    if (!v.s.climb) continue
    // From the moment the keys are let go, also while the body still settles round a corner.
    const from = v.s.yaw
    press(v, 8, 0, 0)
    if (!v.s.climb) continue
    rests++
    v.s.arms = 1
    let drawn = 0, most = 0
    for (let i = 0; i < 120; i++) {
      if (v.p.step(1 / 60, 0, 0, false)) drawn++
      most = Math.max(most, Math.abs(v.s.yaw - from))
    }
    sways = Math.max(sways, most)
    assert.ok(drawn < 3, `${c.x} ${c.z}: ${drawn} of 120 frames`)
    // The first push is worth a picture.
    assert.ok(v.p.step(1 / 60, 0, -1, false))
  }
  assert.ok(rests > 15, `${rests}`)
  assert.ok(sways < .002, `${sways}`)
})

test('the view follows the body round a corner with the next move, unless somebody has looked round', () => {
  // The hands take hold of one side of this corner, and the body comes to rest on the other.
  const c = plan.columns.filter(c => c.rise > 3.5).reduce((a, b) => Math.hypot(b.x - 446, b.z + 1547) < Math.hypot(a.x - 446, a.z + 1547) ? b : a)
  let corners = 0
  for (const look of [0, .4]) for (const side of [-.6, -.3, 0, .3, .6]) {
    const v = visit(c, { x: c.x + c.nx * (c.reach + 1.1) + c.nz * side, z: c.z + c.nz * (c.reach + 1.1) - c.nx * side })
    climb(v, 6, () => !v.s.climb)
    if (!v.s.climb) continue
    const from = v.s.yaw
    press(v, 1.5, 0, 0)
    if (!v.s.climb || Math.abs(v.s.climb.owed) < .25) continue
    corners++
    assert.equal(v.s.yaw, from)
    v.s.yaw += look
    const before = v.s.yaw, owed = v.s.climb.owed
    // What the corner itself turns the body by in the meantime.
    let more = 0
    for (let i = 0; i < 36 && v.s.climb; i++) {
      v.p.step(1 / 60, 0, -1, false)
      more += v.s.climb?.turning ?? 0
    }
    const by = v.s.yaw - before - more
    if (look) assert.ok(Math.abs(by) < .02, `${by}`)
    else assert.ok(by / owed > .8 && by / owed < 1.001, `${by} of ${owed}`)
  }
  assert.ok(corners > 3, `${corners}`)
})

test('the gap under a lip whose top block ends lower is closed, and hands feel it', () => {
  let closed = 0
  for (const c of plan.columns) {
    if (c.index % 7) continue
    const drop = lipDrop(plan, field.blocks, c)
    if (!drop) continue
    const { rings } = plan.strip(c)
    if (rings.length < 2) continue
    const [ax, ay, az] = rings[0][0], [bx, by, bz] = rings[1][0], x = (ax + bx) / 2, y = (ay + by) / 2 - drop / 2, z = (az + bz) / 2
    let found = false
    field.faces(x - .05, y - .05, z - .05, x + .05, y + .05, z + .05, (px, py, pz, qx, qy, qz, rx, ry, rz) => {
      // One of the upright pieces.
      if (Math.hypot(px - qx, pz - qz) < 1e-9 && Math.abs(py - qy - drop) < 1e-9 || Math.hypot(rx - qx, rz - qz) < 1e-9 && Math.abs(Math.abs(ry - qy) - drop) < 1e-9) found = true
    })
    if (found) closed++
  }
  assert.ok(closed > 10, closed)
})

test('a walker who comes to rest beside rock never asks for a place that is no place', () => {
  const c = open[0], v = visit(c), asked = []
  const ground = (x, z) => {
    if (!Number.isFinite(x + z)) asked.push([x, z])
    return field.level(x, z, H(x, z))
  }
  const p = walker(town, v.s, false, ground, H, [], undefined, { rock: { ...world(), tell() {} }, chance: numbers(3) })
  // Frames of every length, as browsers have them.
  for (let i = 0; i < 900; i++) p.step([1 / 60, .025, .1, .0083, .05][i % 5], 0, i % 90 < 40 ? -1 : 0, i % 180 > 90)
  assert.deepEqual(asked, [])
})
