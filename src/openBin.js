// A litter bin that things can fall into: four walls, a rim and the rubbish some way below it. `box` is
// the block of the frame it stands in: x, y, z, width, height, depth, colour. `low` and `high` are the
// bottom and the top, and `deep` is how far down the rubbish lies.
export function openBin(box, x, z, w, d, low, high, colour, { rim = colour, deep = .24, thin = .022, edge = .04, inside = 0x2b2621 } = {}) {
  const middle = (low + high) / 2, tall = high - low
  for (const s of [-1, 1]) {
    box(x + s * (w - thin) / 2, middle, z, thin, tall, d, colour)
    box(x, middle, z + s * (d - thin) / 2, w - 2 * thin, tall, thin, colour)
    box(x + s * (w / 2 - .012), high - edge / 2 + .004, z, .044, edge, d + .024, rim)
    box(x, high - edge / 2 + .004, z + s * (d / 2 - .012), w - .06, edge, .044, rim)
  }
  box(x, high - deep - .03, z, w - 2 * thin, .05, d - 2 * thin, inside)
  // Old paper on the bottom.
  box(x + .16 * w, high - deep, z - .14 * d, .3 * w, .035, .24 * d, 0xb9b4a4)
  box(x - .18 * w, high - deep - .004, z + .12 * d, .26 * w, .03, .3 * d, 0x7d8f9b)
}
