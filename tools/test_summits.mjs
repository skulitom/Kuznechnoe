// The cairns on the tops, the notebooks in them, and the climbing log on the phone.
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PerspectiveCamera, Scene } from 'three'
import { badges, chapters, goals } from '../src/badges.js'
import { cairnGeometry } from '../src/cairns.js'
import { climbLog } from '../src/climbLog.js'
import { cragMeshes } from '../src/crags.js'
import { openGround } from '../src/outskirts.js'
import { pocket } from '../src/pocket.js'
import { cairnRadius, makeEntry, mostPerTop, notebooks, oldEntries, readEntry, remark, stonesOf, topOf, tops, wallClock, writeEntry } from '../src/summitPlan.js'
import { skipEmpty, skipStill } from '../src/stillScene.js'
import { summitPlay } from '../src/summits.js'
import { climbRope, crags, floor, house, roads, ropeOver, terrain, trees, visitor, wallNear, water } from './land.mjs'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { position, walkParty } = await import('../src/walkParty.js')

const { hypot, sin, cos, atan2, max, min, abs, PI } = Math
const ring = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => [x + r * sin(2 * PI * i / n), z + r * cos(2 * PI * i / n)])
const cairns = (x, z, visit) => { for (const top of tops) if (hypot(top.x - x, top.z - z) < 2) visit(top.x, top.z, cairnRadius) }
// A pocket that forgets nothing while the test runs.
const drawer = () => {
  const kept = new Map(), storage = { getItem: key => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) }
  return { open: notify => pocket(notify, () => storage, null), storage }
}

test('every top is a high and open place, away from houses, roads and water, with room for the stones', () => {
  assert.ok(tops.length >= 10 && tops.length <= 12)
  assert.equal(new Set(tops.map(top => top.id)).size, tops.length)
  for (const { id, x, z } of tops) {
    const y = floor(x, z)
    assert.ok(openGround(x, z), id + ' is on the map one can walk')
    assert.ok(house(x, z) > 25 && !roads.blocked(x, z, null, 3) && !water(x, z), id + ' is on nobody’s ground')
    let trunk = 9
    trees.each(x, z, 9, (a, b) => { trunk = min(trunk, hypot(a - x, b - z)) })
    assert.ok(trunk > 2.4, `${id} keeps ${trunk.toFixed(1)} m from the next trunk`)
    for (const [a, b] of ring(x, z, .5)) assert.ok(abs(floor(a, b) - y) < .2, id + ' is level')
    const round = ring(x, z, 90).map(([a, b]) => terrain(a, b))
    assert.ok(y - round.reduce((sum, h) => sum + h, 0) / round.length > 3.5, id + ' stands above the land around it')
    for (const other of tops) if (other.id !== id) assert.ok(hypot(other.x - x, other.z - z) > 300, `${id} and ${other.id} are a walk apart`)
  }
  const [west, east, north, south] = [min(...tops.map(t => t.x)), max(...tops.map(t => t.x)), min(...tops.map(t => t.z)), max(...tops.map(t => t.z))]
  assert.ok(east - west > 2800 && south - north > 3300, 'all over the map')
})

test('some tops stand right behind a high wall', () => {
  const behind = ({ x, z }) => max(0, ...crags.columns.filter(c => hypot(c.x - x, c.z - z) < 10).map(c => c.rise))
  assert.ok(tops.filter(top => behind(top) >= 10).length >= 4, tops.map(top => top.id + ' ' + behind(top).toFixed(1)).join(', '))
})

test('a walker gets to every cairn from all sides, can open the tin there and goes round the pile', () => {
  const sides = new Map()
  for (const top of tops) for (const [x, z] of ring(top.x, top.z, 3.4, 8)) {
    // Not from below the edge of a cliff or across a crack in the rock.
    if ([0, .5, 1, 1.5, 2, 2.5, 3, 3.4].some(d => abs(floor(top.x + (x - top.x) * d / 3.4, top.z + (z - top.z) * d / 3.4) - floor(top.x, top.z)) > .7)) continue
    sides.set(top.id, (sides.get(top.id) ?? 0) + 1)
    const { s, player } = visitor(x, z, atan2(x - top.x, z - top.z), { round: cairns }), summits = summitPlay({ s, player, bag: drawer().open() })
    let near = 9, opened = false
    for (let i = 0; i < 200; i++) {
      player.step(1 / 60, 0, -1, false)
      near = min(near, hypot(s.x - top.x, s.z - top.z))
      opened ||= summits.target()?.id === top.id
    }
    assert.ok(opened, `${top.id} from ${x.toFixed(1)}, ${z.toFixed(1)}`)
    assert.ok(near > cairnRadius, top.id + ' stays standing')
  }
  for (const { id } of tops) assert.ok(sides.get(id) >= 5, `${id} from ${sides.get(id)} sides`)
})

test('the piles are knee to hip high, lie on the rock and take one small mesh', () => {
  const geometry = cairnGeometry(floor), { position, paint } = geometry.attributes, seen = tops.map(() => ({ low: 99, high: -99, far: 0, tin: 0 }))
  assert.ok(geometry.index.count / 3 < 18000)
  assert.ok(position.array.every(Number.isFinite) && geometry.attributes.normal.array.every(Number.isFinite))
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)], n = tops.findIndex(top => hypot(top.x - x, top.z - z) < 1), of = seen[n]
    of.low = min(of.low, y - floor(tops[n].x, tops[n].z))
    of.high = max(of.high, y - floor(tops[n].x, tops[n].z))
    of.far = max(of.far, hypot(tops[n].x - x, tops[n].z - z))
    of.tin += paint.getW(i)
  }
  for (const [n, { low, high, far, tin }] of seen.entries()) {
    assert.ok(high > .6 && high < .9, `${tops[n].id} is ${high.toFixed(2)} m high`)
    assert.ok(abs(high - stonesOf(n).height) < .06)
    assert.ok(low < 0 && far < cairnRadius + .2, tops[n].id)
    assert.equal(tin, 24, 'one tin with a lid')
  }
})

test('the old lines are short, in both languages and in the order they were written', () => {
  assert.deepEqual(Object.keys(oldEntries), tops.map(top => top.id))
  for (const [id, lines] of Object.entries(oldEntries)) {
    assert.ok(lines.length >= 2 && lines.length <= 4, id)
    const dates = lines.map(([year, month, day, hour, minute]) => Date.UTC(year, month - 1, day, hour, minute))
    assert.deepEqual(dates, dates.toSorted((a, b) => a - b), id)
    for (const [, , , , , who, words] of lines) for (const text of [...who, ...words]) assert.ok(text.length > 1 && text.length < 110, text)
    for (const [, , , , , [ru, en], [says, tells]] of lines) assert.ok(/[а-яё]/i.test(ru + says) && !/[а-яё]/i.test(en + tells), says)
  }
  // Whoever answers comes later than what is answered.
  const at = (id, n) => Date.UTC(...oldEntries[id][n].slice(0, 5).map((v, i) => i === 1 ? v - 1 : v))
  const chase = [at('school', 2), at('school', 3), at('lovers', 1), at('lovers', 2), at('kuznechnoye', 1), at('okunovka', 0), at('okunovka', 1)]
  assert.deepEqual(chase, chase.toSorted((a, b) => a - b))
  assert.ok(at('rovnoye', 0) < at('cliff', 0) && at('cliff', 0) < at('rovnoye', 1) && at('southwest', 0) < at('west', 0) && at('church', 1) < at('south', 0))
})

test('a line reaches a friend as it was written, and nothing else does', () => {
  const state = { season: 3, weather: 'snow', timeOfDay: 'evening' }
  const entry = makeEntry({ top: 'lovers', state, crowd: 3, hand: 'k', name: '  <b>Саша</b> О’Нил-Ли длинное имя ' }), text = writeEntry(entry)
  assert.ok(!/[<>]/.test(text) && text.length < 140)
  assert.deepEqual(readEntry(text), { ...entry, old: false })
  assert.deepEqual(readEntry('old ' + text), { ...entry, old: true })
  assert.equal(readEntry(writeEntry({ ...entry, name: '' })).name, '')
  for (const bad of [undefined, 5, '', 'lovers', text + ' ', text.replace('lovers', 'moscow'), text.replace(' 332 ', ' 372 '), text.replace(' 3 k ', ' 9 k '), text.replace('["', '{"'), text.replace(/\[.*/, '["<i>x", 1]'), 'old old ' + text, text.replace(String(entry.at), '1')])
    assert.equal(readEntry(bad), undefined, String(bad))
  // A name from somebody else is cleaned here too.
  assert.equal(readEntry(text.replace(/\[.*/, '["<img src=x>"]')).name, 'img srcx')
  for (let season = 0; season < 4; season++) for (let sky = 0; sky < 6; sky++) for (let time = 0; time < 4; time++) {
    // Three tops in a row on the same day read differently, and the same line always reads the same.
    const said = tops.slice(0, 3).map(({ id }) => remark({ top: id, at: 29000000, season, sky, time, crowd: 2 }))
    for (const words of said.flat()) assert.ok(words.length > 10 && words.length < 70 && !words.includes('undefined'), words)
    assert.equal(new Set(said.flat()).size, 6)
    assert.deepEqual(remark({ top: tops[1].id, at: 29000000, season, sky, time, crowd: 2 }), said[1])
  }
})

test('a page has room for a few lines of every top and drops the oldest one first', () => {
  const book = notebooks(), line = (top, at) => makeEntry({ top, at: 29000000 + at, state: { season: 1, weather: 'clear', timeOfDay: 'morning' } })
  for (let i = 0; i < mostPerTop + 3; i++) assert.ok(book.add(line('west', i)))
  assert.ok(book.add(line('pit', 0)) && !book.add(line('pit', 0)))
  assert.deepEqual(book.at('west').map(entry => entry.at - 29000000), Array.from({ length: mostPerTop }, (_, i) => i + 3))
  assert.equal(book.at('pit').length, 1)
})

// Somebody who stands beside a cairn.
function reader(id, { back = 1.5, ...more } = {}, hooks = {}) {
  const { x, z } = topOf(id), earned = [], drawers = hooks.drawers ?? drawer(), bag = drawers.open(id => earned.push(id))
  const s = { mode: 'walk', x, z: z + back, yaw: 0, pitch: .3, season: 1, weather: 'clear', timeOfDay: 'daytime', ...more }
  const player = { surface: () => 40, climbing: false, onRoof: false }, told = [], writers = []
  return { s, bag, earned, told, writers, drawers, summits: summitPlay({ s, player, bag, signed(entry, by) {
    told.push(entry.name)
    writers.push(by?.slot)
  }, random: () => .5, ...hooks }) }
}
test('one press signs, once, and the page is still there after a reload', () => {
  const me = reader('south', {}, { name: () => 'Лена' })
  assert.equal(me.summits.target().id, 'south')
  assert.ok(me.summits.ready('south') && me.summits.sign('south'))
  assert.ok(!me.summits.ready('south') && !me.summits.sign('south'), 'not twice in a row')
  assert.ok(me.summits.ready('west'))
  const [line] = me.summits.entries('south')
  assert.equal(line.name, 'Лена')
  assert.ok(abs(line.at - wallClock()) < 2 && me.summits.mine(line))
  const later = reader('south', {}, { drawers: me.drawers })
  assert.deepEqual([...later.bag.signed], ['south'])
  assert.equal(later.summits.entries('south')[0].name, 'Лена')
  // Turned away, too far off, on a bench, on a friend, in the air or in the water there is nothing to open.
  for (const other of [{ yaw: PI }, { back: 2.2 }, { seat: {} }, { onShoulders: 1 }, { jump: .4 }, { swimming: true }, { mode: 'aerial' }]) assert.equal(reader('south', other).summits.target(), undefined, JSON.stringify(other))
  // Nor with both hands on the rock, or up on a roof.
  for (const place of ['climbing', 'onRoof']) assert.equal(reader('south', {}, { player: { surface: () => 40, [place]: true } }).summits.target(), undefined, place)
})

test('an open page follows the host when two lines cross without announcing your own pen', () => {
  let page, fresh, refreshes = 0
  const me = reader('west', {}, {
    guest: () => true, slot: () => 1, name: () => 'Боря',
    synced(id, news) {
      refreshes++
      page = me.summits.entries(id).map(entry => entry.name)
      fresh = news
    },
  })
  const line = name => writeEntry(makeEntry({ top: 'west', state: me.s, name }))
  me.summits.receive('old ' + line('Вера'))
  assert.deepEqual([page, fresh], [['Вера'], false])
  assert.ok(me.summits.sign('west'))
  const own = writeEntry(me.summits.entries('west').at(-1))
  me.summits.receive(line('Аня'))
  assert.deepEqual([page, fresh], [['Вера', 'Боря', 'Аня'], true])
  me.summits.receive(own)
  assert.deepEqual([page, fresh], [['Вера', 'Аня', 'Боря'], false])
  me.summits.receive(own)
  assert.deepEqual([me.told, refreshes], [['Аня'], 3], 'no announcement or redraw on a repeat')
})

test('signing before a full page has arrived never opens the pen twice', () => {
  const me = reader('west', {}, { guest: () => true, slot: () => 1 })
  assert.ok(me.summits.sign('west'))
  const own = writeEntry(me.summits.entries('west')[0]), old = []
  for (let i = 0; i < mostPerTop; i++) {
    const line = writeEntry(makeEntry({ top: 'west', state: me.s, name: 'А' + i }))
    old.push(line)
    me.summits.receive('old ' + line)
    assert.ok(!me.summits.ready('west'))
  }
  me.summits.receive(own)
  assert.deepEqual(me.told, [])
  assert.deepEqual(me.summits.entries('west').map(writeEntry), [...old.slice(1), own])
})

test('the page can stay open when a walk ends, even if either town has no recent lines', () => {
  for (const home of [false, true]) for (const away of [false, true]) {
    let visiting = false, page = []
    const me = reader('west', {}, {
      guest: () => visiting, name: () => 'Вера',
      synced(id) { page = me.summits.entries(id).map(entry => entry.name) },
    })
    if (home) assert.ok(me.summits.sign('west'))
    visiting = true
    me.summits.step()
    if (away) me.summits.receive('old ' + writeEntry(makeEntry({ top: 'west', state: me.s, name: 'Аня' })))
    assert.deepEqual(page, away ? ['Аня'] : [])
    visiting = false
    me.summits.step()
    assert.deepEqual(page, home ? ['Вера'] : [])
    assert.equal(me.summits.ready('west'), !home)
    assert.deepEqual(me.told, [])
  }
})

test('three signed tops and all of them are achievements, and a friend beside you is one', () => {
  const me = reader('south')
  for (const [i, { id }] of tops.entries()) {
    assert.ok(me.summits.sign(id))
    assert.equal(me.earned.includes('threeTops'), i >= 2)
  }
  assert.ok(me.earned.includes('allTops') && !me.earned.includes('samePen'))
  assert.equal(goals.allTops, tops.length)
  const { x, z } = topOf('west'), pair = reader('west', {}, { friends: () => [{ x: x + 3, z, y: 40 }, { x: x + 90, z, y: 40 }] })
  pair.summits.sign('west')
  assert.deepEqual([pair.earned.includes('samePen'), pair.summits.entries('west')[0].crowd], [true, 2])
})

test('sharing a pen checks the height of both friends, even when the second line arrives later', () => {
  const { x, z } = topOf('west')
  for (const [level, present] of [[23.5, false], [34, false], [34.1, true], [40, true]]) {
    const player = { surface: a => a > x + 10 ? level : 40 }
    const me = reader('west', {}, { player })
    assert.ok(me.summits.sign('west'))
    // The western cliff has a place to stand 11.5 m away and over 16 m below.
    me.s.x += 11.5
    const line = writeEntry(makeEntry({ top: 'west', state: me.s, name: 'Лена' }))
    assert.ok(me.summits.requested(line, { x, z, y: 40 }))
    assert.equal(me.earned.includes('samePen'), present)
  }
})

test('saved lines, tops and metres are checked when they are read', () => {
  const { storage, open } = drawer(), good = writeEntry(makeEntry({ top: 'pit', state: { season: 0, weather: 'mist', timeOfDay: 'night' }, name: 'Я' }))
  storage.setItem('kuznechnoe.pocket.v1', JSON.stringify({ signed: ['pit', 'everest', 7], signatures: [good, 'pit 1', null, { a: 1 }], climbs: { wall: 12.5, up: 'many', high: -4, fall: 1e9 } }))
  const bag = open()
  assert.deepEqual([[...bag.signed], bag.signatures, bag.climbs], [['pit'], [good], { wall: 12.5, up: 0, high: 0, fall: 0 }])
  bag.climbedTo({ wall: 11, up: 30.123 })
  assert.deepEqual(open().climbs, { wall: 12.5, up: 30.12, high: 0, fall: 0 })
  storage.setItem('kuznechnoe.pocket.v1', JSON.stringify({ signed: 'pit', signatures: 'pit', climbs: null }))
  assert.deepEqual([open().signed.size, open().signatures.length, open().climbs.wall], [0, 0, 0])
})

test('a line from a day that has not come yet does not close the page for good', () => {
  const late = drawer(), at = wallClock() + 30 * 24 * 60
  late.storage.setItem('kuznechnoe.pocket.v1', JSON.stringify({ signed: ['pit'], signatures: [writeEntry(makeEntry({ top: 'pit', at, state: { season: 0, weather: 'mist', timeOfDay: 'night' } }))] }))
  const me = reader('pit', {}, { drawers: late })
  assert.equal(me.summits.entries('pit')[0].at, at)
  assert.ok(me.summits.sign('pit') && !me.summits.ready('pit'))
})

// Players in one process, joined by plain objects in place of the network, as in test_party.
const hosts = new Map(), walks = []
function makePeer(id) {
  const peer = Object.assign(new EventEmitter(), { open: false, destroy() { peer.destroyed = true } })
  peer.connect = (to, { metadata, serialization }) => {
    const ends = [0, 1].map(() => Object.assign(new EventEmitter(), { serialization, metadata, open: false }))
    for (const [i, c] of ends.entries()) {
      c.send = data => queueMicrotask(() => ends[1 - i].emit('data', data))
      c.close = () => {
        if (!c.open) return
        c.open = false
        c.emit('close')
      }
    }
    queueMicrotask(() => {
      hosts.get(to).emit('connection', ends[1])
      for (const c of ends) c.open = true
      for (const c of ends) c.emit('open')
    })
    return ends[0]
  }
  queueMicrotask(() => {
    hosts.set(id, peer)
    peer.open = true
    peer.emit('open')
  })
  return peer
}
function walkerAt(id, name, side) {
  let party
  const me = reader(id, { crouch: 0, immersion: 0, jump: 0, fling: Infinity, mealAge: Infinity, eating: Infinity, blowing: Infinity }, {
    name: () => name, slot: () => party.slot, friends: () => [...me.seen].map(([slot, p]) => ({ ...p, slot })), guest: () => me.guest, send: text => party.tellSummit(text), ask: text => party.askSummit(text) })
  me.s.x += side
  me.seen = new Map()
  me.party = party = walkParty({
    makePeer, sample: () => position(me.s, { surface: () => 40, climbing: false, onRoof: false }), receive: (p, first, slot) => me.seen.set(slot, p), removed: slot => me.seen.delete(slot),
    changed(state, code) { me.code = code ?? me.code },
    ...me.old ? {} : { onSummit: (text, pose) => pose ? me.summits.requested(text, pose) : me.summits.receive(text), summitNews: () => me.summits.news() },
  })
  walks.push(party)
  me.page = () => me.summits.entries(id).map(entry => entry.name)
  return me
}
const until = async (ready, what) => {
  for (let i = 0; i < 300; i++) {
    if (ready()) return
    await new Promise(done => setTimeout(done, 10))
  }
  assert.fail(what ?? String(ready))
}
after(() => { for (const party of walks) party.leave() })

test('friends read the same page in the same order, also one who joins later and a host who comes back', async () => {
  const host = walkerAt('cliff', 'Аня', 0), one = walkerAt('cliff', 'Боря', .6), late = walkerAt('cliff', 'Вера', -.6)
  one.guest = late.guest = true
  host.party.start()
  await until(() => host.code, 'the host opens a walk')
  one.party.start(host.code)
  await until(() => host.seen.size && one.seen.size, 'the first guest is there')
  one.summits.sign('cliff')
  assert.deepEqual(one.page(), ['Боря'], 'your own line shows at once')
  await until(() => host.page().length === 1, 'the host has heard')
  host.summits.sign('cliff')
  await until(() => one.page().length === 2)
  assert.deepEqual([host.page(), one.page()], [['Боря', 'Аня'], ['Боря', 'Аня']], 'the first one up is the first on the page')
  assert.deepEqual([host.told, one.told], [['Боря'], ['Аня']], 'and nobody is told of their own line')
  assert.deepEqual([host.writers, one.writers], [[1], [0]], 'the pen shows at the number of whoever stands there')
  late.party.start(host.code)
  await until(() => late.page().length === 2, 'the late guest reads the page')
  assert.deepEqual([late.page(), late.told], [['Боря', 'Аня'], []], 'old lines are not news')
  late.summits.sign('cliff')
  await until(() => host.page().length === 3 && one.page().length === 3)
  assert.deepEqual([host.page(), one.page(), late.page()], Array(3).fill(['Боря', 'Аня', 'Вера']))
  // The town of the host after a refresh, and the pages in the hands of the next host.
  const back = reader('cliff', {}, { drawers: host.drawers })
  assert.deepEqual(back.summits.entries('cliff').map(entry => entry.name), ['Аня'])
  back.summits.restore(host.summits.news())
  assert.deepEqual(back.summits.entries('cliff').map(entry => entry.name), ['Боря', 'Аня', 'Вера'])
  one.summits.adopt()
  one.guest = false
  assert.deepEqual(one.page(), ['Боря', 'Аня', 'Вера'])
  // Without friends, your own notebooks are back, with what you wrote at your friend's.
  late.guest = false
  assert.deepEqual(late.page(), ['Вера'])
  assert.deepEqual(reader('cliff', {}, { drawers: late.drawers }).summits.entries('cliff').map(entry => entry.name), ['Вера'], 'the same as after a reload')
})

test('two friends without a name and with the same pen both get their line', async () => {
  const host = walkerAt('west', '', 0), one = walkerAt('west', '', .6)
  one.guest = true
  host.party.start()
  await until(() => host.code, 'the host opens a walk')
  one.party.start(host.code)
  await until(() => host.seen.size && one.seen.size, 'the guest is there')
  assert.ok(one.summits.sign('west'))
  await until(() => host.page().length === 1, 'the host has heard')
  assert.ok(host.summits.ready('west') && host.summits.sign('west'))
  await until(() => one.page().length === 2)
  for (const { summits } of [host, one]) assert.deepEqual(summits.entries('west').map(summits.mine).sort(), [false, true], 'one of the two lines is your own')
})

test('four unnamed friends sign at once before any of the other lines arrive', async () => {
  // The same random pen on all four pages, the same minute and the same view.
  const pages = [-.9, -.3, .3, .9].map(x => walkerAt('west', '', x))
  const [host, ...guests] = pages
  host.party.start()
  await until(() => host.code)
  for (const [i, guest] of guests.entries()) {
    guest.guest = true
    guest.party.start(host.code)
    await until(() => host.seen.size === i + 1)
  }
  await until(() => pages.every(p => p.seen.size === 3))
  for (const p of pages) assert.ok(p.summits.sign('west'))
  await until(() => pages.every(p => p.page().length === 4))
  for (const { summits, party, writers } of pages) {
    const lines = summits.entries('west')
    assert.equal(lines.filter(summits.mine).length, 1)
    assert.deepEqual(lines.map(writeEntry), host.summits.entries('west').map(writeEntry))
    assert.deepEqual(writers.toSorted(), [0, 1, 2, 3].filter(n => n !== party.slot))
  }
})

test('of a friend who signs without end the host only takes the first lines', async () => {
  const host = walkerAt('pit', '', 0), one = walkerAt('pit', '', .6)
  one.guest = true
  host.party.start()
  await until(() => host.code, 'the host opens a walk')
  one.party.start(host.code)
  await until(() => host.seen.size && one.seen.size, 'the guest is there')
  for (let i = 0; i < 20; i++) one.party.askSummit(writeEntry(makeEntry({ top: 'pit', state: one.s, name: 'Б' + i })))
  await until(() => host.page().length)
  await new Promise(done => setTimeout(done, 100))
  assert.deepEqual(host.page(), ['Б0', 'Б1', 'Б2', 'Б3'])
})

test('the host only takes a line from somebody who stands there, with a sensible clock', () => {
  const host = reader('west'), { x, z } = topOf('west'), here = { x: x + 1, z }, line = (more = {}) => writeEntry({ ...makeEntry({ top: 'west', state: host.s, name: 'Г' }), ...more })
  assert.ok(host.summits.requested(line(), here))
  for (const [text, pose] of [[line(), here], [line({ name: 'Д' }), { x: x + 40, z }], [line({ name: 'Д', at: wallClock() - 5000 }), here], ['old ' + line({ name: 'Д' }), here], ['west', here]])
    assert.ok(!host.summits.requested(text, pose), text)
  assert.deepEqual(host.summits.entries('west').map(entry => entry.name), ['Г'])
  // Whatever arrives in `restore` came out of storage and may be anything.
  for (const junk of [undefined, 'west', { a: 1 }, [null, 5, 'x']]) host.summits.restore(junk)
  assert.equal(host.summits.count, 1)
})

// Somebody who climbs a rope beside a wall with the log on the phone running.
function climb(c, options = {}) {
  const earned = [], bag = drawer().open(id => earned.push(id))
  return { ...climbRope(c, { ...options, watch: ({ s, player }) => climbLog({ s, player, bag }) }), bag, earned }
}

test('the log counts the way up a rope from the ground to the top, and rain makes it another feat', () => {
  const dry = climb(wallNear(1198, -1493))
  const gained = dry.feet() - dry.base
  assert.ok(gained > 10, `up ${gained.toFixed(1)} m`)
  // The first step may be a ledge that is only jumped on to.
  for (const id of ['wall', 'up']) assert.ok(dry.bag.climbs[id] > gained - 2 && dry.bag.climbs[id] < gained + .5, JSON.stringify(dry.bag.climbs))
  assert.deepEqual(dry.earned, ['offGround', 'tenMetres'])
  assert.equal(dry.bag.climbs.fall, 0)
  const wet = climb(wallNear(1198, -1493), { weather: 'rain' })
  assert.ok(wet.earned.includes('wetRock'))
})

test('twenty metres of quarry can be climbed on one rope', () => {
  const { bag, earned } = climb(wallNear(1140, -1946))
  assert.ok(bag.climbs.wall > 20 && earned.includes('quarryWall'), JSON.stringify(bag.climbs))
})

test('letting go high up is a fall, hands that find the rope again are a catch, and a climb down is neither', () => {
  const c = wallNear(1198, -1493), letGo = v => v.step(0, 0, true)
  const fallen = climb(c, { until: up => up > 7 }), from = fallen.feet()
  letGo(fallen)
  assert.ok(!fallen.s.climb)
  for (let i = 0; i < 400; i++) fallen.step(0, 0)
  assert.ok(from - fallen.feet() > 4, 'down on the ground or a ledge')
  assert.ok(abs(fallen.bag.climbs.fall - (from - fallen.feet())) < .3, JSON.stringify(fallen.bag.climbs))
  assert.ok(!fallen.earned.includes('caught') && !fallen.earned.includes('downClimb'))
  // Two metres of falling, then both hands on the rope.
  const caught = climb(c, { until: up => up > 9 }), high = caught.feet()
  letGo(caught)
  for (let i = 0; i < 90 && !caught.s.climb; i++) {
    if (high - caught.feet() > 2) caught.player.takeRope(caught.rope)
    caught.step(0, 0)
  }
  assert.ok(caught.s.climb && caught.earned.includes('caught'), `${(high - caught.feet()).toFixed(1)} m down`)
  assert.equal(caught.bag.climbs.fall, 0, 'and that was no fall')
  // Hands off for a blink is no feat.
  const blink = climb(c, { until: up => up > 6 })
  letGo(blink)
  for (let i = 0; i < 90 && !blink.s.climb; i++) {
    if (i > 5) blink.player.takeRope(blink.rope)
    blink.step(0, 0)
  }
  assert.ok(blink.s.climb && !blink.earned.includes('caught'))
  const down = climb(c, { until: up => up > 10 })
  for (let i = 0; i < 3600 && down.feet() > down.base + 1; i++) down.step(0, 1)
  assert.ok(down.earned.includes('downClimb'), 'eight metres down')
  assert.equal(down.bag.climbs.fall, 0, JSON.stringify(down.bag.climbs))
})

// A page with a log, a climber at the height that `s.climb` says and level ground at `ground`.
function page(ground = 0) {
  const earned = [], bag = drawer().open(id => earned.push(id)), s = { mode: 'walk', x: 0, z: 0, jump: 0 }, at = { ground }
  const log = climbLog({ s, bag, player: { climbing: false, onRoof: false, surface: () => at.ground } })
  const go = (seconds, jump = 0) => {
    s.jump = jump
    for (let t = 0; t < seconds; t += 1 / 60) log.step(1 / 60)
  }
  go(1)
  return { earned, bag, s, log, at, go }
}

test('ledge after ledge is one climb, also with a jump or a rest between them, and a walk ends it', () => {
  // Up on an edge `more` metres higher, that is made of `kind`.
  const pull = ({ s, log, at, go }, more, kind = 1) => {
    go(.1, .9)
    log.tell('over', { kind })
    go(.3, .9)
    at.ground += more
    go(.5)
  }
  const wall = page()
  for (let i = 0; i < 3; i++) pull(wall, 2)
  assert.ok(abs(wall.bag.climbs.wall - 6) < .01, `${wall.bag.climbs.wall}`)
  assert.deepEqual(wall.earned, ['offGround'])
  // A block that a jump alone is enough for, and a long rest.
  wall.go(.2, 1.4)
  wall.at.ground += 1.2
  wall.go(5)
  pull(wall, 3)
  assert.ok(abs(wall.bag.climbs.wall - 10.2) < .01, `${wall.bag.climbs.wall}`)
  assert.deepEqual(wall.earned, ['offGround', 'tenMetres'])
  assert.ok(abs(wall.bag.climbs.up - 10.2) < .01, `${wall.bag.climbs.up}`)
  // Three steps along the top, and the next edge begins at nought.
  wall.s.x += 4
  wall.go(.5)
  pull(wall, 2)
  assert.ok(abs(wall.bag.climbs.wall - 10.2) < .01 && abs(wall.bag.climbs.up - 12.2) < .01, JSON.stringify(wall.bag.climbs))
  // A garage or a fence is no rock.
  const town = page()
  for (let i = 0; i < 4; i++) pull(town, 2, 0)
  assert.deepEqual([town.bag.climbs.wall, town.bag.climbs.up, town.earned], [0, 0, []])
})

test('the rope of whoever is tied in counts, and the fall that it ends is no catch of their own', () => {
  const { earned, bag, s, log } = page(), limbs = [-1, 1].map(side => ({ side, hand: true, cord: true, kind: 5 }))
  s.tied = { alone: 0 }
  s.climb = { y: 0, limbs }
  log.tell('grab')
  for (; s.climb.y <= 14; s.climb.y += .1) { log.tell('hold', limbs[0]); log.step(1 / 60) }
  assert.deepEqual(earned, ['offGround', 'tenMetres'])
  s.climb = null
  for (const height of [14, 13, 11]) { s.jump = height; log.step(1 / 60) }
  s.climb = { y: 11, limbs }
  log.tell('grab')
  assert.ok(!earned.includes('caught'))
  // Let down to the ground, that is written down.
  for (; s.climb.y > .1; s.climb.y -= .1) log.step(1 / 60)
  s.climb = null
  s.jump = 0
  log.step(1 / 60)
  assert.ok(abs(bag.climbs.wall - 14) < .2, `${bag.climbs.wall}`)
})

test('the highest point counts on foot, not on a roof or after a jump over the map', () => {
  const bag = drawer().open(), s = { mode: 'walk', x: 0, z: 0, jump: 0 }, player = { climbing: false, onRoof: false, surface: x => 20 + x / 10 }, log = climbLog({ s, player, bag })
  bag.walk = { from: [0, 0], at: [0, 0], via: [] }
  const go = x => { while (abs(s.x - x) > 1) { s.x += Math.sign(x - s.x); log.step(.3) } }
  go(40)
  assert.equal(bag.climbs.high, 0, 'too close to where the walk began')
  go(90)
  assert.ok(abs(bag.climbs.high - 29) < .2)
  player.onRoof = true
  go(150)
  assert.ok(bag.climbs.high < 30)
  // The map sets the walker down somewhere: neither a fall nor a climb.
  player.onRoof = false
  s.x = 900
  log.step(.3)
  // Not even in the middle of a jump up there.
  s.jump = .5
  log.step(1 / 60)
  s.x = 100
  s.jump = 0
  log.step(.3)
  assert.equal(bag.climbs.fall, 0)
  // A sled down the hill is no fall either, but the jump off the end of the hill is.
  s.ride = {}
  for (; s.x > 20; s.x--) log.step(1 / 60)
  s.ride = null
  s.jump = 1.5
  log.step(1 / 60)
  s.jump = 0
  log.step(1 / 60)
  assert.equal(bag.climbs.fall, 0)
  s.jump = 3
  log.step(1 / 60)
  s.jump = 0
  log.step(1 / 60)
  assert.equal(bag.climbs.fall, 3)
})

// Somebody who comes to the edge of a wall from above and goes down the rope there.
function descend(c) {
  const rope = ropeOver(c), earned = [], bag = drawer().open(id => earned.push(id))
  let log
  const who = visitor(c.x - 3 * c.nx, c.z - 3 * c.nz, atan2(-c.nx, -c.nz), { rope, tell: (kind, limb) => log?.tell(kind, limb) }), { s, player } = who
  log = climbLog({ s, player, bag })
  const step = (side, lift) => {
    player.step(1 / 60, side, lift, false)
    log.step(1 / 60)
  }
  for (let i = 0; i < 600 && hypot(s.x - rope.lip.x, s.z - rope.lip.z) > .6; i++) step(0, -.5)
  assert.ok(player.takeRope(rope), 'there is a way down')
  return { ...who, step, bag, earned, foot: c.top - c.rise }
}

test('a fall that ends flat on the back counts like any other', () => {
  // How it ends depends on the rock and on luck, so let go in several places.
  const lay = [[866, -1334], [1198, -1493]].some(at => [7.5, 8, 8.5, 9, 9.5, 10, 10.5].some(height => {
    const v = climb(wallNear(...at), { until: up => up > height }), from = v.feet()
    v.player.step(1 / 60, 0, 0, false, undefined, true)
    for (let i = 0; i < 300 && !v.s.seat; i++) v.step(0, 0)
    if (!v.s.seat?.fallen) return false
    assert.ok(from - v.feet() > 5 && abs(v.bag.climbs.fall - (from - v.feet())) < .3, `${(from - v.feet()).toFixed(1)} m, ${JSON.stringify(v.bag.climbs)}`)
    return true
  }))
  assert.ok(lay, 'one of them did')
})

test('a hop onto a block at the foot of a wall is part of the wall, unless one stays up there', () => {
  const wall = (pause, blocks = 1) => {
    let ground = 0
    const bag = drawer().open(), s = { mode: 'walk', x: 0, z: 0, jump: 0 }, log = climbLog({ s, bag, player: { climbing: false, onRoof: false, surface: () => ground } })
    const go = (seconds, jump = 0) => {
      s.jump = jump
      for (let t = 0; t < seconds; t += 1 / 60) log.step(1 / 60)
    }
    go(1)
    while (blocks--) {
      go(.1, 1.6)
      ground += 1.5
      go(pause)
    }
    go(.1, .5)
    s.climb = { y: ground + .5 }
    log.tell('grab')
    for (; s.climb.y < 9; s.climb.y += .1) log.step(1 / 60)
    s.climb = null
    ground = 9
    log.tell('over')
    go(.3)
    return bag.climbs.wall
  }
  assert.ok(abs(wall(.1) - 9) < .01, wall(.1) + ' m with a hop')
  assert.ok(abs(wall(1) - 7.5) < .01, wall(1) + ' m after a rest')
  assert.ok(wall(.1, 4) < 5, 'nobody climbs a hill by hopping up on it')
})

test('on the way down from the top a fall begins where the hands let go, not at the top', () => {
  const v = descend(wallNear(1198, -1493)), { s, player, step, earned, bag } = v
  while (s.climb && v.feet() > v.foot + 7) step(0, 1)
  assert.ok(!earned.includes('caught'))
  for (let i = 0; i < 3600 && s.climb && v.feet() > v.foot + 2; i++) step(0, 1)
  assert.ok(s.climb, 'still on the rope')
  const from = v.feet()
  player.step(1 / 60, 0, 0, false, undefined, true)
  for (let i = 0; i < 300; i++) step(0, 0)
  assert.ok(from - v.feet() < 4 && bag.climbs.fall < 4, `${(from - v.feet()).toFixed(1)} m, ${JSON.stringify(bag.climbs)}`)
})

test('under an overhang the log goes by the climber and not by the rock overhead', () => {
  const bag = drawer().open(), s = { mode: 'walk', x: 0, z: 0, jump: 0 }, player = { climbing: false, onRoof: false, surface: () => 0 }, log = climbLog({ s, player, bag })
  log.step(.3)
  s.climb = { y: .4 }
  log.tell('grab')
  // From here on the highest ground at this spot is the roof of rock.
  player.surface = () => 9
  for (; s.climb.y < 4; s.climb.y += .1) log.step(1 / 60)
  s.climb = null
  player.surface = () => 0
  s.jump = 4
  log.step(1 / 60)
  s.jump = 0
  log.step(1 / 60)
  assert.ok(abs(bag.climbs.wall - 4) < .2 && abs(bag.climbs.up - 4) < .2 && abs(bag.climbs.fall - 4) < .2, JSON.stringify(bag.climbs))
})

test('a tree, a mast or a wall of bricks is no rock, and the rope beside it still counts', () => {
  const earned = [], bag = drawer().open(id => earned.push(id)), s = { mode: 'walk', x: 0, z: 0, jump: 0, weather: 'rain' }, player = { climbing: false, onRoof: false, surface: () => 0 }, log = climbLog({ s, player, bag })
  // A jump at it, then up and down again, with hands that move one after another.
  const climb = limb => {
    s.jump = 1
    log.step(1 / 60)
    s.climb = { y: 1, limbs: [limb, limb] }
    log.tell('grab')
    for (; s.climb.y < 12; s.climb.y += .1) {
      log.step(1 / 60)
      log.tell('hold', limb)
    }
    for (; s.climb.y > .1; s.climb.y -= .1) log.step(1 / 60)
    s.climb = null
    s.jump = 0
    log.step(1 / 60)
  }
  for (const limb of [{ hand: true, bark: true, kind: 4 }, { hand: true, pole: true, kind: 0 }, { hand: true, kind: 6 }, { hand: true, kind: 0 }]) climb(limb)
  assert.deepEqual([bag.climbs.wall, bag.climbs.up, earned], [0, 0, []])
  // Rungs that stop a fall are no catch of one's own.
  const stopped = limb => {
    for (const height of [9, 6]) {
      s.jump = height
      log.step(1 / 60)
    }
    s.climb = { y: 6, limbs: [limb, limb] }
    log.tell('grab')
    s.climb = null
    s.jump = 0
    log.step(1 / 60)
    return earned.includes('caught')
  }
  assert.ok(!stopped({ hand: true, kind: 0, pole: true }) && !stopped({ hand: true, kind: 0 }))
  // A branch is one, and so is a rope.
  assert.ok(stopped({ hand: true, bark: true, kind: 4 }))
  earned.length = 0
  climb({ hand: true, cord: true, kind: 5 })
  assert.ok(abs(bag.climbs.wall - 12) < .2 && abs(bag.climbs.up - 12) < .2, JSON.stringify(bag.climbs))
  assert.deepEqual(earned, ['offGround', 'tenMetres', 'downClimb'])
})

test('the climbing chapter lists its achievements once and names all of them', () => {
  const chapter = chapters.find(({ name }) => name[1] === 'Climbing'), ids = chapters.flatMap(({ ids }) => ids)
  assert.ok(chapter.ids.length >= 7 && chapter.ids.length <= 12)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual([...ids].sort(), Object.keys(badges).sort())
  for (const id of chapter.ids) assert.equal(badges[id].length, 4)
})

test('the cliffs are in the first picture after a jump across the map', () => {
  // The scene looks where a still thing lies in every eighth frame, so jump in two different frames.
  for (const frames of [16, 17]) {
    const scene = new Scene(), camera = new PerspectiveCamera(62, 1.5, .1, 9000), renderer = { shadowMap: {}, renderLists: {} }, drawNear = skipStill(scene)
    scene.matrixAutoUpdate = false
    const cliffs = cragMeshes(scene, crags, { value: 1 }, null)
    scene.traverse(skipEmpty)
    drawNear(renderer)
    const drawn = (x, y, z) => {
      camera.position.set(x + 3, y, z)
      camera.lookAt(x, y, z)
      camera.updateMatrixWorld()
      cliffs.focus(camera.position)
      scene.updateMatrixWorld()
      scene.onBeforeRender(renderer, scene, camera)
      const there = cliffs.close.count > 0 && scene.children.includes(cliffs.close)
      scene.onAfterRender(renderer, scene, camera)
      return there
    }
    for (let i = 0; i < frames; i++) assert.ok(drawn(1588.62, 31.89, 535.07), 'by the church')
    assert.ok(drawn(756.61, 37.19, 452.96), 'the Lovers’ Rock')
  }
})
