import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { presents } from '../src/presents.js'
import { presentModel } from '../src/presentModel.js'
import { batch } from '../src/shopBatch.js'
import { side } from '../src/shopKit.js'
import { shelfToy } from '../src/toyShelf.js'
import { umkaPrint } from '../src/umkaPrint.js'
import { fitOut } from '../src/umkaStock.js'
import { stall } from '../src/wares.js'

test('the light shelf toys stand on their bases and have the proportions of the gifts in hand', () => {
  const vertex = new T.Vector3(), matrix = new T.Matrix4()
  for (const id of ['teddy-dark', 'truck-blue', 'pyramid', 'doll-pink', 'matryoshka', 'pail-green']) {
    const group = new T.Group(), parts = batch(group)
    shelfToy(side({ ...parts, print: {} }, 0, 0, 0, -1), presents[id], 0, 1, 0, 1)
    parts.finish()
    const bounds = new T.Box3()
    for (const mesh of group.children) {
      const { position } = mesh.geometry.attributes
      for (let i = 0; i < (mesh.isInstancedMesh ? mesh.count : 1); i++) {
        if (mesh.isInstancedMesh) mesh.getMatrixAt(i, matrix)
        else matrix.identity()
        for (let j = 0; j < position.count; j++)
          bounds.expandByPoint(vertex.fromBufferAttribute(position, j).applyMatrix4(matrix))
      }
    }
    const held = new T.Box3().setFromObject(presentModel(id).group).getSize(new T.Vector3())
    assert.ok(Math.abs(bounds.min.y - 1) < .001, id)
    assert.ok(bounds.getSize(vertex).distanceTo(held) < .005, id)
  }
})

test('taking a toy at Umka removes its curved surfaces and artwork until it returns', () => {
  const group = new T.Group(), parts = batch(group), shop = stall(group)
  const print = umkaPrint(() => new T.Texture(), parts)
  for (const _ of fitOut({ ...parts, print, shop }, new T.Texture())) {}
  parts.finish()
  const page = group.children.find(mesh => mesh.material.map === print.plain.map)
  const { array } = page.geometry.index, full = array.slice()
  for (const id of ['nevalyashka', 'yula', 'puzyri', 'block-u', 'book-abc', 'toy-lotto', 'matryoshka', 'pail-blue', 'pyramid']) {
    const ware = shop.goods.find(g => g.id === id)
    ware.take(true)
    assert.ok(array.some((v, i) => v !== full[i]), id)
    ware.take(false)
    assert.deepEqual(array, full, id)
  }
})
