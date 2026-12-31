import assert from 'node:assert/strict'
import test from 'node:test'
import { kinds, measure } from './measure_things.mjs'
import { boxOverlap, movables, pathsOverlap, sizeOf, solidThings } from '../src/solid.js'
import { tossPlay } from '../src/toss.js'
import { readThing, writeThing } from '../src/tossPlan.js'
import { pocket } from '../src/pocket.js'
import { food, isFood } from '../src/foodPlan.js'
import { walker } from '../src/walk.js'
import { nearbyThing } from '../src/fireworks.js'

test('sliding boxes check the whole path and leave parallel diagonal lanes clear', () => {
  const box = (x, z, r = .05) => ({ x, z, s: 1, c: 0, u: r, v: r })
  const a = box(0, 0), end = box(1, 1), b = box(0, .22), other = box(1, 1.22)
  assert.equal(pathsOverlap(a, end, b, other), false)
  assert.equal(pathsOverlap(b, other, a, end), false)
  assert.ok(pathsOverlap(a, end, box(1, 0), box(0, 1)))
  assert.ok(pathsOverlap(a, end, box(.5, .5)))
  assert.equal(pathsOverlap(a, a, b), false)
  assert.ok(pathsOverlap(a, a, a))
  // The contact is between consecutive five centimetre samples.
  const thin = box(.525, 0, .006)
  assert.equal(boxOverlap(box(.5, 0, .006), thin), undefined)
  assert.equal(boxOverlap(box(.55, 0, .006), thin), undefined)
  assert.ok(pathsOverlap(box(0, 0, .006), box(1, 0, .006), thin))
})

// The ground as it is drawn: a plane at zero.
const drawn = (hit, x, y, z, dx, dy, dz, far) => dy < 0 && y / -dy <= far ? Object.assign(hit, { distance: y / -dy, y: 0, nx: 0, ny: 1, nz: 0 }) : null
const flat = { surface: () => 0, wallAt: () => false, roofTop: () => -Infinity }
// Somebody on open ground with whatever they need in their hands. Things go through the same
// messages as with friends.
function thrower({ state = {}, ground = flat, random = () => .37, hosting = true, more = {} } = {}) {
  const lying = new Map(), bag = pocket(() => {}, () => ({ getItem: () => null, setItem() {} }), null)
  const s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, crouch: 0, jump: 0, bob: 0, season: 1, ...state }
  const player = { climbing: false, onRoof: false, velocity: () => ({ x: 0, z: 0 }), waterAt: () => {}, snowGround: () => 0, dropPoint: () => ({ x: s.x - .85 * Math.sin(s.yaw), y: 0, z: s.z - .85 * Math.cos(s.yaw) }), ...ground }
  let id = 0
  const lay = item => {
    const thing = readThing(writeThing(item))
    assert.ok(thing, writeThing(item))
    assert.ok(writeThing(item).length < 410)
    lying.set(++id, Object.assign(thing, item.by === undefined ? {} : { by: item.by }))
    return true
  }
  const toss = tossPlay({ s, player, bag, hold: k => { s.food = k }, drops: () => lying, rooms: { touch: drawn, ready: true }, send: lay, remove: id => lying.delete(id), random, hosting: () => hosting, ...more })
  const run = time => { for (let t = 0; t < time - 1e-9; t += 1 / 60) toss.step(1 / 60) }
  // One thing in the hand, whatever it is.
  const take = k => { bag.buyFood(k, food(k).portions); s.food = k; s.foodLeft = food(k).portions; toss.changed(); s.eating = Infinity }
  const items = () => [...lying.values()]
  return { s, bag, toss, lying, items, run, take, lay,
    put(k) { take(k); const done = toss.put(); run(.1); return done },
    look(x, z, y = 0) { const dx = x - s.x, dz = z - s.z, eyes = 1.77 - s.crouch; s.yaw = Math.atan2(-dx, -dz); s.pitch = Math.atan2(eyes - y, Math.hypot(dx, dz)) },
    throwOne(k, held) { take(k); toss.press(); run(held); assert.equal(toss.release(), k); run(6) } }
}
const eatable = kinds.filter(isFood)
// Full white tin loaves are 133 mm tall. The last slice lies differently.
const loafTop = count => count * 133 / 1000

const corners = ({ x, z, a, k, r, n }) => { const { u, v } = sizeOf(k, r, n); return [[u, v], [u, -v], [-u, -v], [-u, v]].map(([p, q]) => [x + p * Math.sin(a) + q * Math.cos(a), z + p * Math.cos(a) - q * Math.sin(a)]) }
// How far two of them go into each other, seen from above, by the way out of the smaller overlap.
function overlap(a, b) {
  const A = corners(a), B = corners(b)
  let least = Infinity
  for (const t of [a.a, a.a + Math.PI / 2, b.a, b.a + Math.PI / 2]) {
    const [p, q] = [A, B].map(list => { const on = list.map(([x, z]) => x * Math.sin(t) + z * Math.cos(t)); return [Math.min(...on), Math.max(...on)] })
    least = Math.min(least, Math.min(p[1], q[1]) - Math.max(p[0], q[0]))
  }
  return least
}
// Two things share a place only if one lies above the other.
function through(items) {
  const bad = []
  items.forEach((a, i) => items.slice(0, i).forEach(b => {
    const high = Math.min(a.y + sizeOf(a.k, a.r, a.n).high, b.y + sizeOf(b.k, b.r, b.n).high) - Math.max(a.y, b.y), flat = overlap(a, b)
    if (high > .006 && flat > .02) bad.push([a.k, b.k, +high.toFixed(3), +flat.toFixed(3)])
  }))
  return bad
}

test('the sizes are those of the models', () => {
  for (const k of kinds) for (let r = 1; r <= (food(k)?.portions ?? 1); r++) {
    const [high, long, wide] = measure(k, r), { high: h, u, v } = sizeOf(k, r)
    if (!high) continue
    assert.ok(Math.abs(h * 1000 - high) <= 1 && Math.abs(u * 2000 - Math.max(40, long)) <= 1 && Math.abs(v * 2000 - Math.max(40, wide)) <= 1, `${k}/${r}: run node tools/measure_things.mjs`)
  }
})

test('whole and partly eaten food support the next item at the height seen by both players', () => {
  for (const k of ['aport', 'tomato', 'stakan', 'nareznoy', 'doktor']) {
    for (let r = 1; r <= food(k).portions; r++) {
      const [high, long, wide] = measure(k, r)
      const { lay, run, put, items, toss } = thrower({ random: () => .5 })
      lay({ k, r, x: 0, y: 0, z: -.85, a: 0, s: 41 })
      run(.2)
      assert.equal(put('jockey'), 'jockey')
      const [base, top] = items()
      assert.equal(top.y, high / 1000, `${k} with ${r} left`)
      const guest = thrower({ hosting: false })
      guest.lay(base)
      guest.lay(top)
      guest.run(.2)
      for (const who of [toss, guest.toss]) {
        const box = who.solid.get(1)
        assert.equal(box.top, top.y)
        assert.equal(box.u, Math.max(40, long) / 2000)
        assert.equal(box.v, Math.max(40, wide) / 2000)
      }
    }
  }
})

test('each handful of berries occupies its whole width, including for a friend', () => {
  for (const [k, n, high, width] of [
    ['blueberries', 2, 37, 71], ['blueberries', 3, 37, 62],
    ['lingonberries', 2, 33, 63], ['lingonberries', 3, 33, 55],
  ]) {
    const { s, toss, items, run } = thrower({ random: () => .5 })
    for (const x of [0, .05]) {
      Object.assign(s, { x, finds: k, [k]: n })
      assert.equal(toss.put(), k)
      run(.1)
      assert.equal(s[k], 0)
    }
    const [a, b] = items(), guest = thrower({ hosting: false })
    assert.ok(Math.abs(a.x - b.x) >= width / 1000 || b.y === high / 1000, k + ' overlap')
    for (const o of items()) guest.lay(o)
    guest.run(.1)
    for (const view of [toss, guest.toss]) {
      const first = view.solid.get(1)
      assert.deepEqual([first.of.n, first.top, first.v], [n, high / 1000, width / 2000])
    }
  }
})

test('a fresh bur takes up more space than a dry one', () => {
  for (const burDry of [true, false]) {
    const { toss, run } = thrower({ state: { finds: 'burs', burs: 1, burDry } })
    assert.equal(toss.put(), 'burs')
    run(.1)
    const { top, u } = toss.solid.get(1)
    assert.deepEqual([top, u * 2], burDry ? [.057, .059] : [.059, .067])
  }
})

test('a second full loaf cannot slide into the first one past its last slice', () => {
  const { s, put, items } = thrower({ random: () => .5 })
  put('nareznoy')
  s.x = .21
  put('nareznoy')
  const [a, b] = items(), [, long, wide] = measure(a.k, a.r)
  assert.equal(b.y, 0)
  assert.ok(Math.abs(b.x - a.x) >= wide / 1000 || Math.abs(b.z - a.z) >= long / 1000)
})

test('a throw settling at the foot of a tall pile clears every layer', () => {
  const solid = solidThings(), at = { x: 0, y: 0, z: 0, r: 1 }
  for (let i = 0; i < 15; i++) solid.add(i, solid.box('kirpich', { ...at, y: i * .125 }))
  assert.equal(solid.rest('jockey', at).y, 15 * .125)
})

test('a last lollipop stick can support the next one, even at four millimetres', () => {
  const solid = solidThings(), at = { k: 'ledenets', r: 1, x: 0, y: 0, z: -.9, s: 7 }
  for (let id = 1; id <= 25; id++) {
    const item = readThing(writeThing({ ...at, ...solid.rest(at.k, at) }))
    assert.equal(item.y, (id - 1) * 4 / 1000)
    solid.add(id, { ...solid.box(item.k, item), of: item })
    assert.equal(solid.under(item)?.id, id > 1 ? id - 1 : undefined)
  }
  const moves = solid.falling([solid.remove(1)], () => 0)
  assert.equal(moves.length, 24)
  for (const { id, y } of moves) assert.ok(Math.abs(y - (id - 2) * .004) < .0005)
})

test('a loaf wedged against a wall rests on the edge below and falls with it', () => {
  const { lay, lying, toss, run, items } = thrower()
  const loaf = { k: 'kirpich', r: 5, x: 0, y: 0, z: -.9, s: 1 }
  lay(loaf)
  run(.1)
  // The centre is beyond the support. A wall stops the sideways slide.
  const at = toss.solid.rest(loaf.k, { ...loaf, x: .18 }, () => Infinity)
  assert.equal(at.y, .133)
  lay({ ...loaf, ...at, s: 2 })
  run(.1)
  assert.equal(toss.solid.under(items()[1])?.id, 1)
  lying.delete(1)
  run(.1)
  assert.deepEqual(items().map(o => o.y), [0])
})

test('a drop that just grazes a pile uses the same edge on both sides of a save', () => {
  // A wall prevents a sideways slide. Rounding can lose the last few
  // millimetres of support, or bring an apparently clear throw onto it.
  for (const [base, k, x, y] of [['sanki', 'jockey', .2055, 0], ['kirpich', 'kirpich', .2349, .133]]) {
    const { lay, run, toss, items } = thrower()
    lay({ k: base, r: food(base).portions, x: 0, y: 0, z: -.9, s: 1 })
    run(.1)
    const at = { k, r: food(k).portions, x, y: 0, z: -.9, a: 0, s: 2 }
    lay({ ...at, ...toss.solid.rest(k, at, () => Infinity) })
    run(.1)
    const item = items()[1]
    assert.equal(item.y, y, k)
    assert.equal(!!toss.solid.under(item), y > 0, k)
  }
})

test('rounding a clear landing for friends does not add a hop to the flight', () => {
  const { toss } = thrower()
  const end = { x: -.164, y: 0, z: -2.375 }
  assert.deepEqual(toss.solid.rest('sanki', { ...end, a: 1.691 }), end)
})

test('sliding down onto a slightly shorter support leaves no gap after a save', () => {
  const { lay, run, toss, items } = thrower()
  const loaf = { k: 'kirpich', r: 5, x: .29, y: 0, z: -.9, s: 2 }
  lay({ k: 'sanki', r: 1, x: 0, y: 0, z: -.9, s: 1 })
  lay(loaf)
  run(.1)
  // Slide past the sled onto a loaf 14 mm below the initial contact.
  const at = toss.solid.rest(loaf.k, { ...loaf, x: .2, y: .147 }, (x, z) => toss.solid.top(x, z, .18))
  lay({ ...loaf, ...at, s: 3 })
  run(.1)
  assert.equal(items()[2].y, .133)
  assert.equal(toss.solid.under(items()[2])?.id, 2)
})

test('things thrown on one place come to rest on or beside each other, never in each other', () => {
  let n = 0
  const { throwOne, items } = thrower({ random: () => (n = (n + .618034) % 1) })
  const all = ['kirpich', 'myach', 'sanki', 'cabbage', 'raketa-iva', 'nevalyashka', 'chips-crab', 'udochka', 'borodinsky', 'treugolnik'].filter(k => eatable.includes(k))
  for (let i = 0; i < 40; i++) throwOne(all[i % all.length], .05)
  assert.equal(items().length, 40)
  assert.deepEqual(through(items()), [])
  assert.ok(items().some(i => i.y > .05), 'some lie on others')
  for (const a of items()) {
    assert.ok(a.y > -.001 && a.y < 1.2, String(a.y))
    assert.ok(a.y < .001 || items().some(b => b !== a && Math.abs(b.y + sizeOf(b.k, b.r, b.n).high - a.y) < .006 && overlap(a, b) > 0), a.k + ' hangs in the air')
  }
})

test('placed letters face the reader, line up and stack through the shared drop messages', () => {
  const { put, look, items } = thrower({ random: () => .97 })
  const word = ['block-u', 'block-m', 'block-k', 'block-a']
  for (const [i, letter] of word.entries()) {
    look(i ? i * .08 + .025 : 0, -.9 + (i % 2) * .02)
    assert.equal(put(letter), letter)
    const b = items().at(-1)
    assert.deepEqual([b.k, b.a, b.x, b.y, b.z], [letter, 0, i * .08, 0, -.9])
  }
  const column = ['block-b', 'block-yo', 'block-zh', 'block-ya']
  for (const [i, letter] of column.entries()) {
    look(.16, -.9, (i + 1) * .072 - .015)
    assert.equal(put(letter), letter)
    const b = items().at(-1)
    assert.deepEqual([b.k, b.a, b.x, b.z], [letter, 0, .16, -.9])
    assert.ok(Math.abs(b.y - .072 * (i + 1)) < .001)
  }
  assert.deepEqual(through(items()), [])
})

test('an eight-letter row on the diagonal stays straight through the shared item messages', () => {
  const { look, put, items } = thrower()
  const a = Math.PI / 4, word = ['block-u', 'block-m', 'block-k', 'block-a', 'block-b', 'block-yo', 'block-zh', 'block-ya']
  for (const [i, letter] of word.entries()) {
    const side = i ? .08 * i + .012 : 0
    look(-.52 + side * Math.cos(a), -.52 - side * Math.sin(a))
    assert.equal(put(letter), letter)
  }
  const [start] = items()
  for (const [i, b] of items().entries()) {
    assert.equal(b.y, 0)
    assert.equal(b.a, start.a)
    assert.ok(Math.hypot(b.x - start.x - i * .08 * Math.cos(start.a), b.z - start.z + i * .08 * Math.sin(start.a)) < .005)
  }
  assert.deepEqual(through(items()), [])
})

test('what is put on a thing that you look at stands on it, up to a tower', () => {
  const { put, look, items, s, take, toss } = thrower()
  look(0, -.9)
  assert.equal(put('kirpich'), 'kirpich')
  const [first] = items()
  for (let i = 1; i < 11; i++) {
    look(first.x, first.z, loafTop(i) - .03)
    assert.equal(put('kirpich'), 'kirpich')
  }
  const tower = items()
  tower.forEach((b, i) => {
    assert.ok(Math.abs(b.y - loafTop(i)) < .002, `${i}: ${b.y}`)
    assert.ok(Math.hypot(b.x - first.x, b.z - first.z) < .02)
  })
  assert.deepEqual(through(tower), [])
  // Beside it, where one looks at the ground, things go on the ground.
  look(first.x + .5, first.z)
  put('kirpich')
  assert.equal(items().at(-1).y, 0)
})

test('nothing stays on top of a ball', () => {
  const { put, look, items } = thrower()
  look(0, -.9)
  put('myach')
  look(items()[0].x, items()[0].z, .1)
  put('kirpich')
  assert.equal(items()[1].y, 0)
  assert.deepEqual(through(items()), [])
})

test('a thing next to another moves aside, unless a wall is there', () => {
  const { put, look, items } = thrower()
  look(0, -.9)
  put('sanki')
  // Just past its near edge, so that its middle is not over the sled.
  const { a } = items()[0], near = Math.sign(-Math.sin(a)) || 1, out = [near * Math.cos(a), near * -Math.sin(a)]
  look(items()[0].x + .2 * out[0], items()[0].z + .2 * out[1])
  put('kirpich')
  assert.equal(items()[1].y, 0)
  assert.deepEqual(through(items()), [])
})

test('when the lowest is taken the others come down, for everybody', () => {
  const { put, look, items, lying, run, toss } = thrower()
  look(0, -.9)
  put('kirpich')
  const [first] = items()
  for (let i = 1; i < 5; i++) { look(first.x, first.z, loafTop(i) - .03); put('kirpich') }
  lying.delete(1)
  run(.02)
  assert.deepEqual(items().map(i => i.y).sort((a, b) => a - b), [0, 1, 2, 3].map(loafTop))
  assert.ok(items().every(i => i.legs?.length === 1 && i.time > .1 && i.time < .3), 'they are seen to fall')
  run(1)
  assert.deepEqual(items().map(i => i.y).sort((a, b) => a - b), [0, 1, 2, 3].map(loafTop), 'and only once')
  // From the middle only those above it.
  const [id] = [...lying].find(([, i]) => i.y === loafTop(1))
  lying.delete(id)
  run(1)
  assert.deepEqual(items().map(i => i.y).sort((a, b) => a - b), [0, 1, 2].map(loafTop))
  lying.clear()
  run(1)
  assert.equal(items().length, 0)
  assert.equal([...toss.solid.ids()].length, 0)
})

const rodPile = [
  { k: 'udochka', x: 0, y: 0, z: -.9, a: 0, r: 1, s: 20 },
  { k: 'jockey', x: 0, y: .126, z: -.9, a: 0, r: 1, s: 21 },
  { k: 'kirpich', x: 0, y: .182, z: -.9, a: 0, r: 1, s: 22 },
  { k: 'jockey', x: 0, y: .126, z: -.46, a: 0, r: 1, s: 23 },
]

test('the short ice rod has no invisible end to hit or stack on, even on a late join', () => {
  for (const hosting of [true, false]) {
    const { s, toss, items, run, lay, put } = thrower({ state: { season: 3 }, hosting })
    lay(rodPile[0])
    run(.1)
    const rod = toss.solid.get(1)
    assert.deepEqual([rod.top, rod.u, rod.v], [.075, .3125, .02])
    assert.equal(toss.solid.top(0, -.46, .2), -Infinity)
    if (hosting) {
      assert.equal(put('jockey'), 'jockey')
      assert.equal(items()[1].y, .075)
    }
    s.season = 1
    run(.2)
    assert.equal(toss.solid.top(0, -.46, .2), .126)
    if (hosting) assert.equal(items()[1].y, .126)
  }
})

test('changing the length of a rod settles both the middle and the tip of the pile once', () => {
  for (const hosting of [true, false]) {
    const { s, toss, items, run, lay } = thrower({ hosting })
    for (const i of [2, 3, 0, 1]) lay(rodPile[i])
    run(.2)
    for (const season of [3, 0, 3, 1]) {
      s.season = season
      run(1)
      const pile = items().sort((a, b) => a.s - b.s)
      assert.deepEqual(pile.map(o => o.y), hosting && season === 3 ? [0, .075, .131, 0] : [0, .126, .182, .126])
      assert.equal(toss.solid.get(3).top, season === 3 ? .075 : .126)
      run(1)
      assert.ok(pile.every(o => items().includes(o)), 'no repeated drops')
    }
  }
})

test('a winter save from the long rod days settles on loading, whatever the order of the drops', () => {
  for (const order of [[2, 3, 1, 0], [0, 3, 1, 2]]) {
    const { items, run, lay } = thrower({ state: { season: 3 } })
    for (const i of order) lay(rodPile[i])
    run(.02)
    assert.deepEqual(items().sort((a, b) => a.s - b.s).map(o => o.y), [0, .075, .131, 0])
  }
})

test('a loaf lifted by the longer rod cannot carry a neighbour on the outline of its last slice', () => {
  // The two full loaves miss. Only the old last-slice footprint reaches
  // the other loaf at 125 mm. The rod itself reaches both, or only one.
  for (const [reaches, rod, base, raised, other] of [
    [true, [-.16, -1.1, 1.72], [-.01, -1.2, 1.73], [.23, -1.27, 2.56], [.08, -1.15, .08]],
    [false, [.12, -.66, .14], [-.03, -.33, .06], [.19, -.28, .45], [.06, -.43, 1.78]],
  ]) {
    const { lay, s, items, run } = thrower({ state: { season: 3 } })
    const drop = (k, r, [x, z, a], s, y = 0) => lay({ k, r, x, z, a, s, y })
    drop('udochka', 1, rod, 1)
    drop('darnitsky', 2, base, 2)
    drop('kirpich', 5, raised, 3)
    drop('kirpich', 5, other, 4, .125)
    for (const season of [3, 0, 3]) {
      s.season = season
      run(.1)
      assert.equal(items().find(o => o.s === 3).y, season === 3 ? 0 : .126)
      assert.equal(items().find(o => o.s === 4).y, season !== 3 && reaches ? .126 : .125)
    }
  }
})

test('a rod balanced on its far end loses that support when it shortens, even from a save', () => {
  for (const season of [1, 3]) {
    const { s, lay, items, run } = thrower({ state: { season } })
    lay({ ...rodPile[0], y: .056 })
    lay({ ...rodPile[3], y: 0 })
    if (season === 1) run(.02)
    s.season = 3
    run(.02)
    assert.deepEqual(items().map(o => o.y), [0, 0])
  }
})

test('a stack left on a winter rod floats together when the ice melts, including on reload', () => {
  for (const season of [3, 0]) {
    const { s, lay, items, toss, run } = thrower({ ground: { ...flat, waterAt: () => ({ level: 0 }) }, state: { season } })
    for (const i of [2, 0, 1]) lay({ ...rodPile[i], y: [0, .075, .131][i] })
    if (season === 3) run(.02)
    s.season = 0
    run(.02)
    assert.deepEqual(items().map(o => o.y), [0, 0, 0])
    assert.ok(items().every(o => o.w))
    assert.deepEqual([...toss.solid.ids()], [])
  }
})

test('things on lake ice become reachable to swimmers after a thaw and solid again when it freezes', () => {
  const lake = { ...flat, waterAt: x => x < 1 ? { level: 0, depth: 1 } : null }
  for (const hosting of [true, false]) {
    const { s, lying, lay, toss, run } = thrower({ ground: lake, state: { season: 3 }, hosting })
    const bread = { k: 'kirpich', x: 0, y: 0, z: -.9, s: 41, r: 5 }
    lay(bread)
    lay({ ...bread, x: 2, s: 42 })
    lay({ ...bread, z: -2, y: .65, s: 43 })
    run(.02)
    for (const season of [0, 1, 2, 3, 0]) {
      s.season = season
      s.swimming = season !== 3
      run(.02)
      assert.equal(nearbyThing(lying, s, lake), 1)
      assert.equal(!!lying.get(1).w, s.swimming)
      assert.equal(toss.solid.has(1), !s.swimming)
      assert.ok(toss.solid.has(2) && toss.solid.has(3), 'dry land and the jetty')
      assert.equal(lying.size, 3)
    }
    const saved = thrower({ ground: lake, state: { season: 3 }, hosting })
    saved.lay(lying.get(1))
    saved.run(.02)
    assert.ok(saved.toss.solid.has(1) && !saved.lying.get(1).w)
  }
})

test('a whole stack on melting ice floats in one update, including a winter save opened in spring', () => {
  for (const rise of [.125, loafTop(1)]) for (const season of [3, 0]) {
    const { s, lay, items, toss, run } = thrower({ ground: { ...flat, waterAt: () => ({ level: 0 }) }, state: { season } })
    for (const i of [2, 0, 3, 1]) lay({ k: 'kirpich', x: 0, y: i * rise, z: -.9, s: 95 + i, r: 5 })
    if (season === 3) run(.02)
    s.season = 0
    run(.02)
    assert.deepEqual(items().map(o => o.y), [0, 0, 0, 0])
    assert.ok(items().every(o => o.w))
    assert.deepEqual([...toss.solid.ids()], [])
    const settled = items()
    run(2)
    assert.ok(items().every((o, i) => o === settled[i]), 'no repeated drops')
  }
})

test('things that floated to the same spot stack when the lake freezes again', () => {
  const ground = { ...flat, waterAt: () => ({ level: 0 }) }
  for (const saved of [true, false]) {
    const { s, lay, items, lying, toss, run } = thrower({ ground, state: { season: 3 } })
    for (let i = 0; i < 4; i++) lay({ k: 'kirpich', r: 5, x: 0, y: saved ? 0 : loafTop(i), z: -.9, s: 70 + i, w: +saved })
    run(.02)
    for (const season of [3, 0, 3, 1, 3]) {
      s.season = season
      run(.02)
      const pile = items().sort((a, b) => a.y - b.y)
      assert.deepEqual(pile.map(o => o.s).sort(), [70, 71, 72, 73])
      assert.deepEqual(pile.map(o => o.y), season === 3 ? [0, .133, .266, .399] : [0, 0, 0, 0])
      assert.ok(pile.every(o => !!o.w === (season !== 3)))
      for (const [id, item] of lying) assert.equal(toss.solid.get(id)?.y, item.w ? undefined : item.y)
      run(.1)
      assert.ok(items().every(o => pile.includes(o)), 'no repeated drops')
    }
    lying.delete([...lying].find(([, o]) => !o.y)[0])
    run(.1)
    assert.deepEqual(items().map(o => o.y).sort(), [0, .133, .266])
  }
})

test('when two floating items freeze together only the host moves them, and the next pile stays put', () => {
  const ground = { ...flat, waterAt: () => ({ level: 0 }) }
  for (const hosting of [true, false]) {
    const { s, lay, items, run } = thrower({ state: { season: 1 }, ground, hosting })
    lay({ ...rodPile[0], w: 1 })
    lay({ ...rodPile[1], y: 0, w: 1 })
    lay({ ...rodPile[3], y: 0, w: 1 })
    run(.02)
    s.season = 3
    run(.02)
    const bySeed = items().sort((a, b) => a.s - b.s)
    assert.deepEqual(bySeed.map(o => o.y), [0, hosting ? .075 : 0, 0])
    assert.ok(bySeed.every(o => !o.w))
  }
})

test('a pile saved when full loaves used the last slice height settles in order', () => {
  for (const hosting of [true, false]) {
    const { lay, items, lying, run } = thrower({ hosting })
    for (const i of [2, 0, 3, 1]) lay({ k: 'kirpich', x: 0, y: i * .125, z: -.9, s: 95 + i, r: 5 })
    run(.02)
    lying.delete(2)
    run(1)
    const pile = items().sort((a, b) => a.s - b.s)
    assert.deepEqual(pile.map(o => o.y), hosting ? [0, .133, .266] : [.125, .25, .375])
    assert.deepEqual(pile.map(o => o.r), [5, 5, 5])
  }
})

test('friends picking up several supports in one step leave no gaps in the pile', () => {
  for (const order of [[0, 1, 2, 3, 4], [4, 3, 2, 1, 0], [1, 4, 2, 0, 3]]) {
    for (const take of [[0, 1], [1, 2], [0, 2], [0, 1, 3]]) {
      const { lay, items, lying, toss, run } = thrower()
      for (const i of order) lay({ k: 'kirpich', x: 0, y: loafTop(i), z: -.9, a: 0, s: 70 + i, r: 5 })
      run(.02)
      for (const i of take) lying.delete(order.indexOf(i) + 1)
      run(.02)
      const kept = order.filter(i => !take.includes(i)).sort()
      const pile = () => items().sort((a, b) => a.y - b.y).map(o => [o.s, o.y])
      const expected = kept.map((i, j) => [70 + i, loafTop(j)])
      assert.deepEqual(pile(), expected, JSON.stringify({ order, take }))
      assert.deepEqual([...toss.solid.ids()], [...lying.keys()], 'no old supports for a frame')
      for (const o of items()) {
        const drop = loafTop(o.s - 70) - o.y
        assert.equal(o.legs?.length ?? 0, drop ? 1 : 0)
        assert.equal(o.legs?.[0][1] ?? 0, Math.round(drop * 100) / 100, 'one fall over the full distance')
      }
      run(1)
      assert.deepEqual(pile(), expected)
    }
  }
})

test('taking a sled off a narrow pile drops the overhanging end to the floor or table', () => {
  for (const floor of [0, .8]) for (const together of [false, true]) {
    const { lay, run, lying, items } = thrower()
    const loaf = { k: 'kirpich', x: 0, y: floor, z: -.9, r: 5, s: 1 }
    lay(loaf)
    lay({ ...loaf, y: floor + .133, s: 2 })
    lay({ ...loaf, k: 'sanki', r: 1, y: floor + .266, s: 3 })
    // Only the sled reaches the two loaves at the far end.
    lay({ ...loaf, z: -.56, y: floor + .518, s: 4 })
    lay({ ...loaf, z: -.56, y: floor + .651, s: 5 })
    run(.1)
    if (together) lying.delete(2)
    lying.delete(3)
    run(.1)
    const end = items().filter(o => o.s >= 4).sort((a, b) => a.s - b.s)
    assert.deepEqual(end.map(o => o.y), [floor, floor + .133])
    assert.ok(end.every(o => o.legs.length === 1))
  }
})

test('removing both ends of a stepped pile leaves the middle on its other support', () => {
  const { lay, run, lying, items } = thrower()
  const loaf = { k: 'kirpich', x: 0, y: 0, z: -1.3, r: 5, s: 1 }
  lay(loaf)
  lay({ ...loaf, y: .133, s: 2 })
  lay({ ...loaf, z: -.98, s: 3 })
  lay({ ...loaf, k: 'sanki', r: 1, y: .266, z: -1.12, s: 4 })
  lay({ ...loaf, k: 'sanki', r: 1, y: .518, z: -.69, s: 5 })
  lay({ ...loaf, y: .77, z: -.32, s: 6 })
  run(.1)
  lying.delete(1)
  lying.delete(5)
  run(.1)
  assert.deepEqual(items().sort((a, b) => a.s - b.s).map(o => [o.s, o.y]), [[2, 0], [3, 0], [4, .133], [6, 0]])
})

test('taking the taller of two loaves leaves the sled on the other, a millimetre lower', () => {
  const { lay, run, lying, items } = thrower()
  const loaf = { k: 'kirpich', x: .13, y: 0, z: -.9, r: 5, s: 1 }
  lay(loaf)
  lay({ ...loaf, k: 'borodinsky', x: -.13, s: 2 })
  lay({ ...loaf, k: 'sanki', x: 0, y: .134, r: 1, s: 3 })
  run(.1)
  lying.delete(2)
  run(.1)
  assert.deepEqual(items().map(o => o.y), [0, .133])
})

test('a pickup just as the car moves leaves the rest of the pile on the ground', () => {
  const car = { x: 0, z: -.9, a: 0, y: .5, top: 1.5, low: 0, u: 2.1, v: .85 }
  const { lay, items, lying, run } = thrower({ more: { bases: () => [['car', car]] } })
  for (let i = 0; i < 3; i++) lay({ k: 'kirpich', x: 0, y: 1.5 + loafTop(i), z: -.9, a: 0, s: 80 + i, r: 5 })
  run(.02)
  car.x = 4
  lying.delete(1)
  run(1)
  assert.deepEqual(items().map(o => o.y).sort(), [0, loafTop(1)])
})

test('shoving a crate uphill lifts the whole pile and leaves it on the ground where it slips off', () => {
  const crate = { x: 0, z: -.9, a: 0, y: 0, top: .98, low: 0, u: .65, v: .55, solid: true }
  const ground = { ...flat, stand: () => ({ level: .04 }) }
  const { lay, items, run } = thrower({ ground, more: { bases: () => [['crate1', crate]] } })
  for (let i = 0; i < 3; i++) lay({ k: 'kirpich', x: 0, y: .98 + loafTop(i), z: -.9, a: 0, s: 80 + i, r: 5 })
  const pile = () => items().sort((a, b) => a.s - b.s).map(o => o.y)
  run(.03)
  Object.assign(crate, { x: .2, y: .01, low: .01, top: .99 })
  run(.1)
  assert.deepEqual(pile(), [.99, 1.123, 1.256])
  assert.ok(items().every(o => !o.time))
  Object.assign(crate, { x: 1.3, y: .08, low: .08, top: 1.06 })
  run(1)
  assert.deepEqual(pile(), [.04, .173, .306])
  assert.ok(items().every(o => o.time > 0))
})

test('a pile on a sliding crate gets one correction per brick, even with a stationary last frame', () => {
  const crate = { x: 0, z: -.9, a: 0, y: 0, top: 1, low: 0, u: .65, v: .55, solid: true }
  const { lay, items, lying, run } = thrower({ more: { bases: () => [['crate1', crate]] } })
  for (let i = 0; i < 3; i++) lay({ k: 'kirpich', x: 0, y: 1 + loafTop(i), z: -.9, a: 0, s: 80 + i, r: 5 })
  run(.03)
  for (let i = 1; i <= 5; i++) {
    Object.assign(crate, { sliding: true, x: .04 * i, y: .01 * i, low: .01 * i, top: 1 + .01 * i })
    run(.03)
    assert.deepEqual([...lying.keys()], [1, 2, 3])
    for (const [j, item] of items().entries()) assert.ok(Math.abs(item.y - crate.top - loafTop(j)) < .001)
  }
  crate.sliding = false
  run(.03)
  assert.deepEqual([...lying.keys()], [4, 5, 6])
  assert.deepEqual(items().map(o => o.y), [1.05, 1.183, 1.316])
})

test('a pickup between two downhill steps leaves the top brick on the moving crate', () => {
  const crate = { x: 0, z: -.9, a: 0, y: 0, top: 1, low: 0, u: .65, v: .55, solid: true }
  const { lay, items, lying, run } = thrower({ more: { bases: () => [['crate1', crate]] } })
  for (let i = 0; i < 2; i++) lay({ k: 'kirpich', x: 0, y: 1 + loafTop(i), z: -.9, a: 0, s: 80 + i, r: 5 })
  run(.03)
  Object.assign(crate, { sliding: true, x: .3, y: -.04, low: -.04, top: .96 })
  run(.1)
  lying.delete(1)
  run(.2)
  assert.deepEqual(items().map(o => o.y), [.96])
  Object.assign(crate, { sliding: false, x: .9, y: -.08, low: -.08, top: .92 })
  run(.6)
  assert.deepEqual(items().map(o => o.y), [0])
})

test('a shove must clear the ends of a brick and the wider sled above it', () => {
  const crate = { x: 0, z: -.9, a: 0, y: 0, top: 1, low: 0, u: .65, v: .55, solid: true }
  const { lay, items, run } = thrower({ more: { bases: () => [['crate1', crate]] } })
  lay({ k: 'kirpich', x: 0, y: 1, z: -.9, a: 0, s: 4, r: 1 })
  lay({ k: 'sanki', x: 0, y: 1.125, z: -.9, a: Math.PI / 2, s: 5, r: 1 })
  const pile = () => items().sort((a, b) => a.s - b.s).map(o => o.y)
  run(.03)
  crate.x = .57 // Both centres are now past the edge.
  run(.6)
  assert.deepEqual(pile(), [1, 1.125])
  crate.x = .72 // Only the sled overlaps the crate.
  run(.6)
  assert.deepEqual(pile(), [0, 1])
  crate.x = 1.3
  run(.6)
  assert.deepEqual(pile(), [0, .125])
})

test('taking the only brick still over the rim drops a narrower brick to the ground', () => {
  for (const together of [false, true]) {
    const crate = { x: 0, z: -.9, a: 0, y: 0, top: 1, low: 0, u: .65, v: .55, solid: true }
    const { lay, items, lying, run } = thrower({ more: { bases: () => [['crate1', crate]] } })
    lay({ k: 'kirpich', x: 0, y: 1, z: -.9, a: Math.PI / 2, s: 4, r: 1 })
    lay({ k: 'kirpich', x: 0, y: 1.125, z: -.9, a: 0, s: 5, r: 1 })
    run(.03)
    crate.x = .6
    if (!together) run(.03)
    lying.delete(1)
    run(.6)
    assert.deepEqual(items().map(o => o.y), [0])
  }
})

test('a ball that went through a hoop can fall again when its support is picked up', () => {
  const { lay, lying, items, run } = thrower()
  lay({ k: 'kirpich', x: 0, y: 0, z: -.9, s: 4, r: 5 })
  lay({ k: 'myach', x: 0, y: loafTop(1), z: -.9, s: 5, r: 1, swish: 1,
    legs: [[0, 1, 2, 0, 6, -2, 1], [0, 2.1, 0, 0, -2, 0, .48]] })
  lying.get(2).age = 4
  run(.03)
  lying.delete(1)
  run(.03)
  assert.equal(lying.size, 1)
  const [ball] = items()
  assert.equal(ball.k, 'myach')
  assert.equal(ball.y, 0)
  assert.equal(ball.legs.length, 1)
  assert.ok(!ball.swish)
})

test('only one of a group lets things down, and the town of somebody else leaves them alone', () => {
  const { put, look, items, lying, run } = thrower({ hosting: false })
  look(0, -.9)
  put('kirpich')
  look(items()[0].x, items()[0].z, .1)
  put('kirpich')
  lying.delete(1)
  run(1)
  assert.deepEqual(items().map(i => i.y), [loafTop(1)])
  // The same things under other numbers, as after taking over a walk.
  const other = thrower()
  other.look(0, -.9)
  other.put('kirpich')
  other.look(other.items()[0].x, other.items()[0].z, .1)
  other.put('kirpich')
  const kept = other.items()
  other.lying.clear()
  kept.forEach((item, i) => other.lying.set(70 + i, item))
  other.run(1)
  assert.deepEqual(other.items().map(i => i.y), [0, loafTop(1)])
})

test('a closed door blocks a direct look at a dropped item until it opens', () => {
  let closed = false
  const ground = { ...flat, wallAt: (x, y, z) => closed && Math.abs(z + .45) <= .03 }
  const { look, put, items, toss } = thrower({ ground })
  look(0, -1.2)
  put('kirpich')
  const [item] = items()
  look(item.x, item.z, .05)
  assert.equal(toss.aimed(), 1)
  closed = true
  assert.equal(toss.aimed(), undefined)
  closed = false
  assert.equal(toss.aimed(), 1)
})

test('only an unobstructed measured shelf lets a player aim past the walking clearance', () => {
  let face, sameAisle = true
  const ground = { ...flat, wallAt: () => true, shelfReach: () => sameAisle }
  const { lay, look, toss, run } = thrower({ ground, more: { rooms: { touch: () => face, ready: true } } })
  lay({ k: 'kirpich', x: 0, y: 1, z: -.9, s: 4, r: 5 })
  run(.03)
  look(0, -.9, 1.06)
  assert.equal(toss.aimed(), undefined, 'not measured yet')
  face = null
  assert.equal(toss.aimed(), 1)
  face = { distance: .5 }
  assert.equal(toss.aimed(), undefined, 'behind the shelf back')
  face = null
  sameAisle = false
  assert.equal(toss.aimed(), undefined, 'a partition is still in the way')
})

test('the eyes pick from a pile, and a friend sees nothing of it as a throw', () => {
  const { put, look, items, toss, run, s } = thrower()
  look(0, -.9)
  put('kirpich')
  const [first] = items()
  for (let i = 1; i < 4; i++) { look(first.x, first.z, loafTop(i) - .03); put('kirpich') }
  for (let i = 0; i < 4; i++) {
    look(first.x, first.z + .06, loafTop(i) + .05)
    assert.equal(toss.aimed(), i + 1)
  }
  look(first.x + 1, first.z)
  assert.equal(toss.aimed(), undefined)
})

// ---- Whoever walks there ----
function walk(items = [], { state = {}, ceiling, more = {} } = {}) {
  const solid = solidThings(), s = { mode: 'walk', x: 0, z: 0, yaw: 0, pitch: 0, season: 1, stairStep: 0, ...state }
  const player = walker({ buildings: [], lakes: [], roads: [] }, s, true, () => 0, () => 0, [], ceiling && { height: () => -Infinity, lid: (x, z, y) => y < ceiling ? ceiling : Infinity }, {
    movable: movables({ s, lying: () => solid, heavy: () => {}, fort: () => {}, snowmen: () => more.snowmen }) })
  let id = 0
  const lay = ({ k, x = 0, y = 0, z = 0, a = 0, ...rest }) => { solid.add(++id, { ...solid.box(k, { x, y, z, a }), of: { age: 1, time: 0, ...rest } }); return id }
  items.forEach(lay)
  const go = (time, back = 0, right = 0, run = false, crouch = false) => { for (let t = 0; t < time - 1e-9; t += 1 / 60) player.step(1 / 60, right, back, run, undefined, crouch) }
  return { s, player, solid, lay, go, feet: () => player.surface(s.x, s.z) + s.jump }
}
const tower = (n, at = {}) => Array.from({ length: n }, (_, i) => ({ k: 'kirpich', y: .125 * i, ...at }))

test('only changes around the feet wake a walker at rest, including across square boundaries', () => {
  const { player, lay, solid, feet, go } = walk([], { state: { x: -.02, z: 1.52 } })
  const step = () => player.step(1 / 60, 0, 0, false)
  go(.5)
  assert.equal(step(), false)
  const far = lay({ k: 'kirpich', x: 40 })
  assert.equal(step(), false, 'a brick dropped in another street')
  const base = lay({ k: 'kirpich', x: .01, z: 1.49 })
  assert.equal(step(), true)
  go(.5)
  assert.equal(feet(), .125)
  solid.remove(far)
  assert.equal(step(), false, 'a distant pickup while standing on a brick')
  const top = lay({ k: 'kirpich', x: .01, z: 1.49, y: .125 })
  go(.5)
  assert.equal(feet(), .25)
  solid.remove(top)
  go(.5)
  assert.equal(feet(), .125)
  solid.remove(base)
  go(.5)
  assert.equal(feet(), 0)
  assert.equal(step(), false)
})

test('a landing or a missed catch under still feet changes their support', () => {
  const { player, lay, solid, feet, go } = walk([], { state: { x: -.02, z: 1.52 } })
  const atRest = () => !player.step(1 / 60, 0, 0, false)
  const id = lay({ k: 'kirpich', x: .01, z: 1.49, age: 0, time: .5 })
  const item = solid.get(id).of
  go(.5)
  assert.equal(feet(), 0)
  assert.ok(atRest())
  item.age = .5
  go(.5)
  assert.equal(feet(), .125, 'landed across the corner of the square')
  item.lift = .025
  go(.5)
  assert.ok(Math.abs(feet() - .15) < .001, 'settled onto the floor')
  item.asked = item.age
  go(.5)
  assert.equal(feet(), 0, 'waiting for a catch')
  item.age += 2
  go(.5)
  assert.ok(Math.abs(feet() - .15) < .001, 'catch timed out')
  assert.ok(atRest())
  item.asked = item.age
  go(.5)
  assert.equal(feet(), 0)
  delete item.asked
  go(.5)
  assert.ok(Math.abs(feet() - .15) < .001, 'catch refused')
  assert.ok(atRest())
})

test('a paused or very short frame cannot hide a pickup from crouching feet', () => {
  for (const dt of [0, .0005]) {
    const { player, lay, solid, feet, go } = walk()
    const rest = () => go(.5, 0, 0, false, true)
    const short = () => player.step(dt, 0, 0, false, undefined, true)
    const id = lay({ k: 'kirpich' })
    rest()
    assert.equal(feet(), .125)
    solid.remove(id)
    short()
    rest()
    assert.equal(feet(), 0, 'pickup after ' + dt)
    lay({ k: 'kirpich' })
    short()
    rest()
    assert.equal(feet(), .125, 'new support after ' + dt)
  }
})

test('feet go up on low things and down again', () => {
  const { s, go, feet } = walk([{ k: 'sanki', z: -1, a: Math.PI / 2 }])
  let high = 0
  for (let i = 0; i < 90; i++) { go(1 / 60, -1); high = Math.max(high, feet()) }
  assert.ok(Math.abs(high - .252) < .001, String(high))
  assert.ok(s.z < -1.7, String(s.z))
  assert.equal(feet(), 0)
})

test('one can stand on a thing, and comes down when it is taken away', () => {
  const { s, go, feet, solid } = walk([{ k: 'sanki', z: -.6, a: Math.PI / 2 }])
  while (s.z > -.6) go(1 / 60, -1)
  go(.5)
  assert.ok(Math.abs(feet() - .252) < .001, String(feet()))
  solid.remove(1)
  go(.5)
  assert.equal(feet(), 0)
  assert.equal(s.jump, 0)
})

test('a pile higher than a step stops whoever walks into it, and they go round it', () => {
  const { s, go, feet } = walk(tower(5, { z: -1 }))
  let near = Infinity
  for (let i = 0; i < 240; i++) {
    go(1 / 60, -1)
    near = Math.min(near, Math.hypot(s.x, s.z + 1))
    assert.equal(feet(), 0)
  }
  assert.ok(near > .2 && near < .4, String(near))
  assert.ok(s.z < -2, `past it: ${s.z}`)
})

test('from a low pile one steps to a higher one, and a jump gets up on a high one', () => {
  const stairs = walk([1, 2, 3, 4, 5, 6].flatMap(n => tower(2 * n, { z: -.5 - .3 * n })))
  let high = 0
  for (let i = 0; i < 200; i++) { stairs.go(1 / 60, -1); high = Math.max(high, stairs.feet()) }
  assert.ok(Math.abs(high - 1.5) < .01, `up the stairs ${high}`)
  const { s, go, feet, player } = walk([-.3, -.15, 0, .15, .3].flatMap(x => [0, .13].flatMap(z => tower(9, { x, z: -1 - z }))))
  go(1, -1)
  assert.ok(s.z > -.8, 'stands before it')
  player.jump()
  for (let i = 0; i < 60 && !(s.z < -1); i++) go(1 / 60, -1)
  go(1)
  assert.ok(Math.abs(feet() - 1.125) < .001, `on top ${feet()}`)
  assert.equal(s.jump, 0)
})

test('nobody gets stuck in what is piled up around their feet, or bumps their head from a pile', () => {
  const { s, go } = walk(tower(8))
  go(1, -1)
  assert.ok(Math.hypot(s.x, s.z) > 1, `${s.x} ${s.z}`)
  // Under a ceiling of 2.1 m nobody steps on to something 25 cm high, but goes past it.
  const low = walk([{ k: 'sanki', z: -1, a: Math.PI / 2 }], { ceiling: 2.1 })
  low.go(2, -1)
  assert.equal(low.feet(), 0)
  assert.ok(low.s.z > -.9)
})

test('what is still in the air carries nobody and stops nobody', () => {
  const { s, go, feet } = walk(tower(8, { z: -1, age: 0, time: 2 }))
  go(1, -1)
  assert.ok(s.z < -2)
  assert.equal(feet(), 0)
})

test('with things all around the feet there is still a place for one more', () => {
  const { player, lay } = walk()
  for (let i = 0; i < 8; i++) lay({ k: 'kirpich', x: .3 * Math.sin(i * Math.PI / 4), z: .3 * Math.cos(i * Math.PI / 4), a: i })
  assert.ok(player.dropPoint())
})
