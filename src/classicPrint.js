import { metalEnds, paintEnd, screwTops } from './shelfLids.js'
import { cards, classics, packs } from './classicRange.js'
import { cellar } from './classicCellar.js'
import { chiller } from './classicChiller.js'
import { pantry } from './classicPantry.js'
import { pen } from './classicPen.js'
import { wrapperFolds, wrapping } from './packPaper.js'
import { sweets } from './classicSweets.js'
import { inSlices } from './frameBudget.js'

// Every package face and its price card share one sheet. Faces keep their
// true proportions, so round tins and long boxes are packed into rows.
const width = 2048, gap = 2
export const ticketSize = [148, 50]
const art = { ...pantry, ...chiller, ...cellar, ...sweets }

function layout() {
  const cells = []
  for (const [family, items] of Object.entries(classics)) for (const [key, product] of Object.entries(items)) {
    const { face, pixels } = packs[product[3]]
    cells.push({ key, family, product, w: pixels, h: Math.round(pixels * face[1] / face[0]) })
    cells.push({ key, card: product, w: ticketSize[0], h: ticketSize[1] })
  }
  for (const [key, card] of Object.entries(cards)) cells.push({ key, card, w: ticketSize[0], h: ticketSize[1] })
  cells.sort((a, b) => b.h - a.h || b.w - a.w)
  // Fill each row from the tallest remaining cell, then with any that fit.
  let y = 0
  // Fill spare space with the hardware last, preserving price card order.
  for (const lid of [...metalEnds, ...Object.keys(screwTops)])
    cells.push({ lid, w: lid in screwTops ? 84 : 104, h: 104 })
  const left = [...cells]
  while (left.length) {
    const tall = left[0].h
    let x = 0
    for (let i = 0; i < left.length;) {
      const cell = left[i]
      if (cell.h <= tall && x + cell.w <= width) {
        Object.assign(cell, { x, y })
        x += cell.w + gap
        left.splice(i, 1)
      } else i++
    }
    y += tall + gap
  }
  return { cells, height: Math.ceil(y / 64) * 64 }
}

function ticket(c, [name, second, price], offer) {
  c.fillStyle = offer ? '#ffda40' : '#fffef9'
  c.fillRect(0, 0, 148, 50)
  c.fillStyle = offer ? '#cf2419' : '#282831'
  c.textAlign = 'left'
  c.font = 'bold 12px Arial'
  c.fillText(name, 5, 14, 92)
  c.font = '9px Arial'
  c.fillText(second, 5, 25, 88)
  c.fillStyle = '#171521'
  for (let i = 0; i < 60; i += 3) c.fillRect(6 + i, 32, 1 + (i * price % 5) * 0.33, 13)
  c.textAlign = 'right'
  c.font = 'bold 31px Arial'
  c.fillText(price, 128, 40, 54)
  c.font = 'bold 13px Arial'
  c.fillText('₽', 142, 40)
}

export function face(c, key, family, w, h) {
  c.scale(w / 200, w / 200)
  const k = pen(c, 200 * h / w), name = classics[family][key][3]
  art[family](k)[key]()
  if (packs[name].shape === 'block' && name !== 'book') wrapperFolds(k, wrapping(name, key))
}
// A square cut from one packet for a sign. `focus` picks the part of a wide
// face that shows.
export function stamp(c, key, x, y, size, focus = 0.5) {
  const family = Object.keys(classics).find(name => classics[name][key])
  const [w, h] = packs[classics[family][key][3]].face
  const scale = size / Math.min(w, h)
  c.save()
  c.translate(x - size / 2 - Math.max(0, Math.min(w * scale - size, w * scale * focus - size / 2)), y - size / 2 - (h * scale - size) * 0.6)
  face(c, key, family, w * scale, h * scale)
  c.restore()
}

function* draw(c, cells) {
  for (const [i, { key, family, card, lid, x, y, w, h }] of cells.entries()) {
    if (lid) {
      paintEnd(c, lid, x + 2, y + 2, w - 4)
      yield
      continue
    }
    c.save()
    c.beginPath()
    c.rect(x, y, w, h)
    c.clip()
    c.translate(x, y)
    if (card) ticket(c, card, i % 9 === 4)
    else face(c, key, family, w, h)
    c.restore()
    yield
  }
}

const sheets = new WeakMap()
function sheet(surface) {
  if (sheets.has(surface)) return sheets.get(surface)
  const { cells, height } = layout()
  const slots = new Map(), lids = {}
  for (const { key, card, product, family, x, y, w, h, lid } of cells) {
    if (lid) {
      lids[lid] = [(x + 2) / width, (y + 2) / height, (w - 4) / width, (h - 4) / height]
      continue
    }
    const rect = [(x + 1) / width, (y + 1) / height, (w - 2) / width, (h - 2) / height]
    const slot = slots.get(key) ?? slots.set(key, {}).get(key)
    if (card) slot.ticket = rect
    else Object.assign(slot, { family, product, wrap: rect, pack: packs[product[3]], tint: product[4], lid: product[5] })
  }
  let steps
  const map = surface(width, height, (c) => {
    c.fillStyle = '#e9e5da'
    c.fillRect(0, 0, width, height)
    return steps = draw(c, cells)
  })
  const made = { map, slots, lids, width, height, steps }
  sheets.set(surface, made)
  return made
}

// Someone is walking towards a shop. Draw a few packets between frames, so
// that the sheet is ready before the shelves are filled.
export function prepareClassics(surface) {
  const made = sheet(surface)
  if (made.steps && !made.started) inSlices(made.steps)
  made.started = true
}
// All the shops use the same sheet. A link that opens inside a shop draws all
// that is left of it at once.
export const classicPrint = surface => sheet(surface)
