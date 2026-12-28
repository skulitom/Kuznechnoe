import { food, isRest } from './foodPlan.js'
import { bagArt } from './bagArt.js'
import { wrapperColours } from './groceryArt.js'
import { craftArt } from './craftArt.js'

// Show the open container that gets spent. A single drawing covers all
// foods that leave the same kind of part. In the bag keep the original label colours.
const ink = '#1a3039', white = '#fffce8', silver = '#c6dcdf', red = '#e7553e', gold = '#ffba4b'
const shape = (fill, d, stroke = ink) => `<path d="${d}" fill="${fill}" stroke="${stroke}"/>`
const paint = (fill, d) => shape(fill, d, 'none')
const line = (stroke, d, width = 1.6) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`
const oval = (x, y, rx, ry, fill, stroke = 'none') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}"/>`
const tile = (angle, art) => `<svg class="materialArt" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"
  width="48" height="48" viewBox="0 0 48 48" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">
  <g transform="rotate(${angle} 24 24)">${art}</g></svg>`

const parts = {
  core: tile(12,
    shape('#ffe4a4', 'M8 10Q24 3 40 10Q23 24 39 38Q25 45 9 38Q24 24 8 10Z') +
    line('var(--foil, #86b545)', 'M10 11Q22 5 38 11M11 37Q23 43 37 37', 4) +
    line(ink, 'M24 10L26 3', 3) + oval(21, 23, 1.5, 3, ink)),
  peel: tile(-14,
    shape('var(--foil, #ffba4b)', 'M9 9Q24 2 40 10Q45 17 27 21Q9 26 35 30L40 39Q17 42 9 32Q1 20 26 15Q17 12 9 15Z') +
    line(white, 'M12 11Q21 7 33 11M13 26Q14 34 33 35', 2)),
  tube: tile(28,
    shape(red, 'M12 9Q25 2 36 9L36 40Q23 46 12 40Z') + oval(24, 9, 12, 4, ink, gold) +
    line(gold, 'M13 22L35 14M13 32L35 24M17 40L35 34', 4)),
  carton: tile(-10,
    shape('#9eccdb', 'M8 14 14 7V3H26L36 7 40 16V40L30 45 8 41Z') +
    shape('var(--seal, #fffce8)', 'M8 14 30 18V45L8 41Z') +
    shape('var(--foil, #60bbee)', 'M8 14 14 7 36 11 30 18Z') +
    shape(white, 'M14 7V3L30 6 36 11Z') +
    shape('#3686bb', 'M30 18 36 11 40 16Z') +
    line('#5483a1', 'M34 22V36M37 21V30') +
    paint('var(--foil, #349bd4)', 'M9 30Q15 34 19 32T29 30V44L9 40Z') +
    paint('var(--foil, #2087bf)', 'M18 19Q8 30 18 30Q28 30 18 19Z') +
    line(white, 'M16 25 15.6 27M11 36 19 38', 2)),
  bottle: tile(17,
    shape('#65b7b9', 'M19 6H29V13C29 17 35 17 35 24V40Q35 45 24 45T13 40V24C13 17 19 17 19 13Z') +
    paint('#38767b', 'M26 8V15L31 22V40L26 43 33 41V22L28 15V8Z') +
    oval(24, 5, 6.5, 2.7, '#286067', '#c4f4e7') +
    line('#ccfff1', 'M21 10V14L17 20M17 36V39', 2.3) +
    shape(white, 'M13 22Q22 24 35 22V34Q25 37 13 34Z', '#874a26') +
    paint('var(--foil, #e7553e)', 'M14 30 34 25V29L14 34Z') + oval(24, 29, 5, 5, 'var(--foil, #e7553e)') + oval(24, 29, 2.5, 2.5, gold)),
  tin: tile(10,
    shape(silver, 'M8 15V38C8 45 40 45 40 38V15Z') +
    paint('#82969e', 'M31 17V41L39 39V15Z') +
    line(ink, 'M9 35Q23 41 39 35M9 23Q24 29 39 23') +
    line(white, 'M13 23V35M18 26V32', 2.6) +
    oval(24, 15, 16, 5, '#415562', silver) +
    shape(silver, 'M11 12C9 2 31-1 38 9L32 12 28 10 21 14Z') +
    line('#819a9e', 'M16 10Q22 5 31 8', 2) +
    line('var(--foil, #fcaa53)', 'M10 29Q24 34 38 29', 3)),
  jar: tile(-8,
    shape('#8dd4b2', 'M12 9H36V16Q41 18 41 24V37C41 46 7 46 7 37V24Q7 18 12 16Z') +
    paint('#549782', 'M28 15 34 22V36Q22 39 9 35V38Q26 44 39 38V23L35 15Z') +
    oval(24, 8, 13, 4, '#355b5a', '#bcf6d4') +
    line('#2a655e', 'M12 13Q22 18 36 13M13 39Q24 42 33 39') +
    line(white, 'M16 18 12 23V31M17 8H20', 2.6) +
    shape('var(--foil, #ffe19b)', 'M17 23Q24 25 32 23V34Q24 36 17 34Z', '#81573d') +
    paint('#ca6e45', 'M21 30 24 26 28 30 24 33Z')),
  cup: tile(12,
    shape('#f8e7ce', 'M5 13H43L37 39Q24 45 11 39Z') +
    paint('#caa989', 'M33 17 41 15 36 38 29 41Z') +
    paint('var(--foil, #d95679)', 'M8 20Q22 26 40 20L37 34Q23 39 11 34Z') +
    oval(24, 13, 20, 7, '#907967', white) +
    paint('#d8c7a7', 'M9 15Q24 10 39 15Q24 22 9 15Z') +
    oval(23, 29, 6.5, 5, white) + oval(23, 29, 3, 3, red) +
    line(white, 'M12 23 13 28', 2)),
  pack: tile(-9,
    shape('var(--foil, #ff9e39)', 'M6 5 16 9 26 6 38 11 42 7 38 30 41 43 33 41 26 44 17 41 7 43 10 30Z') +
    shape('#734938', 'M6 5 16 9 26 6 38 11 42 7 33 15 18 12 12 14Z') +
    paint('#d25131', 'M10 31 38 19 37 29 11 38Z') +
    line('#ffe3a1', 'M11 16 13 26M12 39H16M24 39H36', 2.3) +
    shape('var(--seal, #f9d578)', 'M14 22 24 17 29 26 19 31Z') +
    shape('#b96331', 'M29 26 24 17 28 18 33 26 24 31 19 31Z')),
  wrapper: tile(19,
    shape(silver, 'M8 8 17 4 23 7 31 3 40 10 36 23 40 36 33 44 21 41 10 44 12 27Z') +
    paint(white, 'M9 8 17 5 26 17ZM27 14 31 4 38 10ZM14 36 25 40 11 43Z') +
    paint('#688ca1', 'M19 6 24 8 31 4 25 16ZM11 16 19 24 11 25ZM30 28 39 36 33 43Z') +
    shape('var(--foil, #e7553e)', 'M9 17 19 20 36 15 35 25 38 32 23 30 11 36Z') +
    oval(23, 25, 6, 6, 'var(--seal, #ffba4b)', ink) +
    paint('#a43b30', 'M23 21 27 25 23 29 19 25Z') +
    line('#ffd7ac', 'M13 20 14 24M32 19 31 23')),
  tetrad: tile(-10,
    shape('#fff5d3', 'M8 4H30L40 14V44H8Z') +
    line('#75aac7', 'M11 14H28M11 20H36M11 26H36M11 32H36M11 38H36') +
    line('#de755d', 'M17 5V43') +
    line('#3c5153', 'M8 10H11M8 18H11M8 26H11M8 34H11', 3) +
    shape('#e2b56d', 'M30 4V14H40Z')),
  sticks: bagArt({ id: 'sticks' }).replace('class="bagArt"', 'class="materialArt"'),
}

// An upgrade can also show the tool kept from the first step.
export function materialArt(kind) {
  if (Object.hasOwn(parts, kind)) return parts[kind]
  return craftArt(kind, 1)
}

// Reuse the same silhouette on the belt, in the bag and at a work surface.
// Unknown scraps have no drawing. They must never be treated as a crafted tool.
export function itemPicture(id) {
  const kind = typeof id === 'string' && isRest(id) && food(id)?.kind
  if (kind && Object.hasOwn(parts, kind)) {
    const tint = wrapperColours(food(id).of)
    const colour = tint ? ` style="--foil:${tint.main};--seal:${tint.rim}"` : ''
    return parts[kind].replace('class="materialArt"', 'class="bagArt"' + colour)
  }
  return bagArt({ id })
}
