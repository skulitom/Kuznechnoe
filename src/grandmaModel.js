import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { digits, makeReady, posedJoints } from './handShape.js'
import { pieId } from './berryPie.js'
import { foodModel } from './foodModel.js'
import { returnKnot } from './returnKnot.js'
import { mushroomGeometry } from './mushroomModel.js'

const { sin, cos, PI, min, max, sqrt } = Math
const sides = [-1, 1], down = new T.Vector3(0, -1, 0)
const rose = 0xa33e36, wine = 0x702e36, linen = 0xffe8b9, milk = 0xfff4dd, honey = 0xeaa547, pine = 0x295c5d, leaf = 0x528471
const skin = 0xf3b38b, shade = 0xd88063, berry = 0xbd4931, white = 0xede8d9, ink = 0x43252a
const vector = p => new T.Vector3(...p)

// One indexed mesh per moving piece, including its piping and small fittings.
function piece() {
  const list = []
  function paint(g, tint) {
    g.deleteAttribute('uv')
    const c = new T.Color(tint), rgb = new Float32Array(3 * g.attributes.position.count)
    for (let i = 0; i < rgb.length; i += 3) c.toArray(rgb, i)
    g.setAttribute('color', new T.BufferAttribute(rgb, 3))
    list.push(g)
    return g
  }
  const oval = (tint, x, y, z, a, b = a, c = a, roll = 0, n = 10) =>
    paint(new T.SphereGeometry(1, n, Math.round(.65 * n)).scale(a, b, c).rotateZ(roll).translate(x, y, z), tint)
  const tube = (tint, r, ...path) =>
    paint(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(vector)), path.length * 2, r, 5), tint)
  function rod(tint, from, to, r, end = r, sides = 8) {
    const a = vector(from), b = vector(to), axis = a.clone().sub(b)
    const q = new T.Quaternion().setFromUnitVectors(down, axis.clone().normalize())
    return paint(new T.CylinderGeometry(end, r, axis.length(), sides).applyQuaternion(q).translate(...a.lerp(b, .5)), tint)
  }
  // Partial turns follow the silhouette of the dress underneath the apron.
  const turn = (tint, profile, depth = 1, half = PI, steps = 18) =>
    paint(new T.LatheGeometry(profile.map(([y, r]) => new T.Vector2(r, y)), steps, -half, 2 * half).scale(1, 1, depth), tint)
  const ring = (tint, x, y, z, r, width, flat = true, steps = 20) =>
    paint(new T.TorusGeometry(r, width, 5, steps).rotateX(flat ? PI / 2 : 0).translate(x, y, z), tint)
  return { oval, tube, rod, turn, ring, paint, add: g => list.push(g), finish: () => mergeGeometries(list) }
}

// Taper each section of the crop along the curve of the head. The broad side
// stays against the scalp even where the fringe turns around the temple.
function shortHair({ oval, paint }) {
  const copper = 0xc8602b, ginger = 0xd87538, russet = 0xad4823, wheat = 0xe59655
  oval(copper, 0, .041, -.023, .165, .154, .163, 0, 22)
  oval(russet, 0, .001, -.049, .156, .136, .13, 0, 20)
  function lock(tint, width, depth, ...points) {
    const curve = new T.CatmullRomCurve3(points.map(vector))
    const steps = 10, g = new T.SphereGeometry(1, steps, steps), p = g.attributes.position
    for (let row = 0; row <= steps; row++) {
      const t = (1 - cos(PI * row / steps)) / 2, taper = 1.3 - .85 * t
      const at = curve.getPoint(t), along = curve.getTangent(t)
      const across = new T.Vector3().crossVectors(at, along).normalize()
      const out = new T.Vector3().crossVectors(along, across)
      for (let i = row * (steps + 1); i < (row + 1) * (steps + 1); i++) {
        const v = at.clone().addScaledVector(across, p.getX(i) * width * taper)
          .addScaledVector(out, p.getZ(i) * depth * taper)
        p.setXYZ(i, v.x, v.y, v.z)
      }
    }
    g.computeVertexNormals()
    paint(g, tint)
  }

  // Short, overlapping layers from crown to nape.
  for (let i = -3; i <= 3; i++) {
    const a = i * .51, x = sin(a), z = -cos(a), tip = a - .115
    lock(i % 2 ? copper : ginger, .063, .024,
      [-.025, .18, -.013], [.13 * x, .133, .144 * z - .015],
      [.164 * x, .042, .166 * z - .022], [.146 * sin(tip), -.048, -.14 * cos(tip) - .036],
      [.116 * sin(tip), -.094 - .024 * cos(a) + .01 * sin(2 * i), -.089 * cos(tip) - .04])
  }
  for (const s of sides) {
    lock(copper, .057, .031, [-.038, .168, .015], [.124 * s, .134, .034],
      [.162 * s, .062, .035], [.166 * s, -.004, -.012])
    lock(wheat, .025, .016, [.116 * s, .104, .06], [.146 * s, .054, .079], [.149 * s, -.019, .069])
  }
  lock(ginger, .052, .028, [-.024, .181, .011], [-.093, .157, .069], [-.15, .073, .078], [-.162, .022, .048])
  lock(copper, .037, .025, [-.04, .166, .053], [-.085, .116, .122], [-.133, .048, .103])
  lock(ginger, .056, .032, [-.052, .172, .037], [.054, .164, .082], [.135, .096, .086], [.163, .025, .052])
  lock(copper, .047, .029, [-.049, .168, .057], [.014, .131, .13], [.12, .05, .108])
  lock(ginger, .025, .017, [-.044, .145, .09], [-.026, .113, .139], [.029, .071, .153])
}

function spectacles({ rod, ring, oval, tube }) {
  for (const s of sides) {
    rod(ink, [.109 * s, .008, .168], [.163 * s, .014, .021], .004)
    ring(ink, .061 * s, -.009, .169, .048, .005, false)
    oval(honey, .113 * s, .007, .169, .006)
    tube(white, .0018, [.078 * s, .026, .171], [.088 * s, .019, .172], [.095 * s, .009, .173])
  }
  tube(ink, .004, [-.016, -.003, .17], [0, .006, .177], [.016, -.003, .17])
}

// A smile folded over the curve of her chin. Leave a fine dark line between
// the lips at rest. As it opens the corners draw in and the lower lip drops.
function smile(head) {
  const columns = 14, red = 0x9f4035
  // Height at rest and speaking, relief, tint.
  const rows = [
    [.004, .007, 0, red], [.002, .005, .002, red],
    [.001, .003, .001, wine], [.0007, .002, 0, ink],
    [-.0007, -.013, 0, ink], [-.001, -.014, .001, wine],
    [-.004, -.017, .002, shade], [-.006, -.019, 0, red],
  ]
  const lips = head.paint(new T.PlaneGeometry(2, 1, columns, rows.length - 1), red)
  const { position, color } = lips.attributes, open = position.clone()
  const tint = new T.Color()
  for (let i = 0; i < position.count; i++) {
    const [rest, wide, relief, dye] = rows[Math.floor(i / (columns + 1))]
    const u = position.getX(i), edge = u * u, taper = 1 - .86 * edge
    const z = .15 - .004 * edge + relief * taper
    position.setXYZ(i, .038 * u, -.086 + .011 * edge + rest * taper, z + .25 * rest * taper)
    open.setXYZ(i, .032 * u, -.086 + .007 * edge + wide * taper, z + .27 * wide * taper)
    tint.setHex(dye).toArray(color.array, 3 * i)
  }
  lips.computeVertexNormals()
  return open
}

function features() {
  const head = piece(), shut = piece(), pair = piece()
  const { oval, tube, finish } = head
  const jaw = oval(skin, 0, -.065, .045, .128, .092, .105, 0, 20)
  shortHair(head)
  oval(skin, 0, 0, .021, .15, .157, .142, 0, 24)
  for (const s of sides) {
    oval(skin, .151 * s, -.02, .024, .026, .039, .028)
    oval(honey, .16 * s, -.045, .043, .009)
    oval(pine, .16 * s, -.061, .044, .011, .014, .011)
    oval(shade, .093 * s, -.055, .125, .031, .014, .011, .18 * s)
    tube(0x88584a, .006, [.025 * s, .048, .156], [.057 * s, .061, .14], [.092 * s, .044, .128])
    shut.tube(ink, .004, [.025 * s, -.009, .163], [.058 * s, -.022, .153], [.09 * s, -.01, .137])
    tube(shade, .0018, [.055 * s, -.071, .141], [.066 * s, -.081, .134], [.071 * s, -.092, .123])
  }
  oval(0xed9976, 0, -.035, .171, .028, .024, .029, 0, 14)
  const lips = smile(head)
  spectacles(pair)
  const base = finish(), glasses = pair.finish()
  const face = mergeGeometries([base, glasses]), open = face.attributes.position.clone()
  // The jaw is first in the batch and the smile is last before the glasses.
  for (let i = 0; i < jaw.attributes.position.count; i++) {
    const drop = T.MathUtils.smoothstep(-open.getY(i), .065, .145)
    open.setY(i, open.getY(i) - .009 * drop)
    open.setZ(i, open.getZ(i) - .003 * drop)
  }
  open.array.set(lips.array, base.attributes.position.array.length - lips.array.length)
  face.morphAttributes.position = [open]
  return { face, asleep: mergeGeometries([base, shut.finish()]), glasses }
}

function gaze() {
  const { oval, finish } = piece()
  for (const s of sides) {
    oval(ink, s * .054, 0, .155, .012, .017, .009)
    oval(milk, s * .054 - .003, .006, .163, .004)
  }
  return finish()
}

// The upper body pivots inside the waistband while the skirt stays over her knees.
function dress() {
  const { oval, tube, turn, finish } = piece(), skirt = piece()
  skirt.turn(pine, [[.36, 0], [.36, .232], [.42, .236], [.73, .216], [.93, .182], [.96, 0]], .84, PI, 30)
  skirt.turn(leaf, [[.378, .235], [.394, .237]], .84, PI, 30)
  turn(rose, [[.782, 0], [.79, .18], [.82, .21], [.868, .209], [.96, .192], [1.065, .205],
    [1.15, .196], [1.199, .19], [1.237, .128], [1.243, 0]], .85, PI, 24)
  oval(skin, 0, 1.244, .05, .084, .086, .081)
  skirt.turn(linen, [[.437, .24], [.731, .224], [.822, .219], [.866, .216], [.93, .207]], .87, .89)
  skirt.turn(wine, [[.45, .242], [.457, .242]], .88, .881)
  skirt.turn(berry, [[.52, .239], [.524, .239]], .88, .881)
  turn(linen, [[.89, .217], [.957, .201], [1.062, .214], [1.116, .21]], .87, .56)
  skirt.turn(milk, [[.866, .222], [.91, .221], [.91, .18]], .88, PI, 30)
  // Cross-stitch sprigs curve with the hem.
  for (let j = -3; j <= 3; j++) {
    const sprig = piece()
    sprig.rod(leaf, [0, .464, 0], [0, .501, 0], .002)
    for (const s of sides) {
      sprig.oval(leaf, s * .008, .479, 0, .005, .011, .003, -.8 * s, 6)
      sprig.oval(berry, s * .009, .498, 0, .006, .007, .004, .5 * s, 6)
    }
    sprig.oval(rose, 0, .506, 0, .007, .008, .004, 0, 6)
    const a = j * .24
    skirt.add(sprig.finish().rotateY(a).translate(.24 * sin(a), 0, .211 * cos(a)))
  }
  for (const s of sides) {
    tube(linen, .017, [s * .097, 1.097, .16], [s * .123, 1.19, .117], [s * .125, 1.231, 0],
      [s * .11, 1.152, -.148], [s * .009, 1.051, -.178], [-s * .143, .901, -.125])
    oval(milk, s * .063, 1.19, .138, .061, .044, .024, .44 * s, 14)
    skirt.oval(linen, s * .046, .89, -.184, .059, .035, .021, s * .4)
    skirt.tube(linen, .014, [0, .89, -.192], [.064 * s, .778, -.175], [.092 * s, .68, -.165])
    // Each pocket wraps around the skirt.
    const pocket = (tint, profile, half) =>
      skirt.turn(tint, profile, 1, half, 8).rotateY(s * .469).scale(1, 1, .87)
    pocket(0xd3af7e, [[.626, .235], [.754, .228]], .247)
    pocket(milk, [[.633, .237], [.754, .23]], .218)
    pocket(berry, [[.743, .232], [.755, .232]], .25)
    skirt.oval(rose, s * .106, .684, .184, .016, .016, .007)
    skirt.oval(honey, s * .106, .684, .189, .007, .007, .006)
  }
  skirt.oval(milk, 0, .891, -.19, .027)
  oval(honey, 0, 1.162, .166, .025, .023, .011)
  oval(pine, 0, 1.162, .174, .018, .016, .009)
  const fitted = g => g.translate(0, -.84, 0).scale(.965, 1, .98)
  const hem = fitted(skirt.finish()), bodice = fitted(finish())
  return { skirt: hem, bodice, dress: mergeGeometries([hem, bodice]) }
}

function slipper() {
  const { oval, turn, finish } = piece()
  oval(0x573737, 0, .022, .044, .065, .022, .129, 0, 16)
  oval(wine, 0, .05, .044, .066, .04, .128, 0, 16)
  oval(rose, 0, .069, .087, .066, .046, .09, 0, 14)
  oval(honey, 0, .114, .106, .019, .011, .021)
  turn(0xe7be87, [[.064, .05], [.12, .048], [.13, .049]], 1.11)
  return finish()
}

// Leave a strip of mattress clear on Nyusha’s side, including her tail.
function quilt() {
  const { paint, tube, finish } = piece()
  const length = 32, width = 16
  const cloth = paint(new T.PlaneGeometry(1, 1, length + 1, width), pine)
  const { position, color } = cloth.attributes
  const point = (u, v) => {
    const arch = sqrt(max(0, 1 - v ** 6))
    const puff = .008 * cos(8 * PI * v) * cos(16 * PI * u)
    const hem = max(0, u - .85) / .15
    const top = (.46 - .129 * u + puff - .23 * hem ** 2) * arch
    return [1.43 * (u - 1), .485 + top, .3 * v + .008 * sin(u * 35 + v)]
  }
  const tint = new T.Color()
  for (let j = 0; j <= width; j++) {
    for (let i = -1; i <= length; i++) {
      const index = j * (length + 2) + i + 1
      const [x, y, z] = point(max(0, i) / length, 2 * j / width - 1)
      // The folded edge closes against the shoulders and the mattress.
      if (i < 0) position.setXYZ(index, x + .028, min(.505, y), z)
      else position.setXYZ(index, x, y, z)
      const diamond = Math.abs(i % 8 - 4) + Math.abs(j % 8 - 4)
      const dye = i < 2 || i === 5 || i === 26 ? linen : i === 3 || i === 28 ? honey :
        diamond === 2 ? leaf : diamond === 0 ? 0x89a489 : pine
      tint.setHex(dye).toArray(color.array, index * 3)
    }
  }
  cloth.computeVertexNormals()
  tube(milk, .013, ...Array.from({ length: width + 1 }, (_, i) => point(0, 2 * i / width - 1)))
  return finish()
}

function stocking(socked) {
  const { turn, oval, finish } = piece()
  if (socked) oval(0xe7be87, 0, -.038, .037, .054, .047, .111)
  turn(0xe7be87, [[-.033, .044], [.065, .048], [.208, .066], [.395, .053]], 1, PI, 12)
  for (const y of [.17, .194]) turn(rose, [[y, .067], [y + .011, .067]], 1, PI, 12)
  return finish()
}

function sleeve(lower) {
  const { oval, turn, finish } = piece()
  if (lower) {
    turn(rose, [[-.245, .048], [-.139, .063], [-.023, .07], [.018, .065], [.054, .042], [.065, 0]], 1, PI, 12)
    turn(wine, [[-.238, 0], [-.235, .054], [-.175, .061]], 1, PI, 12)
    for (const y of [-.219, -.202]) turn(honey, [[y, .058], [y + .006, .06]], 1, PI, 12)
  } else {
    turn(rose, [[-.253, .068], [-.21, .073], [-.038, .078], [.018, .078], [.056, .056], [.077, 0]], 1, PI, 12)
    oval(rose, 0, -.255, 0, .069, .069, .069, 0, 12)
  }
  return finish()
}

function hand(open, pointing = false, stroking = false) {
  const { oval, tube, finish } = piece()
  const ready = makeReady({
    fingers: digits.slice(0, 4).map((_, i) => open || !i && pointing ? [.07, .1, .1, stroking ? .03 - .02 * i : .12 - .08 * i] : [1.1, 1.36, .88, 0]),
    thumb: stroking ? [.07, .11, .1, .1, .08] : open ? [.2, .39, .42, .17, .28] : [-.28, .78, .72, .42, .66],
  })
  oval(skin, 0, .048, 0, .053, .066, .028)
  oval(skin, -.026, .041, -.015, .025, .035, .021)
  for (const [i, { r }] of digits.entries()) {
    const path = posedJoints(i, ready)
    if (i < 4) path.unshift([path[0][0] * .88, .068, 0])
    tube(skin, r, ...path)
    oval(skin, ...path.at(-1), r, r, r, 0, 6)
  }
  return finish().scale(.77, .77, .77)
}

function glass() {
  const { turn, ring, tube, rod, finish } = piece(), silver = 0xb7bcb5
  turn(0xa8410c, [[-.046, 0], [-.046, .031], [.05, .034], [.05, 0]])
  turn(0xf6e4c6, [[.05, .035], [.063, .035], [.063, .032], [.049, .032]])
  turn(silver, [[-.05, 0], [-.05, .041], [-.038, .036]])
  for (let i = 0; i < 12; i++) for (const s of sides) {
    const a = i * PI / 6, b = a + s * PI / 8
    rod(silver, [.036 * sin(a), -.038, .036 * cos(a)], [.037 * sin(b), .01, .037 * cos(b)], .0017, .0017, 4)
  }
  ring(silver, 0, .008, 0, .035, .004)
  tube(silver, .0045, [-.035, .018, 0], [-.064, .013, 0], [-.065, -.034, 0], [-.035, -.032, 0])
  return finish()
}

// Each willow strip passes over the stakes where its neighbour passes under.
// The origin is the centre of the handle, so the basket swings from her grip.
function basket() {
  const { turn, tube, ring, oval, paint, finish } = piece()
  const edge = 0x985323, wick = 0xe6ad57, stakes = 18
  turn(0x7e431c, [[-.3, 0], [-.3, .108], [-.153, .15], [-.153, .137], [-.267, .1], [-.267, 0]], .83, PI, 16)
  for (let i = 0; i < 6; i++) {
    const y = -.3 + .024 * i, r = .109 + .007 * i
    const band = turn(i % 2 ? wick : 0xd18c3e, [[y, r], [y + .011, r + .008], [y + .024, r + .007]], .83, PI, stakes)
    const p = band.attributes.position
    for (let k = 0; k < p.count; k++) {
      const scale = (k + i) % 2 ? .98 : 1.025
      p.setXYZ(k, p.getX(k) * scale, p.getY(k), p.getZ(k) * scale)
    }
    band.computeVertexNormals()
  }
  ring(edge, 0, -.296, 0, .108, .008, true, stakes).scale(1, 1, .83)
  ring(edge, 0, -.153, 0, .15, .009, true, stakes).scale(1, 1, .83)
  tube(edge, .011, [0, -.157, -.126], [0, -.042, -.097], [0, 0, 0], [0, -.042, .097], [0, -.157, .126])
  // The little bow rides with the basket and shares its one draw call.
  const yarn = (colour, radius, ...path) =>
    paint(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(vector)), path.length + 1, radius, 3), colour)
  returnKnot(yarn, 0, -.088, .132, .0012)
  for (const side of sides) oval(leaf, .046 * side, -.223, .013, .08, .04, .091, .28 * side, 6)
  return finish()
}

function tools() {
  const teaspoon = piece()
  teaspoon.rod(0xd7d3c9, [0, -.092, 0], [0, .044, 0], .0026, .004)
  teaspoon.oval(0xc5c3be, 0, -.103, 0, .011, .018, .004)
  const spoon = piece(), knitting = piece(), pin = piece(), sock = piece(), roll = piece()
  spoon.rod(0xbe7b44, [0, -.158, .067], [0, .058, -.028], .009)
  spoon.oval(0xb76a36, 0, -.166, .067, .025, .038, .012)
  pin.rod(0xcab8a2, [-.092, -.065, 0], [.115, .085, 0], .004, .002)
  pin.oval(honey, -.092, -.065, 0, .009)
  for (let i = -5; i <= 5; i++) {
    const x = i * .011
    knitting.tube(pine, .0065, [x, .003, 0], [x, -.086, .012], [x, -.155, -.012])
  }
  for (const y of [-.128, -.102]) knitting.rod(honey, [-.06, y, .005], [.06, y, .005], .009)
  sock.turn(pine, [[-.105, .036], [.025, .04], [.025, 0]])
  sock.ring(honey, 0, .011, 0, .04, .005)
  sock.oval(pine, -.026, -.093, 0, .062, .034, .038)
  sock.oval(rose, -.079, -.093, 0, .025, .03, .032)
  roll.turn(milk, [[-.049, 0], [-.049, .032], [.049, .032], [.049, 0]])
  roll.turn(berry, [[-.012, .033], [.012, .033]])
  for (const y of [-.049, .049]) roll.ring(0xb6a486, 0, y, 0, .018, .0025)
  return { basket: basket(), cap: mushroomGeometry('syroezhka', true), glass: glass(), spoon: spoon.finish(), teaspoon: teaspoon.finish(),
    roll: roll.finish().rotateZ(PI / 2), pin: pin.finish(), knitting: knitting.finish(), sock: sock.finish() }
}

// Elbows swing away from the body and the hands keep their grip on moving props.
function arm(s, joint, parts, body) {
  const upper = joint(parts.upper), fore = joint(parts.fore), palm = joint(parts.open)
  palm.scale.x = -s
  const axis = new T.Vector3(), bend = new T.Vector3()
  return (x, y, z, pitch, roll, shape = parts.closed, twist = 0, outward = .24) => {
    palm.geometry = shape
    const start = upper.position.set(s * .184, .34, .008).applyQuaternion(body.quaternion).add(body.position)
    const end = palm.position.set(x, y, z)
    palm.rotation.set(pitch, twist, roll, 'ZXY')
    axis.subVectors(end, start)
    const span = min(.509, axis.length())
    axis.normalize()
    end.copy(start).addScaledVector(axis, span)
    bend.set(s * outward, -1, -.38)
    bend.addScaledVector(axis, -bend.dot(axis)).normalize()
    fore.position.lerpVectors(start, end, .5).addScaledVector(bend, sqrt(.255 ** 2 - (span / 2) ** 2))
    upper.quaternion.setFromUnitVectors(down, axis.subVectors(fore.position, start).normalize())
    fore.quaternion.setFromUnitVectors(down, axis.subVectors(end, fore.position).normalize())
    return palm
  }
}

function leg(s, joint, parts, shins, floor) {
  const calf = joint(parts.calf, shins), foot = joint(parts.foot, floor)
  return (phase, walk, socked) => {
    calf.geometry = socked ? parts.socked : parts.calf
    const step = walk * s * sin(phase), lift = .048 * walk * max(0, s * cos(phase))
    foot.position.set(s * .092, lift, step * .161)
    foot.rotation.y = .09 * s
    calf.position.copy(foot.position)
    calf.position.y += .086
    calf.rotation.x = -.32 * step + lift * 4.6
  }
}

let parts
export function grandmaModel() {
  parts ??= {
    ...dress(), ...features(), eyes: gaze(), upper: sleeve(false), fore: sleeve(true), quilt: quilt(),
    calf: stocking(false), socked: stocking(true), foot: slipper(), open: hand(true), closed: hand(false), index: hand(false, true), flat: hand(true, false, true), ...tools(),
  }
  const root = new T.Group(), torso = new T.Group(), shins = new T.Group()
  root.add(torso, shins)
  const paint = new T.MeshLambertMaterial({ vertexColors: true, userData: { late: true } })
  function joint(geometry, parent = torso) {
    const mesh = new T.Mesh(geometry, paint)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const body = joint(parts.bodice), skirt = joint(parts.skirt, root), head = joint(parts.face), eyes = joint(parts.eyes, head)
  const right = arm(-1, joint, parts, body), left = arm(1, joint, parts, body)
  const feet = sides.map(s => leg(s, joint, parts, shins, root))
  const cover = joint(parts.quilt, root), glasses = joint(parts.glasses, root)
  cover.position.set(1.54, 0, -1.17)
  glasses.position.set(-.04, .531, -.425)
  glasses.rotation.x = PI + .32
  const tea = joint(parts.glass), teaspoon = joint(parts.teaspoon), roll = joint(parts.roll), spoon = joint(parts.spoon), sock = joint(parts.sock)
  const knit = joint(parts.knitting), needle = joint(parts.pin), second = joint(parts.pin)
  const willow = joint(parts.basket), cap = joint(parts.cap)
  cap.scale.setScalar(1.285)
  second.rotation.y = PI
  const wrist = new T.Vector3()
  // Keep the hand by her ear or on the rim of her glasses when she looks round.
  function byFace(x, y, z, pitch, roll, shape, twist) {
    wrist.set(x, y, z).applyQuaternion(head.quaternion).add(head.position)
    const palm = right(wrist.x, wrist.y, wrist.z, pitch, roll, shape, twist)
    palm.quaternion.premultiply(head.quaternion)
  }
  function rest(s, move, walk, breath, sway) {
    // Clasp her hands to clear the kitchen surfaces on the way past.
    move(s * (.114 - .044 * walk), .94 + walk * (.211 + s * .012) + breath,
      .213 + .084 * walk + s * sway, .54 + .26 * walk, s * 1.81, parts.closed, 0, .24 + walk * .88)
  }
  // Hold the stem in the crook of her fingers, then let it settle on
  // the leaves. The cap is the same one that grows amongst the trees.
  function forage(bend, pass, progress, pace, stride, breath, picked) {
    const swing = pace * sin(stride)
    const palm = left(.444 - .266 * pass, .86 - .474 * bend + .082 * pass + breath,
      .124 + .141 * bend + .234 * pass - .068 * swing, PI, 0, parts.closed, PI / 2, .49)
    willow.position.set(0, .058, -.031).applyQuaternion(palm.quaternion).add(palm.position)
    willow.rotation.x = .19 * swing
    cap.visible = progress >= .5 || picked
    if (progress > 0 && progress < 1) {
      const hand = right(-.114 + .084 * bend + .151 * pass, .94 - .882 * bend + .039 * pass + breath,
        .213 + .198 * bend + .089 * pass, .54 + (PI / 2 - .54) * (bend + pass), -1.81 + .24 * (bend + pass))
      if (progress >= .5 && progress < .8) {
        cap.position.set(0, .058, -.03).applyQuaternion(hand.quaternion).add(hand.position)
        cap.position.y -= .0445
      }
    }
    if (progress >= .8 || picked) {
      const drop = picked ? 1 : T.MathUtils.smoothstep(progress, .8, .86)
      cap.position.set(-.08 + .024 * drop, .0505 - .2545 * drop, .002 + .003 * drop)
        .applyQuaternion(willow.quaternion).add(willow.position)
    }
    cap.rotation.set(willow.rotation.x, 0, -.17)
  }
  // Sit by the pillow, lift both feet clear of Nyusha, then settle
  // against the far side. Reverse the same motion to get up.
  const smooth = T.MathUtils.smoothstep
  let corner
  const twist = new T.Quaternion(), up = new T.Vector3(0, 1, 0)
  // Catch it on the palm, turn the cut edge towards the lips and finish
  // with a little nod. Use the same three bites as a walker holding it.
  function taste(t, breath) {
    const receive = smooth(t, 0, .1), lower = smooth(t, .8, 1)
    const at = t < .4 ? .28 : t < .63 ? .51 : .74
    const lift = smooth(t, at - .125, at - .018) * (1 - smooth(t, at, at + .105))
    const left = t < .28 ? 3 : t < .51 ? 2 : t < .74 ? 1 : 0
    const bite = smooth(t, at - .055, at - .02) * (1 - smooth(t, at, at + .028))
    head.rotation.x += .11 * receive * (1 - lower) + .105 * lift + .18 * sin(PI * lower)
    head.rotation.y *= 1 - lift
    head.morphTargetInfluences[0] = max(head.morphTargetInfluences[0], bite)
    if (!corner) {
      corner = foodModel(pieId)
      corner.group.rotation.y = -PI / 2
      torso.add(corner.group)
    }
    corner.group.visible = t >= .083 && left > 0
    if (left) corner.show(left)
    const angle = 1.94 * smooth(t, .105, .21)
    const reach = receive * (1 - smooth(t, .11, .21))
    wrist.set(0, -.089, .15).applyQuaternion(head.quaternion).add(head.position)
    const p = corner.group.position
    p.set(-.114 + .044 * reach, 1.095 + .062 * reach + breath - .096 * (1 - receive + lower),
      .362 + .168 * reach - .082 * (1 - receive + lower)).lerp(wrist, lift)
    p.z -= corner.lips.x * lift
    p.y -= corner.lips.y
    const palm = right(p.x - .074 * sin(angle), p.y - .033, p.z - .074 * cos(angle), PI / 2, 0, parts.open)
    palm.quaternion.premultiply(twist.setFromAxisAngle(up, angle))
  }
  const hip = new T.Vector3()
  function lieDown(t, fraction) {
    const sit = smooth(fraction, 0, .29), turn = smooth(fraction, .43, .68)
    const lift = smooth(fraction, .23, .42) * (1 - smooth(fraction, .63, .81))
    const slide = smooth(fraction, .32, .49), along = smooth(fraction, .6, .78)
    const back = smooth(fraction, .56, .86), tucked = smooth(fraction, .74, 1)
    const breathe = .006 * sin(t * 1.39) * tucked
    hip.set(.46 * along, .84 - .063 * sit ** 2 - .081 * along + breathe, -.58 * sit - .59 * slide - .05 * lift)
    torso.rotation.set(.16 * (sit - back) - .4 * lift - back * PI / 2, turn * PI / 2, 0, 'YXZ')
    torso.position.set(0, -.84, 0).applyQuaternion(torso.quaternion).add(hip)
    skirt.position.copy(hip)
    skirt.rotation.set(-1.17 * sit - (PI / 2 - 1.17) * slide - .23 * lift, turn * PI / 2, 0, 'YXZ')
    skirt.visible = shins.visible = tucked < 1
    shins.rotation.set(-PI / 2 * smooth(fraction, .24, .42) - .56 * lift, turn * PI / 2, 0, 'YXZ')
    shins.position.set(0, -.39, 0).applyQuaternion(skirt.quaternion).add(hip)
      .sub(wrist.set(0, .45, 0).applyQuaternion(shins.quaternion))
    const asleep = fraction >= .78
    eyes.visible = !asleep
    head.geometry = asleep ? parts.asleep : parts.face
    head.position.set(0, 1.368, .084 + .084 * back)
    head.rotation.set(.35 * back, -.58 * back, -.064 * back, 'YXZ')
    glasses.visible = asleep
    cover.visible = tucked > 0
    cover.scale.set(tucked, 1 + breathe, 1)
    const lap = smooth(fraction, 0, .27), hands = lap > .5 ? parts.flat : parts.closed
    const relax = .54 - .51 * lap
    right(-.114 + .035 * lap, .94 + .224 * lap - .112 * back, .213 + .108 * lap - .144 * back,
      relax, -1.81 + .34 * lap, hands)
    left(.114 - .03 * lap, .94 + .18 * lap - .135 * back, .213 + .098 * lap - .132 * back,
      relax, 1.81 - .183 * lap, hands)
  }
  function pose({ time = 0, reduced = false, stride = 0, walk = 0, turn = 0, tilt = 0, act = 'idle', progress = .5, cup = true, tap = 0, basket = false, picked = false, speaking = 0 } = {}) {
    const t = reduced ? 0 : time, pace = reduced ? 0 : walk, a = reduced ? 1 : sin(PI * progress)
    const sway = .012 * sin(stride) * pace, breath = .004 * sin(2.19 * t), work = sin(6 * t)
    for (const step of feet) step(stride, pace, act === 'sleep')
    body.position.set(0, .84 + breath + .008 * pace * sin(stride) ** 2, 0)
    const reach = act === 'stroke' ? reduced ? 1 : T.MathUtils.smoothstep(min(progress, 1 - progress), 0, .16) : 0
    const picking = act === 'gather'
    // The two sides of the handoff share a still pose in reduced motion.
    const pick = !picking ? 0 : !reduced ? progress : picked ? .5 : .49
    const bend = smooth(pick, 0, .44) * (1 - smooth(pick, .5, .76))
    const pass = smooth(pick, .5, .76) * (1 - smooth(pick, .84, 1))
    // Keep the dress in one draw until she leans forward.
    skirt.visible = !!(reach || bend || act === 'sleep')
    body.geometry = skirt.visible ? parts.bodice : parts.dress
    body.position.y -= .423 * bend
    body.rotation.set(.61 * reach + 1.284 * bend, -.07 * pace * sin(stride), 0)
    skirt.position.copy(body.position)
    body.position.z = .042 * reach + .058 * bend
    skirt.scale.y = 1 - .395 * bend
    skirt.rotation.set(-.198 * bend, body.rotation.y, 0)
    const busy = act === 'knit' || act === 'mend' || act === 'stir'
    head.position.set(sway, .528, .084).applyQuaternion(body.quaternion).add(body.position)
    head.rotation.set(.74 * reach + 1.36 * bend + .49 * pass + (1 - reach - bend - pass) * tilt + (busy ? .264 : act === 'offer' ? -.07 * a : 0),
      turn, act === 'listen' ? .18 : .021 * sin(t * 1.36), 'YXZ')
    eyes.scale.y = sin(t * 1.59 + .34 * sin(t * 2.17)) > .996 ? .1 : 1
    head.morphTargetInfluences[0] = reduced || act === 'sleep' ? 0 : max(0, min(1, speaking))
    if (corner) corner.group.visible = false
    teaspoon.visible = act === 'spoon'
    tea.visible = teaspoon.visible || act === 'offer' && cup
    tea.rotation.y = teaspoon.visible ? PI : 0
    roll.visible = act === 'offer' && !cup
    spoon.visible = act === 'stir'
    knit.visible = second.visible = act === 'knit'
    sock.visible = act === 'mend'
    needle.visible = knit.visible || sock.visible
    willow.visible = (basket || picking) && !needle.visible && act !== 'stroke'
    cap.visible = false
    if (act === 'sleep') return lieDown(t, reduced ? 1 : progress)
    torso.position.set(0, 0, 0)
    torso.rotation.set(0, 0, 0)
    shins.position.set(0, 0, 0)
    shins.rotation.set(0, 0, 0)
    shins.visible = eyes.visible = true
    head.geometry = parts.face
    cover.visible = glasses.visible = false
    if (willow.visible) forage(bend, pass, pick, pace, stride, breath, !picking && picked)
    else if (!needle.visible && act !== 'stroke') rest(1, left, walk, breath, sway)
    switch (act) {
      case 'gather':
        if (pick === 0 || pick === 1) rest(-1, right, walk, breath, sway)
        break
      case 'stroke': {
        // Rest the left hand against her thigh. The right hand follows the
        // crown of Nyusha's head, about 80 cm forward and 98 cm up.
        const phase = reduced ? 0 : progress * 12 * PI, lift = .1 * sin(reach * PI)
        const blend = (start, end) => start + (end - start) * reach
        left(blend(.114, .222), blend(.94, .78) + breath, blend(.213, .155),
          blend(.54, PI), blend(1.81, -.22), reach ? parts.open : parts.closed, 2.3 * reach, blend(.24, .48))
        right(blend(-.114, -.006), blend(.94 + breath, .993 + .001 * cos(phase)) + lift, blend(.213, .676 - .026 * sin(phase)),
          blend(.54, PI / 2), blend(-1.81, .04 * sin(phase)), reach ? parts.flat : parts.closed, PI * reach)
        break
      }
      case 'wave': {
        const wave = .4 * sin(t * 7)
        right(-.34, 1.32 + breath, .195, .15, wave, parts.open, PI)
        break
      }
      case 'taste':
        taste(reduced ? .39 : progress, breath)
        break
      case 'offer':
        if (cup) {
          right(-.17, 1.053 + .12 * a, .347 + .09 * a, PI / 2, -PI / 2)
          tea.position.set(-.083, 1.059 + .12 * a, .408 + .09 * a)
        } else {
          right(-.112, 1.013 + .047 * a, .36 + .09 * a, PI / 2, 0, parts.open)
          roll.position.set(-.112, 1.065 + .047 * a, .434 + .09 * a)
        }
        break
      case 'watch':
        byFace(-.19, -.125, .183, -.12, -.3, parts.index, PI)
        break
      case 'listen':
        byFace(-.222, -.106, .01, .16, -.064, parts.open, -1.76)
        break
      case 'point':
        right(-.177, 1.147 + .024 * a, .498, PI / 2, -PI / 2, parts.index)
        break
      case 'shush':
        wrist.set(0, -.07, .174).applyQuaternion(head.quaternion).add(head.position)
        right(wrist.x - .042, wrist.y - .14, wrist.z + .028, -.27, 0, parts.index, PI)
        break
      case 'spoon': {
        const touch = reduced ? 0 : tap, radius = .014 * (1 - touch)
        const x = .04, y = 1.057 + breath, z = .354
        const u = x + radius * sin(5 * t) - .029 * touch, v = z + radius * cos(5 * t)
        head.rotation.x += .24
        left(x + .087, y - .006, z - .061, PI / 2, PI / 2)
        tea.position.set(x, y, z)
        right(u - .036, y + .135, v - .062, PI / 2, -PI / 2)
        teaspoon.position.set(u, y + .136, v)
        break
      }
      case 'stir': {
        const x = -.127 + .04 * sin(4 * t), z = .412 + .04 * cos(4 * t)
        right(x, 1.142, z, PI / 2, -PI / 2)
        spoon.position.set(x + .033, 1.142, z + .054)
        break
      }
      case 'knit':
      case 'mend': {
        const lift = .017 * work
        left(.091, 1.039 - lift, .308, PI / 2, PI / 2)
        right(-.103, 1.045 + lift, .318, PI / 2, -PI / 2)
        needle.position.set(-.069, 1.048 + lift, .376)
        needle.rotation.z = .22 * work
        second.position.set(.055, 1.042 - lift, .367)
        knit.position.set(0, 1.09, .372)
        sock.position.set(.034, 1.057 - lift, .363)
        break
      }
      default: rest(-1, right, walk, breath, sway)
    }
  }
  pose()
  return { root, pose }
}
