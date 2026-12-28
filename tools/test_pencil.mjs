import assert from 'node:assert/strict'
import test from 'node:test'
import { acceptFax } from './tokenFixture.mjs'
import { faxArt } from '../src/faxArt.js'
import { claimNote, firstLead } from '../src/claimDesk.js'
import { pencilLimit, readPencil } from '../src/claimPlan.js'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { carbonLabel, drawPencil, pencilStrip } from '../src/pencil.js'
import { pocket } from '../src/pocket.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => play('explore'))

const point = (x, y) => y * 256 + x
const sample = [point(0, 0), point(32, 53), point(255, 63), -1, point(111, 9)]
const source = '118541,11423', reply = '118830,11534'
const note = bag => claimNote(bag, () => '')

function file(initial = {}) {
  let data = JSON.stringify(initial)
  const disk = {
    getItem: () => data,
    setItem(_, row) {
      if (this.full) throw new Error('Storage full')
      data = row
    },
  }
  return { disk, load: () => pocket(undefined, () => disk, null) }
}

test('the same private strokes recur on the duplicate, the still frame and the second sheet through dawn', t => {
  const original = english
  t.after(() => { if (english !== original) toggleLanguage() })
  const { load } = file(), line = sample.slice()
  const first = load()
  first.observeDate(1)
  assert.ok(first.fileClaim('fish', source, line))
  line[0] = 100
  first.pencil.length = 0
  first.state().pencil[0] = 3
  assert.deepEqual(first.pencil, sample)
  const posted = load()
  assert.ok(note(posted).includes(carbonLabel(sample)))
  assert.doesNotMatch(note(posted), /СОЛНЫШКО/)
  assert.ok(!posted.fileClaim('copy', source, [5]))
  assert.ok(posted.fileClaim('copy', reply, [5]))
  const copy = load()
  assert.deepEqual(copy.pencil, sample)
  for (const en of [true, false]) {
    if (en !== english) toggleLanguage()
    const sheet = note(copy)
    assert.match(sheet, /СОЛНЫШКО/)
    assert.match(sheet, en ? /My pencil mark/ : /Моя пометка/)
    assert.match(sheet, /d="M0 0h\.01L32 53L255 63M111 9h\.01"/)
    assert.match(firstLead(copy, 1).detail[en ? 1 : 0], en ? /drawing/ : /рисунок/)
  }
  assert.ok(!copy.fileClaim('tune', 5) && copy.fileClaim('tune', 8))
  const tuned = load()
  assert.equal(tuned.claimStage, 'tuned')
  assert.ok(tuned.takePaper('duplicate', reply) && tuned.fileClaim('feed') && acceptFax(tuned))
  assert.equal(tuned.claimStage, 'pending')
  assert.ok(!tuned.takeToken() && !tuned.liftSlip(1))
  assert.doesNotMatch(note(tuned), /deskStamp/)
  assert.match(faxArt(tuned), /05:59/)
  assert.ok(faxArt(tuned).includes(carbonLabel(sample)))
  assert.ok(note(tuned).includes(carbonLabel(sample)))
  tuned.nextDay()
  const second = load()
  assert.ok(second.observeDate(2))
  assert.equal(second.claimStage, 'return')
  assert.ok(note(second).includes(carbonLabel(sample)))
  assert.ok(!second.takeToken() && second.liftSlip(2))
  assert.ok(note(load()).includes(carbonLabel(sample)))
  assert.ok(second.takeToken() && second.studyToken() && second.installChip())
  assert.equal(note(load()), '')
  load().nextDay()
  assert.ok(load().neural)
  assert.deepEqual(load().pencil, sample)
  assert.equal(file().load().pencil, undefined)
})

test('a failed write rolls back the claim, drawing and learned clue, leaving each action retryable', () => {
  const { disk, load } = file()
  const bag = load()
  bag.observeDate(1)
  for (const args of [['read'], ['pine', source, sample], ['copy', reply], ['tune', 5]]) {
    const before = bag.state(), stored = disk.getItem()
    disk.full = true
    assert.equal(bag.fileClaim(...args), false)
    assert.deepEqual(bag.state(), before)
    assert.equal(disk.getItem(), stored)
    assert.deepEqual(bag.claim, load().claim)
    assert.deepEqual(bag.pencil, load().pencil)
    disk.full = false
    assert.ok(bag.fileClaim(...args))
  }
  assert.ok(bag.takePaper('duplicate', reply) && bag.fileClaim('feed') && acceptFax(bag))
  disk.full = true
  assert.ok(!bag.liftSlip(2))
  assert.equal(bag.claimStage, 'pending')
  assert.deepEqual(bag.pencil, sample)
  assert.ok(!bag.knows('fold') && !bag.takeToken())
  disk.full = false
  assert.ok(bag.liftSlip(2))
  assert.deepEqual(load().pencil, sample)
})

test('old and new unstroked envelopes take the same route, without inventing a drawing', () => {
  const claim = { stage: 'posted', source, mark: 'moon' }
  for (const initial of [{}, { claim }]) {
    const { load } = file(initial)
    if (!initial.claim) assert.ok(load().fileClaim('moon', source))
    assert.ok(load().fileClaim('copy', reply))
    const copy = load()
    assert.doesNotMatch(note(copy), /carbonLabel/)
    assert.doesNotMatch(firstLead(copy, 1).detail.join(' '), /мой рисунок|my drawing/i)
    assert.ok(copy.fileClaim('tune', 2))
    assert.ok(copy.takePaper('duplicate', reply) && copy.fileClaim('feed') && acceptFax(copy))
    copy.observeDate(1)
    copy.nextDay()
    assert.ok(load().liftSlip(2))
    assert.equal(load().pencil, undefined)
    assert.ok(!Object.hasOwn(load().state(), 'pencil'))
  }
})

test('bad pencil records and orphan drawings cannot create a mark or inject SVG', () => {
  const claim = { stage: 'copy', source, mark: 'pine' }
  for (const line of [null, 'M0 0', {}, [], [3.5], [true], [null], [NaN], [Infinity], ['</svg>'], [-2], [16384],
    [-1, 1], [1, -1], [7, -1, -1, 8], Array(pencilLimit + 1).fill(0)]) {
    assert.equal(readPencil(line), undefined)
    assert.equal(carbonLabel(line), '')
    const loaded = file({ claim, pencil: line }).load()
    assert.deepEqual(loaded.claim, claim)
    assert.equal(loaded.pencil, undefined)
    assert.doesNotMatch(note(loaded), /carbonLabel/)
  }
  assert.equal(file({ pencil: sample }).load().pencil, undefined)
  const fresh = file().load()
  assert.ok(fresh.fileClaim('fish', source, ['bad']))
  assert.equal(fresh.pencil, undefined)
  play('explore')
  assert.equal(file({ claim, pencil: sample }).load().pencil, undefined)
})

function strip() {
  const path = {}, tip = {}, undo = { disabled: true, click() { this.onclick() } }
  const attrs = { setAttribute(k, v) { this[k] = v }, toggleAttribute(k, v) { this[k] = v } }
  Object.assign(path, attrs)
  Object.assign(tip, attrs)
  const paper = {
    ...attrs,
    addEventListener(type, handle) { this['on' + type] = handle },
    createSVGPoint: () => ({ matrixTransform(fn) { return fn(this) } }),
    getScreenCTM: () => ({ inverse: () => p => ({ x: (p.x - 10) / 2, y: (p.y - 20) / 2 }) }),
    setPointerCapture(id) { this.captured = id },
    hasPointerCapture(id) { return this.captured === id },
    querySelector: key => ({ path, circle: tip })[key],
  }
  const line = drawPencil({ querySelector: key => ({ '[data-pencil]': paper, '[data-undo-pencil]': undo })[key] })
  const pointer = (type, x, y, pointerId = 1, button = 0) => paper['on' + type]({
    type, clientX: 10 + 2 * x, clientY: 20 + 2 * y, pointerId, button,
  })
  const key = (key, repeat = false) => {
    let prevented = false
    paper.onkeydown({ key, repeat, preventDefault() { prevented = true }, stopPropagation() {} })
    return prevented
  }
  return { paper, path, undo, tip, line, pointer, key }
}

test('dragging uses the paper bounds, ignores a second finger and undoes one stroke at a time', () => {
  const { paper, path, pointer, line, undo } = strip()
  pointer('pointerdown', 2, 2, 1, 2)
  assert.deepEqual(line, [])
  pointer('pointerdown', -4, -3)
  assert.equal(paper.captured, 1)
  pointer('pointermove', 1, 1)
  pointer('pointerdown', 55, 20, 2)
  pointer('pointerup', 46, 20, 2)
  pointer('pointermove', 32, 53)
  pointer('pointerup', 280, 88)
  pointer('pointerdown', 111, 9)
  pointer('pointercancel', 111, 9)
  pointer('pointermove', 72, 50)
  assert.deepEqual(line, sample)
  assert.ok(carbonLabel(sample).includes(path.d))
  undo.click()
  assert.deepEqual(line, sample.slice(0, 3))
  undo.click()
  assert.ok(!line.length && !path.d && undo.disabled)
})

test('losing the pencil does not leave marks on hover or lock out keyboard drawing', () => {
  const { paper, pointer, line, key, undo } = strip()
  pointer('pointerdown', 2, 4)
  paper.captured = undefined
  pointer('pointermove', 14, 12)
  assert.deepEqual(line, [point(2, 4)])
  assert.ok(key('ArrowRight') && key(' '))
  assert.deepEqual(line, [point(2, 4), -1, point(6, 4)])
  pointer('pointerdown', 22, 15)
  pointer('pointermove', 32, 14)
  undo.click()
  pointer('pointerup', 40, 10)
  assert.deepEqual(line, [point(2, 4), -1, point(6, 4)], 'lifting after Undo cannot put a stroke back')
})

test('keyboard drawing, single dots and undo remain usable at the stroke limit', () => {
  const { key, tip, paper, line } = strip()
  assert.match(pencilStrip(() => ''), /tabindex="0"/)
  assert.ok(!key('Tab') && key('ArrowLeft') && !line.length)
  assert.ok(key('Enter') && key('Enter', true) && tip['data-down'])
  assert.ok(key('ArrowUp') && key(' '))
  assert.deepEqual(line, [point(124, 32), point(124, 28)])
  key(' ')
  key(' ')
  assert.deepEqual(line.slice(-2), [-1, point(124, 28)])
  key('Backspace')
  key('Enter')
  for (let i = 0; i < pencilLimit * 2; i++) key(i % 2 ? 'ArrowRight' : 'ArrowLeft')
  assert.equal(line.length, pencilLimit)
  assert.ok(paper['data-full'])
  assert.deepEqual(readPencil(line), line)
  key('Backspace')
  assert.ok(!paper['data-full'])
  assert.deepEqual(line, [point(124, 32), point(124, 28)])
})
