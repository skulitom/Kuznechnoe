import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { layOut, notes, sketches } from '../src/notePlan.js'
import { notesView } from '../src/notes.js'
import { bounds } from '../src/walk.js'
import { installCanvas, paint } from './pageParts.mjs'

const at = id => notes.find(note => note.id === id)

test('there are plenty of notes, each with its own words in both languages', () => {
  assert.ok(notes.length >= 12)
  assert.equal(new Set(notes.map(note => note.id)).size, notes.length)
  for (const { id, words: [ru, en], x, y, z, face, paper } of notes) {
    assert.ok(/[а-я]/i.test(ru) && !/[a-z]/i.test(ru), id)
    assert.ok(/[a-z]/i.test(en) && !/[а-я]/i.test(en), id)
    assert.ok(x > bounds.west && x < bounds.east && z > bounds.north && z < bounds.south && y > 5 && y < 60 && Number.isFinite(face), id)
    assert.ok(['squared', 'lined', 'plain', 'card'].includes(paper), id)
  }
})

test('answers hang well away from what they answer', () => {
  for (const [one, two, far] of [['shed-keys', 'shed-found', 800], ['accordion', 'accordion-back', 800], ['garage', 'garage-back', 60], ['chess', 'chess-back', 60], ['bus', 'bus-came', 800]]) {
    const a = at(one), b = at(two)
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > far, `${one} and ${two}`)
  }
  assert.ok(at('singer-back').y - at('singer').y > 2.5, 'one floor up')
})

test('the landing records a meter reading and the job slip records the time the lights flickered', () => {
  const [meter, slip] = ['landing', 'boxes'].map(wall => sketches.find(n => n.wall === wall))
  assert.equal(meter.id, 'air')
  assert.equal(slip.id, 'call')
  assert.deepEqual(meter.words, ['ВТ 14 ИЮН · 00481', 'TU 14 JUN · 00481'])
  assert.deepEqual(slip.words, ['06:00 · Свет мигнул', '06:00 · Lights flickered'])
  for (const page of [meter, slip]) assert.ok(page.indoors && page.sketch && page.paper === 'squared')
})

test('the words fit on their paper and stay readable', () => {
  const measure = (text, size) => text.length * size * .56
  for (const { id, words } of notes) for (const text of words) {
    const { size, lines } = layOut(text, 266, 188, measure)
    assert.ok(size >= 22, `${id}: ${size}`)
    assert.ok(lines.length <= 6 && lines.every(line => measure(line, size) <= 266), id)
    assert.equal(lines.join(' '), text.replaceAll('/', ' '))
  }
  assert.deepEqual(layOut('one/two', 900, 900, measure).lines, ['one', 'two'])
})

test('the two games hang different sheets and redraw them in place in either language', t => {
  const before = globalThis.document, path = globalThis.Path2D
  t.after(() => {
    globalThis.document = before
    globalThis.Path2D = path
    play('explore')
    if (english) toggleLanguage()
  })
  installCanvas()
  const captions = [], strokes = []
  const pen = new Proxy(paint, { get(target, key) {
    if (key === 'fillText') return text => captions.push(text)
    if (key === 'stroke') return d => { if (d) strokes.push(d) }
    return target[key]
  } })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  assert.ok(sketches.length >= 3 && sketches.length < notes.length / 2)
  for (const [game, pages] of [['tuesday', sketches], ['explore', notes]]) {
    play(game)
    const meshes = [], show = notesView({ add: mesh => meshes.push(mesh) }, false)
    const here = { ...pages[0], mode: 'walk' }
    show({ ...here, mode: 'map' })
    assert.equal(meshes.length, 0)
    for (let i = 0; i < 2; i++) {
      captions.length = strokes.length = 0
      for (const note of pages) {
        show(here)
        assert.ok(/[а-яё]/i.test(note.words[0]) && /[a-z]/i.test(note.words[1]))
      }
      assert.equal(meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0), pages.length * 6)
      if (game === 'tuesday') {
        assert.deepEqual(captions, pages.map(p => p.words[i]))
        assert.ok(strokes.length > pages.length)
      } else assert.equal(strokes.length, 0)
      toggleLanguage()
    }
  }
})

test('opening the landing prepares just its indoor meshes, a page at a time', t => {
  const before = globalThis.document, path = globalThis.Path2D
  t.after(() => {
    globalThis.document = before
    globalThis.Path2D = path
    play('explore')
  })
  installCanvas()
  for (const [game, pages] of [['explore', notes], ['tuesday', sketches]]) {
    play(game)
    const meshes = [], show = notesView({ add: mesh => meshes.push(mesh) }, true)
    const here = { ...at('singer'), mode: 'walk' }
    for (const away of [{ ...here, mode: 'aerial' }, { ...here, x: here.x + 30 }, { ...at('bus'), mode: 'walk' }])
      assert.deepEqual(show.prepare(away).next(), { done: true, value: [] })
    const start = show.prepare(here)
    for (let i = 1; i < pages.length; i++) {
      assert.equal(start.next().done, false)
      assert.equal(meshes.length, 0)
    }
    const { done, value: ready } = start.next()
    assert.ok(done)
    assert.equal(ready.length, game === 'explore' ? 3 : 2)
    assert.ok(ready.every(mesh => mesh.material.isMeshBasicMaterial))
    assert.deepEqual(meshes.filter(mesh => mesh.visible), ready)
    assert.deepEqual(show.prepare(here).next(), { done: true, value: ready })
    show({ ...here, x: here.x + 30 })
    assert.ok(ready.every(mesh => !mesh.visible))
    show(here)
    assert.deepEqual(meshes.filter(mesh => mesh.visible), ready)
  }
})

test('ordinary first draw culls distant notes even when writing the sheet all at once', t => {
  const before = globalThis.document, path = globalThis.Path2D
  t.after(() => { globalThis.document = before; globalThis.Path2D = path })
  installCanvas()
  const meshes = [], show = notesView({ add: mesh => meshes.push(mesh) }, true)
  const bus = at('bus')
  show({ mode: 'walk', x: bus.x + 54, z: bus.z })
  assert.equal(meshes.filter(mesh => mesh.visible).length, 1)
  show({ mode: 'walk', x: bus.x + 56, z: bus.z })
  assert.ok(meshes.every(mesh => !mesh.visible))
})
