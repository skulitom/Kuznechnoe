import assert from 'node:assert/strict'
import test from 'node:test'
import { equipmentPortrait, garmentArt, seatPortrait } from '../src/equipmentPortrait.js'
import { garments, summerTee, trainers } from '../src/garments.js'

test('starter tiles match the blue gloves and laced boots in the portrait', () => {
  const gloves = garmentArt('starterGloves'), boots = garmentArt('starterBoots')
  const portrait = equipmentPortrait({ s: {}, bag: {} })
  for (const dye of ['#334b64', '#ffbf54']) assert.ok(gloves.includes(dye) && portrait.includes(dye))
  for (const dye of ['#865842', '#ecc490']) assert.ok(boots.includes(dye) && portrait.includes(dye))
  assert.doesNotMatch(gloves, /#db8840/)
  assert.match(garmentArt('hands', 0, true), /#db8840/)
})

test('the summer tiles and fallback portrait share the chest bands and canvas shoes', () => {
  const s = { top: summerTee.id, shoes: trainers.id, bareHands: true, hat: null }
  const portrait = equipmentPortrait({ s, bag: {} })
  for (const item of [summerTee, trainers]) {
    const tile = garmentArt(item.id)
    const colours = item === summerTee ? [item.color, item.stripe, item.trim] : [item.color, item.sole]
    for (const colour of colours) {
      const dye = '#' + colour.toString(16)
      assert.ok(tile.includes(dye) && portrait.includes(dye), dye)
    }
  }
})

test('each shop garment has the same dye on the wardrobe button and fallback portrait', () => {
  for (const [id, { slot, color }] of Object.entries(garments)) {
    const dye = '#' + color.toString(16).padStart(6, '0')
    assert.ok(garmentArt(id).includes(dye), id)
    assert.ok(equipmentPortrait({ s: { [slot]: id }, bag: {} }).includes(dye), id)
    if (slot === 'top') assert.ok(seatPortrait(0, { top: id }).includes(dye), id)
  }
})

test('the lobby face keeps its seat, but the group can put on a friend’s hat, go bareheaded or wear a hard hat', () => {
  assert.equal(seatPortrait(1), seatPortrait(1, { hat: 'ushanka' }))
  const bare = seatPortrait(1, { hat: null })
  assert.notEqual(bare, seatPortrait(1))
  assert.notEqual(bare, seatPortrait(1, { hat: 'brim' }))
  assert.match(seatPortrait(1, { helmet: 1 }, { color: 0xf06d3e }), /#f06d3e/)
})

test('canvas covers the shirt while the chosen trousers remain visible', () => {
  const portrait = (top, bottom, coat) => equipmentPortrait({ s: { top, bottom }, bag: { layer: id => coat && id === 'coat' } })
  assert.equal(portrait('puffer', 'jeans', true), portrait(undefined, 'jeans', true))
  assert.equal(portrait(summerTee.id, 'jeans', true), portrait(undefined, 'jeans', true))
  assert.notEqual(portrait('puffer', 'jeans', true), portrait('puffer', undefined, true))
  assert.equal(portrait('trousers', 'teal'), portrait())
  assert.equal(portrait('constructor', '__proto__'), portrait())
})
