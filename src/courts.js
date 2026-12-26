import { doorParts } from './doorParts.js'
import { panels, photoWall, photoPlane } from './projection.js'

// The 14 July 2020 DomoPhoto survey, 3dfxVoodoo3, CC BY-SA 4.0.
// Tile order and retained regions in tools/highway_materials.py. The source
// photographs and the adapted layouts are credited in public/licenses.txt.
const four = 37625546,
  five = 58881419,
  six = 58881462,
  seven = 58881420,
  nine = 58901616,
  rail = 171779352,
  sad = 183583310
const heights = new Map([
  [four, 13.16],
  [five, 13.18],
  [six, 13.16],
  [seven, 10.13],
  [nine, 10.15],
  [rail, 6.96],
  [sad, 6.96],
])
const rect = (x, y, r, b) => [
  [x, y],
  [r, y],
  [r, b],
  [x, b],
]
const { abs, cos, max, min, ceil } = Math
const metal = 0x514d4b,
  concrete = 0xa29f96
const frames = [
  [
    1,
    [
      [433, 240],
      [490, 234],
      [491, 308],
      [433, 315],
    ],
  ],
  [
    1,
    [
      [433, 376],
      [491, 370],
      [491, 443],
      [433, 449],
    ],
  ],
  [1, rect(432, 512, 491, 591)],
  [1, rect(433, 655, 490, 734)],
  [
    0,
    [
      [575, 305],
      [625, 293],
      [625, 355],
      [575, 366],
    ],
  ],
  [
    0,
    [
      [574, 409],
      [630, 405],
      [630, 461],
      [575, 467],
    ],
  ],
  [0, rect(575, 513, 633, 573)],
  [0, rect(575, 614, 633, 672)],
  [0, [[860, 627], [930, 630], [930, 689], [860, 684]]],
  // Follow the white frames inside the splayed brick reveals. The
  // photographed wall on the left must not light up with the room.
  [4, [[327, 270], [365, 258], [365, 359], [327, 369]]],
  [4, [[328, 464], [365, 457], [365, 561], [328, 563]]],
  [5, [[829, 458], [899, 466], [899, 580], [831, 573]]],
  // Yellow transom under the corner balconies at 7, visible in 186275.
  [4, [[568, 659], [671, 656], [671, 764], [568, 769]]],
]
const recessed = [
  [
    [450, 601],
    [547, 597],
    [547, 676],
    [450, 673],
  ],
  [
    [451, 514],
    [547, 503],
    [547, 593],
    [451, 600],
  ],
  [
    [450, 422],
    [546, 405],
    [546, 500],
    [450, 510],
  ],
  [
    [450, 325],
    [545, 296],
    [545, 402],
    [450, 420],
  ],
]
export function courts(scene, assets, rod, steps) {
  const art = panels(scene, assets.courtwork)
  function decorate({ id, L, angle, doors, box, local, at, terrace, image, shadow, base, eaves, solid }) {
    if (!heights.has(id)) return false
    const wall = photoWall(art, local)
    const end = L < 16,
      forward = cos(angle) > 0,
      levels = id === rail || id === sad ? 2 : id === seven || id === nine ? 3 : 4
    const stair = doors.length > 0
    const tube = (a, b, r = 0.02, c = metal) => rod(local(...a), local(...b), r, c)
    function brick(lo, hi, top = eaves - 0.12) {
      const nx = ceil((hi - lo) / 3.36),
        ny = ceil((top - 0.56) / 2.42)
      const dx = (hi - lo) / nx,
        dy = (top - 0.56) / ny
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < ny; j++) {
          wall(
            1,
            [
              [273, 262],
              [422, 241],
              [422, 360],
              [273, 377],
            ],
            lo + dx * i,
            dx,
            0.56 + j * dy,
            0.56 + (j + 1) * dy,
            0.011,
            2,
            1,
          )
        }
    }
    function windowAt(u, n, i, width = 1.37, h = 1.55, y = 1.29 + 2.97 * n) {
      const [tile, sample] = frames[i]
      const landing = stair && doors.some(door => door.u === u)
      const room = id === rail ? i !== 5 : !landing && (id === five || id === seven || id === nine)
      const lit = room ? [.5, .49, .85, .86] : null
      wall(tile, sample, u - width / 2, width, y, y + h, .046, 3, 2, lit)
      if (id === rail) {
        // Deep red courses laid on edge beneath the white projecting sills.
        const n = Math.round((width + .06) / .108), pitch = (width + .06) / n
        for (let j = 0; j < n; j++)
          box(u + pitch * (j + .5 - n / 2), y - .119, .065, pitch - .006, .111, .129, [0x763c2d, 0x8d4c39, 0x955e45][j % 3])
      }
      box(u, y - 0.027, 0.107, width + 0.118, 0.075, 0.211, n % 2 === 0 ? 0xb8b5aa : 0x99989b)
      box(u, y + h, 0.057, width + 0.19, 0.095, 0.106, concrete)
      shadow(u, y - 0.04, width + 0.32, 0.32)
    }
    function pipe(u) {
      const y = at(u, 0.21) + 0.45
      tube([u, y, 0.196], [u, eaves - 0.79, 0.196], 0.074, 0x74767a)
      tube([u, y, 0.196], [u, y - 0.17, 0.49], 0.08, 0x707377)
      tube([u, eaves - 0.79, 0.196], [u, eaves - 0.18, 0.43], 0.075, 0x828689)
      tube([u, eaves - 0.18, 0.43], [u, eaves - 0.18, 0], 0.095, 0x828689)
      for (let v = 1.2; v < eaves; v += 2.94) box(u, v, 0.169, 0.18, 0.05, 0.244, metal)
    }
    function entry(u, color) {
      const lattice = id === rail,
        depth = lattice ? 1.48 : 1.29,
        w = lattice ? 2 : 2.26
      const y = max(0.13, at(u, depth) + 0.12)
      terrace(u, 0, w + 0.67, depth + 1.61)
      box(u, y - 0.23, depth / 2, w, 0.46, depth, concrete)
      steps.add(local(u, 0, depth / 2), angle, w, depth, base + y)
      box(u, y + 1.1, 0.061, 1.39, 2.24, 0.112, metal)
      const style = 20 + ((doors.findIndex((d) => d.u === u) + id) % 4)
      image(style, u, y, 1.23, 2.1, 0.128)
      doorParts(box, u, y, 0.128, 1.23, 2.1, style)
      box(u, y + 2.34, 0.116, 0.3, 0.106, 0.174, 0xccc6b6)
      if (id === five || id === six) {
        const pos = u + 0.82
        tube([pos, y, 0.148], [pos, y + 1.79, 0.148], 0.034, 0xc6a767)
        tube([pos, y + 1.79, 0.148], [pos + 0.177, y + 1.97, 0.148], 0.034, 0xc6a767)
        tube([pos + 0.177, y + 1.97, 0.148], [pos + 0.177, y + 1.97, 0], 0.034, 0xc6a767)
        for (const h of [0.41, 1.57]) box(pos, y + h, 0.119, 0.127, 0.05, 0.141, metal)
      }
      const top = y + 2.64
      shadow(u, top, w + 0.52, 2.4)
      if (id === five) stairAtFive(u, top)
      if (lattice) {
        // Three red trellises in 186317. The outside member leans out,
        // so each successive rung is longer. All four feet sit on the slab.
        const level = z => top - .32 * (z - .03) / 1.63
        const roof = (x, z, drop = 0) => local(u + x, level(z) - drop, z)
        solid.face([roof(-1.12, .03), roof(-1.12, 1.66), roof(1.12, 1.66), roof(1.12, .03)], 0x8f4736)
        for (let j = 1; j < 7; j++) {
          const x = 2.24 * j / 7 - 1.12
          rod(roof(x, .03), roof(x, 1.66), .017, 0x613329)
        }
        for (const side of [-1, 1]) {
          const x = u + side * .964, start = .814, finish = 1.568
          for (let j = 0; j < 4; j++) {
            const z = .064 + j * .25, lip = .064 + j * (finish - .064) / 3
            tube([x, y, z], [x, level(lip), lip], .037, color)
            box(x, y + .029, z, .079, .058, .117, metal)
          }
          for (let j = 1; j <= 5; j++) {
            const t = j / 6
            const h = y + (level(finish) - y) * t
            tube([x, h, .064], [x, h, start + t * (finish - start)], .027, color)
          }
          tube([x, top, .03], [x, level(1.66), 1.66], .052, color)
          const edge = side * 1.12
          solid.face([roof(edge, .03), roof(edge, 1.66), roof(edge, 1.66, .084), roof(edge, .03, .084)], color)
        }
        box(u, level(1.66) - .035, 1.645, 2.245, .098, .078, color)
        box(u, top + .024, .045, 2.32, .158, .084, 0x9299a1)
      } else {
        box(u, top, 0.826, w + 0.5, 0.155, 1.62, 0x9a9591)
        box(u, top + 0.095, 0.826, w + 0.57, 0.052, 1.69, 0x555456)
        for (const side of [-1, 1])
          tube([u + side, top - 0.79, 0.09], [u + side, top - 0.06, 1.45], 0.045, metal)
      }
    }
    function stairAtFive(u, top) {
      // 186272. Three tall red brick recesses between pale returns.
      // The opaque sections alternate with narrow half-landing windows.
      const start = top + .117, head = eaves - .83
      box(u, (start + head) / 2, .033, 1.48, head - start, .026, 0x623c34)
      box(u, head, .112, 1.671, .163, .214, 0x959490)
      for (const k of [-1, 1]) {
        const x = u + k * .717
        box(x, (start + head) / 2, .114, .104, head - start, .224, 0x8b8581)
        for (let i = 0; i < 3; i++) {
          const a = start + (head - start) * i / 3, b = start + (head - start) * (i + 1) / 3
          wall(1, [[274, 264], [289, 262], [289, 373], [274, 375]], x - .052, .104, a, b, .229, 1, 2)
        }
      }
      function infill(low, high) {
        if (high <= low) return
        const rows = ceil((high - low) / .104), pitch = (high - low) / rows
        for (let i = 0; i < rows; i++) {
          const v = low + pitch * i, t = v + pitch - .009
          // Stagger the joints, clipping the two half bricks at the jambs.
          for (let j = 0; j < 5 + i % 2; j++) {
            const x = u - .67 + (j - .5 * (i % 2)) * .268
            const a = max(u - .67, x + .005), b = min(u + .67, x + .263)
            solid.face([local(a, v, .052), local(b, v, .052), local(b, t, .052), local(a, t, .052)],
              [0x945445, 0x8b4e3e, 0x995448, 0x8a493b, 0x945043][(i * 3 + j * j + i * j) % 5])
          }
        }
      }
      let low = start
      for (let n = 1; n <= 3; n++) {
        const y = .43 + n * 2.97
        infill(low, y)
        box(u, y + .841, .065, 1.338, 1.69, .033, 0x754336)
        box(u, y + .84, .105, .889, 1.684, .062, 0x51453d)
        const [tile, crop] = frames[n === 2 ? 10 : 9]
        wall(tile, crop, u - .387, .774, y + .059, y + 1.618, .141, 2, 2, [.5, .49, .89, .9, 1])
        box(u, y - .018, .15, 1.336, .079, .276, 0xb1aba1)
        box(u, y + 1.711, .097, 1.34, .103, .14, 0xa6a098)
        low = y + 1.766
      }
      infill(low, head)
      // Curved lamp arm fixed to the left reveal just above the porch.
      const x = u - .781
      box(x, top + .719, .115, .153, .35, .221, 0x494746)
      tube([x, top + .719, .199], [x, top + .894, .72], .031)
      tube([x, top + .894, .72], [x, top + .939, 1.121], .03)
      box(x, top + .935, 1.201, .241, .084, .424, 0x575551)
      box(x, top + .875, 1.201, .2, .047, .352, 0xd4c59a)
    }

    // One side of the opening continues down to the balcony threshold.
    // Keep the sill only under the fixed light, clear of the door swing.
    function balconyDoor(u, n, hand, i) {
      const y = .56 + n * 2.97, x = u + hand * .599, fixed = u - hand * .415
      const [tile, sample] = frames[i]
      wall(tile, sample, fixed - .578, 1.156, y + .73, y + 2.28, .046, 3, 2, [.5, .49, .84, .86])
      box(fixed, y + .705, .096, 1.217, .066, .195, 0xb6b5ad)
      box(u, y + 2.299, .057, 2.156, .096, .107, concrete)
      box(x, y + 1.163, .073, .827, 2.192, .095, 0xcfcdc1)
      box(x, y + .415, .123, .688, .499, .023, 0xadafa7)
      const pane = i === 9 ? [[330, 271], [349, 265], [349, 360], [330, 364]] : rect(331, 466, 347, 557)
      wall(4, pane, x - .344, .688, y + .735, y + 2.167, .124, 1, 2)
      box(x - hand * .364, y + 1.032, .151, .033, .162, .068, metal)
    }
    function cornerAtSeven(u, n, w) {
      // 186275: an open frame with cream lap siding stands above the
      // weathered brown sheets. The flowers sit behind the boards.
      const y = .56 + 2.97 * n, top = n === 2, d = 1.15
      const tint = top ? 0xdcd5bc : 0x9c835e
      box(u, y + .551, d, w, .945, .066, tint)
      const crop = top
        ? [[572, 331], [742, 362], [742, 418], [572, 392]]
        : [[572, 546], [742, 554], [742, 618], [572, 614]]
      wall(4, crop, u - w / 2, w, y + .09, y + 1.018, d + .036)
      for (const k of [-1, 1]) {
        const edge = u + k * w / 2
        box(edge, y + .551, d / 2, .054, .945, d, tint)
        box(edge, y + .549, d, .048, .977, .104, top ? 0xe9e7d7 : metal)
        if (top) {
          box(edge, y + 1.82, d / 2, .057, 1.601, d, 0xc1b89d)
          box(edge, y + 1.834, d, .074, 1.656, .086, 0xd4c9a4)
        }
      }
      if (top) {
        box(u, y + 2.645, d / 2, w + .16, .102, d + .222, 0x8c8677)
        box(u, y + 2.596, d + .074, w + .186, .142, .038, 0xc7baa0)
        box(u + .127, y + 1.81, d, .047, 1.574, .056, 0x978566)
        for (const h of [1.84, 1.97]) tube([u - w / 2, y + h, .71], [u + w / 2, y + h, .71], .007)
      }
      if (u < 3) {
        const x = u - .792
        box(x, y + .915, .972, 1.02, .225, .263, 0x655242)
        for (const dx of [-.341, .341]) box(x + dx, y + .994, 1.043, .042, .103, .232, metal)
        for (let i = 0; i < 7; i++) {
          const v = x - .411 + i * .137, h = y + 1.061 + .048 * Math.sin(i * 4 + n)
          box(v, h, .996, .16, .177, .172, i % 3 ? 0x53663e : 0x384527)
          if (i % 2 === n - 1) box(v, h + .087, 1.046, .086, .088, .105, top ? 0x95485a : 0xcf689e)
        }
      }
    }
    function ironworkAtNine(u, y, w, d, bay, n) {
      // The racks on 186276 project beyond the upright bars, low on the
      // slab. The last one wraps the corner, even where it stands empty.
      const paint = bay === 7 ? 0x51847b : bay === 4 ? 0x618298 : n === 1 ? 0x586f47 : 0x575852
      const left = u - w / 2, right = u + w / 2
      for (let i = 1; i < 18; i++)
        box(left + i * w / 18, y + .545, d, .022, .964, .022, paint)
      box(u, y + .119, d, w, .041, .04, paint)
      box(u, y - .018, d + .054, w + .14, .094, .026, 0x484140)
      if (bay === 11 || bay === 7 && n === 2) {
        const z = d + .33
        for (let j = 0; j <= 9; j++) {
          const a = left + w * j / 9
          tube([a, y + .112, d], [a, y + .112, z - .048], .014)
          tube([a, y + .112, z - .048], [a, y + .338, z], .012)
        }
        for (const [v, b] of [[.12, z - .091], [.338, z]])
          box(u, y + v, b, w + .032, .026, .026, metal)
        if (bay === 11) {
          for (let j = 0; j <= 5; j++) {
            const b = d * j / 5
            tube([right, y + .117, b], [right + .289, y + .338, b], .013)
          }
          box(right + .289, y + .338, d / 2, .026, .025, d + .017, metal)
        }
        if (n === 2) {
          for (let i = 0; i < 3; i++) {
            const a = u + (i - 1) * .764
            box(a, y + .234, d + .15, .71, .202, .21, i === 1 ? 0x584436 : 0x82684c)
            box(a, y + .326, d + .15, .738, .034, .236, 0x988066)
            if (bay === 7 || i === 0) for (let j = 0; j < 5; j++) {
              const h = y + .387 + .061 * Math.sin(7 * j + i)
              box(a + .123 * (j - 2), h, d + .16, .139, .181, .153, j % 2 ? 0x718549 : 0x465c39)
            }
          }
        }
      }
      if (bay === 4 && n === 2) {
        // Shallow corrugated lean-to on the blue upper balcony.
        const roof = (x, z) => local(x, y + 2.81 - .239 * z, z)
        solid.face([roof(left - .1, 0), roof(left - .1, 1.19), roof(right + .1, 1.19), roof(right + .1, 0)], 0x695243)
        for (const x of [left, right]) rod(local(x, y + 1.025, d), roof(x, d), .023, paint)
        for (let i = 0; i <= 10; i++) {
          const x = left + i * w / 10
          rod(roof(x, 0), roof(x, 1.19), .019, 0x897464)
        }
        box(u, y + 2.492, 1.177, w + .205, .073, .042, 0x493a34)
      }
      if (bay === 7 && n === 2) {
        // Laundry folded over the turquoise rail, clear of the planters.
        for (const [offset, width, drop, colour] of [[-.802, .54, .52, 0xc9c8ce], [-.194, .34, .29, 0xcfa55c], [.395, .64, .465, 0xe4e0d8]]) {
          const a = u + offset
          box(a, y + 1.075, d, width, .036, .112, colour)
          for (const k of [-1, 1]) {
            const bottom = 1.06 - drop * (k === 1 ? 1 : .82)
            const point = (x, h, dz) => local(a + x * width, y + h, d + k * dz)
            for (let j = 0; j < 4; j++) {
              const t = j / 4 - .5
              const hem = i => point(t + i / 4, bottom + .018 * ((i + j) % 2), .068 + .033 * ((i + j) % 2))
              solid.face([hem(0), hem(1), point(t + .25, 1.06, .051), point(t, 1.06, .051)], colour)
            }
          }
        }
      }
    }
    function balcony(u, n, w, style, bay) {
      const y = 0.56 + 2.97 * n,
        iron = style === 'iron',
        d = iron ? 0.95 : 1.15
      shadow(u, y, w + 0.62, 2.05)
      box(u, y, d * 0.49, w + 0.12, 0.149, d + 0.12, iron ? 0x726e69 : concrete)
      if (style === 'boarded') return cornerAtSeven(u, n, w)
      const sides = [u - w / 2, u + w / 2]
      for (const a of sides) {
        box(a, y + 1.02, d * 0.5, 0.056, 0.065, d, metal)
        for (let j = 1; j <= 5; j++) box(a, y + 0.55, (d * j) / 5, 0.029, 0.98, 0.029, metal)
      }
      box(u, y + 1.04, d, w + 0.076, 0.057, 0.068, metal)
      if (id === nine && bay != null) return ironworkAtNine(u, y, w, d, bay, n)
      if (style === 'green' || style === 'brown') {
        const panel = style === 'green' ? (n === 2 ? 0x486448 : 0x557459) : n === 3 ? 0x685347 : 0x664942
        box(u, y + .49, d, w, .78, .06, panel)
        if (style === 'brown') {
          for (let i = 1; i < 5; i++) box(u - w / 2 + w * i / 5, y + .49, d + .032, .032, .78, .008, 0x453c39)
          box(u, y + .101, d, w + .048, .035, .116, metal)
        }
        for (let j = 1; j < 14; j++)
          box(u - w / 2 + w * j / 14, y + 0.55, d + 0.036, 0.023, 0.96, 0.024, metal)
        return
      }
      if (iron) {
        const count = ceil(w / 0.144)
        for (let j = 1; j < count; j++)
          box(u - w / 2 + (w * j) / count, y + 0.556, d, 0.024, 0.97, 0.024, n === 1 ? 0x4d7163 : metal)
        return
      }
      const glass = style === 'glass' || style === 'mint' || style === 'cream'
      const height = glass ? 2.63 : 1
      const c =
        style === 'mint' ? 0x99ae9d : style === 'cream' ? 0xdcd5bc : 0x939397
      box(u, y + 0.56, d, w, 1, 0.078, c)
      if (glass) {
        box(u, y + height, d / 2, w + 0.13, 0.098, d + 0.12, metal)
        for (const a of sides) {
          box(a, y + height / 2, d / 2, 0.064, height, d, c)
          box(a, y + 1.79, d / 2, 0.078, 1.44, d - 0.114, 0x647071)
          for (let i = 0; i < 3; i++) box(a, y + 1.79, d * i * 0.49, 0.09, 1.51, 0.049, c)
        }
      }
      const [tile, crop] =
        style === 'mint'
          ? [
              3,
              [
                [583, 235],
                [660, 173],
                [660, 310],
                [583, 354],
              ],
            ]
          : style === 'glass'
            ? [
                3,
                [
                  [584, 375],
                  [663, 331],
                  [663, 484],
                  [584, 512],
                ],
              ]
            : style === 'cream'
              ? [
                  1,
                  [
                    [581, 328],
                    [731, 309],
                    [731, 456],
                    [581, 468],
                  ],
                ]
              : [1, [[584, 260], [735, 246], [735, 286], [584, 305]]]
      wall(tile, crop, u - w / 2, w, y + 0.074, y + height, d + 0.048)
    }

    function recess(u, w, j) {
      // The galleries have full-height masonry piers. The dark returns
      // behind them make the changes of plane visible from the footpath.
      box(u, eaves / 2 + 0.16, 0.063, w, eaves - 0.74, 0.089, 0x403c36)
      for (const side of [-1, 1])
        box(u + side * w * 0.49, eaves / 2 + 0.16, 0.257, 0.23, eaves - 0.56, 0.48, 0xbbb9ae)
      for (let n = 0; n < 4; n++) {
        const v = 0.56 + 2.97 * n
        const style = j === 2 ? n : j === 1 ? [1, 0, 2, 0][n] : j === 0 ? [0, 0, 1, 1][n] : [0, 2, 0, 3][n]
        box(u, v, 0.286, w, 0.15, 0.49, 0x85817a)
        wall(0, recessed[style], u - w * 0.47, w * 0.94, v + 0.085, v + 2.91, 0.168, 5, 4)
        box(u, v + 1.047, 0.326, w - 0.21, 0.07, 0.144, metal)
        if (style < 2) box(u, v + 0.57, 0.321, w - 0.24, 0.889, 0.126, style === 0 ? 0xb4aea0 : 0x9a917b)
        else for (const a of [-1, 0, 1]) box(u + a * w * 0.244, v + 1.96, 0.19, 0.055, 1.8, 0.059, 0xb9b9ac)
      }
    }

    if (id === sad) {
      box(L / 2, eaves - 0.232, 0.107, L, 0.118, 0.311, 0xd5b68b)
      // The stone cheeks seen above the cornice in 186259 have sloping
      // flashing at the foot. Carry them back into the hip, closing the sides.
      for (const u of end ? [L / 2] : [L * .24, L * .508, L * .76]) {
        const lintel = eaves + 1.06
        box(u, eaves + .545, -1.98, 1.31, 1.01, 2.46, 0x8b7b67)
        box(u, lintel, -1.98, 1.46, .112, 2.63, 0x66625e)
        box(u, lintel - .058, -.687, 1.45, .122, .084, 0x8d8980)
        box(u, eaves + .64, -.746, .744, .566, .06, 0x403b35)
        for (let i = 0; i < 5; i++) box(u, eaves + .422 + .108 * i, -.703, .73, .045, .065, 0x68625b)
        box(u, eaves + .288, -.75, 1.46, .081, .34, 0x61584e)
      }
      if (!stair) {
        box(L / 2, 3.62, 0.009, L, 6.18, 0.014, 0xcf965a)
        for (const u of end ? [L - 0.62] : [1.03, 5.95, 11.46, 17.32, 21.29]) {
          const y = 3.32 + 0.826 * Math.sin(u)
          tube([u, y - 0.37, 0.04], [u, y, 0.468], 0.034)
          tube([u, y, 0.365], [u + 0.066, y + 0.077, 0.457], 0.349, 0xe2e0da)
          tube([u, y - 0.239, 0.464], [u + 0.089, y + 0.072, 0.722], 0.018)
        }
        pipe(0.249)
      }
      if (stair) {
        // Use the original ochre plaster up to the obstruction on
        // the right. The car hid the bottom half of two windows there.
        const sample = photoPlane([236, 270], [1402, 408], [1402, 705], [236, 724])
        const patch = (s0, t0, s1, t1) =>
          art.add(
            (i, j) =>
              local(L * (s0 + i * (s1 - s0)), eaves - 0.17 - (eaves - 0.34) * (t0 + j * (t1 - t0)), 0.024),
            (i, j) => {
              const [a, b] = sample(s0 + i * (s1 - s0), t0 + j * (t1 - t0))
              return [1536 + a, 2880 + b]
            },
            24,
            6,
          )
        patch(0, 0, 1, 0.71)
        patch(0, 0.71, 0.657, 1)
        // Fill from the two intact piers, at their original scale. Keep
        // joints behind the new frames and door, not through the glass.
        const pier = (l, r, h) => wall(7, rect(932, 569, 995, 692), l, r - l, .17, h, .039)
        pier(8.66, 11.04, 2.83)
        pier(18.28, 21.2, 2.72)
        // Continue the last two sills with the corresponding intact pair
        // from the middle bays, using the same perspective correction.
        art.add((s, t) => local(21.2 + s * (L - 21.2), 2.11 - 1.94 * t, .041), (s, t) => {
          const u = 12.84 + (21.2 + s * (L - 21.2) - 22.62) * (16.43 - 12.84) / (25.85 - 22.62)
          const [x, y] = sample(u / L, 1 - 1.94 * (1 - t) / (eaves - .34))
          return [1536 + x, 2880 + y]
        }, 10, 4)
        const ivory = 0xd9d3c4
        function sash(u, y, w, h, x, t, r, b) {
          wall(7, rect(x, t, r, b), u - w / 2, w, y, y + h, .065, 2, 2, [.5, .49, .87, .9])
          for (const k of [-1, 1]) box(u + k * w / 2, y + h / 2, .069, .052, h, .082, ivory)
          box(u, y + h, .057, w + .087, .07, .096, ivory)
          box(u, y - .038, .139, w + .278, .072, .266, ivory)
          box(u, y - .124, .083, w + .127, .107, .164, 0xbba67f)
        }
        // The two single lights and the different fanlights follow the photo.
        for (const [u, w, x, t, r, b] of [
          [2.37, 1.085, 350, 326, 407, 420], [6.35, 1.055, 572, 354, 618, 437],
          [9.63, 1.056, 734, 373, 774, 449], [12.8, 1.085, 874, 385, 911, 462],
          [16.42, 1.035, 1020, 400, 1052, 470], [19.63, 1, 1136, 415, 1162, 477],
          [22.58, 1.05, 1234, 423, 1261, 488], [25.8, 1.023, 1332, 434, 1355, 495],
        ]) sash(u, 4.69, w, 1.455, x, t, r, b)
        for (const u of [12.84, 22.62]) sash(u, 1.37, 1.045, 1.42, 878, 571, 913, 646)
        for (const u of [16.43, 25.85]) sash(u, 1.37, 1.045, 1.42, 1020, 574, 1051, 646)
        // Brown shutters either side of the blue shop signs.
        wall(7, rect(352, 554, 417, 661), 1.69, 1.435, .14, 2.96, .044)
        for (const [u, w, bottom, top] of [[2.41, 1.435, .14, 2.96], [6.36, 1.115, 1.36, 2.97]]) {
          for (const k of [-1, 1]) box(u + k * w / 2, (bottom + top) / 2, .085, .063, top - bottom, .129, 0x40332c)
          box(u, top, .106, w + .16, .118, .182, 0x49372c)
          box(u, bottom, .092, w + .079, .069, .126, metal)
          for (let h = bottom + .11; h < top - .051; h += .095)
            box(u, h, .067, w - .054, .016, .048, 0x3e312c)
        }
        for (const [i, u] of [2.41, 9.61, 19.83].entries()) {
          const y = max(0.065, at(u, 1.15) + 0.06)
          terrace(u, 0, 1.92, 2.96)
          if (i > 0) {
            box(u, y + 1.032, 0.076, 1.32, 2.12, 0.105, 0x673b2c)
            box(u, y + 1.039, 0.133, 1.135, 2.056, 0.03, 0x492a25)
            for (const h of [.93, 1.14]) tube([u + .419, y + h, .13], [u + .419, y + h, .264], .021, 0x9d8868)
            tube([u + .419, y + .93, .264], [u + .419, y + 1.14, .264], .022, 0xb69e78)
            for (const h of [.38, 1.79]) box(u - .549, y + h, .156, .059, .149, .046, metal)
          }
          const top = i === 0 ? 3.09 : 2.58
          for (let j = 0; j < 8; j++) {
            const point = (n, w) =>
              local(u - 1.01 + n * 0.2525, top + 0.486 * Math.sin((n * Math.PI) / 8) - 0.214 * w, w)
            solid.face([point(j, 0), point(j, 1), point(j + 1, 1), point(j + 1, 0)], i ? 0x60543f : 0x824a27)
            rod(point(j, 1), point(j + 1, 1), 0.032, metal)
          }
          for (const v of [u - 1, u + 1]) {
            tube([v, top, .015], [v, top - .214, 1], .029)
            tube([v, top - .85, .053], [v, top, .053], .028)
            const bracket = j => [v, top - .858 + .666 * Math.sin(j * Math.PI / 12), .922 - .866 * Math.cos(j * Math.PI / 12)]
            for (let j = 0; j < 6; j++) tube(bracket(j), bracket(j + 1), .021)
          }
          tube([u - 1, top - .214, 1], [u + 1, top - .214, 1], .026)
          shadow(u, top, 2.44, 1.45)
        }
        tube([4.64, 3.35, .18], [20.55, 3.35, .18], .034, 0xdbccad)
        for (const x of [4.64, 8.71, 18.7]) {
          tube([x, .4, .18], [x, 3.35, .18], .029, 0xc6ae81)
          for (const h of [.71, 2.81]) box(x, h, .103, .089, .042, .198, metal)
        }
        pipe(L - 0.12)
      } else {
        for (let i = 0; i < (end ? 2 : 8); i++)
          for (let n = 0; n < 2; n++)
            windowAt(((i + 0.5) * L) / (end ? 2 : 8), n, (n + i) % 3, 1.21, 1.67, 0.84 + n * 3.14)
      }
      return true
    }

    brick(0, L)
    if (id === rail) {
      if (end) {
        if (!forward) {
          // Gable and vent sit on the projecting edge of the roof.
          const sample = photoPlane([305, 516], [544, 493], [544, 671], [305, 674])
          for (let j = 0; j < 4; j++)
            wall(
              6,
              [
                [305, 516],
                [544, 493],
                [544, 671],
                [305, 674],
              ],
              (j * L) / 4,
              L / 4,
              4.71,
              eaves - 0.095,
              0.031,
            )
          for (let j = 0; j < 4; j++)
            art.add(
              (s, t) => {
                const u = (s + j) / 4
                return local((L + 0.98) * u - 0.49, eaves + 1.75 * (1 - t) * (1 - 2 * abs(u - 0.5)), 0.527)
              },
              (s, t) => {
                const [a, b] = sample(s, 1 - (1 - t) * (1 - 2 * abs((s + j) / 4 - 0.5)))
                return [a, 2880 + b]
              },
              6,
              3,
            )
        }
        if (!forward)
          wall(
            6,
            [
              [152, 544],
              [884, 475],
              [886, 870],
              [152, 838],
            ],
            0.06,
            L - 0.13,
            0.56,
            4.79,
            0.021,
            10,
            5,
          )
        box(L / 2, eaves + 0.53, 0.584, 0.72, 0.41, 0.13, 0x453a32)
        for (let j = 0; j < 5; j++) box(L / 2, eaves + 0.36 + 0.087 * j, 0.662, 0.76, 0.033, 0.08, 0x797262)
      } else {
        for (const { u } of doors) entry(u, 0x713725)
        for (let i = 0; i < 3; i++) {
          const u = ((i + 0.5) * L) / 3
          for (let n = 0; n < 2; n++) {
            for (const side of [-1, 1]) {
              const sill = 1.24 + n * 3.06
              if (stair && !i && side < 0) {
                // Two unequal openings between the number plate and the
                // first porch. The old wide window ran through the sign.
                windowAt(1.324, n, n, .817, 1.704, sill)
                windowAt(2.868, n, n + 1, 1.328, 1.704, sill)
              } else windowAt(u + side * 2.91, n, (i + side + n + 1) % 3, 1.68, 1.704, sill)
            }
            if (!stair || n) windowAt(u, n, 5, 1.14, 1.61, 1.11 + n * 2.87)
          }
        }
        if (stair) {
          box(.438, 2.826, .059, .778, .359, .087, 0x706756)
          wall(
            6,
            [
              [894, 624],
              [934, 632],
              [934, 659],
              [894, 651],
            ],
            .073, .73, 2.67, 2.985, .116,
          )
          // Two dishes share the pier by the first porch. Their feed arms
          // turn with the bowls. The exact inclination is estimated.
          for (const y of [3.71, 5.38]) {
            const u = doors[0].u + 1.536
            tube([u, y - .235, .028], [u, y, .539], .032)
            const circle = j => {
              const t = j * Math.PI / 8
              return local(u + .321 * Math.cos(t), y + .361 * Math.sin(t), .626 + .127 * Math.cos(t) - .052 * Math.sin(t))
            }
            for (let j = 0; j < 16; j++)
              solid.face([circle(j), circle(j + 1), local(u, y, .537)], 0xb7b6ac, null, [0, 1, 2])
            tube([u, y - .315, .625], [u - .187, y - .112, 1.026], .014)
            tube([u - .187, y - .112, 1.026], [u - .174, y - .085, .966], .042)
          }
        }
      }
      return true
    }

    if ((id === five && !end) || id === seven) {
      for (let i = 0.3; i < L; i += 0.97) box(i, eaves + 0.34, -0.12, 0.026, 0.69, 0.024, 0x797c83)
      box(L / 2, eaves + 0.67, -0.12, L, 0.034, 0.028, metal)
    }
    if (end) {
      if (id === five) {
        const half = L / 2
        box(half, eaves + 0.14, 0, L * 0.55, 0.4, 0.25, 0xb8b6b3)
        box(half, eaves + 0.35, 0, L * 0.56, 0.076, 0.44, metal)
      }
      if (id === six || id === four) {
        // Taller wind wall on the exposed end, cap stepped up at the middle.
        box(L / 2, eaves + 0.154, -0.048, L, 0.414, 0.29, 0xaba99f)
        box(L / 2, eaves + 0.386, -0.048, L + 0.23, 0.066, 0.456, metal)
        box(L / 2, eaves + 0.51, -0.048, L * 0.51, 0.39, 0.317, 0xbdb8b0)
        box(L / 2, eaves + 0.728, -0.048, L * 0.52, 0.064, 0.434, metal)
      }
      if (id === five && !forward) {
        wall(
          3,
          [
            [731, 35],
            [1290, 187],
            [1301, 769],
            [737, 768],
          ],
          0.014,
          L - 0.028,
          1.48,
          eaves - 0.112,
          0.02,
          14,
          12,
        )
        for (let i = 0; i < 5; i++)
          wall(
            3,
            [
              [884, 652],
              [1005, 653],
              [1005, 722],
              [884, 721],
            ],
            (L * i) / 5,
            L / 5,
            0.56,
            1.48,
            0.02,
            4,
            3,
          )
        pipe(0.33)
      } else if (id === seven && !forward) {
        wall(
          4,
          [
            [88, 247],
            [478, 74],
            [520, 819],
            [87, 821],
          ],
          0.015,
          L - 0.03,
          0.56,
          eaves - 0.091,
          0.022,
          17,
          9,
        )
        // Open basement well, within the existing curb in westLayout.
        const x = L * .212
        box(x, .145, .657, 3.78, .162, 1.286, 0x353230)
        box(x, .205, 1.217, 3.78, .748, .166, 0x99978f)
        box(x, .205, .069, 3.68, .76, .129, 0x717171)
        for (const k of [-1, 1]) {
          const edge = x + 1.802 * k
          box(edge, .19, .585, .176, .743, 1.143, concrete)
          tube([edge, .55, 1.08], [edge, 1.38, 1.08], .021, 0x675146)
          tube([edge, 1.35, 1.392], [edge, 1.572, .02], .046, 0x654335)
        }
        const cover = (a, z) => local(x + a, 1.607 - .158 * z, z)
        solid.face([cover(-2.05, 0), cover(-2.05, 1.41), cover(2.05, 1.41), cover(2.05, 0)], 0x655d58)
        box(x, 1.322, 1.394, 4.1, .128, .041, 0x674335)
      } else if (id === six && forward) {
        wall(
          1,
          [
            [421, 157],
            [568, 130],
            [573, 774],
            [421, 772],
          ],
          5.8,
          4.16,
          0.56,
          eaves - 0.145,
          0.023,
          6,
          11,
        )
        for (let n = 0; n < 4; n++) {
          windowAt(11.75, n, n ? 8 : 3, 2.29)
          if (n) balcony(11.75, n, 3.27, n === 2 ? 'cream' : 'solid')
        }
      } else {
        const xs = id === seven ? [0.26, 0.735] : id === nine ? [0.269, 0.75] : [0.55]
        for (const x of xs)
          for (let n = 0; n < levels; n++) windowAt(x * L, n, (n + (x > 0.5 ? 0 : 4)) % 8, 1.23)
      }
      return true
    }
    if (!stair) {
      // Kitchen and bedroom windows are grouped between loggias. The red
      // bands in 186274 only occur on No. 6.
      if (levels === 4 && id !== five) {
        const bays = [0.033, 0.339, 0.663, 0.967]
        for (const [j, t] of bays.entries()) recess(t * L, j === 0 || j === 3 ? 3.94 : 4.39, j)
        for (let j = 0; j < 3; j++) {
          const u = ((bays[j] + bays[j + 1]) * L) / 2
          pipe(u)
          for (let n = 0; n < 4; n++) {
            if (n && id === six)
              for (let k = 0; k < 3; k++)
                box(u, n * 2.97 + 1.62 + 0.46 * k, 0.023, 11.99, 0.103, 0.013, 0x995342)
            for (const [i, delta] of [-5.53, -2.08, 2.1, 5.46].entries()) {
              const wide = i === 0 || i === 3
              windowAt(u + delta, n, wide ? 8 : (j + n + i) % 8, wide ? 1.94 : 1.28)
            }
          }
          box(u, eaves + 0.558, -5.53, 1.95, 1.13, 0.774, 0x99978c)
          box(u, eaves + 1.17, -5.53, 2.17, 0.114, 0.895, metal)
        }
      } else {
        const count = levels === 3 ? 12 : 20
        for (let j = 0; j < count; j++) {
          const u = ((j + 0.727) * L) / (count + 0.45)
          const stack = levels === 3 ? [0, 4, 7, 11].includes(j) : j % 5 === 2
          for (let n = 0; n < levels; n++) {
            if (levels === 3 && stack && n) balconyDoor(u, n, j % 2 ? -1 : 1, 9 + (n + j) % 2)
            else {
              const sequence = id === seven ? [0, 9, 3, 10, 2, 1, 8] : [1, 8, 10, 3, 0, 9, 2]
              const frame = id === seven && !n && j < 2 ? 12 : sequence[(j * 3 + n * 4) % sequence.length]
              windowAt(u, n, id === five ? 8 + (j + n) % 4 : frame, stack ? 1.73 : 1.31)
            }
            if (stack && n) balcony(u, n, id === seven ? 3.06 : 2.57, id === seven ? 'boarded' : 'iron', j)
          }
        }
        pipe(0.29)
        pipe(L * 0.493)
        pipe(L - 0.28)
        if (id === nine) {
          // Satellite dish visible between the south balcony stacks in 186276.
          const u = L * 8.36 / (count + .45), y = 3.191
          box(u, y - .186, .074, .141, .336, .115, metal)
          tube([u, y - .272, .108], [u, y - .037, .599], .031)
          const point = t =>
            local(u + .337 * cos(t), y + .34 * Math.sin(t), .636 - .111 * Math.sin(t))
          for (let j = 0; j < 22; j++)
            solid.face([point(j * Math.PI / 11), point((j + 1) * Math.PI / 11), local(u, y, .57)],
              0xd9d7d2, null, [0, 1, 2])
          rod(point(-Math.PI / 2), local(u, y - .107, 1.02), .018, metal)
          tube([u, y - .107, 1.02], [u, y - .077, .947], .045, 0x969591)
        }
      }
      return true
    }
    for (const [j, { u }] of doors.entries()) {
      entry(u, 0x99877a)
      if (id !== five)
        for (let n = 1; n < levels; n++) windowAt(u, n, (j + n) % 4, 1.15, 1.68, 0.43 + n * 2.97)
      const left = j ? (doors[j - 1].u + u) / 2 : 0,
        right = j === doors.length - 1 ? L : (u + doors[j + 1].u) / 2
      for (const [start, finish] of [
        [left, u - 1.4],
        [u + 1.4, right],
      ]) {
        const width = finish - start
        const count = width > 6.78 ? 3 : 2
        const first = id === five && j === 0
        const stack = first ? start < u : start > u
        for (let n = 0; n < levels; n++) {
          if (id === six && n)
            for (let k = 0; k < 3; k++)
              box(
                (start + finish) / 2,
                n * 2.97 + 1.62 + 0.46 * k,
                0.023,
                width * 0.736,
                0.11,
                0.016,
                0x945140,
              )
          for (let i = 0; i < count; i++) {
            const a = start + ((i + 0.5) * width) / count
            const bal = stack && i === (first ? 0 : id === five && j === 2 ? count - 1 : Math.floor(count / 2))
            if (id === five && bal && n) balconyDoor(a, n, j === 2 ? -1 : 1, n === 2 ? 9 : 10)
            else windowAt(a, n, bal ? 8 : (j + i + n) % 8, bal ? 1.91 : 1.33)
            if (bal && n)
              balcony(
                a,
                n,
                2.873,
                id === five
                  ? (first ? 'green' : j === 2 ? ['', 'brown', 'glass', 'mint'][n] : 'brown')
                  : (j * 3 + n) % 4 === 0 ? 'cream' : 'iron',
              )
          }
        }
      }
      pipe(min(L - 0.18, u + 1.479))
    }
    return true
  }
  return { heights, decorate, finish: () => art.finish() }
}
