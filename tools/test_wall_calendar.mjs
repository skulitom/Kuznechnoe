import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flatStep } from '../src/flatPlan.js'
import { play } from '../src/gameMode.js'
import { pocket } from '../src/pocket.js'
import { spot } from '../src/teaPlan.js'
import { calendarAt, calendarTarget, calendarView } from '../src/wallCalendar.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

function file(saved = {}) {
  let text = JSON.stringify(saved)
  return () => pocket(undefined, () => ({ getItem: () => text, setItem: (_, value) => { text = value } }), null)
}
const room = () => ({ ...spot([5.14, -1.65]), watch: { day: 1 }, mode: 'walk', stairStep: flatStep })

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
    const bag = file({ calendar })()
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
