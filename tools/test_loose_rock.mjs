// Holds that crumble: which ones, where the stones go, and whom they hit.
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { bark, cord, natural, quarried, turf } from '../src/cragField.js'
import { writeGrip } from '../src/gripPlan.js'
import { heavy, looseness, looseRock, most } from '../src/looseRock.js'
import { looseRockView } from '../src/looseRockView.js'

const { abs, hypot, max } = Math
const tall = 12
// A wall that faces +z, with a ledge half a metre deep at a height of 4 m.
const floor = (x, z, y) => z <= 0 && y >= tall ? tall : z <= .5 && z > 0 && y >= 4 ? 4 : z > 0 && y >= 0 ? 0 : -Infinity
const ground = (x, z) => z > 0 ? 0 : tall
const faces = (x0, y0, z0, x1, y1, z1, add) => { if (z0 <= .02 && z1 >= -.02) add(-50, 0, 0, 50, 0, 0, 50, tall, 0, quarried) }
// The place of a hold on it that is loose enough, but no looser than `most`.
function holds(least, most = 1, kind = quarried) {
  const list = []
  for (let x = -20; x < 20; x += .15) for (let y = 6; y < 11; y += .15) {
    const loose = looseness(x, y, .05, kind)
    if (loose > least && loose <= most) list.push({ x, y, z: .05, kind, hand: true })
  }
  return list
}
function page(at = {}, friends = [], ropes = []) {
  const s = { mode: 'walk', x: 0, z: 30, jump: 0, crouch: 0, arms: 1, ...at }, news = { sounds: [], ouch: [], calls: [], hurt: [] }
  const rock = looseRock({ s, player: { floor, surface: () => s.y ?? 0 }, ground, faces, ropes: () => ropes, friends: () => friends, sound: (kind, at, loud) => news.sounds.push([kind, loud]),
    hurt: () => news.ouch.push(1), startle: p => news.hurt.push(p.slot), call: slot => news.calls.push(slot) })
  const run = seconds => { for (let t = 0; t < seconds; t += 1 / 60) rock.step(1 / 60) }
  return { s, rock, run, ...news }
}
const climbing = { climb: { nx: 0, nz: 1 } }

test('some holds are loose, more of them where the rock was blasted, and never a branch or a rope', () => {
  const part = kind => {
    let loose = 0
    for (let i = 0; i < 40000; i++) loose += looseness(i * .37 % 900, i * .11 % 40, i * .73 % 700, kind) > 0
    return loose / 40000
  }
  assert.ok(abs(part(natural) - .03) < .006, part(natural))
  assert.ok(abs(part(quarried) - .1) < .01, part(quarried))
  for (const kind of [0, turf, bark, cord]) assert.equal(part(kind), 0)
  // Rock that is loose in the woods would be loose in the quarry too, and a hand spans one place.
  const [at] = holds(.7, 1, natural)
  assert.ok(looseness(at.x, at.y, at.z, quarried) > .7)
  assert.equal(looseness(at.x, at.y, at.z, natural), looseness(at.x, at.y, at.z, natural))
})

test('stones come off once, bounce down over the ledges and lie at the foot for a while', () => {
  const p = page({ ...climbing, y: 5 }), [hold] = holds(.7)
  p.rock.tell('foot', hold)
  const count = p.rock.stones.length
  assert.ok(count >= 2 && count <= 5, count)
  assert.ok(p.rock.stones[0].size >= heavy && p.rock.stones[1].size < heavy)
  // The climber feels it, and nobody is below.
  assert.ok(p.s.arms < 1 && p.s.arms > .9)
  assert.ok(p.rock.kick())
  p.run(.4)
  assert.equal(p.rock.kick(), null)
  p.run(4)
  for (const stone of p.rock.stones) {
    assert.ok(stone.rest > 0, 'still falling')
    assert.ok(stone.y < .1 || abs(stone.y - 4) < .1, stone.y)
    assert.ok(stone.z > 0 && stone.z < 7, stone.z)
  }
  assert.ok(p.sounds.some(([kind]) => kind === 'crumble') && p.sounds.some(([kind]) => kind === 'stone'))
  p.run(6)
  assert.equal(p.rock.stones.length, 0)
  assert.equal(p.rock.step(1 / 60), false)
  // The place is empty now.
  p.rock.tell('hold', hold)
  assert.equal(p.rock.stones.length, 0)
})

test('a firm hold, a tree, a rope and a rung leave no stones, and neither does a hand on the ground', () => {
  const p = page(climbing), [hold] = holds(.7)
  for (const other of [{ bark: true }, { cord: true }, { pole: true }, { kind: turf }]) p.rock.tell('hold', { ...hold, ...other })
  p.rock.tell('leap', hold)
  p.rock.tell('grab')
  p.s.climb = null
  p.rock.tell('hold', hold)
  assert.equal(p.rock.stones.length, 0)
  assert.equal(p.s.arms, 1)
})

test('friends see the same stones, worked out from where the hands are, and hear the call', () => {
  const pose = (c, ...limbs) => ({ slot: 2, x: c.x, y: c.y, z: c.z, grip: writeGrip({ ...c, limbs }) }), friends = []
  let same = 0, other = 0
  for (const hold of holds(.65).slice(0, 60)) {
    const mine = page({ x: hold.x, z: 5, y: 0 }, friends), climber = page({ ...climbing, y: hold.y - 1.4 })
    climber.rock.tell('hold', hold)
    const c = { x: hold.x + .213, y: hold.y - 1.3457, z: .4061, nx: 0, nz: 1 }, limb = { x: hold.x + .02, y: hold.y - .9, z: .05 }
    friends[0] = pose(c, limb, limb, limb, limb)
    mine.rock.step(0)
    friends[0] = pose(c, hold, limb, limb, limb)
    mine.rock.step(0)
    const [a, b] = [climber, mine].map(p => p.rock.stones.map(q => [q.size, q.vx, q.vz].map(d => d.toFixed(4)).join()).join('|'))
    if (a === b) {
      same++
      assert.deepEqual(mine.calls, [2])
    } else other++
  }
  // The pose is in whole centimetres, so a hold right between two places may be taken for the next one.
  assert.ok(same > 8 * other, [same, other])
  // Hands on a rope that hangs down the rock leave it as it is.
  const [knot] = holds(.65), path = { west: knot.x, east: knot.x, north: .05, south: .05, knots: [0, 1, 2].map(i => ({ x: knot.x, y: knot.y + .4 * i, z: .1 })) }
  for (const [ropes, stones] of [[[], true], [[{ path }], false]]) {
    const watcher = page({}, friends, ropes), at = { x: knot.x, y: knot.y - 1.4, z: .4, nx: 0, nz: 1 }, low = { x: knot.x, y: knot.y - .9, z: .05 }
    friends[0] = pose(at, low, low, low, low)
    watcher.rock.step(0)
    friends[0] = pose(at, knot, low, low, low)
    watcher.rock.step(0)
    assert.equal(watcher.rock.stones.length > 0, stones)
  }
  // Nothing comes off while the hands stay and only the body moves.
  const [hold] = holds(.65), mine = page({}, friends)
  friends.length = 0
  for (let y = 0; y < 1; y += .05) {
    friends[0] = pose({ x: hold.x, y: hold.y - 2 + y, z: .4, nx: 0, nz: 1 }, hold, hold, hold, hold)
    mine.rock.step(0)
  }
  assert.equal(mine.rock.stones.length, 0)
})

test('a change of climber is not a move to a loose hold', () => {
  const first = holds(.7)[0], middle = x => (Math.floor(x / .3) + .5) * .3
  const hold = { ...first, x: middle(first.x), y: middle(first.y) }, lower = { ...hold, y: hold.y - .8 }
  const c = { x: hold.x, y: hold.y - 1.4, z: .4, nx: 0, nz: 1 }
  const pose = hand => ({ slot: 2, x: c.x, y: c.y, z: c.z, grip: writeGrip({ ...c, limbs: [hand, lower, lower, lower] }) })
  for (const gap of ['swap', 'gone', 'map']) {
    const firstVisit = {}
    const friends = [{ ...pose(lower), visit: firstVisit }], mine = page({ x: hold.x, z: 3 }, friends)
    mine.rock.step(0)
    if (gap !== 'swap') {
      if (gap === 'gone') friends.length = 0
      else mine.s.mode = 'map'
      mine.rock.step(.1)
      mine.s.mode = 'walk'
    }
    const visit = gap === 'swap' ? {} : firstVisit
    friends[0] = { ...pose(hold), visit }
    mine.rock.step(0)
    assert.equal(mine.rock.stones.length, 0)
    assert.deepEqual(mine.calls, [])
    for (const hand of [lower, hold]) {
      friends[0] = { ...pose(hand), visit }
      mine.rock.step(0)
    }
    assert.ok(mine.rock.stones.length)
    assert.deepEqual(mine.calls, [2])
  }
})

test('whoever stands right below is hit, a helmet makes it a click, and nobody is hit by their own stones', () => {
  const hold = holds(.7).find(at => at.x > 0), drop = at => {
    const p = page(at)
    p.rock.crumble(hold, quarried, 0, 1, 3)
    return p
  }
  // Where the big one passes at the height of a head.
  const free = drop({ y: 0 }), [big] = free.rock.stones
  while (big.y > 1.95) free.rock.step(1 / 60)
  const under = { x: big.x, z: big.z, y: 0 }
  const bare = drop(under)
  bare.run(3)
  assert.ok(bare.ouch.length)
  assert.ok(bare.sounds.some(([kind]) => kind === 'stone'))
  const safe = drop({ ...under, helmet: 2 })
  safe.run(3)
  assert.ok(safe.sounds.some(([kind]) => kind === 'helm'))
  assert.equal(safe.ouch.length, 0)
  const packed = drop({ ...under, packedHelmet: 2 })
  packed.run(3)
  assert.ok(packed.ouch.length, 'a helmet in the bag gives no protection')
  // It takes the strength of somebody who climbs there.
  const [weak, strong] = [undefined, 1].map(helmet => {
    const p = drop({ ...under, ...climbing, helmet })
    p.run(3)
    return p.s.arms
  })
  assert.ok(weak < .75 && strong > .9 && strong < 1, [weak, strong])
  // Two metres to the side is far enough, and a friend is startled on every page.
  const aside = drop({ ...under, x: under.x + 2 })
  aside.run(3)
  assert.equal(aside.ouch.length, 0)
  const watching = page({ x: 9, z: 9 }, [{ slot: 1, ...under }])
  watching.rock.crumble(hold, quarried, 0, 1, 3)
  watching.run(3)
  assert.deepEqual(watching.hurt, [1])
  // Falling stones spare the climber who loosened them, not whoever came next.
  for (const change of [false, true]) {
    const visit = {}, friends = [{ slot: 3, visit, ...under }]
    const view = page({ x: 9, z: 9 }, friends)
    view.rock.crumble(hold, quarried, 0, 1, 3)
    friends[0] = { slot: 3, visit: change ? {} : visit, ...under }
    view.run(3)
    assert.deepEqual(view.hurt, change ? [3] : [])
  }
  const own = page({ ...under, ...climbing })
  own.rock.tell('hold', hold)
  own.s.arms = 1
  own.run(3)
  assert.equal(own.s.arms, 1)
})

test('there are never too many stones, and none under the ground or in the air', () => {
  const p = page({ ...climbing })
  for (const hold of holds(0).slice(0, 60)) {
    p.rock.tell('hold', hold)
    p.run(.1)
    assert.ok(p.rock.stones.length <= most)
  }
  p.run(4)
  for (const { x, y, z } of p.rock.stones) assert.ok(y >= floor(x, z, y + .1) && y < floor(x, z, y + .1) + .1, [x, y, z])
  // On a slow page as well.
  const slow = page(climbing), fast = page(climbing), [hold] = holds(.7)
  for (const q of [slow, fast]) q.rock.tell('hold', hold)
  for (let i = 0; i < 20; i++) slow.rock.step(.2)
  fast.run(4)
  slow.rock.stones.forEach((stone, i) => assert.ok(hypot(stone.x - fast.rock.stones[i].x, stone.z - fast.rock.stones[i].z) < .4))
})

test('the stones are drawn where they are, and the picture is empty without them', () => {
  const scene = new T.Scene(), show = looseRockView(scene), [mesh] = scene.children, at = new T.Matrix4(), place = new T.Vector3(), scale = new T.Vector3()
  assert.equal(mesh.visible, false)
  show()
  assert.equal(mesh.visible, false)
  const p = page(climbing), [hold] = holds(.7)
  p.rock.tell('hold', hold)
  show(p.rock.stones)
  assert.equal(mesh.visible, true)
  assert.equal(mesh.count, p.rock.stones.length)
  p.rock.stones.forEach((stone, i) => {
    mesh.getMatrixAt(i, at)
    at.decompose(place, new T.Quaternion(), scale)
    assert.ok(hypot(place.x - stone.x, place.y - stone.y, place.z - stone.z) < 1e-5)
    assert.ok(abs(scale.x - stone.size) < 1e-6)
  })
  // One closed lump about as big as its size says.
  mesh.geometry.computeBoundingSphere()
  const { radius } = mesh.geometry.boundingSphere
  assert.ok(radius > .7 && radius < 1.5, radius)
  const { position } = mesh.geometry.attributes, corners = new Set()
  let low = Infinity
  for (let i = 0; i < position.count; i++) {
    corners.add([0, 1, 2].map(k => position.array[3 * i + k].toFixed(3)).join())
    low = Math.min(low, max(...[0, 1, 2].map(k => abs(position.array[3 * i + k]))))
  }
  assert.equal(corners.size, 12)
  assert.ok(low > .3)
  show([])
  assert.equal(mesh.visible, false)
})
