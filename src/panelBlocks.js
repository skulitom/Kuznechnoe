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
  tops, id, L, doors, eaves, local, box, wall, shadow, tube, surface, entry, solid, forward,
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
      3,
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
      rodArc(a, b, 0.094, 0.017, 0x6a6863)
    }
    function rodArc(a, b, v, r, c) {
      tube([u + (a - 0.5) * w, bottom(a) + v, d + 0.018], [u + (b - 0.5) * w, bottom(b) + v, d + 0.018], r, c)
    }
    shadow(u, y, w + 0.32, 1.81)
  }
  const windows = [
    [
      [490, 154],
      [594, 194],
      [594, 253],
      [490, 214],
    ],
    [
      [620, 351],
      [694, 372],
      [694, 410],
      [620, 393],
    ],
    [
      [490, 457],
      [594, 478],
      [594, 509],
      [490, 494],
    ],
    [
      [492, 587],
      [594, 608],
      [594, 662],
      [492, 649],
    ],
  ]
  // Set the picture of the inner door a metre behind the edge. The washing
  // in 186308 only hangs on the left of the fourth storey of No. 8.
  const washing = [[146, 316], [260, 323], [260, 368], [146, 361]]
  const back = [[280, 232], [364, 247], [364, 286], [280, 276]]
  const shaded = [[286, 340], [360, 348], [360, 378], [286, 369]]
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
      const d = open ? 0.131 : 1.168
      const top = n === storeys - 1 ? 15.14 : y + pitch - .06
      const sample = wood ? 3 : (j + n) % 3
      const inside = j === 0 && n === 3 ? washing : j === 1 && n === 4 ? back : shaded
      if (open && j > 1) {
        // Inside the overhang one glazed door and a window stand in shade.
        const side = j % 2 ? 1 : -1, light = u - side * .46
        const jamb = u + side * .78
        wall(306, windows[(j + n) % 3], light - .69, 1.38, y + 1.03, y + 2.31, d, 3, 2)
        wall(308, n % 2 ? shaded : back, jamb - .37, .74, y + 1.03, y + 2.31, d, 2, 2)
        box(jamb, y + .58, d, .74, .9, .04, 0xa7a598)
        box(u, y + 2.33, d, 2.35, .065, .07, 0xafaead)
        for (const a of [light - .69, light + .69, jamb - .37, jamb + .37])
          box(a, y + 1.66, d, .058, 1.33, .077, 0xb6b5b0)
        box(light, y + 1.01, d, 1.51, .052, .133, 0xcbcbc8)
      } else wall(open ? 308 : 306, open ? inside : windows[sample], u - w * 0.476, w * 0.952, y + 0.942, top, d, 6, 2)
      if (open) {
        box(u, y + 1.31, 0.108, w - 0.25, 2.427, 0.023, 0x383638)
        for (const sign of [-1, 1]) box(u + sign * w * 0.467, y + 1.795, 0.62, 0.072, 1.804, 1.16, 0x89877d)
      } else {
        const c = wood ? 0x6f4931 : 0xc6c7c3
        const panes = sample === 1 ? 3 : 4
        for (let k = 0; k <= panes; k++)
          box(u + w * (k / panes - .5) * .94, (top + y + 1) / 2, d + .04, .04, top - y - 1, .055, c)
        box(u, y + 1.021, d + 0.04, w - 0.082, 0.049, 0.116, c)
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
