import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rocketModel } from './rocketModel.js'
import { sparklerModel } from './sparklerView.js'
import { canModel, nozzle } from './sprayTin.js'
import { jacketColor } from './partyPlayers.js'
import { rattleBeat } from './sprayPlan.js'

const wool = new T.MeshLambertMaterial({ color: 0x334b64 })
const trim = new T.MeshLambertMaterial({ color: 0xffbf54 })
const grips = {}

// Local -Z points away from the walker. Shape the glove around the actual
// stick, can or ball, then use the same mesh at the camera and on other walkers.
function glove(shape) {
  const parts = []
  function oval(x, y, z, w, h, d) {
    parts.push(new T.SphereGeometry(1, 16, 10).scale(w, h, d).translate(x, y, z))
  }
  function finger(radius, ...points) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    parts.push(new T.TubeGeometry(curve, 14, radius, 10))
    oval(...points.at(-1), radius, radius, radius)
  }
  if (shape === 'can') {
    // Three fingers and the thumb close around the tin. The index finger
    // rests on the nozzle.
    const wrap = (degrees, y, r = .046) => {
      const a = degrees * Math.PI / 180
      return [r * Math.cos(a), y, -r * Math.sin(a)]
    }
    oval(.056, -.012, .012, .027, .058, .045)
    oval(.05, -.03, .034, .03, .046, .034)
    for (let i = 0; i < 3; i++) {
      const y = .004 - .027 * i
      finger(.0135, wrap(-12, y, .056), wrap(35, y, .049), wrap(85, y - .001), wrap(135, y - .003), wrap(182 - 6 * i, y - .005))
    }
    finger(.0165, wrap(-34, .0, .06), wrap(-68, .008, .053), wrap(-104, .01, .05), wrap(-138, .008, .049))
    finger(.0128, [.058, .026, .004], [.05, .068, -.006], [.03, .1, -.004], [.006, .108, .001])
  } else if (shape) {
    oval(.035, 0, 0, .028, .055, .049)
    oval(.034, -.01, .035, .034, .043, .042)
    for (let i = 0; i < 4; i++) {
      const y = .039 - .026 * i
      const x = i === 3 ? -.021 : -.024
      finger(i === 3 ? .012 : .0135, [.036, y, -.008], [.012, y, -.025],
        [x, y, -.018], [x, y - .002, .012], [-.005, y - .003, .022])
    }
    // Thumb crosses the curled index and middle fingers on the near side.
    finger(.017, [.044, .003, .032], [.024, .029, .043], [-.005, .024, .044], [-.026, .01, .032])
  } else {
    oval(.014, -.076, .005, .062, .031, .059)
    oval(.03, -.074, .042, .043, .033, .047)
    for (let i = 0; i < 4; i++) {
      const a = -.88 + i * .52
      const arc = (r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
      finger(.016, arc(.035, -.077), arc(.069, -.056), arc(.089, -.019), arc(.084, .043 - .01 * i))
    }
    finger(.02, [.018, -.074, .036], [-.02, -.055, .063], [-.05, -.029, .066], [-.066, 0, .056])
  }
  return mergeGeometries(parts)
}

// A hand holds a rocket or a stick (true), a can, or cradles something (false).
export function carryHand(shape, item) {
  const hand = new T.Group()
  grips[shape] ??= glove(shape)
  hand.add(new T.Mesh(grips[shape], wool), item ?? rocketModel())
  return hand
}
const canGrip = -.098
export function sprayHand(id) {
  // Turn the label towards the eye. The nozzle still points ahead.
  const can = canModel(id, false, .42)
  can.position.y = canGrip
  return carryHand('can', can)
}

// The palm cradles the right barrel. Bake both barrels, the hinge and
// the ribbed focusing wheel into a single mesh shared by all walkers.
let optics
export function binocularHand() {
  if (!optics) {
    const parts = []
    const rubber = 0x202835, body = 0x455d59, steel = 0x93a9a7, brass = 0xd4a250
    function part(geo, color, x, y, z) {
      geo.translate(x, y, z)
      const colors = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
      const c = new T.Color(color)
      for (let i = 0; i < colors.count; i++) colors.setXYZ(i, c.r, c.g, c.b)
      parts.push(geo.setAttribute('color', colors))
    }
    function barrel(x, z, length, r, color, end = r) {
      part(new T.CylinderGeometry(end, r, length, 32).rotateX(Math.PI / 2), color, x, 0, z)
    }
    for (const x of [0, -.157]) {
      const eye = x === 0 ? -.025 : x + .025
      barrel(x, -.083, .074, .071, body, .058)
      barrel(x, -.114, .022, .074, rubber)
      barrel(x, -.126, .003, .06, 0x226077)
      barrel(x, -.095, .004, .068, brass)
      barrel(x, -.035, .027, .058, rubber, .064)
      barrel(x, .01, .068, .067, body, .062)
      barrel(x, .042, .016, .065, rubber)
      barrel(x, .052, .01, .061, body, .055)
      barrel(eye, .069, .03, .036, rubber)
      barrel(eye, .075, .005, .037, brass)
      barrel(eye, .088, .017, .04, rubber)
      barrel(eye, .097, .003, .032, steel)
      barrel(eye, .099, .003, .029, 0x101a27)
      barrel(eye, .101, .002, .024, 0x27678b)
      barrel(eye, .103, .003, .020, 0x123256)
      part(new T.SphereGeometry(1, 12, 6).scale(.009, .004, .002).rotateZ(.55),
        0x9de0ee, eye - .009, .012, .105)
    }
    part(new T.BoxGeometry(.14, .027, .096), body, -.0785, 0, -.021)
    barrel(-.0785, -.008, .135, .019, rubber)
    barrel(-.0785, .032, .046, .031, 0x131e28)
    barrel(-.0785, .061, .006, .015, steel)
    for (let i = 0; i < 24; i++) {
      const angle = i * Math.PI / 12
      part(new T.BoxGeometry(.004, .004, .04).rotateZ(angle), 0x44515a,
        -.0785 + .031 * Math.cos(angle), .031 * Math.sin(angle), .032)
    }
    optics = new T.Mesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
  }
  return carryHand(false, optics.clone())
}

export function carryView(camera, ball) {
  const tip = new T.Vector3()
  const sleeve = new T.MeshLambertMaterial()
  const group = new T.Group()
  const arm = new T.Group()
  group.add(arm)
  camera.add(group)
  function band(y, length, top, bottom, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, length, 24), material)
    mesh.position.y = y
    arm.add(mesh)
  }
  band(-.18, .27, .057, .084, sleeve)
  band(-.49, .352, .084, .098, sleeve)
  band(-.019, .067, .044, .057, wool)
  band(-.015, .006, .052, .053, trim)
  band(-.028, .004, .054, .055, trim)
  arm.rotation.set(-.82, 0, .48)
  let fist, palm, wand, spark, binoculars
  const tins = new Map()
  return (s, play, visible, slot, reduced) => {
    const rocket = !!s.rocket, sparkler = !!s.sparkler, can = !!s.can
    camera.userData.nozzle = null
    const follow = !reduced && play?.release < .23
    group.visible = visible && (rocket || sparkler || can || !!s.lens || !!s.snowball || follow)
    if (!group.visible) return
    if (rocket && !fist) {
      fist = carryHand(true)
      group.add(fist)
    }
    if (sparkler && !wand) {
      spark = sparklerModel()
      wand = carryHand(true, spark.stick)
      group.add(wand)
    }
    if (s.lens && !binoculars) {
      binoculars = binocularHand()
      group.add(binoculars)
    }
    if (can && !tins.has(s.can)) {
      tins.set(s.can, sprayHand(s.can))
      group.add(tins.get(s.can))
    }
    if (!rocket && !sparkler && !can && !s.lens && !palm) {
      palm = carryHand(false, ball)
      group.add(palm)
    }
    if (fist) fist.visible = rocket
    if (wand) wand.visible = sparkler
    if (binoculars) binoculars.visible = !!s.lens
    for (const [id, tin] of tins) tin.visible = s.can === id
    if (palm) palm.visible = !rocket && !sparkler && !can && !s.lens
    ball.visible = !!s.snowball
    sleeve.color.setHex(jacketColor(slot))
    if (rocket || sparkler) arm.position.set(.039, -.023, .05)
    else if (can) arm.position.set(.068, -.052, .058)
    else arm.position.set(.033, -.081, .052)

    // Bring the new item up from below the frame, briefly towards the
    // centre of view, then settle the wrist back into the carrying pose.
    const reach = follow && !s.snowball ? 1 - play.release / .23 : 0
    const age = reduced || s.reaching || follow ? 1 : play.lift
    const lift = T.MathUtils.smoothstep(age, 0, .24)
    const present = lift * (1 - T.MathUtils.smoothstep(age, .15, .36))
    // Keep the grip just above the Jump button on portrait displays.
    const h = .43 / camera.projectionMatrix.elements[5]
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, .52, .94)
    if (s.lens) {
      arm.rotation.set(-.63, .12, .5)
      group.scale.setScalar(h * Math.min(3.25, camera.aspect * 3.55))
      group.position.set(h * camera.aspect * (.61 - .14 * narrow), h * (-.47 + .13 * narrow), -.43)
      group.rotation.set(-.76, -.1, .15)
    } else if (sparkler) {
      const extend = reduced ? Number(!!s.reaching) : s.sparkReach || 0
      const scale = Math.min(2.18, camera.aspect * 2.83)
      group.scale.setScalar(h * scale)
      group.rotation.set(-.18 - .23 * extend, 0, .28 + .44 * extend)
      arm.rotation.set(-.82 - .24 * extend, 0, .48 - .49 * extend)
      // Keep the burning end under the reticle as the coating burns down.
      const tip = spark.update(s.sparkTime, reduced) * scale
      group.position.set(h * (.62 * camera.aspect * (1 - extend) + Math.sin(.72) * tip * extend),
        h * ((-.66 + .18 * narrow) * (1 - extend) - Math.cos(.72) * Math.cos(.41) * tip * extend),
        -.43 - .079 * extend)
    } else if (can) {
      // Raise the tin towards the line of sight while the paint is flowing.
      const extend = reduced ? Number(!!s.spraying) : s.canReach || 0
      group.scale.setScalar(h * Math.min(2.45, camera.aspect * 3.1))
      group.position.set(h * camera.aspect * (.6 - .05 * narrow - .17 * extend), h * (-.6 + .17 * narrow + .1 * extend), -.43 - .1 * extend)
      // A few quick shakes to loosen the paint, in time with the rattle.
      const age = reduced ? 1 : s.canAge ?? 1
      const shake = T.MathUtils.smoothstep(age, .06, .16) * (1 - T.MathUtils.smoothstep(age, .72, .92)) * (1 - extend)
      const beat = Math.cos(Math.PI * (age - .12) / rattleBeat)
      group.position.y += h * .055 * shake * beat
      group.rotation.set(.1 - .16 * extend + .12 * shake * beat, .16 + .12 * extend, .13 - .05 * extend + .07 * shake * beat)
      arm.rotation.set(-.78 - .1 * extend, 0, .5 - .08 * extend)
    } else {
      arm.rotation.set(-.82, 0, .48)
      const rest = rocket ? .79 + .22 * narrow : .91 + .16 * narrow
      group.scale.setScalar(h * Math.min(rocket ? 2.15 : 2.65, camera.aspect * (rocket ? 2.95 : 3.4)))
      group.position.set(h * camera.aspect * (.56 - .06 * narrow - .33 * reach),
        h * (-1.44 + rest * (follow ? reach : 1) + .29 * reach), -.43 - .09 * reach)
      group.rotation.set(-.55 * reach, 0, rocket ? .22 - .08 * narrow : .06)
    }
    group.position.x -= h * camera.aspect * (.12 * (1 - lift) + .065 * present)
    group.position.y += h * (.09 * present - .59 * (1 - lift))
    group.rotation.x -= .36 * (1 - lift)
    group.rotation.z += .08 * present
    if (can) {
      group.updateMatrix()
      const [x, y, z] = nozzle
      camera.userData.nozzle = tip.set(x, y + canGrip, z).applyMatrix4(group.matrix)
    }
  }
}
