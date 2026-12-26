import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { digits, makeReady, posedJoints } from './handShape.js'

const { sin, cos, PI, min, max, sqrt } = Math
const sides = [-1, 1], down = new T.Vector3(0, -1, 0)
const rose = 0xa33e36, wine = 0x702e36, linen = 0xffe8b9, milk = 0xfff4dd, honey = 0xeaa547, pine = 0x295c5d, leaf = 0x528471
const skin = 0xf3b38b, shade = 0xd88063, berry = 0xbd4931, hair = 0xc7bcb1, white = 0xede8d9, grey = 0x9c908a, ink = 0x43252a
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
  const ring = (tint, x, y, z, r, width, flat = true) =>
    paint(new T.TorusGeometry(r, width, 5, 20).rotateX(flat ? PI / 2 : 0).translate(x, y, z), tint)
  return { oval, tube, rod, turn, ring, add: g => list.push(g), finish: () => mergeGeometries(list) }
}

function face() {
  const { oval, tube, rod, ring, finish } = piece()
  oval(hair, 0, .043, -.023, .163, .157, .158, 0, 22)
  oval(skin, 0, 0, .021, .15, .157, .142, 0, 24)
  oval(skin, 0, -.065, .045, .128, .092, .105, 0, 20)
  // A bun, a tortoiseshell pin, and a pair of curls tucked behind the ears.
  oval(grey, 0, .135, -.126, .095, .075, .089)
  oval(white, 0, .149, -.132, .092, .072, .084, 0, 16)
  rod(ink, [-.097, .084, -.146], [.092, .207, -.134], .002, .007)
  oval(pine, .097, .21, -.134, .016)
  for (const s of sides) {
    oval(hair, .068 * s, .121, .04, .104, .072, .107, -.48 * s, 16)
    oval(white, .069 * s, .129, .055, .099, .065, .093, -.51 * s, 16)
    oval(hair, .138 * s, .049, .041, .035, .067, .044, .18 * s)
    oval(white, .134 * s, .029, .084, .014, .041, .019, .22 * s)
    oval(skin, .151 * s, -.02, .024, .026, .039, .028)
    oval(honey, .16 * s, -.045, .043, .009)
    oval(pine, .16 * s, -.061, .044, .011, .014, .011)
    oval(shade, .093 * s, -.055, .125, .031, .014, .011, .18 * s)
    tube(0x88584a, .006, [.025 * s, .048, .156], [.057 * s, .061, .14], [.092 * s, .044, .128])
    rod(ink, [.109 * s, .008, .168], [.163 * s, .014, .021], .004)
    ring(ink, .061 * s, -.009, .169, .048, .005, false)
    oval(honey, .113 * s, .007, .169, .006)
    tube(white, .0018, [.078 * s, .026, .171], [.088 * s, .019, .172], [.095 * s, .009, .173])
    tube(shade, .0018, [.055 * s, -.071, .141], [.066 * s, -.081, .134], [.071 * s, -.092, .123])
  }
  tube(ink, .004, [-.016, -.003, .17], [0, .006, .177], [.016, -.003, .17])
  oval(0xed9976, 0, -.035, .171, .028, .024, .029, 0, 14)
  tube(0x9f4035, .0045, [-.038, -.075, .145], [0, -.086, .149], [.038, -.075, .145])
  oval(shade, 0, -.091, .145, .017, .005, .003)
  return finish()
}

function gaze() {
  const { oval, finish } = piece()
  for (const s of sides) {
    oval(ink, s * .054, 0, .155, .012, .017, .009)
    oval(milk, s * .054 - .003, .006, .163, .004)
  }
  return finish()
}

function dress() {
  const { oval, tube, turn, rod, add, finish } = piece()
  turn(pine, [[.36, 0], [.36, .232], [.42, .236], [.73, .216], [.93, .182], [.96, 0]], .84, PI, 30)
  turn(leaf, [[.378, .235], [.394, .237]], .84, PI, 30)
  turn(rose, [[.82, 0], [.82, .21], [.868, .209], [.96, .192], [1.065, .205],
    [1.15, .196], [1.199, .19], [1.237, .128], [1.243, 0]], .85, PI, 24)
  oval(skin, 0, 1.244, .05, .084, .086, .081)
  turn(linen, [[.437, .24], [.731, .224], [.822, .219], [.866, .216], [.93, .207]], .87, .89)
  turn(wine, [[.45, .242], [.457, .242]], .88, .881)
  turn(berry, [[.52, .239], [.524, .239]], .88, .881)
  turn(linen, [[.89, .217], [.957, .201], [1.062, .214], [1.116, .21]], .87, .56)
  turn(milk, [[.866, .222], [.91, .221]], .88, PI, 32)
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
    add(sprig.finish().rotateY(a).translate(.24 * sin(a), 0, .211 * cos(a)))
  }
  for (const s of sides) {
    tube(linen, .017, [s * .097, 1.097, .16], [s * .123, 1.19, .117], [s * .125, 1.231, 0],
      [s * .11, 1.152, -.148], [s * .009, 1.051, -.178], [-s * .143, .901, -.125])
    oval(milk, s * .063, 1.19, .138, .061, .044, .024, .44 * s, 14)
    oval(linen, s * .046, .89, -.184, .059, .035, .021, s * .4)
    tube(linen, .014, [0, .89, -.192], [.064 * s, .778, -.175], [.092 * s, .68, -.165])
    // Each pocket wraps around the skirt.
    const pocket = (tint, profile, half) =>
      turn(tint, profile, 1, half, 8).rotateY(s * .469).scale(1, 1, .87)
    pocket(0xd3af7e, [[.626, .235], [.754, .228]], .247)
    pocket(milk, [[.633, .237], [.754, .23]], .218)
    pocket(berry, [[.743, .232], [.755, .232]], .25)
    oval(rose, s * .106, .684, .184, .016, .016, .007)
    oval(honey, s * .106, .684, .189, .007, .007, .006)
  }
  oval(milk, 0, .891, -.19, .027)
  oval(honey, 0, 1.162, .166, .025, .023, .011)
  oval(pine, 0, 1.162, .174, .018, .016, .009)
  return finish().translate(0, -.84, 0)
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

function stocking() {
  const { turn, finish } = piece()
  turn(0xe7be87, [[-.033, .044], [.065, .048], [.208, .066], [.395, .053]], 1, PI, 12)
  for (const y of [.17, .194]) turn(rose, [[y, .067], [y + .011, .067]], 1, PI, 12)
  return finish()
}

function sleeve(lower) {
  const { turn, finish } = piece()
  if (lower) {
    turn(rose, [[-.245, .048], [-.139, .063], [-.023, .07], [.018, .065], [.054, .042], [.065, 0]], 1, PI, 12)
    turn(wine, [[-.238, 0], [-.235, .054], [-.175, .061]], 1, PI, 12)
    for (const y of [-.219, -.202]) turn(honey, [[y, .058], [y + .006, .06]], 1, PI, 12)
  } else turn(rose, [[-.296, 0], [-.27, .062], [-.21, .073], [-.038, .078], [.018, .078], [.056, .056], [.077, 0]], 1, PI, 12)
  return finish()
}

function hand(open, pointing = false) {
  const { oval, tube, finish } = piece()
  const ready = makeReady({
    fingers: digits.slice(0, 4).map((_, i) => open || !i && pointing ? [.07, .1, .1, .12 - .08 * i] : [1.1, 1.36, .88, 0]),
    thumb: open ? [.2, .39, .42, .17, .28] : [-.28, .78, .72, .42, .66],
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

function tools() {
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
  return { glass: glass(), spoon: spoon.finish(), roll: roll.finish().rotateZ(PI / 2), pin: pin.finish(),
    knitting: knitting.finish(), sock: sock.finish() }
}

// Elbows swing away from the body and the hands keep their grip on moving props.
function arm(s, joint, parts) {
  const upper = joint(parts.upper), fore = joint(parts.fore), palm = joint(parts.open)
  palm.scale.x = -s
  upper.position.set(s * .184, 1.18, .008)
  const axis = new T.Vector3(), bend = new T.Vector3()
  return (x, y, z, pitch, roll, shape = parts.closed, twist = 0, outward = .24) => {
    palm.geometry = shape
    const start = upper.position, end = palm.position.set(x, y, z)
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

function leg(s, joint, parts) {
  const calf = joint(parts.calf), foot = joint(parts.foot)
  return (phase, walk) => {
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
    dress: dress().scale(.965, 1, .98), face: face(), eyes: gaze(), upper: sleeve(false), fore: sleeve(true),
    calf: stocking(), foot: slipper(), open: hand(true), closed: hand(false), index: hand(false, true), ...tools(),
  }
  const root = new T.Group()
  const paint = new T.MeshLambertMaterial({ vertexColors: true, userData: { late: true } })
  function joint(geometry, parent = root) {
    const mesh = new T.Mesh(geometry, paint)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const body = joint(parts.dress), head = joint(parts.face), eyes = joint(parts.eyes, head)
  const right = arm(-1, joint, parts), left = arm(1, joint, parts)
  const feet = sides.map(s => leg(s, joint, parts))
  const tea = joint(parts.glass), roll = joint(parts.roll), spoon = joint(parts.spoon), sock = joint(parts.sock)
  const knit = joint(parts.knitting), needle = joint(parts.pin), second = joint(parts.pin)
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
  function pose({ time = 0, reduced = false, stride = 0, walk = 0, turn = 0, tilt = 0, act = 'idle', progress = .5, cup = true } = {}) {
    const t = reduced ? 0 : time, pace = reduced ? 0 : walk, a = reduced ? 1 : sin(PI * progress)
    const sway = .012 * sin(stride) * pace, breath = .004 * sin(2.19 * t), work = sin(6 * t)
    for (const step of feet) step(stride, pace)
    body.position.set(0, .84 + breath + .008 * pace * sin(stride) ** 2, 0)
    body.rotation.y = -.07 * pace * sin(stride)
    const busy = act === 'knit' || act === 'mend' || act === 'stir'
    head.position.set(sway, 1.368 + breath, .084)
    head.rotation.set(tilt + (busy ? .264 : act === 'offer' ? -.07 * a : 0),
      turn, act === 'listen' ? .18 : .021 * sin(t * 1.36), 'YXZ')
    eyes.scale.y = sin(t * 1.59 + .34 * sin(t * 2.17)) > .996 ? .1 : 1
    tea.visible = act === 'offer' && cup
    roll.visible = act === 'offer' && !cup
    spoon.visible = act === 'stir'
    knit.visible = second.visible = act === 'knit'
    sock.visible = act === 'mend'
    needle.visible = knit.visible || sock.visible
    if (!needle.visible) rest(1, left, walk, breath, sway)
    switch (act) {
      case 'wave': {
        const wave = .4 * sin(t * 7)
        right(-.34, 1.32 + breath, .195, .15, wave, parts.open, PI)
        break
      }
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
