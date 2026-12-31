import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { mushroomGeometry } from './mushroomModel.js'
import { blade } from './shopKit.js'

const { PI, sin, cos, abs } = Math
let lip, handle, slice

// The open baskets have a woven inside too, visible when the last apple goes.
export function willowBasket({ sheet, shape, cylinder, print }, x, y, d, turn, bed) {
  const { map, uv } = print.crop('willow')
  const ring = (h, r) => Array.from({ length: 33 }, (_, i) =>
    [x + r * sin(i * PI / 16), y + h, d - r * cos(i * PI / 16)])
  const wall = (rows, color) => sheet(map, rows, { uv, closed: true, color })
  wall([ring(.132, .152), ring(.096, .149), ring(.022, .125), ring(0, .11)], 0xfff7ed)
  wall([ring(bed - .008, .135), ring(.13, .145)], 0xbfa47c)
  // Woven base below the fruit. Let the strips carry across the whole bed.
  const row = (r, angle) => [x + r * sin(angle), y + bed, d - r * cos(angle)]
  sheet(map, Array.from({ length: 17 }, (_, i) => {
    const a = PI * i / 16
    return [row(.142, -PI + a), row(.142, PI - a)]
  }), { uv, color: 0xa78f77 })
  lip ??= new T.TorusGeometry(.149, .006, 6, 36)
  handle ??= new T.TorusGeometry(.147, .007, 7, 32, PI)
  shape(lip, x, y + .13, d, 1, 1, 1, 0xcb9452, 0, PI / 2)
  shape(lip, x, y + .121, d, 1, 1, 1, 0x986033, 0, PI / 2)
  shape(handle, x, y + .126, d, 1, 1.22, 1, 0xad723e, turn)
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++)
    cylinder(x + s * .146 * cos(turn), y + .137 + .005 * i, d + s * .146 * sin(turn),
      .0095, .0046, i % 2 ? 0xd7a667 : 0xc29250)
}

// Lean the forest models against one another instead of planting stems
// upright. The cap at the centre rests over the smaller ones.
export function ceps({ shape }, u, y, v) {
  const cep = mushroomGeometry('bely')
  for (let i = 0; i < 7; i++) {
    const a = i * PI / 3, r = i ? .08 : 0, size = .51 + .054 * sin(i * 7)
    shape(cep, u + r * sin(a), y + (i ? .108 : .117), v - r * cos(a),
      size, i ? .58 : .84, size, 0xffffff, a, i ? .29 + .29 * cos(i * 3) : -.26, .32 * sin(i * 4))
  }
}

// Thin cross-sections: a pale cut face, with the dark skin of the cap
// following the upper curve. They thread onto the twine through the cap.
function driedSlice() {
  const section = new T.Shape()
  section.moveTo(-.007, -.002)
  section.lineTo(-.021, -.003)
  section.bezierCurveTo(-.032, .016, .016, .025, .023, .003)
  section.lineTo(.022, -.001)
  section.lineTo(.006, -.002)
  section.bezierCurveTo(.007, -.013, .017, -.024, .006, -.027)
  section.bezierCurveTo(-.012, -.031, -.014, -.018, -.007, -.002)
  const g = new T.ExtrudeGeometry(section, { curveSegments: 7, depth: .005,
    bevelSegments: 1, bevelSize: .0012, bevelThickness: .001 })
  g.translate(0, 0, -.0025)
  const p = g.attributes.position, paint = new T.Color(), colors = new Float32Array(3 * p.count)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i)
    const skin = abs(p.getZ(i)) < .003
    paint.set(skin ? (y > 0 ? 0x703819 : 0xb38454) : y > -.002 ? 0xdca76a : 0xe7c791)
    paint.multiplyScalar(.88 + .14 * sin(x * 450 + 7 * sin(y * 250))).toArray(colors, i * 3)
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3))
  return mergeVertices(g.deleteAttribute('uv'))
}

export function stringOfCeps({ shape, cylinder }, x, y, d, n) {
  slice ??= driedSlice()
  const count = 7 + n % 3
  cylinder(x, y - .022 * count, d, .0014, count * .044, 0xf4e6cb)
  for (let i = 0; i < count; i++) {
    const a = 5 * i + 7 * n, k = 1.05 + .13 * cos(a * 3)
    shape(slice, x, y - .032 - i * .043, d, k, k, 1, 0xffffff, a * .38, .87 + .5 * sin(a * 2), .48 * cos(a))
  }
  cylinder(x, y - count * .044, d, .0035, .006, 0xc7a472)
}

// Bound birch branches for the bathhouse. The stems spread into a flat
// fan, leaving the sawn ends and both ties visible from the aisle.
export function bathBirch(kit, x, d, n) {
  const { cylinder } = kit, y = .2315, turn = .12 * sin(n * 7)
  const leaves = [0x829549, 0x586c30, 0x8e9b55, 0x607938, 0x92a45a]
  for (let i = 0; i < 12; i++) {
    const a = 2.4 * i, r = i < 4 ? .006 : .013, end = d - .295 + .012 * sin(i * 17)
    const u = x + r * sin(a), h = y + r * cos(a)
    cylinder(u, h, end + .233, .004, .466, i % 2 ? 0x9b7646 : 0xb08e54, PI / 2)
    for (let j = 0; j < 6; j++) {
      const f = sin(a + j * 1.13), leaf = n + i + 3 * j
      blade(kit, [u + .024 * f, h + .019 + .018 * cos(a), d - .086 + j * .053],
        PI / 2 + .85 * f + turn, .103, .031, {
          rise: .72 + .29 * sin(j + a), droop: .55, rows: 6, teeth: .2, color: leaves[leaf % leaves.length],
        })
    }
  }
  for (const b of [-.258, -.135]) for (let i = 0; i < 4; i++)
    cylinder(x, y, d + b + .004 * i, .019, .0039, i % 2 ? 0xd5b572 : 0xaa905b, PI / 2)
}
