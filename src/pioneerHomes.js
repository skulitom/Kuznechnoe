import { pioneerDish, pioneerTen } from './pioneerTen.js'
import { pioneerWindows } from './pioneerWindows.js'

// DomoPhoto photographs by 3dfxVoodoo3, CC BY-SA 4.0. See public/licenses.txt.
export const pionerEaves = new Map([
  [183583318, 9.42],
  [183583315, 7.35],
  [183583321, 8.29],
])
// The dark boards and paired loft opening behind the pale eaves of No. 12.
// Use the roof's own span and ridge so the last boards meet the verge.
export function pioneerGable({ local, box, solid, eaves, width, rise, x, out }) {
  const half = width / 2 + .49
  const point = (u, h) => local(x, eaves + h, u - width / 2)
  const n = Math.round(half / .175)
  for (const k of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const a = k * half * i / n, b = k * half * (i + 1) / n
      const pts = [point(a, 0), point(a, rise * (1 - i / n)), point(b, 0)]
      if (i + 1 < n) pts.push(point(b, rise * (1 - (i + 1) / n)))
      solid.face(pts, [0x443c36, 0x393533, 0x423f3c, 0x353432][i % 4], null,
        pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 2, 1, 3])
    }
  }
  box(x + out * .034, eaves + .753, -width / 2, .095, 1.06, 1.14, 0x514b44)
  for (const k of [-1, 1])
    box(x + out * .087, eaves + .748, -width / 2 + k * .25, .028, .92, .445, 0x171c23)
}

const iron = 0x403933,
  limestone = 0xd4cec2
export function pioneerHomes({ scene, assets, rod, solid, steps, Batch, surface, tiled }) {
  const lime = new Batch(), bricks = new Batch()
  function draw({ id, sides, side, box, local, image, base, at, terrace, shadow, eaves, numberTile }) {
    const { length: L, angle, doors } = side
    const bar = (a, b, r = 0.019, tint = iron) => rod(local(...a), local(...b), r, tint)
    const end = angle > 1.9 && angle < 1.99
    const greyEnd = id === 170846912 && end && L > 10
    if (!greyEnd && !pionerEaves.has(id)) return false
    const wall = { L, x: side.x, z: side.z, local, box, solid, shadow }
    if (greyEnd) {
      // No. 3, DomoPhoto 186290. Keep the offset stack and utility fittings
      // on the grey end. The other end has the white panels of the court.
      const { tile, window } = tiled.panels(wall)
      const u = 7.45, left = u - 1.023, right = u + 1.023
      const levels = [[1.78, 3.32], [4.56, 6.09], [7.44, 8.95], [10.25, 11.81], [13.1, 14.63]]
      const openings = levels.map(([sill, head], n) => ({ u, n, left, right, sill, head }))
      tiled.around(0, L, .91, eaves, openings, (a, b, lo, hi) => tile(a, b, lo, hi, 0x91949a))
      const strip = (l, r, lo, hi, d, colour) =>
        solid.face([local(l, lo, d), local(r, lo, d), local(r, hi, d), local(l, hi, d)], colour)
      strip(0, L, -.04, .91, .009, 0x989690)
      strip(L / 2 - .029, L / 2 + .029, .91, eaves, .008, 0xb2b0aa)
      for (let n = 0; n <= 5; n++) {
        const y = .91 + n * 2.866
        strip(0, L, y - .034, y + .034, .01, 0xbab8b2)
      }
      for (const hole of openings) {
        const { sill, head } = hole
        window(hole)
        for (const t of [.014, .29, .71, .986])
          box(left + t * (right - left), (sill + head) / 2, -.085, .058, head - sill, .078, 0xc1beb4)
        box(u, sill - .064, .083, 2.223, .044, .259, 0xaca99e)
        box(u, sill - .077, .214, 2.223, .047, .029, 0x858588)
      }
      // Stagger the mortar joints between the two runs of foundation blocks.
      for (const h of [.21, .46, .71]) strip(0, L, h - .012, h + .012, .013, 0x6d6b64)
      for (let row = 0; row < 2; row++)
        for (let x = .8 + row * .75; x < L; x += 1.5)
          strip(x - .009, x + .009, .21 + row * .25, .46 + row * .25, .014, 0x77756e)
      // Relief blocks along the footing, interrupted by three round vents.
      for (const [x, y] of [[.59, .22], [6.37, .29], [11.24, .34]]) {
        bar([x, y, .026], [x, y, .139], .141, 0x817d77)
        bar([x, y, .139], [x, y, .151], .111, 0x202025)
      }
      box(L / 2, .94, .069, L, .062, .15, 0x71737a)
      // The conduit loops under the box before climbing to the roof.
      const x = L - .737
      box(x, 1.307, .153, .854, .59, .296, 0x554f42)
      box(x, 1.317, .308, .806, .544, .045, 0xada894)
      // A small enamel warning plate on the left leaf of the cabinet.
      for (const y of [1.14, 1.49]) box(x - .39, y, .335, .049, .086, .053, iron)
      box(x - .064, 1.312, .334, .016, .531, .013, 0x77756a)
      for (let i = 0; i < 4; i++) box(x + .125, 1.464 + i * .024, .337, .183, .012, .019, 0x5c5d57)
      const label = (dx, y) => local(x + dx, y, .334)
      solid.face([label(-.329, 1.217), label(-.126, 1.217), label(-.228, 1.394)], 0xe4c656, null, [0, 1, 2])
      const flash = [[-.213, 1.339], [-.246, 1.292], [-.211, 1.292], [-.237, 1.244]]
      for (let i = 1; i < flash.length; i++) rod(label(...flash[i - 1]), label(...flash[i]), .008, iron)
      box(x + .32, 1.31, .343, .032, .142, .04, iron)
      box(x, 1.619, .185, .925, .057, .383, 0x6e695e)
      const cable = [[.05, 1.043], [.066, .846], [.252, .728], [.461, .774], [.523, .975], [.523, 1.88]]
      for (let i = 1; i < cable.length; i++) {
        const pin = ([dx, y]) => [x + dx, y, .176]
        bar(pin(cable[i - 1]), pin(cable[i]), .018, 0x282729)
      }
      for (const [a, b] of [[[-.24, 1.61], [-.41, 2.18]], [[-.41, 2.18], [-.187, 6.41]], [[-.187, 6.41], [.21, eaves + .116]]])
        bar([x + a[0], a[1], .074], [x + b[0], b[1], .074], .016, 0x302e2b)
      for (const [dx, y] of [[-.41, 2.18], [-.187, 6.41], [.21, eaves - .14]])
        box(x + dx, y, .035, .072, .045, .107, iron)
      for (const p of [2.2, 6.18, 8.53, 11.29]) {
        const tip = [p, eaves + .376, .016]
        bar([p, eaves, .016], tip, .018, 0x403e3e)
        bar(tip, [p, eaves, -.294], .014, 0x403e3e)
      }
      bar([0, eaves + .324, .016], [L, eaves + .324, .016], .011, iron)
      return true
    }
    const ten = id === 183583318,
      twelve = id === 183583315
    const fourteen = !ten && !twelve
    const front = doors.length > 0, upper = ten ? 7.89 : eaves
    const openings = pioneerWindows({ ten, twelve, end, L, front, angle, box, glaze: tiled.plasterWindows(wall) })
    const plaster = ten ? 0xddd9cd : twelve ? 0xeee9dd : 0xe3cfb6
    function render(l, r, lo, hi, tint, d = 0) {
      lime.face([local(l, lo, d), local(r, lo, d), local(r, hi, d), local(l, hi, d)], tint, [
        l / 6, lo / 5, r / 6, lo / 5, r / 6, hi / 5, l / 6, hi / 5,
      ])
    }
    render(0, L, -1.19, .889, ten ? 0x817264 : twelve ? 0xb8b4aa : front ? 0xb2a193 : 0x754c40, .042)
    tiled.around(0, L, .865, eaves, openings, (l, r, lo, hi) => render(l, r, lo, hi, plaster))
    for (const [h, d] of [
      [0.045, 0.381],
      [0.19, 0.253],
      [0.28, 0.176],
    ])
      box(L / 2, upper - h, d / 2, L + 0.11, 0.12, d, plaster)
    if (ten) {
      // No. 10 has a band of silicate brick above the original cornice.
      // Mitre the skirt into both returns of the recessed middle section.
      const i = sides.indexOf(side)
      const turn = (k) => Math.tan((angle - sides[(i + k + sides.length) % sides.length].angle) / 2)
      const left = turn(-1), right = turn(1)
      const edge = (t, d, h) => local(left * d * (1 - t) + (L + right * d) * t, upper + h, d)
      const strip = (d, h, z, y, colour) =>
        solid.face([edge(0, d, h), edge(1, d, h), edge(1, z, y), edge(0, z, y)], colour)
      strip(0, -.03, .91, -.03, 0x5c5146)
      strip(.91, -.03, .91, .046, 0x746f65)
      strip(.91, .046, .036, .37, 0xa9a69b)
      rod(edge(0, .93, .052), edge(0, .034, .38), .047, 0x955e46)
      const repeat = L / 2.08
      bricks.face([edge(0, .036, .32), edge(1, .036, .32), edge(1, .036, 1.4), edge(0, .036, 1.4)],
        0xffffff, [0, 0, repeat, 0, repeat, 1, 0, 1])
      pioneerTen({ side, upper, box, local, solid, rod })
    }
    if (fourteen) {
      // The broad lower eaves of No. 14 turn the corner over exposed
      // timber brackets. The hip above is part of the main roof.
      const inner = (k, h) => local(k * L, upper + h, 0)
      const lip = (k, h) => local(k ? L + 1.12 : -1.12, upper + h, 1.12)
      solid.face([inner(0, .01), lip(0, -.23), lip(1, -.23), inner(1, .01)], 0x65564a)
      solid.face([lip(0, -.23), lip(0, -.165), lip(1, -.165), lip(1, -.23)], 0x77726b)
      box(L / 2, upper - .314, .981, L + 2, .165, .112, 0x553629)
      const n = Math.round(L / 1.36)
      for (let i = 0; i < n; i++) box(L * (i + .5) / n, upper - .37, .487, .154, .24, .989, 0x50352a)
    }
    if (twelve && end) {
      // Two small dark vents below the verge.
      for (const x of [3.88, 10.72]) {
        box(x, 6.47, .009, .17, .236, .043, 0x514d48)
        box(x, 6.593, .031, .211, .044, .099, 0xbab19f)
      }
    }
    if (fourteen && end) {
      box(L / 2, .888, .055, L, .063, .145, 0x776150)
      bar([0, 1.13, .152], [L, 1.13, .152], .042, 0x897344)
    }
    if (!front) return true
    if (ten) {
      for (let i = 0; i < 14; i++) {
        const wire = (j) => [(L * j) / 14, 3.879 - 0.191 * Math.sin((Math.PI * j) / 14), 0.247]
        bar(wire(i), wire(i + 1), 0.019)
      }
      // Faded red cellar shutters, clear of the sloping cheeks of the stairs.
      for (const u of [4.5, L - 4.5]) {
        box(u, .713, .069, 1.94, 1.1, .159, 0x59423b)
        for (const k of [-1, 1]) {
          box(u + k * .466, .71, .154, .91, 1.02, .048, k < 0 ? 0x92554d : 0x995d51)
          box(u + k * .066, .73, .192, .038, .126, .053, iron)
          for (const y of [.38, 1.028]) box(u + k * .82, y, .183, .17, .058, .02, 0x613e36)
        }
      }
      for (const u of [6.45, L - 6.45]) {
        box(u, .73, .059, .42, .33, .07, limestone)
        box(u, .73, .098, .314, .246, .028, 0x342f2b)
        for (const k of [-1, 0, 1]) box(u + k * .08, .73, .124, .018, .26, .018, iron)
      }
    } else if (fourteen) {
      pioneerDish({ box, local, bar, solid }, 1.52, 6.37, 0xa0372a)
      const left = .47, split = .687 * L, right = L - .47
      box(L / 2, 4.256, .87, right - left, .207, 1.78, 0x978575)
      // Stained timber soffit, with folded cladding on the outside and ends.
      for (let j = 0; j < 8; j++)
        box(L / 2, 4.135, .105 + j * .218, right - left, .055, .215, [0x88513c, 0x804331, 0x95563c][j % 3])
      for (const [a, b, paint, lip] of [
        [left, split, 0xc6cbcb, 0xa7afb0],
        [split, right, 0x755653, 0x523d40],
      ]) {
        box((a + b) / 2, 4.89, 1.697, b - a, 1.096, .072, paint)
        for (let i = 0; i < 8; i++) box((a + b) / 2, 4.376 + i * .134, 1.74, b - a, .033, .055, lip)
        box((a + b) / 2, 5.453, 1.71, b - a, .063, .136, lip)
        const edge = a === left ? a : b
        box(edge, 4.89, .852, .079, 1.096, 1.71, paint)
        for (let i = 0; i < 8; i++) box(edge, 4.376 + i * .134, .857, .121, .033, 1.714, lip)
        box(edge, 5.453, .854, .136, .063, 1.72, lip)
      }
      for (const u of [left, split, right]) box(u, 4.887, 1.723, .049, 1.132, .105, 0x87827d)
    }
    const line = ten ? 3.79 : twelve ? 3.84 : 3.913
    bar([0, line, .169], [L, line, .169], .044, ten ? iron : 0x764934)
    for (let i = 0; i < L; i += 2.86) box(i, line, .107, .074, .192, .231, iron)
    if (twelve) {
      // The service line sags between its corner pins. The spare length is
      // coiled beside the middle sill, above the rigid iron pipe (186297).
      const pin = i => [i * L / 12, 4.58 - .349 * Math.sin(i * Math.PI / 12), .289]
      for (let i = 0; i < 12; i++) bar(pin(i), pin(i + 1), .013)
      for (const i of [0, 6, 12]) {
        const [x, y, d] = pin(i)
        bar([x, y, 0], [x, y, d], .026)
      }
      const loop = i => [L / 2 - .67 + .181 * Math.cos(i * Math.PI / 6), 4.23 + .174 * Math.sin(i * Math.PI / 6), .301]
      for (let i = 0; i < 12; i++) bar(loop(i), loop(i + 1), .024)
      for (const x of [.04, L - .04]) {
        bar([x, .04, .169], [x, line, .169], .046, 0x805337)
        for (const y of [.63, 2.45]) box(x, y, .12, .103, .051, .245, iron)
      }
    }
    for (const { u } of doors) {
      const landing = ten ? 1.04 : 0.22
      const d = ten ? 2.97 : 1.45
      const low = at(u, d) + 0.045,
        count = Math.max(1, Math.round((landing - low) / 0.174))
      terrace(u, 0, 3.15, 4.49)
      for (let i = 0; i < count; i++) {
        const depth = d - i * 0.33,
          top = low + ((landing - low) * (i + 1)) / count
        box(u, top - 0.139, depth * 0.5, 2.095, 0.275, depth, 0x8c8072)
        steps.add(local(u, 0, depth / 2), angle, 2.095, depth, base + top)
      }
      box(u, landing + 1.18, 0.082, 1.52, 2.463, 0.124, 0x463631)
      if (twelve) {
        // The russet door sits within a stepped stone surround. The little
        // arch of plaster above the hood is separate from its iron hoop.
        box(u, 1.365, .16, 1.27, 2.253, .081, 0x864837)
        box(u, 1.02, .218, 1.235, .032, .038, 0x623e31)
        box(u + .493, 1.32, .211, .088, .274, .027, iron)
        bar([u + .493, 1.25, .242], [u + .493, 1.42, .242], .024)
        for (const k of [-1, 1]) {
          box(u + k * .776, 1.59, .118, .179, 2.78, .244, limestone)
          box(u + k * .776, .537, .152, .235, .697, .27, 0xa6a195)
        }
        for (const [y, w, d] of [[2.951, 1.93, .27], [3.036, 2.18, .352], [3.132, 1.79, .204]])
          box(u, y, d / 2, w, .094, d, limestone)
        const crest = i => [u - .52 * Math.cos(i * Math.PI / 12), 3.18 + .53 * Math.sin(i * Math.PI / 12), .117]
        for (let i = 0; i < 12; i++) bar(crest(i), crest(i + 1), .074, limestone)
      } else if (fourteen) {
        // Green inner door and the brown steel leaf standing open to its right.
        box(u, 1.346, .157, 1.21, 2.217, .061, 0x244c43)
        box(u, 2.717, .157, 1.954, .165, .331, limestone)
        for (const k of [-1, 1]) {
          box(u + .801 * k, 1.51, .108, .14, 2.75, .228, 0xa0937e)
          const x = u + k * .998
          bar([x, 2.74, .097], [x, 3.36, .72], .023)
          bar([x, 3.36, .72], [x, 3.36, .065], .023)
        }
        for (let j = 0; j < 3; j++) box(u, 3.308 + j * .079, .355, 2.04 + j * .105, .085, .635 + .073 * j, limestone)
        const leaf = (w, y, z) => local(u + .632 + .6 * w - .8 * z, y, .22 + .8 * w + .6 * z)
        for (const z of [0, .066])
          solid.face([leaf(0, .247, z), leaf(1.21, .247, z), leaf(1.21, 2.49, z), leaf(0, 2.49, z)], 0x593630)
        for (const w of [0, 1.21])
          solid.face([leaf(w, .247, 0), leaf(w, .247, .066), leaf(w, 2.49, .066), leaf(w, 2.49, 0)], iron)
        solid.face([leaf(0, 2.49, 0), leaf(1.21, 2.49, 0), leaf(1.21, 2.49, .066), leaf(0, 2.49, .066)], iron)
        rod(leaf(1.09, 1.25, .076), leaf(1.09, 1.53, .076), .029, iron)
      } else image(22, u, landing + .009, 1.27, 2.26, .162)
      if (numberTile != null) {
        const x = twelve ? L - .55 : fourteen ? L - .94 : u + (u > L / 2 ? -1.22 : 1.22)
        image(numberTile, x, twelve ? 2.22 : landing + 1.61, .58, .412, .119)
      }
      for (const s of [-1, 1]) {
        const x = u + s * 0.98
        if (ten) {
          // Close both faces of the sloping cheek and continue the level
          // coping back to the wall. The two flights differ by one tread.
          const edge = d - .33 * (count - 1), end = d + .47
          const outside = x + s * .57
          const toe = Math.max(at(x, end), at(outside, end)) + .075
          const foot = Math.min(at(outside, 0), at(outside, edge), at(outside, end), at(x, end)) - .18
          const inner = u + s * 1.045
          for (const v of [inner, outside]) {
            solid.face([local(v, foot, 0), local(v, foot, edge), local(v, landing, edge), local(v, landing, 0)], 0x806859)
            solid.face([local(v, foot, edge), local(v, foot, end), local(v, toe, end), local(v, landing, edge)], 0x726050)
          }
          for (const [a, b, h, k] of [[0, edge, landing, landing], [edge, end, landing, toe], [end, end, toe, foot]])
            solid.face([local(inner, h, a), local(outside, h, a), local(outside, k, b), local(inner, k, b)], 0x997b6a)
          bar([x, landing + .916, 0], [x, landing + .916, edge], .029)
          bar([x, landing + .916, edge], [x, low + .96, d], .033)
          for (let i = 0; i < count; i++) {
            const t = i / Math.max(1, count - 1), z = edge + .33 * i
            const y = landing - (landing - low) * i / count
            bar([x, y - .035, z], [x, landing + .916 + (low + .044 - landing) * t, z], .024)
          }
        } else if (twelve) {
          const brace = i => [x, 2.06 + .65 * Math.sin(i * Math.PI / 14), 1.08 - .96 * Math.cos(i * Math.PI / 14)]
          for (let i = 0; i < 7; i++) bar(brace(i), brace(i + 1), .019)
          bar([x, 2.028, .113], [x, 2.721, .113], .028)
          bar([x, 2.722, .113], [x, 2.722, 1.19], .028)
        }
      }
      if (twelve) {
        bar([u - .99, 2.722, 1.19], [u + .99, 2.722, 1.19], .022)
        for (let i = 0; i < 8; i++) {
          const p = (k, z) => local(u - 0.99 + 0.2475 * k, 2.722 + 0.333 * Math.sin((k * Math.PI) / 8), z)
          solid.face([p(i, 0), p(i, 1.19), p(i + 1, 1.19), p(i + 1, 0)], 0x858787)
          bar(
            [u - 0.99 + 0.2475 * i, 2.722 + 0.333 * Math.sin((i * Math.PI) / 8), 1.19],
            [u - 0.99 + 0.2475 * (i + 1), 2.722 + 0.333 * Math.sin(((i + 1) * Math.PI) / 8), 1.19],
          )
        }
      }
    }
    return true
  }
  return {
    draw,
    lime,
    finish() {
      // The two red courses enclose a row of alternating headers in pioner10.jpg.
      const bond = surface(256, 168, (g) => {
        g.fillStyle = '#848076'
        g.fillRect(0, 0, 256, 168)
        for (let row = 0; row < 14; row++) {
          const step = row === 7 ? 16 : 32
          for (let x = row % 2 ? 0 : -16; x < 256; x += step) {
            const red = row === 5 || row === 9 || (row === 7 && x % 32 === 0)
            const pale = ['#dad7cc', '#c6c4bd', '#d2cec5', '#e1ded5', '#c8cbc7']
            g.fillStyle = red ? '#a45940' : pale[(row * 3 + (x + 16) / 16) % pale.length]
            g.fillRect(x, row * 12, step - 1, 10.8)
          }
        }
        const shadow = g.createLinearGradient(0, 0, 0, 63)
        shadow.addColorStop(0, '#1b140dbb')
        shadow.addColorStop(1, '#1b140d00')
        g.fillStyle = shadow
        g.fillRect(0, 0, 256, 63)
      })
      bricks.finish(scene, bond)
      // Damp bands at ground level, broken patches of older limewash and roughcast.
      const walls = lime.finish(scene, assets.concrete_wall_004)
      walls.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
       vec3 stucco=texture2D(map,vMapUv).rgb;
       float wear=texture2D(map,vec2(.3,.71)-1.82*vMapUv.yx).r;
       float dirt=1.-smoothstep(.02,.31,vMapUv.y+.093*wear);
       float flake=1.-smoothstep(.407,.459,wear+.04*stucco.g);
       float roughnessMark=1.-smoothstep(.398,.453,stucco.g);
       diffuseColor.rgb*=clamp(vec3(.32)+.83*stucco+.44*wear,vec3(.36),vec3(1.09));
       diffuseColor.rgb*=1.-.38*dirt-.16*roughnessMark;
       diffuseColor.rgb*=mix(vec3(1.),vec3(.72,.63,.55),flake);
     `,
        )
      }
    },
  }
}
