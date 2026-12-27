import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { scribbles, sketches, wallWords, wallWriting } from '../src/notePlan.js'
import { notesView, wallDetail } from '../src/notes.js'
import { bounds } from '../src/walk.js'
import { installCanvas, paint } from './pageParts.mjs'

const at = id => wallWriting.find(note => note.id === id)

test('eight bilingual scribbles are scattered among the story sketches', () => {
  assert.deepEqual(wallWriting, [...sketches, ...scribbles])
  assert.deepEqual(scribbles.map(n => [n.id, n.wall]), [
    ['knock', 'landing'], ['seat', 'tickets'], ['line', 'hall'], ['june', 'shed'],
    ['count', 'ruins'], ['hiss', 'landing'], ['witness', 'ruins'], ['reply', 'opposite'],
  ])
  assert.equal(new Set(wallWriting.map(note => note.id)).size, 12)
  for (const { id, words: [ru, en], x, y, z, face } of wallWriting) {
    assert.ok(/[а-яё]/i.test(ru) && /[a-z]/i.test(en) && !/[а-яё]/i.test(en), id)
    assert.ok(x > bounds.west && x < bounds.east && z > bounds.north && z < bounds.south && y > 5 && y < 60 && Number.isFinite(face), id)
  }
  for (const mark of scribbles) {
    assert.ok(mark.scribble && !mark.paper, mark.id)
    for (const other of wallWriting) if (mark !== other && mark.wall === other.wall)
      assert.ok(Math.hypot(mark.x - other.x, mark.y - other.y, mark.z - other.z) > .6, mark.id)
  }
})

test('the landing records a meter reading and the job slip records the time the lights flickered', () => {
  const [meter, slip] = ['landing', 'boxes'].map(wall => sketches.find(n => n.wall === wall))
  assert.equal(meter.id, 'air')
  assert.equal(slip.id, 'call')
  assert.deepEqual(meter.words, ['ВТ 14 ИЮН · 00481', 'TU 14 JUN · 00481'])
  assert.deepEqual(slip.words, ['06:00 · Свет мигнул', '06:00 · Lights flickered'])
  for (const page of [meter, slip]) assert.ok(page.indoors && page.sketch && page.paper === 'squared')
})

function view(t, still) {
  const before = globalThis.document, path = globalThis.Path2D
  t.after(() => {
    globalThis.document = before
    globalThis.Path2D = path
    play('explore')
    if (english) toggleLanguage()
  })
  installCanvas()
  play('tuesday')
  const meshes = [], show = notesView({ add: mesh => meshes.push(mesh) }, still)
  return { meshes, show }
}

test('Explore never prepares or draws wall writing', () => {
  play('explore')
  const show = notesView({ add: () => assert.fail('unexpected wall writing') }, true)
  for (const page of wallWriting) {
    const here = { ...page, mode: 'walk' }
    assert.deepEqual(show.prepare(here).next(), { done: true, value: [] })
    show(here)
  }
})

test('switching languages redraws the sketches and bare wall lettering on one texture', t => {
  const { meshes, show } = view(t, false)
  // A missing letter would silently draw an empty path in a browser.
  globalThis.Path2D = class {
    constructor(path) { assert.match(path, /^M/) }
  }
  const captions = []
  let strokes = 0, clears = 0, fills = 0
  const pen = new Proxy(paint, { get(target, key) {
    if (key === 'fillText') return text => captions.push(text)
    if (key === 'stroke') return path => { if (path) strokes++ }
    if (key === 'clearRect') return () => clears++
    if (key === 'fillRect') return () => fills++
    return target[key]
  } })
  globalThis.document = { createElement: () => ({ getContext: () => pen }) }
  const here = { ...at('call'), mode: 'walk' }
  show({ ...here, mode: 'map' })
  assert.equal(meshes.length, 0)
  let map, version
  for (let i = 0; i < 2; i++) {
    captions.length = 0
    for (const page of wallWriting) {
      strokes = clears = fills = 0
      show(here)
      assert.ok(strokes, page.id)
      if (page.scribble) {
        assert.ok(clears, page.id)
        assert.equal(fills, 0, page.id)
      }
    }
    assert.deepEqual(captions, sketches.map(p => p.words[i]))
    assert.equal(meshes.length, wallWriting.length)
    map ??= meshes[0].material.map
    for (const [j, { material }] of meshes.entries()) {
      assert.equal(material.map, map)
      assert.equal(material.transparent, !!wallWriting[j].scribble)
      assert.equal(material.depthWrite, !wallWriting[j].scribble)
    }
    if (i) assert.ok(map.version > version)
    version = map.version
    for (const { id } of scribbles.filter(note => note.id !== 'reply')) for (const time of ['06:17', '23:48', '19:05']) {
      wallDetail(at('witness'), { firstReading: { id, time, day: 1 }, watch: { day: 2 } })
    }
    const wallChalk = { day: 2, wiped: 3, line: [55, 73, -1, 4160] }
    for (const id of ['count', 'witness', 'reply']) wallDetail(at(id), { wallChalk, watch: { day: 4 } })
    toggleLanguage()
  }
})

test('chalk appears at once, crosses the stairs at dawn and outlasts the original on one atlas', t => {
  const { meshes, show } = view(t, false)
  const s = { ...at('witness'), mode: 'walk', watch: { day: 2 }, firstReading: { day: 1, id: 'seat', time: '06:55' } }
  for (const _ of wallWriting) show(s)
  const reply = at('reply'), count = at('count'), witness = at('witness')
  const { map } = meshes[wallWriting.indexOf(witness)].material
  const copy = meshes[wallWriting.indexOf(reply)]
  const initial = map.version
  s.wallChalk = { day: 2, line: [1, 256, -1, 3120], wiped: 0 }
  show(s)
  assert.equal(map.version, initial + 1)
  assert.equal(wallWords(count, s), count.words)
  const landing = { ...s, x: reply.x, z: reply.z }
  show(landing)
  assert.ok(!copy.visible)
  s.watch.day++
  show(landing)
  assert.ok(copy.visible)
  assert.equal(copy.material.map, map)
  assert.match(wallWords(count, s)[1], /Opposite the spoon/)
  assert.equal(map.version, initial + 2)
  landing.wallChalk = s.wallChalk = { ...s.wallChalk, wiped: 3 }
  show(s)
  show(landing)
  assert.ok(copy.visible)
  assert.equal(wallWords(reply, landing), reply.words)
  assert.equal(map.version, initial + 3)
  s.watch.day++
  show(landing)
  assert.match(wallWords(reply, landing)[1], /snowed/)
  assert.equal(map.version, initial + 4)
  s.watch.day++
  show(landing)
  assert.equal(map.version, initial + 4)
})

test('the ruins gain a reply at dawn on the same texture and retain it on reload', t => {
  const { meshes, show } = view(t, true)
  const s = { ...at('count'), mode: 'walk', watch: { day: 1 } }
  show(s)
  const wall = meshes[wallWriting.indexOf(at('witness'))]
  const { map } = wall.material
  const before = map.version
  s.firstReading = { id: 'count', day: 1, time: '23:58' }
  show(s)
  assert.ok(!wall.visible && map.version === before)
  s.watch.day++
  show(s)
  assert.ok(wall.visible && map.version > before)
  const after = map.version
  show(s)
  s.watch.day++
  show(s)
  assert.equal(map.version, after)
  assert.equal(wall.material.map, map)
  const restored = []
  const redisplay = notesView({ add: m => restored.push(m) }, false)
  const start = redisplay.prepare({ ...at('call'), mode: 'walk' })
  while (!start.next().done) {}
  redisplay(s)
  assert.ok(restored[wallWriting.indexOf(at('witness'))].visible)
})

test('opening the landing prepares just its indoor meshes, a page at a time', t => {
  const { meshes, show } = view(t, true)
  const here = { ...at('call'), mode: 'walk' }
  for (const away of [{ ...here, mode: 'aerial' }, { ...here, x: here.x + 30 }, { ...at('june'), mode: 'walk' }])
    assert.deepEqual(show.prepare(away).next(), { done: true, value: [] })
  const start = show.prepare(here)
  for (let i = 1; i < wallWriting.length; i++) {
    assert.equal(start.next().done, false)
    assert.equal(meshes.length, 0)
  }
  const { done, value: ready } = start.next()
  assert.ok(done)
  assert.deepEqual(ready, ['air', 'call', 'knock'].map(id => meshes[wallWriting.indexOf(at(id))]))
  assert.ok(ready.every(mesh => mesh.material.isMeshBasicMaterial))
  assert.deepEqual(meshes.filter(mesh => mesh.visible), ready)
  assert.deepEqual(show.prepare(here).next(), { done: true, value: ready })
  show({ ...here, x: here.x + 30 })
  assert.ok(ready.every(mesh => !mesh.visible))
  show(here)
  assert.deepEqual(meshes.filter(mesh => mesh.visible), ready)
})

test('outdoor wall writing is culled even when drawing all pages in one frame', t => {
  const { meshes, show } = view(t, true)
  const shed = at('june')
  show({ mode: 'walk', x: shed.x + 54, z: shed.z })
  assert.deepEqual(meshes.filter(mesh => mesh.visible), [meshes[wallWriting.indexOf(shed)]])
  show({ mode: 'walk', x: shed.x + 56, z: shed.z })
  assert.ok(meshes.every(mesh => !mesh.visible))
})
