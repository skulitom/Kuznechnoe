import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { choose } from '../src/offers.js'
import { pocket } from '../src/pocket.js'
import { spot } from '../src/teaPlan.js'
import { townPaper } from '../src/townPaper.js'
import { calendarAt, calendarSound, calendarTarget, calendarView, pinnedTrains } from '../src/wallCalendar.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function file(saved = { learned: ['pinned-date'] }) {
  let text = JSON.stringify(saved)
  return () => pocket(undefined, () => ({ getItem: () => text, setItem: (_, value) => { text = value } }), null)
}
const room = () => ({ pinnedDate: true, ...spot([5.14, -1.65]), watch: { day: 1 }, mode: 'walk', stairStep: flatStep })

test('a fresh wall remains bare until the tear-off is deliberately pinned to it', () => {
  const s = { ...room(), pinnedDate: false }
  const scene = new T.Scene(), show = calendarView(scene)
  const aim = () => calendarTarget(s, () => s.y + 1.62, () => 0)
  const load = file({ claim: { stage: 'return', mark: 'pine' },
    papers: ['fax'], learned: ['addressed'] })
  const bag = load()
  assert.ok(!file({})().tearPage(1))
  assert.ok(!bag.pinDate() && bag.readFax(1))
  assert.ok(!bag.tearPage(1))
  for (const day of [1, 2, 14]) {
    s.watch.day = day
    show(s)
    assert.equal(scene.children.length, 0)
    assert.equal(aim(), undefined)
  }
  assert.ok(bag.pinDate() && !bag.pinDate() && !load().canPinDate)
  s.pinnedDate = load().pinnedDate
  show(s)
  assert.equal(aim().what, 'leaf')
  assert.ok(scene.children.length)
})

test('a personal leaf can be taken once, survives a reload and confirms a date only on a different morning', () => {
  const load = file(), other = file()
  let bag = load()
  for (const day of [1, 2, 3, 4]) {
    assert.equal(bag.noticedRepeat, day > 2)
    assert.ok(bag.tearPage(day))
    bag = load()
    assert.equal(bag.noticedRepeat, day > 1)
    assert.deepEqual(bag.calendar, { count: Math.min(3, day), day })
    assert.equal(bag.checkedDate, 1)
    assert.equal(bag.tearPage(day), false)
    assert.equal(bag.observeDate(day), false)
    assert.equal(bag.tearPage(day - 1), false)
    assert.equal(bag.hasToken, false)
    bag.nextDay()
    bag = load()
  }
  assert.ok(!other().calendar && !other().noticedRepeat)
  const guest = other()
  guest.observeDate(2)
  guest.tearPage(3)
  assert.ok(guest.noticedRepeat)
  assert.equal(guest.calendar.count, 1)
})

test('bad wall records are ignored, and Explore leaves a story calendar alone', () => {
  for (const calendar of [null, 3, { day: 1, count: 3 }, { day: 5, count: 8 }, { day: 1.5, count: 1 }, { day: 7, count: '2' }]) {
    const bag = file({ calendar, learned: ['pinned-date'] })()
    assert.ok(!bag.calendar && !bag.noticedRepeat)
    assert.ok(!bag.tearPage(1.2) && !bag.tearPage(0))
    assert.ok(bag.tearPage(1))
  }
  play('explore')
  const bag = file({ calendar: { day: 3, count: 2 } })()
  assert.ok(!bag.calendar && !bag.tearPage(4))
  const scene = new T.Scene()
  calendarView(scene)(room())
  assert.equal(scene.children.length, 0)
})

test('aim at the paper in the study to take a page, with a fresh leaf above the armchair next morning', () => {
  const s = room(), scene = new T.Scene(), show = calendarView(scene)
  const eye = () => s.y + 1.62
  const target = (over = {}, error = 0) => calendarTarget({ ...s, ...over }, eye, () => error)
  const bag = file()()
  show(s)
  scene.updateMatrixWorld()
  const stand = scene.children[0], [top, first, second] = stand.children
  const origin = new T.Vector3(s.x, eye(), s.z)
  const ray = new T.Raycaster(origin, new T.Vector3().copy(calendarAt).sub(origin).normalize())
  assert.equal(ray.intersectObject(stand)[0].object, top)
  assert.equal(target().at, calendarAt)
  for (const over of [{ seat: {} }, { wave: true }, { mode: 'map' }, { stairStep: null }, { ...spot([4, -1.65]) }])
    assert.equal(target(over), undefined)
  const tv = () => ({ kind: 'action', what: 'tv', off: 0 })
  assert.equal(choose([() => target({}, .13), tv]).kind, 'calendar')
  assert.equal(choose([() => target({}, .4), tv]).what, 'tv')
  assert.equal(target({}, .4), undefined)
  assert.ok(!bag.checkedDate && !first.visible)
  bag.tearPage(1)
  s.calendar = bag.calendar
  s.routine = { paper: .5 }
  show(s)
  assert.ok(!top.visible && first.visible && first.position.z > .1)
  assert.equal(target(), undefined)
  s.routine.paper = 1
  show(s)
  assert.ok(first.position.x < -.2)
  s.watch.day++
  show(s)
  assert.ok(top.visible && first.visible && !second.visible && target())
  assert.equal(first.material.map, top.material.map)
  assert.ok(!bag.noticedRepeat)
  show({ ...s, mode: 'map' })
  assert.ok(!stand.visible)
})

test('the brass pin catches an early train, and a later page keeps the empty track in the same save', () => {
  const load = file(), other = file()
  const early = load(), late = other()
  assert.ok(early.tearPage(1, false))
  assert.ok(late.tearPage(1, true))
  assert.equal(pinnedTrains(load().calendar), 1)
  assert.equal(pinnedTrains(other().calendar), 0)
  assert.ok(!late.tearPage(1, false))
  assert.equal(pinnedTrains(other().calendar), 0)
  for (const [day, departed, mask] of [[2, true, 1], [3, false, 5], [4, true, 1], [5, false, 5]]) {
    assert.ok(load().tearPage(day, departed))
    assert.equal(pinnedTrains(load().calendar), mask)
  }
  for (const empty of [undefined, -1, 4, '1', .5, 1 << 24])
    assert.equal(pinnedTrains(file({ calendar: { day: 2, count: 2, empty } })().calendar), 3)
})

test('the train is cropped at the edge of its page, never on an earlier pin', () => {
  const s = room(), scene = new T.Scene(), show = calendarView(scene)
  s.watch.day = 3
  s.calendar = { day: 2, count: 2, empty: 2 }
  s.routine = { inkTravel: 0 }
  show(s)
  const [book, first, second, last] = scene.children[0].children
  const ink = page => page.children[0]
  assert.ok(ink(first).visible && !ink(second).visible && ink(book).visible)
  s.routine.inkTravel = .5
  show(s)
  const moving = ink(book)
  assert.ok(moving.scale.x > 0 && moving.scale.x < 1)
  assert.equal(moving.position.x - .096 * moving.scale.x, -.096)
  assert.equal(moving.geometry.attributes.uv.getX(0), 1 - moving.scale.x)
  assert.equal(ink(first).scale.x, 1)
  // Taking it in mid-departure can't freeze a half-train.
  s.calendar = { day: 3, count: 3, empty: 6 }
  show(s)
  assert.ok(last.visible && !book.visible)
  assert.equal(ink(last).scale.x, moving.scale.x)
  s.routine.inkTravel = 1
  show(s)
  assert.ok(ink(first).visible && !ink(last).visible && !ink(second).visible)
})

test('a torn sheet carries the knock, pivoting on its pins without lifting earlier pages', () => {
  const s = room(), scene = new T.Scene(), show = calendarView(scene)
  s.watch.day = 3
  s.calendar = { day: 3, count: 3 }
  s.routine = { lift: 0 }
  for (const paper of [0, .25, .5, .9, 1]) {
    s.routine.paper = paper
    show(s)
    const sheet = scene.children[0].children[3]
    assert.ok(sheet.getWorldPosition(new T.Vector3()).distanceTo(calendarSound(s, paper)) < 1e-6)
  }
  const [book, first, second, last] = scene.children[0].children
  const pin = () => last.localToWorld(new T.Vector3(-.071, -.101, 0))
  const start = pin()
  s.routine.lift = .19
  show(s)
  assert.ok(!book.visible && last.rotation.y < 0 && last.position.z > first.position.z)
  assert.ok(Math.abs(first.rotation.y) < 1e-8 && Math.abs(second.rotation.y) < 1e-8)
  assert.ok(start.distanceTo(pin()) < 1e-6)
})

test('the joined fax leaves chalk on the answering leaf only, even beside a granite tracing', () => {
  const s = room(), scene = new T.Scene(), show = calendarView(scene, true)
  const line = [0, 258, -1, 16383]
  s.watch.day = 3
  s.wallChalk = { day: 2, line, strip: 'pair' }
  s.routine = { knocked: true, paper: 1 }
  show(s)
  const [book, first, second] = scene.children[0].children
  const stock = book.material
  s.wallChalk = { ...s.wallChalk, strip: 'joined', wiped: 3 }
  s.routine.knocked = false
  show(s)
  assert.equal(book.material, stock)
  s.routine.knocked = true
  show(s)
  const copy = book.material
  assert.notEqual(copy, stock)
  assert.equal(book.userData.chalk, line)
  show(s)
  assert.equal(book.material, copy)

  s.loadInk = [51, 752]
  show(s)
  assert.notEqual(book.material, copy)
  assert.equal(book.userData.line, s.loadInk)
  assert.equal(book.userData.chalk, line)
  s.calendar = { day: 3, count: 2, etchings: [null, s.loadInk] }
  show(s)
  assert.ok(!book.visible && second.visible)
  assert.equal(first.material, stock)
  assert.equal(second.userData.chalk, line)
  assert.equal(second.userData.line, s.loadInk)

  s.watch.day++
  s.routine.knocked = false
  s.loadInk = undefined
  show(s)
  assert.equal(book.material, stock)
  assert.equal(second.userData.chalk, undefined)
  assert.equal(second.userData.line, s.calendar.etchings[1])
  s.routine.knocked = true
  show(s)
  assert.equal(book.userData.chalk, line)
  assert.equal(second.userData.chalk, undefined)
})

test('the six radio keys print left to right on the same leaf in the study and in Inspect', t => {
  const before = english
  t.after(() => { if (before !== english) toggleLanguage() })
  if (english) toggleLanguage()
  const s = room(), scene = new T.Scene(), show = calendarView(scene, true)
  s.watch.day = 4
  s.wallChalk = { day: 2, strip: 'joined', line: [1, 258] }
  s.routine = { knocked: true, signalKeys: 0 }
  show(s)
  const [book, first, second] = scene.children[0].children
  const original = book.material
  s.routine.signalKeys = 13
  show(s)
  assert.notEqual(book.material, original)
  assert.equal(book.userData.signalKeys, 13)
  s.calendar = { day: 4, count: 2, etchings: [null, [2, 259]] }
  show(s)
  const pinned = second.material
  assert.ok(!book.visible && !first.userData.signalKeys)
  assert.equal(second.userData.signalKeys, 13)
  show(s)
  assert.equal(second.material, pinned)

  const inspect = () => townPaper('calendarLeaf', s, s)
  assert.match(inspect().front, /стук, пауза, стук, стук, пауза, пауза/)
  toggleLanguage()
  const { front, back } = inspect()
  assert.match(front, /knock, pause, knock, knock, pause, pause/)
  assert.match(front, /M1 0h.01L2 1/)
  assert.match(front, /M2 0h.01L3 1/)
  assert.doesNotMatch(back, /M1 0h.01L2 1|knock/)
  assert.match(back, /61543963/)
  s.watch.day++
  show(s)
  assert.equal(book.userData.signalKeys, 13)
  assert.equal(second.userData.signalKeys, 0)
  assert.doesNotMatch(inspect().front, /M1 0h.01L2 1|knock/)
  assert.match(inspect().front, /M2 0h.01L3 1/)
})
