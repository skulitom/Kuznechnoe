import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { climbGear } from './climbGear.js'
import { sockShape } from './bodyShape.js'
import { baseColors, trainers } from './garments.js'
import { dressFabric, shortSleeves, wool } from './handWool.js'
import { openHand, sleeveView } from './wave.js'

// The walker's own hands, arms and boots on a wall. They stay on their holds in the world while the
// eyes rise past them.
const { cos, max, min, sin, sqrt } = Math
const held = color => new T.MeshLambertMaterial({ userData: { held: true }, color })

function climbingGlove() {
  const hand = new T.Group()
  const add = geometry => {
    const mesh = new T.Mesh(geometry, wool)
    hand.add(mesh)
    return mesh
  }
  function bent(radius, ...points) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 16, radius, 10))
    for (const end of [points[0], points.at(-1)]) add(new T.SphereGeometry(radius, 10, 8)).position.set(...end)
  }
  return { hand, add, bent }
}

// A right hand that hooks its fingers over an edge. The edge is the origin: the wall falls away
// below it, towards -Y, and the ledge goes back towards -Z.
function hookedHand() {
  const { hand, add, bent } = climbingGlove()
  add(new T.CylinderGeometry(.039, .034, .07, 16)).position.set(0, -.112, .036)
  hand.children[0].scale.z = .74
  const palm = add(new RoundedBoxGeometry(.101, .098, .046, 3, .021))
  palm.position.set(0, -.057, .031)
  palm.rotation.x = -.09
  // Each finger rests on the ledge with its last joint.
  for (const [x, radius, spread, reach] of [[-.036, .0135, -.006, .05], [-.011, .0135, -.001, .056], [.014, .0127, .003, .052], [.037, .0112, .007, .041]]) {
    bent(radius, [x, -.03, .027], [x + spread * .4, -.004, .024], [x + spread * .8, .5 * radius + .009, .008], [x + spread, radius + .002, -.016], [x + spread, radius - .001, -reach])
  }
  bent(.0165, [-.04, -.082, .024], [-.062, -.056, .018], [-.066, -.03, .016], [-.058, -.008, .017])
  hand.userData.wrist = new T.Vector3(0, -.14, .038)
  return hand
}

// A right fist round a rope that hangs along Y. The palm is on its right, the fingers go round behind it.
function ropeHand() {
  const { hand, add, bent } = climbingGlove()
  const palm = add(new RoundedBoxGeometry(.036, .092, .08, 3, .017))
  palm.position.set(.037, -.003, .012)
  palm.rotation.y = .16
  const wrist = add(new T.CylinderGeometry(.034, .038, .07, 16))
  wrist.position.set(.047, -.05, .05)
  wrist.rotation.set(.75, 0, .12)
  wrist.scale.x = .76
  for (const [y, radius, reach] of [[.036, .0127, .012], [.0125, .0135, .017], [-.0115, .0132, .015], [-.0345, .0114, .008]]) {
    bent(radius, [.038, y, -.022], [.018, y + .001, -.034], [-.008, y, -.032], [-.025, y - .002, -.014], [-.022, y - .003, .006], [-.006, y - .003, reach])
  }
  // The thumb closes over them.
  bent(.0155, [.044, -.018, .04], [.034, .012, .047], [.014, .034, .044], [-.008, .04, .036])
  hand.userData.wrist = new T.Vector3(.05, -.066, .068)
  return hand
}

// The palm flat against bare rock, bark or the top of an edge. The origin is under the palm.
function flatHand() {
  const hand = new T.Group(), open = openHand()
  open.position.set(0, -.065, .026)
  open.rotation.x = -.1
  hand.add(open)
  hand.userData.wrist = new T.Vector3(0, -.07, .034)
  return hand
}

export function climbView(scene) {
  const group = new T.Group(), navy = held(0x233442), leather = held(0x523e32), rubber = held(0x18242e), laces = held(0xb79c79)
  group.name = 'climbing'
  scene.add(group)
  const part = (parent, geometry, material) => {
    const mesh = new T.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }
  const coat = held(0xffffff)
  const arms = [-1, 1].map(side => {
    const turn = new T.Group(), hook = hookedHand(), flat = flatHand(), fist = ropeHand()
    turn.add(hook, flat, fist)
    const { sleeve, jacket, dress, parts } = sleeveView(group, turn, .27, false)
    turn.scale.x = side
    group.add(turn)
    // From the elbow towards the shoulder, along +Y.
    const upper = part(group, new T.CapsuleGeometry(.088, .3, 5, 16).translate(0, .15, 0), jacket)
    parts.push(upper)
    const short = part(upper, new T.CylinderGeometry(.12, .12, .265, 16).translate(0, .261, 0), coat)
    return { side, turn, hook, flat, fist, sleeve, upper, short, dress }
  })
  const stocking = sockShape().translate(0, 0, .17), cotton = held(baseColors.socks)
  const legs = [-1, 1].map(side => {
    const thigh = part(group, new T.CapsuleGeometry(.1, .4, 5, 14).translate(0, .2, 0), navy), shin = part(group, new T.CapsuleGeometry(.082, .36, 5, 14).translate(0, .18, 0), navy)
    // The toes are at the origin and point at -Z.
    const boot = new T.Group()
    group.add(boot)
    part(boot, new RoundedBoxGeometry(.158, .15, .27, 2, .046), leather).position.set(0, .085, .115)
    part(boot, new RoundedBoxGeometry(.162, .044, .276, 2, .018), rubber).position.set(0, .022, .115)
    for (let i = 0; i < 3; i++) part(boot, new T.BoxGeometry(.09, .01, .012), laces).position.set(0, .162, .075 + i * .026)
    const sock = part(boot, stocking, cotton)
    sock.visible = false
    return { side, thigh, shin, boot, sock }
  })
  const body = part(group, new RoundedBoxGeometry(.37, .5, .27, 4, .12), coat)
  const belt = part(group, new T.SphereGeometry(1, 18, 12), navy)
  belt.scale.set(.19, .13, .14)

  const upright = new T.Vector3(0, 1, 0), hanging = new T.Vector3(0, -1, 0), out = new T.Vector3(), right = new T.Vector3(), basis = new T.Matrix4()
  const root = new T.Vector3(), end = new T.Vector3(), way = new T.Vector3(), bow = new T.Vector3(), joint = new T.Vector3(), pole = new T.Vector3()
  const away = new T.Vector3(), ahead = new T.Vector3(), across = new T.Vector3(), shoulder = new T.Vector3()
  // Where the elbow or the knee is when two bones reach from `root` to `end` and fold towards
  // `pole`. Whoever stretches gets there with the whole shoulder.
  function fold(first, second) {
    way.subVectors(end, root)
    const far = way.length()
    way.divideScalar(far || 1)
    if (far > first + second - .004) root.addScaledVector(way, far - first - second + .004)
    const d = max(.08, min(far, first + second - .004)), along = (first * first - second * second + d * d) / (2 * d)
    bow.copy(pole).addScaledVector(way, -pole.dot(way)).normalize()
    joint.copy(root).addScaledVector(way, along).addScaledVector(bow, sqrt(max(0, first * first - along * along)))
  }
  function bone(mesh, from, to, length) {
    mesh.position.copy(from)
    mesh.quaternion.setFromUnitVectors(upright, way.subVectors(to, from).normalize())
    mesh.scale.y = from.distanceTo(to) / length
  }
  // From hold to hold a limb swings clear of the wall and turns as the rock does. A tree moves in
  // the wind, and `lean` says how far at a place.
  let lean = null
  function reach({ x, y, z, fx, fy, fz, ax, ay, az, bx, by, bz, t }, clear) {
    const k = t * t * (3 - 2 * t)
    end.set(fx + (x - fx) * k, fy + (y - fy) * k, fz + (z - fz) * k).addScaledVector(out, clear * sin(Math.PI * min(1, t)))
    if (lean) {
      const to = lean(end.x, end.y, end.z)
      end.x += to.x
      end.z += to.z
    }
    away.set(bx + (ax - bx) * k, by + (ay - by) * k, bz + (az - bz) * k).normalize()
  }
  const turned = node => node.quaternion.setFromRotationMatrix(basis.makeBasis(across, ahead, away))
  // The hand is in place already. Draw the arm between it and the shoulder.
  function sleeved({ side, turn, sleeve, upper }, palm) {
    turn.updateMatrix()
    end.copy(palm.userData.wrist).applyMatrix4(turn.matrix)
    // Down and out, as elbows hang.
    pole.copy(hanging).addScaledVector(right, .55 * side).addScaledVector(out, .25)
    root.copy(shoulder)
    fold(.3, .29)
    sleeve.position.copy(end)
    sleeve.quaternion.setFromUnitVectors(hanging, way.subVectors(joint, end).normalize())
    sleeve.scale.y = end.distanceTo(joint) / .3
    bone(upper, joint, shoulder, .3)
  }
  // Round the wrist of a friend, whose shoulder is at `to`. The back of the hand looks towards `back`.
  function clutch(arm, at, to, back) {
    for (const shape of [arm.hook, arm.flat, arm.fist]) shape.visible = shape === arm.fist
    ahead.subVectors(to, at).normalize()
    away.copy(back).addScaledVector(ahead, -back.dot(ahead)).normalize()
    across.crossVectors(ahead, away)
    arm.turn.position.copy(at)
    turned(arm.turn)
    sleeved(arm, arm.fist)
  }
  // Kneeling at the edge with one hand down to a friend. It is open until they have taken it.
  const view = new T.Vector3(), rest = new T.Vector3(), theirs = new T.Vector3()
  function help({ x, y, z, to, side, held, lift }, eyes, camera) {
    camera.getWorldDirection(view)
    out.set(-view.x, 0, -view.z).normalize()
    right.set(out.z, 0, -out.x)
    for (const arm of arms) for (const node of [arm.turn, arm.sleeve, arm.upper]) node.visible = arm.side === side
    const arm = arms[side < 0 ? 0 : 1]
    shoulder.copy(eyes).addScaledVector(upright, -.33).addScaledVector(right, .2 * side).addScaledVector(out, .1)
    // It comes up from the side of the body.
    rest.copy(shoulder).addScaledVector(upright, -.62).addScaledVector(out, -.1)
    if (held) return clutch(arm, rest.set(x, y, z), to, upright)
    root.set(x, y, z)
    for (const shape of [arm.hook, arm.flat, arm.fist]) shape.visible = shape === arm.flat
    arm.turn.position.copy(rest).lerp(root, lift)
    // The thumb is on top, as for a handshake, and the palm looks up a little.
    ahead.subVectors(arm.turn.position, shoulder).normalize()
    away.copy(right).multiplyScalar(side).addScaledVector(upright, -.35)
    away.addScaledVector(ahead, -ahead.dot(away)).normalize()
    across.crossVectors(ahead, away)
    turned(arm.turn)
    sleeved(arm, arm.flat)
  }
  // Both hands on the rope of a friend who climbs, see belay.js. Each point of `guard` says where the
  // rope goes from there.
  function brace(guard, eyes, camera) {
    camera.getWorldDirection(view)
    out.set(-view.x, 0, -view.z).normalize()
    right.set(out.z, 0, -out.x)
    arms.forEach((arm, i) => {
      for (const node of [arm.turn, arm.sleeve, arm.upper]) node.visible = true
      shoulder.copy(eyes).addScaledVector(upright, -.33).addScaledVector(right, .2 * arm.side).addScaledVector(out, .1)
      rest.copy(guard[i])
      clutch(arm, rest, guard[i].to, theirs.subVectors(shoulder, rest))
    })
  }
  const lower = [belt, body, ...legs.flatMap(l => [l.thigh, l.shin, l.boot])]
  // Over an edge: the fingers hook it first, and then the palms press on a level top until the
  // knees are up. After that the arms go back to the sides.
  function press({ x, y, z, rise, level, t, held, friend }, eyes) {
    const flat = level ? T.MathUtils.smoothstep(t, .1, .32) : 0, gone = T.MathUtils.smoothstep(t, .46, .66)
    arms.forEach((arm, i) => {
      const { side, turn, hook, flat: palm, fist, sleeve, upper } = arm, pulled = !!held && side > 0
      for (const node of [turn, sleeve, upper]) node.visible = gone < 1 || pulled
      if (!turn.visible) return
      shoulder.copy(eyes).addScaledVector(upright, -.33).addScaledVector(right, .2 * side).addScaledVector(out, .13)
      // A friend pulls at this one.
      if (pulled) return clutch(arm, held, theirs.copy(friend).addScaledVector(upright, 1.1), view.copy(out).multiplyScalar(.5).sub(upright))
      hook.visible = flat < .5
      palm.visible = !hook.visible
      fist.visible = false
      turn.position.set(x, y + rise[i] + .012 * flat, z).addScaledVector(right, .25 * side).addScaledVector(out, -.1 * flat)
      turn.position.lerp(way.copy(shoulder).addScaledVector(upright, -.6).addScaledVector(right, .06 * side), gone)
      away.copy(out).multiplyScalar(1 - flat).addScaledVector(upright, flat + .02).normalize()
      ahead.copy(upright).multiplyScalar(1 - flat).addScaledVector(out, -flat).addScaledVector(right, -.25 * side * flat)
      ahead.addScaledVector(away, -ahead.dot(away)).normalize()
      across.crossVectors(ahead, away)
      turned(turn)
      sleeved(arm, hook.visible ? hook : palm)
    })
  }
  let wraps = 0, pads = 0, socks = false, canvasShoes = false
  return (climb, over, camera, slot, helping, sway = null, guard = null, state) => {
    const wall = climb ?? over
    lean = sway
    group.visible = !!(wall || helping || guard)
    if (!group.visible) return
    const wrists = state?.wrapGrade ?? 0, knees = climb ? state?.padGrade ?? 0 : 0
    if (wrists !== wraps) climbGear(arms, 'wraps', wraps = wrists)
    if (knees !== pads) climbGear(legs, 'pads', pads = knees, group)
    for (const arm of arms) {
      arm.dress(slot, state)
      arm.short.visible = shortSleeves(state)
      if (arm.wraps) arm.wraps.scale.x = arm.wraps.scale.z = arm.upper.scale.x
    }
    dressFabric(coat, slot, state)
    if (canvasShoes !== (state?.shoes === trainers.id)) {
      canvasShoes = state?.shoes === trainers.id
      leather.color.setHex(canvasShoes ? trainers.color : 0x523e32)
      rubber.color.setHex(canvasShoes ? trainers.sole : 0x18242e)
      laces.color.setHex(canvasShoes ? trainers.sole : 0xb79c79)
    }
    if (socks !== !!state?.socks) {
      socks = !!state?.socks
      for (const { boot, sock } of legs) for (const piece of boot.children) piece.visible = piece === sock ? socks : !socks
    }
    if (!wall) {
      for (const node of lower) node.visible = false
      return helping ? help(helping, camera.position, camera) : brace(guard, camera.position, camera)
    }
    // Out from the wall, and to the climber's right.
    out.set(wall.nx, 0, wall.nz)
    right.set(wall.nz, 0, -wall.nx)
    const eyes = camera.position
    for (const node of lower) node.visible = !!climb
    if (!climb) return press(over, eyes)
    for (const { turn, sleeve, upper } of arms) turn.visible = sleeve.visible = upper.visible = true
    body.position.copy(eyes).addScaledVector(out, .17).addScaledVector(upright, -.68)
    belt.position.copy(eyes).addScaledVector(out, .15).addScaledVector(upright, -.92)
    body.quaternion.setFromRotationMatrix(basis.makeBasis(right, upright, out))
    belt.quaternion.copy(body.quaternion)
    climb.limbs.forEach((limb, i) => {
      const { side, hand, t, bare, left, cord } = limb
      if (hand) {
        const arm = arms[i], open = t < .12 ? left : t < .8 || bare, palm = open ? arm.flat : cord ? arm.fist : arm.hook
        for (const shape of [arm.hook, arm.flat, arm.fist]) shape.visible = shape === palm
        reach(limb, .07)
        // A fist sits on top of its knot.
        if (cord) end.addScaledVector(upright, .042)
        arm.turn.position.copy(end)
        shoulder.copy(eyes).addScaledVector(upright, -.33).addScaledVector(right, .2 * side).addScaledVector(out, .13)
        // The fingers point away from the shoulder.
        way.subVectors(end, shoulder)
        const roll = cord ? 0 : max(-.5, min(.8, side * Math.atan2(way.dot(right), max(.1, way.y + .35)) * .55))
        ahead.copy(upright).multiplyScalar(cos(roll)).addScaledVector(right, side * sin(roll))
        ahead.addScaledVector(away, -ahead.dot(away)).normalize()
        across.crossVectors(ahead, away)
        turned(arm.turn)
        sleeved(arm, palm)
      } else {
        const { thigh, shin, boot } = legs[i - 2]
        reach(limb, .1)
        // The front of the sole is on the edge. On bare rock the whole of it presses, as far as an ankle bends.
        boot.position.copy(end).addScaledVector(out, bare ? .012 : -.045)
        const steep = bare ? min(.72, Math.acos(min(1, max(0, away.y)))) : .24
        away.copy(out).addScaledVector(right, .28 * side).normalize()
        ahead.copy(upright).multiplyScalar(cos(steep)).addScaledVector(away, sin(steep))
        away.addScaledVector(ahead, -ahead.dot(away)).normalize()
        across.crossVectors(ahead, away)
        turned(boot)
        boot.updateMatrix()
        end.set(0, .12, .17).applyMatrix4(boot.matrix)
        root.copy(eyes).addScaledVector(upright, -.92).addScaledVector(right, .1 * side).addScaledVector(out, .13)
        // Knees go up and out to the sides, clear of the wall.
        pole.copy(right).multiplyScalar(side).addScaledVector(out, .25).addScaledVector(upright, .5)
        fold(.43, .42)
        if (pads) {
          // The front follows the bend, clear of both bones. Use the
          // hip-to-ankle axis for alignment even as a foot leaves a hold.
          const pad = legs[i - 2].pads
          pad.position.copy(joint)
          across.crossVectors(bow, way)
          pad.quaternion.setFromRotationMatrix(basis.makeBasis(across, bow, way))
        }
        bone(thigh, joint, root, .4)
        bone(shin, end, joint, .36)
      }
    })
  }
}
