import test from 'node:test'
import assert from 'node:assert/strict'
import { Color, Scene } from 'three'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { play } = await import('../src/gameMode.js')
const { jacketColor, partySize } = await import('../src/partyPlayers.js')
const { bodyShape, lookOf } = await import('../src/bodyShape.js')
const { pocket } = await import('../src/pocket.js')
const { dressedWalker, outfit } = await import('../src/previewOutfit.js')
const { previewWalker } = await import('../src/previewWalker.js')

function colours(geometry) {
  const { color } = geometry.attributes, paint = new Color(), set = new Set()
  for (let i = 0; i < color.count; i++) set.add(paint.fromBufferAttribute(color, i).getHex())
  return set
}

function loaded(t) {
  play('tuesday')
  t.after(() => play('explore'))
  const saved = {
    neural: true, food: { karta: 1, pogoda: 1, kryuk: 1, nitka: 1 }, dialParts: ['kondensator', 'plata'],
    pack: true, pairs: ['rubber', 'studs', 'felt'], shoes: 'rubber', layers: ['hands', 'legs', 'coat'],
    wearing: ['hands', 'legs', 'coat'], kerchief: { met: true }, clips: { watch: 'pogoda' },
  }
  return pocket(undefined, () => ({ getItem: () => JSON.stringify(saved), setItem() {} }), null)
}

test('each player sees their own face, hat and jacket on a posed copy of the same walker', () => {
  const bag = pocket()
  for (let slot = 0; slot < partySize; slot++) {
    const figure = dressedWalker(outfit({}, bag, slot))
    const body = figure.root.getObjectByName('body')
    assert.ok(body.isSkinnedMesh)
    body.skeleton.update()
    assert.ok(body.skeleton.boneMatrices.every(Number.isFinite))
    const palette = colours(body.geometry)
    assert.ok(palette.has(jacketColor(slot)))
    assert.ok(palette.has(lookOf(slot).skin))
    assert.deepEqual(palette, colours(bodyShape(slot).geometry))
    figure.dispose()
  }
})

test('the rotating preview keeps a borrowed hat’s colour over a canvas jacket and shows its removal', t => {
  const bag = loaded(t)
  for (const [state, visible] of [[{ hat: 'cap' }, true], [{ hat: null }, false], [{ hat: 'cap', helmet: 2 }, false]]) {
    const figure = dressedWalker(outfit(state, bag, 1))
    const palette = colours(figure.root.getObjectByName('body').geometry)
    assert.equal(palette.has(jacketColor(2)), visible)
    assert.ok(palette.has(0xb5975a) && palette.has(lookOf(1).skin))
    figure.dispose()
  }
})

test('the model wears the equipped layers and clips, and never duplicates an item drawn into a hand', t => {
  const bag = loaded(t)
  const kit = outfit({ helmet: 3 }, bag, 1)
  assert.ok(kit.coat && kit.gloves && kit.gaiters && kit.kerchief && kit.pose.pack)
  assert.equal(kit.pose.helmet, 3)
  const figure = dressedWalker(kit)
  for (const id of ['lens', 'light', 'karta', 'kryuk', 'nitka', 'pogoda']) assert.ok(figure.root.getObjectByName(id), id)
  const palette = colours(figure.root.getObjectByName('body').geometry)
  for (const hex of [0xb5975a, 0x51654d, 0xdb8840]) assert.ok(palette.has(hex))
  figure.dispose()
  const drawn = outfit({ flashlight: true, food: 'kryuk', foodLeft: 1, packedHelmet: 3 }, bag, 1)
  assert.equal(drawn.pose.torch, true)
  assert.ok(!drawn.pose.helmet)
  assert.equal(drawn.held, 'kryuk')
  const now = dressedWalker(drawn)
  assert.ok(!now.root.getObjectByName('kryuk'))
  assert.ok(!now.root.getObjectByName('light'))
  assert.ok(now.root.getObjectByName('karta'))
  now.dispose()
  assert.ok(bag.clip('map', null))
  assert.ok(bag.clip('light', null))
  const stowed = outfit({ flashlight: true }, bag, 1)
  assert.ok(!stowed.pose.torch)
  assert.ok(!stowed.gear.map)
})

test('closing the preview releases the miniature without recolouring or disposing a world mesh', t => {
  const bag = loaded(t), scene = new Scene()
  const source = bodyShape(0, { coat: 0xb5975a }).geometry
  const original = colours(source)
  const figure = dressedWalker(outfit({}, bag, 0))
  scene.add(figure.root)
  const own = figure.root.getObjectByName('body').geometry
  assert.notEqual(own, source)
  assert.deepEqual(colours(source), original)
  let released = false
  own.addEventListener('dispose', () => { released = true })
  const shared = () => assert.fail('disposed the shared walker')
  source.addEventListener('dispose', shared)
  t.after(() => source.removeEventListener('dispose', shared))
  figure.dispose()
  assert.ok(released)
  assert.equal(scene.children.length, 0)
})

test('a browser without a bitmap display keeps its portrait and never starts WebGL on the main thread', t => {
  const contexts = []
  globalThis.OffscreenCanvas = globalThis.Worker = class {}
  t.after(() => { delete globalThis.OffscreenCanvas; delete globalThis.Worker })
  t.mock.method(document, 'createElement', () => ({
    style: {}, setAttribute() {}, getContext(name) { contexts.push(name); return null },
  }))
  const preview = previewWalker({ s: {}, bag: pocket() })
  const svg = { replaceWith() { assert.fail('removed the fallback') } }
  preview.mount(svg)
  preview.mount(svg)
  assert.deepEqual(contexts, ['bitmaprenderer', '2d'])
  preview.dispose()
  preview.mount(svg)
  assert.deepEqual(contexts, ['bitmaprenderer', '2d', 'bitmaprenderer', '2d'])
  preview.dispose()
})
