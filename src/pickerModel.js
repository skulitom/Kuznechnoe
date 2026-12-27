import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { mushroomGeometry } from './mushroomModel.js'

const { PI, sin, cos, max, sqrt } = Math
const dark = 0x25252a, boot = 0x334344, coat = 0x3f695e, shadow = 0x27493e, pocket = 0x537865
const leather = 0x78442e, brass = 0xd99a43, red = 0xc34a21, scarf = 0xde872c, yellow = 0xffca59
const skin = 0xeeb18a, blush = 0xdc8569, hair = 0xb7b6a7, silver = 0xe6dfc6, cream = 0xffefd1
const sides = [-1, 1], up = new T.Vector3(0, 1, 0)
const point = p => new T.Vector3(...p)
const direction = (a, b) => new T.Quaternion().setFromUnitVectors(a, b.normalize())

// One batch per joint. All the small fittings move with the cloth.
export function pieces() {
  const list = []
  function add(g, color) {
    g.deleteAttribute('uv')
    const tint = new T.Color(color), values = new Float32Array(3 * g.attributes.position.count)
    for (let i = 0; i < values.length; i += 3) tint.toArray(values, i)
    g.setAttribute('color', new T.BufferAttribute(values, 3))
    list.push(g)
    return g
  }
  const oval = (color, x, y, z, a, b, c, angle = 0, n = 10) =>
    add(new T.SphereGeometry(1, n, n * .65).scale(a, b, c).rotateZ(angle).translate(x, y, z), color)
  const slab = (color, x, y, z, w, h, d, tilt = 0) =>
    add(new T.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), color)
  const ring = (color, x, y, z, r, thick, tilt = 0, depth = 1) =>
    add(new T.TorusGeometry(r, thick, 5, 20).rotateX(tilt).scale(1, 1, depth).translate(x, y, z), color)
  const turn = (color, x, y, z, profile, depth = 1, n = 16) =>
    add(new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), n).scale(1, 1, depth).translate(x, y, z), color)
  const rod = (color, start, end, bottom, top = bottom, n = 8) => {
    const a = point(start), b = point(end), d = b.clone().sub(a)
    return add(new T.CylinderGeometry(top, bottom, d.length(), n).applyQuaternion(direction(up, d)).translate(...a.lerp(b, .5)), color)
  }
  const wire = (color, r, ...points) =>
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(point)), points.length * 3, r, 5), color)
  const mushroom = (kind, x, y, z, size, lean) =>
    list.push(mushroomGeometry(kind, true).clone().scale(size, size, size).rotateZ(lean).translate(x, y, z))
  return { add, oval, slab, ring, turn, rod, wire, mushroom, finish: () => mergeGeometries(list) }
}

function boots() {
  const { oval, rod, ring, finish } = pieces()
  for (const s of sides) {
    const x = s * .159, z = s * .068
    oval(dark, x + s * .018, .035, z + .049, .092, .035, .158)
    oval(boot, x + s * .018, .08, z + .049, .092, .076, .155)
    rod(boot, [x, .07, z], [x, .349, z + .045], .077, .09, 12)
    ring(dark, x, .341, z + .043, .087, .012, PI / 2)
    ring(0x97a58a, x, .314, z + .039, .086, .005, PI / 2)
    rod(0x4a535a, [x, .33, z + .042], [s * .12, .8, -.03], .081, .102, 12)
    oval(0x535d63, x, .42, z + .035, .095, .117, .099)
    oval(0x344349, x, .422, z + .118, .074, .086, .03, s * .11)
  }
  return finish()
}

function fieldCoat() {
  const { turn, oval, rod, wire, slab, ring, mushroom, finish } = pieces()
  turn(coat, 0, 0, 0, [[0, -.124], [.224, -.117], [.245, -.071], [.246, .085], [.229, .294], [.264, .471], [.219, .531], [.112, .562], [0, .55]], .75, 22)
  ring(shadow, 0, -.08, 0, .239, .012, PI / 2, .75)
  wire(shadow, .012, [0, -.08, .184], [0, .08, .185], [0, .29, .174], [0, .49, .19])
  for (const y of [.015, .11, .207, .31, .412]) oval(brass, 0, y, .194, .012, .012, .007)
  for (const s of sides) {
    const x = s * .13
    oval(pocket, x, .071, .142, .091, .116, .045)
    slab(shadow, x, .125, .177, .133, .045, .016, s * .04)
    oval(brass, x, .118, .188, .012, .012, .008)
    wire(leather, .022, [x, .158, .134], [x, .42, .17], [s * .174, .536, .082], [s * .163, .54, -.088], [x, .406, -.193])
    slab(brass, x, .433, .17, .058, .043, .016)
    slab(leather, x, .435, .181, .034, .021, .011)
  }
  // A brass meter suspended from the braces, and a pencil behind its strap.
  rod(dark, [-.129, .317, .151], [-.129, .317, .209], .085, .08, 20)
  rod(cream, [-.129, .317, .208], [-.129, .317, .212], .075, .075, 20)
  ring(brass, -.129, .317, .211, .077, .008)
  for (let i = -4; i <= 4; i++) {
    const a = i * .37
    slab(dark, -.129 - .058 * sin(a), .317 + .058 * cos(a), .214, .005, .013, .002, a)
  }
  rod(red, [-.129, .298, .217], [-.097, .348, .217], .006, .002)
  oval(dark, -.129, .298, .217, .01, .01, .006)
  wire(dark, .008, [-.139, .248, .19], [-.07, .17, .205], [.077, .218, .217], [.136, .299, .19])
  rod(yellow, [.113, .24, .19], [.173, .403, .193], .011)
  rod(cream, [.173, .403, .193], [.179, .423, .193], .011, .001)
  slab(pocket, .128, .275, .199, .084, .091, .025)
  // Basket, woven round upright stakes. The horn pokes out over one shoulder.
  turn(0x9d6634, 0, 0, -.268, [[0, .02], [.18, .02], [.231, .48], [0, .48]], .58)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    rod(0xe6b564, [.18 * sin(a), .03, -.268 + .106 * cos(a)], [.232 * sin(a), .49, -.268 + .135 * cos(a)], .009)
  }
  for (let j = 0; j < 11; j++) ring(j % 2 ? 0xbb884a : 0xd59f51, 0, .045 + j * .044, -.268, .183 + j * .005, j === 10 ? .018 : .011, PI / 2, .59)
  mushroom('bely', -.15, .45, -.25, 1.05, .35)
  mushroom('osinovik', .123, .44, -.25, 1.27, -.26)
  mushroom('lisichka', .02, .485, -.316, 1.26, .25)
  mushroom('syroezhka', .015, .475, -.21, 1, -.23)
  wire(brass, .022, [-.087, .44, -.31], [-.087, .641, -.305], [-.23, .72, -.23], [-.32, .728, -.129])
  rod(brass, [-.32, .728, -.134], [-.32, .728, -.038], .024, .085, 16)
  rod(0x614127, [-.32, .728, -.039], [-.32, .728, -.036], .075, .075, 16)
  ring(yellow, -.32, .728, -.037, .082, .006)
  // Knotted wool scarf.
  oval(scarf, 0, .565, .034, .191, .076, .19)
  oval(yellow, 0, .59, .031, .18, .055, .181)
  oval(scarf, .05, .495, .21, .057, .127, .034, .24)
  for (const y of [.417, .442]) slab(red, .067, y, .239, .094, .011, .009, .23)
  return finish()
}

// The lower lip carries the beard down. Lift the roots of the moustache
// slightly while its curled tips stay in place.
function whiskers(open) {
  const { oval, finish } = pieces()
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      oval(i === 1 ? silver : hair, s * (.065 + i * .019), .045 + i * .005 + .002 * open, .166 - i * .014,
        .078, .033, .036, s * (i * .32 - .43 - .03 * open), 14)
  }
  const lip = oval(0x834331, 0, .022 - .005 * open, .143, .04 - .006 * open, .006 + .01 * open, .023, 0, 16)
  const { position, color } = lip.attributes
  const inside = new T.Color(0x44232a)
  for (let i = 0; i < position.count; i++) {
    position.setY(i, position.getY(i) + 2 * position.getX(i) ** 2)
    if (position.getZ(i) > .161) inside.toArray(color.array, 3 * i)
  }
  oval(silver, 0, -.008 - .011 * open, .123 - .003 * open, .054, .038, .034)
  return finish()
}

function face() {
  const { oval, rod, wire, ring, turn, finish } = pieces()
  oval(hair, 0, .132, -.025, .167, .165, .156, 0, 18)
  oval(skin, 0, .125, .021, .155, .165, .149, 0, 22)
  for (const s of sides) {
    oval(skin, s * .159, .127, .025, .03, .052, .029)
    oval(blush, s * .17, .125, .05, .014, .028, .01)
    oval(hair, s * .143, .074, .075, .029, .068, .031, -.23 * s)
    oval(blush, s * .089, .097, .132, .043, .022, .013)
    rod(leather, [s * .12, .143, .174], [s * .163, .162, .023], .006)
    ring(dark, s * .064, .142, .172, .052, .0065)
    oval(silver, s * .066, .201, .139, .055, .017, .025, s * .24)
    oval(hair, s * .075, .206, .124, .063, .015, .022, s * .33)
    rod(silver, [s * .11, .051, .145], [s * .206, .115, .121], .032, .002)
  }
  wire(dark, .006, [-.016, .155, .175], [0, .162, .18], [.016, .155, .175])
  oval(0xe99775, 0, .098, .183, .05, .043, .053, 0, 16)
  // A sloping woollen cap, turned up round the ears.
  turn(0xa94424, 0, .21, -.013, [[.132, 0], [.188, .014], [.202, .055], [.18, .097], [.109, .126], [0, .137]], .97, 22)
  ring(0x753520, 0, .226, -.013, .169, .018, PI / 2)
  oval(red, 0, .236, .14, .181, .021, .112, -.046, 18)
  oval(0xb74825, -.039, .298, -.018, .166, .061, .168, .097, 18)
  oval(leather, -.041, .361, -.02, .026, .015, .026)
  const stitch = (x, y, r) => [x, y, .97 * sqrt(r * r - x * x) - .013]
  for (const s of sides) wire(0x85351e, .004, [-.04, .356, -.018], stitch(s * .074, .336, .109),
    stitch(s * .12, .307, .18), stitch(s * .136, .265, .201), stitch(s * .13, .243, .194))
  for (let i = -3; i <= 3; i++) {
    const x = .071 + i * .011
    rod(yellow, stitch(x, .251, .196), stitch(x + .006, .268, .2), .0027, .0027, 5)
  }
  const still = finish(), head = mergeGeometries([still, whiskers(0)])
  const open = head.attributes.position.clone()
  open.array.set(whiskers(1).attributes.position.array, still.attributes.position.array.length)
  head.morphAttributes.position = [open]
  return head
}

function eyes() {
  const { oval, finish } = pieces()
  for (const s of sides) {
    oval(dark, s * .061, 0, .163, .014, .022, .013)
    oval(0xfff6de, s * .061 - .003, .007, .174, .0046, .005, .003)
  }
  return finish()
}

function sleeve(lower) {
  const { turn, ring, finish } = pieces()
  if (lower) {
    turn(coat, 0, 0, 0, [[0, -.288], [.065, -.285], [.078, -.2], [.082, -.05], [.077, .005], [.055, .047], [0, .068]], 1, 12)
    turn(shadow, 0, 0, 0, [[.059, -.292], [.069, -.289], [.072, -.24], [.072, -.232]], 1, 12)
    ring(0x6a8a6b, 0, -.246, 0, .071, .005, PI / 2)
  } else turn(coat, 0, 0, 0, [[0, -.353], [.06, -.336], [.081, -.3], [.093, -.041], [.093, 0], [.073, .055], [.045, .08], [0, .088]], 1, 12)
  return finish()
}

function glove(sample) {
  const { oval, rod, mushroom, finish } = pieces()
  oval(leather, 0, 0, 0, .055, .063, .066)
  if (sample) {
    oval(leather, -.033, -.013, .033, .05, .039, .043)
    oval(0x9a583a, -.043, .018, -.009, .032, .024, .059, -.24)
    mushroom('osinovik', -.021, -.065, .018, 1.23, .25)
  } else {
    oval(leather, .017, -.015, .044, .042, .049, .047)
    oval(0x9a583a, .042, .025, .024, .024, .025, .042, .29)
    rod(leather, [0, .039, .013], [0, .036, .143], .026, .018)
    oval(leather, 0, .036, .143, .018, .018, .018)
  }
  return finish()
}

let parts
export function pickerModel() {
  parts ??= {
    legs: boots(), coat: fieldCoat(), head: face(), eyes: eyes(), arm: sleeve(false), fore: sleeve(true),
    left: glove(true), right: glove(false), cloth: new T.MeshLambertMaterial({ vertexColors: true, userData: { late: true } }),
  }
  const group = new T.Group()
  function joint(parent, shape, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(shape, parts.cloth)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.position.set(x, y, z)
    parent.add(mesh)
    return mesh
  }
  joint(group, parts.legs)
  const body = joint(group, parts.coat, 0, .807), head = joint(body, parts.head, 0, .609, .065), gaze = joint(head, parts.eyes, 0, .145)
  // Two equal segments. Bend the elbow away from the ribcage as the hand
  // approaches the face. Hand and wrist follow the same target.
  function arm(sign) {
    const shoulder = joint(body, parts.arm, sign * .219, .478, .014), fore = joint(body, parts.fore)
    const hand = joint(body, sign > 0 ? parts.left : parts.right)
    const down = new T.Vector3(0, -1, 0), axis = new T.Vector3(), bend = new T.Vector3()
    return (x, y, z, pitch, roll) => {
      hand.position.set(x, y, z)
      hand.rotation.set(pitch, 0, roll)
      const start = shoulder.position, end = hand.position
      axis.subVectors(end, start)
      const reach = axis.lengthSq() / 4
      axis.normalize()
      bend.set(sign * .65, -1, -.16)
      bend.addScaledVector(axis, -bend.dot(axis)).normalize()
      fore.position.lerpVectors(start, end, .5).addScaledVector(bend, sqrt(max(0, .3 ** 2 - reach)))
      shoulder.quaternion.setFromUnitVectors(down, axis.subVectors(fore.position, start).normalize())
      fore.quaternion.setFromUnitVectors(down, axis.subVectors(end, fore.position).normalize())
    }
  }
  const listen = arm(1), indicate = arm(-1)
  function pose(seconds, interest = 0, point = 0, receiving = false, speaking = 0) {
    const idle = 1 - max(interest, point), breath = sin(seconds * 2.1)
    const lift = idle * (receiving ? 1 : T.MathUtils.smoothstep(sin(seconds * 1.13), -.58, .4))
    body.rotation.x = .21 + .09 * interest + .013 * breath
    head.rotation.set(-body.rotation.x + idle * (.39 - .32 * lift) - .072 * interest, .31 * (idle - lift), -.19 * lift + .04 * interest)
    head.morphTargetInfluences[0] = T.MathUtils.clamp(speaking, 0, 1)
    gaze.scale.y = (1 + .2 * interest) * (sin(seconds * 1.57 + .23 * sin(seconds * 2.8)) > .998 ? .1 : 1)
    listen(.207 + .096 * lift, .415 + .191 * lift + .007 * breath, .407 - .282 * lift, -.17, .06 * lift)
    indicate(-.286 + .066 * point, .031 + .557 * point, .22 + .373 * point, 1.06 * (1 - point) - body.rotation.x, .14 * (1 - point))
  }
  group.userData.pose = pose
  pose(0)
  return group
}
