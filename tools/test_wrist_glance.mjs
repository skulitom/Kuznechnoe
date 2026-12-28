import assert from 'node:assert/strict'
import test from 'node:test'
import { Group, PerspectiveCamera, Vector3 } from 'three'
import { app, newPage } from './smallPage.mjs'
import { dialId } from '../src/dialPlan.js'
import { toggleLanguage } from '../src/language.js'
import { storyClock } from '../src/storyClock.js'
import { watchLights } from '../src/watchPlan.js'
import { wristGlance } from '../src/wristGlance.js'
import { watchCase, wristView } from '../src/wristView.js'

function walk() {
  newPage()
  const s = { mode: 'walk', watch: { day: 3, time: '12:34' }, food: 'thermos' }
  const worn = { watch: 'watch' }, bag = { wornTools: () => worn, dial: 0 }
  const wrist = wristGlance(app, s, bag)
  return { s, worn, bag, wrist, label: app.querySelector('#wristGlance') }
}

test('the wrist shows a calendar date without numbering the mornings', t => {
  const text = [], ink = { fillRect() {}, fillText: word => text.push(word) }
  const draw = watchCase(new Group(), { getContext: () => ink })
  draw({ wrist: 'watch', time: '12:01', day: 1 })
  assert.equal(text.at(-1), 'ВТ 14')
  toggleLanguage()
  t.after(toggleLanguage)
  for (const day of [1, 2, 18]) {
    draw({ wrist: 'watch', time: '12:01', day })
    assert.equal(text.at(-1), 'Tue 14')
  }
  draw({ wrist: 'watch', time: '12:01' })
  assert.equal(text.at(-1), 'LOCAL')
})

test('a tap raises a live watch, a second tap lowers it, a hold keeps it up', () => {
  const { s, wrist, label } = walk()
  assert.ok(label.hidden)
  wrist.toggle()
  assert.ok(wrist.step(.15, false))
  assert.ok(wrist.pose.lift > 0 && wrist.pose.lift < 1)
  wrist.step(.3, false)
  assert.deepEqual(wrist.pose, { wrist: 'watch', lift: 1, time: '12:34', day: 3 })
  assert.equal(label.querySelector('time').textContent, '12:34')
  assert.equal(label.querySelector('time').ariaLabel, 'Вт, 14 июня · 12:34')
  assert.equal(wrist.step(.1, false), false, 'the watch need not redraw until a tick')
  s.watch.time = '12:35'
  assert.ok(wrist.step(4, true))
  assert.equal(wrist.pose.time, '12:35')
  wrist.step(.3, false)
  assert.ok(!wrist.active && label.hidden)
  wrist.toggle()
  wrist.step(.45, false)
  wrist.toggle()
  wrist.step(.1, false)
  assert.ok(wrist.pose.lift < 1)
  wrist.step(.2, false)
  assert.equal(wrist.pose, null)
  assert.equal(s.food, 'thermos')
})

test('reduced motion skips the lift, a modal or another gesture cancels the glance', () => {
  const { s, wrist, label } = walk()
  wrist.toggle()
  wrist.step(.01, false, true)
  assert.equal(wrist.pose.lift, 1)
  wrist.step(.01, true, false, true)
  assert.ok(label.hidden)
  for (const conflict of ['binoculars', 'wave', 'climb', 'seat', 'target']) {
    s[conflict] = { cycle: true }
    wrist.toggle()
    wrist.step(.01, true, true)
    assert.ok(!wrist.active && label.hidden, conflict)
    delete s[conflict]
  }
})

test('only a complete glance at a working story watch records the date', () => {
  const { s, wrist, bag, worn } = walk()
  const seen = [], learned = []
  bag.observeDate = day => seen.push(day)
  bag.learn = entry => learned.push(entry)
  wrist.toggle()
  wrist.step(.1, false)
  wrist.step(.3, false, false, true)
  wrist.toggle()
  s.climb = {}
  wrist.step(.4, false)
  delete s.climb
  for (const watch of [null, dialId]) {
    worn.watch = watch
    wrist.toggle()
    wrist.step(.4, false)
    wrist.clear()
  }
  assert.deepEqual(seen, [])
  assert.deepEqual(learned, [])
  worn.watch = 'watch'
  wrist.toggle()
  wrist.step(.1, true)
  assert.deepEqual(seen, [])
  wrist.step(.3, true)
  s.watch.time = '12:35'
  wrist.step(.2, true)
  assert.deepEqual(seen, [3])
  wrist.clear()
  s.watch.day++
  worn.watch = dialId
  bag.dial = 1
  wrist.toggle()
  wrist.step(.01, false, true)
  assert.deepEqual(seen, [3, 4])
  assert.deepEqual(learned, ['watch', 'watch'])
})

test('the wrist reads only equipped gear, and Explore uses the local clock', () => {
  const { s, worn, bag, wrist, label } = walk()
  delete worn.watch
  wrist.toggle()
  wrist.step(.4, false)
  assert.equal(label.dataset.wrist, 'empty')
  assert.equal(label.querySelector('time').textContent, '')
  assert.ok(label.querySelector('span').textContent)
  worn.watch = dialId
  wrist.step(.1, false)
  assert.equal(wrist.pose.time, '--:--')
  assert.ok(label.querySelector('span').textContent)
  bag.dial = 1
  wrist.step(.1, false)
  assert.equal(wrist.pose.time, '12:34')
  assert.equal(label.querySelector('span').textContent, '')
  delete s.watch
  worn.watch = 'watch'
  const local = () => new Date().toTimeString().slice(0, 5)
  const before = local()
  wrist.step(.1, false)
  assert.ok([before, local()].includes(wrist.pose.time))
  wrist.step(4, false)
  assert.equal(wrist.pose, null)
})

test('only watching an uninterrupted cycle records the rhythm, with separate evidence for borrowed time', () => {
  const { s, wrist, bag, worn, label } = walk()
  const learned = [], friends = []
  bag.learn = id => learned.push(id)
  bag.watchGrade = 1
  s.watch = storyClock({ localStorage: new Map() }, () => bag.watchGrade, () => friends)
  const glimpse = (seconds = 0) => {
    s.watch.step(seconds, false)
    wrist.step(.05, true, true)
    return wrist.pose?.tick % wrist.pose?.beats
  }
  const beat = 5 / 6
  wrist.toggle()
  assert.equal(glimpse(), 0)
  assert.equal(glimpse(beat), 1)
  assert.deepEqual(learned, ['watch'])
  wrist.clear()
  wrist.toggle()
  glimpse()
  s.watch.set('night')
  assert.equal(glimpse(), 0)
  assert.equal(glimpse(beat), 1)
  assert.ok(!learned.includes('watch-two'))
  assert.equal(glimpse(beat), 0)
  assert.equal(learned.at(-1), 'watch-two')
  assert.match(label.querySelector('time').ariaLabel, /Два|Two/)
  friends.push({ watchTier: 2 })
  glimpse()
  assert.equal(wrist.pose.beats, 3)
  assert.deepEqual([glimpse(beat), glimpse(beat), glimpse(beat)], [1, 2, 0])
  assert.equal(learned.at(-1), 'watch-together')
  assert.ok(!learned.includes('watch-three'))
  friends[0].busy = 'away'
  glimpse()
  assert.equal(wrist.pose.beats, 2)
  bag.watchGrade = 2
  glimpse()
  for (let i = 0; i < 3; i++) glimpse(beat)
  assert.equal(learned.at(-1), 'watch-three')
  worn.watch = dialId
  bag.dial = 1
  glimpse()
  assert.equal(wrist.pose.beats, undefined)
  assert.equal(watchLights(s.watch, 2, false).tick, undefined)
  assert.equal(watchLights(s.watch, 0, true), undefined)
  assert.equal(watchLights(null, 2, true), undefined)
})

test('the lamp advances with the town clock, reusing the face between beats', () => {
  const watch = new Group(), marks = []
  const ink = { fillRect(x, y, w, h) { if (y > 245) marks.push([x, y, w, h]) }, fillText() {} }
  const draw = watchCase(watch, { getContext: () => ink })
  for (const beats of [2, 3]) {
    for (let beat = 0; beat < beats; beat++) {
      marks.length = 0
      const frame = { wrist: 'watch', time: '12:34', day: 1, tick: beat, beats }
      draw(frame)
      draw({ ...frame })
      assert.equal(marks.length, 2 * beats - 1)
      const hollow = marks.filter(m => m[1] === 253)
      const bars = marks.filter(m => m[1] === 249)
      assert.equal(bars.length, beats)
      assert.deepEqual(bars.filter(b => !hollow.some(h => h[0] === b[0] + 4)), [bars[beat]])
    }
  }
})

test('the display stays in view on wide and narrow screens and keeps its texture between minutes', () => {
  const { s, wrist } = walk()
  const camera = new PerspectiveCamera(73, 1, .12, 6400)
  const show = wristView(camera)
  wrist.toggle()
  wrist.step(.4, false)
  show(wrist.pose, 0, s)
  let glass
  camera.traverse(node => { if (node.material?.map?.isCanvasTexture) glass = node })
  const texture = glass.material.map, revision = texture.version
  for (const [aspect, fov] of [[.48, 73], [1.77, 73], [2.3, 47], [1.3, 92]]) {
    camera.aspect = aspect
    camera.fov = fov
    camera.updateProjectionMatrix()
    show(wrist.pose, 0, s)
    camera.updateMatrixWorld()
    const vertices = glass.geometry.attributes.position
    const points = Array.from({ length: vertices.count }, (_, i) =>
      new Vector3().fromBufferAttribute(vertices, i).applyMatrix4(glass.matrixWorld).project(camera))
    for (const { x, y, z } of points) assert.ok(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1)
    assert.ok((points[1].x - points[0].x) * Math.max(1, aspect) > .3, 'readable width')
    assert.ok(points[0].y > points[2].y, 'right way up')
  }
  assert.equal(texture.version, revision)
  show({ ...wrist.pose, time: '12:35' }, 0, s)
  assert.ok(texture.version > revision)
  show(null)
  assert.ok(!camera.children[0].visible)
})
