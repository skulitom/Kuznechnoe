import { streetBrick } from './gagarinaOne.js'

// Low houses between the school lane and the five-storey terraces.
// The footprints and stairs are mapped. The brick finish at No. 8 and
// the individual balcony and frame finishes are estimates.
export const lowPair = new Set([183583320, 183583316])

export function lowHouse(data) {
  const { id, floor, pitch, eaves, box, shadow, tiled } = data
  const { brickWindow, stairWindow } = tiled.brickWindows(data)
  const { balconyDoor } = tiled.panels(data)
  const wall = streetBrick(data, [floor + pitch - .34, eaves])
  const stone = id === 183583320 ? 0xb3afa5 : 0xc9bca5
  const trim = id === 183583320 ? 0xe0e1da : 0xe8dfcb

  function window({ i, u, width, sill, height, stair, onBalcony }) {
    // The lower panel belongs to the narrow (35%) leaf of the sash.
    // The fixed light on its right keeps a stone sill above the brick.
    const leaf = onBalcony ? width * .35 : 0, fixed = width - leaf
    const deck = floor + i * pitch + .02 + .147 / 2, head = sill + height
    const d = wall.open(i, u, width, sill, head, onBalcony ? -1 : 0, leaf, deck)
    if (stair) {
      stairWindow(u, i, width, sill, head, d)
      box(u - width * .18, sill + height / 2, d + .026, .065, height, .059, trim)
    } else if (onBalcony) {
      balconyDoor(u, i, width, sill, head, d, -1)
      const door = u - fixed / 2, meeting = door + leaf / 2
      box(door, (sill + deck) / 2, d + .023, leaf, sill - deck, .046, trim)
      box(door, (sill + deck) / 2, d + .052, leaf - .15, sill - deck - .16, .018, stone)
      box(door, deck + .03, d / 2, leaf, .06, -d + .08, 0x85807a)
      box(meeting, (head + deck) / 2, d + .031, .068, head - deck, .072, trim)
      box(meeting - .066, deck + 1.065, d + .073, .028, .155, .079, 0x454848)
    } else brickWindow(u, i, width, sill, head, d)

    box(u, head + .055, .039, width + .27, .11, .105, stone)
    box(u + leaf / 2, sill - .035, (d + .18) / 2, fixed + (leaf ? .05 : .15), .07, .18 - d, trim)
    shadow(u + leaf / 2, sill - .07, fixed + .26, .29)
  }

  function enclosure(u, slab, span, depth) {
    // The four lights and their transom share the night light with the
    // side glass. Account for the crop at the edge of the fittings sheet.
    const post = span * 51 / (256 * .95)
    const high = slab + 1.72 * (1 - (67 / 192 - .035) / .93) + 1
    for (const x of [u - post, u, u + post])
      box(x, slab + 1.86, depth + .021, .056, 1.72, .06, trim)
    box(u, high, depth + .024, span - .06, .052, .066, trim)
    box(u, slab + 2.705, depth + .025, span + .136, .067, .127, stone)
  }
  return { window, enclosure, finish: wall.finish }
}
