import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { tillFurniture } from '../src/marketCheckout.js'
import { batch } from '../src/shopBatch.js'
import { fixtures, scanPhase } from '../src/marketPlan.js'
import { classics } from '../src/classicRange.js'
import { paint } from './pageParts.mjs'

test('checkout totals follow the belt and the two lamps acknowledge only their own scan', () => {
  const group = new T.Group(), parts = batch(group)
  const text = [], belt = [], stock = Object.assign({}, ...Object.values(classics))
  function surface(w, h, draw) {
    draw(new Proxy(paint, { get: (c, k) => k === 'fillText' ? name => text.push(name) : c[k] }))
    return new T.Texture()
  }
  const goods = { place(key) { belt.push(key) }, row() {} }
  const { till, scan } = tillFurniture(parts, surface, { print: new T.Texture() }, () => {}, goods)
  const lanes = fixtures.filter(f => f.kind === 'checkout')
  for (const lane of lanes) {
    till(lane)
    assert.equal(belt.length, 3)
    const total = belt.splice(0).reduce((sum, key) => sum + stock[key][2], 0) + ',00'
    assert.ok(text.includes(total + ' ₽'))
    assert.ok(text.filter(s => s === total).length >= 2)
  }
  parts.finish()
  assert.ok(group.children.length <= 6)
  const meshes = group.children.filter(o => o.isInstancedMesh)
  const versions = () => meshes.map(m => m.instanceMatrix.version)
  scan(null)
  const hidden = []
  for (const mesh of meshes) for (let i = 0; i < mesh.count; i++) {
    const matrix = new T.Matrix4()
    mesh.getMatrixAt(i, matrix)
    if (!matrix.determinant()) hidden.push(() => {
      mesh.getMatrixAt(i, matrix)
      return matrix.determinant() ? -matrix.elements[14] : null
    })
  }
  assert.equal(hidden.length, lanes.length * 2)
  for (const [i, lane] of lanes.entries()) {
    const t = 0.1 - scanPhase(0, i)
    scan(t)
    const lit = hidden.map(d => d()).filter(d => d !== null)
    assert.equal(lit.length, 2)
    assert.ok(lit.every(d => Math.abs(d - lane.d) < lane.depth / 2))
    const before = versions()
    scan(t + 0.01)
    assert.deepEqual(versions(), before)
    scan(t + 0.3)
    assert.ok(hidden.every(d => d() === null))
    scan(t)
    scan(null)
    assert.ok(hidden.every(d => d() === null))
  }
})
