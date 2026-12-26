import * as T from 'three'
import { foil, merge, oval, part, plain, solid } from './foodParts.js'
import { meshGrid } from './marketProducts.js'
import { outside } from './packetModel.js'

const { sin, cos, PI, abs } = Math
const cache = new Map()

// The pith is exposed inside each torn strip. Join both faces along
// the ragged sides so the rind has thickness when turned in the palm.
function peel(lemon) {
  const ribbons = []
  const count = lemon ? 2 : 4
  for (let i = 0; i < count; i++) {
    const strip = meshGrid(16, 32, (u, t) => {
      const a = 2 * PI * u, run = (lemon ? 4.45 : 2.16) * t
      const angle = 2 * PI * i / count + run + i * .45
      const spread = .008 * (1 - (2 * t - 1) ** 4)
      const width = (spread + .001 + .0011 * sin(35 * t + i) * cos(18 * t)) * cos(a)
      const r = .022 + width + .002 * sin(3 * angle)
      const rise = .009 * sin(2.8 * angle + i) + .004 * cos(3 * t + i) - .0008 * (i % 2)
      const y = rise + .0015 * sin(a) + 26 * width ** 2 + .003 * cos(a) * cos(3 * angle)
      return [r * cos(angle), y, r * sin(angle), u, t, 1]
    })
    strip.computeVertexNormals()
    const p = strip.attributes.position, colors = strip.attributes.color, tint = new T.Color()
    for (let j = 0; j < p.count; j++) {
      const outer = (j % 17 < 8) !== (i % 2 === 0)
      tint.setHex(outer ? lemon ? 0xf6c52d : 0xf5820d : 0xffe9b9)
      tint.multiplyScalar(.87 + .12 * sin(141 * j)).toArray(colors.array, 3 * j)
    }
    ribbons.push(strip.toNonIndexed())
  }
  return merge(ribbons).translate(0, -.036, 0)
}

function core(red) {
  const skin = red ? 0xae261e : 0x8aa735
  const body = solid([[-.029, 0], [-.03, .006], [-.028, .014], [-.024, .02], [-.017, .019],
    [-.015, .015], [-.01, .0105], [-.004, .009], [.002, .009], [.012, .011], [.017, .018],
    [.019, .02], [.024, .016], [.027, .008], [.023, .004], [.022, 0]],
  (x, y, z) => abs(y + .001) > .017 ? skin : abs(z) > .009 ? 0xfbe4aa : 0xe8c68c, 30)
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z)
    const k = 1 + .076 * cos(5 * a) + .066 * sin(3 * a + 212 * y)
    p.setXYZ(i, k * x, y + .0015 * sin(7 * a + y * 136), k * z)
  }
  const stem = solid([[0, .002], [.017, .0013], [.019, .0019], [.020, 0]], 0x583626, 8)
  const seeds = [.37, 2.25, 4.9].map(a => oval(.009 * sin(a), -.002, .009 * cos(a),
    .0024, .0048, .0018, 0x562b18, [0, a, .23], .5))
  return merge([body, stem.rotateZ(-.23).translate(0, .022, 0), ...seeds]).rotateZ(1.2).translate(-.006, -.031, .002)
}

// A crushed piece of paper with the print still running across the
// creases. Turn up the corners to expose the foil lining.
function wrapper() {
  const paper = meshGrid(26, 22, (u, t) => {
    const a = 2 * u - 1, b = 2 * t - 1
    const pleat = .0035 * sin(16 * a + 5 * b) + .0032 * sin(19 * b - 7 * a)
    const corner = a * b, bend = .009 * sin(4 * a + 2 * b)
    const x = .029 * a + .004 * sin(5 * b + a) - .014 * a ** 5 * b ** 2
    const z = .024 * b + .004 * cos(7 * a - b) - .016 * b ** 5 * a ** 2
    return [x, -.044 + .011 * (a * a + b * b) + .011 * corner + pleat + bend, z, u, t, 1]
  })
  paper.computeVertexNormals()
  return paper
}

export function scraps(id, kind, paint) {
  const key = kind === 'wrapper' ? kind : id
  if (!cache.has(key)) cache.set(key, kind === 'wrapper' ? wrapper() : kind === 'core' ? core(id === 'aport') : peel(id === 'lemon'))
  const geometry = cache.get(key)
  if (!paint) return new T.Mesh(geometry, plain())
  const packet = new T.Mesh(geometry, outside(paint))
  packet.add(new T.Mesh(geometry, foil()))
  return packet
}
