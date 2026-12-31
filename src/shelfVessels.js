import { classics, packs } from './classicRange.js'
import { preserveSize, preserves } from './forestLabels.js'

const { PI, sin, cos } = Math
// A turned surface in the room's existing batch. The label wraps twice so
// the lettering reads correctly from either side of a counter.
function vessel({ print, sheet, cylinder }, x, y, d, angle, name) {
  const { map, uv } = print.plain
  const ring = (h, r, count, start = angle, arc = 2 * PI) =>
    Array.from({ length: count + 1 }, (_, i) => {
      const a = start + arc * (i / count - .5)
      return [x + r * sin(a), y + h, d - r * cos(a)]
    })
  function glass(profile, color) {
    const sides = 24
    const rows = profile.map(([h, r]) => ring(h, r, sides))
    // Reflections from a pair of tall shop windows, interrupted by the label.
    const shade = (i, j) => {
      const a = PI * 2 * j / sides
      const sheen = .6 * cos(a - .77) ** 38 + .37 * cos(a + .52) ** 36
      return profile[i][2] * (.88 + .14 * cos(2 * a) + sheen)
    }
    sheet(map, rows, { uv, color, closed: true, shade })
  }
  function label(bottom, height, r) {
    const paper = print.crop(name)
    for (const turn of [angle, angle + PI])
      sheet(paper.map, [bottom + height, bottom].map(h => ring(h, r, 12, turn, PI)), {
        uv: paper.uv, shade: (_, j) => .87 + .39 * sin(PI * j / 12),
      })
  }
  function lid(bottom, height, r, color, teeth) {
    const top = bottom + height
    const rows = [[top, .97], [top - .001, 1], [bottom + .004, 1], [bottom + .003, .98], [bottom + .002, 1], [bottom, .98]]
    const light = [1.24, 1.14, .97, .56, 1.06, .86]
    sheet(map, rows.map(([h, k]) => ring(h, r * k, teeth * 2)), {
      uv, color, closed: true, shade: (i, j) => light[i] * (i < 3 && j % 2 ? .76 : 1),
    })
    cylinder(x, y + top - .0005, d, r * .97, .001, color)
    cylinder(x, y + top, d, r * .79, .0006, color)
  }
  return { glass, label, lid }
}

export function preserveJar(kit, id, x, y, d, turn) {
  const [w, h] = preserveSize, r = w * .5
  const { filling, lid } = preserves[id], jar = vessel(kit, x, y, d, turn, id)
  jar.glass([
    [.91 * h, .79 * r, .73], [.88 * h, .88 * r, 1.39], [.84 * h, .98 * r, .85],
    [.78 * h, r, 1.18], [.08 * h, r, .92], [.04 * h, .98 * r, .66],
    [.025 * h, .96 * r, 1.47], [0, .86 * r, .64],
  ], filling)
  jar.label(.22 * h, .046, 1.012 * r)
  jar.lid(.885 * h, .13 * h, .9 * r, lid, 8)
}

// Umka has just eight bottles. Put their label on its toy sheet so the
// small display doesn't need a whole grocery aisle worth of textures.
export function springWater(kit, x, y, d, turn) {
  const [, , , name, tint, lid] = classics.water.istochnik
  const { size: [w, h], face } = packs[name], r = w * .5
  const bottle = vessel(kit, x, y, d, turn, 'istochnik')
  bottle.glass([
    [.96 * h, .30 * r, .86], [.925 * h, .31 * r, 1.24], [.92 * h, .4 * r, 1.44],
    [.906 * h, .36 * r, .88], [.8 * h, .72 * r, 1.12], [.69 * h, .99 * r, .89],
    [.36 * h, .99 * r, .97], [.32 * h, .91 * r, .76], [.28 * h, .98 * r, 1.21],
    [.18 * h, r, .87], [.147 * h, .94 * r, .73], [.12 * h, r, 1.17],
    [.04 * h, .96 * r, .92], [0, .84 * r, .71],
  ], tint)
  bottle.label(.385 * h, face[1], 1.012 * r)
  bottle.lid(.941 * h, .055 * h, .36 * r, lid, 24)
}
