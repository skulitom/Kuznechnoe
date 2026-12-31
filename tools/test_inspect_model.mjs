import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Color, Scene, Vector3 } from 'three'
import { installCanvas } from './pageParts.mjs'
import { dialId } from '../src/dialPlan.js'
import { fishIds, rodId } from '../src/fishPlan.js'
import { findOrder } from '../src/foragePlan.js'
import { foodPhotos } from '../src/foodModel.js'
import { food } from '../src/foodPlan.js'
import { boot, grip, sole } from '../src/fittingMaterials.js'
import { garments, summerTee, trainers } from '../src/garments.js'
import { trimColor, woolColor } from '../src/handWool.js'
import { hatIds } from '../src/hats.js'
import { mapperModel, syncMappers } from '../src/mapperModel.js'
import { jacketColor } from '../src/partyPlayers.js'
import { helmets } from '../src/powerHousePlan.js'
import { applyInspectionBitmap, inspectedId, inspectModel, inspectSnapshot, inspectionBitmap } from '../src/inspectModel.js'
import { rocketModel } from '../src/rocketModel.js'
import { deckId, tapeIds } from '../src/tapeList.js'

installCanvas()

function view(s, id, check) {
  assert.equal(inspectedId(s), id)
  const before = structuredClone(s)
  const { root, dispose } = inspectModel(s)
  const box = new Box3().setFromObject(root, true)
  assert.equal(root.name, id)
  assert.ok(box.getCenter(new Vector3()).length() < 1e-6, id)
  const size = box.getSize(new Vector3())
  assert.ok(size.length() > .001 && size.length() < 5, id)
  const meshes = []
  root.traverse(o => { if (o.isMesh) meshes.push(o) })
  assert.ok(meshes.length)
  check?.(meshes)
  dispose()
  assert.deepEqual(s, before)
  return size
}

test('inspection follows the specific object in hand, including items sharing a slot and the offhand torch', () => {
  assert.equal(inspectModel({}), null)
  assert.equal(inspectModel({ food: 'unknown' }), null)
  for (const id of ['sprayRed', 'sprayBlue', 'sprayGreen']) view({ can: id }, id)
  for (const id of ['petards', 'owls']) view({ cracker: id }, id)
  for (const id of findOrder) view({ finds: id, [id]: 3 }, id)
  for (const [key, id] of [['lens', 'lens'], ['rocket', 'rockets'], ['sparkler', 'sparklers'], ['snowball', 'snowball'], ['flashlight', 'light']])
    view({ [key]: true }, id)
  for (const id of [deckId, tapeIds[0], tapeIds[2], fishIds[0], 'plata', 'kondensator', 'ryzhik', 'karta', 'kryuk', 'nitka', 'sanki', 'tetrad'])
    view({ food: id, flashlight: true }, id)
})

test('a closer look keeps the bites, fitted sockets, current rod and remaining seeds', () => {
  const chocolate = n => view({ food: 'alenka', foodLeft: n }, 'alenka')
  assert.ok(chocolate(1).x < chocolate(4).x)
  const rod = ice => view({ food: rodId, line: { ice } }, rodId)
  assert.ok(rod(true).y < rod(false).y)
  const sockets = []
  for (const dial of [0, 3])
    view({ food: dialId, dial }, dialId, meshes => sockets.push(meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0)))
  assert.ok(sockets[1] > sockets[0])
  const seeds = []
  for (const fluff of [1, 2])
    view({ finds: 'clocks', fluff }, 'clocks', meshes => seeds.push(meshes.find(m => m.isInstancedMesh).count))
  assert.ok(seeds[0] < seeds[1])
})

test('a partly full bottle keeps its liquid surface when turned', () => {
  view({ food: 'buratino', foodLeft: 2 }, 'buratino', meshes => {
    const top = meshes.find(m => m.material.customProgramCacheKey() === 'liquid, top')
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' }
    top.material.onBeforeCompile(shader)
    top.onBeforeRender()
    const { value: level } = shader.uniforms.level
    assert.equal(level.y, 1)
    top.rotateX(Math.PI / 2)
    top.updateMatrixWorld(true)
    top.onBeforeRender()
    assert.ok(Math.abs(level.z) > .99)
  })
})

test('closing inspection releases its buffers and print without touching the world rocket', () => {
  const world = rocketModel(), source = world.material.map.source, version = source.version
  const { root, dispose } = inspectModel({ rocket: true })
  new Scene().add(root)
  const copy = root.children[0]
  let released = 0
  for (const [original, local] of [[world.geometry, copy.geometry], [world.material, copy.material], [world.material.map, copy.material.map]]) {
    assert.notEqual(original, local)
    local.addEventListener('dispose', () => released++)
  }
  assert.equal(copy.material.map.image, world.material.map.image)
  assert.notEqual(copy.material.map.source, source)
  dispose()
  dispose()
  assert.equal(released, 3)
  assert.equal(source.version, version)
  assert.equal(root.parent, null)
})

test('snapshots separate selected bag contents from what is currently in hand', () => {
  const s = {
    food: 'alenka', foodLeft: 1, clocks: 2, fluff: 1, season: 3, deck: { tape: 1, on: true },
    watch: { day: 7, time: '14:06', save() {} }, padded: true, packedHelmet: 4,
  }
  const bag = { portions: id => food(id).portions + 2, dial: 3 }
  const snap = id => {
    const data = inspectSnapshot(s, bag, id)
    assert.deepEqual(data, JSON.parse(JSON.stringify(data)))
    return data
  }
  assert.deepEqual(inspectSnapshot({}), { inspectId: null })
  assert.equal(inspectModel(inspectSnapshot({})), null)
  assert.deepEqual(snap(), { inspectId: 'alenka', food: 'alenka', foodLeft: 1 })
  assert.equal(snap('buratino').foodLeft, 2)
  assert.equal(snap(rodId).line.ice, true)
  assert.equal(snap(dialId).dial, 3)
  assert.equal(snap(deckId).player.inside, 1)
  assert.deepEqual(snap('clocks'), { inspectId: 'clocks', clocks: 2, fluff: 1 })
  assert.deepEqual(snap('watch').watch, { time: '14:06', day: 7 })
  for (const id of ['alenka', 'buratino', 'clocks', rodId, dialId, deckId]) view(snap(id), id)
  assert.equal(s.food, 'alenka')
})

test('wearable models match the clock, borrowed helmet and shoe fittings', () => {
  const s = { packedHelmet: 4, watch: { time: '18:59', day: 2 } }
  const item = (id, check) => view(inspectSnapshot(s, null, id), id, check)
  item('watch', meshes => assert.ok(meshes.some(m => m.material.map?.image.width === 512)))
  item('helmet', ([mesh]) => assert.equal(mesh.material.color.getHex(), helmets[3].color))
  assert.ok(item('rubber').y > item('studs').y)
  assert.ok(item('coat').y > item('hands').y)
  let plain
  item('felt', meshes => { plain = meshes.length })
  s.padded = true
  item('felt', meshes => {
    assert.equal(meshes.length, plain + 2)
    assert.equal(meshes.filter(m => m.name === 'stitched-sole').length, 2)
  })
  const marks = meshes => meshes.filter(m => m.name === 'etched-glass')
  view(inspectSnapshot({}, { fitted: id => id === 'lens' }, 'lens'), 'lens', meshes => {
    const [stamp] = marks(meshes)
    assert.equal(stamp.geometry.attributes.position.count, 2 * 4 * 6)
    const glass = new Box3().setFromObject(stamp, true)
    assert.ok(glass.getSize(new Vector3()).x > .08)
  })
  item('lens', meshes => assert.equal(marks(meshes).length, 0, 'the original glass was never engraved'))
  for (const id of [...hatIds, 'legs', 'backpack', 'light', 'lens', 'whistle', 'karta', 'nitka', 'kryuk', 'thermos']) item(id)
})

test('the inspected starter outfit keeps the walker’s own jacket colour', () => {
  const bag = { jacketSlot: 2 }
  for (const [id, dye] of [['starterJacket', jacketColor(2)], ['starterTrousers', 0x2b3947]]) {
    view(inspectSnapshot({}, bag, id), id, ([mesh]) => {
      const { color } = mesh.geometry.attributes, paint = new Color()
      assert.ok(Array.from({ length: color.count }, (_, i) => paint.fromBufferAttribute(color, i).getHex()).includes(dye))
    })
  }
})

test('inspecting summer clothes leaves the walker’s arms and socks behind', () => {
  for (const [id, colours] of [
    [summerTee.id, [summerTee.color, summerTee.stripe, summerTee.trim]],
    [trainers.id, [trainers.color, trainers.sole]],
  ]) {
    view(inspectSnapshot({}, null, id), id, ([mesh]) => {
      const { color } = mesh.geometry.attributes, paint = new Color()
      const palette = new Set(Array.from({ length: color.count }, (_, i) => paint.fromBufferAttribute(color, i).getHex()))
      assert.deepEqual(palette, new Set(colours))
    })
  }
})

test('the empty shop boots keep their turned cuffs and both sets of grip straps in one inspection mesh', () => {
  for (const [id, { upper, rim }] of Object.entries(boot)) {
    view(inspectSnapshot({}, null, id), id, meshes => {
      assert.equal(meshes.length, 1)
      const { color, position } = meshes[0].geometry.attributes
      const ink = new Color(), dyes = new Set(), bands = new Set()
      assert.ok(position.array.every(Number.isFinite))
      for (let i = 0; i < color.count; i++) {
        const dye = ink.fromBufferAttribute(color, i).getHex()
        dyes.add(dye)
        if (dye === grip && position.getY(i) > .09)
          bands.add(Math.sign(position.getX(i)) * (position.getZ(i) < -.15 ? 2 : 1))
      }
      for (const dye of [upper, rim, sole]) assert.ok(dyes.has(dye), id)
      assert.equal(bands.size, id === 'studs' ? 4 : 0)
    })
  }
})

test('packed starter boots and gloves keep their plain soles and blue wool', () => {
  const s = { shoes: 'felt', padded: true, gloves: true }
  view(inspectSnapshot(s, null, 'starterBoots'), 'starterBoots', meshes => {
    assert.equal(meshes.length, 1)
    const { color } = meshes[0].geometry.attributes, paint = new Color()
    const palette = new Set(Array.from({ length: color.count }, (_, i) => paint.fromBufferAttribute(color, i).getHex()))
    assert.deepEqual(palette, new Set([0x6a4a35, 0x2a2522]))
  })
  for (const [id, dye] of [['starterGloves', woolColor], ['hands', 0xdb8840]]) {
    view(inspectSnapshot(s, null, id), id, meshes => {
      const gloves = meshes.filter(mesh => mesh.geometry.userData.fingers)
      assert.deepEqual(gloves.map(mesh => mesh.material.color.getHex()), [dye, dye])
      assert.ok(meshes.some(mesh => mesh.material.color.getHex() === trimColor))
    })
  }
})

test('inspecting shop clothes isolates the selected fabric and trim from the wearer', () => {
  const s = { food: 'alenka', top: 'puffer', bottom: 'jeans', canvas: true }
  const detail = { teal: 0xc2d6cf, hoodieOrange: 0xef7d23, stripeKnit: 0x6d7078, puffer: 0x8b1722, jeans: 0xe9bf82, trousers: 0xd8d6cf }
  for (const [id, { slot, color }] of Object.entries(garments)) {
    const palette = new Set(), paint = new Color()
    const size = view(inspectSnapshot(s, null, id), id, meshes => {
      for (const mesh of meshes) {
        const dye = mesh.geometry.attributes.color
        for (let i = 0; i < dye.count; i++) palette.add(paint.fromBufferAttribute(dye, i).getHex())
      }
    })
    assert.ok(palette.has(color) && palette.has(detail[id]), id)
    assert.ok(!palette.has(0x6a4a35) && !palette.has(woolColor), 'no boots or mittens')
    assert.ok(size.y > .65 && size.y < .9, id)
    assert.equal(size.x > .45, slot === 'top', id)
  }
})

test('only the map and photographic labels need a bitmap, and the worker closes its copy', async () => {
  const old = globalThis.createImageBitmap
  let closed = 0, made = 0
  globalThis.createImageBitmap = async image => {
    made++
    return { ...image, close: () => closed++ }
  }
  try {
    const lemonade = { image: { width: 1200, height: 960 } }, korochki = { image: { width: 512, height: 700 } }
    foodPhotos({ lemonade, korochki })
    mapperModel()
    syncMappers({ canvas: { width: 443, height: 280 }, fresh: true }, 0)
    const subjects = ['alenka', 'karta', 'dushes', 'korochki'].map(id => inspectSnapshot({}, null, id))
    const [plain, ...copies] = await Promise.all(subjects.map(subject => inspectionBitmap(subject)))
    assert.equal(plain, null)
    assert.equal(made, 3)
    assert.deepEqual(copies.map(copy => copy.width), [443, 1200, 512])
    copies.forEach((copy, i) => {
      const s = subjects[i + 1]
      applyInspectionBitmap(s, copy)
      view(s, s.inspectId, meshes => assert.ok(meshes.some(m => m.material.map?.image.width === copy.width)))
    })
    const supplied = await inspectionBitmap(subjects[1], { width: 456, height: 210 })
    assert.equal(supplied.width, 456)
    supplied.close()
    assert.equal(closed, made)
  } finally {
    foodPhotos({})
    if (old) globalThis.createImageBitmap = old
    else delete globalThis.createImageBitmap
  }
})
