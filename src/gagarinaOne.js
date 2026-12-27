import { pierced } from './shopKit.js'

// The six brick blocks use the same floor heights and recessed windows.
export const brickBlocks = new Map([
  [166152622, 1], [132125886, 2], [166152623, 3], [40810477, 4], [77045657, 5], [40810480, 6],
])

// Stair windows sit over the mapped entrances, which can be offset
// from the equally spaced centres of the flats alongside them.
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

// The windows sit inside the same continuous courses on all
// four sides. Each wall is split at the floors first so that pierced()
// only has to deal with one row of openings at a time.
export function streetBrick({ local, solid, bricks, L, eaves }, rowTops, base = .585) {
  const rows = Array.from({ length: rowTops?.length ?? 5 }, () => [])
  function open(n, u, w, sill, head, door, leaf, floor) {
    const left = u - w / 2, right = u + w / 2, depth = -.135
    const l = door < 0 ? left + leaf : left, r = door > 0 ? right - leaf : right
    rows[n].push({ left: l, right: r, sill, top: head })
    if (door) {
      // Continue just the door opening down to the top of the slab.
      const a = door < 0 ? left : r, b = door < 0 ? l : right
      rows[n].push({ left: a, right: b, sill: floor, top: head })
      for (const x of [a, b]) solid.face([local(x, floor, 0), local(x, sill, 0),
        local(x, sill, depth), local(x, floor, depth)], 0xc6bda9)
    }
    // Model the painted bevel on the gables and at eye level. Higher up
    // the long walls, the painted frames suffice.
    const bevel = n === 0 || L < 14
    const inset = (x, y) => local(x + (x === left ? .043 : -.043), y + (y === sill ? .043 : -.043), depth)
    function corner(a, b, c, d, tint) {
      const back = bevel ? depth + .029 : depth
      const p = local(a, b, back), q = local(c, d, back)
      solid.face([local(a, b, 0), local(c, d, 0), q, p], tint)
      if (bevel) solid.face([p, q, inset(c, d), inset(a, b)], 0xdfdaca)
    }
    corner(left, sill, left, head, 0xc6bda9)
    corner(right, head, right, sill, 0xc6bda9)
    corner(left, head, right, head, 0x897c6a)
    corner(r, sill, l, sill, 0xd6d1c8)
    return depth
  }
  function finish() {
    let y = base
    for (const [n, holes] of rows.entries()) {
      const high = rowTops?.[n] ?? (n === rows.length - 1 ? eaves : y + 2.945)
      pierced(0, L, y, high, holes, (l, r, low, top) => {
        const a = l / 10.4, b = r / 10.4, c = low / 2.1, d = top / 2.1
        bricks.face([local(l, low, 0), local(r, low, 0), local(r, top, 0), local(l, top, 0)],
          0xfaf8f1, [a, c, b, c, b, d, a, d])
      })
      y = high
    }
  }
  return { open, finish }
}

// Inferred from the neighbouring blocks. Keep the vents on the exposed
// plinth, clear of the porch aprons and the pipe along the wooded side.
export function plinth({ L, doors, box, at }) {
  let start = 0
  function cap(end) {
    box((start + end) / 2, .571, .029, end - start, .047, .071, 0x989588)
  }
  for (const { u } of doors) {
    cap(u - .84)
    start = u + .84
  }
  cap(L)
  const vents = L < 14 ? [L * .31, L * .69] : doors.map(({ u }) => u + 4)
  for (const u of vents) {
    if (at(u, .08) > .19) continue
    box(u, .35, .023, .75, .319, .063, 0x666259)
    box(u, .35, .058, .68, .245, .026, 0x302f2b)
    for (let i = -2; i <= 2; i++)
      box(u + i * .12, .35, .079, .025, .248, .028, 0x88857a)
  }
}

// The open timber balcony above the white enclosure in photo 186318.
export function timberBalcony({ u, y, d, w, box, solid, local }) {
  const iron = 0x948b74
  for (const x of [u - w / 2, u + w / 2]) {
    box(x, y + 1.617, d, .034, 1.032, .034, iron)
    box(x, y + 2.118, d / 2, .034, .034, d, iron)
  }
  box(u, y + 2.118, d, w, .034, .034, iron)
  const wood = [0x9f6c40, 0x966337, 0x815432, 0x92603c, 0x835d3f]
  function boards(count, point) {
    for (let i = 0; i < count; i++) {
      const l = (i + .025) / count, r = (i + .975) / count
      solid.face([point(l, .12), point(r, .12), point(r, .99), point(l, .99)], wood[i % wood.length])
    }
  }
  boards(25, (t, h) => local(u + (t - .5) * (w - .045), y + h, d - .013))
  for (const s of [-1, 1])
    boards(8, (t, h) => local(u + s * (w / 2 + .01), y + h, .02 + t * .961))
}
