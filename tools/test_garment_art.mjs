import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentPortrait, garmentArt } from '../src/equipmentPortrait.js'
import { garments } from '../src/garments.js'

test('each shop garment has the same dye on the wardrobe button and fallback portrait', () => {
  for (const [id, { slot, color }] of Object.entries(garments)) {
    const dye = '#' + color.toString(16).padStart(6, '0')
    assert.ok(garmentArt(id).includes(dye), id)
    assert.ok(equipmentPortrait({ s: { [slot]: id }, bag: {} }).includes(dye), id)
  }
})

test('canvas covers the shirt while the chosen trousers remain visible', () => {
  const portrait = (top, bottom, coat) => equipmentPortrait({ s: { top, bottom }, bag: { layer: id => coat && id === 'coat' } })
  assert.equal(portrait('puffer', 'jeans', true), portrait(undefined, 'jeans', true))
  assert.notEqual(portrait('puffer', 'jeans', true), portrait('puffer', undefined, true))
  assert.equal(portrait('trousers', 'teal'), portrait())
  assert.equal(portrait('constructor', '__proto__'), portrait())
})
