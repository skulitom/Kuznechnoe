import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { piece, trayPiece, wrappers } from '../src/snackPieces.js'
import { packet } from '../src/packShapes.js'
import { foldedPack } from '../src/packetModel.js'

test('a sweet on a tray uses the colours and proportions of the piece from the bag', () => {
  for (const id of [...Object.keys(wrappers), 'kurabye', 'zefir', 'ovsyanoe', 'sushki']) {
    const small = trayPiece(id), held = piece(id)
    assert.equal(small, trayPiece(id))
    assert.notEqual(small, held)
    const extent = g => {
      g.computeBoundingBox()
      return g.boundingBox.getSize(new T.Vector3())
    }
    const size = extent(held)
    assert.ok(extent(small).distanceTo(new T.Vector3(size.x, size.z, size.y)) < .006, id)
    assert.ok(small.attributes.position.count < held.attributes.position.count, id)
    assert.ok(small.attributes.color.array.every(Number.isFinite))
    if (id in wrappers) {
      const { color } = small.attributes
      // Wrinkles change brightness along a fold, preserving its hue.
      const samples = Array.from({ length: color.count }, (_, i) =>
        new T.Vector3().fromBufferAttribute(color, i).normalize())
      for (const ink of wrappers[id]) {
        const target = new T.Vector3().fromArray(new T.Color(ink).toArray()).normalize()
        assert.ok(samples.some(v => v.distanceTo(target) < .00001), id)
      }
    }
  }
})

test('printed packets share the pressed seams on the shelf and in hand', () => {
  const g = packet(12, 10), held = foldedPack('pillow', [1, 1, 1])
  for (const t of [.037, .965]) {
    const seam = ({ attributes: { position, uv } }) => {
      const points = []
      for (let i = 0; i < position.count; i++)
        if (Math.abs(1 - uv.getY(i) - t) < 1e-5) points.push(new T.Vector3().fromBufferAttribute(position, i))
      return points
    }
    const shelf = seam(g), full = seam(held)
    assert.equal(shelf.length, 13)
    assert.ok(shelf.every(p => full.some(q => p.distanceTo(q) < 1e-6)))
    assert.ok(shelf.every(p => Math.abs(p.z - (t - .5) * .33) < .02))
  }
})
