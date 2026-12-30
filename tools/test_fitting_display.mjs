import assert from 'node:assert/strict'
import test from 'node:test'
import { Color } from 'three'
import { apparelGeometry } from '../src/apparelModel.js'
import { clothesPrint, crops } from '../src/clothesPrint.js'
import { backRoom } from '../src/clothesStock.js'
import { play } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { fittingRack } from '../src/shoes.js'
import { paint } from './pageParts.mjs'

test('each fitting ticket has the matching pair, fabric and trim above it', () => {
  play('tuesday')
  // Record the actual samples before the batch bakes in aisle lighting.
  const surface = () => ({}), noop = () => {}, swatches = []
  const swatch = (x, y, d, color) => swatches.push({ x, y, d, color: new Color(color).getHex() })
  const solid = (x, y, d, w, h, l, color) => swatch(x, y, d, color)
  const kit = {
    box: solid, produce: solid, panel: noop, print: clothesPrint(surface, { label: noop, panel: noop }),
    cylinder: (x, y, d, r, h, color) => swatch(x, y, d, color),
    sheet(map, rows, { color }) { swatch(...rows[0][0], color) },
  }
  for (const _ of backRoom(kit, surface)) {}
  for (const { x, y, d, id } of fittingRack) {
    const near = swatches.filter(a => Math.hypot(a.x - x, a.d - d) < .38 && a.y >= y && a.y < y + (id === 'coat' ? .63 : .27))
    const dyes = new Set(near.map(a => a.color)), held = new Set(), c = new Color()
    const { color } = apparelGeometry(id, 0).attributes
    for (let i = 0; i < color.count; i++) held.add(c.fromBufferAttribute(color, i).getHex())
    for (const dye of held) assert.ok(dyes.has(dye), id + ' missing ' + dye.toString(16))
  }
})

test('the garment prints use the sale colours and distinct marks of their wearable counterparts', () => {
  const marks = {
    teal: ['#c2d6cf', '#254d59'], stripeKnit: ['#6d7078', '#8f949c'],
    hoodieOrange: ['#82878e', '#ef7d23', '#d3c8ae'], puffer: ['#ffdf9e', '#1b242d'],
    jeans: ['#87a1bd', '#e9bf82'], trousers: ['#d8d6cf', '#8f919d'],
  }
  const inks = new Map()
  let current
  const canvas = new Proxy(paint, {
    get(target, key) {
      if (key === 'translate') return (x, y) => inks.set([x, y].join(), current = new Set())
      return target[key]
    },
    set(target, key, value) {
      if (key === 'fillStyle' || key === 'strokeStyle') current?.add(value)
      return true
    },
  })
  clothesPrint((w, h, draw, options) => {
    if (options?.away?.[0] === 'clothesPrint') for (const _ of draw(canvas)) {}
  }, {})
  for (const [id, item] of Object.entries(garments)) {
    const colors = inks.get(crops[id].slice(0, 2).join())
    for (const color of ['#' + item.color.toString(16), ...marks[id]]) assert.ok(colors?.has(color), id + ' missing ' + color)
  }
})
