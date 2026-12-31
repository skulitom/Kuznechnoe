import assert from 'node:assert/strict'
import test from 'node:test'
import { Scene } from 'three'
import { readUse, writeUse } from '../src/busyPlan.js'
import { discoveryList, fieldNotes, savedDiscoveries } from '../src/fieldNotes.js'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { hatchPlay, ridePrint } from '../src/loadHatch.js'
import { loadHatch, loadYaw } from '../src/loadHatchPlan.js'
import { sameOffer } from '../src/offers.js'
import { doubleSided, unreadFace } from '../src/paperIndex.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { returnObstacle } from '../src/returnVisit.js'
import { datum } from '../src/stationPlan.js'
import { spot } from '../src/teaPlan.js'
import { townPaper } from '../src/townPaper.js'
import { calendarTarget, calendarView, pinnedTrains } from '../src/wallCalendar.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const linked = { neural: true, issued: true, weighbill: 1 }
const line = [1, 5611, 6445, -1, 777, 1201]
const room = day => ({ pinnedDate: true, ...spot([5.14, -1.65]), watch: { day }, mode: 'walk', stairStep: flatStep, arms: 1 })
const notes = bag => fieldNotes({}, bag, 'rail').map(n => n.id)
const id = 'calendarLeaf'
function file(seed = {}) {
  let raw = JSON.stringify(seed)
  const disk = { getItem: () => raw, setItem(_, next) {
    if (disk.full) throw Error('quota')
    raw = next
  } }
  return { disk, load: () => pocket(undefined, () => disk, null) }
}

test('an ungated experiment through dawn earns evidence on the leaf and leaves the phone alone', () => {
  const { load } = file({ learned: ['pinned-date'] })
  let bag = load()
  const copy = [...line]
  assert.ok(bag.scratchLoad(copy))
  copy.length = 0
  bag = load()
  assert.deepEqual(bag.loadPending, line)
  assert.ok(Object.isFrozen(bag.loadPending))
  assert.ok(!bag.scratchLoad([2]))
  assert.ok(!bag.loadInk && !bag.noticedRepeat && !bag.checkedDate)
  assert.ok(bag.tearPage(1))
  assert.ok(!doubleSided(id, bag))
  assert.ok(!bag.calendar.etchings)
  bag.nextDay()
  bag = load()
  assert.ok(!bag.loadPending && !bag.noticedRepeat)
  assert.deepEqual(bag.loadInk, line)
  assert.ok(!notes(bag).includes('granite-proof'))
  assert.ok(bag.tearPage(2))
  assert.ok(notes(bag).includes('granite-proof'))
  assert.deepEqual(discoveryList({}, bag), [])
  assert.ok(!bag.trainReady(2))
  assert.ok(doubleSided(id, bag))
  assert.deepEqual(load().calendar.etchings, [null, line])
  assert.ok(!file().load().loadInk)
})

test('a second ordinary leaf shows the wagon, a marked one reproduces every stroke in Inspect', () => {
  const bag = file(linked).load()
  const page = () => townPaper(id, room(3), bag)
  bag.tearPage(1)
  assert.equal(page().back, undefined)
  bag.nextDay()
  bag.tearPage(2)
  assert.match(page().back, /61543963/)
  assert.doesNotMatch(page().back, /paperPencil/)
  assert.ok(bag.scratchLoad(line))
  bag.nextDay()
  bag.tearPage(3)
  const stroke = /M1 0h.01L235 21L45 25M9 3h.01L177 4/
  assert.match(page().front, stroke)
  assert.match(page().back, stroke)
  assert.match(page().back, /УСТУП 7/)
  toggleLanguage()
  assert.match(page().back, /Bench 7/)
  assert.ok(readPaper(id, bag, 3))
  assert.equal(unreadFace(id, bag), 'back')
  assert.ok(readPaper(id, bag, 3, true))
  assert.equal(unreadFace(id, bag), undefined)
  assert.ok(bag.punchTrain(3, bag.calendar))
  assert.match(page().back, /PUNCHED/)
  assert.equal(unreadFace(id, bag), 'front')
  const saved = savedDiscoveries(notes(bag))
  assert.ok(saved.some(p => p.notes.some(n => n.id === 'ink-ride')))
})

test('a train pinned before departure waits on the page for one day and survives a reload', () => {
  const { load, disk } = file({ ...linked, loadInk: line })
  let bag = load()
  bag.tearPage(1, true)
  assert.ok(!bag.trainReady(1))
  bag.nextDay()
  bag.tearPage(2)
  bag = load()
  assert.ok(bag.trainReady(2))
  assert.ok(!bag.trainReady(3))
  const s = room(2), leaf = bag.calendar
  const flat = { velocity: () => ({ up: 0 }), start: (x, z) => ({ x, z }), surface: () => 0 }
  const ok = () => returnObstacle(s, flat, 100, false, 'calendar')
  assert.equal(ok(), undefined)
  assert.ok(returnObstacle(s, flat, 100, false))
  assert.ok(returnObstacle(s, flat, 83, false, 'calendar'))
  assert.ok(returnObstacle(s, flat, 100, true, 'calendar'))
  const ride = () => ridePrint(s, bag, leaf, flat, [], ok())
  assert.ok(ridePrint(s, bag, leaf, flat, [], 'busy').error)
  assert.ok(ridePrint(s, bag, leaf, { start: () => ({ error: 'crowd' }) }, []).error)
  assert.equal(ridePrint(s, bag, { ...leaf }, flat, []), undefined)
  disk.full = true
  assert.ok(ride().error)
  assert.equal(bag.calendar, leaf)
  assert.ok(!bag.knows('ink-ride') && load().trainReady(2))
  disk.full = false
  assert.ok(ride().at)
  assert.equal(ride(), undefined)
  bag = load()
  assert.ok(!bag.trainReady(2) && bag.calendar.punched)
  assert.ok(bag.knows('ink-ride'))
  assert.equal(pinnedTrains(bag.calendar), 0)
  bag.nextDay()
  bag.tearPage(3)
  assert.ok(bag.trainReady(3) && !bag.calendar.punched)
  assert.equal(pinnedTrains(bag.calendar), 4)
  assert.ok(!bag.punchTrain(3, leaf))
})

test('only the current train can be caught, old pins and new printings keep separate ink', () => {
  const { load } = file({ ...linked, loadInk: line })
  const bag = load()
  const scene = new Scene(), show = calendarView(scene), s = room(1)
  const eye = () => s.y + 1.65
  const target = () => calendarTarget(s, eye, () => 0)
  function showDay(day) {
    s.watch.day = day
    Object.assign(s, { calendar: bag.calendar, loadInk: bag.loadInk, trainReady: bag.trainReady(day) })
    show(s)
    return scene.children[0].children
  }
  const [top, one, two, three] = showDay(1)
  assert.equal(top.userData.line, bag.loadInk)
  assert.equal(target().what, 'leaf')
  bag.tearPage(1)
  showDay(1)
  assert.equal(one.userData.line, bag.loadInk)
  assert.equal(target().what, 'train')
  const first = one.material
  assert.ok(bag.scratchLoad([707]))
  bag.nextDay()
  showDay(2)
  assert.equal(target().what, 'leaf')
  assert.deepEqual(top.userData.line, [707])
  for (const day of [2, 3, 4]) {
    bag.tearPage(day, day === 4)
    showDay(day)
    if (day < 4) {
      assert.ok(bag.scratchLoad([day]))
      bag.nextDay()
    }
  }
  assert.equal(one.material, first)
  assert.deepEqual(one.userData.line, line)
  assert.deepEqual(two.userData.line, [707])
  assert.deepEqual(three.userData.line, [3])
  assert.deepEqual(load().calendar.etchings, [line, [707], [3]])
  assert.equal(target(), undefined)
  assert.equal(pinnedTrains(bag.calendar), 3)
})

test('a malformed mark, storage failure, missing evidence and Explore cannot create a ticket', () => {
  for (const invalid of [null, {}, [], [256 * 64], [-1], [0, -1], [NaN], [0, -1, -1, 0], ['<script>']]) {
    const bag = file({ ...linked, loadInk: invalid, loadPending: invalid,
      calendar: { count: 1, day: 1, etchings: [invalid] } }).load()
    assert.ok(!bag.loadPending && !bag.loadInk && !bag.trainReady(1))
    assert.ok(!bag.scratchLoad(invalid))
  }
  const { disk, load } = file(linked)
  disk.full = true
  const bag = load()
  assert.ok(!bag.scratchLoad(line) && !bag.loadPending)
  assert.ok(!bag.tearPage(1))
  for (const change of [{ weighbill: 0 }, { neural: false, linked: true }]) {
    const early = file({ ...linked, ...change, loadInk: line, learned: ['pinned-date'] }).load()
    assert.ok(early.tearPage(2))
    assert.ok(!early.trainReady(2))
  }
  play('explore')
  const explore = file({ ...linked, loadInk: line, loadPending: line }).load()
  assert.ok(!explore.loadInk && !explore.loadPending && !explore.scratchLoad(line))
})

function hatch() {
  const s = { x: loadHatch.x + Math.sin(loadYaw), z: loadHatch.z + Math.cos(loadYaw), mode: 'walk',
    y: datum, yaw: loadYaw, pitch: 0, watch: { day: 1 } }
  const sounds = []
  const tray = hatchPlay({ s, eye: () => datum + 1.77, offBy: () => 0, sound: id => sounds.push(id) })
  const tick = (dt = .05, friends = [], dawn = false, examining = false) => tray.step(dt, friends, dawn, false, examining)
  tick()
  return { s, ...tray, sounds, tick }
}

test('one hand opens the tray for nearby eyes, each passenger examines their own sample', () => {
  const a = hatch(), b = hatch()
  const closed = a.target()
  assert.equal(closed.act, 'open')
  assert.equal(b.use(b.target()), 'open')
  const pose = { ...b.s, use: readUse(writeUse(b.s.use), b.s) }
  for (const bad of [{ busy: true }, { hid: true }, { y: 50 }, { x: 0 }, { use: { ...pose.use, y: 5 } }]) {
    a.tick(.05, [{ slot: 2, told: { ...pose, ...bad } }])
    assert.ok(!a.s.loadOpen)
  }
  const peers = [{ slot: 2, told: pose }]
  a.tick(.05, peers)
  assert.equal(a.target().act, 'examine')
  assert.ok(!sameOffer(closed, a.target()))
  assert.ok(!a.use(closed))
  assert.equal(a.use(a.target()), 'examine')
  a.tick(30, peers, false, true)
  assert.ok(a.s.loadOpen)
  a.tick(30, peers)
  assert.ok(!a.s.loadOpen)
  a.tick(.1, peers)
  assert.ok(!a.s.loadOpen)
  a.tick()
  a.tick(.1, peers)
  assert.ok(a.s.loadOpen)
  a.tick(.1, [], true)
  assert.ok(!a.s.loadOpen)
  assert.ok(!a.use(closed))
  play('explore')
  assert.equal(hatch().target(), undefined)
})
