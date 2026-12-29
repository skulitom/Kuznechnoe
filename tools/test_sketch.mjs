import test from 'node:test'
import assert from 'node:assert/strict'
import { apart, bends, grain, long, longest, mergeSketch, most, newMark, readRun, sketchBook, tracer, writeRun } from '../src/sketchPlan.js'

test('the same line name in two saved windows stays separate even through erase and undo', () => {
  const a = writeRun([10, 12]), b = writeRun([6, 7])
  const blank = { mark: 'here', lines: [], rubbed: [] }
  const first = { ...blank, lines: [['here123', a]] }
  const second = { ...blank, lines: [['here123', b]] }
  const aliases = new Map()
  const both = mergeSketch(blank, second, first, aliases)
  assert.deepEqual(both.lines.map(([, run]) => run), [a, b])
  const id = both.lines[1][0]
  assert.notEqual(id, 'here123')
  const erased = { ...blank, rubbed: ['here1231'] }
  const one = mergeSketch(second, erased, both, aliases)
  assert.deepEqual(one.lines, first.lines)
  assert.deepEqual(one.rubbed, [id + '1'])
  const restored = { ...blank, lines: [['here123', b, 2]] }
  const again = mergeSketch(erased, restored, one, aliases)
  assert.deepEqual(again.lines, [['here123', a], [id, b, 2]])
  assert.deepEqual(mergeSketch(second, erased, again, aliases), again)
})

test('a merged map refuses overflow and respects erasures beyond the last 300', () => {
  const a = writeRun([10, 12]), blank = { mark: 'here', lines: [], rubbed: [] }
  const full = { ...blank, lines: Array.from({ length: most.lines }, (_, i) => ['here' + String(i).padStart(3, '0'), a]) }
  const extra = { ...blank, lines: [['hereabc', a]] }
  const aliases = new Map()
  assert.equal(mergeSketch(blank, extra, full, aliases), null)
  const wiped = { ...blank, rubbed: full.lines.slice(-300).map(([id]) => id + '1') }
  const edited = { ...full, lines: [...full.lines.slice(0, -1), ...extra.lines] }
  assert.deepEqual(mergeSketch(full, wiped, edited, aliases).lines, extra.lines)
  assert.deepEqual(mergeSketch(full, edited, wiped, aliases).lines, extra.lines)
})

// The same numbers in every run.
function dice(seed) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
const picture = book => Object.fromEntries([...book.lines.values()].map(({ id, points }) => [id, book.number(id) + ':' + points.join()]).sort(([a], [b]) => a < b ? -1 : 1))
// Drawn long ago, unless a time is given.
function draw(book, points, now = -1e9) {
  const [[x, z], ...rest] = points, id = book.begin(x, z, now)
  for (const p of rest) book.extend(id, ...p, now)
  return id
}

test('a run of points comes back as it was, at any place on the map', () => {
  const chance = dice(1)
  for (let round = 0; round < 300; round++) {
    const points = [Math.floor((chance() - .5) * 40000), Math.floor((chance() - .5) * 40000)]
    for (let i = 0; i < round % 90; i++) points.push(...[-2, -1].map(at => Math.max(-24000, Math.min(24000, points.at(at) + Math.floor((chance() - .5) * 4094)))))
    // Those two were counted from one another, so put them right.
    for (let i = 2; i < points.length; i++) points[i] = Math.max(points[i - 2] - 2047, Math.min(points[i - 2] + 2047, points[i]))
    assert.deepEqual(readRun(writeRun(points)), points)
    const from = Math.floor(chance() * points.length / 2)
    assert.deepEqual(readRun(writeRun(points, from)), points.slice(2 * from))
  }
})

test('nothing else is taken for a run', () => {
  for (const text of [undefined, '', 'abc', 'abcdefg', 'abcdefgh', 'abc def ghi', 'абвгде', '______', '000000', 'W00W00' + '__'.repeat(400), {}, 7]) assert.equal(readRun(text), undefined, String(text).slice(0, 20))
  assert.deepEqual(readRun('W00W00'), [0, 0])
})

test('a hand that moves straight leaves few points, and a bend stays where it is', () => {
  const kept = [], pen = tracer((x, z) => kept.push([x, z]), 1)
  for (let x = 0; x <= 200; x++) pen.move(x, .4 * Math.sin(x))
  for (let z = 1; z <= 200; z++) pen.move(200, z)
  pen.rest()
  assert.ok(kept.length <= 6, kept.length + ' points')
  assert.ok(kept.some(([x, z]) => Math.hypot(x - 200, z) < 3), JSON.stringify(kept))
  assert.deepEqual(kept.at(-1), [200, 200])
  // A circle stays one: nothing the hand did is further from the line than it may be.
  const round = [], circle = tracer((x, z) => round.push([x, z]), .5), path = Array.from({ length: 721 }, (_, i) => [60 * Math.cos(i * Math.PI / 360), 60 * Math.sin(i * Math.PI / 360)])
  for (const p of path) circle.move(...p)
  circle.rest()
  assert.ok(round.length < 60)
  for (const [x, z] of path) assert.ok(round.some((p, i) => i && apart(x, z, ...round[i - 1], ...p) < 1.05))
  // A hand that rests adds nothing more.
  const before = round.length
  for (let i = 0; i < 50; i++) {
    circle.move(60.1, .1)
    circle.rest()
  }
  assert.ok(round.length <= before + 1)
})

test('a pen that rests for long does not take more and more time', () => {
  const kept = [], pen = tracer((x, z) => kept.push([x, z]), 1), chance = dice(3)
  for (let x = 0; x <= 50; x++) pen.move(x, 0)
  const before = performance.now()
  for (let i = 0; i < 15000; i++) pen.move(50 + .3 * chance(), .3 * chance())
  const took = performance.now() - before
  assert.ok(took < 700, Math.round(took) + ' ms')
  // And then it goes on, round a bend and straight ahead for a long way.
  for (let z = 1; z <= 900; z++) pen.move(50, z)
  pen.rest()
  assert.ok(kept.length <= 6 && kept.some(([x, z]) => Math.hypot(x - 50, z) < 1.5), JSON.stringify(kept))
  assert.deepEqual(kept.at(-1), [50, 900])
})

test('a curve runs through all of its points, and a sharp corner stays sharp', () => {
  // A circle of twelve points: the middle of each part is nearly as far out as its ends.
  const ring = Array.from({ length: 26 }, (_, i) => Math.round(400 * (i % 2 ? Math.sin : Math.cos)((i >> 1) * Math.PI / 6)))
  const parts = bends(ring)
  assert.equal(parts.length, 12)
  let [x, z] = ring
  for (const [i, [a, b, c, d, X, Z]] of parts.entries()) {
    assert.deepEqual([X, Z], ring.slice(2 * i + 2, 2 * i + 4))
    const middle = Math.hypot((x + 3 * a + 3 * c + X) / 8, (z + 3 * b + 3 * d + Z) / 8)
    assert.ok(middle > (i && i < 11 ? 392 : 385) && middle < 404, 'part ' + i + ': ' + middle)
    ;[x, z] = [X, Z]
  }
  // A cross and a check mark have corners. The straight parts beside them stay straight.
  for (const [a, b, c, d, X, Z] of bends([0, 0, 100, 0, 100, 100, 0, 40])) assert.ok([a, b, c, d, X, Z].every(Number.isFinite))
  assert.deepEqual(bends([0, 0, 90, 0, 90, 90]).map(part => part.map(Math.round)), [[30, 0, 60, 0, 90, 0], [90, 30, 90, 60, 90, 90]])
  // One point, none, or the same one twice.
  assert.deepEqual([bends([5, 5]), bends([])], [[], []])
  assert.ok(bends([5, 5, 5, 5]).flat().every(v => v === 5))
})

test('a line is a quarter of a metre fine, and a leap across the map stays one line', () => {
  const book = sketchBook(), id = draw(book, [[0, 0], [10.13, -4.9], [2300, 1900]]), { points, box } = book.lines.get(id)
  assert.deepEqual(points.slice(0, 4), [0, 0, 41, -20])
  assert.deepEqual(points.slice(-2), [9200, 7600])
  assert.deepEqual(readRun(writeRun(points)), points)
  assert.deepEqual(box, [0, -20, 9200, 7600])
  assert.ok(Math.abs(long(book.lines.get(id)) - Math.hypot(10.25, 5) - Math.hypot(2289.75, 1905)) < 1)
  // Nobody draws outside the paper.
  draw(book, [[0, 0], [1e9, -1e9]])
  for (const { points } of book.lines.values()) assert.ok(points.every(v => Math.abs(v) <= 6000 * grain))
})

test('the rubber finds what it touches, also between two points and on a quick move', () => {
  const book = sketchBook(), wall = draw(book, [[0, 0], [100, 0]]), dot = draw(book, [[50, 30]])
  assert.deepEqual(book.near(50, 1.5, 2), [wall])
  assert.deepEqual(book.near(50, 3, 2), [])
  assert.deepEqual(book.near(50, 29, 2), [dot])
  assert.deepEqual(book.near(20, -40, 2, 20, 40), [wall], 'the hand jumped across it between two frames')
  assert.deepEqual(book.near(50, -10, 2, 50, 60).sort(), [wall, dot].sort())
  assert.deepEqual(book.near(120, 0, 2), [])
})

test('the map has an end, and rubbing out makes room again', () => {
  const book = sketchBook()
  let last
  for (let i = 0; i < most.lines; i++) assert.ok(last = book.begin(i, 0))
  assert.ok(book.full)
  assert.equal(book.begin(0, 0), undefined)
  assert.ok(book.rub(last))
  assert.ok(book.begin(0, 0))
  const thick = sketchBook(), id = thick.begin(0, 0)
  let room = 0
  while (thick.extend(id, ++room % 2, room)) assert.ok(room <= most.points)
  assert.ok(room >= most.points - 1)
})

test('a jump across the map spends only the points still free at the end of the page', () => {
  const book = sketchBook(), id = book.begin(-6000, 0)
  for (let i = 1; i < most.points - 1; i++) assert.ok(book.extend(id, -6000, i % 2))
  assert.ok(!book.extend(id, 6000, 0))
  const line = book.lines.get(id)
  assert.equal(line.points.length, most.points * 2)
  assert.ok(book.full)
  assert.deepEqual(sketchBook(book.mineToKeep).lines.get(id).points, line.points)
  assert.ok(book.rub(id))
  assert.ok(book.begin(0, 0))
})

// A walk in the way walkParty.js runs one: a star with the host in the middle, links that keep the
// order, and a tick every 40 ms.
class Walk {
  constructor(chance) {
    Object.assign(this, { chance, now: 0, people: [], host: null, biggest: 0, sent: 0 })
  }
  add(book = sketchBook()) {
    const number = [0, 1, 2, 3].find(n => !this.people.some(p => p.number === n)), one = { book, number, wires: new Map() }
    this.people.push(one)
    if (this.host) this.join(one)
    else this.lead(one)
    return one
  }
  lead(one) {
    this.host = one
    one.book.own = one.number
    one.book.alone()
    for (const p of this.people) p.wires.clear()
    for (const p of this.people) if (p !== one) this.join(p)
  }
  join(guest) {
    guest.book.own = guest.number
    const near = { to: this.host, wire: [], key: {} }, far = { to: guest, wire: [], key: {} }
    guest.wires.set(this.host, near)
    this.host.wires.set(guest, far)
  }
  leave(one) {
    this.people = this.people.filter(p => p !== one)
    if (this.host !== one) {
      this.host.wires.delete(one)
      one.wires.clear()
      this.host.book.left(one.number)
    }
  }
  tick(ms = 40) {
    this.now += ms
    for (const one of this.people) for (const [other, { wire, key }] of one.wires) {
      const guest = one !== this.host, text = one.book.next(key, guest, this.now)
      if (text !== undefined) {
        this.sent++
        this.biggest = Math.max(this.biggest, text.length)
        wire.push({ text, at: this.now + 20 + 200 * this.chance() })
      }
      const back = other.wires.get(one)
      while (wire.length && wire[0].at <= this.now && back) {
        const { text } = wire.shift()
        one.news = other.book.receive(text, back.key, other !== this.host, one.number, this.now)
      }
    }
  }
  settle(ticks = 400) {
    for (let i = 0; i < ticks; i++) this.tick()
  }
  same(why) {
    const [first, ...others] = this.people.map(({ book }) => picture(book))
    for (const other of others) assert.deepEqual(other, first, why)
  }
}

test('friends see a line while it is being drawn, each in their own colour', () => {
  const walk = new Walk(dice(3)), host = walk.add(), guest = walk.add(), third = walk.add()
  walk.settle(20)
  const id = guest.book.begin(10, 10, walk.now)
  let seen = 0
  for (let i = 1; i <= 50; i++) {
    guest.book.extend(id, 10 + i, 10 + i % 7, walk.now)
    walk.tick()
    seen = Math.max(seen, i - ((third.book.lines.get(id)?.points.length ?? 0) / 2))
  }
  assert.ok(seen < 25, 'the third was ' + seen + ' points behind at the worst')
  walk.settle(20)
  walk.same()
  assert.equal(third.book.number(id), 1)
  assert.equal(host.book.number(draw(host.book, [[0, 0]])), 0)
  assert.equal(third.book.mine(id), false)
  assert.equal(guest.book.mine(id), true)
  assert.ok(third.book.lines.get(id).shown < Infinity, 'it grows on the friend’s screen')
  assert.ok(guest.book.lines.get(id).shown === Infinity)
})

test('whoever comes late gets everything, and brings what they have drawn before', () => {
  const walk = new Walk(dice(4)), host = walk.add(), before = sketchBook()
  for (let i = 0; i < 60; i++) draw(host.book, [[i, 0], [i, 30], [i + 5, 30]])
  for (let i = 0; i < 25; i++) draw(before, Array.from({ length: 150 }, (_, k) => [i + k, i - k % 9]))
  const guest = walk.add(before)
  walk.settle(200)
  walk.same()
  assert.equal(host.book.lines.size, 85)
  assert.equal(Object.values(picture(host.book)).filter(text => text.startsWith('1:')).length, 25)
  assert.ok(walk.biggest <= longest)
  // Nothing of that counts as drawing just now.
  assert.equal(walk.sent < 120, true, walk.sent + ' messages')
  assert.ok([...guest.book.lines.values()].every(line => line.shown === Infinity))
  // And then it is quiet.
  const quiet = walk.sent
  walk.settle(100)
  assert.equal(walk.sent, quiet)
})

test('lines of friends stay while they are there, and can be rubbed out once they have left', () => {
  const walk = new Walk(dice(5)), host = walk.add(), guest = walk.add(), third = walk.add()
  const line = draw(guest.book, [[0, 0], [5, 5]]), other = draw(host.book, [[9, 9]])
  walk.settle(50)
  assert.equal(third.book.free(line), false)
  assert.equal(third.book.rub(line), undefined)
  assert.equal(third.book.rub(other), undefined)
  // The connection breaks for a moment, and just then a friend's rubber crosses the line.
  walk.leave(guest)
  walk.settle(20)
  assert.ok(third.book.rub(line))
  walk.people.push(guest)
  walk.join(guest)
  walk.settle(50)
  walk.same()
  assert.ok(guest.book.lines.has(line) && third.book.lines.has(line), 'whoever comes back has all their lines')
  walk.leave(guest)
  walk.settle(50)
  assert.equal(third.book.free(line), true)
  const rubbed = third.book.rub(line)
  walk.settle(50)
  assert.equal(host.book.lines.has(line), false)
  // And back again, if it was a mistake.
  assert.ok(third.book.putBack(rubbed))
  walk.settle(50)
  assert.ok(host.book.lines.has(line))
  walk.same()
})

test('repeatedly undoing an erasure never makes the line permanent, even across a change of host', () => {
  const walk = new Walk(dice(17)), host = walk.add(), guest = walk.add()
  const { book } = guest
  draw(book, [[4, 8], [12, 16]])
  walk.settle(30)
  for (let i = 0; i < 75; i++) {
    const id = book.lines.keys().next().value
    const line = book.rub(id)
    assert.ok(line, 'erasure ' + (i + 1))
    if (i % 2) walk.settle(20)
    assert.ok(book.putBack(line))
    walk.settle(30)
    if (i === 32) walk.add()
    if (i === 60) walk.lead(guest)
    walk.settle(30)
    walk.same()
    assert.equal(book.lines.size, 1)
    assert.equal(book.mineToKeep.lines.length, 1)
  }
  const id = book.lines.keys().next().value
  assert.ok(!host.book.rub(id))
  assert.ok(book.rub(id))
  walk.settle(40)
  walk.same()
  assert.equal(sketchBook(book.mineToKeep).lines.size, 0)
})

test('a returning artist keeps a line even after a friend reaches its final erasure', () => {
  for (const byHost of [true, false]) for (const wait of [0, 60]) for (const before of [0, 31]) for (const undo of [true, false]) {
    const walk = new Walk(dice(82)), host = walk.add(), artist = walk.add(), third = walk.add()
    const line = draw(artist.book, [[0, 0], [5, 5]])
    const revise = book => assert.equal(book.putBack(book.rub(line)), line)
    for (let i = 0; i < before; i++) revise(artist.book)
    walk.settle(50)
    walk.leave(artist)
    walk.settle(50)
    const other = byHost ? host : third
    for (let i = before; i < 31; i++) revise(other.book)
    const erased = other.book.rub(line)
    assert.ok(erased)
    if (undo) assert.notEqual(other.book.putBack(erased), line)
    walk.settle(wait)
    walk.people.push(artist)
    walk.join(artist)
    walk.settle(100)
    walk.same()
    assert.equal(artist.book.lines.size, 1)
    assert.deepEqual(artist.book.lines.get(line)?.points, [0, 0, 20, 20])
    assert.ok(artist.book.rub(line))
    walk.settle(50)
    walk.same()
    assert.equal(host.book.lines.size, 0)
  }
})

test('undo by a friend cannot bring back what the artist erased while away', () => {
  // The third person's undo may reach the host after the artist has returned.
  const walk = new Walk(dice(133)), host = walk.add(), artist = walk.add(), third = walk.add()
  const lines = [0, 1].map(i => draw(artist.book, [[i, 0], [i, 100]]))
  walk.settle(200)
  walk.leave(artist)
  walk.settle(40)
  for (const id of lines) {
    assert.ok(artist.book.rub(id))
    assert.ok(third.book.putBack(third.book.rub(id)))
  }
  walk.add(sketchBook(artist.book.mineToKeep))
  walk.settle(100)
  walk.same()
  assert.equal(host.book.lines.size, 0)
})

test('a line rubbed out while the connection was gone does not come back', () => {
  const walk = new Walk(dice(6)), host = walk.add(), guest = walk.add()
  const mine = draw(guest.book, [[0, 0], [5, 5]]), kept = draw(guest.book, [[7, 7]]), his = draw(host.book, [[3, 3]])
  walk.settle(50)
  walk.leave(guest)
  guest.book.rub(mine)
  host.book.rub(his)
  walk.people.push(guest)
  walk.join(guest)
  walk.settle(50)
  walk.same()
  assert.deepEqual(Object.keys(picture(host.book)), [kept])
})

test('what I have rubbed out alone at home is gone from the friends’ maps when we meet again', () => {
  const walk = new Walk(dice(12)), host = walk.add(), guest = walk.add()
  const lines = Array.from({ length: 301 }, (_, i) => draw(guest.book, [[i, 0], [5, 5]])), kept = draw(guest.book, [[7, 7]])
  walk.settle(100)
  assert.equal(host.book.lines.size, 302)
  walk.leave(guest)
  const home = sketchBook(JSON.parse(JSON.stringify(guest.book.mineToKeep)))
  for (const id of lines) home.rub(id)
  assert.equal(home.mineToKeep.rubbed.length, 300, 'one erasure is already forgotten')
  walk.add(sketchBook(JSON.parse(JSON.stringify(home.mineToKeep))))
  walk.settle(100)
  walk.same()
  assert.deepEqual(Object.keys(picture(host.book)), [kept])
})

test('whoever comes back under another number takes their lines along', () => {
  const walk = new Walk(dice(7)), host = walk.add(), anna = walk.add()
  const line = draw(anna.book, [[0, 0], [5, 5]])
  walk.settle(50)
  walk.leave(anna)
  const boris = walk.add(), his = draw(boris.book, [[1, 1]])
  walk.settle(50)
  assert.equal(boris.number, 1)
  assert.equal(host.book.number(line), 1)
  assert.equal(boris.book.mine(line), false)
  anna.number = 2
  walk.people.push(anna)
  walk.join(anna)
  walk.settle(50)
  walk.same()
  assert.equal(boris.book.number(line), 2)
  assert.equal(host.book.number(his), 1)
  assert.equal(boris.book.free(line), false)
})

test('two windows of one browser do not take each other’s lines for their own', () => {
  const before = sketchBook()
  for (let i = 0; i < 5; i++) draw(before, [[i, 0], [i, 9]])
  const kept = JSON.parse(JSON.stringify(before.mineToKeep)), walk = new Walk(dice(8)), one = walk.add(sketchBook(kept)), two = walk.add(sketchBook(kept)), early = draw(two.book, [[4, 4]])
  walk.settle(50)
  walk.same()
  assert.equal(two.book.lines.size, 6)
  assert.ok(!two.book.lines.has(early))
  const [own, ...more] = [...two.book.lines.keys()].filter(two.book.mine)
  assert.equal(more.length, 0)
  assert.deepEqual(two.book.lines.get(own).points, [16, 16], 'what the second window has drawn stays its own')
  assert.ok([...two.book.lines.keys()].every(id => id === own || two.book.number(id) === 0))
  assert.equal(two.book.mineToKeep, null, 'the first window keeps them')
  const id = draw(two.book, [[1, 1]]), other = draw(one.book, [[2, 2]])
  walk.settle(50)
  walk.same()
  assert.notEqual(id, other)
  assert.equal(one.book.number(id), 1)
})

test('what is kept for the next visit and for a refresh comes back as it was', () => {
  const walk = new Walk(dice(9)), host = walk.add(), guest = walk.add()
  for (let i = 0; i < 9; i++) draw(i % 2 ? host.book : guest.book, [[i, i], [2 * i, 40], [300 * i, 40]])
  walk.settle(50)
  const mine = JSON.parse(JSON.stringify(guest.book.mineToKeep)), others = JSON.parse(JSON.stringify(guest.book.othersToKeep))
  const again = sketchBook(mine)
  assert.equal(again.lines.size, 5)
  assert.ok([...again.lines.keys()].every(again.mine))
  again.own = 1
  again.bringBack(others)
  assert.deepEqual(picture(again), picture(guest.book))
  // A new line never gets the name of an old one.
  assert.ok(!guest.book.lines.has(again.begin(0, 0)))
  // Another walk starts with my own.
  again.renew()
  assert.ok([...again.lines.keys()].every(again.mine) && again.lines.size === 6)
  // Whatever else is found there does no harm.
  for (const junk of [null, 7, 'x', [], { mark: 5, lines: 'no', rubbed: 3 }, { mark: 'ab', lines: [null, [], ['x', 'y'], [mine.lines[0][0], '!!!']] }, { mark: 'abcd', lines: [[1, 2]], rubbed: [null, 'abcd0001', 'abcd000', 'efgh0001'] }]) {
    const book = sketchBook(junk)
    book.bringBack(junk)
    assert.equal(book.lines.size, 0)
    assert.match(book.mark, /^[\w-]{4}$/)
    assert.ok(book.begin(1, 1))
  }
})

test('a damaged map entry never blocks the next saved line or makes a new drawing disappear', () => {
  const dot = writeRun([0, 0])
  const broken = { toString: null }
  for (const mark of [1234, ['Anna'], broken]) {
    const book = sketchBook({ mark })
    const id = book.begin(8, 5)
    assert.ok(book.mine(id))
    assert.ok(sketchBook(book.mineToKeep).lines.has(id))
  }
  const book = sketchBook({ mark: 'Anna', lines: [
    [1234567, dot], [['Anna000'], dot], [broken, dot],
    ['Anna001', dot, '2'], ['Anna002', dot, broken],
    ['Anna003', dot + 'W0W0'.repeat(60000)], ['Anna004', dot, 2],
  ], rubbed: [broken, 'Anna0051'] })
  book.bringBack({ numbers: [broken, 'Vera2'], lines: [['Vera111', dot]] })
  assert.deepEqual([...book.lines.keys()], ['Anna001', 'Anna002', 'Anna004', 'Vera111'])
  assert.equal(book.number('Vera111'), 2)
  assert.deepEqual(book.mineToKeep.lines, [['Anna001', dot], ['Anna002', dot], ['Anna004', dot, 2]])
  assert.deepEqual(book.mineToKeep.rubbed, ['Anna0051'])
})

test('what was rubbed out in the moment before a refresh stays away', () => {
  const walk = new Walk(dice(19)), host = walk.add(), guest = walk.add(), third = walk.add()
  const theirs = draw(guest.book, [[0, 0], [5, 5]]), mine = draw(host.book, [[9, 9], [20, 9]])
  walk.settle(50)
  walk.leave(guest)
  walk.settle(20)
  // The friend who is still there has not heard of it.
  for (const line of [theirs, mine]) assert.ok(host.book.rub(line))
  const { mineToKeep, othersToKeep } = JSON.parse(JSON.stringify({ mineToKeep: host.book.mineToKeep, othersToKeep: host.book.othersToKeep }))
  host.book = sketchBook(mineToKeep)
  host.book.bringBack(othersToKeep)
  walk.lead(host)
  walk.settle(50)
  walk.same()
  assert.equal(third.book.lines.size, 0)
})

test('nobody can draw or rub out in the name of somebody else, or flood the map', () => {
  const host = sketchBook(), friend = {}, rogue = {}
  host.own = 0
  const line = draw(host, [[0, 0], [9, 9]])
  host.receive('=1Anna', friend, false, 1)
  host.receive('+Anna00000.' + writeRun([0, 0, 4, 4]), friend, false, 1)
  host.receive('=2Olga', rogue, false, 2)
  const before = picture(host)
  // An own mark that is taken, other people's lines, nonsense, and a line that begins in the middle.
  for (const text of ['=2Anna', '=2' + host.mark, '-' + line + '1', '-' + line + '9', '-Anna0001', '-Anna000_', '+Anna00002.' + writeRun([50, 50]), '+' + line + '02.' + writeRun([50, 50]), '+' + line + '40.' + writeRun([50, 50]), '+Anna00100.' + writeRun([1, 1]),
    '+Olga00105.' + writeRun([1, 1]), '+Olga00110.' + writeRun([1, 1]), '+Olga00100.______', '+Olga00100.' + 'x'.repeat(9), '=7Olga', '~2Anna', '=2Olgaaa', '+', '-', 'x' + line, 'xAnna000', '!', '. . .', '  ', 'constructor', '+Olga00100.W00W00zz',
    '=2Olga -Anna0001 ' + '-' + line + 'z']) host.receive(text, rogue, false, 2)
  assert.deepEqual(picture(host), before)
  assert.equal(host.number('Olga000'), 2)
  // The host tells them what is really there.
  const told = []
  for (let text; (text = host.next(rogue, false, 1e15 + 1000 * told.length)) !== undefined;) told.push(text)
  assert.ok(told.join(' ').includes(':' + line) && told.join(' ').includes(':Anna000'), told.join('\n'))
  // Somebody who has not said who they are cannot draw, and gets nothing.
  assert.equal(host.next({}, false), undefined)
  host.receive('+Oleg00000.' + writeRun([0, 0]), {}, false, 3)
  assert.deepEqual(picture(host), before)
  // One person fills their share and no more.
  let n = 0
  const name = i => 'Olga' + '0'.repeat(3 - i.toString(36).length) + i.toString(36), run = writeRun(Array.from({ length: 200 }, (_, i) => i % 7))
  for (; n < 3000; n++) host.receive('+' + name(n) + '00.' + run, rogue, false, 2)
  const hers = [...host.lines.keys()].filter(id => id.startsWith('Olga')).length
  assert.ok(hers <= 500 && hers > 100, hers + ' lines')
  assert.ok(host.lines.has(line) && host.lines.has('Anna000'))
  assert.ok(host.begin(1, 1), 'and I can still draw')
})

test('people who have gone make room for those who are there', () => {
  const host = sketchBook()
  for (let who = 0; who < 9; who++) {
    const link = {}, n = 1 + who % 3
    host.receive('=' + n + 'Ann' + who, link, false, n)
    for (let i = 0; i < 400; i++) host.receive('+Ann' + who + '0' + i.toString(36).padStart(2, '0') + '00.' + writeRun([i, 0, i, 9]), link, false, n)
    assert.equal([...host.lines.keys()].filter(id => id.startsWith('Ann' + who)).length, 400, 'visitor ' + who)
    host.left(n)
  }
  assert.ok(host.lines.size <= 2400)
  assert.ok([...host.lines.keys()].every(id => id[3] >= 3), 'the oldest went first')
})

test('an older host never answers, and nothing is sent to them but one greeting', () => {
  const book = sketchBook(), link = {}
  for (let i = 0; i < 30; i++) draw(book, [[i, 0], [i, 9]])
  const said = Array.from({ length: 500 }, (_, i) => book.next(link, true, i * 40)).filter(text => text !== undefined)
  assert.deepEqual(said, ['=0' + book.mark])
  // And an older guest, who does not say who they are, gets nothing at all.
  assert.equal(book.next({}, false, 0), undefined)
})

test('however they come, go, lead, draw and rub out, all end with the same map', () => {
  for (let seed = 1; seed <= 120; seed++) {
    const chance = dice(seed), walk = new Walk(chance), away = [], any = list => list[Math.floor(chance() * list.length)]
    walk.add()
    for (let step = 0; step < 160; step++) {
      const what = chance(), one = any(walk.people), { book } = one
      if (what < .4) {
        const id = book.begin(chance() * 900, chance() * 900, walk.now)
        for (let k = chance() * 40; id && k > 0; k--) {
          book.extend(id, chance() * 900, chance() * 900, walk.now)
          if (chance() < .3) walk.tick()
        }
      } else if (what < .55) {
        const id = any([...book.lines.keys(), undefined]), line = id && book.rub(id)
        if (line && chance() < .4) {
          if (chance() < .5) walk.tick()
          book.putBack(line)
        }
      } else if (what < .68 && walk.people.length < 4) {
        // A new face, or somebody from before.
        if (away.length && chance() < .7) {
          const old = away.splice(Math.floor(chance() * away.length), 1)[0]
          old.renew()
          walk.add(old)
        } else walk.add()
      } else if (what < .76 && walk.people.length > 1) {
        const guest = any(walk.people.filter(p => p !== walk.host))
        walk.leave(guest)
        away.push(guest.book)
      } else if (what < .82 && walk.people.length > 1) {
        // The host goes, and a friend leads on. What was on its way is lost.
        const old = walk.host
        walk.people = walk.people.filter(p => p !== old)
        away.push(old.book)
        walk.lead(any(walk.people))
      } else if (what < .88) {
        // Somebody loads their page again.
        const fresh = sketchBook(JSON.parse(JSON.stringify(book.mineToKeep)))
        fresh.own = one.number
        fresh.bringBack(JSON.parse(JSON.stringify(book.othersToKeep)))
        one.book = fresh
        if (one === walk.host) walk.lead(one)
        else {
          walk.host.book.left(one.number)
          one.wires.clear()
          walk.host.wires.delete(one)
          walk.join(one)
        }
      }
      for (let k = Math.floor(chance() * 6); k--;) walk.tick()
    }
    walk.settle(300)
    walk.same('game ' + seed)
    assert.ok(walk.biggest <= longest)
    const quiet = walk.sent
    walk.settle(20)
    assert.equal(walk.sent, quiet, 'game ' + seed + ' ends')
  }
})
