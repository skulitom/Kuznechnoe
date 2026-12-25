import test from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import { cards, classicDisplays, classics, packs } from '../src/classicRange.js'
import { paintLater } from '../src/latePaint.js'
import { classicPrint, prepareClassics } from '../src/classicPrint.js'
import { groceryShelves } from '../src/marketShelves.js'
import { installMarket } from '../src/marketInterior.js'
import { installSunShop } from '../src/sunInterior.js'
import * as aptekaStock from '../src/aptekaStock.js'
import * as krasnoeStock from '../src/krasnoeStock.js'
import * as sweetShopStock from '../src/sweetShopStock.js'

const products = Object.values(classics).flatMap(items => Object.entries(items))
const surface = () => new THREE.Texture()
const id = ([x, y]) => Math.fround(x) + ',' + Math.fround(y)

function openShop(install, ...args) {
  const scene = new THREE.Scene()
  const update = install(scene, ...args)
  update(scene.children[0].position.clone(), { x: 0, z: 0, mode: 'walk', sunSwing: 0, sunLift: 0 }, 0)
  const meshes = []
  let triangles = 0
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return
    meshes.push(mesh)
    const { index, attributes } = mesh.geometry
    triangles += (index ?? attributes.position).count / 3 * (mesh.isInstancedMesh ? mesh.count : 1)
  })
  const printed = new Set()
  for (const { name, geometry } of meshes) {
    if (!/^(Классика|Солнышко)/.test(name)) continue
    const uv = geometry.getAttribute('printRect')
    for (let i = 0; i < uv.count; i++) printed.add(uv.getX(i) + ',' + uv.getY(i))
  }
  return { meshes, triangles, printed }
}
const photos = { lemonade: new THREE.Texture(), korochki: new THREE.Texture() }
const market = openShop(installMarket, surface, new THREE.Texture(), photos)
const sun = openShop(installSunShop, surface)
const { slots, width, height } = classicPrint(surface)

test('every classic has its own packet and price card on one sheet', () => {
  assert.equal(new Set(products.map(([key]) => key)).size, products.length)
  assert.ok(products.length >= 150)
  assert.ok(width <= 4096 && height <= 4096, 'phones limit the size of a texture')
  const rects = []
  for (const [key, [name, , price, pack]] of products) {
    assert.ok(name && price > 0 && packs[pack], key)
    rects.push(slots.get(key).wrap, slots.get(key).ticket)
  }
  for (const key of Object.keys(cards)) rects.push(slots.get(key).ticket)
  for (const [i, [x, y, w, h]] of rects.entries()) {
    assert.ok(x > 0 && y > 0 && x + w < 1 && y + h < 1)
    for (const [u, v, l, t] of rects.slice(i + 1)) assert.ok(x + w <= u || u + l <= x || y + h <= v || v + t <= y)
  }
})

test('the shop leaves its two photographs as they are, since the graphics card has them long before it is furnished', () => {
  assert.ok(market.meshes.some(({ material }) => material.map === photos.lemonade) && market.meshes.some(({ material }) => material.map === photos.korochki))
  const { colorSpace, anisotropy, version } = new THREE.Texture()
  for (const photo of Object.values(photos)) assert.deepEqual([photo.colorSpace, photo.anisotropy, photo.version], [colorSpace, anisotropy, version])
})

test('every packet is drawn once, whether on the approach or on sight', async () => {
  let faces = 0
  const gradient = { addColorStop() {} }
  const context = new Proxy({}, {
    get: (c, key) => c[key] ?? ((...args) => {
      if (key === 'clip' && args.length === 0) faces++
      return key === 'measureText' ? { width: 50 } : /Gradient$/.test(key) ? gradient : undefined
    }),
  })
  globalThis.Path2D ??= class { rect() {} ellipse() {} moveTo() {} }
  const sheet = () => (w, h, draw) => {
    const map = new THREE.Texture({ width: w, height: h })
    paintLater(map, draw(context, w, h))
    return map
  }
  // Nothing is drawn until the graphics card asks for the picture.
  const now = sheet(), { map } = classicPrint(now)
  assert.equal(faces, 0)
  assert.ok(map.image.width)
  const all = faces
  assert.ok(all >= products.length * 2 + Object.keys(cards).length)
  assert.ok(classicPrint(now).map.image)
  assert.equal(faces, all)
  // Two shops ahead, then a sudden arrival with most of the sheet to draw.
  const soon = sheet()
  prepareClassics(soon)
  prepareClassics(soon)
  assert.equal(faces, all)
  assert.ok(classicPrint(soon).map.image)
  await new Promise(resolve => setTimeout(resolve, 40))
  assert.equal(faces, all * 2)
})

// Everything named on the shelves of a shop.
const named = ({ fitOut, ...lists }) => new Set(JSON.stringify(lists).match(/[a-z]+\d*/g))
const atPharmacy = named(aptekaStock), atCorner = named(krasnoeStock), atSweets = named(sweetShopStock)

test('each classic is on show and the family favourites are in both shops', () => {
  for (const key of Object.keys(classics.remedy)) assert.ok(atPharmacy.has(key), key)
  for (const key of Object.keys(classics.wine)) assert.ok(atCorner.has(key), key)
  for (const key of Object.keys(classics.treats)) assert.ok(atSweets.has(key), key)
  for (const [key] of products) {
    if (key in classics.remedy || key in classics.wine || key in classics.treats) continue
    const place = id(slots.get(key).wrap)
    assert.ok(market.printed.has(place) || sun.printed.has(place), key)
  }
  for (const key of ['lasunka', 'vafli', 'sovcup', 'stakan', 'sgush', 'varenka'])
    for (const shop of [market, sun]) assert.ok(shop.printed.has(id(slots.get(key).wrap)), key)
})

test('classic packages fit under the shelf above and stay inside the rack', () => {
  for (const [type, levels] of Object.entries(classicDisplays)) {
    for (const [i, [y, keys]] of levels.entries()) for (const key of keys.split(' ')) {
      const { size: [, tall] } = slots.get(key).pack
      if (levels[i + 1]) assert.ok(y + tall < levels[i + 1][0], `${key} on ${type}`)
    }
    const group = new THREE.Group()
    const parts = { box() {}, cylinder() {}, panel() {}, label() {} }
    const shelves = groceryShelves(group, surface, parts)
    const length = 3.6
    shelves.fill(type, 0, 0, 1, 0, length, 0.48)
    shelves.finish()
    const matrix = new THREE.Matrix4()
    assert.ok(group.children.length)
    for (const mesh of group.children) {
      const box = new THREE.Box3().setFromBufferAttribute(mesh.geometry.attributes.position)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix)
        const { min, max } = box.clone().applyMatrix4(matrix)
        assert.ok(min.x > -0.02 && max.x < 0.52, `${type}, ${mesh.name}: ${min.x} ${max.x}`)
        assert.ok(min.y > 0.4 && max.y < 2.25, `${type}, ${mesh.name}: ${min.y} ${max.y}`)
        assert.ok(min.z > -length / 2 - 0.03 && max.z < length / 2 + 0.03, `${type}, ${mesh.name}: ${min.z} ${max.z}`)
      }
    }
  }
})

test('the full shops stay light enough for a phone', () => {
  assert.ok(market.triangles < 2.1e6, market.triangles)
  assert.ok(market.meshes.length < 100, market.meshes.length)
  assert.ok(sun.triangles < 3e5, sun.triangles)
  assert.ok(sun.meshes.length < 50, sun.meshes.length)
})
