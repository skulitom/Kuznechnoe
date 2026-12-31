import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Scene, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const { play } = await import('../src/gameMode.js')
const { jacketColor, partySize } = await import('../src/partyPlayers.js')
const { bodyShape, lookOf } = await import('../src/bodyShape.js')
const { baseColors, summerTee, trainers } = await import('../src/garments.js')
const { woolColor, trimColor } = await import('../src/handWool.js')
const { pocket } = await import('../src/pocket.js')
const { dressedWalker } = await import('../src/previewFigure.js')
const { outfit } = await import('../src/previewOutfit.js')
const { previewWalker } = await import('../src/previewWalker.js')
const { inspectModel, inspectSnapshot } = await import('../src/inspectModel.js')
const { equipmentPortrait } = await import('../src/equipmentPortrait.js')
const { deckId } = await import('../src/tapeList.js')
const { fitIds } = await import('../src/fitPlan.js')
const { partShape } = await import('../src/partModel.js')
const { paperIds } = await import('../src/paperPlan.js')
const { paperStock } = await import('../src/paperStock.js')
const { apparelIds } = await import('../src/apparel.js')
const { apparelGeometry } = await import('../src/apparelModel.js')
const { canvasTrim } = await import('../src/fittingMaterials.js')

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

const paletteOf = figure => new Set(figure.root.children.flatMap(mesh => [...colours(mesh.geometry)]))
const clipsOf = figure => figure.root.getObjectByName('gear').geometry.userData.clips
const triangles = figure => figure.root.children.reduce((n, { geometry }) => n + geometry.index.count / 3, 0)

test('the rounded inventory figure keeps each player’s colours within a lightweight mesh budget', () => {
  const bag = pocket()
  for (let slot = 0; slot < partySize; slot++) {
    const figure = dressedWalker(outfit({}, bag, slot))
    const meshes = figure.root.children, palette = paletteOf(figure)
    assert.equal(meshes.length, 4)
    assert.ok(meshes.every(m => m.isMesh && !m.isSkinnedMesh && !m.material.map && m.material === meshes[0].material))
    assert.ok(triangles(figure) < 4800)
    for (const { geometry } of meshes) {
      const { position, normal } = geometry.attributes
      assert.ok(geometry.index.count > position.count, 'shared vertices keep the render buffers small')
      assert.equal(normal.count, position.count)
      assert.ok(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
    }
    const bounds = new Box3().setFromObject(figure.root, true)
    assert.ok(bounds.min.y >= 0 && bounds.min.y < .01 && bounds.max.y > 1.7 && bounds.max.y < 1.9)
    assert.ok(palette.has(jacketColor(slot)))
    assert.ok(palette.has(lookOf(slot).skin))
    figure.dispose()
  }
})

test('an unchanged outfit reuses every mesh and an equipment change only replaces its own geometry', () => {
  const bag = pocket(), kit = outfit({}, bag, 0), figure = dressedWalker(kit)
  const meshes = [...figure.root.children], freed = []
  const original = meshes.map(mesh => mesh.geometry)
  meshes.forEach(mesh => mesh.geometry.addEventListener('dispose', () => freed.push(mesh.name)))
  figure.update(structuredClone(kit))
  assert.ok(meshes.every((mesh, i) => mesh.geometry === original[i]))
  figure.update(outfit({ flashlight: true }, bag, 0))
  assert.deepEqual(freed, ['gear'])
  assert.ok(!clipsOf(figure).includes('light'))
  figure.update(outfit({ flashlight: true, top: 'puffer' }, bag, 0))
  assert.deepEqual(freed, ['gear', 'body'])
  const dressed = outfit({ flashlight: true, top: 'puffer', bottom: 'jeans' }, bag, 0)
  const legs = figure.root.getObjectByName('legs')
  const floor = new Box3().setFromObject(legs, true).min.y
  for (const pair of ['felt', 'rubber', 'studs', trainers.id, 'street']) {
    figure.update({ ...dressed, pair })
    assert.equal(new Box3().setFromObject(legs, true).min.y, floor, 'the soles stay planted across footwear changes')
    assert.ok(triangles(figure) < 5800)
  }
  figure.update({ ...dressed, pair: 'rubber' })
  assert.ok(colours(legs.geometry).has(0xffca64))
  figure.update({ ...dressed, pair: 'rubber', gaiters: true })
  assert.ok(!colours(legs.geometry).has(0xffca64), 'a tall boot rim stays underneath the gaiters')
  assert.deepEqual(freed, ['gear', 'body', 'legs'])
  assert.ok(meshes.every((mesh, i) => mesh === figure.root.children[i]))
  figure.dispose()
  assert.deepEqual(freed.sort(), ['body', 'gear', 'head', 'legs'])
})

test('removing starter pairs reveals matching hands and plain socks in both portraits', t => {
  const bag = pocket(), figure = dressedWalker(outfit({}, bag, 0))
  t.after(() => figure.dispose())
  const body = figure.root.getObjectByName('body'), legs = figure.root.getObjectByName('legs')
  const floor = () => new Box3().setFromObject(legs, true).min.y
  const ground = floor(), boots = legs.geometry
  assert.ok(bag.wearPair('hands', null))
  figure.update(outfit({}, bag, 0))
  assert.equal(legs.geometry, boots)
  assert.ok(triangles(figure) < 4800)
  const bare = body.geometry
  assert.ok(bag.wearPair('feet', null))
  figure.update(outfit({}, bag, 0))
  assert.equal(body.geometry, bare)
  assert.equal(floor(), ground)
  const feet = colours(legs.geometry)
  assert.ok(feet.has(baseColors.socks))
  for (const dye of [0x6a4a35, 0x352d31, 0x483022, 0xd4aa78]) assert.ok(!feet.has(dye))
  for (let slot = 0; slot < partySize; slot++) {
    figure.update(outfit({}, bag, slot))
    const skin = lookOf(slot).skin, palette = colours(body.geometry)
    assert.ok(palette.has(skin) && !palette.has(woolColor))
    const svg = equipmentPortrait({ s: {}, bag, slot })
    const count = dye => svg.split('#' + dye.toString(16)).length - 1
    assert.equal(count(skin), 3, 'face and both hands')
    assert.equal(count(baseColors.socks), 2)
    for (const dye of [woolColor, trimColor, 0x865842, 0x262735]) assert.equal(count(dye), 0)
  }
  assert.ok(bag.wearPair('hands', 'starterGloves'))
  assert.ok(bag.wearPair('feet', 'starterBoots'))
  figure.update(outfit({}, bag, 0))
  assert.ok(colours(body.geometry).has(woolColor))
  assert.ok(colours(legs.geometry).has(0x6a4a35))
  assert.ok(!colours(legs.geometry).has(baseColors.socks))
})

test('summer clothes match their folded meshes and show the walker’s forearms even with gloves on', t => {
  const bag = pocket(), s = { top: summerTee.id, shoes: trainers.id, bareHands: true, hat: null }
  const figure = dressedWalker(outfit(s, bag, 0))
  t.after(() => figure.dispose())
  assert.ok(triangles(figure) < 4800)
  const body = figure.root.getObjectByName('body'), legs = figure.root.getObjectByName('legs')
  const check = (part, id, dyes) => {
    const worn = colours(part.geometry), held = colours(apparelGeometry(id))
    for (const dye of dyes) assert.ok(worn.has(dye) && held.has(dye), id)
  }
  check(body, summerTee.id, [summerTee.color, summerTee.stripe, summerTee.trim])
  check(legs, trainers.id, [trainers.color, trainers.sole])
  assert.ok(colours(legs.geometry).has(baseColors.socks))
  for (let slot = 0; slot < partySize; slot++) {
    figure.update(outfit({ ...s, bareHands: false }, bag, slot))
    const palette = colours(body.geometry)
    assert.ok(palette.has(lookOf(slot).skin) && palette.has(woolColor))
    figure.update(outfit({ ...s, bareHands: false, canvas: true }, bag, slot))
    assert.ok(!colours(body.geometry).has(lookOf(slot).skin))
  }
  // The same watch must tighten again when the canvas sleeve comes off.
  const kit = { ...outfit(s, bag, 0), gear: { watch: 'watch' } }
  const watch = figure.root.getObjectByName('gear')
  const width = () => new Box3().setFromObject(watch, true).getSize(new Vector3()).x
  figure.update({ ...kit, coat: true })
  const overSleeve = width()
  figure.update(kit)
  assert.ok(width() < overSleeve)
})

test('the fitting pose can show bare hands and socks while protective pairs still cover them', t => {
  const s = { bareHands: true, socks: true }, fresh = pocket(), wearing = loaded(t)
  const shown = outfit(s, fresh, 1)
  assert.ok(shown.bareHands)
  assert.equal(shown.pair, 'socks')
  assert.deepEqual(outfit(s, wearing, 1), outfit({}, wearing, 1))
  assert.equal(equipmentPortrait({ s, bag: wearing }), equipmentPortrait({ s: {}, bag: wearing }))
})

test('each held sheet matches its stock, reaches the thumb and stays in frame throughout a turn', t => {
  play('tuesday')
  const bag = pocket(), figure = dressedWalker(outfit({}, bag, 0))
  t.after(() => { figure.dispose(); play('explore') })
  const gear = figure.root.getObjectByName('gear')
  for (const paper of paperIds) {
    figure.update({ ...outfit({ paper }, bag, 0), gear: {} })
    const { geometry } = gear
    const [w, h, stock] = paperStock(paper), palette = colours(geometry)
    const bounds = new Box3().setFromBufferAttribute(geometry.attributes.position)
    const size = bounds.getSize(new Vector3())
    assert.deepEqual([Math.round(size.x * 1000), Math.round(size.y * 1000)], [w, h], paper)
    assert.ok(bounds.containsPoint(new Vector3(.272, .8, -.16)), paper)
    assert.ok(Math.hypot(bounds.max.x, bounds.min.z) < .46, paper)
    assert.ok(palette.has(stock) && palette.size > 1, paper)
    assert.ok(geometry.index.count / 3 <= 48 && figure.root.children.length === 4, paper)
  }
})

test('folded clothes and hats in hand stay in the portrait on every turn and retain their dyes', t => {
  const bag = pocket(), figure = dressedWalker(outfit({}, bag, 0))
  t.after(() => figure.dispose())
  const gear = figure.root.getObjectByName('gear')
  for (const apparel of [...apparelIds, 'starterJacket']) {
    const slot = 2
    figure.update({ ...outfit({ apparel, packedHelmet: slot }, bag, slot), gear: {} })
    const { geometry } = gear
    assert.deepEqual(colours(geometry), colours(apparelGeometry(apparel, slot)), apparel)
    const { position } = geometry.attributes
    const bounds = new Box3().setFromBufferAttribute(position)
    assert.ok(bounds.containsPoint(new Vector3(.272, .8, -.16)), apparel)
    for (let i = 0; i < position.count; i++)
      assert.ok(Math.hypot(position.getX(i), position.getZ(i)) < .46, apparel)
    assert.equal(figure.root.children.length, 4)
  }
  figure.update({ ...outfit({ apparel: 'starterJacket' }, bag, 1), gear: {} })
  assert.ok(colours(gear.geometry).has(jacketColor(1)))
  figure.update({ ...outfit({}, bag, 1), gear: {} })
  assert.equal(gear.geometry.index.count, 0)
})

test('the rotating preview keeps a borrowed hat’s colour over a canvas jacket and shows its removal', t => {
  const bag = loaded(t)
  for (const [state, visible] of [[{ hat: 'cap' }, true], [{ hat: null }, false], [{ hat: 'cap', helmet: 2 }, false]]) {
    const figure = dressedWalker(outfit(state, bag, 1))
    const palette = paletteOf(figure)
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
  assert.ok(triangles(figure) < 5800)
  for (const id of ['lens', 'light', 'karta', 'pogoda']) assert.ok(clipsOf(figure).includes(id), id)
  const legacy = { ...kit.gear, belt: 'kryuk', hip: 'nitka' }
  figure.update({ ...kit, gear: legacy })
  for (const id of ['kryuk', 'nitka']) assert.ok(!clipsOf(figure).includes(id), id)
  const portrait = gear => equipmentPortrait({ s: {}, bag, gear })
  assert.equal(portrait(legacy), portrait(kit.gear))
  const palette = paletteOf(figure)
  for (const hex of [0xb5975a, 0x51654d, 0xdb8840, ...Object.values(canvasTrim)]) assert.ok(palette.has(hex))
  figure.dispose()
  const drawn = outfit({ flashlight: true, food: 'kryuk', foodLeft: 1, packedHelmet: 3 }, bag, 1)
  assert.equal(drawn.pose.torch, true)
  assert.ok(!drawn.pose.helmet)
  assert.equal(drawn.held, 'kryuk')
  const now = dressedWalker(drawn)
  assert.ok(!clipsOf(now).includes('kryuk'))
  assert.ok(paletteOf(now).has(0x3c83a2), 'the hook is visible in the hand')
  assert.ok(!clipsOf(now).includes('light'))
  assert.ok(clipsOf(now).includes('karta'))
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
    assert.ok(clipsOf(worn).includes('receiver'))
    const radio = loose.root.getObjectByName('receiver')
    assert.ok(radio?.getObjectByName('harness')?.isMesh)
    assert.ok(radio.children.some(child => child.visible &&
      child.geometry?.attributes.position.count === partShape(part).attributes.position.count))
    const size = new Box3().setFromObject(radio, true).getSize(new Vector3())
    assert.ok(size.y > .55 && size.y < .65 && size.x < .42, 'aerial clears the flap and stays in frame')
    const frames = [worn.root.getObjectByName('gear').geometry, radio.getObjectByName('harness').geometry]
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

test('disposing the preview releases the miniature without recolouring or disposing a world mesh', t => {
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
test('base layers appear in the world and both inventory portraits', t => {
  const top = 'baseTop', bottom = 'baseBottom'
  const bag = pocket(), figure = dressedWalker(outfit({}, bag, 0))
  t.after(() => figure.dispose())
  for (const s of [{ top }, { bottom }, { top, bottom }, { top, bottom, canvas: true }, {}]) {
    const coat = !!s.canvas
    figure.update({ ...outfit(s, bag, 0), coat })
    const world = colours(bodyShape(0, { ...s, coat: coat ? 0xb5975a : undefined }).geometry)
    const preview = paletteOf(figure)
    const svg = equipmentPortrait({ s, bag })
    for (const [dye, visible] of [[0xeee6d8, !!s.top && !coat], [0x343139, !!s.bottom]]) {
      assert.equal(world.has(dye), visible)
      assert.equal(preview.has(dye), visible)
      assert.equal(svg.includes('#' + dye.toString(16)), visible)
    }
  }
})
