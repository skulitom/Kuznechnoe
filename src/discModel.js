import * as T from 'three'
import { late } from './liquid.js'
import { discLong, discWide } from './sledPlan.js'

// A thin moulded ledyanka, with the handle towards -Z. The same moulding
// lies flat on the snow or curls up between the rider's knees.
const { sin, cos, min, max, exp, hypot, PI, abs } = Math
const step = T.MathUtils.smoothstep
const [w, l] = [discWide / 2, discLong / 2], thick = .0045
export const handleAt = -.392

// Both faces are laid out flat on a single sheet, in millimetres. The marks
// stay in the plastic when the neck bends.
function finish() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')
  canvas.width = 768
  canvas.height = 640
  let seed = 137
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const dot = (x, y, r, color) => {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 2 * PI)
    c.fill()
  }
  const line = (x, y, u, v, width, color) => {
    c.strokeStyle = color
    c.lineWidth = width
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(u, v)
    c.stroke()
  }
  c.fillStyle = '#eee'
  c.fillRect(0, 0, 768, 640)
  c.translate(192, 424)
  c.lineCap = 'round'
  // Stippled pads either side of the spine. Each little pip catches the
  // light along one edge.
  for (let j = -23; j <= 23; j++) for (let i = -24; i <= 24; i++) {
    const x = (i + (j % 2) * .5) * 6, z = j * 6
    if (abs(x) < 34 || hypot(x / 144, z / 157) > 1) continue
    dot(x, z + .5, 1.75, '#812d337e')
    dot(x, z - .4, 1.31, '#fffcf6')
  }
  // A small snowflake pressed into the back of the seat.
  for (const [dy, ink] of [[1.2, '#702122a0'], [0, '#fffaf0']]) {
    c.save()
    c.translate(0, 161 + dy)
    c.strokeStyle = ink
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, 20, 0, 2 * PI)
    c.stroke()
    for (let i = 0; i < 6; i++) {
      c.rotate(PI / 3)
      line(0, 0, 0, 15, 2, ink)
      for (const side of [-1, 1]) line(0, 9, 4 * side, 12, 2, ink)
    }
    c.restore()
  }
  // Fine ridges under the fingers on both faces of the bar.
  for (const offset of [0, 384]) for (let i = -8; i <= 8; i++) {
    const x = offset + i * 6, z = 1000 * handleAt - .08 * i * i
    line(x + 1, z - 6, x + 1, z + 6, 2, '#701b207e')
    line(x, z - 6, x, z + 6, 1.2, '#fff')
  }
  for (let i = 0; i < 4400; i++) {
    c.fillStyle = i % 2 ? '#65192136' : '#ffffffae'
    c.fillRect(rand() * 768 - 192, rand() * 640 - 424, 1.4, .8)
  }
  // More abrasion underneath, mostly along the direction of travel.
  for (let i = 0; i < 380; i++) {
    const under = i > 55, x = rand() * 312 - 156 + (under ? 384 : 0), z = rand() * 380 - 215
    const length = (under ? 126 : 29) * rand() ** 2
    line(x, z, x + (rand() - .5) * 12, z + length, .4 + rand(), i % 3 ? '#fff8ea94' : '#72444a4a')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

// The front bends up on a small round.
function bent(x, y, z, held) {
  const from = .185, s = -z - from, R = .075, most = held ? 1.28 : 0
  if (s <= 0 || !most) return [x, y, z]
  const a = min(most, s / R), rest = max(0, s - most * R)
  return [x, y * cos(a) + R * (1 - cos(a)) + rest * sin(a), -from - R * sin(a) - rest * cos(a) + y * sin(a)]
}

// The columns follow the outline. The close pairs either side of each
// crest let the two stiffening ribs fade into the broad rounded seat.
const across = [0, .05, .11, .18, .25, .31, .34, .37, .53, .56, .59, .73, .8, .92, 1]
const half = across.length - 1, grip = half - 3

// Cross sections in mm, from the back of the seat to the front of the bar.
// The handle has an opening between the two arms.
const sections = [
  [-205, 14],
  ...[-202, -195, -184, -171, -156, -138, -118, -97, -74, -50, -25, 0, 25, 50, 74, 97, 118, 138, 156, 171]
    .map(z => [z, 1000 * w * Math.sqrt(1 - (z / (1000 * l)) ** 2)]),
  [182, 86], [193, 71], [205, 58], [218, 48], [232, 40], [245, 35], [258, 33], [271, 34], [283, 39],
]
const loop = [
  [295, 46, 16], [299, 49, 21], [307, 54, 29], [322, 62, 38], [339, 70, 47],
  [356, 79, 55], [368, 85, 60], [375, 88, 60], [380, 89, 55],
]
const barRows = [[385, 89], [-1000 * handleAt, 86], [398, 81], [403, 72], [406, 61]]

function build(held) {
  const pos = [], colors = [], uv = [], triangles = [], seams = []
  const red = new T.Color(0xd62a3d), pad = new T.Color(0xbb2134), edge = new T.Color(0xf05560), tint = new T.Color()
  function vertex(x, y, z, upper, ink) {
    const i = pos.length / 3
    pos.push(...bent(x, y, z, held))
    colors.push(ink.r, ink.g, ink.b)
    uv.push(((upper ? 192 : 576) + 1000 * x) / 768, 1 - (424 + 1000 * z) / 640)
    return i
  }

  // A section runs right across the plastic, except in the loop. From
  // each point on the upper surface the next index goes to the underside.
  function row([depth, width, hole], open = false) {
    return Array.from({ length: 2 * half + 1 }, (_, i) => {
      const j = abs(i - half)
      if (open && j < grip) return
      let u = width * across[j]
      if (hole) u = j <= grip ? hole * j / grip : hole + (width - hole) * (j - grip) / (half - grip)
      const x = (i < half ? -u : u) * .001
      const throat = depth === loop[0][0] ? 3 * max(0, 1 - (u / hole) ** 2) : 0
      const z = -.001 * (depth + step(depth, 368, 406) * 4.5 * (u / width) ** 2 - throat)
      const r = hypot(x / w, z / l), seat = 1 - step(r, .77, .84), bar = step(-z, .25, .294)
      // The high spine ends at the opening. The bar itself has a slight
      // crown across the palm, low enough for all four fingers to wrap it.
      const spine = -z > .35 ? .005 * exp(-((x / .047) ** 2)) : .024 * step(-z, -.13, .08) * exp(-((x / .021) ** 2))
      const ridge = (j === 6 || j === 9) ? .0024 * seat : 0
      const y = .005 + .021 * step(r, .5, 1.04) + spine + ridge + thick / 2
      const t = thick / 2 + .00152 * bar
      tint.copy(red).lerp(pad, seat * step(abs(x), .024, .034)).lerp(edge, .48 * step(r, .91, 1) * (1 - bar))
      if (ridge) tint.lerp(edge, .5)
      const top = vertex(x, y + t, z, true, tint)
      vertex(x, y - t, z, false, tint.lerp(pad, .37))
      return { x, y, z, t, top }
    })
  }
  const handle = loop.map((s, i) => row(s, i > 0 && i < loop.length - 1))
  const rows = [...sections.map(s => row(s)), ...handle, ...barRows.map(s => row(s))]
  const quad = (a, b, c, d) => triangles.push(a, b, c, c, b, d)
  for (let i = 1; i < rows.length; i++) for (let j = 1; j <= 2 * half; j++) {
    const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j - 1], d = rows[i][j]
    if (!a || !b || !c || !d) continue
    quad(a.top, b.top, c.top, d.top)
    quad(a.top + 1, c.top + 1, b.top + 1, d.top + 1)
  }

  // Roll the top into the underside, all the way round both boundaries.
  // The two copies of the mould seam share their normals but use different
  // halves of the texture, so the wear never streaks across the lip.
  function bead(rows, span, inside) {
    const first = half - span, last = half + span
    const sides = rows.slice(1, -1)
    const outline = [...rows[0].slice(first, last + 1), ...sides.map(r => r[last]),
      ...rows.at(-1).slice(first, last + 1).reverse(), ...sides.reverse().map(r => r[first])]
    if (inside) outline.reverse()
    const n = outline.length
    const rim = outline.map(({ x, y, z, t, top }, i) => {
      const a = outline[(i + n - 1) % n], b = outline[(i + 1) % n]
      const dx = a.z - b.z, dz = b.x - a.x, len = hypot(dx, dz)
      const at = (r, h, up, color) => vertex(x + r * dx / len, y + h, z + r * dz / len, up, color)
      const left = at(.0042, 0, true, red), right = at(.0042, 0, false, red)
      seams.push([left, right])
      const radius = min(t + .0006, .00377)
      return [top, at(.0022, radius, true, edge), left, right, at(.0022, -radius, false, pad), top + 1]
    })
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % n]
      for (const k of [0, 1, 3, 4]) quad(a[k], a[k + 1], b[k], b[k + 1])
    })
  }
  bead(rows, half, false)
  bead(handle, grip, true)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(triangles)
  g.computeVertexNormals()
  const normal = g.attributes.normal, v = new T.Vector3(), other = new T.Vector3()
  for (const [a, b] of seams) {
    v.fromBufferAttribute(normal, a).add(other.fromBufferAttribute(normal, b)).normalize()
    normal.setXYZ(a, v.x, v.y, v.z)
    normal.setXYZ(b, v.x, v.y, v.z)
  }
  g.computeBoundingSphere()
  g.computeBoundingBox()
  return g
}
let plastic
const made = []
export function sliderShell(held = false) {
  return made[+held] ??= build(held)
}
export function discModel(held = false) {
  plastic ??= new T.MeshPhongMaterial({ userData: late, map: finish(), vertexColors: true, shininess: 43, specular: 0x383437 })
  return new T.Mesh(sliderShell(held), plastic)
}

// Carried by the handle: the bar goes through the fist, and the disc hangs from
// the fingers, away from the arm.
const bar = new T.Vector3(0, 1, 0), away = new T.Vector3(-.62, 0, -.785).normalize()
const frame = (a, b) => new T.Matrix4().makeBasis(a, new T.Vector3().crossVectors(b, a), b)
export function discInHand() {
  const group = new T.Group(), hung = new T.Group(), disc = discModel()
  disc.position.set(0, -.032, -handleAt)
  hung.quaternion.setFromRotationMatrix(frame(bar, away))
  hung.add(disc)
  group.add(hung)
  return group
}
// How to turn that fist so that the bar lies along `along` and the disc hangs `down`.
export function hanging(along, down) {
  const b = new T.Vector3(...down).normalize(), a = new T.Vector3(...along).addScaledVector(b, -b.dot(new T.Vector3(...along))).normalize()
  return new T.Quaternion().setFromRotationMatrix(frame(a, b).multiply(frame(bar, away).transpose()))
}
