import { balconyBays, gardenBays } from './eastLayout.js'
import { endFoot, endPitch as pitch, storeys, tile } from './tiledPlan.js'

// Glass on the garden side, left to right in 186306 and 186308. Each
// column reads down from the eaves: white, brown timber or open. Where
// foliage hides the bottom windows, the frame colours are estimates.
const enclosures = {
  175525466: ['wwwbw', 'wwwww', 'wwwww', 'oowww', 'wwwww', 'wbwww', 'wwbww', 'oowww', 'owwww'],
  69713250: ['bobww', 'ooobw', 'wbwww', 'wwwwb', 'owobw', 'owbow', 'oowow', 'wwobw', 'booow'],
}
// The red and white dishes attach either to a balcony or to the flat strip
// between two stacks. Their offsets from the nearest jamb are estimates.
const dishes = {
  175525466: [[1.82, 4], [1.84, 1], [4.29, 1], [5.94, 4, true], [5.92, 2], [6.94, 4], [10.9, 2, true], [10.93, 4], [14.9, 3]],
  69713250: [[1.95, 3], [6.94, 1], [7.65, 3], [11.92, 3, true], [14.64, 4], [14.39, 2, true]],
}

// Two 121-LO blocks at Gagarina 7 and 8 share a 3.18 m panel grid. Door recesses
// follow the actual mapped returns. The apartment side has groups of two and
// three concrete loggias with a curved soffit below each solid balustrade.
// The bare ends are in tiledBlock.js.
// DomoPhoto 186306–8, July 2020. The garden has silver-grey panels with
// dark strips between the windows. On the other side only the flanks of
// the stair towers are white. No. 8's unseen entrance side follows No. 7.
export function panelBlocks({
  tops, id, L, doors, eaves, local, box, shadow, tube, surface, entry, solid, forward,
}, facing) {
  const teal = 0x30545b, green = 0x396069, chalk = 0xf5f5f1, silver = 0xc7cdd2
  const foot = endFoot + .025, parapet = endFoot + pitch * storeys
  const { tile: fill, seal, seam } = facing
  const garden = forward && L > 43
  // A return just under a metre wide joins each stair projection to the flats.
  if (L < 1.24) {
    fill(0, L, foot, eaves, chalk)
    for (let n = 1; n <= storeys; n++) seal(0, L, endFoot + n * pitch)
    return
  }
  // The edge and centre lines come from the same upright joints on every
  // floor. Opening sizes and the depth of the reveals are estimates.
  function attic(l, r, colour, overBalcony = false) {
    const u = (l + r) / 2, y = parapet + .36
    fill(l, r, parapet, eaves, colour)
    seal(l, r, parapet)
    if (l > .1) seam(l, parapet + .14, eaves)
    const d = overBalcony ? 1.288 : 0
    box(u, y, d + .012, .298, .229, .048, 0x989c96)
    box(u, y, d + .031, .222, .161, .027, 0x363a3b)
  }
  function bay(l, r, entrance = false) {
    const centre = (l + r) / 2
    const flank = entrance ? 11 * tile : garden ? 9 * tile : 0
    const colour = entrance ? chalk : garden ? silver : green
    const width = entrance || garden ? 1.93 : 1.69
    const left = centre - width / 2, right = centre + width / 2
    if (flank) {
      fill(l, l + flank, foot, parapet, green)
      fill(r - flank, r, foot, parapet, green)
    }
    for (let n = 0; n < storeys; n++) {
      const y = endFoot + n * pitch, sill = y + .94, head = y + 2.45
      const a = l + flank, b = r - flank
      fill(a, b, n ? y : foot, sill, colour)
      fill(a, left, sill, head, colour)
      fill(right, b, sill, head, colour)
      fill(a, b, head, y + pitch, colour)
      if (n) seal(l, r, y)
      facing.window({ u: centre, n, left, right, sill, head })
    }
    if (l > .1) seam(l, foot, parapet - .14)
    attic(l, r, colour)
  }
  // The narrow and wide lights in photo 186307 sit at the two landings
  // of each flight. Keep their measured offsets from the door centre.
  const landings = [
    [.195, .905, .138, .39],
    [.175, .905, .553, .81],
  ]
  function stair() {
    const u = doors[0].u, width = 2.58, left = u - width / 2, right = u + width / 2
    bay(0, left, true)
    bay(right, L, true)
    attic(left, right, green)
    const start = entry(u, 21, { roof: false, threshold: .232 })
    fill(left, right, foot, endFoot + pitch, teal)
    box(u, start, .756, 2.83, .18, 1.69, 0x938e89)
    box(u, start + .14, .753, 2.98, .11, 1.77, teal)
    // A folded drip edge and lamp are visible from below the entry slab.
    box(u, start + .18, 1.626, 3, .053, .046, 0x667574)
    box(u, start - .122, .47, .41, .076, .238, 0x505757)
    box(u, start - .17, .47, .354, .035, .193, 0xe7dfbf)
    for (const side of [-1, 1])
      box(u + side * 1.25, eaves / 2, .047, .073, eaves - .34, .11, 0xbebfc1)
    const lEdge = left + .175 * width, rEdge = left + .905 * width
    fill(left, lEdge, endFoot + pitch, parapet, chalk)
    fill(rEdge, right, endFoot + pitch, parapet, chalk)
    for (let n = 1; n < storeys; n++) {
      const y = endFoot + n * pitch
      let low = y
      for (const [landing, [l, r, bottom, top]] of landings.entries()) {
        const a = left + l * width, b = left + r * width
        const sill = y + bottom * pitch, head = y + top * pitch
        fill(lEdge, rEdge, low, sill, green)
        if (a > lEdge) fill(lEdge, a, sill, head, chalk)
        facing.window({ u: (a + b) / 2, n, left: a, right: b, sill, head, landing })
        low = head
      }
      fill(lEdge, rEdge, low, y + pitch, green)
      seal(left, right, y)
    }
  }
  function arc(u, w, y, stained) {
    // The top is level. The curved underside and its return are visible
    // when looking up from the ground between the blocks.
    const d = 1.24
    const bottom = (t) => y - 0.403 + 0.315 * (1 - (2 * t - 1) ** 2)
    const point = (t, v, z) => local(u + (t - 0.5) * w, v, z)
    const sample =
      stained
        ? [
            [494, 224],
            [597, 258],
            [597, 311],
            [494, 270],
          ]
        : [
            [149, 249],
            [244, 266],
            [244, 294],
            [149, 282],
          ]
    surface(
      stained ? 306 : 308,
      sample,
      (s, t) => point(s, (1 - t) * (y + 0.951) + t * bottom(s), d + 0.009),
      14,
      1,
    )
    box(u, y, d * 0.5, w, 0.14, d, 0x909092)
    box(u, y + 0.972, d, w + 0.018, 0.053, 0.138, 0xb9b4a7)
    for (let i = 0; i < 14; i++) {
      const a = i / 14,
        b = (i + 1) / 14
      solid.face(
        [
          point(a, bottom(a), d),
          point(b, bottom(b), d),
          point(b, bottom(b), d - 0.195),
          point(a, bottom(a), d - 0.195),
        ],
        0x817f79,
      )
      // The dark joint is flush with the concrete. Follow the soffit
      // with a thin strip rather than a cylinder at every subdivision.
      solid.face([
        point(a, bottom(a) + .077, d + .014), point(b, bottom(b) + .077, d + .014),
        point(b, bottom(b) + .111, d + .014), point(a, bottom(a) + .111, d + .014),
      ], 0x6a6863)
    }
    shadow(u, y, w + 0.32, 1.81)
  }
  // The open loggias have an inner window and a door in the shade of
  // the upper slab. The narrow sash (35%) lines up with the door below.
  function inner(u, y, n, side) {
    const span = 2.2, leaf = span * .35, fixed = span - leaf
    const d = .131, sill = y + 1.03, head = y + 2.37
    const door = u + side * fixed / 2, post = door - side * leaf / 2
    facing.balconyDoor(u, n, span, sill, head, d, side)
    box(door, y + .565, d, leaf, .93, .041, 0xbebcb0)
    box(door, y + .56, d + .027, leaf - .16, .73, .02, 0x929288)
    box(post, y + 1.24, d + .022, .059, 2.27, .064, 0xcac9c1)
    box(post + side * .068, y + 1.18, d + .072, .026, .146, .052, 0x575248)
    box(u - side * leaf / 2, sill - .026, d + .04, fixed + .066, .052, .157, 0xcbcbc8)
    box(u, head + .024, d, span + .12, .057, .095, 0xafaead)
    for (const sign of [-1, 1]) {
      const low = sign === side ? y + .107 : sill
      box(u + sign * span / 2, (low + head) / 2, d, .056, head - low, .085, 0xb6b5b0)
    }
  }
  // The laundry is on the fourth floor at the left of 186308. The
  // folds hang clear of both the rear door and the concrete parapet.
  function laundry(u, w, y) {
    const top = y + 2.16, d = .878
    tube([u - w / 2 + .08, top, d], [u + w / 2 - .08, top, d], .009, 0x777569)
    for (const [left, width, drop, colour] of [[-1.26, .61, .84, 0x6898ae], [-.55, .89, 1.01, 0xdfdfd4], [.48, .51, .77, 0x68a6a0]]) {
      const point = (i, bottom) => local(u + left + width * i / 7, top - (bottom ? drop + .028 * Math.sin(i) : 0),
        d + (bottom ? .045 * Math.cos(i * 2) : 0))
      for (let i = 0; i < 7; i++) solid.face([point(i, 1), point(i + 1, 1), point(i + 1, 0), point(i, 0)], colour)
      for (const x of [.052, width - .052]) box(u + left + x, top, d, .023, .084, .042, 0xb69b69)
    }
  }
  function stack(u, w, j, column) {
    // The backing stops inside the side walls, clear of the ends of the slabs.
    box(u, 7.98, 0.051, w - 0.05, 14.91, 0.08, 0x46494a)
    for (const side of [-1, 1]) box(u + side * (w * 0.5 - 0.061), 8.036, 0.641, 0.082, 14.95, 1.271, 0xb3b0a7)
    box(u, 15.22, 0.632, w, 0.166, 1.32, 0x5c605e)
    box(u, 15.55, 1.208, w - 0.022, 0.632, 0.16, teal)
    for (let n = 0; n < storeys; n++) {
      const frame = column[storeys - 1 - n]
      const open = frame === 'o', wood = frame === 'b'
      const y = 0.653 + n * pitch
      arc(u, w, y, open || (n === 4 && j === 0))
      tops?.roof?.face([[-1, .09], [1, .09], [1, 1.22], [-1, 1.22]].map(([i, d]) => local(u + i * (w / 2 - .083), y + .107, d)))
      if (open) {
        box(u, y + 1.31, .108, w - .25, 2.427, .023, 0x383638)
        for (const sign of [-1, 1]) box(u + sign * w * .467, y + 1.795, .62, .072, 1.804, 1.16, 0x89877d)
        inner(u, y, n, j % 2 ? 1 : -1)
        if (id === 69713250 && j === 0 && n === 3) laundry(u, w, y)
      } else {
        // Keep the timber and replacement frames in their photographed
        // positions. Each post lands on a divider in the glazing below.
        const cell = wood ? 1 : (j + 3 * n + id) % 7 === 0 ? 0 : 2 + (j + n) % 2
        const lights = [4, 5, 3, 5][cell], width = w - .19
        const low = y + .99, top = n === storeys - 1 ? 15.14 : y + pitch - .06
        const c = wood ? 0x775239 : 0xc6c7c3, d = 1.168
        facing.loggiaWindow(u, n, width, low, top, d, cell)
        for (let i = 0; i <= lights; i++)
          box(u + width * (i / lights - .5), (top + low) / 2, d + .021, wood ? .076 : .049, top - low, .062, c)
        box(u, low + .027, d + .035, width + .04, .054, .116, c)
        box(u, top - .026, d + .025, width + .04, .052, .078, c)
      }
    }
  }
  if (garden) {
    const w = L / gardenBays
    for (let j = 0; j < gardenBays; j++) {
      const u = (j + 0.5) * w, column = balconyBays.indexOf(j)
      if (column < 0) bay(j * w, (j + 1) * w)
      else {
        fill(j * w, (j + 1) * w, foot, parapet, green)
        attic(j * w, (j + 1) * w, green, true)
        stack(u, w, j, enclosures[id][column])
      }
    }
    for (const [j, n, red] of dishes[id]) {
      const u = w * j, y = 1.186 + n * pitch
      const d = balconyBays.includes(Math.floor(j)) ? 1.24 : 0
      const rim = a => [u + .299 * Math.cos(a), y + .304 * Math.sin(a), d + .372 - .153 * Math.sin(a)]
      const colour = red ? 0xa92428 : 0xe3e0d7
      tube([u, y - .124, d - .03], [u, y, d + .316], .027)
      for (let k = 0; k < 16; k++) {
        const a = rim(k * Math.PI / 8), b = rim((k + 1) * Math.PI / 8)
        solid.face([local(...a), local(...b), local(u, y, d + .316)], colour, null, [0, 1, 2])
      }
      tube(rim(-Math.PI / 2), [u, y, d + .724], .015)
      tube([u, y, d + .694], [u, y + .043, d + .755], .046, 0x736f6a)
    }
    return
  }
  if (doors.length) return stair()
  const count = Math.max(1, Math.round(L / 3.12))
  for (let j = 0; j < count; j++) bay(j * L / count, (j + 1) * L / count)
}
