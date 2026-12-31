import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { meshGrid, sealedPacket } from './packShapes.js'
import { frontShare } from './packPaper.js'
import { merge, part, solid } from './foodParts.js'

const { PI, sin, cos, min, max, sqrt } = Math
const clamp = x => min(1, max(0, x))

// Close-up versions of shelf packages. Fold the print over softened
// corners and press a seam into the side where the ends of the paper meet.
function box([w, h, d], panel) {
  const bevel = min(.0022, d * .12)
  const skin = part(new RoundedBoxGeometry(w, h, d, 1, bevel).translate(0, h / 2, 0))
  const { position: p, uv } = skin.attributes
  // Keep the two halves of a rounded corner on their own printed face.
  // RoundedBoxGeometry keeps the six box faces in +x, -x, +y, -y, +z, -z order.
  const front = u => (panel ? frontShare : 1) * (.01 + .98 * clamp(u))
  const side = (s, z) => panel ? frontShare + (1 - frontShare) * (.5 - .96 * s * z / d) : s > 0 ? .985 : .015
  for (let i = 0; i < p.count; i++) {
    const face = Math.floor(i * 6 / p.count)
    const x = p.getX(i) / w, y = p.getY(i) / h
    const u = face < 2 ? side(face === 0 ? 1 : -1, p.getZ(i)) : front(.5 + (face === 5 ? -x : x))
    uv.setXY(i, u, Math.max(.012, Math.min(.988, y)))
  }
  // Overlapping end flaps. Keep each seam on the corresponding strip
  // of the original print, even on very thin wrappers.
  const parts = [skin]
  for (const s of [-1, 1]) {
    const flap = part(new T.BoxGeometry(.00068, h - 2 * bevel, .41 * d).translate(s * w / 2, h / 2, .25 * d))
    const { uv, position } = flap.attributes
    for (let i = 0; i < uv.count; i++) uv.setXY(i, side(s, position.getZ(i)), position.getY(i) / h)
    parts.push(flap)
    const seam = part(new T.BoxGeometry(w * .92, .00065, d * .47).translate(0, s === 1 ? h : 0, -.19 * d))
    const edge = seam.attributes
    for (let i = 0; i < edge.uv.count; i++) {
      const x = edge.position.getX(i) / w
      edge.uv.setXY(i, front(.5 + (edge.normal.getZ(i) < 0 ? -x : x)), s > 0 ? .985 : .015)
    }
    parts.push(seam)
  }
  return merge(parts)
}

function packet(w, h, d) {
  const rows = [0, .009, .029, .037, .043, .058, .09, .14, .21, .3, .41, .5, .61, .73, .81, .87, .93, .95, .957, .965, .986, 1]
  const g = sealedPacket(48, rows, [w, h, d])
  g.computeVertexNormals()
  return g.toNonIndexed()
}

const stock = new Map()
export function foldedPack(shape, size) {
  const key = shape + size
  if (!stock.has(key)) stock.set(key, shape === 'pillow' ? packet(...size) : box(size, shape === 'carton'))
  return stock.get(key)
}

// The six tablets sit in individual wells on the orange card. Keep both
// the fingers and the mould on the same centres as each well empties.
const tabletX = (w, i, count) => (w - .003) * ((i + .5) / count - .5)
export function tabletStrip([w, h, d], count) {
  const key = 'tablets ' + [w, h, d, count]
  if (stock.has(key)) return stock.get(key)
  const p = [], index = [], colors = [], n = 24
  const half = (w - .003) / count / 2
  const profile = [[0, .46, .86], [.97, .46, 1], [.94, .42, .55], [.9, .13, .45], [.78, .07, .8], [0, .07, .61]]
  for (let i = 0; i < count; i++) {
    const cx = tabletX(w, i, count)
    // Each rectangular cell rolls down into a circular seat. The bottom
    // sits just above the paper backing, under the chalk-white tablet.
    for (const [row, [radius, z, light]] of profile.entries()) {
      const start = p.length / 3
      for (let j = 0; j < n; j++) {
        const a = j * 2 * PI / n, x = cos(a), y = sin(a)
        const edge = 1 / max(Math.abs(x), Math.abs(y))
        p.push(cx + x * half * (row ? radius : edge), h / 2 + y * (row ? half * radius : (h / 2 - .0016) * edge), d * z)
        const l = light * (row && row < 5 ? .88 + .18 * y - .1 * x : 1)
        colors.push(.9 * l, .93 * l, l)
        if (!row) continue
        const b = start + j, c = start + (j + 1) % n
        index.push(b - n, c - n, b)
        if (radius) index.push(b, c - n, c)
      }
    }
  }
  const x = half * count, low = .0016, high = h - low
  for (const [a, b] of [[-x, low], [x, low], [x, high], [-x, high], [-x, low]]) {
    const i = p.length / 3
    p.push(a, b, 0, a, b, .46 * d)
    colors.push(.3, .32, .34, .69, .72, .76)
    if (i > count * n * profile.length) index.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  stock.set(key, g)
  return g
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
  if (id === 'askorbinka') {
    bit.position.set(tabletX(w, i, count), h / 2, d * .18)
    return
  }
  if (shape === 'disc') {
    const a = i * 2.4, r = .045 * sqrt((i + .25) / count)
    bit.position.set(r * cos(a), h / 2 + r * sin(a), -.006 + .004 * (i % 2))
    bit.rotation.set(.12 * cos(i), .16 * sin(i), a + PI / 2)
    return
  }
  if (shape === 'tray') {
    const row = i % 2 ? 1 : -1
    bit.rotation.set(.07 * row, .08 * Math.sin(i), .09 * row)
    bit.position.set(w * .198 * row, h * (i < 2 ? .626 : .788), d * (.26 + .045 * row))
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

// Gather each end under a metal clip. The narrow collars line up with the
// silver bands printed on the casing. Close up, more rings let the bite
// travel down the length of the sausage without distorting the marbling.
export function deliRoll(size) {
  const [w, h, d] = size ?? [1, 1, 1]
  const end = [[0, 0], [.001, .22], [.018, .103], [.021, .144], [.034, .144], [.047, .54], [.073, .86], [.098, .96], [.135, 1]]
  const middle = size ? Array.from({ length: 22 }, (_, i) => [.14 + .72 * i / 21, 1]) : []
  const rows = [...end, ...middle, ...end.map(([x, r]) => [1 - x, r]).reverse()]
  const g = meshGrid(size ? 36 : 12, rows.length - 1, (u, t, i) => {
    const [x, r] = rows[i], a = (u - .5) * PI * 2, near = min(x, 1 - x)
    const clip = near > .02 && near < .035
    const tuck = clip ? 0 : 1 - clamp(near / .11)
    const pleat = tuck * cos(6 * a + 14 * near)
    const radius = .5 * r * (1 + .18 * pleat + (size && !clip ? .004 * sin(4 * a + 71 * x) : 0))
    const gleam = max(0, sin(a + .5))
    const light = .57 + .37 * gleam + .23 * gleam ** 16 + .22 * pleat
    return [w * (x - .5), h * (.5 + radius * sin(a)), d * radius * cos(a), x, .5 - .48 * sin(a), size ? 1 : light]
  })
  if (!size) return g
  g.computeVertexNormals()
  return g.toNonIndexed()
}
