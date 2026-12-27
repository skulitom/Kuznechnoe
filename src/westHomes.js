import { panels, photoPlane, photoWall } from './projection.js'
import { doorParts } from './doorParts.js'
import { pierced } from './shopKit.js'

// Priozerskoye Shosse, July 2020. The atlas, UV layouts and adaptations of
// 3dfxVoodoo3's images are CC BY-SA 4.0. See public/licenses.txt for source pages.
// Each source keeps its original pixel grid within its 1536 x 960 atlas cell.
import {
  stripedHouse as seventeen,
  vulkan,
  vulkanCanopy,
  vulkanPorches,
  salon,
  twins,
  twinPorch,
  cabinetRow,
  sixteen,
  eighteen,
} from './westLayout.js'
const eleven = 24877938
const flat = new Set([...twins, eleven, vulkan, seventeen, 58881420, 58901616])
const steel = 0x535455
const rect = (x, y, r, b) => [
  [x, y],
  [r, y],
  [r, b],
  [x, b],
]
const cabinetDoors = [
  [
    0,
    [
      [896, 646],
      [949, 643],
      [952, 741],
      [899, 748],
    ],
    0x916e4b,
  ],
  [
    0,
    [
      [961, 654],
      [1005, 651],
      [1006, 729],
      [962, 735],
    ],
    0xc5bbac,
  ],
  [
    2,
    [
      [430, 646],
      [478, 645],
      [480, 738],
      [433, 735],
    ],
    0x85888a,
  ],
  [
    2,
    [
      [647, 648],
      [708, 648],
      [709, 752],
      [648, 747],
    ],
    0x727779,
  ],
  [3, rect(791, 801, 825, 873), 0x6a7783],
  [3, rect(722, 787, 755, 880), 0x879399],
]
const windows = [
  [
    1,
    [
      [611, 266],
      [710, 237],
      [710, 386],
      [611, 408],
    ],
  ],
  [
    1,
    [
      [769, 216],
      [902, 171],
      [902, 340],
      [772, 371],
    ],
  ],
  [
    2,
    [
      [922, 246],
      [990, 270],
      [989, 395],
      [922, 381],
    ],
  ],
  [
    0,
    [
      [563, 289],
      [641, 263],
      [642, 395],
      [563, 414],
    ],
  ],
  [
    2,
    [
      [920, 475],
      [988, 482],
      [988, 606],
      [920, 606],
    ],
  ],
  [
    0,
    [
      [568, 504],
      [643, 496],
      [645, 619],
      [569, 617],
    ],
  ],
  [
    2,
    [
      [1049, 313],
      [1095, 329],
      [1095, 427],
      [1049, 416],
    ],
  ],
  [
    1,
    [
      [402, 343],
      [456, 326],
      [456, 419],
      [402, 428],
    ],
  ],
]
export function westHomes(scene, assets, rod, steps) {
  const panels3d = panels(scene, assets.brickwork)
  function decorate({ id, L, angle, doors, box, local, at, terrace, image, roomImage, shadow, base, eaves, solid, gaps = [] }) {
    if (!flat.has(id)) return false
    const short = L < 16
    const right = Math.cos(angle) > 0
    const wall = photoWall(panels3d, local)
    const pipe = (u, a, v, b, depth = 0.068, r = 0.019, colour = steel) =>
      rod(local(u, a, depth), local(v, b, depth), r, colour)
    const cabinet = (u, style, height = 1.2, width = 0.9, w = 0.35) => {
      const [tile, uv, tint] = cabinetDoors[style]
      const y = at(u, w) + 0.16
      for (const k of [-1, 1]) box(u + k * 0.33 * width, y - 0.18, w, 0.15, 0.43, 0.24, 0x726d64)
      box(u, y + height / 2, w, width, height, 0.52, tint)
      box(u, y + height, w, width + 0.044, 0.043, 0.59, 0x827f77)
      wall(tile, uv, u - width * 0.5, width, y, y + height, w + 0.269)
      const face = w + .279, lock = y + height * .47
      box(u, y + height / 2, face, .015, height, .018, 0x3a3934)
      box(u, lock + .049, face, .149, .036, .056, steel)
      box(u + .015, lock, face + .027, .062, .081, .041, 0x443831)
      if (style === 0 || style === 2 || style === 3) {
        // Fold the two rows of vents out of the rusted double doors.
        for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
          const x = u + s * width * .22, h = y + height * .72 + j * .042
          solid.face([local(x - .124, h, face + .024), local(x + .124, h, face + .024),
            local(x + .124, h + .027, face - .01), local(x - .124, h + .027, face - .01)], tint)
        }
      }
      shadow(u, y + height, width + 0.3, height)
      return y + height
    }
    const landing = (u, width, depth, height) => {
      const y = at(u, depth) + height
      box(u, y - 0.22, depth / 2, width, 0.44, depth, 0xb0aba2)
      steps.add(local(u, 0, depth / 2), angle, width, depth, base + y)
      return y
    }
    // The left sash is the door. Keep the sill below the other two
    // lights and extend the leaf down to the finished balcony surface.
    function balconyDoor(u, slab, width, style, timber = false) {
      const sill = slab + .818, edge = u - width / 2
      const door = width * .355, x = edge + door / 2
      const colour = timber ? 0x865b42 : 0xd8d5cb
      roomImage(style, u, sill, width, 1.51, .069, timber ? 0xc9ae94 : 0xffffff)
      box(x, slab + .448, .075, door, .763, .138, colour)
      box(x, slab + .456, .153, door - .121, .509, .025, timber ? 0x6e4832 : 0xaeb1aa)
      box(u + door / 2, sill - .028, .119, width - door, .067, .233, 0xc3c2bb)
      box(edge + door - .033, slab + 1.114, .108, .029, .183, .082, steel)
    }
    // On these buildings the gable wall continues up past the roof, while
    // the long face has a shallow projecting concrete slab.
    if (!short) {
      box(L / 2, eaves - 0.206, 0.31, L, 0.136, 0.72, 0x9e9b90)
      box(L / 2, eaves - 0.158, 0.68, L, 0.072, 0.064, 0x4f4d4b)
    } else if (right) {
      for (const s of [0.29, 0.7])
        for (const w of [-1.7, -16.5, -28.6]) {
          box(L * s, eaves + 0.192, w, 0.485, 0.462, 0.98, 0x96928c)
          box(L * s, eaves + 0.452, w, 0.618, 0.105, 1.16, 0x525150)
        }
    }
    // Repeat clean courses between openings. The lower part of each end
    // is taken from an unobscured patch just above the cabinet roofs.
    // No. 11 keeps its warm grey-brown brick on the long sides too (January 2017).
    if ((twins.has(id) || id === seventeen) && !short) {
      const n = Math.round(L / 4.28)
      const rows = Math.round((eaves - 0.56) / 1.42)
      for (let i = 0; i < n; i++)
        for (let k = 0; k < rows; k++)
          wall(
            5,
            [
              [317, 488],
              [557, 427],
              [557, 521],
              [317, 563],
            ],
            (L * i) / n,
            L / n,
            0.56 + ((eaves - 0.56) * k) / rows,
            0.56 + ((eaves - 0.56) * (k + 1)) / rows,
            0.01,
            5,
            2,
          )
    }
    if (twins.has(id)) {
      terrace(L / 2, 0, L + 0.27, 0.82)
      // Wet concrete at the foot of the brickwork, from the unobscured
      // strips beside the corner and below the windows in photo 186280.
      const courses = Math.ceil(L / 1.58)
      const bases = [
        [
          [340, 689],
          [422, 690],
          [422, 731],
          [340, 727],
        ],
        [
          [735, 700],
          [827, 704],
          [827, 762],
          [735, 752],
        ],
      ]
      for (let j = 0; j < courses; j++) {
        const patch = short ? j % 2 : [0, 1, 1, 0, 0, 1, 0][j % 7]
        wall(2, bases[patch], (L * j) / courses, L / courses, -0.093, 0.57, 0.012)
      }
      box(L / 2, 0.574, 0.019, L, 0.044, 0.067, 0x747069)
      if (short) {
        box(L / 2, eaves + 0.108, 0.007, L + 0.018, 0.287, 0.136, 0xaba799)
        box(L / 2, eaves + 0.284, 0.015, L + 0.18, 0.077, 0.268, 0x6a6d70)
        box(L / 2, eaves + 0.216, 0.084, L + 0.12, 0.051, 0.026, 0x404342)
      }
      if (short && id === eighteen && right) {
        // Two sloped vent hoods just behind the parapet.
        for (const u of [L * 0.334, L * 0.671]) {
          box(u, eaves + .322, -1.215, .58, .661, 1.23, 0x7f8183)
          box(u, eaves + .509, -.593, .518, .285, .03, 0x323538)
          const peak = (x, z) => local(u + x, eaves + .874 - Math.abs(x) * .77, z)
          for (const s of [-1, 1]) {
            const x = s * .35
            solid.face([peak(0, -.51), peak(x, -.51), peak(x, -1.91), peak(0, -1.91)], 0x50575c)
          }
          for (const z of [-.6, -1.83])
            solid.face([peak(-.29, z), peak(.29, z), peak(0, z)], steel, null, [0, 1, 2])
        }
      }
      if (short) {
        if (!right) {
          for (const a of [L * 0.435, L * 0.565])
            for (const y of [2.4, 5.36]) {
              image(3, a, y, 0.61, 0.676)
              box(a, y, 0.083, 0.71, 0.07, 0.174, 0xc9c6c0)
            }
          return true
        }
        // The pine obscures the centre of no. 16. Use matching coursing from
        // its neighbour there, with the original number plate and windows.
        const reverse = id === eighteen
        if (reverse)
          wall(
            2,
            [
              [136, 284],
              [798, 95],
              [800, 624],
              [138, 625],
            ],
            0,
            L,
            1.51,
            eaves,
            0.019,
            18,
            9,
          )
        else
          wall(
            0,
            [
              [784, 118],
              [1405, 265],
              [1402, 606],
              [794, 627],
            ],
            0,
            L,
            1.53,
            eaves,
            0.019,
            18,
            9,
          )
        const strip = reverse
          ? [
              [276, 566],
              [396, 563],
              [396, 625],
              [276, 626],
            ]
          : rect(800, 546, 887, 623)
        for (let j = 0; j < 8; j++)
          wall(reverse ? 2 : 0, strip, (j * L) / 8, L / 8, 0.511, reverse ? 1.51 : 1.53, 0.019)
        if (id === sixteen) {
          wall(
            1,
            [
              [971, 484],
              [1025, 488],
              [1025, 516],
              [971, 512],
            ],
            0.298,
            0.986,
            2.55,
            2.925,
            0.043,
          )
          // The pine masks much of 186279. Register the visible pair
          // over BOTH windows of the borrowed wall and omit the branches.
          for (const [x, first, last] of [[.459, 1207, 1229], [.588, 1245, 1266]]) {
            wall(0, strip, x * L - .471, .942, 2.405, 3.336, .029)
            wall(1, rect(first, 477, last, 524), x * L - .329, .658, 2.51, 3.211, .035)
          }
          // Cover the donor's second painted number at the opposite edge.
          wall(0, strip, L - 1.54, 1.54, 1.982, 3.118, .035)
        }
        // Project the narrow sills and lintels at the photographed
        // apertures. No. 18 has its pair just left of the centre line.
        const axes = reverse ? [.396, .521] : [.459, .588]
        for (const t of axes) for (const h of [2.51, 5.45]) {
          box(t * L, h, .131, .729, .046, .261, 0xb8b8b2)
          box(t * L, h + .724, .069, .837, .085, .126, 0xaaa89e)
        }
        const styles = reverse ? [3, 4, 4, 2, 0, 2] : id === sixteen ? [1, 2, 1, 3, 0, 1] : [0, 1, 0, 1, 0, 3]
        // Follow the existing traces across the brick. Two short runs
        // turn straight into the wall, clear of the street number plates.
        const runs = reverse
          ? [[.875, 2.21], [.791, 3.66], [.705, 3.91], [.618, 5.23], [.18, 5.04], [.134, 2.18]]
          : [[.137, 2.32], [.217, 3.77], [.283, 3.91], [.376, 5.34], [.745, 2.27], [.825, 5.39]]
        cabinetRow(id, L).forEach((u, k) => {
          const lid = cabinet(u, styles[k], k % 2 ? 1.13 : 1.258, .95)
          const [t, y] = runs[k], x = L * t
          const shortRun = k === 0 || (reverse ? k === 5 : k === 4)
          const end = shortRun ? x + (x < L / 2 ? .23 : -.23) : x < L / 2 ? .02 : L - .02
          const bend = (a, h, d = .092) => local(a, h, d)
          rod(bend(u, lid, .215), bend(x, lid + .177), .022, steel)
          rod(bend(x, lid + .177), bend(x, y), .022, steel)
          rod(bend(x, y), bend(end, y), .022, steel)
          rod(bend(end, y), bend(end, y, .006), .024, steel)
          for (let v = y - .133; v > lid + .198; v -= 1.39)
            box(x, v, .073, .083, .039, .114, 0x716a61)
        })
        return true
      }
      // Ten bays, including two half-landings on the door side. The same
      // rhythm starts from opposite ends in 186278 and 186280. Keep each
      // stair light on the actual door axis even on the longer wall of 18.
      const bays = [1.12, 4.04, 7.81, 11.34, 14.34, 17.25, 20.25, 23.86, 27.54, 30.45].map(x => x * L / 31.6)
      if (doors.length === 2) {
        const [a, b] = doors.map(d => d.u)
        bays.splice(0, 10, a * .18, a * .56, a,
          ...[.216, .404, .596, .784].map(t => a + (b - a) * t), b, b + .44 * (L - b), b + .82 * (L - b))
      }
      bays.forEach((u, j) => {
        const stair = doors.some(d => d.u === u)
        for (let k = stair ? 1 : 0; k < 2; k++) {
          const y = 1.433 + k * 2.96, width = stair ? 1.25 : 1.84
          // Replaced triple sashes have white frames. The older airing
          // lights survive below the ochre projecting sills at the ends.
          const old = id === eighteen ? j < 2 : j >= 8
          let variant = (k ? [1, 3, 0, 7, 3, 1] : [4, 1, 5, 7, 0, 3])[(j + id) % 6]
          if (old) variant = id === eighteen ? (k ? 2 : 4) : (k ? j - 8 : 5)
          if (stair) variant = 6
          const [tile, uv] = windows[variant]
          const glass = stair ? [.5, .5, .78, .85, 1] : [.5, .5, .82, .85]
          wall(tile, uv, u - width / 2, width, y, y + 1.583, .046, 3, 2, glass)
          for (const k of [-1, 1]) box(u + k * (width / 2 + .017), y + .787, .054, .052, 1.581, .104, 0xbcbab2)
          box(u, y + 1.625, .053, width + .29, .112, .104, 0xaca79e)
          if (k && !stair && (old || j < 2 || j === 4)) {
            box(u, y - .103, .129, width + .153, .139, .256, 0x896e52)
            box(u, y - .184, .141, width + .12, .031, .248, 0x5a5143)
          }
          box(u, y - .014, .138, width + .121, .051, .29, 0xd2cec2)
          shadow(u, y, width + .34, .237)
        }
      })
      pipe(.03, 3.772, L - .03, 3.772)
      pipe(.03, 3.697, L - .03, 3.697)
      for (const { u } of doors) {
        const y = landing(u, 2.18, 1.43, .136)
        terrace(u, 0, 1.66, 3.19)
        image(21, u, y, 1.59, 2.37, .087, 0xa6aca4)
        doorParts(box, u, y, .087, 1.59, 2.37, 21)
        // Dark folded sheet over the lintel, pitched towards the lane.
        const head = y + 2.99, lip = y + 2.588
        const cover = (k, d, h) => local(u + k * 1.335, h, d)
        solid.face([cover(-1, .025, head), cover(-1, 1.84, lip), cover(1, 1.84, lip), cover(1, .025, head)], 0x716960)
        box(u, lip - .03, 1.826, 2.695, .094, .057, 0x51453c)
        box(u, head + .027, .046, 2.72, .116, .062, 0x817d78)
        box(u, y + 2.495, .807, 2.41, .144, 1.642, 0x908d82)
        shadow(u, head, 3.17, 1.65)
        for (const dir of [-1, 1]) {
          solid.face([cover(dir, .025, head), cover(dir, 1.84, lip), cover(dir, .025, lip)], 0x49382e, null, [0, 1, 2])
          const { offset, pierWidth, pierCenter, pierDepth, pipes, depth, radius } = twinPorch
          const x = u + dir * offset
          box(x, y + 1.217, pierCenter, pierWidth, 2.434, pierDepth, 0xbfb8ac)
          for (const dx of pipes) {
            const a = x + dx
            pipe(a, at(a, depth) - .056, a, y + 2.541, depth, radius, 0x82b9ae)
          }
        }
      }
      return true
    }

    if (id === vulkan) {
      if (short && !right) {
        // The photograph, with the doorway cut out of it. Brickwork from
        // `shift` metres to the right covers whatever stands in front of the
        // wall in the picture: the posts, the post box and the open door.
        const picture = photoPlane([130, 278], [624, 23], [633, 888], [124, 883]), foot = 0.03
        const photo = (l, r, lo, hi, shift = 0, w = 0.018) => panels3d.add(
          (s, t) => local(l + (r - l) * s, hi - (hi - lo) * t, w),
          (s, t) => {
            const [x, y] = picture((l + shift + (r - l) * s) / L, (eaves - hi + (hi - lo) * t) / (eaves - foot))
            return [x + 1536, y + 960]
          },
          Math.ceil((r - l) / 0.8), Math.ceil((hi - lo) / 0.8),
        )
        pierced(0, L, foot, eaves, gaps, photo)
        for (const [l, r, lo, hi, shift] of [
          [1.96, 2.32, foot, 0.8, 0.75], [1.96, 2.32, 3.36, 3.92, 0.75], [1.24, 2.8, 3.88, 4.46, 8.06],
          [3.72, 4.3, 1.18, 1.92, -0.86], [4.3, 5, 1.18, 1.92, -1.46], [4.82, 5.16, foot, 0.62, -0.5],
          [gaps[0]?.right ?? 7.7, 8.76, foot, 2.18, 0.96], [6.86, 7.3, 2.24, 2.44, 1.2],
        ]) photo(l, r, lo, hi, shift, 0.022)
        terrace(L / 2, 0, L, 4.34)
        // The entry sits under a thin concrete canopy. What hangs under it
        // belongs to volcano.js.
        box(5.97, 3.91, 1.24, 6.42, 0.163, 2.61, 0xb9a78f)
        box(5.97, 3.91, 2.51, 6.54, 0.19, 0.11, 0x827461)
        const { posts, depth, radius } = vulkanCanopy
        for (const u of posts) {
          pipe(u, -0.44, u, 3.87, depth, radius, 0x533b32)
          box(u, 3.79, depth, 0.24, 0.071, 0.24, 0x574640)
        }
        pipe(6.92, 7.15, 6.92, 7.38)
        rod(local(6.92, 7.38, 0.08), local(6.92, 7.82, 0.92), 0.038, steel)
        box(6.92, 7.82, 1.076, 0.26, 0.125, 0.68, 0xe8e4d8)
        return true
      }
      if (short) {
        for (const a of [L * 0.396, L * 0.64]) for (const y of [4.89, 7.79]) image(6, a, y, 0.54, 0.63)
        return true
      }
      if (right) {
        // Courtyard access is on the opposite long side of the shop.
        // Repeat the green window frames on the two residential floors.
        for (const { u } of doors) {
          landing(u, 2.3, 1.5, 0.168)
          image(20, u, 0.17, 1.4, 2.26)
          box(u, 2.63, 0.91, 2.87, 0.187, 1.99, 0x686058)
          shadow(u, 2.56, 3.08, 1.58)
        }
        for (let i = 0; i < 10; i++) {
          const u = ((i + 0.5) * L) / 10
          for (let j = 0; j < 3; j++) {
            if (!j && doors.some((d) => Math.abs(d.u - u) < 1.7)) continue
            const y = 1.403 + j * 2.96
            wall(
              3,
              i % 2
                ? [
                    [665, 353],
                    [765, 382],
                    [765, 501],
                    [665, 479],
                  ]
                : [
                    [817, 212],
                    [889, 248],
                    [889, 349],
                    [817, 322],
                  ],
              u - 0.853,
              1.706,
              y,
              y + 1.61,
              .05, 3, 2, [.5, .5, .81, .86],
            )
            box(u, y - 0.01, 0.112, 1.832, 0.086, 0.239, 0x6f5d52)
          }
        }
        return true
      }
      // Keep the continuous upper wall of Vulkan in 186300
      // but isolate each room so silhouettes stay inside the green frames.
      const height = eaves - .157
      const picture = photoPlane([640, 69], [1413, 502], [1417, 851], [638, 889])
      const part = (a, b, low, high, glass) => panels3d.add(
        (s, t) => local(a + s * (b - a), height * (high - t * (high - low)), .019),
        (s, t) => {
          const [x, y] = picture((a + s * (b - a)) / L, 1 - high + t * (high - low))
          return [1536 + x, 960 + y]
        },
        4, 3, glass,
      )
      for (let j = 0; j < 10; j++) {
        const pitch = L / 10, l = pitch * j, r = l + pitch
        const axis = j < 5 ? .435 : .461, u = l + axis * pitch
        part(l, r, .408, .701, [axis, .42, .448, .45])
        part(l, r, .701, 1, [axis, .478, .45, .436])
        for (const t of [.496, .779]) {
          const y = height * t
          box(u, y - .045, .125, 1.933, .102, .243, 0x74594a)
          box(u, y + .018, .149, 2.008, .044, .308, 0x918a79)
          shadow(u, y, 2.05, .286)
        }
      }
      terrace(L / 2, 0, L, 3.86)
      // The foreshortened lean-tos, their posts, bushes and even the
      // cabinets were printed on the ground floor behind their 3D copies.
      // Repeat unobstructed masonry from under the first glass blocks.
      const band = [[637, 669], [778, 680], [778, 705], [637, 695]]
      const rows = 11, course = (.408 * height - .21) / rows
      for (let i = 0; i < 14; i++) for (let j = 0; j < rows; j++)
        wall(3, band, L * i / 14, L / 14, .21 + j * course, .21 + (j + 1) * course, .022, 2, 1)
      box(L / 2, -.029, .027, L, .481, .089, 0x504b4b)
      for (const u of [1.427, 4.585, 7.624, 14.161]) {
        wall(3, [[671, 609], [760, 624], [760, 665], [671, 651]], u - .848, 1.696, 2.8, 3.383, .047)
        box(u, 3.425, .082, 2.082, .126, .158, 0x9f9c96)
        box(u, 2.785, .071, 1.82, .048, .157, 0xb6b4ae)
      }
      // Tall barred light between the red hoods.
      wall(3, [[1201, 699], [1235, 706], [1235, 825], [1201, 825]], 16.216, 1.9, .598, 3.308, .056)
      for (const x of [16.192, 18.14]) box(x, 1.939, .085, .062, 2.803, .133, 0x52603e)
      for (const y of [.555, 3.341]) box(17.166, y, .109, 2.051, .083, .211, 0x4a5136)
      for (let j = 0; j < 7; j++) pipe(16.206 + j * .32, .586, 16.206 + j * .32, 3.322, .154, .018, 0x464641)

      const rail = (a, b, r, c = steel) => rod(local(...a), local(...b), r, c)
      // The service pipes turn around the glass blocks above the shelter.
      const shelter = (x, d) => local(x, 2.126 - .182 * d, d)
      solid.face([shelter(.764, 0), shelter(.764, 1.492), shelter(6.666, 1.492), shelter(6.666, 0)], 0x89909a)
      for (let j = 0; j <= 24; j++) {
        const x = .79 + j * .244
        rod(shelter(x, 0), shelter(x, 1.492), .014, 0x67727c)
      }
      box(3.715, 1.823, 1.461, 5.918, .082, .064, 0x5d5851)
      for (let j = 0; j <= 5; j++) {
        const x = 1.02 + j * 1.074
        pipe(x, at(x, .26) - .06, x, 2.081, .26, .023, 0x4e4137)
      }
      for (let i = 0; i < 4; i++) cabinet(1.62 + i * 1.028, [5, 4, 1, 2][i], 1.05, .914, .637)
      for (const dx of [0, .102]) {
        const x = 2.736 + dx, high = 3.821 + dx, low = 2.277 - dx
        pipe(.01, high, x, high)
        pipe(x, high, x, low)
        pipe(x, low, x + 2.05, low)
        pipe(x + 2.05, low, x + 2.05, 2.097)
      }
      // Five drops and a taller capped grille on the neighbouring pier.
      for (let j = 0; j < 5; j++) {
        const u = 7.074 + j * .284
        pipe(u, at(u, .11), u, 2.529, .11, .021)
        rail([u, 2.529, .11], [u, 2.629, .02], .022)
      }
      for (const u of vulkanPorches.doors) {
        const y = landing(u, 2.01, 1.43, .095)
        const tint = u < 15 ? 0x733440 : 0x462d38
        const high = 3.898, lip = 3.242, half = 1.509
        const hood = (x, d) => local(u + x, high - d * (high - lip) / 2.11, d)
        solid.face([hood(-half, 0), hood(-half, 2.11), hood(half, 2.11), hood(half, 0)], tint)
        box(u, lip - .029, 2.085, half * 2 + .046, .094, .059, 0x44282d)
        for (let i = 0; i <= 8; i++) {
          const x = (i / 4 - 1) * half
          rod(hood(x, 0), hood(x, 2.11), .021, tint)
        }
        for (const k of [-1, 1]) {
          const x = u + k * vulkanPorches.offset
          solid.face([hood(k * half, 0), hood(k * half, 2.11), local(u + k * half, lip, 0)], tint, null, [0, 1, 2])
          rail([x, lip, .03], [x, lip, 2.084], .046)
          for (const d of vulkanPorches.depths)
            pipe(x, at(x, d) - .054, x, lip, d, vulkanPorches.radius, 0x4b4c41)
        }
        if (u < 15)
          wall(3, [[1056, 739], [1087, 744], [1089, 868], [1059, 868]], u - .596, 1.192, y, y + 2.31, .087)
        else image(20, u, y, 1.192, 2.31, .087, 0x728080)
        for (const k of [-1, 1]) box(u + k * .604, y + 1.14, .076, .05, 2.36, .144, 0x443632)
        box(u, y + 2.328, .071, 1.264, .076, .142, 0x5a4a47)
        box(u + .483, y + 1.07, .138, .041, .246, .102, 0x79706a)
        if (u < 15) {
          rail([u + 1.486, 3.913, .043], [u + 1.486, 4.127, .597], .029)
          box(u + 1.486, 4.108, .636, .178, .096, .298, steel)
          box(u + 1.486, 4.044, .636, .153, .047, .25, 0xc6b99c)
        }
        shadow(u, high, 3.468, 3.36)
      }
      // Green salon extension. Its depth is inferred from the visible return.
      const { left, right: far, depth } = salon
      box((left + far) / 2, 1.119, depth / 2, far - left, 3.24, depth, 0x527556)
      box(25.88, 2.784, 2.34, 8.07, 0.165, 4.986, 0x592c3c)
      for (let i = 0; i < 38; i++) box(21.957 + i * 0.211, 2.88, 2.34, 0.063, 0.062, 4.98, 0x683a42)
      // Face the door towards the cabinets. This is the short return
      // visible from the car park, perpendicular to the long brick wall.
      const panel = photoPlane([1290, 756], [1436, 745], [1436, 858], [1290, 868])
      panels3d.add(
        (s, t) => local(left - 0.021, 2.7 - t * 2.67, 0.04 + s * (depth - 0.063)),
        (s, t) => {
          const [a, b] = panel(s, t)
          return [a + 1536, b + 960]
        },
        8,
        6,
      )
      for (const u of [0.086, 1.013]) box(left - 0.038, 1.09, u, 0.111, 2.17, 0.086, 0x563d32)
      box(left - 0.035, 2.187, 0.536, 0.113, 0.089, 1.017, 0x54392b)
      for (let j = 0; j < 18; j++) box(left - 0.116, 2.678, 0.1 + 0.263 * j, 0.254, 0.237, 0.037, 0x723c46)
      box(left - 0.189, 2.61, depth / 2, 0.143, 0.09, depth + 0.156, 0x583541)
      const center = (left + far) / 2
      for (let i = 1; i < 16; i++) box(center, .141 + i * .156, depth + .012, far - left, .019, .033, 0x405f48)
      for (const x of [left, far]) box(x, 1.41, depth, .092, 2.644, .112, 0x374f41)
      box(center, 2.633, depth + .052, far - left + .27, .129, .153, 0x633841)
      box(25.88, 0.056, 4.668, 7.62, 0.207, 0.089, 0x414039)
      return true
    }
    if (id === eleven && !short && !right) {
      const stacks = [4.07, 12.26, 19.17, 26.61, 33.38, 41.25]
      const glass = [
        [0, 1],
        [2, 0],
        [0, 0],
        [3, 0],
        [4, 1],
        [0, 4],
      ]
      const tones = [0x9ea07c, 0x9dc9ad, 0x807c59, 0x407353, 0xcacac6]
      for (const [i, u] of stacks.entries()) {
        for (let j = 0; j < 3; j++) {
          const y = 0.57 + j * 2.96
          if (!j) {
            roomImage(8 + i, u, y + .84, 1.963, 1.515)
            box(u, y + .814, .084, 2.14, .067, .2, 0xd4d1ca)
            continue
          }
          balconyDoor(u, y, 1.963, 8 + (i + j) % 8, i === 1)
          const type = glass[i][j - 1]
          const tint = tones[type]
          const width = 3.052
          shadow(u, y, width + 0.494, 1.156)
          box(u, y, 0.551, width + 0.076, 0.139, 1.2, 0x999996)
          box(u, y + 0.99, 1.145, width, 0.067, 0.08, steel)
          for (const s of [-1, 1]) {
            box(u + s * 1.494, y + 0.546, 0.585, 0.072, 0.931, 1.171, tint)
            if (type) box(u + s * 1.503, y + 1.937, 0.547, 0.041, 1.958, 1.13, 0x777d78)
          }
          if (type) {
            box(u, y + 0.556, 1.122, width, 0.92, 0.097, tint)
            if (type === 2) {
              // The old timber enclosure in 186277 has a high transom,
              // four sashes and a shallow basket below the green boards.
              wall(
                4,
                [
                  [738, 359],
                  [846, 365],
                  [850, 480],
                  [738, 469],
                ],
                u - 1.51,
                3.02,
                y + 0.126,
                y + 2.753,
                1.182,
              )
              for (const dx of [-1.492, -.773, -.064, .682, 1.492])
                box(u + dx, y + 1.887, 1.203, .057, 1.768, .06, 0x695141)
              for (const h of [1.029, 2.254, 2.747])
                box(u, y + h, 1.203, width, .057, .061, 0x705644)
              for (const k of [-1, 1]) {
                const x = u + k * 1.53
                for (const d of [.053, 1.145]) box(x, y + 1.9, d, .063, 1.819, .066, 0x695141)
                box(x, y + 2.254, .596, .053, .057, 1.14, 0x705644)
              }
              box(u, y + .298, 1.291, width, .035, .036, steel)
              for (let j = -6; j <= 6; j++)
                rod(local(u + j * .243, y + .113, 1.139), local(u + j * .243, y + .298, 1.291), .013, steel)
            } else if (type === 3) {
              // Green side screens, with a dark open centre and washing
              // on the line inside, visible through the trees to the right.
              for (const k of [-1, 1]) {
                box(u + k * 1.19, y + 1.893, 1.133, .632, 1.762, .044, 0x39735b)
                box(u + k * .866, y + 1.893, 1.162, .045, 1.767, .047, 0x314839)
                box(u + k * 1.522, y + 1.877, .548, .024, 1.781, 1.113, 0x477d5e)
              }
              for (let m = 0; m < 6; m++)
                box(u, y + .164 + m * .151, 1.181, width, .022, .026, 0x5e7861)
              box(u, y + 2.706, 1.148, width, .099, .123, 0x464d41)
              pipe(u - 1.493, y + 2.19, u + 1.493, y + 2.19, .794, .012)
              for (const [dx, w, h, colour] of [[-.576, .428, .709, 0x3d4560], [-.094, .354, .655, 0xcdc9c0], [.365, .404, .809, 0x393d47]]) {
                box(u + dx, y + 2.19 - h / 2, .794, w, h, .034, colour)
                for (const k of [-1, 1]) box(u + dx + k * w * .37, y + 2.183, .794, .021, .073, .049, 0xad916b)
              }
            } else {
              image(16 + ((i + j) % 4), u, y + 0.976, width, 1.828, 1.127, 0xe0eee8)
              for (let k = 0; k < 7; k++) box(u, y + 0.164 + k * 0.117, 1.171, width, 0.023, 0.035, 0xc9cbc4)
            }
            box(u, y + 2.83, 0.582, width + 0.096, 0.104, 1.24, 0x92908a)
          } else {
            for (let k = 0; k <= 16; k++)
              box(u + (k - 8) * 0.18, y + 0.571, 1.116, 0.025, 0.869, 0.037, steel)
            box(u, y + 0.133, 1.131, width, 0.038, 0.036, steel)
            if (i === 1) {
              // The patterned throw falls in shallow folds over the
              // blue siding. The first two rows wrap over the rail.
              box(u, y + .553, 1.141, 3.016, .906, .077, 0x778897)
              for (let k = 1; k < 7; k++)
                box(u, y + .104 + k * .122, 1.183, 3.029, .018, .027, 0xb2c0c5)
              const crop = photoPlane([735, 296], [842, 311], [841, 351], [735, 335])
              panels3d.add((s, t) => {
                const fold = Math.sin(s * 10 * Math.PI)
                const h = t < .2 ? .952 + t * .65 : 1.082 - (t - .2) * (1.094 - .043 * fold)
                const d = t < .2 ? .978 + 1.276 * t : 1.233 + .023 * fold + .027 * t
                return local(u - 1.281 + s * 2.753, y + h, d)
              }, (s, t) => {
                const [x, v] = crop(s, Math.max(0, (t - .2) / .8))
                return [x, v + 1920]
              }, 24, 10)
            }
          }
        }
      }
      for (const [i, u] of [7.139, 9.74, 15.657, 22.489, 29.85, 37.36, 39].entries()) {
        for (let j = 0; j < 3; j++) {
          const y = 1.44 + j * 2.96,
            width = i === 1 || i === 6 ? 0.905 : 1.316
          roomImage((i + j) % 8, u, y, width, 1.51)
          box(u, y - 0.026, 0.084, width + 0.118, 0.068, 0.214, 0xddd7cd)
        }
      }
      for (const u of [13.961, 28.62]) {
        const foot = at(u, .472) + .21
        pipe(u, foot + .179, u, eaves - .211, .158, .074, 0x737677)
        rod(local(u, foot + .179, .158), local(u, foot, .472), .081, steel)
        for (let h = foot + .398; h < eaves - .281; h += 1.477)
          box(u, h, .146, .193, .057, .233, 0x514943)
      }
      return true
    }
    if (id === seventeen) {
      // Use the bare concrete between the corner and the first vent,
      // above the grass at the bottom of 186281.
      const pieces = Math.ceil(L / 1.91)
      for (let j = 0; j < pieces; j++)
        wall(
          5,
          [
            [606, 877],
            [654, 875],
            [654, 890],
            [606, 890],
          ],
          (j * L) / pieces,
          L / pieces,
          -0.19,
          0.565,
          0.024,
        )
      if (short) {
        box(L / 2, eaves + 0.051, -0.09, L + 0.16, 0.351, 0.29, 0xa29b92)
        box(L / 2, eaves + 0.23, -0.09, L + 0.27, 0.056, 0.36, 0x535355)
        box(L / 2, eaves + 0.335, -0.088, L * 0.46, 0.253, 0.313, 0xafa89e)
        box(L / 2, eaves + 0.487, -0.088, L * 0.48, 0.057, 0.39, 0x515253)
        wall(
          5,
          [
            [88, 251],
            [602, 21],
            [605, 870],
            [83, 863],
          ],
          0,
          L,
          0.425,
          eaves,
          0.02,
          18,
          16,
        )
        return true
      }
      // Four whole repeats between the centres of two red crosses.
      // Follow the same mortar beds at each end of the perspective crop.
      const motif = [
        [371, 240],
        [552, 166],
        [552, 430],
        [371, 481],
      ]
      box(L / 2, .552, .034, L, .045, .113, 0x6d6860)
      const count = Math.round(L / 4.25)
      for (const top of [5.146, 11.066])
        for (let j = 0; j < count; j++)
          wall(5, motif, (L * j) / count, L / count, top - 3.365, top, 0.014, 5, 5)
      if (!doors.length) return false

      // The 2020 photograph of the south end (186281) shows shallow
      // brick lobbies with a diamond pattern returning along the sides.
      // Fit each to its mapped staircase and the local level of the lane.
      for (const { u } of doors) {
        const y = at(u, 2.1) + 0.17
        terrace(u, 0, 3.12, 3.86)
        box(u, y - 0.23, 1.16, 2.46, 0.46, 2.32, 0x868079)
        box(u, y - 0.065, 2.2, 2.55, 0.129, 0.32, 0xaaa396)
        steps.add(local(u, 0, 1.174), angle, 2.47, 2.35, base + y)
        box(u, y + 2.375, 1, 2.99, 0.19, 2.42, 0x848380)
        box(u, y + 2.492, 0.987, 3.12, 0.049, 2.48, 0x565253)
        box(u, y + 1.14, 0.057, 2.28, 2.3, 0.141, 0x464744)
        image(20, u, y, 1.73, 2.24, 0.14)
        doorParts(box, u, y, .14, 1.73, 2.24, 20)
        box(u, y + 2.259, .463, .418, .056, .194, steel)
        box(u, y + 2.201, .463, .344, .074, .138, 0xe5ddc4)
        box(u, y + 2.447, 2.219, 3.12, .094, .037, steel)
        shadow(u, y + 2.28, 3.02, 1.89)
        for (const dir of [-1, 1]) {
          const side = u + dir * 1.18
          box(side, y + 1.04, 0.947, 0.252, 2.54, 1.91, 0xb2a796)
          wall(
            5,
            [
              [907, 790],
              [919, 790],
              [919, 880],
              [907, 880],
            ],
            side - 0.126,
            0.252,
            y - 0.042,
            y + 2.275,
            1.912,
            2,
            7,
          )
          const inside = photoWall(panels3d, (along, h, depth) => local(side - dir * depth, h, along))
          inside(
            5,
            [
              [902, 790],
              [978, 789],
              [978, 882],
              [902, 879],
            ],
            0,
            1.91,
            y - 0.045,
            y + 2.256,
            0.129,
            5,
            5,
          )
          const returnWall = photoWall(panels3d, (along, h, depth) => local(side + dir * depth, h, along))
          returnWall(
            5,
            [
              [902, 790],
              [978, 789],
              [978, 882],
              [902, 879],
            ],
            0,
            1.91,
            y - 0.045,
            y + 2.256,
            0.13,
            6,
            8,
          )
          // A narrow return and paired steel rainwater pipes break
          // the brick bands at the stair towers.
          const x = side + dir * 0.395
          const out = at(x, .527) + .217
          pipe(x, out + .153, x, eaves - .82, .221, .082, 0x93999d)
          for (let j = 0; j < 6; j++) {
            const band = 1.04 + j * 1.98
            box(x, band, .112, .082, .053, .221, steel)
            pipe(x, band - .024, x, band + .024, .221, .098, steel)
          }
          rod(local(x, out + .153, .221), local(x, out, .527), .091, 0x76777a)
          rod(local(x, eaves - .82, .221), local(x, eaves - .235, .518), .089, 0x77787a)
          pipe(x, eaves - .398, x, eaves - .252, .518, .154, 0x77787a)
        }
      }
      // Kitchen windows and the paired enclosed balconies between
      // entrances. The near stack has a single sand-coloured glazed bay.
      const bays = [
        1.78, 4.12, 6.16, 8.57, 11.15, 14.33, 17.82, 20.97, 24.36, 27.37, 29.42, 31.84, 34.61, 37.62, 40.96,
        44.11, 47.64, 50.37, 52.42, 54.83, 57.72, 60.79, 63.89,
      ]
      for (const [j, u] of bays.entries()) {
        const stair = doors.some((d) => Math.abs(d.u - u) < 0.7)
        const balcony = [0, 6, 7, 14, 15, 22].includes(j)
        for (let i = 0; i < 4; i++) {
          if (!i && stair) continue
          const slab = 0.56 + i * 2.96,
            sill = slab + (stair ? -0.39 : 0.818)
          const width = balcony ? 1.73 : stair ? 0.85 : 1.17
          const style = ((i + j) % 8) + (balcony ? 8 : 0)
          if (i && balcony) balconyDoor(u, slab, width, style)
          else {
            const pane = stair ? image : roomImage
            pane(style, u, sill, width, 1.51, .069)
            box(u, sill - .048, .098, width + .137, .07, .209, 0xbbb9b3)
          }
          box(u, sill + 1.547, .052, width + .191, .089, .115, 0xa39d91)
          shadow(u, sill, width + 0.26, 0.246)
          if (!i && [1, 9, 17].includes(j)) {
            box(u, .294, .052, .532, .348, .057, 0x43484b)
            for (let n = 0; n < 5; n++) box(u, .163 + n * .063, .095, .502, .028, .086, 0x859199)
            box(u, .295, .132, .021, .338, .029, steel)
          }
          if (!i && [4, 5, 12, 13].includes(j)) {
            // Two pairs of cellar wells. Keep the drips inside the mapped
            // 1.68 by 1.23 m footprint and the high side below the sill.
            const front = .677, high = 1.107
            for (const k of [-1, 1]) {
              const x = u + k * .724
              const foot = Math.min(at(x, 0), at(x, 1.14)) - .125
              box(x, (foot + front) / 2, .57, .174, front - foot, 1.14, 0xa9a190)
              for (const edge of [x - .087, x + .087])
                solid.face([local(edge, front, 0), local(edge, front, 1.14), local(edge, high, 0)],
                  0xa9a190, null, [0, 1, 2])
            }
            box(u, .484, .12, 1.293, .923, .084, 0x3b3838)
            solid.face([local(u - .84, high, 0), local(u - .84, front, 1.2),
              local(u + .84, front, 1.2), local(u + .84, high, 0)], 0x544b45)
            for (let k = -3; k <= 3; k++) {
              const x = u + k * .272
              rod(local(x, high, 0), local(x, front, 1.2), .017, 0x776456)
            }
            box(u, front - .042, 1.197, 1.68, .098, .058, 0x58483f)
          }
          if (!balcony || !i) continue
          const closed = j === 0 ? i === 2 : !((i === 2 && j === 7) || (j === 14 && i === 3))
          box(u, slab, 0.53, 2.834, 0.13, 1.164, 0x938f87)
          shadow(u, slab, 3.11, 1.62)
          if (closed) {
            const rail = j === 0 ? 0xbf9e87 : i === 3 && j === 6 ? 0xa29376 : 0xb8b9b4
            box(u, slab + 0.53, 1.081, 2.751, 0.96, 0.067, rail)
            for (let m = 1; m < 9; m++) box(u, slab + 0.052 + m * 0.105, 1.121, 2.758, 0.018, 0.018, 0x817b72)
            image(16 + ((i + j) % 4), u, slab + 1, 2.76, 1.818, 1.097, 0xe4e4de)
            box(u, slab + 1.002, 1.105, 2.792, .051, .133, 0xe3e0d5)
            box(u, slab + 2.784, 1.112, 2.792, .068, .078, 0xc5c2b8)
            box(u, slab + 2.864, 0.54, 2.842, 0.112, 1.23, 0x898785)
            for (const k of [-1, 1]) {
              box(u + k * 1.35, slab + 0.53, 0.528, 0.079, 0.967, 1.068, rail)
              for (let j = 1; j < 9; j++)
                box(u + k * 1.39, slab + 0.052 + j * 0.105, 0.54, 0.013, 0.02, 1.062, 0x887d73)
              const sideView = photoWall(panels3d, (a, y, d) => local(u + k * (1.35 + d), y, a))
              sideView(
                5,
                [
                  [649, 354],
                  [678, 343],
                  [678, 431],
                  [649, 437],
                ],
                0.036,
                1.012,
                slab + 1.02,
                slab + 2.79,
                0.041,
                3,
                4,
              )
              box(u + k * 1.35, slab + 1.9, 0.538, 0.068, 1.856, 1.056, 0x7c8a8f)
              for (const w of [0.037, 1.076])
                box(u + k * 1.353, slab + 1.477, w, 0.088, 2.736, 0.061, 0xd4d2c2)
            }
            if (j === 0)
              wall(
                5,
                [
                  [691, 444],
                  [778, 475],
                  [778, 535],
                  [691, 506],
                ],
                u - 1.36,
                2.72,
                slab + 0.09,
                slab + 0.973,
                1.134,
                6,
                5,
              )
          } else {
            const paint = i === 1 ? 0x42695e : 0x71564a
            box(u, slab + 1.068, 1.078, 2.76, .041, .052, paint)
            box(u, slab + 0.453, 1.066, 2.67, 0.779, 0.053, 0xa49f94)
            for (let m = -8; m <= 8; m++) box(u + m * 0.164, slab + 0.945, 1.058, 0.02, 0.253, 0.022, steel)
            for (const k of [-1, 1]) {
              box(u + k * 1.343, slab + 1.067, .543, .035, .046, 1.087, paint)
              box(u + k * 1.343, slab + .554, 1.076, .046, 1.056, .049, paint)
              for (let m = 0; m <= 6; m++)
                box(u + k * 1.342, slab + 0.55, 0.122 + m * 0.158, 0.022, 0.99, 0.028, steel)
            }
            wall(
              5,
              [
                [691, 637],
                [768, 649],
                [768, 683],
                [691, 673],
              ],
              u - 1.315,
              2.63,
              slab + 0.11,
              slab + 0.873,
              1.103,
            )
            if (i === 1)
              for (const d of [-0.94, 0.74]) {
                for (const k of [-1, 1]) {
                  const x = u + d + k * .211
                  box(x, slab + .889, .923, .032, .036, .352, paint)
                  box(x, slab + .975, 1.036, .032, .188, .034, paint)
                }
                box(u + d, slab + .995, .862, .583, .18, .263, 0x654c3c)
                for (let k = -3; k <= 3; k++)
                  box(
                    u + d + k * 0.085,
                    slab + 1.09 + (k % 3) * 0.037,
                    .916,
                    0.105,
                    0.166,
                    0.19,
                    k % 2 ? 0x496239 : 0x637b44,
                  )
              }
          }
        }
      }
      return true
    }
    return false
  }
  return { flat, decorate, finish: panels3d.finish }
}
