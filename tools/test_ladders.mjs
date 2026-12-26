import test from 'node:test'
import assert from 'node:assert/strict'
import { barred } from '../src/barred.js'
import { climbable } from '../src/climbable.js'
import { drawnTops } from '../src/drawnTops.js'
import { treeIndex } from '../src/fallenSticks.js'
import { grocerId } from '../src/grocerPlan.js'
import { ladders, rungs } from '../src/ladders.js'
import { lid as marketLid, shopCoords, shopId as marketId, shopPosition } from '../src/marketPlan.js'
import { openShops } from '../src/openShops.js'
import { shopId as sunId, shopLocal, shopPoint } from '../src/shopPlan.js'
import { doorX, inSunShop, lid as sunLid, sill as sunSill } from '../src/sunPlan.js'
import { galleries, mast } from '../src/mastPlan.js'
import { surfaces } from '../src/surfaces.js'
import { round, tank, tower } from '../src/waterTowerPlan.js'
import { walker } from '../src/walk.js'
import { roadLampSites } from '../src/lampPosts.js'
import { tipper } from '../src/stationGardens.js'
import { tapeSpots } from '../src/tapeSpots.js'
import { buildTown } from './usedPhotos.mjs'

const { atan2, abs, floor, hypot, max, min, PI, sin, cos } = Math
const middle = ring => [0, 1].map(i => ring.reduce((sum, p) => sum + p[i], 0) / ring.length)
const inRing = (p, x, z) => p.reduce((c, [a, b], i) => { const [q, r] = p[(i + 1) % p.length]; return b > z !== r > z && x < (q - a) * (z - b) / (r - b) + a ? !c : c }, false)
const simple = { x: 0, z: 0, nx: 0, nz: 1, low: 1.2, high: 9, rise: .3, width: .5, exits: [{ x: 0, z: -1, y: 5 }, { x: 0, z: -1, y: 8 }] }
const run = (hands, c, seconds, side, lift, floor = 0) => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    const event = hands.advance(c, 1 / 60, side, lift, false, 1, () => floor)
    if (event) return event
  }
}

test('hands and boots take turns on real rungs, all the way up', () => {
  const hands = rungs([simple]), c = hands.begin(simple, 0), moves = []
  let before = c.y
  const last = c.limbs.map(l => l.y)
  for (let i = 0; i < 60 * 4; i++) {
    hands.advance(c, 1 / 60, 0, 1, false, 1, () => 0)
    assert.ok(c.y >= before - 1e-9)
    before = c.y
    c.limbs.forEach((l, k) => {
      // Every limb holds one of the rungs, and never both hands or both boots let go at once.
      const n = (l.y - (l.hand ? .012 : .014) - simple.low) / simple.rise
      assert.ok(abs(n - Math.round(n)) < 1e-6 && n > -.01, `${n}`)
      if (l.y !== last[k]) moves.push(k)
      last[k] = l.y
    })
    if (i > 15) assert.ok([0, 2].every(k => c.limbs[k].t === 1 || c.limbs[k + 1].t === 1), `${i}`)
  }
  assert.ok(c.y > 3, `${c.y}`)
  // Hand over hand: no limb goes twice before its partner has moved.
  for (const pair of [[0, 1], [2, 3]]) {
    const own = moves.filter(k => pair.includes(k))
    assert.ok(own.length > 8 && own.length < 16, `${own.length} moves on four metres`)
    assert.ok(own.every((k, i) => !i || k !== own[i - 1]), own.join(' '))
  }
})

test('a ladder ends at its floors, and below its last rung nothing is left to hold', () => {
  const hands = rungs([simple]), up = run(hands, hands.begin(simple, 6), 5, 0, 1)
  assert.deepEqual(up, { over: { x: 0, z: -1, top: 8, ladder: true } })
  // The floor on the way is only for those who turn to it.
  const c = hands.begin(simple, 3.8)
  assert.equal(run(hands, c, 1, 0, 0), undefined)
  assert.equal(run(hands, c, 1, 1, 0).over.top, 5)
  assert.deepEqual(run(hands, hands.begin(simple, .1), 3, 0, -1), { stand: true })
  assert.deepEqual(run(hands, hands.begin(simple, .1), 3, 0, -1, -9), { off: true })
  // It can be taken from in front, not from far away, from the side or with the back to it.
  assert.equal(hands.at(0, 0, .5, 0, -1), simple)
  for (const [x, z, dx, dz] of [[0, 1.5, 0, -1], [.6, .5, 0, -1], [0, .5, 0, 1]]) assert.equal(hands.at(x, 0, z, dx, dz), undefined)
  assert.equal(hands.at(0, -1.2, .5, 0, -1), undefined, 'the lowest rung is out of reach')
  // And from the floor that it leads to.
  assert.ok(hands.down(0, 8, -.9)?.ladder === simple && !hands.down(3, 8, -.9))
})

test('the step over an edge on to a ladder is drawn from start to end, and whoever rests there needs no new picture', () => {
  const s = { x: 0, z: -.9, yaw: 0, pitch: 0, season: 1, weather: 'clear', mode: 'walk' }, level = (x, z) => z < -.1 ? 8 : 0
  const p = walker({ buildings: [], lakes: [], roads: [] }, s, false, level, level, [], null, { chance: () => 1, rock: { near: () => true, wet: () => 0, ladders: [simple], faces() {}, tell: () => {} } })
  s.yaw = PI
  p.step(.1, 0, 0, false)
  assert.ok(p.climbDown() && s.climb.ladder === simple && s.seatMotion)
  let skipped = 0
  while (s.seatMotion) if (!p.step(1 / 60, 0, 0, false)) skipped++
  assert.equal(skipped, 0)
  let drawn = 0
  for (let i = 0; i < 120; i++) if (p.step(1 / 60, 0, 0, false)) drawn++
  assert.ok(s.climb && drawn < 3, `${drawn} pictures`)
})

// Build the town once, and only for tests that visit it.
let built
const visit = () => built ??= build()
async function build() {
  const t = await buildTown()
  const s = { x: 1200, z: 0, yaw: 0, pitch: 0, season: 0, mode: 'walk' }, list = ladders(t.H)
  const rock = { near: () => false, wet: () => 0, ladders: list, faces() {}, barred: barred(t.data), tell: () => {} }
  const p = walker(t.data, s, true, (x, z) => t.stairHeight(x, z, t.works.level(x, z)), t.H, t.works.handrails, t.roof, { rock, chance: () => 1 })
  const feet = () => p.surface(s.x, s.z) + s.jump
  // On the ground or on a floor at the height y.
  const put = (x, z, y, yaw) => {
    p.reset()
    Object.assign(s, { x, z, yaw, seat: null, hang: null })
    if (y != null) p.standOnRoof(y + .2)
  }
  const go = (seconds, right, back, fast = false, until = () => false) => {
    let t = 0
    for (; t < seconds && !until(); t += 1 / 60) p.step(1 / 60, right, back, fast)
    return t
  }
  return { ...t, s, p, list, feet, put, go }
}
const names = ['mast', 'tower, to the landing', 'tower, in the cage', 'tower, in the tank', 'Pyaterochka', 'Gagarina 5A', 'House of Culture']
const floors = [, 35.8, 39.56, 44.93, , 28.61]

test('every fixed ladder leads up to its floor and down again', async () => {
  const { s, p, list, feet, put, go } = await visit()
  assert.equal(list.length, names.length)
  for (const [i, l] of list.slice(0, 6).entries()) {
    const far = i === 2 ? .33 : .75, top = max(...l.exits.map(e => e.y))
    put(l.x + l.nx * far, l.z + l.nz * far, i === 5 ? null : floors[i], atan2(l.nx, l.nz))
    go(.1, 0, 0)
    const from = feet()
    p.jump()
    let held = false
    const t = go(130, 0, -1, true, () => { held ||= !!s.climb; return held && !p.climbing && !s.jump })
    assert.ok(abs(feet() - top) < .12, `${names[i]}: ${feet()} instead of ${top}`)
    assert.ok(t < 3 + (top - from) / 1.4, `${names[i]}: ${t} s for ${top - from} m`)
    // Whoever holds the key too long does not walk off the other side.
    go(1.5, 0, -1, true)
    assert.ok(feet() > top - .4, `${names[i]}: walked off`)
    // Down again, from the edge above it.
    const e = l.exits.at(-1)
    put(e.x, e.z, e.y, atan2(-(l.x + l.nx * .36 - e.x), -(l.z + l.nz * .36 - e.z)))
    assert.ok(p.edgeBelow(), `${names[i]}: no way down`)
    assert.ok(p.climbDown() && s.climb.ladder === l, names[i])
    go(100, 0, 1, true, () => !s.climb && !s.jump)
    assert.ok(abs(feet() - from) < .6, `${names[i]}: down at ${feet()} instead of ${from}`)
  }
})

test('hidden cassettes up high lie on the floors that ladders lead to', async () => {
  const { list, H, roof } = await visit()
  for (const [it, way] of [[tapeSpots[3], list[0].exits.at(-1)], [tapeSpots[5], list[6].exits.at(-1)]]) {
    const y = it.y(H)
    assert.ok(abs(way.y - y) < .1, `${it.id} is at ${y} and the ladder ends at ${way.y}`)
    // Nothing is above it, and the floor goes on all the way from the ladder.
    const long = hypot(it.x - way.x, it.z - way.z)
    assert.ok(long < 18, it.id)
    if (it === tapeSpots[5]) for (let d = 0; d <= long; d += .5) assert.ok(abs(roof.height(way.x + (it.x - way.x) * d / long, way.z + (it.z - way.z) * d / long) - y) < .1, `${it.id}: ${d} m`)
  }
})

test('the gallery of the mast has rails that hold, and a hatch that does not', async () => {
  const { s, p, H, list, feet, put, go } = await visit(), foot = H(mast.x, mast.z), e = list[0].exits
  assert.equal(e.length, 2)
  for (const [i, { x, z, y }] of e.entries()) {
    assert.ok(abs(y - foot - galleries[i].top) < 1e-9)
    let fell = 0
    for (let k = 0; k < 16; k++) {
      put(x, z, y, k * PI / 8)
      go(3, 0, -1, true, () => feet() < y - .5)
      if (feet() < y - .5) fell++
      else assert.ok(hypot(s.x - mast.x, s.z - mast.z) < 2, 'past the rails')
    }
    assert.ok(fell < 5, `${fell} of 16 ways end in the hatch`)
  }
  assert.ok(e[1].y > 80, 'the best view of the town')
})

test('the way down from a gallery begins at its height every time', async () => {
  const { s, p, list, feet, put, go } = await visit(), l = list[0], e = l.exits[0]
  const down = () => {
    put(e.x, e.z, e.y, atan2(e.x - l.x, e.z - l.z))
    go(.5, 0, 0)
    // To the edge, step by step, until the way down is offered.
    for (let i = 0; i < 16 && !p.edgeBelow(); i++) {
      s.yaw = i * PI / 8
      go(.1, 0, -1)
    }
    assert.ok(p.climbDown(), 'offered')
    go(1.2, 0, 0)
    assert.ok(s.climb && abs(s.climb.y - e.y) < 2, `${s.climb?.y} from ${e.y}`)
  }
  down()
  go(4, 0, 1)
  assert.ok(s.climb.y < e.y - 3)
  // Back in the gallery the edge is the same, and what was found there before is long used up.
  down()
})

test('whoever falls past the rungs catches them, and lets go again on purpose', async () => {
  const { s, p, list: [l], feet, put, go } = await visit()
  put(l.x + l.nx * .4, l.z + l.nz * .4, null, atan2(l.nx, l.nz))
  p.jump()
  go(20, 0, -1, true, () => s.climb && feet() > 40)
  const high = feet()
  p.step(1 / 60, 0, 0, false, undefined, true)
  assert.ok(!s.climb)
  for (let t = 0; t < .5; t += 1 / 60) p.step(1 / 60, 0, 0, false, undefined, true)
  const t = go(3, 0, 0, false, () => !!s.climb)
  assert.ok(s.climb?.ladder === l && feet() < high - 1 && t < 1, `${feet() - high} m after ${t} s`)
  assert.ok(!s.slips, 'steel does not scrape like granite')
})

test('the ladder of the House of Culture takes the shoulders of a friend', async () => {
  const { s, p, list, feet, put, go } = await visit(), l = list[6], at = w => [l.x + l.nx * w, l.z + l.nz * w]
  put(...at(.8), null, atan2(l.nx, l.nz))
  p.jump()
  go(3, 0, -1)
  assert.ok(!s.climb && feet() < l.low - 3, 'too high for one alone')
  const [x, z] = at(.7), friend = { slot: 1, x, z, y: p.surface(x, z), crouch: .61, depth: 0 }
  put(...at(2.2), null, atan2(l.nx, l.nz))
  let on = 0, jumped = 0
  for (let t = 0; t < 20 && !(p.onRoof && !p.climbing && feet() > 28); t += 1 / 60) {
    const far = hypot(s.x - x, s.z - z)
    if (!on && !s.jump && far < 1.35 && t > .1) p.jump()
    if (s.onShoulders && !on) on = t
    if (on && !jumped) friend.crouch = max(0, friend.crouch - 1.2 / 60)
    if (on && !jumped && t > on + 1.2) { p.jump(); jumped = t }
    p.step(1 / 60, 0, s.climb || !on && far > .15 || jumped && t > jumped + .15 ? -1 : 0, false, undefined, false, [friend])
  }
  assert.ok(p.onRoof && abs(feet() - l.exits[0].y) < .1, `${feet()}`)
})

test('up on the rim of the water tower one can walk, and down in the empty tank too', async () => {
  const { s, p, feet, put, go } = await visit()
  const [a, b] = round(tank.lining - .6, 40)
  put(a, b, tank.floor, atan2(tower.x - a, tower.z - b))
  go(2, 0, -1)
  assert.ok(abs(feet() - tank.floor) < .05 && hypot(s.x - tower.x, s.z - tower.z) < tank.lining, `${feet()}, ${hypot(s.x - tower.x, s.z - tower.z)} m from the middle`)
  const [x, z] = round(tank.lining + .3, 170), [u, v] = round(tank.lining + .3, 190)
  put(x, z, tower.tank, atan2(x - u, z - v))
  go(.4, 0, -1)
  assert.ok(feet() > tower.tank - .3, `${feet()}`)
})

test('hands leave high voltage and the church alone', async () => {
  const { data } = await visit(), no = barred(data), mid = id => {
    const ring = data.buildings.find(([i]) => i === id)[1], xs = ring.map(p => p[0]), zs = ring.map(p => p[1])
    return [(min(...xs) + max(...xs)) / 2, (min(...zs) + max(...zs)) / 2]
  }
  for (const id of [147173540, 147173541, 183583309, 23983780]) assert.ok(no(...mid(id)), `${id}`)
  let pylons = 0
  for (const [line, high] of data.lines) if (high) for (const [x, z] of line) for (let a = 0; a < 6; a++, pylons++) assert.ok(no(x + 3 * cos(a), z + 3 * sin(a)))
  assert.ok(pylons > 30)
  assert.ok(!no(mast.x, mast.z) && !no(tower.x, tower.z) && !no(1200, 0))
})

test('nobody comes down from a roof into the room under it', async () => {
  const { s, p, data, roof, feet, put, go } = await visit()
  const ids = [sunId, marketId, grocerId, ...openShops.filter(shop => ['gastronom', 'powerHouse'].includes(shop.name)).map(shop => shop.id)]
  assert.equal(ids.length, 5)
  for (const id of ids) {
    const ring = data.buildings.find(([i]) => i === id)[1], [mx, mz] = middle(ring)
    let stops = 0
    for (const [i, [ax, az]] of ring.entries()) {
      const [bx, bz] = ring[(i + 1) % ring.length], l = hypot(bx - ax, bz - az)
      let nx = (bz - az) / l, nz = (ax - bx) / l
      if (nx * ((ax + bx) / 2 - mx) + nz * ((az + bz) / 2 - mz) < 0) [nx, nz] = [-nx, -nz]
      for (let d = 1; d < l - .9; d += 1.6) {
        const x = ax + (bx - ax) * d / l, z = az + (bz - az) * d / l, out = () => (s.x - x) * nx + (s.z - z) * nz
        // To the edge, a little further each time, and there one stops or goes on along it.
        for (const [far, along] of [[-.7, 0], [-.45, 0], [-.2, 0], [.05, 0], [-.45, PI / 2], [-.2, -PI / 2]]) {
          put(x - nx * 1.7, z - nz * 1.7, 90, atan2(-nx, -nz))
          if (!p.onRoof) continue
          const top = feet()
          go(1.5, 0, -1, false, () => out() > far)
          go(.3, 0, 0)
          if (along) {
            s.yaw += along
            go(1.2, 0, -1)
          }
          go(3, 0, 0, false, () => !s.jump)
          stops++
          const under = roof.height(s.x, s.z, true)
          assert.ok(p.onRoof || feet() > under - .1 || !inRing(ring, s.x, s.z) || out() > -.05, `${id}: from ${x.toFixed(1)}, ${z.toFixed(1)} at ${top.toFixed(1)} m into the room at ${feet().toFixed(1)} m, stopped ${far} m from the wall${along ? ' and went along it' : ''}`)
        }
      }
    }
    assert.ok(stops > 40, `${id}: ${stops}`)
  }
})

test('the walls of Solnyshko go on above its open door, and its eaves carry feet but no hands', async () => {
  const { s, p, roof, feet, put, go } = await visit(), at = (u, w) => shopPoint(doorX + u, w)
  for (const out of [true, false]) for (const u of [-1.4, -.6, 0, .6, 1.4]) for (const leap of [false, true]) {
    const [x, z] = at(u, 1.3), [tx, tz] = at(u, 0)
    put(x, z, sunSill + 3, atan2(x - tx, z - tz))
    Object.assign(s, { sunOpen: true, sunSwing: 1, sunOut: out, sunUpper: false })
    assert.ok(p.onRoof, 'on the canopy')
    if (leap) p.jump()
    go(1, 0, -1)
    assert.ok(!inSunShop(s.x, s.z) && feet() > sunSill + 2, `${u}: ${feet() - sunSill} m over the doorstep, ${shopLocal(s.x, s.z)}`)
    assert.ok(shopLocal(s.x, s.z)[1] < .7, 'the open door below is not in the way')
  }
  Object.assign(s, { sunOpen: false, sunSwing: 0 })
  // Down the steep sheet, with the boots on it all the way.
  const [x, z] = shopPoint(4, -2), [tx, tz] = shopPoint(4, 0), over = [shopPoint(8.6, -4.5), shopPoint(8.2, -4.5)]
  put(...over[0], 90, atan2(over[0][0] - over[1][0], over[0][1] - over[1][1]))
  go(.5, 0, -1)
  assert.ok(p.onRoof && !s.sunUpper, 'the roof is no upper floor')
  put(x, z, 90, atan2(x - tx, z - tz))
  let steps = 0
  go(3, 0, -1, false, () => {
    const w = shopLocal(s.x, s.z)[1]
    if (w > -.7 && w < .4 && !s.jump) {
      steps++
      assert.ok(abs(feet() - roof.height(s.x, s.z, true)) < .05)
    }
    return w > .46
  })
  assert.ok(steps > 5 && !s.sunUpper, `${steps} steps on the sheet`)
  go(2, 0, 0)
  assert.ok(!inSunShop(s.x, s.z) && feet() < sunSill + 1)
  // Under the roof the upper floor stays under the feet, also after a jump.
  const [a, b] = shopPoint(4, -4)
  p.reset()
  Object.assign(s, { x: a, z: b, jump: 0, sunUpper: true })
  const level = feet()
  for (let i = 0; i < 4; i++) { p.jump(); go(1, 0, -1) }
  assert.ok(s.sunUpper && !p.onRoof && abs(feet() - level) < .1 && level > sunSill + 2.5, `${level} ${feet()}`)
  assert.ok(sunLid < 5.6 && marketLid > 20)
})

test('the canopy over the doors of the market carries whoever comes down on it from the roof', async () => {
  const { s, p, feet, put, go } = await visit()
  for (const u of [.3, 1.2, 1.705, 2.6, 4.2]) for (const run of [false, true]) {
    const [x, z] = shopPosition(u, 1.5), [tx, tz] = shopPosition(u, 0)
    put(x, z, 90, atan2(x - tx, z - tz))
    const top = feet()
    go(1.5, 0, -1, run, () => shopCoords(s.x, s.z)[1] < -1)
    go(2, 0, 0, false, () => !s.jump)
    assert.ok(p.onRoof && abs(top - feet() - 1.6) < .1, `${u}: from ${top} m to ${feet()} m`)
  }
})

test('a lorry, a stall and the lights of the yard hold whoever gets up there, and the sides of a wagon are too high', async () => {
  const { scene, data, H, works, roof, stairHeight, plants } = await visit(), seen = surfaces(scene), no = barred(data), told = new Set()
  while (!seen.prepare(100));
  // Lamps, poles and legs of towers, as world.js gives them to whoever walks.
  const posts = treeIndex(new Float32Array(plants.posts), plants.posts.length / 4), stand = (x, z, visit) => posts.each(x, z, .9, (a, b, r, top) => visit(a, b, r + .19, top))
  const s = { x: 1200, z: 0, yaw: 0, pitch: 0, season: 0, mode: 'walk' }, tops = drawnTops(seen, H, no)
  const p = walker(data, s, true, (x, z) => stairHeight(x, z, works.level(x, z)), H, works.handrails, roof,
    { round: stand, rock: { ...climbable([], seen, no), ladders: ladders(H), tops, wet: () => 0, tell: kind => told.add(kind) }, chance: () => 1 })
  const feet = () => p.surface(s.x, s.z) + s.jump, go = (seconds, right, back, until = () => false) => { for (let t = 0; t < seconds && !until(); t += 1 / 60) p.step(1 / 60, right, back, true) }
  const put = (x, z, yaw) => { p.reset(); Object.assign(s, { x, z, yaw, seat: null, hang: null, climb: null, arms: 1, crouch: 0 }) }
  // Up from any side, and down again on foot.
  for (const [name, x, z, high] of [['wagon', 770.1, 1039.3, 1.3], ['tipper lorry', ...middle(tipper.ring), 1.4], ['floodlight tower', 777.6, 1061.1, 20.5], ['stall', 1262.53, -173.59, 1.2]]) {
    let up = 0
    for (let k = 0; k < 8 && !up; k++) {
      const yaw = k * PI / 4
      let far = .8
      while (far < 9 && p.start(x + sin(yaw) * far, z + cos(yaw) * far, 0).error) far += .2
      if (far >= 9) continue
      put(x + sin(yaw) * (far + .5), z + cos(yaw) * (far + .5), yaw)
      // A jump as soon as it is in the way. Whoever waits is led along it and round its corner.
      let fast = 0
      go(.6, 0, -1, () => {
        const { x, z } = p.velocity(), pace = hypot(x, z)
        fast = max(fast, pace)
        return pace < .85 * fast
      })
      for (let i = 0; i < 4 && !up; i++) {
        p.jump()
        // With a rest whenever the arms are tired.
        let rest = false
        for (let t = 0; t < 60 && !(t > .5 && !s.climb && !p.climbing && !s.jump); t += 1 / 60) {
          rest = rest ? s.arms < .8 : s.arms < .2
          p.step(1 / 60, 0, rest ? 0 : -1, false)
        }
        if (!s.climb && !s.jump && feet() - H(s.x, s.z) > high) up = feet() - H(s.x, s.z)
      }
    }
    // Nearly four metres of flat iron without a rung.
    if (name === 'wagon') {
      assert.equal(up, 0, 'a bare wall was climbed')
      continue
    }
    assert.ok(up > high, `${name}: nobody gets up`)
    go(.5, 0, 0)
    const from = feet()
    go(.3, 0, 0)
    assert.ok(from - H(s.x, s.z) > high && abs(feet() - from) < .05, `${name}: does not stand still`)
    let down = false
    for (let k = 0; k < 8 && !down; k++) {
      s.yaw = k * PI / 4
      for (let i = 0; i < 6 && !down; i++) {
        go(1, 0, -1)
        p.jump()
        go(.6, 0, -1)
        go(12, 0, -1, () => !s.climb && !p.climbing && !s.jump)
        down = !s.climb && !s.jump && !p.climbing && feet() - H(s.x, s.z) < .6
      }
    }
    assert.ok(down, `${name}: nobody gets down`)
  }
  // Under the wires of the freight yard nobody gets anywhere, and is told why.
  const live = Array.from({ length: 4000 }, (_, i) => [720 + i % 80 * 3, 1050 + floor(i / 80) * 6]).find(([x, z]) => no(x, z) === 'live' && tops.height(x, z) === -Infinity && !p.start(x, z, 0).error)
  assert.ok(live)
  assert.ok([...told].includes('over'))
  // Every lamp along the roads stops whoever walks into it.
  let lamps = 0
  for (const [x, z] of roadLampSites(data.roads)) {
    let hit = false
    stand(x + .1, z, (a, b) => { hit ||= hypot(a - x, b - z) < .01 })
    assert.ok(hit, `lamp at ${x}, ${z}`)
    lamps++
  }
  assert.ok(lamps > 90, lamps)
})
