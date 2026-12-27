import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { merge, part, solid } from './foodParts.js'
import { spoon } from './dishWare.js'
import { radioPosition } from './observerPlan.js'

// Millimetres, with the back of the bed against the wall at z = 0.
const { PI, sin, cos, abs, min, max } = Math
const nickel = 0xbdb6a4, iron = 0x555351, coal = 0x282427, cream = 0xe7d8b0
const box = (x, y, z, w, h, d, color) => part(new T.BoxGeometry(w, h, d), color).translate(x, y, z)
const cylinder = (r, h, color) => part(new T.CylinderGeometry(r, r, h, 16), color)

// Two crushed cartons. The flutes show through the opening along each front edge.
function carton(width, depth, color) {
  const stain = new T.Color()
  const lid = new T.BoxGeometry(width, 7, depth, 18, 1, 12)
  const sheet = part(lid, (x, y, z) => {
    const wet = max(0, abs(z) / depth - .31 + .05 * cos(x * .03))
    return stain.set(color).multiplyScalar(.95 + .08 * sin(x * .8 + z) - 2.4 * wet)
  })
  const flute = new T.PlaneGeometry(width, 5, Math.round(width / 5))
  return merge([
    box(0, 10, 0, width - 16, 18, depth - 12, 0x785036),
    box(2, 20, -2, width + 4, 4, depth, 0x96633c),
    sheet.translate(0, 25, 0),
    part(flute, x => cos((x / width + .5) * flute.parameters.widthSegments * PI) > 0 ? 0x563620 : 0xc29a67)
      .translate(0, 25, depth / 2 + .6),
    // The old tape and the creases where the box once folded shut.
    box(-width * .29, 29, 0, 48, 1, depth - 4, 0xaa875b),
    box(width * .25, 29, 0, 5, 1, depth, 0x81583e),
    box(0, 28.7, depth * .37, width, 1, 4, 0x7c583a),
  ])
}

// Worn wool pulled up in diagonal folds, and a flattened striped pillow.
// Carry the bands over the folds and darken the cloth down in the creases.
function bedding(pillow) {
  const nx = pillow ? 18 : 44, nz = pillow ? 18 : 28
  const g = new T.PlaneGeometry(1, 1, nx, nz), p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = .5 - p.getY(i)
    const a = 2 * u - 1, b = 2 * v - 1
    const edge = (1 - a ** 8) * (1 - b ** 8)
    if (pillow) {
      const hollow = 38 * Math.exp(-7 * (a * a + b * b))
      p.setXYZ(i, a * (195 - 14 * b * b), 37 + edge ** .55 * (89 - hollow + 5 * sin(9 * a + 4 * b)), b * (246 - 18 * a * a))
    } else {
      const fold = 16 * v + 5 * u + 1.8 * cos(5 * u - 3 * v)
      const ridge = 50 * sin(fold) ** 4 + 27 * cos(15 * u - 7 * v) ** 6
      const bunch = 66 * Math.exp(-92 * (u - .81 + .07 * b) ** 2)
      p.setXYZ(i, -1108 + u * (1230 + 124 * v + 49 * sin(8 * v)) + 9 * sin(fold),
        34 + edge ** .68 * (23 + ridge + bunch + 5 * cos(43 * u + 12 * v)),
        140 + 668 * v + 35 * sin(8 * u + 2 * v) + 13 * sin(21 * u))
    }
  }
  g.computeVertexNormals()
  const cloth = part(g)
  const { position, color } = cloth.attributes, dye = new T.Color()
  for (let i = 0; i < color.count; i++) {
    const square = Math.floor(i / 6), x = square % nx, z = Math.floor(square / nx)
    const stripe = x === 3 || x === 35 || x === 38
    const wool = stripe ? 0xd1b78b : x === 36 || x === 37 ? 0x8a4637
      : x % 7 === 0 || z % 6 === 0 ? 0x38505a : 0x536b73
    const tone = pillow ? (x % 3 ? 0xb7a684 : 0x8e826d) : wool
    dye.set(tone).multiplyScalar(min(1.05, .23 + position.getY(i) * .008))
    color.setXYZ(i, dye.r, dye.g, dye.b)
  }
  return pillow ? cloth.rotateY(.14).translate(518, 0, 449) : cloth
}

// The opened lid on the last tin is still attached by a strip of metal.
function emptyTin(label, open) {
  const rust = (x, y, z) => sin(31 * x + y + z) > .62 ? 0x945130 : nickel
  const bits = [
    solid([[0, 0], [0, 43], [5, 43], [6, 41], [68, 41], [69, 43], [72, 43], [72, 39]], rust, 20),
    solid([[72, 39], [6, 39], [6, 0]], (x, y) => y < 20 ? 0x3a3028 : 0x988971, 20),
    solid([[9, 41.5], [63, 41.5]], label, 20),
    solid([[20, 42], [50, 42]], 0xd3b684, 20),
  ]
  if (open) bits.push(merge([
    cylinder(39, 2, nickel), cylinder(33, 3, iron), cylinder(31, 4, 0xb4ac90),
  ]).translate(0, 0, 39).rotateX(-1.88).translate(0, 71, -39))
  return merge(bits)
}

// A worn end of blue chalk and the piece snapped off it. Two fingers have
// been wiped on the rag, which follows the slight slope of the gravel.
function chalk() {
  const rag = new T.BoxGeometry(218, 9, 142, 12, 1, 8), p = rag.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const hem = max(abs(x) / 109, abs(z) / 71) ** 10
    p.setXYZ(i, x + hem * 7 * sin(z / 16), y + 4.5 + hem * (4 + 4 * sin(x / 8 + z / 17)), z + hem * 6 * cos(x / 18))
  }
  rag.computeVertexNormals()
  const blue = 0x79c9ca, dust = 0xc4ece0
  const bits = [
    part(rag, (x, y, z) => y < 7 ? 0x39302b : x < -87 ? 0x958670 : sin(x + z) > .45 ? 0x584840 : 0x725d50),
    solid([[-36, 0], [-36, 11], [-32, 12], [21, 12], [34, 7], [34, 0]], (x, y) => y > 20 ? dust : blue, 12)
      .rotateZ(-PI / 2).rotateY(.38).translate(-27, 21, -4),
    cylinder(11, 21, blue).rotateZ(PI / 2).rotateY(-.49).translate(36, 20, -27),
  ]
  for (const x of [27, 48]) {
    bits.push(part(new T.CircleGeometry(1, 10), (u, v) => v < -.2 ? 0x6e7870 : 0x83aca6)
      .scale(7, 18, 1).rotateX(-PI / 2).rotateY(.36).translate(x, 10, x - 12))
  }
  for (const [x, z, r] of [[10, -31, 4], [16, -26, 3], [4, -40, 2], [23, -13, 2], [-59, 20, 3]]) {
    bits.push(part(new T.OctahedronGeometry(r), dust).scale(1.2, .65, 1).translate(x, 9 + .65 * r, z))
  }
  return merge(bits).rotateZ(.045).translate(1130, 5.5, 860)
}

// The same pressed steel as the kitchen cutlery. A corner of the rag
// folds back over the shank, leaving both ends of the spoon in sight.
function wrappedSpoon() {
  const fold = new T.BoxGeometry(44, 4, 88, 2, 1, 12), p = fold.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const over = 8 * Math.exp(-((z / 13) ** 2))
    p.setXYZ(i, x + 13 + z * .28, p.getY(i) + 10.8 + over, z + 1.5 * sin(x / 10))
  }
  fold.computeVertexNormals()
  return merge([
    part(new RoundedBoxGeometry(204, 6, 95, 1, 3), 0x275153).rotateY(.045).translate(0, 3, 0),
    part(new RoundedBoxGeometry(199, 5, 90, 1, 2), 0x397673).translate(0, 6.5, 0),
    box(-90, 9, 0, 5, 1, 87, cream), box(-83, 9, 0, 2, 1, 87, cream),
    spoon([]).scale(1000, 1000, 1000).rotateX(-PI / 2).rotateY(-PI / 2).rotateZ(-.052).translate(12, 14.3, 0),
    part(fold, (x, y, z) => z < -34 ? cream : 0x518682),
  ]).rotateY(.12).translate(620, 34.5, 796)
}

// A leatherette case, raised band keys, two silver-rimmed dials and a telescoping aerial.
function radio() {
  const body = [
    part(new RoundedBoxGeometry(330, 205, 101, 1, 10), 0x713f2a),
    box(0, 0, 51, 311, 187, 5, nickel),
    box(0, 0, 54, 303, 179, 4, coal),
    box(-44, -26, 57, 191, 103, 3, 0x16191a),
    box(0, 58, 57, 282, 39, 3, 0x562a18),
    box(0, 141, -6, 238, 16, 17, 0x422b21),
  ]
  for (const s of [-1, 1]) {
    body.push(box(s * 114, 120, -6, 10, 41, 14, iron), box(s * 118, -107, 0, 32, 11, 71, coal))
  }
  for (let i = 0; i < 22; i++) body.push(box(-133 + i * 8.5, -26, 59, 4, 101, 4, 0x988260))
  for (let i = 0; i < 6; i++) body.push(box(-63 + i * 23, i === 2 ? 103 : 109, 24, 20, 18, 32, i ? cream : 0xa23e29))
  for (const y of [-54, 2]) {
    body.push(solid([[0, 25], [6, 25], [7, 22], [17, 22], [17, 0]], nickel, 20).rotateX(PI / 2).translate(100, y, 56),
      cylinder(19, 12, coal).rotateX(PI / 2).translate(100, y, 69),
      box(0, 13, 0, 2, 9, 2, cream).rotateZ(y < 0 ? -.7 : .5).translate(100, y, 75))
  }
  for (let i = 0; i <= 40; i++) body.push(box(-130 + i * 6.5, 50, 62, 1.5, i % 5 ? 8 : 16, 2, coal))
  body.push(box(-43, 58, 63, 3, 30, 2, 0x9f2316))
  for (let i = 0; i < 3; i++) {
    body.push(cylinder(3.2 - .75 * i, 148, nickel).translate(0, 74 + i * 148, 0)
      .rotateZ(.11).translate(-102, 100, -32))
  }
  const place = g => g.rotateY(-.24).scale(.001, .001, .001).translate(...radioPosition)
  return { body: place(merge(body)), light: place(box(0, 58, 60, 274, 31, 2, 0xffae48)) }
}

// Fade a little ground shade out from the edge of each object.
function shade(x, z, w, d) {
  const g = new T.PlaneGeometry(w, d, 6, 6).rotateX(-PI / 2), p = g.attributes.position
  const rgba = new T.BufferAttribute(new Float32Array(4 * p.count), 4)
  for (let i = 0; i < p.count; i++) {
    const edge = max(abs(p.getX(i) / w), abs(p.getZ(i) / d))
    rgba.setXYZW(i, 0, 0, 0, min(.52, 2.8 * (.5 - edge)))
  }
  return g.setAttribute('color', rgba).translate(x, 2, z)
}

export function observerProps() {
  const root = new T.Group(), set = radio()
  const stuff = [
    carton(1080, 821, 0xb28756).rotateY(.024).translate(-660, 0, 493),
    carton(962, 795, 0xc19662).rotateY(-.046).translate(278, 6, 498),
    bedding(false), bedding(true),
    emptyTin(0x9f3b25, true).rotateY(.65).translate(982, 0, 537),
    emptyTin(0x3e645a, false).translate(1140, 0, 493),
    emptyTin(0x9f3b25, false).rotateX(PI / 2).rotateY(-.38).translate(1087, 43, 652),
    chalk(),
  ]
  const shadows = [
    shade(-211, 510, 2170, 975), shade(1000 * radioPosition[0], 1000 * radioPosition[2], 470, 260),
    shade(982, 537, 158, 158), shade(1140, 493, 161, 161), shade(1075, 688, 174, 169),
    shade(0, 0, 260, 193).rotateZ(.045).translate(1130, 5.5, 860),
  ]
  // Keep the reveal at the end of the common buffer so it costs no extra draw.
  const rag = wrappedSpoon().scale(.001, .001, .001)
  const model = new T.Mesh(merge([merge(stuff).scale(.001, .001, .001), set.body, rag]),
    new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, userData: { late: true, streetObjects: true } }))
  const full = model.geometry.attributes.position.count, bare = full - rag.attributes.position.count
  root.userData.showSpoon = show => model.geometry.setDrawRange(0, show ? full : bare)
  root.userData.showSpoon(false)
  const light = new T.Mesh(set.light, new T.MeshBasicMaterial({ vertexColors: true }))
  const contacts = new T.Mesh(merge(shadows).scale(.001, .001, .001),
    new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }))
  root.add(model, light, contacts)
  return root
}
