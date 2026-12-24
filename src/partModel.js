import * as T from 'three'
import { merge, part, plain, solid, speckle } from './foodParts.js'

// Parts of old radios and televisions, in metres. Each is built the way the hand holds it, round
// the origin. `rest` lays it down, and `hold` says how the hand takes it.
const { cos, sin, PI } = Math
const tin = 0xb7babb, silver = 0xcdd0d0, dark = 0x2b2c2d, copper = 0xc06a35, board = 0xb0803f, lead = 0xa8aaa6
const box = (x, y, z, w, h, d, color, turn = 0) => part(new T.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), color)
// A cylinder from one point to another.
function rod(from, to, r, color, sides = 7, wide = r) {
  const a = new T.Vector3(...from), way = new T.Vector3(...to).sub(a), long = way.length()
  return part(new T.CylinderGeometry(wide, r, long, sides).translate(0, long / 2, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), way.normalize())).translate(...from), color)
}
const bent = (points, r, color, n = 10) => part(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), n, r, 5), color)
// A resistor along x, with a coloured ring or two and its wires.
function resistor(x, y, z, turn, body, ring, long = .013) {
  const lie = g => g.rotateZ(turn).translate(x, y, z)
  return [
    lie(part(new T.CylinderGeometry(.0024, .0024, long, 8).rotateZ(PI / 2), (a) => Math.abs(a - .003) < .0012 || Math.abs(a + .0025) < .0008 ? ring : body)),
    lie(part(new T.CylinderGeometry(.0005, .0005, long + .012, 4).rotateZ(PI / 2), lead)),
  ]
}

const shapes = {
  // The parts face the player, and the copper is on the other side.
  plata: () => merge([
    part(new T.BoxGeometry(.15, .1, .0022, 10, 7, 1), speckle(board, 0x96682f, .4)),
    ...[-.036, -.022, -.008, .009, .024, .037].map((y, i) => box(.012 * sin(i * 2.4), y, -.0014, .1 - .012 * (i % 3), .004, .0008, copper)),
    ...[-.05, -.02, .018, .051].map((x, i) => box(x, .008 * cos(i * 3), -.0015, .0036, .062, .0008, copper)),
    ...resistor(-.052, .032, .0038, 0, 0x3f7a4a, 0xe8dcae), ...resistor(-.052, .022, .0038, 0, 0x7f2f24, 0xf0e2b0), ...resistor(-.031, .03, .0038, PI / 2, 0x3f7a4a, 0xd05a35), ...resistor(.01, -.034, .0038, 0, 0x7f2f24, 0xe8dcae),
    ...resistor(.034, -.034, .0038, 0, 0x3f7a4a, 0xd9b04a), ...resistor(-.06, -.02, .0038, PI / 2, 0x7f2f24, 0xe8dcae),
    // Electrolytic capacitors, screened coils, transistors and a chip.
    rod([-.036, -.012, .001], [-.036, -.012, .026], .0085, 0x3d74a8, 14), rod([-.036, -.012, .026], [-.036, -.012, .0268], .0074, silver, 14),
    rod([-.012, -.028, .001], [-.012, -.028, .018], .006, 0x2f5f94, 12), rod([.004, .034, .0045], [.03, .034, .0045], .0055, silver, 12),
    box(.052, .026, .009, .014, .014, .017, silver), box(.052, .006, .009, .014, .014, .017, silver), box(.052, .026, .0178, .006, .006, .001, 0x7a4b2c), box(.052, .006, .0178, .006, .006, .001, 0xb03c2c),
    rod([-.006, .008, .002], [-.006, .008, .011], .0042, tin, 10), rod([.014, .012, .002], [.014, .012, .011], .0042, 0x4a4d4c, 10), rod([-.021, .013, .002], [-.021, .013, .011], .0042, tin, 10),
    box(.02, -.012, .0035, .02, .0072, .0045, dark), box(.058, -.022, .004, .01, .02, .006, 0xa5563a),
    // Torn wires hang from the corner.
    bent([[-.068, -.044, .002], [-.078, -.056, .01], [-.07, -.074, .004], [-.082, -.09, .008]], .0011, 0xc23a2c), bent([[-.062, -.044, .002], [-.06, -.062, .012], [-.066, -.082, .002]], .0011, 0x3f74b5),
  ]),
  lampa: () => merge([
    // Inside the glass a grey anode between two mica plates, and the silver mirror at the top.
    solid([[-.03, 0], [-.03, .0116], [-.027, .0125], [.03, .0125], [.037, .0095], [.041, .0035], [.046, .0012], [.047, 0]], (x, y) => y > .029 ? 0xc8cfd2 : y < -.0275 ? 0xb5bcb8 : 0x71807e, 16),
    ...[0, 1, 2, 3, 4, 5].map(i => box(.0126 * cos(i * PI / 3), 0, .0126 * sin(i * PI / 3), .0014, .044, .0014, i % 2 ? 0xaebab8 : 0x566361)),
    part(new T.CylinderGeometry(.01268, .01268, .0014, 16).translate(0, .024, 0), 0xe6dfc9), part(new T.CylinderGeometry(.01268, .01268, .0014, 16).translate(0, -.022, 0), 0xe6dfc9),
    ...Array.from({ length: 9 }, (_, i) => rod([.0075 * cos(i * .628), -.03, .0075 * sin(i * .628)], [.0075 * cos(i * .628), -.038, .0075 * sin(i * .628)], .0006, silver, 4)),
  ]),
  kondensator: () => merge([
    solid([[-.036, 0], [-.036, .016], [-.034, .0172], [-.029, .0172], [-.0275, .0158], [-.026, .0172], [.034, .0172], [.036, .016], [.036, .0145], [.0345, .0138], [.0345, 0]], (x, y, z) =>
      y > .0344 ? 0x2d2f31 : y < -.03 ? 0xd2d5d4 : x > .012 && Math.abs(z) < .009 ? 0xe6e9e8 : 0x3c70a4, 20),
    ...[-1, 1].map(s => box(.006 * s, .04, 0, .0012, .011, .004, silver)), ...[-.012, 0, .012].map(y => box(.0172, y, 0, .0006, .0022, .011, 0x27323c)),
  ]),
  // A bunch held by the wires.
  rezistory: () => merge(Array.from({ length: 9 }, (_, i) => {
    const a = i * 2.4, out = .018 * Math.sqrt(i / 9), at = t => [out * t * cos(a) * 1.5, .055 * t - .03, out * t * sin(a) * 1.5]
    const [body, ring] = [[0x3f7a4a, 0xe8dcae], [0x7f2f24, 0xf0e2b0], [0x4f8a58, 0xd05a35]][i % 3]
    return [rod(at(-.25), at(1.5), .0006, lead, 4), rod(at(.82), at(1.14 + .06 * (i % 2)), .0036, body, 9), rod(at(.9), at(.95), .0039, ring, 9), rod(at(1.02), at(1.05), .0039, ring, 9)]
  }).flat()),
  // A big one from the last stage of an amplifier: a flange with two holes and three legs.
  tranzistor: () => merge([
    part(new T.CylinderGeometry(.0165, .0165, .0022, 22).rotateX(PI / 2), tin), box(0, .0145, 0, .013, .013, .0022, tin), box(0, -.0145, 0, .013, .013, .0022, tin),
    ...[-1, 1].map(s => part(new T.CylinderGeometry(.0026, .0026, .0026, 10).rotateX(PI / 2).translate(0, .0168 * s, 0), dark)),
    part(new T.CylinderGeometry(.0112, .0122, .0085, 22).rotateX(PI / 2).translate(0, 0, .005), (x, y, z) => z > .0088 ? 0xc9cccc : 0x8d9190), box(0, .0015, .0094, .011, .0018, .0003, 0x50565a), box(-.001, -.0025, .0094, .007, .0014, .0003, 0x50565a),
    ...[[-.004, 0], [.004, .003], [.004, -.004]].map(([x, y], i) => bent([[x, y, -.001], [x * 1.2, y, -.012], [x * 1.9, y - .004 * i, -.022]], .0009, i ? 0xc23a2c : silver, 6)),
  ]),
  transformator: () => merge([
    // Thin plates of steel round a coil in waxed paper.
    ...Array.from({ length: 7 }, (_, i) => box(0, 0, -.0135 + .0045 * i, .056, .047, .0036, i % 2 ? 0x5d5148 : 0x6f625a)),
    box(0, 0, 0, .03, .031, .046, 0xc79d5c), box(0, 0, .0233, .03, .008, .0006, 0x9c3a2a), box(0, 0, 0, .0306, .0035, .0464, copper), box(0, .0118, 0, .0306, .0035, .0464, 0xa8803f),
    ...[-1, 1].map(s => box(.0225 * s, -.0252, 0, .015, .0025, .04, tin)),
    ...[[-.01, 0xc23a2c], [-.003, 0xe3c33c], [.004, 0x3f74b5], [.011, 0x3b7f4c]].map(([x, color], i) => bent([[x, .012, .023], [x * 1.4, .022, .032], [x * 2, .03 + .004 * i, .026]], .001, color, 7)),
  ]),
  dinamik: () => merge([
    // The basket, the paper cone with its cap, the magnet and two terminals.
    part(new T.LatheGeometry([[.0495, 0], [.0495, .003], [.044, .003], [.041, .0005], [.018, -.013], [.0125, -.016], [.011, -.0125], [.0055, -.009], [0, -.0078]].map(([r, y]) => new T.Vector2(r, y)), 26).rotateX(PI / 2),
      (x, y, z) => Math.hypot(x, y) > .0435 ? 0x8f9291 : Math.hypot(x, y) > .038 ? 0x3a3733 : Math.hypot(x, y) < .012 ? 0x3b3a37 : 0x4b4741),
    ...Array.from({ length: 4 }, (_, i) => rod([.045 * cos(i * PI / 2 + .78), .045 * sin(i * PI / 2 + .78), -.001], [.02 * cos(i * PI / 2 + .78), .02 * sin(i * PI / 2 + .78), -.021], .0036, 0x8f9291, 5)),
    rod([0, 0, -.017], [0, 0, -.036], .0215, 0x55524e, 18), rod([0, 0, -.036], [0, 0, -.038], .0195, tin, 18), box(.031, -.022, -.015, .012, .008, .002, 0xa5742f, .6),
    bent([[.031, -.022, -.013], [.05, -.04, -.012], [.046, -.066, -.004], [.056, -.08, -.01]], .0011, 0xc23a2c), bent([[.028, -.025, -.013], [.04, -.05, -.02], [.034, -.074, -.012]], .0011, 0x3a3b3c),
  ]),
  katushka: () => merge([
    ...[[.041, .0052, 0, 0], [.0425, .0046, .0052, .4], [.0412, .0046, -.005, .9], [.0372, .0042, .0008, 1.3]].map(([r, w, z, a], i) =>
      part(new T.TorusGeometry(r, w, 7, 30).rotateZ(a).rotateX(.03 * i).translate(0, 0, z), (x, y, q) => sin(q * 5200 + 9 * Math.hypot(x, y) * 400) > 0 ? copper : 0x9c4e24)),
    // Tied round in two places with its own end.
    ...[.5, 3.4].map(a => part(new T.TorusGeometry(.0098, .0016, 5, 12).rotateX(PI / 2).rotateZ(a).translate(.0408 * cos(a), .0408 * sin(a), 0), 0xd58248)),
    bent([[.036, .02, .006], [.055, .038, .012], [.066, .034, .004], [.074, .047, .008]], .0011, copper),
  ]),
  ferrit: () => merge([
    part(new T.CylinderGeometry(.0045, .0045, .14, 12), speckle(0x3a3a3d, 0x4c4c50, .5)),
    rod([0, .018, 0], [0, .052, 0], .0062, 0xe9dcc0, 12), rod([0, .021, 0], [0, .047, 0], .0068, copper, 12), rod([0, -.05, 0], [0, -.03, 0], .0062, 0xe9dcc0, 12), rod([0, -.047, 0], [0, -.034, 0], .0067, 0x8f4a28, 12),
    bent([[.006, .022, 0], [.018, .012, .006], [.022, -.006, 0]], .0008, 0xb9c06a), bent([[.006, -.034, 0], [.02, -.03, .004], [.026, -.044, 0]], .0008, copper),
  ]),
}
// How far it is tipped to lie down.
const rest = {
  plata: .1 - PI / 2, lampa: PI / 2, kondensator: PI / 2, rezistory: PI / 2, tranzistor: .35 - PI / 2, transformator: 0, dinamik: -PI / 2, katushka: -PI / 2, ferrit: PI / 2,
}
// How the hand takes it: by its edge, so far to the left, or in the fist, so thick and so far up.
const hold = {
  plata: ['edge', -.043], lampa: ['wrap', .0145, .031], kondensator: ['wrap', .0185, .027], rezistory: ['wrap', .008, .012], tranzistor: ['edge', -.004],
  transformator: ['edge', -.002], dinamik: ['edge', -.016], katushka: ['edge', -.013], ferrit: ['wrap', .0082, .034],
}

const made = new Map()
const shape = id => {
  if (!made.has(id)) made.set(id, shapes[id]())
  return made.get(id)
}
export function partGeometry(id) {
  if (!made.has(id + ' lying')) {
    const g = shape(id).clone().rotateX(rest[id])
    g.computeBoundingBox()
    g.translate(0, -g.boundingBox.min.y, 0)
    made.set(id + ' lying', g)
  }
  return made.get(id + ' lying')
}
export function partModel(id) {
  const group = new T.Group(), mesh = new T.Mesh(shape(id), plain()), [kind, at, up = 0] = hold[id]
  if (kind === 'edge') mesh.position.x = at
  else mesh.position.y = up
  group.add(mesh)
  return { group, hold: kind === 'edge' ? [kind] : [kind, at], lips: new T.Vector3(0, .05, 0), show() {} }
}

// A wooden television from the seventies. The back is gone, and so are most of its valves.
export function oldSetParts() {
  const w = .64, h = .47, d = .36, foot = .03, wood = speckle(0x7a4a26, 0x5c351a, .45), pale = 0x9a7a52, mid = foot + h / 2
  const valve = (x, z, r, tall) => [rod([x, foot + .075, z], [x, foot + .075 + tall, z], r, 0x7f8f8d, 9), rod([x, foot + .075 + tall, z], [x, foot + .08 + tall, z], r * .6, 0xc8cfd2, 7), rod([x, foot + .07, z], [x, foot + .077, z], r * 1.15, dark, 9)]
  return merge([
    box(0, foot + .008, 0, w, .016, d, wood), box(0, foot + h - .008, 0, w, .016, d, wood), ...[-1, 1].map(s => box(s * (w / 2 - .008), mid, 0, .016, h - .03, d, wood)),
    ...[-1, 1].flatMap(s => [-1, 1].map(t => rod([s * .26, 0, t * .13], [s * .26, foot, t * .13], .014, dark, 8))),
    // The front, seen from behind as bare plywood. The tube is still in it.
    box(0, mid, -d / 2 + .012, w - .03, h - .03, .012, (x, y, z) => z < -d / 2 + .01 ? 0x3a2413 : pale), box(-.075, mid + .01, -d / 2 + .003, .43, .35, .012, 0xb59a5e), box(.232, mid + .02, -d / 2 + .003, .13, .3, .008, 0xc0aa78),
    part(new T.SphereGeometry(1, 20, 8, 0, 2 * PI, 0, PI / 2).scale(.2, .022, .16).rotateX(-PI / 2).translate(-.075, mid + .01, -d / 2 - .002), 0x4a5552),
    ...[.1, .02].map(y => rod([.232, mid + y, -d / 2 + .002], [.232, mid + y, -d / 2 - .02], .021, 0x2f2a26, 14)), ...Array.from({ length: 6 }, (_, i) => box(.232, mid - .045 - .014 * i, -d / 2 - .002, .1, .005, .004, 0x5b4a30)),
    part(new T.CylinderGeometry(.03, .17, .15, 16, 1).rotateX(PI / 2).translate(-.075, mid + .01, -d / 2 + .1), 0x34393a), rod([-.075, mid + .01, .0], [-.075, mid + .01, .15], .017, 0x8fa09d, 12), rod([-.075, mid + .01, -.01], [-.075, mid + .01, .035], .034, copper, 14),
    // The chassis along the floor with what is left on it.
    box(.02, foot + .045, .06, .54, .055, .17, 0xa9aba6), box(.23, foot + .125, .05, .075, .1, .08, 0x5d5148), box(.23, foot + .125, .05, .05, .07, .1, 0xc79d5c),
    ...valve(-.2, .1, .012, .06), ...valve(-.13, .06, .011, .05), ...valve(.09, .1, .014, .075), rod([.15, foot + .07, .11], [.15, foot + .14, .11], .018, silver, 14), rod([-.24, foot + .07, .04], [-.24, foot + .13, .04], .016, 0x3c70a4, 14),
    ...[-.06, .0, .045].map(x => rod([x, foot + .068, .1], [x, foot + .08, .1], .013, dark, 9)),
    box(.13, mid + .1, .02, .2, .15, .004, speckle(board, 0x96682f, .4)), ...Array.from({ length: 11 }, (_, i) => box(.05 + .016 * i, mid + .1 + .05 * sin(i * 2.3), .026, .011, .005, .006, [0x3f7a4a, 0x7f2f24, silver, 0x3c70a4][i % 4], i % 3 ? 0 : PI / 2)),
    bent([[.12, foot + .08, .12], [.06, foot + .2, .19], [-.05, foot + .12, .21], [-.1, foot + .02, .24], [-.18, .006, .3]], .003, 0xc23a2c, 14), bent([[.2, mid + .04, .03], [.22, mid - .06, .16], [.14, foot + .1, .2], [.12, .01, .27]], .003, 0x3f74b5, 14),
    bent([[-.07, mid + .01, .15], [-.02, mid - .08, .17], [.02, foot + .08, .12]], .0026, 0xe3c33c, 10),
  ])
}

// A torn cardboard box with whatever nobody could mend any more.
export function junkBoxParts() {
  const w = .46, h = .27, d = .34, card = speckle(0xb08a58, 0x9a7646, .35), inside = 0x86683f, tape = 0xcbb98c
  const wall = (x, z, a, lean) => part(new T.BoxGeometry(a ? d : w, .15, .005).rotateX(lean).translate(0, h + .068 * cos(lean), .068 * sin(lean)).rotateY(a).translate(x, 0, z), card)
  const small = (id, x, y, z, turn, tip) => partGeometry(id).clone().rotateX(tip).rotateY(turn).translate(x, y, z)
  return merge([
    ...[-1, 1].flatMap(s => [box(0, h / 2, s * d / 2, w, h, .005, card), box(s * w / 2, h / 2, 0, .005, h, d, card)]), box(0, .06, 0, w - .01, .11, d - .01, inside),
    // The flaps hang open, one of them torn.
    wall(0, d / 2, 0, 2.2), wall(0, -d / 2, PI, 1.75), wall(w / 2, 0, PI / 2, 2.5), box(-w / 2 - .012, h - .03, .07, .005, .1, .15, card, .3), box(0, h / 2, d / 2 + .003, .05, h, .001, tape),
    small('plata', -.11, .13, .02, .4, -1.15), small('plata', .08, .1, -.08, 2.2, -1.3), small('transformator', .13, .115, .08, .8, .3), small('dinamik', -.02, .12, .1, 1.1, -.7), small('katushka', -.12, .12, -.09, .2, .5), small('kondensator', .02, .13, -.01, 2, .5),
    bent([[-.1, .2, .1], [-.16, .29, .15], [-.25, .25, .19], [-.29, .1, .21], [-.34, .006, .24]], .003, 0xc23a2c, 14), bent([[.1, .2, .1], [.14, .3, .16], [.16, .2, .22], [.2, .006, .27]], .003, 0x2b2c2d, 12), bent([[.02, .2, .02], [.09, .3, .03], [.18, .26, -.03]], .0026, 0xe3c33c, 10),
  ])
}
