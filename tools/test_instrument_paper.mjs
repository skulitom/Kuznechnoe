import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { instrumentTarget, readInstrument } from '../src/instrumentPaper.js'
import { english, toggleLanguage } from '../src/language.js'
import { pickerBlocks, watchPost } from '../src/pickerPlan.js'
import { feederAt, level, powerHouse } from '../src/powerHousePlan.js'
import { clues } from '../src/questTracker.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

test('the log is on the back at both stations, only while the station is present', () => {
  for (const season of [1, 3]) {
    const at = watchPost(season), pose = { at, visible: true }
    const stand = d => ({ mode: 'walk', season, x: at.board.x - d * Math.sin(at.yaw), z: at.board.z - d * Math.cos(at.yaw) })
    const read = (s, off = 0) => instrumentTarget(s, 20.77, { picker: { pose }, H: () => 19 }, () => off)
    const rear = stand(1.35)
    assert.ok(!pickerBlocks(season, rear.x, rear.z))
    assert.equal(read(rear).what, 'calls')
    for (const state of [stand(-1), stand(3), { ...rear, mode: 'map' }, { ...rear, binoculars: true }])
      assert.equal(read(state), undefined)
    assert.equal(read(rear, .3), undefined)
    pose.visible = false
    assert.equal(read(rear), undefined)
    pose.visible = true
    play('explore')
    assert.equal(read(rear), undefined)
    play('tuesday')
  }
})

test('the wiring card does not intercept a look at the switch or needle', () => {
  const [x, z] = powerHouse.point(3.44, 2.07), eye = level + 1.77
  const dx = x - feederAt.x, dz = z - feederAt.z
  const aim = (down, state) => instrumentTarget({ mode: 'walk', x, z, yaw: Math.atan2(dx, dz),
    pitch: Math.atan2(eye - feederAt.y + down, Math.hypot(dx, dz)), ...state }, eye)
  for (const [state, what] of [[{}, 'test'], [{ strandPower: true }, 'connect'], [{ feederOn: true }, 'read']]) {
    assert.equal(aim(0, state).what, what)
    assert.equal(aim(.215, state).what, 'yard')
  }
  play('explore')
  assert.equal(aim(.215), undefined)
})

test('the close-up follows the exchange live, and stops updating when closed', t => {
  const original = globalThis.requestAnimationFrame
  t.after(() => { globalThis.requestAnimationFrame = original })
  let next, note
  globalThis.requestAnimationFrame = fn => { next = fn }
  const drawn = []
  const g = { fillRect() {}, fillText(text) { drawn.push(text) } }
  const page = { isConnected: true, getContext: () => g, setAttribute(_, text) { note = text } }
  const modal = { open: true, querySelector: () => page }, s = { season: 1 }
  readInstrument('calls', s, modal, () => {})
  assert.match(note, /лисичек|chanterelles/)
  s.foldOn = true
  next()
  assert.match(note, /7:20/)
  s.surveyOn = true
  next()
  assert.match(note, /Часы пошли назад|Clock running backwards/)
  assert.doesNotMatch(note, /гранита|granite/)
  const initial = english
  t.after(() => { if (english !== initial) toggleLanguage() })
  for (const cut of [clues.left, clues.right]) {
    s.discoveries = clues.dispatch | cut
    next()
    assert.match(note, english ? /sample of granite/ : /из гранита/i)
    assert.equal(drawn.slice(-4, -1).join(' '), note)
    toggleLanguage()
    next()
    assert.match(note, english ? /sample of granite/ : /из гранита/i)
    s.discoveries = clues.dispatch
    next()
    assert.match(note, english ? /Clock running backwards/ : /Часы пошли назад/)
  }
  modal.open = false
  const last = next
  next = undefined
  last()
  assert.equal(next, undefined)
})

test('the enlarged card draws the printed red wire and both yellow contacts from the mounted model', () => {
  const colors = new Set(), contacts = new Set()
  let x
  const g = {
    setTransform() {}, beginPath() {}, moveTo(point) { x = point }, lineTo() {}, closePath() {}, stroke() {},
    fill() {
      colors.add(this.fillStyle)
      if (this.fillStyle === 'rgb(195,150,71)') contacts.add(Math.round(x * 1000))
    },
  }
  const page = { getContext: () => g, setAttribute() {} }
  readInstrument('yard', {}, { querySelector: () => page }, () => {})
  assert.ok(contacts.has(-91) && contacts.has(-28))
  assert.ok(colors.has('rgb(186,57,39)'))
  assert.ok(colors.has('rgb(53,47,39)'))
  assert.ok(colors.has('rgb(255,236,192)'))
})
