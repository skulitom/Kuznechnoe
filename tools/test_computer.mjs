// Checks for the computer in the study: where it can be used from, its files,
// and the rules of its programs.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { apartment } from '../src/apartment.js'
import { windowInView } from '../src/casements.js'
import { monitorGlass, nearComputer } from '../src/computer.js'
import { fileStore, tidyName } from '../src/desktopFiles.js'
import { calculator, levels, minefield } from '../src/desktopGames.js'
import { flatDepth, flatStep, monitor } from '../src/flatPlan.js'
import { forageSounds } from '../src/forageSound.js'
import { pointerDrag } from '../src/pointerDrag.js'
import { halfWidth, rise, stairBay, stairPoint } from '../src/stairPlan.js'

test('a window or brush follows the finger that picked it up and stops on interruption', () => {
  const surface = new EventTarget(), captured = new Set(), moves = []
  surface.setPointerCapture = id => captured.add(id)
  surface.hasPointerCapture = id => captured.has(id)
  pointerDrag(surface, e => {
    if (e.clientX < 0) return // a window button, or the paint bucket
    return step => moves.push([e.pointerId, step.clientX])
  })
  function send(type, pointerId, clientX, other = {}) {
    surface.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, buttons: 1, button: 0, ...other }))
    if (['pointerup', 'pointercancel', 'lostpointercapture'].includes(type)) captured.delete(pointerId)
  }
  send('pointerdown', 0, 2)
  send('pointerdown', 1, 200)
  send('pointermove', 1, 201)
  send('pointerup', 1, 202)
  send('pointermove', 0, 4)
  send('pointercancel', 0, 5)
  send('pointermove', 0, 6)
  assert.deepEqual(moves, [[0, 4]])

  send('pointerdown', 2, 3)
  captured.delete(2) // another element took capture before the first move
  send('pointermove', 2, 8)
  send('pointerdown', 2, 3)
  captured.delete(2)
  send('pointerdown', 3, 20)
  send('lostpointercapture', 2, 7)
  send('pointermove', 3, 30)
  send('pointerup', 3, 31)
  send('pointerdown', 4, -1)
  send('pointerdown', 5, 3, { button: 2 })
  assert.equal(captured.size, 0)
  assert.deepEqual(moves, [[0, 4], [3, 30]])

  // Releasing left while right stays down can fire a move instead of up.
  send('pointerdown', 6, 1)
  send('pointermove', 6, 2, { pointerType: 'mouse', buttons: 2 })
  send('pointermove', 6, 3)
  assert.equal(moves.length, 2)
})

const look = (u, d, heading, pitch) => {
  const [x, z] = stairPoint(halfWidth + u, -flatDepth - d)
  return { x, z, stairStep: flatStep, mode: 'walk', yaw: -stairBay.angle - heading, pitch }
}
// Stand somewhere in the study and look at a point of the monitor's plane.
const at = (u, d, x, y) => {
  const reach = Math.hypot(x - u, monitor.d - d)
  return look(u, d, Math.atan2(x - u, monitor.d - d), Math.atan2(1.62 - y, reach))
}

test('the computer is offered to somebody looking at its screen, and the window above it is not lost', () => {
  for (const [u, d] of [[monitor.x, -2.8], [4.2, -2.7], [5.3, -2.5]]) {
    assert.ok(nearComputer(at(u, d, monitor.x, monitor.y)), `from ${u}, ${d}`)
    assert.ok(nearComputer(at(u, d, monitor.x, monitor.y), true))
    const keyboard = at(u, d, monitor.x, .8)
    assert.ok(nearComputer(keyboard))
    assert.ok(!nearComputer(keyboard, true))
    const above = at(u, d, monitor.x, monitor.y + 0.4)
    assert.ok(!nearComputer(above))
    assert.equal(windowInView(above), 'computer')
    assert.ok(!nearComputer(at(u, d, monitor.x + 0.8, monitor.y)))
  }
  const here = at(monitor.x, -2.8, monitor.x, monitor.y)
  assert.ok(!nearComputer({ ...here, mode: 'map' }))
  assert.ok(!nearComputer({ ...here, stairStep: flatStep + 16 }))
  assert.ok(!nearComputer({ ...here, seat: 'studySofa' }))
  assert.ok(!nearComputer(look(monitor.x, -2.8, 0, 0.4)))
  assert.ok(!nearComputer(at(monitor.x, -1.2, monitor.x, monitor.y)), 'too far away')
})

test('the lit screen lies on the glass of the monitor', () => {
  const flat = new THREE.Group(), scene = new THREE.Scene(), base = stairBay.sill + flatStep * rise
  apartment(flat, () => new THREE.Texture())
  const [x, z] = stairPoint(halfWidth, -flatDepth)
  flat.position.set(x, base, z)
  flat.rotation.y = -stairBay.angle
  flat.updateMatrixWorld()
  const had = globalThis.document
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }) }
  let drawn = 0
  const glass = monitorGlass(scene)
  glass.show(false)
  assert.equal(scene.children.length, 0, 'nothing is made until the computer is on')
  glass.show(() => drawn++)
  globalThis.document = had
  const [lit] = scene.children
  scene.updateMatrixWorld()
  assert.ok(drawn === 1 && lit.visible)
  const [ex, ez] = stairPoint(halfWidth + 4.4, -flatDepth + 2.8), eye = new THREE.Vector3(ex, base + 1.62, ez)
  for (const u of [-0.48, 0, 0.48]) for (const v of [-0.48, 0, 0.48]) {
    const target = lit.localToWorld(new THREE.Vector3(u * monitor.width, v * monitor.height, 0))
    const ray = new THREE.Raycaster(eye, target.clone().sub(eye).normalize())
    const [front] = ray.intersectObject(lit), [behind] = ray.intersectObject(flat)
    assert.ok(front && behind, `seen at ${u}, ${v}`)
    const gap = behind.distance - front.distance
    assert.ok(gap > 0.001 && gap < 0.012, `${gap} in front of the glass at ${u}, ${v}`)
  }
  glass.show(false)
  assert.ok(!lit.visible)
})

const steady = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
test('the first cell of Minesweeper is always clear and every field can be finished', () => {
  for (const [name, level] of Object.entries(levels)) for (let n = 1; n <= 60; n++) {
    const field = minefield(level, steady(n * 97)), first = (n * 31) % field.size
    field.dig(first)
    assert.equal(field.cell(first).near, 0, name)
    const cells = Array.from({ length: field.size }, (_, i) => i)
    assert.equal(cells.filter(i => field.cell(i).mine).length, level.mines)
    for (const i of cells) if (!field.cell(i).mine) field.dig(i)
    assert.equal(field.state, 'won')
    assert.ok(cells.every(i => field.cell(i).open !== field.cell(i).mine))
  }
})

test('marks protect a cell, a number opens its neighbours, and a mine ends the game', () => {
  const field = minefield(levels.easy, steady(11)), cells = Array.from({ length: field.size }, (_, i) => i)
  field.mark(0)
  assert.equal(field.unmarked, 9)
  field.dig(0)
  assert.equal(field.state, 'ready')
  field.mark(0)
  field.dig(40)
  const mines = cells.filter(i => field.cell(i).mine)
  for (const i of mines) field.mark(i)
  assert.equal(field.unmarked, 0)
  for (let turn = 0; turn < 81 && field.state === 'playing'; turn++) for (const i of cells) if (field.cell(i).near) field.chord(i)
  assert.ok(field.state === 'won' || cells.some(i => !field.cell(i).open && !field.cell(i).mine))
  const other = minefield(levels.easy, steady(5))
  other.dig(40)
  const mine = cells.find(i => other.cell(i).mine)
  other.dig(mine)
  assert.equal(other.state, 'lost')
  other.mark(mine === 0 ? 1 : 0)
  assert.equal(other.unmarked, 10)
})

test('the calculator does sums the way a desk calculator does', () => {
  const sum = keys => {
    const c = calculator()
    for (const key of keys.split(' ')) c.press(key)
    return c.failed ? 'error' : c.shown
  }
  for (const [keys, answer] of [
    ['1 2 + 3 =', '15'], ['2 + 3 * 4 =', '20'], ['. 1 + . 2 =', '0.3'], ['5 minus + 8 =', '3'], ['9 root', '3'], ['8 over', '0.125'],
    ['2 + 3 = = =', '11'], ['2 0 0 + 1 0 % =', '220'], ['1 2 3 back back', '1'], ['7 CE 8 + 1 =', '9'], ['6 / 0 =', 'error'], ['6 / 0 = 4', '4'],
    ['4 minus root', 'error'], ['5 + * 3 =', '15'], ['1 / 3 = * 3 =', '1'], ['1 . . 5', '1.5'], ['0 0 7', '7'],
  ]) assert.equal(sum(keys), answer, keys)
})

test('files survive in the browser, and a full or forbidden store is reported', () => {
  const kept = {}, shelf = { getItem: k => kept[k] ?? null, setItem: (k, v) => { kept[k] = v } }
  const files = fileStore(() => shelf), before = files.list().length
  assert.ok(before)
  const { file } = files.save({ kind: 'text', name: 'Дела', data: 'Полить цветы' })
  files.save({ id: file.id, kind: 'text', name: 'Дела', data: 'Полить цветы и покормить кошку' })
  assert.equal(files.list().length, before + 1)
  files.background = file.id
  assert.ok(files.record('easy', 40) && !files.record('easy', 55) && files.record('easy', 31))
  const again = fileStore(() => shelf)
  assert.equal(again.find(file.id).data, 'Полить цветы и покормить кошку')
  assert.equal(again.best('easy'), 31)
  again.bin(file.id)
  assert.equal(again.background, null)
  assert.deepEqual(again.list(true).map(f => f.name), ['Дела'])
  again.restore(file.id)
  assert.equal(again.list(true).length, 0)
  again.bin(file.id)
  again.empty()
  assert.equal(fileStore(() => shelf).find(file.id), undefined)

  const full = fileStore(() => ({ getItem: () => null, setItem() { throw new Error('quota') } })), count = full.list().length
  assert.ok(full.save({ kind: 'text', name: 'a', data: 'b' }).full)
  assert.equal(full.list().length, count)
  assert.ok(fileStore(() => { throw new Error('denied') }).list().length)
  const broken = { getItem: () => '{"files":[{"id":1,"kind":"picture","name":"x","data":"https://example.com/a.png"},{"id":"2"}]}', setItem() {} }
  assert.equal(fileStore(() => broken).list().length, 0)
  assert.equal(tidyName('  Дела: на/завтра?  '), 'Дела назавтра')
})

test('saving a still-open document after emptying the bin cannot replace a newer file', () => {
  for (const kind of ['text', 'picture']) {
    let raw = null
    const open = () => fileStore(() => ({ getItem: () => raw, setItem: (_, value) => { raw = value } }))
    const files = open()
    const { file } = files.save({ kind: 'text', name: 'Draft', data: 'First' })
    files.bin(file.id)
    files.empty()
    const data = kind === 'picture' ? 'data:image/png;base64,AA==' : 'Second'
    const newer = files.save({ kind, name: 'Newer', data }).file
    const edited = files.save({ ...file, data: 'Edited' }).file
    const reopened = open()
    assert.notEqual(file.id, newer.id)
    assert.notEqual(edited.id, newer.id)
    assert.equal(reopened.find(newer.id).data, data)
    assert.equal(reopened.find(edited.id).data, 'Edited')
    reopened.bin(edited.id)
    reopened.empty()
    assert.notEqual(open().save({ kind: 'text', name: 'Later', data: 'Third' }).file.id, edited.id)
  }
})

test('study computers in two tabs preserve unrelated work, scores and both edits to one note', () => {
  let raw = null
  const open = () => fileStore(() => ({ getItem: () => raw, setItem: (_, value) => { raw = value } }))
  const a = open()
  const note = { kind: 'text', name: 'Directions', data: 'Station' }
  const { id } = a.save(note).file
  const b = open()
  const before = b.find(id)
  a.save({ ...note, id, data: 'Left' })
  const picture = a.save({ kind: 'picture', name: 'Lake', data: 'data:image/png;base64,AA==' }).file
  a.background = picture.id
  a.record('easy', 13)
  const other = b.save({ ...note, name: 'Ticket' }).file
  assert.notEqual(other.id, picture.id)
  assert.equal(b.record('easy', 25), false)
  const copy = b.save({ ...note, id, original: before.data, data: 'Right' }).file
  assert.notEqual(copy.id, id)
  assert.notEqual(copy.name, note.name)
  b.save({ ...copy, original: copy.data, data: 'Far right' })
  a.bin(other.id)
  b.restore(other.id)
  const c = open()
  assert.equal(c.find(id).data, 'Left')
  assert.equal(c.find(copy.id).data, 'Far right')
  assert.equal(c.find(other.id).binned, undefined)
  assert.equal(c.background, picture.data)
  assert.equal(c.best('easy'), 13)
  assert.equal(c.list().length, 6)
})

test('a failed read never lets the starter documents overwrite the real ones', () => {
  let raw = null, denied = false
  const open = () => fileStore(() => ({
    getItem() {
      if (denied) throw new Error('temporarily unavailable')
      return raw
    },
    setItem: (_, value) => { raw = value },
  }))
  const note = { kind: 'text', name: 'Paper', data: 'Do not lose' }
  const { id } = open().save(note).file
  const saved = raw
  denied = true
  const a = open(), b = open()
  assert.ok(a.save(note).unavailable)
  a.record('easy', 10)
  a.bin(1)
  a.empty()
  assert.equal(raw, saved)
  denied = false
  assert.ok(a.record('easy', 20))
  const other = b.save({ ...note, data: 'Another' }).file
  assert.equal(open().find(id).data, note.data)
  assert.equal(open().find(other.id).data, 'Another')
  assert.equal(open().best('easy'), 20)
})

test('emptying a full bin frees space without deleting another tab’s unseen files', () => {
  let raw = null, limit = Infinity
  const open = () => fileStore(() => ({
    getItem: () => raw,
    setItem(_, value) {
      if (value.length > limit) throw new Error('quota')
      raw = value
    },
  }))
  const a = open()
  const { id } = a.save({ kind: 'text', name: 'Bulky', data: '0'.repeat(5000) }).file
  limit = raw.length
  a.bin(id)
  a.empty()
  assert.equal(open().find(id), undefined)
  a.bin(1)
  const b = open()
  b.bin(2)
  a.empty()
  assert.deepEqual(open().list(true).map(f => f.id), [2])
})

test('the computer has its sounds', () => {
  for (const kind of ['welcome', 'goodbye', 'notice']) assert.ok(forageSounds.includes(kind))
})
