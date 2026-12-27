import { loggias, recessed } from './terracePlan.js'

// Yubileynaya 12 in DomoPhoto 186271, left to right, ground floor first.
// Preserve the street model's estimates for the other three blocks.
// Each storey has a white frame, dark timber or an open rail.
const silver = [
  'wwwww', 'wtwwo', 'wowww', 'otwww', 'ooowo', 'owwow',
  'owwoo', 'wowww', 'owowo', 'wowww', 'oooww', 'wwwoo',
]
const red = [
  'owoow', 'oowwo', 'wooww', 'otwoo', 'oowwo', 'wtoow',
  'oowoo', 'wooww', 'owoot', 'oowwo', 'woowt', 'owwoo',
]
const trim = 0xd1cfc4
// Weathered parapets from 3dfxVoodoo3, DomoPhoto 186271, CC BY-SA 4.0.
const parapets = [
  [[231, 302], [330, 316], [330, 350], [231, 338]],
  [[97, 382], [211, 395], [211, 427], [97, 416]],
]

// The narrow sash on the open loggias is a door. Its lower leaf runs
// to the slab and only the fixed window has a projecting sill.
export function innerDoor({ brickWindow, local, solid, box }, u, span, y, pitch, n, sign) {
  const width = 2.405, leaf = width * .35, fixed = width - leaf
  const floor = y + .159 / 2, sill = y + .718, top = y + 2.464
  const door = u + sign * fixed / 2, post = door - sign * leaf / 2
  const l = u - span / 2, r = u + span / 2
  // Shade inside the overhang. A single face reaches between the webs.
  solid.face([local(l, floor, .008), local(r, floor, .008),
    local(r, y + pitch - .07, .008), local(l, y + pitch - .07, .008)], 0x746f65)
  brickWindow(u, n, width, sill, top, .016, sign)
  box(door, (sill + floor) / 2, .023, leaf, sill - floor, .045, 0xc8c5ba)
  box(door, floor + .034, .063, leaf, .068, .126, 0x89847b)
  box(post, (top + floor) / 2, .036, .06, top - floor, .064, trim)
  box(post + sign * .061, floor + 1.068, .072, .026, .151, .058, 0x514f49)
  box(u - sign * leaf / 2, sill - .027, .083, fixed + .051, .054, .166, trim)
  box(u, top + .023, .048, width + .132, .061, .096, 0xaca89e)
}

export function terraceBalcony(side, { i, n, k, u, w, y, pitch, d, left, right, ten, grey, wall, sill }) {
  const { box, local, solid, loggiaWindow } = side
  const edge = ten ? d - .09 : d + .053
  box(u, y, edge / 2, w, .159, edge, 0x939189)
  box(u, y + (ten ? .665 : .551), d - .022, w, ten ? .792 : 1.018, .147, trim)
  wall(2, parapets[k % 2], u - w / 2, w, y + (ten ? .31 : .033), y + 1.057, d + .064, 2, 1)
  sill(u, y + 1.053, w, d + .038)
  if (ten) {
    // No. 10. The arch dies into the underside of the slab. End the
    // slab here so a straight concrete lip never crosses the opening.
    const arch = (j, high) => local(u + w * (j / 12 - .5),
      y + (high ? .31 : .237 * Math.sin(j * Math.PI / 12) - .033), d + .072)
    const foot = (j, h = -.0795) => local(u + w * (j / 12 - .5), y + h, edge)
    for (let j = 0; j < 12; j++) {
      solid.face([arch(j, false), arch(j + 1, false), arch(j + 1, true), arch(j, true)], trim)
      solid.face([arch(j, false), foot(j), foot(j + 1), arch(j + 1, false)], 0x7f766f)
    }
    solid.face([foot(0, .0795), foot(0, .31), foot(12, .31), foot(12, .0795)], 0x908e83)
    solid.face([foot(0, .31), arch(0, true), arch(12, true), foot(12, .31)], trim)
    if (!recessed(i - 1)) solid.face([foot(0), arch(0, false), arch(0, true), foot(0, .31)], trim)
    if (!recessed(i + 1)) solid.face([foot(12), foot(12, .31), arch(12, true), arch(12, false)], trim)
  }

  const span = right - left - .11, mid = (left + right) / 2
  const frame = (grey ? silver : red)[loggias.indexOf(i)][n]
  if (frame === 'o') {
    innerDoor(side, mid, span, y, pitch, n, i % 2 ? 1 : -1)
    for (let a = 0; a < 4; a++) box(mid + span * (a - 1.5) / 4, y + 1.183, d, .027, .266, .035, 0x554a42)
    box(mid, y + 1.308, d, span, .048, .047, 0x726e68)
  } else {
    // Fit the posts to the dividers painted on the shared glazing sheet.
    // No. 10 has deeper bottom rails behind its arches.
    const timber = frame === 't', colour = timber ? 0x6c4937 : trim
    const cell = timber ? 1 : (i + 3 * n + side.id) % 9 === 0 ? 0 : 2 + (i + n + side.id) % 2
    const lights = [4, 5, 3, 5][cell], post = timber ? .076 : .049
    const z = ten ? edge - .043 : d + .008
    const low = y + 1.059, high = y + pitch - .071
    loggiaWindow(mid, n, span, low, high, z, cell)
    box(mid, high - .033, z, span, .066, .084, colour)
    box(mid, low + .036, ten ? d - .094 : z, span, .076, ten ? .172 : .084, colour)
    for (let b = 0; b <= lights; b++) {
      const x = mid + (b / lights - .5) * (b === 0 || b === lights ? span - post : span)
      box(x, (low + high) / 2, z + .019, post, high - low, .061, colour)
    }
    if (timber) box(mid, y + 2.38, z + .021, span, .057, .065, colour)
  }
  if (n === 4) box(u, y + pitch, d * .5, w, .143, d + .081, 0x88847b)
}
