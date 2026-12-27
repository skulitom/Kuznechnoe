import test from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate as turn } from 'node:timers/promises'
import * as T from 'three'
import { landFiles, worldPictures } from '../src/worldAssets.js'
import { cutouts, landscapeTextures, maskPath, masks, paints, photographs, sizes, texturePath, townTextures } from '../src/sceneAssets.js'

// Use the real batches and texture settings. Hold selected requests open
// to see exactly which steps of construction they can delay.
function page(t, responses = {}) {
  const asked = [], watched = []
  globalThis.window = {}
  globalThis.Image = class {
    set src(url) { queueMicrotask(() => this.onload()) }
  }
  t.after(() => { delete globalThis.window; delete globalThis.Image })
  t.mock.method(globalThis, 'fetch', async url => {
    const name = url.slice(2)
    asked.push(name)
    return new Response('pixels', { status: await responses[name] ?? 200 })
  })
  const fetching = file => { watched.push(file); return file }
  const pictures = () => worldPictures({ software: true, coarse: false, memory: 4, fetching })
  return { asked, watched, fetching, pictures }
}

test('terrain starts before the tree survey, and only July data can be missing', async t => {
  const trees = Promise.withResolvers()
  const { fetching, watched } = page(t, { 'geo/trees.bin': trees.promise, 'geo/greens.bin': 404, 'geo/stonemason.bin': 404 })
  const files = landFiles(Promise.resolve('town'), fetching)
  assert.equal(watched.length, 6)
  const [town, height, far] = await files.geography
  assert.equal(town, 'town')
  assert.ok(height.byteLength && far.byteLength)
  assert.equal(await files.july, null)
  await assert.rejects(files.statue, /stonemason/)
  trees.resolve(200)
  assert.ok((await files.woodland).byteLength)
})

test('each texture is requested once with its final wall or mask settings before upload', async t => {
  const { pictures, asked, watched } = page(t)
  const files = pictures()
  const { assets, coast, cover } = files
  const textures = new Set([...townTextures, ...photographs, ...cutouts, ...landscapeTextures, 'ground'])
  const required = [...textures].map(name => texturePath(name)).concat(masks.map(name => maskPath(name)))
  assert.deepEqual(asked.slice(0, paints.length), paints.map(name => texturePath(name)))
  assert.deepEqual([...asked].sort(), required.sort())
  assert.equal(watched.length, required.length)
  for (const name of photographs) {
    assert.equal(assets[name].colorSpace, T.SRGBColorSpace, name)
    assert.equal(assets[name].anisotropy, 8, name)
    assert.deepEqual(assets[name].userData.size, sizes[name])
  }
  for (const name of [...townTextures, ...landscapeTextures]) {
    assert.equal(assets[name].wrapS, T.RepeatWrapping, name)
    assert.equal(assets[name].wrapT, T.RepeatWrapping, name)
  }
  for (const mask of [coast, cover, assets.haul]) assert.equal(mask.format, T.RedFormat)
  assert.equal(assets.geology.format, T.RGBAFormat)
  await files.upload()
  await files.stock()
  assert.equal(watched.length, required.length)
  assert.deepEqual(asked.slice(required.length), ['textures/lemonade.jpg', 'textures/korochki.jpg'])
})

test('painting on the page waits for the rest of the walls and land, shop labels start last', async t => {
  const wall = Promise.withResolvers(), cover = Promise.withResolvers(), label = Promise.withResolvers()
  const { pictures, asked } = page(t, {
    [texturePath('station')]: wall.promise, [maskPath('cover')]: cover.promise, 'textures/lemonade.jpg': label.promise,
  })
  const files = pictures(), ready = []
  const town = files.forTown().then(() => ready.push('town'))
  const forest = files.forForest(true).then(() => ready.push('forest'))
  await files.forTown({ open: true })
  await files.forForest(false)
  await turn()
  assert.deepEqual(ready, [])
  wall.resolve(200)
  await town
  assert.deepEqual(ready, ['town'])
  assert.ok(!asked.includes('textures/lemonade.jpg'))
  cover.resolve(200)
  await forest
  await files.upload()
  assert.ok(asked.includes('textures/lemonade.jpg'))
  label.resolve(404)
  await assert.rejects(files.stock(), /lemonade/)
})

test('a software painter can build during a wall download but play still waits for the upload', async t => {
  const wall = Promise.withResolvers()
  const { pictures } = page(t, { [texturePath('eastwork')]: wall.promise })
  const files = pictures(), ready = []
  const local = files.forTown({ open: false }).then(() => ready.push('local'))
  const upload = files.upload().then(() => ready.push('upload'))
  await files.forTown({ open: true })
  await turn()
  assert.deepEqual(ready, [])
  wall.resolve(200)
  await Promise.all([local, upload])
  assert.deepEqual(ready.sort(), ['local', 'upload'])
})

test('a missing rock map fails at the forest stage before canvas readback', async t => {
  const { pictures } = page(t, { [maskPath('geology')]: 404 })
  const files = pictures()
  await files.forTown({ open: true })
  await assert.rejects(files.forForest(false), /Failed to load .*geology/)
  await assert.rejects(files.upload(), /Failed to load .*geology/)
})
