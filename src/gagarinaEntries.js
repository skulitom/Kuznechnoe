// Gagarina 1. The stair windows in gagarina.js use the six mapped
// entrances, not the equally spaced centres of the flats alongside them.
export function gagarinaEntries({ L, angle, doors, box, image, shadow, numberTile }) {
  if (L < 14 && Math.sin(angle) < 0 && numberTile != null) {
    // Estimated position on the brick pier towards Solnishko. The enamel
    // plate gets both the street and house number from the town's atlas.
    const u = L - .89
    box(u, 2.37, .04, .734, .55, .064, 0x3b4546)
    image(numberTile, u, 2.11, .7, .52, .08)
    shadow(u, 2.096, .85, .13)
  }
  for (const { u } of doors) {
    for (let n = 1; n < 5; n++) {
      const low = -.11 + n * 2.945, h = 1.826, half = 1.04 / 2
      // Return the jambs to the brick, leaving the double sash inside
      // their front edge. The lowest sill clears the porch roof below.
      for (const sign of [-1, 1])
        box(u + sign * (half + .044), low + h / 2, .067, .088, h, .122, 0xa29b8b)
      box(u, low + h + .058, .075, 1.354, .116, .138, 0xb3ad9f)
      box(u, low - .034, .106, 1.294, .068, .2, 0xbab9af)
      box(u, low + h / 2, .069, .028, h - .26, .047, 0xd3d0c4)
      if (n > 1) shadow(u, low - .068, 1.51, .38)
    }
  }
}
