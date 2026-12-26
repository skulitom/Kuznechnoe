import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { meshGrid } from './marketProducts.js'
import { merge, part, solid } from './foodParts.js'

const { PI, sin, cos, min, max, sqrt } = Math
const clamp = x => min(1, max(0, x))

// Close-up versions of shelf packages. Fold the print over softened
// corners and press a seam into the side where the ends of the paper meet.
function box(w, h, d) {
  const bevel = min(.0022, d * .12)
  const skin = part(new RoundedBoxGeometry(w, h, d, 1, bevel).translate(0, h / 2, 0))
  const { position: p, uv, normal } = skin.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) / w, y = p.getY(i) / h, nz = normal.getZ(i)
    uv.setXY(i, clamp(.5 + (nz < 0 ? -x : x)), clamp(y))
  }
  // Overlapping end flaps. Keep each seam on the corresponding strip
  // of the original print, even on very thin wrappers.
  const parts = [skin]
  for (const s of [-1, 1]) {
    const flap = part(new T.BoxGeometry(.00068, h - 2 * bevel, .41 * d).translate(s * w / 2, h / 2, .25 * d))
    const { uv, position } = flap.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, s > 0 ? .97 : .03, position.getY(i) / h)
    parts.push(flap)
    const seam = part(new T.BoxGeometry(w * .92, .00065, d * .47).translate(0, s === 1 ? h : 0, -.19 * d))
    const edge = seam.attributes
    for (let i = 0; i < edge.uv.count; i++) edge.uv.setXY(i, .5 + edge.position.getX(i) / w, s > 0 ? .97 : .03)
    parts.push(seam)
  }
  return merge(parts)
}

// A thin film puffed out in the middle. Both heat seals are pressed
// flat and crimped. Finer wrinkles fan out from the ends of the seals.
function packet(w, h, d) {
  const rows = [0, .009, .029, .037, .043, .058, .09, .14, .21, .3, .41, .5, .61, .73, .81, .87, .93, .95, .957, .965, .986, 1]
  const g = meshGrid(48, rows.length - 1, (u, v, j) => {
    const t = rows[j], a = (u - .5) * 2 * PI, x = sin(a), z = cos(a)
    const k = min(t, 1 - t), puff = sin(PI * t) ** .46
    const fan = sin(21 * x + 9 * t) * cos(4 * x - 11 * t)
    const seam = clamp((k - .037) * 19)
    const crease = fan * (.055 + .14 * max(0, 1 - k * 5)) + .043 * sin(x * 13 + t * 8)
    const cut = k === 0 ? .0025 * cos(24 * a) : 0
    const crimp = (.01 + .009 * sin(38 * x) + (j === 2 || j === 19 ? .009 : 0))
    const side = x * (.494 - .067 * puff * seam + .01 * sin(12 * t))
    const y = 1 - t + cut + .014 * fan * puff * seam
    const depth = (t - .5) * .33 + z * (crimp + seam * puff * (.476 + crease))
    return [w * side, h * y, d * depth, .5 + x * .5, t, 1]
  })
  g.computeVertexNormals()
  return g.toNonIndexed()
}

const stock = new Map()
export function foldedPack(shape, size) {
  const key = shape + size
  if (!stock.has(key)) stock.set(key, shape === 'block' ? box(...size) : packet(...size))
  return stock.get(key)
}

// The two sweet tins face the player. The paper picture goes
// with the lid, leaving the silver bottom and a rolled rim behind.
let tray
export function sweetTin() {
  return tray ??= merge([
    solid([[-.017, 0], [-.017, .067], [-.014, .071], [.012, .071], [.014, .069], [.012, .067],
      [-.012, .067], [-.014, .064], [-.014, 0]], 0xc3c4bc),
    solid([[.009, .0705], [.01, .0715], [.013, .0715], [.014, .069]], 0xa17036),
  ]).rotateX(PI / 2).translate(0, .071, 0)
}

export function arrange(bit, i, count, [w, h, d], shape, id) {
  if (shape === 'disc') {
    const a = i * 2.4, r = .045 * sqrt((i + .25) / count)
    bit.position.set(r * cos(a), h / 2 + r * sin(a), -.006 + .004 * (i % 2))
    bit.rotation.set(.12 * cos(i), .16 * sin(i), a + PI / 2)
    return
  }
  const boxed = shape === 'block', long = ['krab', 'sosiski', 'kosichka', 'solomka', 'polosatik', 'kalmar'].includes(id)
  const x = (i + .5) / count - .5, row = i % 2 ? 1 : -1
  // Keep the long pieces in the pack and leave the top end in reach.
  if (long) {
    const across = ['polosatik', 'kalmar', 'sosiski'].includes(id)
    bit.rotation.set(.06 * row, .12 * row, (across ? PI / 2 : 0) + .43 * x)
    const geo = bit.geometry
    if (!geo.boundingBox) geo.computeBoundingBox()
    const top = geo.boundingBox.clone().applyMatrix4(new T.Matrix4().makeRotationFromEuler(bit.rotation)).max.y
    bit.position.set(w * .52 * x, h * .9 + .01 - top + .003 * row, d * (-.134 + row * .074))
  } else {
    bit.rotation.set(.28 * row, .41 * sin(i), .85 * i)
    bit.position.set(w * .53 * x, h * (boxed ? .927 : .85) + .0035 * row, d * (boxed ? .135 * row : -.13 + .067 * row))
  }
}

// A torn pack exposes its inner surface. Only the outside carries a
// print, otherwise the reverse print fights the foil at the cut edge.
const fronts = new WeakMap()
export function outside(skin) {
  if (!fronts.has(skin)) {
    const outer = skin.clone()
    outer.side = T.FrontSide
    fronts.set(skin, outer)
  }
  return fronts.get(skin)
}

// The folded triangles at the ends of a milk carton point inwards.
// Pulling one out spreads the paper ridge into a diamond-shaped mouth.
export function milkCarton([w, h, d], open) {
  const p = [], uv = []
  const panel = (...corners) => {
    for (let i = 2; i < corners.length; i++) for (const j of [0, i - 1, i]) {
      const [x, y, z, u = x + .5, v = y] = corners[j]
      p.push(x * w, y * h, z * d)
      uv.push(clamp(u), v)
    }
  }
  const folds = open ? [[-.5, -.61, .03], [-.28, -.31, .21], [-.06, -.06, .02], [.5, .5, .02]]
    : [[-.5, -.5, .02], [.5, .5, .02]]
  for (const s of [-1, 1]) {
    const seam = (i, y) => {
      const [x, lip, z] = folds[i]
      return [lip, y, s * z, .5 + x]
    }
    const corner = i => [folds[i][0], .79, s * .5]
    for (let i = 1; i < folds.length; i++) {
      panel([folds[i - 1][0], 0, s * .5], [folds[i][0], 0, s * .5], corner(i), corner(i - 1))
      panel(corner(i - 1), corner(i), seam(i, .92), seam(i - 1, .92))
      panel(seam(i - 1, .92), seam(i, .92), seam(i, 1), seam(i - 1, 1))
    }
    const x = s * .5, z = folds[s > 0 ? folds.length - 1 : 0][2]
    const end = open && s < 0 ? -.61 : x, u = .5 + s * .48
    const a = [x, .79, -.5, u], b = [x, .79, .5, u], c = [open && s < 0 ? end : .31 * s, .92, 0, u]
    const l = [end, .92, -z, u], r = [end, .92, z, u]
    panel([x, 0, -.5, u], [x, 0, .5, u], b, a)
    panel(a, b, c)
    panel(a, c, l)
    panel(c, b, r)
    panel(l, [end, 1, -z, u], [end, 1, z, u], r)
    if (!open) panel([-.5, 1, 0], [.5, 1, 0], [.5, 1, s * .02], [-.5, 1, s * .02])
  }
  panel([-.5, 0, -.5], [.5, 0, -.5], [.5, 0, .5], [-.5, 0, .5])
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return part(g)
}

// Gather the casing into little pleats at both ends. Extra sections
// across the length also give a bite enough vertices for the marbling.
export function deliRoll([w, h, d]) {
  const end = [[0, .17], [.013, .14], [.021, .072], [.029, .072], [.036, .31], [.048, .57], [.069, .84], [.09, .935], [.13, 1]]
  const rows = [...end, ...Array.from({ length: 22 }, (_, i) => [.14 + .72 * i / 21, 1]),
    ...end.toReversed().map(([x, r]) => [1 - x, r])]
  const g = meshGrid(36, rows.length - 1, (u, t, i) => {
    const [x, r] = rows[i], a = (u - .5) * PI * 2
    const pinch = 1 - clamp(min(x, 1 - x) * 9)
    const radius = .5 * r * (1 + .13 * pinch * cos(10 * a + x * 15) + .006 * sin(4 * a + 71 * x))
    return [w * (x - .5), h * (.5 + radius * sin(a)), d * radius * cos(a), x, .5 - .48 * sin(a), 1]
  })
  g.computeVertexNormals()
  return g.toNonIndexed()
}
