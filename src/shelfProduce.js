import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { shelfContact } from './shelfContact.js'
import { offered } from './wares.js'
import { shelfCrop } from './produceModel.js'

const crops = new Map()
function prototype(id) {
  if (!crops.has(id)) {
    const g = mergeVertices(shelfCrop(id).deleteAttribute('uv'))
    // Lay the long vegetables down the slope of the crate, stalk uphill.
    if (id === 'cucumber' || id === 'carrot') g.rotateY(Math.PI / 2)
    if (id === 'lemon' || id === 'pepper') g.rotateX(-Math.PI / 2)
    g.center()
    const { x, y, z } = g.boundingBox.max
    crops.set(id, g.scale(1 / x, 1 / y, 1 / z))
  }
  return crops.get(id)
}

// Dimensions are the radii of the piece reserved in the crate. Turn each
// fruit to show different sides, keeping long vegetables in their rows.
export function displayCrop(kit, id, x, y, d, [w, h, l], n, facing = 0, slope = 0) {
  const along = id === 'carrot' || id === 'cucumber' || id === 'pepper' || id === 'lemon'
  const flip = along && n % 3 === 1
  const angle = facing + (flip ? Math.PI : 0) + (along ? .16 * Math.sin(n * 3) : n * 2.4)
  const turn = Math.sin(n * 1.79), size = .97 + .035 * Math.cos(n * 7)
  const tint = new T.Color().setScalar(1 + .12 * turn)
  kit.shape(prototype(id), x, y, d, w * size, h, l * size, tint, angle,
    along ? (flip ? -slope : slope) + .05 * turn : .24 * turn, .23 * Math.cos(n * 5))
}

// Width, height and depth of individual fruit before fitting the tray.
// Long pieces lie two deep, in staggered tiers. Keep the original stock
// counts, including the smaller bins against Vulkan's right wall.
const radii = {
  carrot: [.022, .021, .09], beet: [.044, .049, .044], cabbage: [.092, .084, .092],
  cucumber: [.029, .028, .083], potato: [.052, .04, .042], pepper: [.037, .036, .048],
  lemon: [.039, .038, .047], mandarin: [.044, .039, .044],
}
export function fillCrate(kit, id, x, floor, d, width, depth, slope, side = false) {
  const [cols, rows, count] =
    id === 'cabbage' ? (side ? [2, 2, 5] : [3, 2, 8]) :
    id === 'carrot' ? (side ? [6, 2, 17] : [8, 2, 23]) :
    id === 'cucumber' ? (side ? [5, 2, 22] : [7, 2, 34]) :
    side ? [4, 4, 22] : [5, 5, 34]
  const dx = width / cols, dz = depth / rows
  const [rx, ry, rz] = radii[id] ?? [.045, .047, .045]
  const fit = Math.min(1, .54 * dx / rx, (rows === 2 ? .48 : .56) * dz / rz)
  const w = rx * fit, h = ry * fit, l = rz * fit
  const size = side ? [2 * l, 2 * h, 2 * w] : [2 * w, 2 * h, 2 * l]
  let n = 0
  for (let layer = 0; n < count; layer++) {
    const across = cols - layer, deep = rows === 2 && id !== 'cabbage' ? rows : rows - layer
    const amount = Math.min(count - n, across * deep)
    for (let i = 0; i < amount; i++, n++) {
      const slot = Math.floor((i + .5) * across * deep / amount)
      const u = (slot % across - (across - 1) / 2) * dx + .004 * Math.sin(n * 7)
      const v = (Math.floor(slot / across) - (deep - 1) / 2) * dz + .003 * Math.cos(n * 3)
      const base = floor + v * Math.tan(slope) + layer * h * (rows === 2 ? 1.63 : 1.35)
      const a = x + (side ? -v : u), b = d + (side ? u : v)
      const angle = side ? Math.PI / 2 : 0
      offered(kit, id, [a, base, b], size, () => {
        if (!layer) shelfContact(kit, a, base, b, 1.34 * w, 1.24 * l, angle,
          side ? -Math.tan(slope) : 0, side ? 0 : Math.tan(slope))
        displayCrop(kit, id, a, base + h, b, [w, h, l], n, angle, slope)
      }, { open: true })
    }
  }
}
