import * as T from 'three'
import { passingPose } from './passing.js'
import { speaking } from './speaking.js'
import { walkerAttention } from './attention.js'
import { restingGrip } from './restingGrip.js'
import { winterIdle } from './winterIdle.js'
import { wearCut } from './apparel.js'
import { helmetGeometry } from './helmet.js'
import { wornHat } from './hats.js'
import { helmets } from './powerHousePlan.js'
import { openHand } from './wave.js'
import { laserMount } from './laserMount.js'
import { apparelHand, binocularHands, carryHand, crackerHand, findsHand, fishHand, foodHand, handoffHands, leftPinch, letOpen, rocketHand, sprayHand, teaSteam, tears } from './carryHand.js'
import { handoffEdge, handoffPose } from './handoffMotion.js'
import { handHeight } from './handoffAim.js'
import { palHeight, palPush } from './palMotion.js'
import { palmFace } from './handShape.js'
import { wool } from './handWool.js'
import { lineOut, rodId, rodPose } from './fishPlan.js'
import { iceRodPose, nodOf } from './icePlan.js'
import { hanging } from './discModel.js'
import { discHigh, isSled, sledHigh, sledId } from './sledPlan.js'
import { rideBody } from './rideBody.js'
import { cycleGrip, cycleModel, cyclePedal } from './cycleModel.js'
import { cycleTints } from './cyclePlan.js'
import { besideBike } from './cycleWalk.js'
import { packModel } from './packModel.js'
import { again, food, mealPose, openTime, sealed, swallow } from './foodPlan.js'
import { story } from './gameMode.js'
import { mapperInBoth } from './mapperModel.js'
import { deckId } from './tapeList.js'
import { burModel, seedModel } from './forageModel.js'
import { fluffLeft } from './dandelion.js'
import { looseMaterial, plantainLeaf } from './forageModel.js'
import { mouthful } from './foragePlan.js'
import { crackerKinds } from './crackerPlan.js'
import { confettiDots } from './confettiDots.js'
import { sparklerModel } from './sparklerView.js'
import { shoulderHeight, under } from './dive.js'
import { rungReach } from './monkeyBars.js'
import { barAhead, hangDrop, pullHeight } from './pullUpBar.js'
import { armAngle, legAngle, soles } from './angelPlan.js'
import { trainers } from './garments.js'
import { bodyView } from './bodyView.js'
import { trailGear, workGloves } from './trailGear.js'
import { handsFull } from './busyPlan.js'
import { openBag, paperMap, phoneHand, torchHand } from './busyModel.js'
import { feelings, toward } from './faceMood.js'
import { footwork, kneeBend } from './gait.js'
import { ankleHeight, calf, foreArm, handDown, hipHeight, hipX, neckY, shoulderX, shoulderY, thigh, upperArm } from './bodyShape.js'

// Bottles, cartons and glasses have different necks. Measure once per
// grip in its toasting position, with the hand and sleeve excluded.
function toastRim(hand) {
  const { item, lips } = hand.userData
  const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), lips.y > .12 ? -.32 : -.12)
  const point = new T.Vector3(0, 0, Infinity), at = new T.Vector3()
  function scan(node, parent) {
    if (!node.visible || node.isSprite) return
    node.updateMatrix()
    const local = parent.clone().multiply(node.matrix)
    const vertices = node.geometry?.attributes.position
    if (vertices) for (let i = 0; i < vertices.count; i++) {
      at.fromBufferAttribute(vertices, i).applyMatrix4(local)
      if (at.z < point.z) point.set(0, at.y, at.z)
    }
    for (const child of node.children) scan(child, local)
  }
  scan(item, new T.Matrix4().makeRotationFromQuaternion(tilt))
  if (!Number.isFinite(point.z)) point.copy(lips).applyQuaternion(tilt)
  return { tilt, point }
}

// The origin is the soles when standing, the plank when seated and the
// mattress below the eyes when lying down.
// Local -Z is forward, as it is for the first-person camera.
const shoulders = 0.571 // above the hips
// Right upper arm in the frame of the chest. Turn the elbow out to the
// side before it rises, then lead the throw with it.
const shoulder = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z))
const byHip = shoulder(-.59, .25, .4), cocked = shoulder(2.14, .16, 1.54)
const underhand = shoulder(.88, .33, .16), overhand = shoulder(.65, 1.21, 1.2)
const acrossChest = shoulder(.8, .69, -.09)
// The first-person figure and its afterimage have just the body mesh.
// Special boot fittings are separate meshes worn by other walkers.
export function walkerClothes(s, slot) {
  const shoes = s.shoes === trainers.id ? trainers.id : undefined
  return { hat: wornHat(s, slot), top: s.top, bottom: s.bottom, canvas: s.canvas, shoes, socks: s.socks, bareHands: s.bareHands }
}

// `own` is your own body, seen from inside its head. `coat` is for somebody who is no friend,
// and `hatless` for a head that something else is put on.
export function trailWalker(reduced = false, own = false, coat, { hatless = false } = {}) {
  const group = (parent) => {
    const node = new T.Group()
    parent?.add(node)
    return node
  }
  const root = group(),
    hips = group(root),
    chest = group(hips),
    head = group(chest)
  root.name = 'Walking companion'
  root.rotation.order = 'YXZ'
  root.visible = false
  // Small contact shadow at the boot soles, also visible when the
  // renderer disables the directional shadow map on mobile.
  const pad = document.createElement('canvas')
  pad.width = pad.height = 64
  const ctx = pad.getContext('2d'),
    fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  fade.addColorStop(0, 'rgba(15,17,19,.59)')
  fade.addColorStop(0.48, 'rgba(15,17,19,.33)')
  fade.addColorStop(1, 'rgba(15,17,19,0)')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, 64, 64)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.05, 0.74),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(pad),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(0, 0.044, -0.03)
  root.add(shadow)
  const colors = new Map()
  const material = (color) => {
    if (!colors.has(color)) colors.set(color, new T.MeshLambertMaterial({ userData: { held: true }, color }))
    return colors.get(color)
  }
  function part(parent, geo, color, x, y, z) {
    const mesh = new T.Mesh(geo, material(color))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  let daypack
  head.position.y = neckY
  // A hard hat from the substation takes the place of their own.
  let helmet, helmetOn = 0
  function putOn(n = 0) {
    if (n === helmetOn) return
    helmetOn = n
    if (n && !helmet) {
      helmet = new T.Mesh(helmetGeometry(), new T.MeshLambertMaterial({ userData: { held: true }, side: T.DoubleSide }))
      helmet.position.set(0, .203, -.01)
      helmet.scale.set(1.13, 1.14, 1.02)
      helmet.castShadow = helmet.receiveShadow = true
      // The scene gives a thing its light as it arrives, so it comes with its material on.
      head.add(helmet)
    }
    if (n) helmet.material.color.set(helmets[n - 1].color)
    if (helmet) helmet.visible = !!n
  }
  const limbs = []
  // Each grip replaces a resting fist. Switch its wool on this walker only,
  // including grips made before the work gloves were put on.
  const grips = []
  let mittens = wool
  function shadowed(part) {
    part.traverse(o => {
      if (!o.isMesh) return
      if (o.material === wool) {
        grips.push(o)
        o.material = mittens
        o.castShadow = true
      }
      o.receiveShadow = true
    })
    return part
  }
  const hand = shadowed(openHand())
  hand.visible = false
  // Made when somebody first points.
  let finger
  let snowball, rocket, wand, spark, binoculars, burnt = 0
  const bangers = {}, gathered = {}, meals = {}, clothes = {}
  const tins = new Map()
  for (const side of [-1, 1]) {
    const arm = group(chest),
      fore = group(arm),
      leg = group(hips),
      shin = group(leg),
      foot = group(shin)
    arm.position.set(side * shoulderX, shoulderY, 0)
    arm.rotation.z = side * 0.093
    fore.position.y = -upperArm
    // The plain hand, hidden while another one holds something in its place.
    const fist = group(fore)
    fist.position.y = -handDown
    if (side === 1) fore.add(hand)
    leg.position.x = side * hipX
    shin.position.y = -thigh
    foot.position.y = -calf
    limbs.push({ side, arm, fore, fist, leg, shin, foot })
  }
  const view = bodyView(root, { hips, chest, head, limbs }, { own, hatless, coat })
  const gear = !own && coat == null && trailGear(view)
  // Clothes that burs cling to, in the order they are named to friends. Each
  // is an upright rounded post in the frame of the joint that moves it.
  const [left, right] = limbs
  const attention = walkerAttention(), adjust = restingGrip()
  const winter = winterIdle({ limbs, hips, chest, reachFor, attach, shadowed })
  const voice = speaking(), giveRoom = passingPose()
  let reaction, speech, brush, restGrip, neck = 0
  // Where a rope ends.
  root.userData.fists = [left.fist, right.fist]
  const cloth = [
    { node: chest, box: [.192, .02, .55, -.138, .14] }, { node: hips, low: -.06, high: .04, r: .175 },
    { node: head, low: .1, high: .25, r: .146 },
    ...[left, right].flatMap(l => [{ node: l.arm, low: -.27, high: .02, r: .076 }, { node: l.fore, low: -.25, high: -.02, r: .063 }]),
    ...[left, right].flatMap(l => [{ node: l.leg, low: -.4, high: -.14, r: .086 }, { node: l.shin, low: -.34, high: -.04, r: .076 }]),
  ]
  const at = new T.Vector3(), out = new T.Vector3(), upward = new T.Vector3(0, 1, 0), clinging = []
  // Move a point to the nearest one of these clothes, and tell how far out it was.
  function onto({ box, low, high, r }, at) {
    let gap
    if (box) {
      const [w, bottom, top, front, back] = box, { x, y, z } = at
      at.set(T.MathUtils.clamp(x, -w, w), T.MathUtils.clamp(y, bottom, top), T.MathUtils.clamp(z, front, back))
      gap = Math.hypot(x - at.x, y - at.y, z - at.z)
      if (!gap) {
        // Already inside: come out through the closest side.
        const sides = [w - Math.abs(x), z - front, back - z], i = sides.indexOf(Math.min(...sides))
        gap = -sides[i]
        if (i) at.z = i === 1 ? front : back
        else at.x = Math.sign(x) * w
      }
    } else {
      const y = T.MathUtils.clamp(at.y, low, high), d = Math.hypot(at.x, at.y - y, at.z) || 1
      gap = d - r
      at.set(at.x / d * r, y + (at.y - y) / d * r, at.z / d * r)
    }
    return gap
  }
  // The nearest point of the clothes, if a bur has reached them.
  function touch(p, margin = .035) {
    if (!root.visible) return
    root.updateWorldMatrix(true, true)
    let best, least = margin
    cloth.forEach((part, i) => {
      part.node.worldToLocal(at.set(p.x, p.y, p.z))
      const gap = onto(part, at)
      if (gap >= least) return
      least = gap
      best = { part: i, x: at.x, y: at.y, z: at.z }
    })
    return best
  }
  function wear(burs = []) {
    for (const model of clinging.splice(0)) model.removeFromParent()
    for (const { part, dry, ...bur } of burs) {
      // The clothes of an older version were wider here and there.
      onto(cloth[part], at.copy(bur))
      const model = burModel(dry), { x, y, z } = at
      model.position.set(x, y, z)
      // They hang on by their side, with the purple tuft outward and up. A
      // little larger than life, so that a friend can spot them.
      out.set(x, 0, part ? z : Math.abs(x) > .18 ? 0 : z)
      if (out.lengthSq()) out.normalize()
      out.y = .75 + .35 * Math.sin(97 * x + 61 * y)
      out.x += .3 * Math.sin(83 * y + 47 * z)
      model.quaternion.setFromUnitVectors(upward, out.normalize())
      model.scale.multiplyScalar(1.4)
      cloth[part].node.add(model)
      clinging.push(model)
    }
  }
  // Dandelion seeds that floated into them. They blow away again by themselves.
  const downy = []
  function fluff({ part, x, y, z }) {
    if (downy.length >= 18) downy.shift().model.removeFromParent()
    const model = seedModel()
    model.position.set(x, y, z)
    out.set(x * 3, 1, z * 3).normalize()
    model.quaternion.setFromUnitVectors(upward, out)
    cloth[part].node.add(model)
    downy.push({ model, left: 7 + 6 * Math.random() })
  }
  // Confetti comes down on hats, collars and shoulders, on the side it was shot from.
  const dots = confettiDots()
  function dust(color, from, random = Math.random) {
    root.worldToLocal(at.set(from.x, from.y, from.z))
    const side = Math.atan2(at.x, at.z)
    for (let i = 0; i < 8; i++) {
      const a = side + 2 * (random() - .5), high = random() < .45, wide = high ? .13 : .21, way = out.set(-Math.sin(a), -.1 - .7 * random(), -Math.cos(a)).normalize()
      at.set(wide * (2 * random() - 1), high ? 1.8 + .1 * random() : 1.28 + .2 * random(), (high ? .1 : .06) * (2 * random() - 1)).addScaledVector(way, -.5)
      const spot = view.settleOn(at, way)
      if (!spot) continue
      dots.add(spot, color)
      return true
    }
  }
  // Measuring halfway through a pose marks the joints as drawn, so ask again
  // for the parts that hang on them. Else the coat stays where it was.
  let measured = false
  function freshen(node) {
    node.updateWorldMatrix(true, false)
    measured = true
  }
  // Bend an arm so that its wrist gets to a point of the chest, with the elbow
  // on the side of `pole`.
  const way = new T.Vector3(), bow = new T.Vector3(), axes = [0, 0, 0].map(() => new T.Vector3()), basis = new T.Matrix4()
  function reachFor({ arm, fore }, to, pole, length = foreArm) {
    way.subVectors(to, arm.position)
    const d = T.MathUtils.clamp(way.length(), .1, upperArm + length - .004)
    way.normalize()
    const along = (upperArm ** 2 - length ** 2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, upperArm ** 2 - along ** 2))
    bow.copy(pole).addScaledVector(way, -pole.dot(way)).normalize()
    const [x, y, z] = axes
    // Up the arm from the elbow, and away from the way the elbow folds.
    y.copy(way).multiplyScalar(-along).addScaledVector(bow, -off).normalize()
    z.copy(way).multiplyScalar(-1)
    z.addScaledVector(y, -z.dot(y)).normalize()
    arm.quaternion.setFromRotationMatrix(basis.makeBasis(x.crossVectors(y, z), y, z))
    fore.rotation.set(Math.PI - Math.acos(T.MathUtils.clamp((upperArm ** 2 + length ** 2 - d * d) / (2 * upperArm * length), -1, 1)), 0, 0)
  }
  // Fix a hand to the end of the forearm, turned as asked in the chest's frame.
  const turn = new T.Quaternion(), tip = new T.Vector3()
  function attach({ arm, fore }, hand, want, wrist) {
    hand.quaternion.copy(turn.copy(arm.quaternion).multiply(fore.quaternion).invert()).multiply(want)
    hand.position.set(0, -foreArm, 0).sub(tip.copy(wrist).applyQuaternion(hand.quaternion))
  }
  // The same for a hand that turns with the forearm.
  function seat(hand, wrist = hand.userData.wrist) {
    hand.position.set(0, -foreArm, 0).sub(tip.copy(wrist).applyQuaternion(hand.quaternion))
  }
  // How a hand is carried in front of the body, and where it goes at the lips:
  // the place and turn of what it holds.
  const pose = (place, angles) => ({ place: new T.Vector3(...place), turn: new T.Quaternion().setFromEuler(new T.Euler(...angles)) })
  const palmUp = { low: pose([.165, .315, -.36], [.06, .3, 0]), high: pose([.012, .062, -.2], [.62, 1.12, .1]), flat: pose([.1, .2, -.27], [-1.45, .2, 0]) }
  const upright = {
    low: pose([.19, .31, -.38], [0, .1, 0]), high: pose([.005, -.1, -.33], [.02, .45, -.1]),
    flat: pose([.16, .3, -.36], [-.5, .1, 0]),
  }
  // Sticks in the fist, upright and leaning a little ahead.
  const bundled = { low: pose([.2, .27, -.35], [-.34, .1, -.06]), high: pose([.2, .27, -.35], [-.34, .1, -.06]), flat: pose([.16, .3, -.36], [-.8, .1, 0]) }
  // Burrs in a loose fist on its side, and the way they are aimed and flicked.
  const fisted = { low: pose([.2, .3, -.36], [.1, .2, 0]), high: pose([.13, -.13, -.4], [.1, .1, 0]), flat: pose([.12, .22, -.27], [-1.2, .2, 0]) }
  // A plantain leaf by its stalk, and how it is laid on the back of the left hand.
  const patch = [-.03, -.31, -.36]
  const leafy = { low: upright.low, high: pose([.045, -.27, -.37], [-.5, .1, 1.1]), flat: upright.flat }
  let poultice, sorely = 0, aching = 0
  // The left hand is held up in front with its back on top. It is shaken when it has
  // just been stung, and kept still while there is a leaf on it.
  function nurse(limb, p, dt, still) {
    const leaf = p.sore === 3
    aching = p.sore === 2 ? aching + dt : 0
    sorely += ((p.sore > 1 ? 1 : 0) - sorely) * (still ? 1 : 1 - Math.exp(-dt * 10))
    if (poultice) poultice.visible = leaf && sorely > .5
    if (sorely < .02) return
    const { arm, fore } = limb
    calm[0].copy(arm.quaternion)
    calm[1].copy(fore.quaternion)
    target.set(...patch).applyQuaternion(head.quaternion).add(head.position)
    if (!reduced && aching && aching < 1.2) target.x += .045 * Math.sin(aching * 31) * (1 - aching / 1.2)
    reachFor(limb, target, aside.set(-.5, -1, .25))
    arm.quaternion.slerpQuaternions(calm[0], turn.copy(arm.quaternion), sorely)
    fore.quaternion.slerpQuaternions(calm[1], turn.copy(fore.quaternion), sorely)
    if (leaf && !poultice) {
      // From the wrist towards the fingers, a little across, with its edges down.
      poultice = new T.Mesh(plantainLeaf(), looseMaterial())
      poultice.position.set(-.0375, .031, -.026)
      poultice.quaternion.setFromRotationMatrix(basis.makeBasis(new T.Vector3(0, .4, .917), new T.Vector3(0, -.917, .4), new T.Vector3(1, 0, 0)))
      poultice.scale.setScalar(.85)
      limb.fist.add(poultice)
    }
  }
  const calm = [new T.Quaternion(), new T.Quaternion()]
  const target = new T.Vector3(), lips = new T.Vector3(), aside = new T.Vector3(), join = new T.Vector3()
  const want = new T.Quaternion(), level = new T.Quaternion(), across = new T.Vector3(1, 0, 0), euler = new T.Euler()
  let raise = 0, cheer = 0, extension = 0, lifting = 0, lowering = 0, hadItem = false
  const pickupWrist = new T.Vector3()
  const lastGrip = limbs.map(() => ({ arm: new T.Quaternion(), fore: new T.Quaternion() }))
  function blendGrip(limb, share) {
    const start = lastGrip[limb.side < 0 ? 0 : 1]
    limb.arm.quaternion.slerp(start.arm, share)
    limb.fore.quaternion.slerp(start.fore, share)
  }
  function wristAt({ arm, fore }, out) {
    return out.set(0, -foreArm, 0).applyQuaternion(fore.quaternion).add(fore.position).applyQuaternion(arm.quaternion).add(arm.position)
  }
  function bring(limb, hand, { low, high, flat }, drop, lying, stride = 0, toast) {
    const rest = lying ? flat : low
    target.copy(rest.place)
    if (hand === handset) {
      target.y -= .2 * drop
      target.z += .06 * drop
    }
    // A load at the side swings with the opposite foot. Keep a plate
    // or a palmful of berries almost still, and stop at the mouth.
    const { kind, level: steady } = hand.userData
    const hangs = kind === 'bar' || kind === 'coil' || kind === 'handle'
    target.z -= stride * (hangs ? .064 : steady || kind === 'plate' ? .008 : .019)
    target.y += stride * stride * (hangs ? .011 : .005)
    // Level, whatever the back is doing.
    want.copy(rest.turn)
    if (!lying) want.premultiply(level.setFromAxisAngle(across, -chest.rotation.x))
    join.copy(hand.userData.wrist)
    if (raise > .001) {
      target.lerp(lips.copy(high.place).applyQuaternion(head.quaternion).add(head.position), raise)
      // Clear the chest on the way up.
      target.z -= .07 * Math.sin(Math.PI * raise)
      want.slerp(turn.copy(head.quaternion).multiply(high.turn), raise)
    }
    if (toast) {
      const { push, aim, height } = toast
      // If the walkers are already close, hold the drink near the coat
      // until the tap. Leave room for the other bottle and both gloves.
      target.z = Math.max(target.z, Math.min(-.2, .16 - aim.distance / 2))
      if (push > 0) {
        // A capped bottle leans towards its partner. An open glass stays
        // nearly level. Bring the nearest edge of each rim to the same spot.
        const rim = hand.userData.toast ??= toastRim(hand)
        meetAt(aim, height + palHeight(aim, false) - 1.31, aim.distance / 2)
        target.lerp(meeting.sub(tip.copy(rim.point).applyQuaternion(turn)), push)
        want.slerp(turn.multiply(rim.tilt), push)
        drop *= 1 - push
      } else target.z -= .2 * push
    }
    target.add(tip.copy(join).applyQuaternion(want))
    if (drop && hand !== handset) {
      // Start where the wrist actually was, clearing the coat on the
      // way up. The object stays level throughout the turn of the elbow.
      const from = drop * (1 - raise), arc = 4 * from * (1 - from)
      target.lerp(pickupWrist, from)
      target.x += .032 * arc
      target.z -= .058 * arc
    }
    reachFor(limb, target, aside.set(.42 + .3 * raise, -1, .3 - .3 * raise))
    attach(limb, hand, want, join)
  }
  // Both hands on the binoculars: tilted in front of the chest, or at the eyes.
  let peer = 0
  function peerThrough(drop) {
    const { position, quaternion, userData } = binoculars
    // Thrown with both hands, from over the head.
    position.set(0, .345 - .295 * drop + .74 * drawn, -.335 + .075 * drop - .038 * Math.sin(Math.PI * drop) + .22 * drawn)
    quaternion.setFromEuler(euler.set(-.8 - .25 * drop, 0, 0))
    const sight = peer * (1 - drop)
    if (sight > .001) {
      way.set(0, .122, -.232).applyQuaternion(head.quaternion).add(head.position)
      position.lerp(way, sight)
      position.z -= .05 * Math.sin(Math.PI * sight)
      quaternion.slerp(head.quaternion, sight)
    }
    for (const limb of limbs) {
      target.copy(userData.wrists[limb.side === 1 ? 0 : 1]).applyQuaternion(quaternion).add(position)
      reachFor(limb, target, aside.set(limb.side * (.55 - .17 * sight), -1, .35 - .4 * sight))
    }
  }
  // Food is held by its own shape. The end that is bitten or drunk from meets
  // the lips, so the hand comes closer as it gets shorter.
  const carried = pose([0, 0, 0], [0, 0, 0]), lifted = pose([0, 0, 0], [0, 0, 0]), mealPoses = { low: carried, high: lifted, flat: carried }
  const wristNow = new T.Vector3(), snack = new T.Vector3(), sip = new T.Vector3()
  let clock = 0, round = 0, poured = 0, held = 0, meal = mealPose('bite', Infinity), morsel
  // A rod leans towards the float, and the left hand winds or holds the fish.
  // The float is given from the shoulders, before the body turns.
  const turnBack = new T.Quaternion()
  const pole = { tilt: .42, long: 0, turn: 0, wound: 0, stage: 'ready', age: 0 }, aimed = new T.Euler(0, 0, 0, 'YXZ'), knob = new T.Vector3(), buoy = new T.Vector3(), palms = {}
  function holdRod(hand, p, facing, dt, still) {
    const stage = p.line ?? 'ready', out = lineOut(stage), { rod, item } = hand.userData
    pole.age = stage === pole.stage ? pole.age + dt : 0
    pole.stage = stage
    const ice = !!p.ice, to = (ice ? iceRodPose : rodPose)({ stage, age: pole.age, force: .7, out: !!p.line }), ease = rate => still ? 1 : 1 - Math.exp(-rate * dt)
    let turn = 0
    rod.winter(ice)
    if (out) {
      const dx = p.floatX - root.position.x, dz = p.floatZ - root.position.z, a = Math.atan2(-dx, -dz) - facing, far = Math.hypot(dx, dz)
      turn = Math.atan2(Math.sin(a), Math.cos(a))
      buoy.set(-Math.sin(turn) * far, -1.6, -Math.cos(turn) * far)
      turn = T.MathUtils.clamp(turn, -1.1, 1.1)
    }
    pole.tilt += (to.tilt - pole.tilt) * ease(to.pace)
    pole.long += (to.long - pole.long) * ease(6)
    pole.turn += (turn - pole.turn) * ease(8)
    // Further ahead as it comes down, so that its end stays clear of the coat.
    const low = Math.sin(Math.min(1.2, pole.tilt))
    carried.place.set(.2 - .02 * low, .2 + .04 * low, -.32 - .1 * low)
    carried.turn.setFromEuler(aimed.set(-pole.tilt, .08 + pole.turn, 0))
    if (out) buoy.applyQuaternion(turnBack.copy(carried.turn).invert())
    const nod = ice ? nodOf(stage, pole.age, p.fish) : 0
    rod.pose(pole.long, out ? (p.bend ?? 0) + .16 * Math.max(0, nod - .3) : 0, out ? buoy.x : 0, out ? buoy.z : -1, nod)
    if (stage === 'playing' || stage === 'back') pole.wound += 8 * dt
    rod.wind(pole.wound)
    root.userData.tackle = { rod: { ...rod, model: item, long: pole.long }, palm: null }
  }
  function leftOnRod(p, still) {
    const stage = p.line, limb = limbs[0]
    for (const id in palms) palms[id].visible = false
    if (stage === 'playing' || stage === 'back') {
      const a = pole.wound, [left, up, front, round] = p.ice ? root.userData.tackle.rod.knob : [-.03, .138, -.064, .031]
      // The same lean that `bring` gives the rod.
      turnBack.copy(level.setFromAxisAngle(across, -chest.rotation.x)).multiply(carried.turn)
      knob.set(left, up - round * Math.sin(a), front + round * Math.cos(a)).applyQuaternion(turnBack).add(carried.place)
      pinchAt(knob, want.setFromEuler(euler.set(-.2, .3, -.95)), 1)
      return
    }
    // In winter the fish is on the snow.
    if (stage !== 'lifting' && stage !== 'caught' || !p.fish || p.ice) return
    const whole = palms[p.fish] ??= limb.fore.add(shadowed(fishHand(p.fish))).children.at(-1), { item, wrist } = whole.userData
    const lively = still || stage === 'lifting' ? 0 : Math.exp(-pole.age * .35) * Math.max(0, Math.sin(pole.age * 2.1)) ** 3
    whole.visible = true
    item.visible = stage === 'caught'
    root.userData.tackle.palm = item
    // In front of the chest, where everybody can see it.
    want.setFromEuler(euler.set(.1, .25 + .1 * lively * Math.sin(pole.age * 27), .05 + .05 * lively * Math.sin(pole.age * 23)))
    want.premultiply(level.setFromAxisAngle(across, -chest.rotation.x))
    join.copy(wrist)
    target.set(-.13, .29, -.43).add(tip.copy(join).applyQuaternion(want))
    reachFor(limb, target, aside.set(-.42, -1, .3))
    attach(limb, whole, want, join)
    limb.fist.visible = false
  }
  let besideLeg
  const lined = (...axes) => new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(...axes.map(a => new T.Vector3(...a))))
  const atSide = lined([0, 1, 0], [0, 0, -1], [-1, 0, 0]), onKnees = lined([0, 1, 0], [-1, 0, 0], [0, 0, 1])
  function holdFood(hand, { lying, seatYaw }) {
    const { kind, way, lips, level } = hand.userData, side = kind !== 'wrap', plate = kind === 'plate'
    const tug = reduced ? 0 : meal.tug, open = reduced || way === 'pop' ? 0 : meal.reach
    // Meet the left hand to open a packet, without tipping a drink.
    carried.place.set((side ? .15 : .19) - .1 * cheer - .04 * open, (lying ? .24 : side ? .335 : .31) + .13 * cheer + .025 * open, -.37 - .13 * cheer)
    carried.turn.setFromEuler(euler.set(plate ? level ? .04 : .2 : lying ? -.5 : 0, side ? .12 : .1, 0))
    if (kind === 'skewer') {
      // Carried upright, and held out low over the fire.
      carried.place.set(.2 - .06 * held, (lying ? .24 : .27) - .03 * held, -.35 - .09 * held)
      carried.turn.setFromEuler(euler.set(-.4 - 1.42 * held, .1 * (1 - held), -.06 * (1 - held)))
      lifted.turn.setFromEuler(euler.set(.5, 0, .95))
      lifted.place.set(0, .045, -.165).sub(sip.copy(lips).applyQuaternion(lifted.turn))
      return
    }
    if (kind === 'bar') {
      // The cassette player hangs beside the leg with its front outward. Whoever sits has it on their knees.
      const sits = seatYaw != null && !lying
      hand.userData.item.rotation.x = Math.PI
      carried.place.set(...(sits ? [.08, .29, -.27] : [.31, -.1, -.01]))
      carried.turn.copy(sits ? onKnees : atSide)
      return
    }
    if (kind === 'coil') {
      // Down at the side, clear of the leg.
      carried.place.set(.33, .08, -.06)
      carried.turn.setFromEuler(euler.set(.05, .5, 0))
      return
    }
    if (kind === 'handle') {
      // Down at the side, with the disc against the leg.
      carried.place.set(.31, -.09, -.02)
      carried.turn.copy(besideLeg ??= hanging([0, 0, -1], [.07, -1, 0]))
      return
    }
    if (kind === 'fish') {
      carried.place.set(.13, .29, -.4)
      carried.turn.setFromEuler(euler.set(.1, -.25, -Math.PI / 2 - .06))
      return
    }
    if (kind === 'grip') {
      // Ready at the hip, then held out ahead at the height of the eyes.
      carried.turn.setFromEuler(euler.set(0, .06, 0))
      lifted.turn.setFromEuler(euler.set(.07 * tug, .02, 0))
      lifted.place.set(.13, -.13, -.44 + .024 * tug)
      return
    }
    if (way === 'pop') {
      // Well out ahead, with its mouth up and away.
      lifted.turn.setFromEuler(euler.set(-.8 - .1 * tug, .05, .06))
      lifted.place.set(.1, -.17 + .013 * tug, -.4 + .025 * tug)
      return
    }
    if (way === 'soap') {
      lifted.turn.setFromEuler(euler.set(.1, .1, .08))
      lifted.place.set(0, .035, -.25).sub(sip.copy(lips).applyQuaternion(lifted.turn))
      return
    }
    // Tip each gulp about the rim so it stays against the lips.
    lifted.turn.setFromEuler(euler.set(...(way === 'drink' ? [1.7 + .09 * tug, .1, .05] : way === 'bag' ? level ? [.06, .1, 0] : [.25, .15, .2] : side ? [0, .72, plate ? -.6 : -.18] : [.8, 0, .1])))
    // A packet is only brought a little higher and nearer.
    if (way === 'bag') lifted.place.set(.1, -.3, -.34)
    else lifted.place.set(0, .045, -.155).sub(sip.copy(lips).applyQuaternion(lifted.turn))
    if (way === 'bite') lifted.place.z -= .024 * tug
  }
  let pinch, second
  const grown = new T.Quaternion(), straight = new T.Vector3(0, 1, 0)
  const pass = handoffHands(right.fore, meals, shadowed), passFrom = new T.Vector3(), meeting = new T.Vector3()
  let exchanging = false, resumeGrip = 0, passTurn = 0
  // Work in chest coordinates, undoing step sway, lean and any difference
  // between the player's heading and the line between the two walkers.
  function meetAt(aim, height, depth, edge = 0, bearingScale = 1) {
    const ahead = (aim.yaw ?? root.rotation.y) - root.rotation.y
    const bearing = Math.atan2(Math.sin(ahead), Math.cos(ahead)) * bearingScale
    level.copy(hips.quaternion).multiply(chest.quaternion).invert()
    turn.setFromAxisAngle(upward, bearing).premultiply(level)
    meeting.set(edge, height + (aim.dy ?? 0) / 2, -depth).applyQuaternion(turn)
      .sub(tip.copy(hips.position).applyQuaternion(level))
      .sub(tip.copy(chest.position).applyQuaternion(turnBack.copy(chest.quaternion).invert()))
  }
  function passTo(p, exchange) {
    const gift = p.handoff
    const grip = pass(gift, exchange, reduced)
    if (!grip) return
    const { reach, lift, open } = exchange, { arm, fore, fist } = right
    const paper = gift.k === 'roubles'
    // Start by bringing it up in front of the coat.
    target.set(.2 - (paper ? .114 : .175) * reach, .28 + .12 * reach - .02 * open, -.34 - .31 * reach)
    want.setFromEuler(euler.set((paper ? .2 : -.06) * (1 - reach) - chest.rotation.x,
      (paper ? -.4 : .2) * (1 - reach), .12 * open))
    join.copy(grip.userData.wrist)
    if (!reduced && gift.distance != null) {
      const { depth } = exchange
      // Lead a half-turn with the shoulders, and grasp opposite edges of paper.
      const face = smooth(gift.age, .25, .45) * (1 - smooth(gift.age, .69, .9))
      meetAt(gift, handHeight(p), depth, handoffEdge(gift, grip), face)
      want.slerp(turn, reach)
      target.lerp(tip.set(0, 0, Math.max(0, depth - .82)).applyQuaternion(turn).add(meeting), reach)
      meeting.add(tip.copy(join).applyQuaternion(turn))
    }
    target.add(tip.copy(join).applyQuaternion(want))
    wristAt(right, wristNow)
    if (gift.age < .33) wristNow.copy(passFrom)
    wristNow.lerp(target, lift)
    wristNow.z -= .09 * Math.sin(Math.PI * lift)
    reachFor(right, wristNow, aside.set(.6 * lift, -1, 1.1 - .85 * lift))
    // Turn the wrist as the elbow comes up, then follow it down again.
    grown.copy(arm.quaternion).multiply(fore.quaternion).multiply(grip.userData.hang ??= new T.Quaternion().setFromUnitVectors(tip.copy(join).normalize(), straight))
    attach(right, grip, grown.slerp(want, lift), join)
    if (!reduced && gift.distance != null && exchange.across && exchange.holding) {
      // The elbow solver stops at arm's length. Only the prop covers any
      // remaining gap. At the midpoint the receiver takes over its path.
      wristAt(right, wristNow)
      meeting.sub(wristNow).multiplyScalar(exchange.across)
        .add(tip.set(0, exchange.arc, 0).applyQuaternion(level))
      grip.userData.item.position.add(meeting.applyQuaternion(turn.copy(want).invert()))
    }
    fist.visible = false
  }

  // The left hand has a finger and thumb for small things. `busy` goes from 0,
  // where it hangs beside the body, to 1, where they meet at `place`.
  function pinchAt(place, turned, busy, limb = limbs[0]) {
    const { side, arm, fore } = limb
    if (side < 0 && !pinch) fore.add(pinch = shadowed(leftPinch()))
    if (side > 0 && !second) fore.add(second = shadowed(leftPinch(1)))
    const holds = side < 0 ? pinch : second
    join.copy(holds.userData.joint)
    wristAt(limb, wristNow)
    target.copy(place).add(tip.copy(join).applyQuaternion(turned))
    // Clear the front of the coat on the way.
    wristNow.lerp(target, busy).z -= .1 * Math.sin(Math.PI * busy)
    // The elbow points back while the arm hangs, and out once it is up.
    reachFor(limb, wristNow, aside.set(side * .6 * busy, -1, 1.1 - .85 * busy))
    // By then it is turned as asked. Before that it follows the forearm.
    grown.copy(arm.quaternion).multiply(fore.quaternion).multiply(holds.userData.hang ??= new T.Quaternion().setFromUnitVectors(tip.copy(holds.userData.joint).normalize(), straight))
    attach(limb, holds, grown.slerp(turned, T.MathUtils.smoothstep(busy, .2, .95)), join)
    holds.visible = true
    limb.fist.visible = false
  }
  // The left hand opens a new pack, or takes a piece out of the packet and
  // brings it to the mouth.
  const slant = new T.Quaternion().setFromEuler(new T.Euler(.4, .5, .3))
  const picking = new T.Quaternion().setFromEuler(new T.Euler(-.2, .25, -.95)), feeding = new T.Quaternion().setFromEuler(new T.Euler(.1, -1.15, -.1))
  function nibble(hand, { dip, carry, away, piece, reach, twist, open }) {
    if (hand.userData.piece && (morsel?.parent !== chest || morsel.userData.from !== hand)) {
      morsel?.removeFromParent()
      morsel = hand.userData.piece()
      morsel.userData.from = hand
      chest.add(morsel)
    }
    const busy = Math.max(dip * (1 - away), reach)
    const bit = morsel?.userData.from === hand ? morsel : null
    if (bit) {
      bit.userData.loaded?.(piece)
      bit.visible = piece || !!bit.userData.loaded && dip > 0 && busy > 0
    }
    if (busy <= 0) return
    // The packet's mouth in the frame of the chest.
    freshen(hand)
    snack.copy(hand.userData.lips).applyMatrix4(hand.matrixWorld)
    chest.worldToLocal(snack)
    lips.set(-.005, .042, -.165).applyQuaternion(head.quaternion).add(head.position)
    const between = snack.lerp(lips, carry)
    between.z -= .05 * Math.sin(Math.PI * carry)
    // The string of a party popper is pulled down, a wrapper aside.
    if (hand.userData.way === 'pop') between.y -= .1 * T.MathUtils.smoothstep(clock, swallow.pop, swallow.pop + .14) * reach
    else if (hand.userData.way !== 'fold' && hand.userData.way !== 'drink') between.x -= .05 * twist * reach
    if (bit?.visible) {
      // Dip the tip into the dish, not the fingers. Straighten the empty
      // utensil again as the hand leaves the mouth.
      const { tip: long = 0 } = bit.userData, dive = 1.35 * carry * (1 - away)
      bit.quaternion.copy(slant).premultiply(turnBack.setFromAxisAngle(across, long ? -dive : 0))
      if (long) {
        between.y += long * Math.cos(dive) - .055 * (1 - carry)
        between.z -= long * Math.sin(dive)
      }
    }
    want.copy(picking).slerp(feeding, carry)
    if (hand.userData.way === 'drink') want.premultiply(turnBack.setFromAxisAngle(upward, -.88 * twist * reach))
    pinchAt(between, want, busy)
    if (bit?.visible) {
      freshen(pinch)
      chest.worldToLocal(bit.position.setFromMatrixPosition(pinch.matrixWorld))
    }
    pinch.userData.torn.visible = reach > .3 && open && tears(hand.userData.id)
  }
  // Draw the arm back for a throw, then swing it forward and let go. A gentle
  // toss comes from beside the hip, a hard one goes over the shoulder, and the
  // back turns with it. A burr is flicked from in front of the face instead.
  let drawn = 0, flung = Infinity, might = 1, flicked = Infinity
  const swingTime = .42, flicking = p => p.finds === 'burs' && (drawn > .1 || flicked < .4)
  const [back, front, done] = [[[.36, -.02, .2], [.43, .72, .17]], [[.17, .4, -.52], [.1, .56, -.52]], [[.16, .52, -.44], [.02, .22, -.42]]].map(ends => ends.map(p => new T.Vector3(...p)))
  const partWay = (ends, f, to) => to.lerpVectors(...ends, f), from = new T.Vector3()
  let cast, released
  function wring() {
    const f = flung / swingTime
    const wound = f < 1 ? (cast?.wound ?? might) * (1 - smooth(f, 0, .4)) : smooth(drawn, .4, 1)
    const past = f < 1 ? might * smooth(f, .1, .45) * (1 - smooth(f, .6, 1)) : 0
    return .38 * past - .42 * wound
  }
  // Interpolating the wrist straight from hip to shoulder crosses the line
  // the elbow bends around. Rotate the upper arm and hinge instead.
  function drawSnow() {
    const { arm, fore } = right, lift = smooth(drawn, 0, .35), over = smooth(drawn, .4, 1)
    arm.quaternion.slerp(turn.slerpQuaternions(byHip, cocked, over), lift)
    fore.rotation.x = T.MathUtils.lerp(fore.rotation.x, .61 + 1.17 * over, lift)
    // Turn the palm forwards around the forearm, keeping the wrist seated.
    want.setFromAxisAngle(across, -1.42).premultiply(turn.setFromAxisAngle(upward, 1.25 * over))
    const angle = snowball.quaternion.angleTo(want)
    snowball.quaternion.rotateTowards(want, Math.max(angle * lift, angle - .55))
    seat(snowball)
  }
  function castSnow(p) {
    const { arm, fore } = right, f = flung / swingTime
    // Start where the last packet left the arm, even for a quick click.
    // The elbow straightens after the shoulder comes forward.
    byArm(right, 1 - smooth(f, .63, 1), () => {
      want.slerpQuaternions(underhand, overhand, might)
      const pitch = T.MathUtils.clamp(p.pitch + chest.rotation.x, -.6, .6)
      want.premultiply(turn.setFromAxisAngle(across, -pitch))
      arm.quaternion.slerpQuaternions(cast.arm, want, smooth(f, 0, .38))
      arm.quaternion.slerp(acrossChest, smooth(f, .28, .71))
      fore.rotation.x = T.MathUtils.lerp(cast.bend, .58 - .24 * might, smooth(f, .07, .42)) + .5 * smooth(f, .42, .71)
    })
    // The flying ball is already visible to friends. Only the fingers
    // follow it, unfolding from the same grip as the hand turns over.
    if (!released) {
      released = group(fore)
      released.add(snowball.children[0].clone())
      grips.push(released.children[0])
    }
    released.visible = true
    const open = smooth(f, 0, .26) * (1 - smooth(f, .64, 1))
    letOpen(released, open)
    want.setFromAxisAngle(across, -1.42 + .24 * open).premultiply(turn.setFromAxisAngle(upward, .24 + 1.18 * might))
    released.quaternion.slerpQuaternions(cast.hand, want, smooth(f, 0, .48))
    seat(released, snowball.userData.wrist)
  }
  function throwing(limb) {
    const f = flung / swingTime
    wristAt(limb, wristNow)
    if (f < 1) {
      const early = f < .4
      partWay(early ? back : front, might, target).lerp(partWay(early ? front : done, might, from), early ? T.MathUtils.smoothstep(f, 0, .4) : T.MathUtils.smoothstep(f, .4, .75))
      wristNow.lerp(target, 1 - T.MathUtils.smoothstep(f, .7, 1))
    } else wristNow.lerp(partWay(back, T.MathUtils.smoothstep(drawn, .4, 1), target), Math.min(1, drawn / .35))
    const far = f < 1 ? might * (1 - T.MathUtils.smoothstep(f, 0, .5)) : T.MathUtils.smoothstep(drawn, .4, 1)
    reachFor(limb, wristNow, aside.set(.5 + .5 * far, -.8, .3 + .4 * far))
  }
  // Kneel to a cat and stroke its head. In your own view you only lean over,
  // so the figure also takes the last step towards it.
  let stoop = 0, strokes = 0
  const pet = new T.Vector3()
  function strokeCat(limb) {
    const { arm, fore } = limb
    freshen(chest)
    chest.worldToLocal(spot.set(pet.x, pet.y + .03 + (reduced ? 0 : .02 * Math.sin(5 * strokes)), pet.z))
    if (!reduced) spot.z += .05 * Math.cos(5 * strokes)
    atRest[0].copy(arm.quaternion)
    atRest[1].copy(fore.quaternion)
    reachFor(limb, spot, aside.set(.5 * limb.side, -.6, .5))
    stretched[0].copy(arm.quaternion)
    stretched[1].copy(fore.quaternion)
    arm.quaternion.slerpQuaternions(atRest[0], stretched[0], stoop)
    fore.quaternion.slerpQuaternions(atRest[1], stretched[1], stoop)
  }
  // Both hands on something heavy. Low things take a deep bend.
  let heave = 0, low = 0, lean = 0
  const held2 = [new T.Vector3(), new T.Vector3()]
  function hold() {
    freshen(chest)
    limbs.forEach((limb, i) => {
      const { arm, fore, side } = limb
      chest.worldToLocal(spot.copy(held2[side === 1 ? 1 : 0]))
      atRest[0].copy(arm.quaternion)
      atRest[1].copy(fore.quaternion)
      reachFor(limb, spot, aside.set(.45 * side, -1, .35))
      stretched[0].copy(arm.quaternion)
      stretched[1].copy(fore.quaternion)
      arm.quaternion.slerpQuaternions(atRest[0], stretched[0], heave)
      fore.quaternion.slerpQuaternions(atRest[1], stretched[1], heave)
    })
  }
  // On a sled: the boots on the bar in front, or the heels in the snow, and the
  // rope in both mittens. Whoever sits behind holds on to the one in front.
  let dug = 0, kicks = 0, swerve = 0, heading = 0
  function sitOnSled(p, dt, still) {
    // Your own coat and head are too close to see. Only their shadow falls beside you.
    if (own) view.hollow()
    const ease = rate => still ? 1 : 1 - Math.exp(-rate * dt), leads = p.ride === p.slot, disc = !!p.disc
    const turned = Math.atan2(Math.sin(heading - p.seatYaw), Math.cos(heading - p.seatYaw)) / Math.max(.008, dt)
    heading = p.seatYaw
    swerve += ((p.turn ?? p.lean ?? T.MathUtils.clamp(turned, -1, 1)) - swerve) * ease(6)
    dug += ((p.heels ? 1 : 0) - dug) * ease(10)
    kicks = p.pushing || p.feet ? kicks + dt * 7 : 0
    root.rotation.set(p.tip ?? 0, yaw, p.bank ?? 0)
    hips.position.set(0, (disc ? discHigh : sledHigh) + .115, disc ? .03 : leads ? .06 : 0)
    // Upright, whatever the hill does, and a little into the turn.
    chest.rotation.x = (disc ? leads ? .2 : -.08 : leads ? .13 : .03) - .55 * (p.tip ?? 0) + .12 * dug
    chest.rotation.z = -.16 * swerve - .5 * (p.bank ?? 0)
    head.rotation.z = -.6 * chest.rotation.z
    for (const { side, leg, shin, foot } of limbs) {
      const kick = kicks ? Math.max(0, Math.sin(kicks + (side > 0 ? Math.PI : 0))) : 0, out = Math.max(dug, kick * .8)
      // On the disc the knees come up and the heels stay just off the snow.
      const [up, bend, wide, toe] = disc ? leads ? [2.2, 1.02, .2, .62] : [1.98, 1.2, .5, .5] : leads ? [2.02, .52, .06, .5] : [1.86, .3, .42, .1]
      const thigh = T.MathUtils.lerp(up, disc ? 2.02 : 1.62, out), calf = T.MathUtils.lerp(bend, (disc ? .92 : .62) - .5 * kick, out)
      leg.rotation.set(thigh, 0, side * T.MathUtils.lerp(wide, disc ? .34 : .4, out))
      shin.rotation.x = calf - thigh
      foot.rotation.x = -calf + T.MathUtils.lerp(toe, .75 - .6 * kick, out)
    }
    return leads
  }
  const reins = new T.Vector3()
  function holdOn(limb, leads, disc) {
    if (disc && leads) reins.set(limb.side * .052 - .03 * swerve, .07 + .02 * dug, -.35)
    else if (leads) reins.set(limb.side * .115 - .05 * swerve, .235 + .03 * dug + .02 * limb.side * swerve, -.4)
    else reins.set(limb.side * .17, .2, -.36)
    reachFor(limb, reins, aside.set(limb.side * .7, -1, .25))
  }
  // The frame moves with the rider. Keep both soles on the pedals even
  // while coasting, and turn the mittens with the sloping handlebar stem.
  const playPose = rideBody({ root, hips, chest, head, limbs, stand, reachFor })
  const bikes = []
  let bicycle
  // Use the wheel as an odometer. The local rider gets a mutable bike and
  // friends get wrapped angles without a speed. Both can walk backwards.
  let pushSide = 0, pushWheel, pushYaw, walked = 0
  function pushSteps({ push, wheel, pitch }, dt, snap) {
    const first = snap || pushSide !== push
    const change = wheel - pushWheel
    // On a tight turn the person on the outside walks a little further.
    const along = first ? 0 : .345 * Math.atan2(Math.sin(change), Math.cos(change)) + besideBike * push * (yaw - pushYaw)
    pushSide = push
    pushWheel = wheel
    pushYaw = yaw
    walked = first ? 0 : walked - along
    // Work on a straight section of the slope in the frame of the bicycle.
    const grade = Math.tan(pitch)
    return steps.walk({ x: 0, z: walked, dx: 0, dz: -along, dt, facing: 0, snap: first,
      ground: (_, z) => T.MathUtils.clamp((walked - z) * grade, -.33, .33) })
  }
  function guideBike(p, gait) {
    const { push, pitch, lean, steer } = p.cycle
    // The bars reach further ahead on a descent. Step up alongside them
    // and bend at the waist, leaving the rider's legs below the hips.
    const down = Math.max(0, -pitch), up = Math.max(0, pitch)
    const x = besideBike * push, z = .12 - .79 * down + .1 * up, y = -z * Math.tan(pitch)
    // Leave room for the elbow when the grip comes up close to the shoulder.
    const out = push * .25 * T.MathUtils.smoothstep(Math.abs(pitch), .28, .46)
    const { hips: step, feet, swing } = gait
    hips.position.set(x + step.x, y + step.y, z)
    hips.rotation.set(0, step.twist, step.roll)
    chest.position.set(0, 0, 0)
    chest.rotation.set(-.16 + .2 * up - .46 * Math.min(1, 2 * down), -step.twist, -step.roll - out)
    head.rotation.x = -.63 * p.pitch - chest.rotation.x
    head.rotation.z = out
    for (const [i, limb] of limbs.entries()) {
      const foot = feet[i]
      stand(limb, { x: x + foot.x, y: y + foot.y, z: z + foot.z, yaw: foot.yaw, tip: foot.tip - pitch })
      if (limb.side === push) {
        limb.arm.rotation.set(.4 * swing[1 - i] - chest.rotation.x, 0, push * .12)
        limb.fore.rotation.set(.26 + .35 * gait.pace, 0, 0)
      } else {
        // The left hand holds the right grip, or vice versa.
        turn.copy(hips.quaternion).multiply(chest.quaternion).invert()
        cycleGrip(push, steer, target).applyEuler(euler.set(pitch, 0, lean)).sub(hips.position).applyQuaternion(turn)
        reachFor(limb, target, aside.set(-.6 * push, -1, .6), handDown)
      }
    }
  }
  function pedal(p, gait) {
    const { id, steer, wheel, crank, pitch, lean, push } = p.cycle
    if (own) view.hollow()
    else {
      bicycle = bikes[id] ??= cycleModel(root, cycleTints[id])
      bicycle.visible = true
      bicycle.pose({ x: 0, y: 0, z: 0, yaw: 0, steer, crank, wheel, pitch: push ? pitch : 0, lean: push ? lean : 0 })
    }
    if (push) return guideBike(p, gait)
    root.rotation.set(pitch, yaw, lean)
    hips.position.set(0, 1.018, .205)
    hips.rotation.set(0, 0, 0)
    chest.position.set(0, 0, -.024)
    chest.rotation.set(-.45, 0, 0)
    head.rotation.x = .45 - .63 * p.pitch - .5 * pitch
    head.rotation.z = -.6 * lean
    turn.copy(chest.quaternion).invert()
    for (const limb of limbs) {
      const { side } = limb
      cyclePedal(side, crank, target)
      stand(limb, { x: target.x, y: target.y + ankleHeight + .012, z: target.z + .055 }, .07, .22)
      cycleGrip(side, steer, target).sub(hips.position).sub(chest.position).applyQuaternion(turn)
      reachFor(limb, target, aside.set(.8 * side, -1, .5), handDown)
    }
  }
  let puffed = 0, squared = .55, headTurn = 0, looked = 0
  const follow = new T.Vector3()
  const steps = footwork(reduced)
  let yaw = 0,
    phase = 0,
    pace = 0,
    rush = 0,
    climbed = 0,
    falling = 0,
    landed = Infinity,
    breath = 0,
    duck = 0,
    immersion = 0,
    sunk = 0,
    treading = 0,
    flip = 0,
    fallen = 0,
    swept = 0,
    rising = 0,
    previous = null
  // Stretch the right arm out towards a spot in the world. It can't reach
  // round behind the back.
  const spot = new T.Vector3(), above = new T.Vector3(), across2 = new T.Vector3(), wristJoin = new T.Vector3()
  const atRest = [new T.Quaternion(), new T.Quaternion()], stretched = [new T.Quaternion(), new T.Quaternion()]
  const thumbUp = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), .62)
  function pointAt(limb, { x, y, z, lift, grade }) {
    const { arm, fore } = limb
    freshen(chest)
    // Swimmers lean over, so judge what is behind by the way they face.
    root.worldToLocal(spot.set(x, y, z)).y -= 1.4
    lift *= 1 - T.MathUtils.smoothstep(spot.z / spot.length(), .35, .75)
    if (lift < .01) return false
    chest.worldToLocal(spot.set(x, y, z)).sub(arm.position).normalize()
    if (!finger) {
      fore.add(finger = shadowed(openHand(true)))
      finger.name = 'pointing hand'
    }
    laserMount(finger, grade)
    atRest[0].copy(arm.quaternion)
    atRest[1].copy(fore.quaternion)
    reachFor(limb, target.copy(spot).multiplyScalar(.575).add(arm.position), aside.set(.35, -1, .25))
    // The back of the hand is up, or towards the face with the arm overhead.
    above.set(0, 1, 0)
    if (Math.abs(spot.y) > .97) above.set(0, 0, spot.y)
    above.addScaledVector(spot, -spot.dot(above)).normalize()
    want.setFromRotationMatrix(basis.makeBasis(across2.crossVectors(spot, above), spot, above)).multiply(thumbUp)
    attach(limb, finger, want, wristJoin)
    stretched[0].copy(arm.quaternion)
    stretched[1].copy(fore.quaternion)
    arm.quaternion.slerpQuaternions(atRest[0], stretched[0], lift)
    fore.quaternion.slerpQuaternions(atRest[1], stretched[1], lift)
    return lift > .16
  }
  // Put an ankle where the foot stands, in the frame of the figure, with the knee ahead.
  const hipTurn = new T.Quaternion(), footTurn = new T.Quaternion(), ankle = new T.Vector3(), knee = new T.Vector3(), footAngles = new T.Euler(0, 0, 0, 'YXZ')
  function stand({ side, leg, shin, foot }, { x, y, z, yaw = 0, tip = 0 }, rise = 0, wide = .1) {
    hipTurn.copy(hips.quaternion).invert()
    ankle.set(x, y, z).sub(hips.position).applyQuaternion(hipTurn).sub(leg.position)
    const { d, along, bend } = kneeBend(ankle.x, ankle.y, ankle.z)
    ankle.normalize()
    // Seated, the knees point up. They turn out a little with the foot.
    knee.set(side * wide - .5 * Math.sin(yaw), rise, -1).applyQuaternion(hipTurn)
    knee.addScaledVector(ankle, -knee.dot(ankle)).normalize()
    const off = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2)), [i, j, k] = axes
    j.copy(ankle).multiplyScalar(-along).addScaledVector(knee, -off).normalize()
    k.copy(knee).multiplyScalar(-1)
    k.addScaledVector(j, -k.dot(j)).normalize()
    leg.quaternion.setFromRotationMatrix(basis.makeBasis(i.crossVectors(j, k), j, k))
    shin.rotation.set(-bend, 0, 0)
    foot.quaternion.copy(hips.quaternion).multiply(leg.quaternion).multiply(shin.quaternion).invert().multiply(footTurn.setFromEuler(footAngles.set(-tip, yaw, 0)))
    // The toes stay flat while the heel is up.
    foot.userData.toe = Math.max(0, tip) * .8
    return d
  }
  // From one way of standing, sitting or lying to another the body moves over.
  const moved = [hips, chest, ...limbs.flatMap(l => [l.leg, l.shin, l.foot, l.arm, l.fore])], before = moved.map(() => new T.Quaternion()), wasAt = new T.Vector3()
  let stance = '', origin = '', shift = 0, taking = 0
  // Snow follows the animated ankle up to just below the knee, including
  // the swing of a raised boot. Its lateral axis keeps the heading as it
  // rolls onto the toe. The scene may not have drawn this pose yet.
  root.userData.snowBoots = visit => {
    if (!previous || stance !== 'standing') return
    for (let node = root; node; node = node.parent) if (!node.visible) return
    hips.updateWorldMatrix(true, false)
    for (const { leg, shin, foot, side } of limbs) {
      leg.updateWorldMatrix(false, true, true)
      const boot = foot.matrixWorld.elements, calf = shin.matrixWorld.elements
      visit(boot[12], boot[13], boot[14],
        calf[12] - .04 * calf[4], calf[13] - .04 * calf[5], calf[14] - .04 * calf[6],
        Math.atan2(-boot[2], boot[0]), side)
    }
    // Leave the coat and the other joints due for their normal update.
    root.matrixWorldNeedsUpdate = true
  }
  const quickly = new Set(['standing', 'jumping', 'flipping'])
  // Called before the next pose is made, while the body is still as it was drawn last.
  function recall(now, p, still) {
    // Soles, a seat and a pillow are at different heights, and the body must not go along.
    const from = p.lying ? 'pillow' : p.seatYaw != null ? 'seat' : 'soles', leaves = from !== origin
    origin = from
    if (now === stance && !leaves) return
    moved.forEach((node, i) => before[i].copy(node.quaternion))
    wasAt.copy(hips.position)
    if (leaves && !still) {
      wasAt.applyQuaternion(root.quaternion).add(root.position)
      root.position.copy(p)
      follow.copy(p)
      wasAt.sub(root.position).applyQuaternion(turn.copy(root.quaternion).invert())
    }
    // Feet are soon on the ground after a jump.
    taking = quickly.has(now) && quickly.has(stance) ? .12 : .34
    shift = still || !stance ? 0 : 1
    stance = now
  }
  function moveOver(dt) {
    if (!shift) return
    shift = Math.max(0, shift - dt / taking)
    const k = T.MathUtils.smoothstep(shift, 0, 1)
    moved.forEach((node, i) => node.quaternion.slerp(before[i], k))
    hips.position.lerp(wasAt, k)
  }
  // Anything that friends do on their own screen shows here as something in their hands.
  let doing = null, engaged = 0, paper, handset, satchel, lamp
  const lowered = { map: .62, phone: .8, bag: .95, pc: .5, rail: .02, away: .92 }
  const doubled = new T.Vector3(), tap = new T.Vector3()
  const holdsPaper = [-1, 1].map(side => new T.Quaternion().setFromEuler(new T.Euler(-.75, side * -.35, side * 1.05)))
  const taps = new T.Quaternion().setFromEuler(new T.Euler(-.5, .1, -.75)), rummages = new T.Quaternion().setFromEuler(new T.Euler(-.1, 0, -.9))
  const phoneAt = { low: pose([.085, .335, -.33], [-.62, .12, .04]), flat: pose([.07, .33, -.3], [-.7, .1, .04]) }
  phoneAt.high = phoneAt.low
  function byArm(limb, share, move) {
    const { arm, fore } = limb
    atRest[0].copy(arm.quaternion)
    atRest[1].copy(fore.quaternion)
    move()
    stretched[0].copy(arm.quaternion)
    stretched[1].copy(fore.quaternion)
    arm.quaternion.slerpQuaternions(atRest[0], stretched[0], share)
    fore.quaternion.slerpQuaternions(atRest[1], stretched[1], share)
  }
  // A spot in front of the figure, for its chest.
  function fromRoot(x, y, z) {
    freshen(chest)
    return chest.worldToLocal(root.localToWorld(spot.set(x, y, z)))
  }
  const smooth = T.MathUtils.smoothstep
  function occupy(p, carrying, still) {
    const share = smooth(engaged, 0, 1), t = still ? 0 : breath, [left, right] = limbs
    const using = kind => engaged > .02 && doing === kind
    if (paper) paper.visible = false
    if (handset) handset.visible = false
    if (satchel) satchel.visible = false
    if (using('map')) {
      if (!paper) chest.add(paper = story() ? mapperInBoth() : paperMap())
      const open = smooth(engaged, .35, 1)
      paper.visible = engaged > .25
      paper.userData.open(open, .006 * Math.sin(1.1 * t))
      paper.position.set(0, .3 + .05 * share + .004 * Math.sin(1.75 * t), -.3 - .1 * share)
      paper.rotation.set(-.86 - chest.rotation.x, 0, .03 * Math.sin(.6 * t))
      for (const limb of limbs) {
        paper.userData.edge(limb.side, open, doubled).applyEuler(paper.rotation).add(paper.position)
        pinchAt(doubled, holdsPaper[limb.side < 0 ? 0 : 1], share, limb)
      }
    } else if (using('phone')) {
      if (!handset) right.fore.add(handset = shadowed(phoneHand()))
      handset.visible = engaged > .2
      right.fist.visible = !handset.visible
      byArm(right, share, () => bring(right, handset, phoneAt, 1 - share, p.lying))
      // The other thumb types a little and waits a little.
      const wait = smooth(Math.sin(.7 * t), -.4, .1), on = Math.max(0, Math.sin(7.3 * t)) * wait
      tap.set(.05 + .02 * Math.sin(1.9 * t), .35 + .022 * Math.sin(2.7 * t), -.295 + .022 * (1 - on) + .05 * (1 - wait))
      if (!p.lying) pinchAt(tap, taps, share, left)
    } else if (using('bag')) {
      if (!satchel) chest.add(satchel = openBag())
      satchel.visible = engaged > .15
      satchel.position.set(-.015, .13 - .12 * (1 - share), -.27)
      satchel.rotation.set(.12 - .5 * chest.rotation.x, .1, .02 * Math.sin(3.7 * t))
      pinchAt(doubled.set(-.155, .005, .0).applyEuler(satchel.rotation).add(satchel.position), rummages, share, left)
      // The right hand feels about inside.
      byArm(right, share, () => reachFor(right, target.set(.035 + .035 * Math.sin(2.3 * t), .2 + .035 * Math.sin(3.9 * t), -.265 + .015 * Math.cos(3.1 * t)), aside.set(.75, -.6, .35)))
    } else if (using('pc')) {
      for (const limb of limbs) {
        const key = Math.max(0, Math.sin(11 * t + 2.1 * limb.side)) * smooth(Math.sin(.9 * t + limb.side), -.5, .2)
        doubled.copy(fromRoot(limb.side * .105 + .02 * Math.sin(1.3 * t + limb.side), .925 - .016 * key, -.4))
        byArm(limb, share, () => reachFor(limb, doubled, aside.set(limb.side * .7, -1, .4)))
      }
    } else if (using('rail')) {
      // A finger follows the line from station to station.
      root.updateWorldMatrix(true, false)
      root.localToWorld(doubled.set(-.06 + .24 * Math.sin(.55 * t), 1.36 + .12 * Math.sin(.31 * t + 1), -.74))
      pointAt(right, { x: doubled.x, y: doubled.y, z: doubled.z, lift: share })
      finger.visible = share > .16
      if (finger.visible) right.fist.visible = false
    } else if (using('shade')) {
      // A flat hand over the brow.
      const limb = carrying ? left : right, { side } = limb
      byArm(limb, share, () => {
        want.setFromRotationMatrix(basis.makeBasis(tip.set(.1, 0, -side), doubled.set(-side, 0, -.1), above.set(0, side, 0))).premultiply(head.quaternion)
        target.set(side * .175, .138, -.2).applyQuaternion(head.quaternion).add(head.position)
        reachFor(limb, target, aside.set(side * .9, -.7, .1))
      })
    }
  }
  // The flashlight points where they look. A hand that is free holds it.
  const lights = {}, lens = new T.Vector3()
  let shining = null
  function holdTorch(limb, p, share) {
    const { side } = limb, whole = lights[side] ??= limb.fore.add(new T.Group()).children.at(-1)
    if (!whole.children.length) {
      const held = shadowed(torchHand())
      held.scale.x = side
      whole.add(held)
      whole.userData.wrist = held.userData.wrist.clone().multiply(tip.set(side, 1, 1))
    }
    whole.visible = true
    shining = whole
    limb.fist.visible = false
    byArm(limb, share, () => {
      want.setFromEuler(euler.set(-Math.PI / 2 - .8 * T.MathUtils.clamp(p.pitch, -.9, .9), 0, 0)).premultiply(level.setFromAxisAngle(across, -chest.rotation.x))
      join.copy(whole.userData.wrist)
      target.set(side * .1, .26, -.3).add(tip.copy(join).applyQuaternion(want))
      reachFor(limb, target, aside.set(side * .5, -1, .35))
      attach(limb, whole, want, join)
    })
  }
  // The hand that opens, takes, lights or pours, and whoever is stroked that is no cat.
  let stretch = 0
  const useAt = new T.Vector3()
  function useHand(limb, share) {
    freshen(chest)
    chest.worldToLocal(spot.copy(useAt)).sub(limb.arm.position)
    // The fingertips get there, not the wrist.
    const far = spot.length()
    spot.multiplyScalar(Math.max(.2, far - .13) / far).add(limb.arm.position)
    byArm(limb, share, () => reachFor(limb, target.copy(spot), aside.set(.5 * limb.side, -1, .3)))
  }
  // On their knees at an edge, with a hand down to a friend. The back bends as far as that arm
  // needs, and the other one props them up.
  let lending = 0, stooped = 0
  function lend(p, dt, still, yaw) {
    const on = p.up === 'hand' && !!p.use && !p.climbing && !p.jumping
    lending += ((on ? 1 : 0) - lending) * (still ? 1 : 1 - Math.exp(-dt * 5))
    if (lending < .004) return void (lending = stooped = 0)
    hips.position.z -= .12 * lending
    joint.copy(useAt).sub(root.position).applyAxisAngle(upward, -yaw).sub(hips.position).sub(chest.position)
    let bent = chest.rotation.x
    while (bent > -1.85 && Math.hypot(joint.x - shoulderX, joint.y - shoulderY * Math.cos(bent), joint.z - shoulderY * Math.sin(bent)) > upperArm + foreArm + .06) bent -= .06
    stooped += (bent - stooped) * (still ? 1 : 1 - Math.exp(-dt * 7))
    chest.rotation.x = T.MathUtils.lerp(chest.rotation.x, stooped, lending)
    head.rotation.x = T.MathUtils.lerp(head.rotation.x, T.MathUtils.clamp(-p.pitch - chest.rotation.x, -.6, .85), lending)
  }
  function prop(limb) {
    freshen(chest)
    spot.set(limb.side * .3, .06, -.5).applyAxisAngle(upward, root.rotation.y).add(root.position)
    chest.worldToLocal(spot)
    byArm(limb, lending, () => reachFor(limb, target.copy(spot), aside.set(limb.side, -.2, .5)))
  }
  // Hang from a bar with both hands. `bar` is its height above the soles and
  // `lift` goes from straight arms to the chin over the bar. The figure's arms
  // are a little short, so the body follows the hands.
  function hangFrom(bar, lift, heading) {
    chest.rotation.x = -.05
    hips.position.y = bar - .55 + .43 * lift - .499 - chest.position.y
    hips.position.z = .2 - barAhead
    for (const limb of limbs) {
      const { ahead = barAhead, drop = 0 } = rungReach(root.position, heading, limb.side) ?? {}
      target.set(limb.side * .26, bar - drop - hips.position.y - chest.position.y, -ahead - hips.position.z).applyAxisAngle(across, .05)
      reachFor(limb, target, aside.set(limb.side * .7, -1, .15))
    }
  }
  // Hands and boots on the holds they have been told to be on. The body goes along smoothly, and a
  // hand or a boot that has a new hold swings over to it.
  const onRock = Array.from({ length: 4 }, () => ({ from: new T.Vector3(), to: new T.Vector3(), at: new T.Vector3(), t: 1 }))
  const local = onRock.map(() => new T.Vector3()), joint = new T.Vector3(), nearer = new T.Vector3(), passing = .2
  const swung = { x: 0, z: 0 }
  let loose = 0
  function onHolds(p, dt, still) {
    const [wall, ...cm] = p.grip, nx = Math.sin(wall), nz = Math.cos(wall), { x, z } = p.by ?? { x: 0, z: 0 }
    onRock.forEach((h, i) => {
      // A tree in the wind takes its holds along.
      for (const v of [h.from, h.to, h.at]) v.set(v.x + x - swung.x, v.y, v.z + z - swung.z)
      spot.set(p.x + cm[3 * i] / 100, p.y + cm[3 * i + 1] / 100, p.z + cm[3 * i + 2] / 100)
      if (still || !previous) {
        h.at.copy(spot)
        h.to.copy(spot)
        h.t = 1
      } else if (!previous.grip || h.to.distanceTo(spot) > .03) {
        // The first hold is reached from where the hand or the boot was drawn.
        if (!previous.grip) h.at.setFromMatrixPosition((i < 2 ? limbs[i].fist : limbs[i - 2].foot).matrixWorld)
        h.from.copy(h.at)
        h.to.copy(spot)
        h.t = 0
      }
    })
    Object.assign(swung, { x, z })
    freshen(root)
    onRock.forEach((h, i) => {
      if (h.t < 1) {
        h.t = Math.min(1, h.t + dt / passing)
        h.at.lerpVectors(h.from, h.to, h.t * h.t * (3 - 2 * h.t))
      }
      const off = .1 * Math.sin(Math.PI * h.t)
      root.worldToLocal(local[i].set(h.at.x + nx * off, h.at.y, h.at.z + nz * off))
    })
    const [lh, rh, lf, rf] = local
    // Lean with the wall.
    const tilt = T.MathUtils.clamp(Math.atan2(lf.z + rf.z - lh.z - rh.z, Math.max(.6, lh.y + rh.y - lf.y - rf.y)), -.35, .8)
    chest.rotation.set(-.8 * tilt, 0, 0)
    hips.rotation.set(0, 0, 0)
    hips.position.set(0, .9, 0)
    chest.position.set(0, 0, 0)
    // The arms of the figure are shorter than those of the climber, so the body follows the hands.
    // Once both boots are up on the edge as well, the hands let go and the legs straighten.
    const up = Math.min(lf.y, rf.y) > Math.min(lh.y, rh.y) - .12
    loose += (up - loose) * (still ? 1 : 1 - Math.exp(-dt * 9))
    for (let pass = 0; pass < 4; pass++) limbs.forEach(({ side }, i) => {
      joint.set(side * shoulderX, shoulderY, 0).applyAxisAngle(across, chest.rotation.x).add(hips.position)
      nearer.copy(local[i]).sub(joint)
      // The palm, and not the wrist, lies on the rock.
      const over = nearer.length() - (upperArm + foreArm + .03) - loose
      if (over > 0 && onRock[i].t > .5) hips.position.addScaledVector(nearer.normalize(), .7 * over)
    })
    // The body comes over from the way it stood.
    if (shift) {
      const k = smooth(shift, 0, 1)
      hips.position.lerp(wasAt, k)
      chest.quaternion.slerp(before[1], k)
    }
    limbs.forEach((limb, i) => {
      const { side } = limb
      joint.copy(local[i]).sub(hips.position).applyQuaternion(turn.copy(chest.quaternion).invert())
      joint.z += .05
      reachFor(limb, joint, aside.set(side * .55, -1, .3))
      // The toes stand on the hold, the heel hangs out a little, and the knees go to the sides.
      // Of whoever has no strength left, the leg below begins to sew like a machine.
      const { x, y, z } = local[2 + i], sewing = p.weak && !reduced && (i ? rf.y < lf.y : lf.y <= rf.y) ? Math.sin(36 * breath) : 0
      stand(limb, { x: x - .05 * side, y: y + .1 + .014 * sewing, z: z + .15, yaw: -.5 * side, tip: -.12 - .1 * sewing }, .9, 2.4)
    })
  }
  // Critically damped tracking of the latest sample. Integrate two cascaded
  // filters together, without predicting through a wall. They take 20 ms each
  // at 25 Hz, and longer for the fewer samples that come through a server.
  function track(target, dt, rate) {
    const t = dt * rate, decay = Math.exp(-t)
    root.position.multiplyScalar(decay).addScaledVector(follow, t * decay).addScaledVector(target, 1 - (1 + t) * decay)
    follow.lerp(target, 1 - decay)
  }
  // What shows on the face.
  let moods, idle = 0, was = ''
  const skull = new T.Vector3(), low3 = { x: 0, y: -.3, d: .4 }
  function feel(p, dt, { slot, wave, aim, carrying, now, grasp, strike, still, eye }) {
    moods ??= feelings(slot + 1, reduced)
    // Nobody who moves or looks about is asleep.
    const doesNow = [p.x, p.z, p.yaw, p.pitch, p.seatYaw, p.busy, p.food || p.apparel, p.sweep].join()
    idle = doesNow === was ? idle + dt : 0
    was = doesNow
    const yawNow = root.rotation.y + hips.rotation.y + chest.rotation.y + head.rotation.y, pitchNow = chest.rotation.x + head.rotation.x, prone = p.lying || p.swimming && treading < .5
    skull.set(0, neckY + .13, -.05).applyQuaternion(chest.quaternion).add(chest.position).applyQuaternion(hips.quaternion).add(hips.position)
    skull.applyAxisAngle(upward, root.rotation.y).add(root.position)
    const look = to => toward(skull, yawNow, pitchNow, to), { way } = p.food ? food(p.food) : {}
    const share = smooth(engaged, .4, 1), eats = carrying && p.eating, raised = eats ? smooth(p.finds ? raise : meal.raise, .55, .95) : 0, drinks = way === 'drink', angling = carrying && p.food === rodId
    let watch = null, reading = 0
    if (prone || doing === 'away' && share) watch = null
    else if (doing === 'map' && share) [watch, reading] = [{ x: 0, y: -.3 }, .5]
    else if (doing === 'phone' && share) [watch, reading] = [{ x: -.12, y: -.32 }, .13]
    else if (doing === 'bag' && share) watch = { x: -.05, y: -.38 }
    else if (doing === 'pc' && share) [watch, reading] = [{ x: 0, y: -.05 }, .22]
    else if (doing === 'rail' && share) watch = look(tip.set(-.06 + .24 * Math.sin(.55 * breath), 1.36, -.74).applyAxisAngle(upward, root.rotation.y).add(root.position))
    else if (p.palAim || p.handoff?.yaw != null && p.handoff.distance != null) {
      // Follow the exchange, not a spectator who happens to be nearer.
      // Glance down at the gift, then back at the other walker's face.
      const partner = p.palAim ?? p.handoff, dy = partner.dy ?? 0
      const see = p.palAim ? strike : smooth(partner.age, .12, .42) * (1 - smooth(partner.age, .65, .9))
      const high = p.palAim ? palHeight(partner, p.up === 'five') - 1.31 : 0
      const y = handHeight(p) + T.MathUtils.lerp(.38 + dy, high + dy / 2, see)
      watch = look(tip.set(0, y, -partner.distance * (1 - .5 * see)).applyAxisAngle(upward, partner.yaw).add(root.position))
    }
    else if (stoop > .3) watch = look(pet)
    else if (stretch > .2) watch = look(useAt)
    else if (aim) watch = look(aim)
    else if (reaction) {
      watch = look(reaction.target)
      watch.x *= reaction.look
      watch.y *= reaction.look
    } else if (restGrip?.look) watch = { x: -.18 * restGrip.look, y: -.48 * restGrip.look }
    else if (angling && (p.line === 'lifting' || p.line === 'caught')) watch = { x: .2, y: -.35 }
    else if (angling && lineOut(p.line)) watch = look(tip.set(p.floatX, p.y - .4, p.floatZ))
    else if (raised && !drinks && way !== 'pop') watch = low3
    // The hand that was stung.
    else if (sorely > .3) watch = { x: .06, y: -.7 }
    // Holding a rope for somebody, or hanging on one, is serious work.
    const five = wave || strike > .05 || (p.up && p.up !== 'belay' && p.up !== 'tied'), hurrah = eats && way === 'pop' && clock > swallow.pop
    const smile = reaction?.kind === 'wave' ? .67 : reaction?.kind === 'firework' ? .48 : reaction?.kind === 'glance' ? .36 : 0
    moods.feel(view.face, dt, {
      eyes: eye && !prone ? look(eye) : null, watch, reading: reading * share,
      joy: Math.max(smile * (reaction?.look ?? 0), five || hurrah ? 1 : 0, p.handoff ? (p.handoff.giving ? .54 : .73) : 0, .85 * stoop, p.line === 'caught' ? .95 : 0, p.jumping && flip > .02 ? .8 : 0, p.sliding ? .6 : 0, p.hold === 'sled' ? .5 : 0),
      glad: p.sparkler || p.finds || p.snowball || p.food ? 1 : 0,
      chew: eats && !drinks ? meal.chew : 0, bite: raised * (drinks || way === 'soap' || way === 'pop' || p.blowing ? 0 : p.finds ? .6 : 1 - Math.min(1, 4 * meal.chew)),
      sip: drinks ? raised : 0, blow: p.blowing ? smooth(raise, .5, 1) : way === 'soap' ? raised : 0,
      worry: p.sore === 2 ? .9 * sorely : p.sore === 1 ? .3 : 0, strain: Math.max(.9 * heave, p.sore === 2 ? .45 * sorely : 0, p.hang ? .85 : 0, p.weak ? .9 : p.grip ? .35 : 0, p.lit ? .5 : 0), peer: Math.max(doing === 'shade' ? share : 0, p.lens && p.looking ? 1 : 0, angling && ['nibble', 'bite', 'playing'].includes(p.line) ? .7 : 0, p.pull ?? 0),
      thrill: Math.max(p.jumping ? Math.max(0, falling) : 0, flip > .02 && flip < .98 ? .6 : 0), under: sunk > .4 ? 1 : 0,
      asleep: doing === 'away' ? share : p.drowsy ? 1 : p.lying && p.sweep == null ? smooth(idle, 14, 17) : 0,
    }, still)
    if (speech) view.face.open = Math.max(view.face.open, speech.open)
    if (speech || reaction?.brow) view.face.brow = Math.max(view.face.brow, reaction?.brow ?? 0, speech?.brow ?? 0)
    if (reaction?.flinch) view.face.closed = Math.max(view.face.closed, reaction.flinch)
  }
  function update(p, dt, slot = 0, camera, instant, wave, pickup = 0, aim = null, age = Infinity, cat = null, strike = 0, grasp = null, every = 40, around = {}) {
    if (bicycle) bicycle.visible = false
    if (!p) {
      root.visible = false
      // A different visitor may wear this coat next.
      for (const { model } of downy) model.removeFromParent()
      downy.length = 0
      dots.step(0, true)
      previous = reaction = speech = null
      voice.reset()
      brush = giveRoom(0, null, null, false)
      neck = 0
      restGrip = adjust(0, null)
      attention.reset()
      winter.reset()
      return
    }
    // One place that is no number would stay in every joint that moves smoothly.
    if (!Number.isFinite(p.x + p.y + p.z)) return
    const skin = view.dress(slot, p.helmet ? null : p.hat, own && !!(p.cycle || p.play), p)
    for (let i = downy.length - 1; i >= 0; i--) {
      if ((downy[i].left -= dt) > 0) continue
      downy[i].model.removeFromParent()
      downy.splice(i, 1)
    }
    dots.step(dt, !!p.swimming)
    const seated = p.seatYaw != null
    const cycling = !!p.cycle && seated, playing = !!p.play && seated
    if (cycling || playing) {
      wave = aim = grasp = cast = null
      engaged = stretch = 0
    }
    shadow.visible = !seated && !p.onShoulders && !p.jumping && !p.climbing && p.depth < 0.03
    const pos = root.position
    const snap = !previous || Math.hypot(p.x - pos.x, p.z - pos.z, p.y - pos.y) > 7.5
    // Down in the snow they fall over backwards on the spot. The place of the
    // figure goes from the soles to the eyes, so it must not slide there.
    const snowy = !!p.lying && p.sweep != null, turned = snowy !== (!!previous?.lying && previous.sweep != null)
    if (turned && !snap) rising = snowy ? 0 : .6
    fallen = !snowy ? 0 : snap && !own || instant || reduced ? 1 : Math.min(1, fallen + dt / .8)
    rising = Math.max(0, rising - dt)
    const rides = p.ride != null && p.seatYaw != null && !p.lying
    // Afloat, in the air, on a seat or on their own two feet.
    const now = p.lying ? 'lying' : cycling ? 'cycling' : playing ? 'playground' : rides ? 'sledding' : seated ? 'seated' : p.hang ? 'hanging' : p.climbing ? 'climbing' : p.swimming || sunk > .3 ? 'swimming' : p.onShoulders ? 'riding' : p.jumping ? 'jumping' : 'standing'
    recall(now === 'jumping' && flip > .02 ? 'flipping' : now, p, snap || instant || turned || rides || cycling || playing || reduced)
    const { x, y, z } = pos
    // These riders have been evened out with their equipment already.
    if (snap || instant || turned || rides || cycling || playing) {
      pos.copy(p)
      follow.copy(p)
    } else {
      // At 30 fps, assigning every packet to a frame boundary makes a
      // steady run pulse. Split the pre-arrival time between samples so
      // even a packet just before drawing gets half a frame of response.
      const prior = Math.max(0, dt - age) * .5, rate = !every ? 110 : every > 55 ? Math.max(16, 2000 / every) : 50
      if (prior) track(previous, prior, rate)
      track(p, dt - prior, rate)
    }
    const dx = pos.x - x, dz = pos.z - z
    const blend = snap || instant ? 1 : 1 - Math.exp(-dt * 22)
    if (p.pack && !daypack) chest.add(daypack = packModel(true))
    if (daypack) daypack.visible = !!p.pack
    putOn(p.helmet)
    const invite = p.palAim && !p.handoff && (wave?.five || p.up === 'clink' && p.food && !p.eating) && !p.lying && !cycling && !p.swimming && !p.climbing
    const push = !invite || reduced ? 0 : palPush(p.strikeAge, strike)
    cheer += ((p.up === 'clink' ? 1 : 0) - cheer) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 11))
    cloth[0].box[4] = p.pack ? .3 : .155
    const kneels = !!cat && !p.swimming && !p.climbing && !p.jumping && p.seatYaw == null
    if (kneels) pet.copy(cat)
    stoop += ((kneels ? 1 : 0) - stoop) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 7))
    if (stoop < .002) stoop = 0
    if (grasp) {
      grasp.forEach((h, i) => held2[i].copy(h))
      low = T.MathUtils.clamp(1 - (grasp[0].y - p.y - .1) / .6, 0, .92)
      lean = p.hold === 'car' ? .5 : .1 + .3 * low
    }
    heave += ((grasp ? 1 : 0) - heave) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 9))
    if (heave < .002) heave = 0
    strokes = stoop ? strokes + dt : 0
    const exchange = p.handoff && !own && !cycling && !rides && !p.lying && !p.climbing && !p.swimming && !kneels && !grasp && handoffPose(p.handoff, reduced)
    if (exchange) {
      if (!exchanging) wristAt(right, passFrom)
      wave = aim = cast = null
      engaged = 0
    }
    let facing = p.seatYaw ?? p.hang?.[1] ?? p.grip?.[0] ?? (kneels ? Math.atan2(pos.x - pet.x, pos.z - pet.z) : p.yaw)
    if (exchange && !seated && !reduced && p.handoff.yaw != null) {
      // When the other walker is directly behind, a tiny correction to the
      // heading must not reverse the turn in the middle of the gesture.
      if (!exchanging) passTurn = 0
      const turn = p.handoff.yaw - facing - passTurn
      passTurn += Math.atan2(Math.sin(turn), Math.cos(turn))
      facing += passTurn * exchange.turn
    }
    yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * (turned || rides || cycling || playing ? 1 : blend)
    // Look around without rotating legs through the backrest.
    const look = seated || p.hang || p.grip ? Math.atan2(Math.sin(p.yaw - facing), Math.cos(p.yaw - facing)) : 0
    looked += (T.MathUtils.clamp(look, -1.24, 1.24) - looked) * blend
    root.rotation.set(0, yaw, 0)
    head.rotation.z = 0
    const distance = snap || turned ? 0 : Math.hypot(dx, dz)
    const speed = distance / Math.max(0.01, dt)
    const still = snap || instant || reduced, ease = rate => still ? 1 : 1 - Math.exp(-rate * dt)
    // A different item may still be equipped under the temporary grip.
    // Resume it with the ordinary pickup motion from this last wrist pose.
    resumeGrip = exchange || still ? 0 : exchanging ? .3 : Math.max(0, resumeGrip - dt)
    exchanging = !!exchange
    pickup = exchange ? 0 : Math.max(pickup, resumeGrip)
    // On ice they glide with their feet still.
    pace += ((p.sliding ? 0 : Math.min(1, speed / 3.2)) - pace) * blend
    rush += ((p.sliding ? 0 : T.MathUtils.smoothstep(speed, 2, 7.5)) - rush) * ease(8)
    if (p.swimming) phase += distance * 1.8 * (dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0 ? -1 : 1)
    if (p.climbing && !snap) climbed += pos.y - y
    falling += ((p.jumping ? T.MathUtils.clamp((y - pos.y) / Math.max(.01, dt) / 4, -.4, 1) : 0) - falling) * ease(12)
    landed = previous?.jumping && !p.jumping && !p.swimming && !p.onShoulders ? 0 : landed + dt
    breath += reduced ? 0 : dt
    const able = p.busy && !exchange && !cycling && !playing && !grasp && !kneels && !wave && !p.climbing && !p.swimming && !p.jumping && !p.onShoulders ? p.busy : null
    if (still || engaged <= 0) doing = able
    engaged = still ? able ? 1 : 0 : T.MathUtils.clamp(engaged + (able && able === doing ? dt / .38 : -dt / .26), 0, 1)
    if (p.use) useAt.copy(p.use)
    stretch += ((p.use && !grasp && !kneels && !p.swimming && !able ? 1 : 0) - stretch) * ease(p.use ? 11 : 6)
    if (stretch < .004) stretch = 0
    // Down to things near the ground.
    const reachLow = stretch * T.MathUtils.clamp((.82 - (useAt.y - p.y)) / .8, 0, .85)
    immersion += (p.depth - immersion) * blend
    if (turned && !snowy && !snap) duck = .97
    duck += (Math.max(p.crouch / 0.67, stoop && kneels ? .97 : 0, grasp ? low : 0, reachLow) - duck) * (rising ? 1 - Math.exp(-dt * 6) : stoop || heave || stretch ? 1 - Math.exp(-dt * 9) : blend)
    sunk += (under(p) - sunk) * blend
    // Swimmers stretch out on the water. They tread it upright to go under
    // or to hold somebody on their shoulders.
    treading += (+(p.swimming && (p.crouch > 0.2 || !!p.carries)) - treading) * blend
    // Only the start of a go and whether they carry on are known. The rest of
    // the movement follows from the time.
    if (p.food && p.eating) {
      const { way } = food(p.food), loop = again[way]
      if (!previous?.eating || previous.food !== p.food) {
        clock = sealed(p.food, p.left) ? -openTime : 0
        round = 0
      } else clock += dt
      if (p.more && p.left && clock >= loop.at) {
        clock -= loop.at - loop.to
        round++
      }
      meal = mealPose(way, reduced ? (way === 'bag' ? .6 : .4) : clock, round)
    } else meal = mealPose('bite', Infinity)
    // Look up a little to drink, further as the bottle empties.
    const { way, portions } = p.food ? food(p.food) : {}
    const tilt = (way === 'drink' ? (.2 + .16 * (1 - p.left / portions)) * meal.raise : 0) + (way ? .035 * meal.chew * Math.sin(15 * clock) : 0)
    // Eyes on the page, or the chin on the chest.
    const nod = T.MathUtils.lerp(p.pitch, Math.max(p.pitch, .5), sorely), bows = smooth(engaged, 0, 1), down = lowered[doing] ?? nod, room = p.low ? .4 : 1
    // Rotate about the hips in the walker's local frame. Positive X
    // takes the head towards +Z (backwards). Ease through the last packet.
    if (!p.jumping) flip = 0
    else flip += ((p.flip ?? (flip ? 1 : 0)) - flip) * blend
    const tuck = Math.sin(Math.PI * flip) ** 2
    hips.rotation.x = Math.PI * (1 - Math.cos(Math.PI * flip))
    const walk = Math.sin(phase) * pace * (1 - tuck)
    const bend = duck * 1.105
    const onFeet = now === 'standing', knees = landed < .36 && !still ? .24 * Math.sin(Math.PI * landed / .36) : 0
    // The shared position is already at the soles. On a drift follow
    // the same compression under each foot, even on the uphill side.
    const bed = onFeet && !p.sliding && around.snowDepth
    const snow = bed && bed(p.x, p.z) > 0 ? Math.max(0, bed.surface(p.x, p.z) - p.y) : 0
    const floor = around.ground && p.depth < .03 ? (x, z) => {
      const y = around.ground(x, z, p.y)
      return (snow ? Math.max(y, bed.surface(x, z) - snow) : y) - p.y
    } : undefined
    const pushing = cycling && p.cycle.push
    if (pushSide && !pushing) {
      pushSide = 0
      steps.forget()
    }
    const gait = pushing ? pushSteps(p.cycle, dt, snap) : steps.walk({ x: pos.x, z: pos.z, dx, dz, dt, facing: yaw, snow, ground: onFeet ? floor : undefined, snap: snap || instant || turned || !onFeet, glide: !!p.sliding, duck: Math.min(1, duck + knees), kneel: duck * (1 - heave) })
    // Turn the back and the arm on the same frame. Nothing stays in a hand
    // that has just thrown it, even if word of that comes later.
    const cord = p.food === sledId
    const item = p.lens || p.rocket || p.snowball || p.sparkler || p.can || p.cracker || p.finds || p.food || p.apparel
    const carrying = !!item && !exchange && !cycling && !playing && !handsFull(doing) && !(flung < swingTime) && !(grasp && p.food === deckId) &&
      !cord && !(rides && isSled(p.food)) && !wave && !p.climbing && !p.swimming
    drawn += ((carrying && p.pull || 0) - drawn) * ease(12)
    // The hands need the chest to face ahead. Else the turn goes through the whole back.
    const busy = !!(exchange || grasp || aim || wave || stoop || cast || item || engaged || stretch)
    // Look with the eyes first, then the neck and shoulders. Active
    // gestures, aiming and exchanges keep full control of the pose.
    const attentive = !own && !still && (onFeet || now === 'seated') && immersion < .05 &&
      !p.hid && !p.busy && !p.woken && !p.up && !p.use && !p.drowsy && !p.hold && !p.sliding && !p.sore && !p.carries &&
      !p.lens && !p.lit && !p.palAim && !p.eating && !p.blowing && !p.roasting && !p.pull && !p.looking &&
      !grasp && !heave && !exchange && !stoop && !kneels && !aim && !wave && !cast && !stretch && !engaged &&
      sorely < .01 && !pickup && !knees && flung >= swingTime && !p.grip && p.food !== rodId
    restGrip = adjust(dt, p, slot, attentive && !!around.people && carrying && !gait.going)
    reaction = attention.step(dt, p, around, attentive && !!around.people, !restGrip)
    speech = voice.step(dt, attentive && !!around.people && !reaction?.flinch)
    const inspect = reaction || speech ? 0 : restGrip?.look ?? 0
    // Ease across an interruption, such as a whistle mid-glance.
    const turnTo = .82 * (reaction?.yaw ?? 0) - .26 * inspect
    neck = attentive ? T.MathUtils.lerp(neck, turnTo, ease(19)) : 0
    if (Math.abs(neck) < .001) neck = 0
    const glance = (speech?.pitch ?? 0) + (reaction?.pitch ?? 0) + (reaction?.nod ?? 0) - .35 * (reaction?.flinch ?? 0) - .48 * inspect
    head.rotation.x += (glance + tilt + (p.low ? .56 : 0) - T.MathUtils.lerp(nod, down, bows) * .63 * room - duck * (kneels || stretch || bows ? .3 : -.3) + .8 * (.05 * pace + .15 * rush) - head.rotation.x) * blend
    squared += ((busy ? 1 : .55) - squared) * ease(9)
    const { turn: aside_, twist, roll } = onFeet ? gait.hips : { turn: 0, twist: 0, roll: 0 }
    const calmly = onFeet && !gait.going ? 1 : 0
    hips.position.set(onFeet ? gait.hips.x + calmly * (reduced ? 0 : .011 * Math.sin(.47 * breath + slot)) * (1 - duck) : 0, (onFeet ? gait.hips.y : hipHeight - 0.46 * duck) - 0.945 * immersion, 0)
    hips.rotation.y = aside_ + twist
    hips.rotation.z = roll
    chest.position.y = -0.06 * duck
    chest.position.z = seated ? -0.024 : 0
    chest.rotation.x = -0.56 * duck - .05 * pace - .15 * rush - 0.49 * tuck - lean * heave - .5 * knees + (reduced ? 0 : .009 * Math.sin(1.75 * breath))
    if (exchange && !reduced) chest.rotation.x -= exchange.lean * exchange.reach
    const wrung = !p.lens && !flicking(p) && !wave && !p.climbing && !p.swimming ? wring() : 0
    chest.rotation.y = wrung - squared * aside_ - 1.75 * twist
    chest.rotation.z = -roll
    headTurn = -aside_ * (1 - squared) + .75 * twist - wrung
    if (seated) {
      // Under a low roof the back is bent, with the chin up and the legs out of the door.
      hips.position.y = 0.1
      chest.rotation.x = (p.low ? -.86 : -.14) + (reduced ? 0 : .009 * Math.sin(1.75 * breath))
    }
    // Draw the nearer shoulder back while the head keeps its bearing.
    // Leave the feet, collision body and the other player's route alone.
    brush = giveRoom(dt, p, around, attentive && onFeet && !busy && !p.torch && duck < .05 &&
      !lowering && !winter.moving && !reaction?.flinch)
    if (brush) {
      chest.rotation.y += brush.yaw
      chest.rotation.z += brush.lean
      headTurn -= brush.yaw * .84
      head.rotation.z -= brush.lean * .62
    }
    if (reaction) {
      chest.rotation.y += .18 * reaction.yaw
      chest.rotation.x += .08 * reaction.flinch + .2 * reaction.nod
      chest.rotation.z += (slot % 2 ? .08 : -.08) * reaction.flinch
      head.rotation.z -= .07 * reaction.flinch
    }
    if (speech) head.rotation.z += speech.tilt
    if (exchange && !reduced) {
      // A small answering nod just after taking the gift.
      const { giving, age } = p.handoff
      const nod = giving ? 0 : .14 * smooth(age, .65, .82) * (1 - smooth(age, .82, 1.06))
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, -.26 - chest.rotation.x, exchange.reach) - nod * blend
    }
    // Let the shoulder carry the last part of the reach without stretching
    // the sleeve. Keep the hips planted, even on a bench.
    if (invite && push > 0) {
      const { distance, dy } = p.palAim
      const ahead = p.palAim.yaw - yaw
      const swivel = Math.atan2(Math.sin(ahead), Math.cos(ahead))
      const lean = T.MathUtils.clamp(distance - .93 + .28 * Math.abs(dy) + .1 * duck, .04, .72)
      chest.rotation.y += T.MathUtils.clamp(swivel, -1.05, 1.05) * push
      chest.rotation.x = T.MathUtils.lerp(chest.rotation.x, -lean, push)
      head.rotation.x = T.MathUtils.lerp(head.rotation.x, lean + .27 * dy - .12, push)
    }
    // Face up along the bed with the feet ahead of the pillow.
    const over = stoop ? stoop * T.MathUtils.clamp(Math.hypot(pet.x - pos.x, pet.z - pos.z) - .66, 0, 1.6) : 0
    hips.position.z = p.lying ? -0.76 : p.low ? .2 : -over + (onFeet ? .07 * duck * (1 - heave) + .05 * knees : 0)
    if (p.lying) {
      hips.position.y = 0.1
      hips.rotation.x = Math.PI / 2
      chest.position.z = 0
      chest.rotation.x = -0.05
      head.rotation.x = -T.MathUtils.clamp(Math.PI / 2 + p.pitch, 0, 0.6)
    }
    if (snowy) {
      const lean = Math.PI / 2 * fallen ** 2.2
      hips.rotation.x = lean
      hips.position.set(0, .929 * Math.cos(lean) + .08 * Math.sin(lean), .929 * Math.sin(lean) - soles)
      swept += (p.sweep - swept) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 24))
    }
    if (p.swimming) {
      const tread = shoulderHeight({ depth: p.depth }) - shoulders
      hips.position.y = T.MathUtils.lerp(0.115, tread, treading)
      chest.rotation.x = T.MathUtils.lerp(-1.18, -0.05, treading)
      head.rotation.x = T.MathUtils.lerp(1.03 - p.pitch * 0.26, -p.pitch * 0.5, treading)
    }
    if (sunk > 0.001) hips.position.y += (shoulderHeight(p) - shoulders - 0.05 - hips.position.y) * sunk
    lend(p, dt, still, yaw)
    // The sled is not held up in front. Its rope runs back from the fist.
    const leads = rides && sitOnSled(p, dt, still)
    // A new pickup restarts the countdown, even when changing items
    // mid-lift. After putting one away let the empty arms swing back down.
    const free = !still && !carrying && !busy && flung >= swingTime && (onFeet || now === 'seated')
    if (!still && pickup > lifting || free && hadItem) {
      wristAt(right, pickupWrist)
      for (const [i, limb] of limbs.entries()) {
        lastGrip[i].arm.copy(limb.arm.quaternion)
        lastGrip[i].fore.copy(limb.fore.quaternion)
      }
    }
    lowering = free ? Math.max(0, (hadItem ? .26 : lowering) - dt) : 0
    hadItem = carrying
    lifting = still ? 0 : pickup
    // Meet in front of the coat before the two-handed grip appears.
    const closing = p.lens && smooth(lifting, .2, .3)
    flung += dt
    if (flung >= swingTime || wave || p.climbing || p.swimming || p.hang || handsFull(doing)) cast = null
    if (released) released.visible = false
    flicked += dt
    if (pinch) pinch.visible = false
    if (second) second.visible = false
    winter.step(dt, slot, attentive && around.cold && onFeet && !busy && !p.torch && !lowering &&
      duck < .05 && !p.warm && !brush && reaction?.kind !== 'hit', snow, gait.going)
    // The floor below a seat. From a high edge the legs dangle.
    let below = -.45
    if (seated && !rides && !cycling && !playing && !p.lying && around.ground) {
      const ahead = around.ground(pos.x - .5 * Math.sin(facing), pos.z - .5 * Math.cos(facing), p.y - .4) - p.y
      // Down on a floor the knees are drawn up.
      below = ahead > -.62 && (ahead < -.12 || p.low) ? ahead : ahead <= -.62 ? null : below
    }
    for (const [i, { side, arm, fore, leg, shin, foot }] of limbs.entries()) {
      const swing = side * walk
      foot.userData.toe = 0
      if (!rides) {
        leg.rotation.set(0, 0, p.onShoulders ? side * 0.16 : 0)
        shin.rotation.set(0, 0, 0)
        foot.rotation.set(0, 0, 0)
      }
      if (onFeet) {
        const { x, y, z, yaw, tip } = gait.feet[i]
        ankle.set(x, y - .945 * immersion + winter.lift(i), z)
        ankle.z -= over
        stand(limbs[i], { x: ankle.x, y: ankle.y, z: ankle.z, yaw, tip })
      } else if (!rides) {
        // In the air one leg leads. Both come down to land.
        const down = Math.max(0, falling), lead = side < 0 ? 1 : -1, airborne = now === 'jumping' ? 1 - tuck : 0
        leg.rotation.x = bend + airborne * ((.2 + lead * .34) * (1 - .65 * down) + .12 * down) + 1.62 * tuck
        shin.rotation.x = -bend * 2 - airborne * ((.78 - lead * .12) * (1 - .55 * down)) - 1.53 * tuck
        foot.rotation.x = -leg.rotation.x - shin.rotation.x - airborne * .3 * (1 - down)
      }
      // Each arm goes along with the opposite leg.
      const along = onFeet ? gait.swing[1 - i] : 0, small = Math.max(rush, .35 * pace)
      const to = {
        x: along * (.34 + .3 * pace + .3 * rush) + duck * .98 + .81 * tuck + (rush ? .12 * rush : 0),
        y: side * .28 * small,
        z: side * (.093 + .04 * rush),
        bend: .24 + .5 * pace + .75 * rush + along * .22 * small + duck * .48 + .82 * tuck,
      }
      if (now === 'jumping') {
        to.x += (1 - tuck) * (.35 - .5 * falling)
        to.z += side * (1 - tuck) * (.42 + .3 * Math.max(0, falling))
        to.bend += (1 - tuck) * .5
      }
      if (p.sliding) {
        to.x += .22
        to.z = side * .52
        to.bend += .3
      }
      if (p.swimming) {
        leg.rotation.x = T.MathUtils.lerp(-1.26 + swing * 0.27, 0.5 + swing * 0.3, treading)
        shin.rotation.x = T.MathUtils.lerp(-0.2, -0.8, treading)
        foot.rotation.x = 0.36
        to.x = T.MathUtils.lerp(2.38 + swing * 0.46, 0.45, treading)
        to.z = side * T.MathUtils.lerp(0.85 + Math.cos(phase) * 0.47, 1.15, treading)
      }
      if (seated && !rides && !cycling && !playing) {
        if (below != null && !p.lying) stand(limbs[i], { x: side * .112, y: below + ankleHeight, z: (p.low ? -.46 : -.43) - side * .025, yaw: -side * .12 }, .9)
        else {
          const dangling = reduced ? 0 : .16 * Math.sin(1.9 * breath + 1.6 * side)
          leg.rotation.x = Math.PI / 2 - .06
          shin.rotation.x = -1.4 + dangling
          foot.rotation.x = -.35 - .3 * dangling
        }
        // The arms round the shins, or on the lap.
        Object.assign(to, p.low ? { x: 1.5, z: -side * .1, bend: .62 } : { x: .24, z: -side * .125, bend: .84 })
      }
      if (p.lying) {
        leg.rotation.x = shin.rotation.x = 0
        foot.rotation.x = 0.2
        Object.assign(to, { x: -.02, z: side * .12, bend: .06 })
        if (p.woken) {
          // Rest both hands on the stomach. Only the original sofa has a foot bolster.
          Object.assign(to, { x: .2, y: side * 1.16, z: -side * .03, bend: .34 })
          if (slot === 0) {
            leg.rotation.x = .44
            shin.rotation.x = -.58
            foot.rotation.x = .34
          }
        }
        if (snowy) {
          to.x = to.bend = 0
          to.z = side * (armAngle(swept) + .6 * Math.sin(Math.PI * fallen))
          leg.rotation.z = side * legAngle(swept)
        }
      }
      if (cord && side === 1 && !seated && !p.swimming && !p.onShoulders) {
        // Pulled along, with the arm behind.
        to.x = -.5 + .5 * duck + .08 * along
        to.bend = .1
        to.z = .16
      }
      if (now === 'climbing') {
        // Hand over hand, a rung at a time, and along a rock face too.
        const step = Math.sin(climbed * 10.5 + 1.7 * (pos.x + pos.z)) * side
        to.x = 2.45 + .24 * step
        to.bend = .3 - .28 * step
        leg.rotation.x = .62 - .42 * step
        shin.rotation.x = -1.05 + .62 * step
        foot.rotation.x = -leg.rotation.x - shin.rotation.x
      }
      // No arm jumps from one place to another.
      const rest = limbs[i].rest ??= { ...to }, quick = ease(snowy ? 60 : 17)
      for (const key in to) rest[key] += (to[key] - rest[key]) * quick
      arm.rotation.set(rest.x, rest.y, rest.z)
      fore.rotation.set(rest.bend, 0, 0)
      if (brush && side * brush.lean > 0) {
        // Let the far arm finish its swing, draw this elbow to the seam.
        arm.rotation.x *= 1 - .62 * brush.tuck
        arm.rotation.z -= side * .083 * brush.tuck
        fore.rotation.x += .4 * brush.tuck
      }
      arm.position.x = side * (p.woken ? .165 : shoulderX)
      arm.position.z = p.woken ? -.064 : 0
      arm.position.y = shoulderY + .048 * (reaction?.flinch ?? 0) + (reduced ? 0 : .003 * Math.sin(1.75 * breath))
    }
    moveOver(dt)
    if (!exchange) pass()
    for (const limb of limbs) {
      const { side, arm, fore, fist, leg, shin, foot } = limb
      if (lowering) blendGrip(limb, smooth(lowering, 0, .26))
      // Your own right arm is already there when it holds something.
      if (own) arm.visible = side < 0 || !p.handed
      if (rides) holdOn(limb, leads, !!p.disc)
      if (side === 1) {
        if (carrying) {
          if (p.lens && !binoculars) {
            binoculars = shadowed(binocularHands())
            chest.add(binoculars)
          }
          if (p.rocket && !rocket) {
            rocket = shadowed(rocketHand())
            rocket.rotation.x = -1.5
            seat(rocket)
            fore.add(rocket)
          }
          if (p.sparkler && !wand) {
            spark = sparklerModel()
            wand = shadowed(carryHand('fist', spark.stick, 'sparkler'))
            fore.add(wand)
          }
          if (p.can && !tins.has(p.can)) {
            const tin = shadowed(sprayHand(p.can))
            tins.set(p.can, tin)
            fore.add(tin)
          }
          if (p.cracker && !bangers[p.cracker]) {
            const hand = bangers[p.cracker] = shadowed(crackerHand(p.cracker))
            fore.add(hand)
          }
          if (p.finds && !gathered[p.finds]) {
            const palm = gathered[p.finds] = shadowed(findsHand(p.finds))
            fore.add(palm)
          }
          if (p.food && !meals[p.food]) fore.add(meals[p.food] = shadowed(foodHand(p.food)))
          const cut = wearCut(p.apparel, slot, p)
          if (p.apparel && (!clothes[p.apparel] || p.apparel === 'helmet' && cut && clothes.helmet.userData.cut !== cut)) {
            clothes[p.apparel]?.removeFromParent()
            fore.add(clothes[p.apparel] = shadowed(apparelHand(p.apparel, cut)))
            clothes[p.apparel].userData.cut = cut
          }
          if (p.food) {
            // A gulp takes a moment, and a new bottle is full at once.
            if (p.food !== previous?.food || p.left > poured || reduced) poured = p.left
            else poured += (p.left - poured) * (1 - Math.exp(-7 * dt))
            meals[p.food].userData.animate?.(p.eating && !reduced ? clock : Infinity)
            if (way === 'strand') {
              const eye = p.cast && { x: p.x, y: p.y + 1.68 - (p.crouch || 0), z: p.z }
              meals[p.food].userData.item.userData.setActive(p.cast, eye, reduced)
            }
            if (way === 'dial') meals[p.food].userData.item.userData.setSlots(p.dial)
            if (way === 'drink') meals[p.food].userData.show(poured, p.eating && meal.open, meal.froth)
            else meals[p.food].userData.show(p.left, p.eating && meal.open, (p.toast ?? 0) / 20)
            if (p.food === 'flask-tea') teaSteam(meals[p.food], reduced ? 0 : .53 * Math.min(1, poured) * (1 - meal.raise))
          }
          puffed = p.blowing ? puffed + dt : 0
          if (p.finds === 'clocks') gathered.clocks.userData.show(fluffLeft(p.fluff ?? 2, p.blowing ? puffed : undefined))
          else if (p.finds === 'burs') gathered.burs.userData.show(4, p.dry, flicked)
          else if (p.finds) gathered[p.finds].userData.show(mouthful[p.finds] > 1 ? 11 : p.finds === 'sticks' ? 5 : 2)
          if (p.snowball && !snowball) {
            const snow = part(fore, new T.SphereGeometry(.079, 16, 12), 0xeef6ff, 0, 0, 0)
            snowball = shadowed(carryHand('ball', snow))
            fore.add(snowball)
          }
          // Drawing with a spark or spraying brings the tip across onto the
          // line of sight. A short stroke can reverse partway through.
          if (p.can !== previous?.can || p.sparkler !== previous?.sparkler) extension = 0
          extension = still ? Number(!!p.reaching) : T.MathUtils.clamp(extension + dt * (p.reaching ? 7 : -5), 0, 1)
          const reach = smooth(extension, 0, 1), reachDown = smooth(lifting, 0, .3) * (1 - reach)
          const stride = !still && onFeet && !p.eating && !p.roasting ? gait.swing[0] * (1 - drawn) : 0
          arm.rotation.x = T.MathUtils.lerp(.34 + .07 * stride, 1.18 - .56 * p.pitch, reach)
          arm.rotation.z = .17 - .37 * reach
          fore.rotation.x = T.MathUtils.lerp(p.rocket ? 1.16 : 1.3, .35, reach) - chest.rotation.x
          if (reachDown && (p.can || p.sparkler || p.cracker || p.rocket)) blendGrip(limb, reachDown)
          // Keep the tin upright however the arm is bent.
          if (p.can) {
            tins.get(p.can).userData.press(p.spray, reach, still)
            tins.get(p.can).rotation.x = -arm.rotation.x - fore.rotation.x - chest.rotation.x
            seat(tins.get(p.can))
          }
          if (p.cracker) {
            // Held up and away from the coat once it is burning.
            burnt = p.lit ? (p.cracker === previous?.cracker ? burnt : 0) + dt : 0
            if (p.lit) arm.rotation.x += .5 * (still ? 1 : smooth(burnt, 0, .16))
            bangers[p.cracker].rotation.x = -1.5
            seat(bangers[p.cracker])
            bangers[p.cracker].userData.show(p.lit ? Math.max(.1, crackerKinds[p.cracker].fuse - burnt) : 0, reduced)
          }
          if (p.sparkler) {
            wand.rotation.x = T.MathUtils.lerp(-1.68, -2.83 - .32 * p.pitch, reach)
            seat(wand)
            spark.update(p.sparkTime, reduced)
          }
          const cupped = p.snowball ? snowball : p.apparel ? clothes[p.apparel] : p.finds && gathered[p.finds]
          if (previous?.food !== p.food || previous?.finds !== p.finds) raise = held = 0
          // Follow the bite closely, but ease down if a friend stops mid-sip.
          const up = p.food ? meal.raise : p.eating || p.blowing || p.finds === 'leaves' && p.sore === 3 ? 1 : p.finds === 'leaves' ? strike : flicking(p) ? 1 : 0
          raise += (up - raise) * ease(!p.food ? 13 : p.eating ? 30 : 9)
          peer += ((p.looking ? 1 : 0) - peer) * ease(10)
          if (cupped) bring(limbs[1], cupped, p.finds === 'clocks' ? upright : p.finds === 'leaves' ? leafy : p.finds === 'sticks' ? bundled : p.finds === 'burs' ? fisted : palmUp, reachDown, p.lying, stride * .4)
          else if (p.food) {
            const hand = meals[p.food]
            held += ((p.roasting ? 1 : 0) - held) * ease(7)
            if (hand.userData.kind === 'rod') holdRod(hand, p, facing, dt, snap || instant || reduced)
            else holdFood(hand, p)
            if (restGrip) {
              const { x, y, z, pitch, yaw, roll } = restGrip
              carried.place.add(tip.set(x, y, z))
              carried.turn.multiply(turn.setFromEuler(euler.set(pitch, yaw, roll)))
            }
            const toast = invite && p.up === 'clink' && way === 'drink' ? { aim: p.palAim, height: handHeight(p), push } : null
            bring(limbs[1], hand, mealPoses, reachDown, p.lying, hand.userData.kind === 'rod' ? 0 : stride, toast)
            if (p.eating && (way === 'bag' || meal.reach)) nibble(hand, meal)
          }
          else if (p.lens) {
            peerThrough(smooth(lifting, 0, .2))
            if (closing) for (const arm of limbs) blendGrip(arm, closing)
          }
        } else raise = peer = held = extension = burnt = 0
        if (morsel && !(carrying && p.food && p.eating && meals[p.food].userData.way === 'bag')) morsel.visible = false
        limbs[0].fist.visible = !(carrying && p.lens && !closing) && !pinch?.visible
        const angling = carrying && p.food === rodId
        if (angling) leftOnRod(p, reduced)
        else {
          root.userData.tackle = null
          for (const id in palms) palms[id].visible = false
        }
        if (binoculars) binoculars.visible = carrying && !!p.lens && !closing
        if (rocket) rocket.visible = carrying && !!p.rocket
        if (wand) wand.visible = carrying && !!p.sparkler
        if (snowball) snowball.visible = carrying && !!p.snowball
        for (const [id, tin] of tins) tin.visible = carrying && p.can === id
        for (const id in bangers) bangers[id].visible = carrying && p.cracker === id
        for (const id in gathered) gathered[id].visible = carrying && p.finds === id
        for (const id in meals) meals[id].visible = carrying && p.food === id
        for (const id in clothes) clothes[id].visible = carrying && p.apparel === id
        if (cast) castSnow(p)
        else if (snowball?.visible) drawSnow()
        else if ((flung < swingTime || (drawn > .01 && !p.lens)) && !flicking(p) && !wave && !p.climbing && !p.swimming) throwing(limbs[1])
        const lift = wave?.lift ?? 0
        const swing = wave?.swing ?? 0
        if (lift) {
          arm.rotation.y = 0.55 * lift
          arm.rotation.x += (0.32 * duck - arm.rotation.x) * lift
          arm.rotation.z += (1.31 - arm.rotation.z) * lift
          fore.rotation.x *= 1 - lift
          fore.rotation.z = (1.8 + 0.31 * swing) * lift
        }
        if (wave?.five) {
          // Roll the wrist open on the way up. Aim the palm, not the
          // wrist or fingertips, at the middle of the other glove.
          const raised = reduced ? 1 : smooth(lift, 0, 1)
          target.set(.235 - .09 * raised, -.06 + .63 * raised, -.1 - .27 * raised - .16 * Math.sin(Math.PI * raised))
          want.setFromEuler(euler.set(-1.48 + 1.33 * raised, -.18, -.28 + .12 * raised))
          if (invite) target.z = Math.max(target.z, Math.min(-.16, .13 - p.palAim.distance / 2))
          if (push > 0) {
            meetAt(p.palAim, handHeight(p) + palHeight(p.palAim, true) - 1.31, p.palAim.distance / 2)
            target.lerp(meeting.sub(tip.set(0, .075, palmFace).applyQuaternion(turn)), push)
            want.slerp(turn, push)
          } else target.z -= .2 * push
          reachFor(limbs[1], target, aside.set(.55, -1, .35))
          attach(limbs[1], hand, want, join.set(0, 0, 0))
        } else {
          hand.position.set(0, -foreArm, 0)
          hand.rotation.set(0, 0.43, Math.PI + 0.17 * swing)
        }
        hand.visible = lift > 0.16
        fist.visible = !hand.visible && !cast && (!carrying || !!closing)
        if (exchange) passTo(p, exchange)
      }
    }
    if (p.hang) {
      const bar = p.y + p.hang[0] - pos.y
      hangFrom(bar, T.MathUtils.clamp((hangDrop + 1.77 - p.crouch - bar) / pullHeight, 0, 1), p.hang[1])
      for (const { leg, shin, foot } of limbs) {
        leg.rotation.x = .1 + bend
        shin.rotation.x = -.24 - bend * 2
        foot.rotation.x = -.3
      }
    }
    if (p.grip) onHolds(p, dt, snap || instant || reduced)
    else loose = 0
    const occupied = !!exchange || carrying || !!cast
    const pointing = !!aim && !wave && !occupied && !p.climbing && pointAt(limbs[1], aim)
    if (p.swimming || p.climbing || rides || cycling || p.lying || p.food === rodId || p.lens || heave || stoop || handsFull(doing)) sorely = 0
    else if (p.sore > 1 || sorely) nurse(limbs[0], p, dt, snap || instant || reduced)
    limbs[0].fist.rotation.y = -1.5 * sorely
    if (poultice && !sorely) poultice.visible = false
    if (stoop) strokeCat(limbs[occupied ? 0 : 1])
    if (heave) hold()
    if (finger) finger.visible = pointing
    if (pointing) limbs[1].fist.visible = false
    for (const side in lights) lights[side].visible = false
    shining = null
    const torchArm = !p.torch || cycling || grasp || kneels || p.climbing || p.swimming || p.lying || handsFull(doing) || occupied && (p.lens || pinch?.visible) || sorely && (occupied || wave || pointing) ? null : limbs[occupied || wave || pointing ? 0 : 1]
    if (torchArm) holdTorch(torchArm, p, 1)
    if (stretch && !pointing && !cycling) {
      const limb = limbs[occupied || torchArm?.side === 1 ? 0 : 1]
      useHand(limb, T.MathUtils.smoothstep(stretch, 0, 1))
      if (lending && !occupied && !torchArm) prop(limbs[0])
    }
    occupy(p, occupied, reduced)
    winter.arms()
    const next = gear && p.gloves ? material(workGloves) : p.bareHands ? material(skin) : wool
    if (next !== mittens) {
      mittens = next
      for (const grip of grips) grip.material = mittens
      // The scene picks up a new material when a mesh joins it. The
      // waving hand exists even before the first item is picked up.
      if (mittens !== wool) right.fore.add(hand)
    }
    if (gear) gear(p, exchange ? exchange.holding && p.handoff.k : carrying && (p.lens ? 'lens' : p.food), !!shining, !!paper?.visible)
    if (cycling) pedal(p, gait)
    if (playing) {
      if (own) view.hollow()
      playPose(p, yaw)
    }
    previous = p
    head.rotation.y = T.MathUtils.clamp(looked + neck, -1.24, 1.24) + headTurn
    if (!own) feel(p, dt, { slot, wave, aim: pointing && aim, carrying, now, grasp, strike, still, eye: around.people ? null : around.eye })
    if (measured) root.matrixWorldNeedsUpdate = true
    measured = false
    // Don't draw the rider's boots through the supporting player's eyes. On a
    // short bench two people sit half a metre apart and still see each other.
    root.visible = !camera || (p.onShoulders
      ? Math.hypot(camera.x - pos.x, camera.z - pos.z) > 0.75
      : camera.riding || Math.hypot(camera.x - pos.x, camera.z - pos.z, camera.y - pos.y) > (rides ? .2 : seated ? .45 : .55))
  }
  return { root, chest, head, limbs, face: view.face, view, update, touch, wear, fluff, dust, reachFor,
    notice: attention.notice, say: voice.say,
    get warming() { return winter.moving },
    get reacting() { return !!(reaction || speech || brush || neck || restGrip || winter.moving) },
    // Where the light in their hand comes out.
    lamp: () => shining && root.visible ? shining.children[0].userData.lens.localToWorld(lens.set(0, .0905, 0)) : null,
    // `force` is 0 for a gentle toss and 1 for all their strength.
    fling(force = 1) {
      if (reduced) return
      cast = snowball?.visible ? { arm: right.arm.quaternion.clone(), bend: right.fore.rotation.x,
        hand: snowball.quaternion.clone(), wound: smooth(drawn, .4, 1) } : null
      flung = 0
      might = T.MathUtils.smoothstep(force, .08, .5)
    },
    flick() { if (!reduced) flicked = 0 },
    startle() { moods?.startle() } }
}
