import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Scene, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { play } = await import('../src/gameMode.js')
const { jacketColor, partySize } = await import('../src/partyPlayers.js')
const { bodyShape, lookOf } = await import('../src/bodyShape.js')
const { pocket } = await import('../src/pocket.js')
const { dressedWalker, outfit } = await import('../src/previewOutfit.js')
const { previewWalker } = await import('../src/previewWalker.js')
const { inspectModel, inspectSnapshot } = await import('../src/inspectModel.js')
const { equipmentPortrait } = await import('../src/equipmentPortrait.js')
const { deckId } = await import('../src/tapeList.js')
const { fitIds } = await import('../src/fitPlan.js')
const { partShape } = await import('../src/partModel.js')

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
    wearing: ['hands', 'legs', 'coat'], visits: { met: true }, clips: { watch: 'pogoda' },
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
  assert.ok(kit.coat && kit.gloves && kit.gaiters && kit.pose.pack)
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

test('an old visit does not add anything to the jacket in either inventory portrait', t => {
  const bag = loaded(t), s = { pack: true }
  const legacy = Object.assign(Object.create(bag), { kerchief: { met: true, tea: true, mark: true } })
  assert.deepEqual(outfit(s, legacy, 0), outfit(s, bag, 0))
  assert.equal(equipmentPortrait({ s, bag: legacy }), equipmentPortrait({ s, bag }))
})

test('the worn and inspected packs share the fitted receiver, without moving the player or borrowing a second deck', t => {
  const bag = loaded(t)
  bag.borrow(deckId)
  const s = { pack: true, deck: { mine: true, tape: 2, on: false, air: { call: .2 } } }
  const inspect = () => inspectSnapshot(s, bag, 'backpack')
  assert.equal(inspect().receiver, undefined)
  for (const part of ['ferrit', 'katushka']) {
    s.deck.fit = fitIds.indexOf(part)
    assert.ok(bag.attachReceiver(s.deck.fit))
    const before = structuredClone(s)
    const kit = outfit(s, bag, 0), snap = inspect()
    assert.deepEqual(snap.receiver, { fit: s.deck.fit, inside: 2, down: false })
    assert.deepEqual(kit.receiver, snap.receiver)
    assert.match(equipmentPortrait({ s, bag }), /data-receiver/)
    const worn = dressedWalker(kit), loose = inspectModel(snap)
    const frames = [worn, loose].map(({ root }) => {
      const radio = root.getObjectByName('receiver')
      assert.ok(radio?.getObjectByName('harness')?.isMesh)
      assert.ok(radio.children.some(child => child.visible &&
        child.geometry?.attributes.position.count === partShape(part).attributes.position.count))
      const size = new Box3().setFromObject(radio, true).getSize(new Vector3())
      assert.ok(size.y > .55 && size.y < .65 && size.x < .42, 'aerial clears the flap and stays in frame')
      return radio.getObjectByName('harness').geometry
    })
    assert.notEqual(frames[0], frames[1])
    const freed = []
    frames.forEach((frame, i) => frame.addEventListener('dispose', () => freed.push(i)))
    worn.dispose()
    assert.deepEqual(freed, [0])
    loose.dispose()
    assert.deepEqual(freed, [0, 1])
    assert.deepEqual(s, before)
    assert.equal(bag.amount(deckId), 1)
    s.deck.air.call = .8
    assert.deepEqual(inspect(), snap, 'reception does not rebuild the preview')
    s.pack = false
    assert.equal(inspect().receiver, undefined)
    s.pack = true
    assert.ok(bag.detachReceiver())
    assert.equal(outfit(s, bag, 0).receiver, undefined)
    assert.doesNotMatch(equipmentPortrait({ s, bag }), /data-receiver/)
    const bare = inspectModel(inspect())
    assert.ok(!bare.root.getObjectByName('receiver'))
    bare.dispose()
  }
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
