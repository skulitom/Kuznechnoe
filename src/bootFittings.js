import { BoxGeometry, CylinderGeometry, PlaneGeometry } from 'three'
import { loft } from './bodyShape.js'
import { boot, grip, sole } from './fittingMaterials.js'

const toe = [[.03, .078, .203, .102], [.064, .081, .209, .107], [.098, .078, .194, .102],
  [.12, .077, .162, .094], [.153, .079, .108, .089]]
export const cuffHeight = id => id === 'rubber' ? .317 : id === 'felt' ? .247 : .226

// One cut for inspection, the inventory figure and the other walkers.
// The floor is y = 0 and the toe points along -Z. The cuff follows the
// shin. One continuous upper curves over the instep and bends at the ankle.
export function fittedBoot(id, add, { open = false, padded = false, covered = false } = {}) {
  const { upper, rim } = boot[id], felt = id === 'felt'
  const columns = open ? 24 : 12
  const top = cuffHeight(id), tall = id === 'rubber'
  const low = top - (felt ? .049 : .023)
  add(loft([[.001, .076, .199, .098], [.01, .083, .209, .108], [.036, .082, .207, .106]], columns, 3),
    padded ? 0x99e6d5 : sole)
  const shaft = covered ? [.24, .087, .094] : [low + .01, tall ? .091 : .087, tall ? .103 : .094]
  add(loft([...toe, [.177, .082, .092, .089], shaft], columns, 2.8, { bottom: false, top: false }), upper)
  if (!covered) {
    // Look down past a rolled lip into a darker lining when the boot is empty.
    const depth = tall ? .108 : .099
    const edge = [[low, .092, depth], [top - .004, .093, depth + .001], [top, .088, depth - .003]]
    if (open) {
      edge.push([top, .073, .077], [low + .012, .072, .076])
      add(loft([[low + .012, .072, .076], [low + .014, .072, .076]], columns), 0x302924, true)
    }
    add(loft(edge, columns), rim, true)
  }
  if (id === 'studs') iceGrips(add, open)
}

// Cut a cross section of the toe at each edge of the elastic. The heel
// side of a strap has to climb higher and reach farther out than its front.
function arch(depth) {
  const side = [[.02, .083, .209], ...toe.slice(1, 3)]
  const end = toe.findIndex((row, i) => i > 2 && row[2] < depth)
  const [y, w, d] = toe[end - 1], [h, width, front] = toe[end]
  const t = (d - depth) / (d - front)
  if (end === 4) side.push(toe[3])
  for (const step of [.65, .95]) {
    const a = t * step
    side.push([y + (h - y) * a, w + (width - w) * a, d + (front - d) * a])
  }
  const edge = side.map(([height, half, reach]) =>
    [half * (1 - (depth / reach) ** 2.8) ** (1 / 2.8) + .004, height + .004])
  return [...edge, [0, y + (h - y) * t + .005], ...edge.reverse().map(([x, at]) => [-x, at])]
}

// The tips bed into the ground when worn so the foot stays planted.
function iceGrips(add, open) {
  for (const z of [-.123, -.177]) {
    const back = arch(-z - .012), front = arch(-z + .012)
    const n = back.length, width = back[0][0]
    const band = new PlaneGeometry(1, 1, n - 1, 2)
    for (let i = 0; i < n; i++) {
      const [x, y] = front[i]
      band.attributes.position.setXYZ(i, ...back[i], z + .012)
      band.attributes.position.setXYZ(i + n, x, y, z - .012)
      band.attributes.position.setXYZ(i + 2 * n, x * .89, y - .009, z - .012)
    }
    band.computeVertexNormals()
    add(band, grip)
    add(new BoxGeometry(width * 2, .023, .029).translate(0, .022, z), 0xd87142)
    for (const side of [-1, 1]) {
      const spike = new CylinderGeometry(.011, .005, open ? .031 : .012, open ? 8 : 4)
      add(spike.translate(side * (width - .008), open ? 0 : .008, z), 0xb9cccd)
    }
  }
}
