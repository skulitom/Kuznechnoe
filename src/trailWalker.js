import * as T from 'three'
import { helmetGeometry } from './helmet.js'
import { helmets } from './powerHousePlan.js'
import { openHand } from './wave.js'
import { binocularHands, carryHand, crackerHand, findsHand, fishHand, foodHand, leftPinch, sprayHand, tears } from './carryHand.js'
import { lineOut, rodId, rodPose } from './fishPlan.js'
import { iceRodPose, nodOf } from './icePlan.js'
import { hanging } from './discModel.js'
import { discHigh, isSled, sledHigh, sledId } from './sledPlan.js'
import { wearPack } from './lostModel.js'
import { again, food, mealPose, openTime, sealed } from './foodPlan.js'
import { burModel, seedModel } from './forageModel.js'
import { fluffLeft } from './dandelion.js'
import { looseMaterial, plantainLeaf } from './forageModel.js'
import { mouthful } from './foragePlan.js'
import { crackerKinds } from './crackerPlan.js'
import { sparklerModel } from './sparklerView.js'
import { jacketColor } from './partyPlayers.js'
import { shoulderHeight, under } from './dive.js'
import { barAhead, hangDrop, pullHeight } from './pullUpBar.js'
import { armAngle, legAngle, soles } from './angelPlan.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// The origin is the soles when standing, the plank when seated and the
// mattress below the eyes when lying down.
// Local -Z is forward, as it is for the first-person camera.
const shoulders = 0.571 // above the hips
// `own` is your own body, seen from inside its head. `coat` is for somebody who is no friend.
export function trailWalker(reduced = false, own = false, coat) {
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
  const shell = new T.MeshLambertMaterial({ userData: { held: true } })
  function part(parent, geo, color, x, y, z) {
    const mesh = new T.Mesh(geo, color === null ? shell : material(color))
    mesh.position.set(x, y, z)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const ballGeo = new T.SphereGeometry(1, 16, 12)
  const ball = (parent, c, x, y, z, w, h, d) => {
    const mesh = part(parent, ballGeo, c, x, y, z)
    mesh.scale.set(w, h, d)
    return mesh
  }
  const box = (parent, c, x, y, z, w, h, d, r = 0.018) =>
    part(parent, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z)
  const limb = (parent, c, y, len, r) =>
    part(parent, new T.CapsuleGeometry(r, len - 2 * r, 5, 10), c, 0, y, 0)
  const navy = 0x233442,
    seam = 0x18242e,
    wool = 0x344a50,
    boot = 0x523e32,
    skin = 0xc88a67,
    hair = 0x452f29,
    cream = 0xfce3b5
  ball(hips, navy, 0, 0.015, 0, 0.196, 0.145, 0.15)
  const coatParts = [box(chest, null, 0, 0.32, 0, 0.404, 0.603, 0.302, 0.102), box(chest, navy, 0, 0.09, 0, 0.406, 0.071, 0.311, 0.029),
    box(chest, seam, 0, 0.33, -0.153, 0.012, 0.453, 0.014), box(chest, cream, 0.015, 0.49, -0.161, 0.017, 0.044, 0.01)]
  // The day pack that some have found, with its canvas straps.
  const daypack = group(chest)
  wearPack(daypack, box)
  const collar = [ball(chest, wool, 0, 0.556, 0.065, 0.252, 0.14, 0.195), ball(chest, navy, 0, 0.595, -0.024, 0.204, 0.087, 0.179)]
  for (const part of collar) part.visible = !own
  head.position.y = 0.64
  head.visible = !own
  box(head, skin, 0, 0.11, -0.032, 0.227, 0.262, 0.222, 0.075)
  ball(head, hair, 0, 0.14, 0.008, 0.126, 0.142, 0.123)
  ball(head, skin, 0, 0.097, -0.145, 0.021, 0.031, 0.022)
  for (const side of [-1, 1])
    box(head, 0x633830, side * 0.013, 0.052, -0.142, 0.028, 0.005, 0.004).rotation.z = side * 0.15
  const cap = [ball(head, null, 0, 0.232, -0.017, 0.145, 0.128, 0.151),
  part(head, new T.CylinderGeometry(0.15, 0.15, 0.068, 24), navy, 0, 0.201, -0.019),
  box(head, cream, 0, 0.203, -0.17, 0.046, 0.036, 0.009)]
  // A hard hat from the substation takes the place of the cap.
  let hat, hatColor
  function putOn(n) {
    if (n === hatColor) return
    hatColor = n
    if (n && !hat) {
      hat = new T.Mesh(helmetGeometry(), new T.MeshLambertMaterial({ userData: { held: true }, side: T.DoubleSide }))
      hat.position.set(0, 0.2, -0.012)
      hat.scale.set(1.05, 1.12, 1.05)
      hat.castShadow = true
      head.add(hat)
    }
    if (n) hat.material.color.set(helmets[n - 1].color)
    if (hat) hat.visible = !!n
    for (const piece of cap) piece.visible = !n
  }
  const limbs = []
  const hand = openHand()
  hand.position.y = -0.273
  hand.visible = false
  // Made when somebody first points.
  let finger
  let snowball, rocket, wand, spark, binoculars, burnt = 0
  const bangers = {}, gathered = {}, meals = {}
  const tins = new Map()
  for (const side of [-1, 1]) {
    ball(head, skin, side * 0.118, 0.094, -0.011, 0.023, 0.037, 0.025)
    ball(head, 0x312423, side * 0.047, 0.122, -0.143, 0.009, 0.012, 0.006)
    box(head, hair, side * 0.05, 0.146, -0.143, 0.043, 0.008, 0.006).rotation.z = side * 0.06
    box(daypack, wool, side * 0.147, 0.425, -0.131, 0.051, 0.364, 0.049).rotation.z = side * 0.088
    box(daypack, cream, side * 0.147, 0.4, -0.16, 0.052, 0.027, 0.01)
    box(daypack, navy, side * 0.115, 0.234, -0.144, 0.086, 0.019, 0.021).rotation.z = side * 0.65
    box(daypack, 0x778785, side * 0.155, 0.28, -0.147, 0.021, 0.027, 0.018)
    const arm = group(chest),
      fore = group(arm),
      leg = group(hips),
      shin = group(leg),
      foot = group(shin)
    arm.position.set(side * 0.235, 0.499, 0)
    arm.rotation.z = side * 0.093
    fore.position.y = -0.299
    limb(arm, null, -0.128, 0.419, 0.09)
    limb(fore, null, -0.117, 0.357, 0.076)
    limb(fore, navy, -0.249, 0.113, 0.056)
    const fist = ball(fore, skin, 0, -0.321, -0.01, 0.053, 0.076, 0.057)
    if (side === 1) fore.add(hand)
    leg.position.x = side * 0.105
    shin.position.y = -0.425
    foot.position.y = -0.395
    limb(leg, navy, -0.21, 0.599, 0.102)
    limb(shin, navy, -0.18, 0.504, 0.086)
    box(foot, boot, 0, -0.017, -0.044, 0.164, 0.166, 0.277, 0.048)
    box(foot, seam, 0, -0.081, -0.044, 0.166, 0.056, 0.282, 0.021)
    for (let i = 0; i < 3; i++) box(foot, 0xb79c79, 0, 0.028, -0.096 - i * 0.026, 0.096, 0.012, 0.013)
    limbs.push({ side, arm, fore, fist, leg, shin, foot })
  }
  // Clothes that burs cling to, in the order they are named to friends. Each
  // is an upright rounded post in the frame of the joint that moves it.
  const [left, right] = limbs
  root.userData.fists = [left.fist, right.fist]
  const cloth = [
    { node: chest, box: [.202, .02, .62, -.156, .3] }, { node: hips, low: -.06, high: .08, r: .19 },
    { node: head, low: .1, high: .22, r: .142 },
    ...[left, right].flatMap(l => [{ node: l.arm, low: -.27, high: .02, r: .09 }, { node: l.fore, low: -.25, high: -.02, r: .078 }]),
    ...[left, right].flatMap(l => [{ node: l.leg, low: -.4, high: -.02, r: .102 }, { node: l.shin, low: -.34, high: -.04, r: .088 }]),
  ]
  const at = new T.Vector3(), out = new T.Vector3(), upward = new T.Vector3(0, 1, 0), clinging = []
  // The nearest point of the clothes, if a bur has reached them.
  function touch(p, margin = .035) {
    if (!root.visible) return
    root.updateWorldMatrix(true, true)
    let best, least = margin
    cloth.forEach(({ node, box, low, high, r }, part) => {
      node.worldToLocal(at.set(p.x, p.y, p.z))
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
        const y = T.MathUtils.clamp(at.y, low, high), d = Math.hypot(at.x, at.y - y, at.z)
        gap = d - r
        at.set(at.x / d * r, y + (at.y - y) / d * r, at.z / d * r)
      }
      if (gap >= least) return
      least = gap
      best = { part, x: at.x, y: at.y, z: at.z }
    })
    return best
  }
  function wear(burs = []) {
    for (const model of clinging.splice(0)) model.removeFromParent()
    for (const { part, x, y, z, dry } of burs) {
      const model = burModel(dry)
      model.position.set(x, y, z)
      // They hang on by their side, with the purple tuft outward and up. A
      // little larger than life, so that a friend can spot them.
      out.set(x, 0, part ? z : Math.abs(x) > .19 ? 0 : z)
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
  // Measuring halfway through a pose marks the joints as drawn, so ask again
  // for the parts that hang on them. Else the coat stays where it was.
  let measured = false
  function freshen(node) {
    node.updateWorldMatrix(true, false)
    measured = true
  }
  // Bend an arm so that its wrist gets to a point of the chest, with the elbow
  // on the side of `pole`.
  const upperArm = .299, foreArm = .3
  const way = new T.Vector3(), bow = new T.Vector3(), axes = [0, 0, 0].map(() => new T.Vector3()), basis = new T.Matrix4()
  function reachFor({ arm, fore }, to, pole) {
    way.subVectors(to, arm.position)
    const d = T.MathUtils.clamp(way.length(), .1, upperArm + foreArm - .004)
    way.normalize()
    const along = (upperArm ** 2 - foreArm ** 2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, upperArm ** 2 - along ** 2))
    bow.copy(pole).addScaledVector(way, -pole.dot(way)).normalize()
    const [x, y, z] = axes
    // Up the arm from the elbow, and away from the way the elbow folds.
    y.copy(way).multiplyScalar(-along).addScaledVector(bow, -off).normalize()
    z.copy(way).multiplyScalar(-1)
    z.addScaledVector(y, -z.dot(y)).normalize()
    arm.quaternion.setFromRotationMatrix(basis.makeBasis(x.crossVectors(y, z), y, z))
    fore.rotation.set(Math.PI - Math.acos(T.MathUtils.clamp((upperArm ** 2 + foreArm ** 2 - d * d) / (2 * upperArm * foreArm), -1, 1)), 0, 0)
  }
  // The same for a leg in the frame of the hips. A knee folds the other way.
  const thigh = .425, calf = .395
  function stepOn({ leg, shin, foot }, to, pole, sole) {
    way.subVectors(to, leg.position)
    const d = T.MathUtils.clamp(way.length(), .2, thigh + calf - .004)
    way.normalize()
    const along = (thigh ** 2 - calf ** 2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2))
    bow.copy(pole).addScaledVector(way, -pole.dot(way)).normalize()
    const [x, y, z] = axes
    y.copy(way).multiplyScalar(-along).addScaledVector(bow, -off).normalize()
    z.copy(way).addScaledVector(y, -way.dot(y)).normalize()
    leg.quaternion.setFromRotationMatrix(basis.makeBasis(x.crossVectors(y, z), y, z))
    shin.rotation.set(Math.acos(T.MathUtils.clamp((thigh ** 2 + calf ** 2 - d * d) / (2 * thigh * calf), -1, 1)) - Math.PI, 0, 0)
    foot.quaternion.copy(leg.quaternion).multiply(shin.quaternion).invert().multiply(sole)
  }
  // Fix a hand to the end of the forearm, turned as asked in the chest's frame.
  const turn = new T.Quaternion(), tip = new T.Vector3()
  function attach({ arm, fore }, hand, want, wrist) {
    hand.quaternion.copy(turn.copy(arm.quaternion).multiply(fore.quaternion).invert()).multiply(want)
    hand.position.set(0, -foreArm, 0).sub(tip.copy(wrist).applyQuaternion(hand.quaternion))
  }
  // How a hand is carried in front of the body, and where it goes at the lips:
  // the place and turn of what it holds, and where the wrist joins it.
  const pose = (place, angles, wrist) => ({ place: new T.Vector3(...place), turn: new T.Quaternion().setFromEuler(new T.Euler(...angles)), wrist: wrist && new T.Vector3(...wrist) })
  const palmUp = { low: pose([.165, .315, -.36], [.06, .3, 0]), high: pose([.012, .062, -.2], [.62, 1.12, .1]), flat: pose([.1, .2, -.27], [-1.45, .2, 0]) }
  const upright = {
    low: pose([.19, .31, -.38], [0, .1, 0], [.04, -.03, .046]), high: pose([.005, -.1, -.33], [.02, .45, -.1], [.062, -.08, .026]),
    flat: pose([.16, .3, -.36], [-.5, .1, 0], [.04, -.03, .046]),
  }
  // Sticks in the fist, upright and leaning a little ahead.
  const bundled = { low: pose([.2, .27, -.35], [-.34, .1, -.06], [.04, -.03, .046]), high: pose([.2, .27, -.35], [-.34, .1, -.06], [.04, -.03, .046]), flat: pose([.16, .3, -.36], [-.8, .1, 0], [.04, -.03, .046]) }
  // A plantain leaf by its stalk, and how it is laid on the back of the left hand.
  const patch = [-.03, -.31, -.36]
  const leafy = { low: upright.low, high: pose([.045, -.27, -.37], [-.5, .1, 1.1], [.062, -.08, .026]), flat: upright.flat }
  let poultice, sorely = 0, aching = 0
  // The left hand is held up in front, bare. It is shaken when it has just been
  // stung, and kept still while there is a leaf on it.
  function nurse(limb, p, dt, still) {
    const leaf = p.sore === 3
    aching = p.sore === 2 ? aching + dt : 0
    sorely += ((p.sore > 1 ? 1 : 0) - sorely) * (still ? 1 : 1 - Math.exp(-dt * 10))
    if (poultice) poultice.visible = leaf && sorely > .5
    if (sorely < .02) return
    const { arm, fore, fist } = limb
    calm[0].copy(arm.quaternion)
    calm[1].copy(fore.quaternion)
    target.set(...patch).applyQuaternion(head.quaternion).add(head.position)
    if (!reduced && aching && aching < 1.2) target.x += .045 * Math.sin(aching * 31) * (1 - aching / 1.2)
    reachFor(limb, target, aside.set(-.5, -1, .25))
    arm.quaternion.slerpQuaternions(calm[0], turn.copy(arm.quaternion), sorely)
    fore.quaternion.slerpQuaternions(calm[1], turn.copy(fore.quaternion), sorely)
    fist.material = material(skin)
    if (leaf && !poultice) {
      poultice = new T.Mesh(plantainLeaf(), looseMaterial())
      poultice.position.set(.05, -.29, -.052)
      poultice.rotation.set(0, Math.PI, 1.25)
      poultice.scale.setScalar(.9)
      fore.add(poultice)
    }
  }
  const calm = [new T.Quaternion(), new T.Quaternion()]
  const target = new T.Vector3(), lips = new T.Vector3(), aside = new T.Vector3(), join = new T.Vector3()
  const want = new T.Quaternion(), level = new T.Quaternion(), across = new T.Vector3(1, 0, 0), euler = new T.Euler()
  let raise = 0, cheer = 0
  function bring(limb, hand, { low, high, flat }, drop, lying) {
    const rest = lying ? flat : low
    target.copy(rest.place)
    target.y -= .2 * drop
    target.z += .06 * drop
    // Level, whatever the back is doing.
    want.copy(rest.turn)
    if (!lying) want.premultiply(level.setFromAxisAngle(across, -chest.rotation.x))
    join.copy(rest.wrist ?? hand.userData.wrist)
    if (raise > .001) {
      target.lerp(lips.copy(high.place).applyQuaternion(head.quaternion).add(head.position), raise)
      // Clear the chest on the way up.
      target.z -= .07 * Math.sin(Math.PI * raise)
      want.slerp(turn.copy(head.quaternion).multiply(high.turn), raise)
      if (high.wrist) join.lerp(high.wrist, raise)
    }
    target.add(tip.copy(join).applyQuaternion(want))
    reachFor(limb, target, aside.set(.42 + .3 * raise, -1, .3 - .3 * raise))
    attach(limb, hand, want, join)
  }
  // Both hands on the binoculars: tilted in front of the chest, or at the eyes.
  let peer = 0
  function peerThrough(drop) {
    const { position, quaternion, userData } = binoculars
    // Thrown with both hands, from over the head.
    position.set(0, .345 - .16 * drop + .74 * drawn, -.335 + .22 * drawn)
    quaternion.setFromEuler(euler.set(-.8, 0, 0))
    if (peer > .001) {
      way.set(0, .122, -.232).applyQuaternion(head.quaternion).add(head.position)
      position.lerp(way, peer)
      position.z -= .05 * Math.sin(Math.PI * peer)
      quaternion.slerp(head.quaternion, peer)
    }
    for (const limb of limbs) {
      target.copy(userData.wrists[limb.side === 1 ? 0 : 1]).applyQuaternion(quaternion).add(position)
      reachFor(limb, target, aside.set(limb.side * (.55 - .17 * peer), -1, .35 - .4 * peer))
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
    const whole = palms[p.fish] ??= limb.fore.add(fishHand(p.fish)).children.at(-1), { item, wrist } = whole.userData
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
  function holdFood(hand, lying) {
    const { kind, way, lips, level } = hand.userData, side = kind !== 'wrap', plate = kind === 'plate'
    carried.place.set((side ? .15 : .19) - .1 * cheer, (lying ? .24 : side ? .335 : .31) + .13 * cheer, -.37 - .13 * cheer)
    carried.turn.setFromEuler(euler.set(plate ? level ? .04 : .2 : lying ? -.5 : 0, side ? .12 : .1, 0))
    if (kind === 'skewer') {
      // Carried upright, and held out low over the fire.
      carried.place.set(.2 - .06 * held, (lying ? .24 : .27) - .03 * held, -.35 - .09 * held)
      carried.turn.setFromEuler(euler.set(-.4 - 1.42 * held, .1 * (1 - held), -.06 * (1 - held)))
      lifted.turn.setFromEuler(euler.set(.5, 0, .95))
      lifted.place.set(0, .045, -.165).sub(sip.copy(lips).applyQuaternion(lifted.turn))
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
      lifted.turn.setFromEuler(euler.set(0, .02, 0))
      lifted.place.set(.13, -.13, -.44)
      return
    }
    if (way === 'soap') {
      lifted.turn.setFromEuler(euler.set(.1, .1, .08))
      lifted.place.set(0, .035, -.25).sub(sip.copy(lips).applyQuaternion(lifted.turn))
      return
    }
    lifted.turn.setFromEuler(euler.set(...(way === 'drink' ? [1.7, .1, .05] : way === 'bag' ? level ? [.06, .1, 0] : [.25, .15, .2] : side ? [0, .72, plate ? -.6 : -.18] : [.8, 0, .1])))
    // A packet is only brought a little higher and nearer.
    if (way === 'bag') lifted.place.set(.1, -.3, -.34)
    else lifted.place.set(0, .045, -.155).sub(sip.copy(lips).applyQuaternion(lifted.turn))
  }
  // The left hand has a finger and thumb for small things. `busy` goes from 0,
  // where it hangs beside the body, to 1, where they meet at `place`.
  let pinch
  const grown = new T.Quaternion()
  const hang = new T.Quaternion().setFromUnitVectors(new T.Vector3(-.072, -.088, .026).normalize(), new T.Vector3(0, 1, 0))
  function pinchAt(place, turned, busy) {
    const limb = limbs[0], { arm, fore } = limb
    if (!pinch) fore.add(pinch = leftPinch())
    join.copy(pinch.userData.joint)
    wristNow.set(0, -foreArm, 0).applyQuaternion(fore.quaternion).add(tip.set(0, -upperArm, 0)).applyQuaternion(arm.quaternion).add(arm.position)
    target.copy(place).add(tip.copy(join).applyQuaternion(turned))
    // Clear the front of the coat on the way.
    wristNow.lerp(target, busy).z -= .1 * Math.sin(Math.PI * busy)
    // The elbow points back while the arm hangs, and out once it is up.
    reachFor(limb, wristNow, aside.set(-.6 * busy, -1, 1.1 - .85 * busy))
    // By then it is turned as asked. Before that it follows the forearm.
    grown.copy(arm.quaternion).multiply(fore.quaternion).multiply(hang)
    attach(limb, pinch, grown.slerp(turned, T.MathUtils.smoothstep(busy, .2, .95)), join)
    pinch.visible = true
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
    if (morsel) morsel.visible = piece
    if (busy <= 0) return
    // The packet's mouth in the frame of the chest.
    freshen(hand)
    snack.copy(hand.userData.lips).applyMatrix4(hand.matrixWorld)
    chest.worldToLocal(snack)
    lips.set(-.005, .042, -.165).applyQuaternion(head.quaternion).add(head.position)
    const between = snack.lerp(lips, carry)
    between.z -= .05 * Math.sin(Math.PI * carry)
    between.x -= .05 * twist * reach
    if (morsel) {
      // A fork is level at the mouth, with the food towards it.
      const { tip: long = 0 } = morsel.userData, dive = long && 1.35 * carry
      morsel.quaternion.copy(slant).premultiply(turnBack.setFromAxisAngle(across, -dive))
      between.y += long * Math.cos(dive) * carry
      between.z -= long * Math.sin(dive) * carry
      morsel.position.copy(between)
    }
    pinchAt(between, want.copy(picking).slerp(feeding, carry), busy)
    pinch.userData.torn.visible = reach > .3 && open && tears(hand.userData.id)
  }
  // Draw the arm back for a throw, then swing it forward and let go.
  let drawn = 0, flung = Infinity
  const swingTime = .42
  const back = new T.Vector3(.43, .72, .17), front = new T.Vector3(.1, .56, -.52), done = new T.Vector3(.02, .22, -.42)
  function throwing(limb) {
    const { arm, fore } = limb, f = flung / swingTime
    wristNow.set(0, -foreArm, 0).applyQuaternion(fore.quaternion).add(tip.set(0, -upperArm, 0)).applyQuaternion(arm.quaternion).add(arm.position)
    if (f < 1) {
      if (f < .4) target.lerpVectors(back, front, T.MathUtils.smoothstep(f, 0, .4))
      else target.lerpVectors(front, done, T.MathUtils.smoothstep(f, .4, .75))
      wristNow.lerp(target, 1 - T.MathUtils.smoothstep(f, .7, 1))
    } else wristNow.lerp(back, drawn)
    const far = f < 1 ? 1 - T.MathUtils.smoothstep(f, 0, .5) : drawn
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
    if (own) shadowOnly()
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
  // Your own coat and head are too close to see on a sled. Only their shadow
  // falls beside you.
  let hollow
  function shadowOnly() {
    if (hollow) return
    hollow = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false })
    head.visible = true
    for (const part of collar) part.visible = true
    head.traverse(o => o.isMesh && coatParts.push(o))
    for (const part of [...coatParts, ...collar]) part.material = hollow
  }
  let puffed = 0
  const follow = new T.Vector3()
  let yaw = 0,
    phase = 0,
    pace = 0,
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
  function pointAt(limb, { x, y, z, lift }) {
    const { arm, fore } = limb
    freshen(chest)
    // Swimmers lean over, so judge what is behind by the way they face.
    root.worldToLocal(spot.set(x, y, z)).y -= 1.4
    lift *= 1 - T.MathUtils.smoothstep(spot.z / spot.length(), .35, .75)
    if (lift < .01) return false
    chest.worldToLocal(spot.set(x, y, z)).sub(arm.position).normalize()
    if (!finger) fore.add(finger = openHand(false, true))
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
  // Hang from a bar with both hands. `bar` is its height above the soles and
  // `lift` goes from straight arms to the chin over the bar. The figure's arms
  // are a little short, so the body follows the hands.
  function hangFrom(bar, lift) {
    chest.rotation.x = -.05
    hips.position.y = bar - .55 + .43 * lift - .499 - chest.position.y
    hips.position.z = .2 - barAhead
    for (const limb of limbs) {
      target.set(limb.side * .26, bar - hips.position.y - chest.position.y, -.2).applyAxisAngle(across, .05)
      reachFor(limb, target, aside.set(limb.side * .7, -1, .15))
    }
  }
  // Hands and boots on the holds they have been told to be on. The body goes along smoothly, and a
  // hand or a boot that has a new hold swings over to it.
  const holds = Array.from({ length: 4 }, () => ({ from: new T.Vector3(), to: new T.Vector3(), at: new T.Vector3(), t: 1 }))
  const local = holds.map(() => new T.Vector3()), joint = new T.Vector3(), shift = new T.Vector3()
  const sole = new T.Quaternion(), splay = new T.Euler(0, 0, 0, 'YXZ'), passing = .2
  function onHolds(p, dt, still) {
    const [wall, ...cm] = p.grip, nx = Math.sin(wall), nz = Math.cos(wall)
    freshen(root)
    holds.forEach((h, i) => {
      spot.set(p.x + cm[3 * i] / 100, p.y + cm[3 * i + 1] / 100, p.z + cm[3 * i + 2] / 100)
      if (still || !previous?.grip) {
        h.from.copy(spot)
        h.to.copy(spot)
        h.t = 1
      } else if (h.to.distanceTo(spot) > .03) {
        h.from.copy(h.at)
        h.to.copy(spot)
        h.t = 0
      }
      h.t = Math.min(1, h.t + dt / passing)
      const e = h.t * h.t * (3 - 2 * h.t), off = .1 * Math.sin(Math.PI * h.t)
      h.at.lerpVectors(h.from, h.to, e)
      local[i].set(h.at.x + nx * off, h.at.y, h.at.z + nz * off)
      root.worldToLocal(local[i])
    })
    const [lh, rh, lf, rf] = local
    // Lean with the wall.
    const tilt = T.MathUtils.clamp(Math.atan2(lf.z + rf.z - lh.z - rh.z, Math.max(.6, lh.y + rh.y - lf.y - rf.y)), -.35, .8)
    chest.rotation.x = -.8 * tilt
    hips.rotation.x = 0
    hips.position.set(0, .9, 0)
    chest.position.set(0, 0, 0)
    // The arms of the figure are shorter than those of the climber, so the body follows the hands.
    for (let pass = 0; pass < 4; pass++) limbs.forEach(({ side }, i) => {
      joint.set(side * .235, .499, 0).applyAxisAngle(across, chest.rotation.x).add(hips.position)
      shift.copy(local[i]).sub(joint)
      // The palm, and not the wrist, lies on the rock.
      const over = shift.length() - (upperArm + foreArm + .03)
      if (over > 0 && holds[i].t > .5) hips.position.addScaledVector(shift.normalize(), .7 * over)
    })
    limbs.forEach((limb, i) => {
      joint.copy(local[i]).sub(hips.position).applyAxisAngle(across, -chest.rotation.x)
      joint.z += .05
      reachFor(limb, joint, aside.set(limb.side * .55, -1, .3))
      // The toes stand on the hold, the heel hangs out a little.
      sole.setFromEuler(splay.set(.12, -limb.side * .5, 0))
      joint.copy(local[2 + i]).sub(hips.position)
      joint.y += .1
      joint.z += .15
      joint.x += limb.side * -.05
      stepOn(limb, joint, aside.set(limb.side, .35, -.35), sole)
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
  function update(p, dt, slot, camera, instant, wave, pickup = 0, aim = null, age = Infinity, cat = null, strike = 0, grasp = null, every = 40) {
    if (!p) {
      root.visible = false
      previous = null
      return
    }
    shell.color.setHex(coat ?? jacketColor(slot))
    for (let i = downy.length - 1; i >= 0; i--) {
      if ((downy[i].left -= dt) > 0) continue
      downy[i].model.removeFromParent()
      downy.splice(i, 1)
    }
    const seated = p.seatYaw != null
    shadow.visible = !seated && !p.onShoulders && !p.jumping && !p.climbing && p.depth < 0.03
    const pos = root.position
    const snap = !previous || Math.hypot(p.x - pos.x, p.z - pos.z, p.y - pos.y) > 7.5
    // Down in the snow they fall over backwards on the spot. The place of the
    // figure goes from the soles to the eyes, so it must not slide there.
    const snowy = !!p.lying && p.sweep != null, turned = snowy !== (!!previous?.lying && previous.sweep != null)
    if (turned && !snap) rising = snowy ? 0 : .6
    fallen = !snowy ? 0 : snap && !own || instant || reduced ? 1 : Math.min(1, fallen + dt / .8)
    rising = Math.max(0, rising - dt)
    const x = pos.x, z = pos.z
    const rides = p.ride != null && p.seatYaw != null && !p.lying
    // Where the sled is has been evened out already.
    if (snap || instant || turned || rides) {
      pos.copy(p)
      follow.copy(p)
    } else {
      // At 30 fps, assigning every packet to a frame boundary makes a
      // steady run pulse. Split the pre-arrival time between samples so
      // even a packet just before drawing gets half a frame of response.
      const prior = Math.max(0, dt - age) * .5, rate = every > 55 ? Math.max(16, 2000 / every) : 50
      if (prior) track(previous, prior, rate)
      track(p, dt - prior, rate)
    }
    const dx = pos.x - x, dz = pos.z - z
    const blend = snap || instant ? 1 : 1 - Math.exp(-dt * 22)
    daypack.visible = !!p.pack
    putOn(p.helmet)
    cheer += ((p.up === 'clink' ? 1 : 0) + .7 * (p.food ? strike : 0) - cheer) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 11))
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
    const facing = p.seatYaw ?? p.hang?.[1] ?? p.grip?.[0] ?? (kneels ? Math.atan2(pos.x - pet.x, pos.z - pet.z) : p.yaw)
    yaw += Math.atan2(Math.sin(facing - yaw), Math.cos(facing - yaw)) * (turned || rides ? 1 : blend)
    // Look around without rotating legs through the backrest.
    const look = seated || p.hang || p.grip ? Math.atan2(Math.sin(p.yaw - facing), Math.cos(p.yaw - facing)) : 0
    head.rotation.y += (T.MathUtils.clamp(look, -1.24, 1.24) - head.rotation.y) * blend
    root.rotation.set(0, yaw, 0)
    chest.rotation.z = head.rotation.z = 0
    const distance = snap || turned ? 0 : Math.hypot(dx, dz)
    const speed = distance / Math.max(0.01, dt)
    // On ice they glide with their feet still.
    pace += ((p.sliding ? 0 : Math.min(1, speed / 3.2)) - pace) * blend
    if (!p.sliding) phase += distance * (p.swimming ? 1.8 : 3.33) * (dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0 ? -1 : 1)
    immersion += (p.depth - immersion) * blend
    if (turned && !snowy && !snap) duck = .97
    duck += (Math.max(p.crouch / 0.67, stoop && kneels ? .97 : 0, grasp ? low : 0) - duck) * (rising ? 1 - Math.exp(-dt * 6) : stoop || heave ? 1 - Math.exp(-dt * 9) : blend)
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
    head.rotation.x += (tilt - p.pitch * 0.63 - duck * 0.36 - head.rotation.x) * blend
    // Rotate about the hips in the walker's local frame. Positive X
    // takes the head towards +Z (backwards). Ease through the last packet.
    if (!p.jumping) flip = 0
    else flip += ((p.flip ?? (flip ? 1 : 0)) - flip) * blend
    const tuck = Math.sin(Math.PI * flip) ** 2
    hips.rotation.x = Math.PI * (1 - Math.cos(Math.PI * flip))
    const walk = Math.sin(phase) * pace * (1 - tuck)
    const bend = duck * 1.105
    hips.position.y = 0.929 - 0.46 * duck - 0.945 * immersion + 0.026 * Math.abs(walk)
    chest.position.y = -0.109 * duck
    chest.position.z = seated ? -0.024 : 0
    chest.rotation.x = -0.54 * duck - 0.065 * pace - 0.49 * tuck - lean * heave
    if (seated) {
      hips.position.y = 0.1
      chest.rotation.x = -0.14
    }
    // Face up along the bed with the feet ahead of the pillow.
    hips.position.z = p.lying ? -0.76 : stoop ? -stoop * T.MathUtils.clamp(Math.hypot(pet.x - pos.x, pet.z - pos.z) - .66, 0, 1.6) : 0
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
    } else hips.position.x = 0
    if (p.swimming) {
      const tread = shoulderHeight({ depth: p.depth }) - shoulders
      hips.position.y = T.MathUtils.lerp(0.115, tread, treading)
      chest.rotation.x = T.MathUtils.lerp(-1.18, -0.05, treading)
      head.rotation.x = T.MathUtils.lerp(1.03 - p.pitch * 0.26, -p.pitch * 0.5, treading)
    }
    if (sunk > 0.001) hips.position.y += (shoulderHeight(p) - shoulders - 0.05 - hips.position.y) * sunk
    // The sled is not held up in front. Its rope runs back from the fist.
    const cord = p.food === sledId, leads = rides && sitOnSled(p, dt, snap || instant || reduced)
    const carrying = !!(p.lens || p.rocket || p.snowball || p.sparkler || p.can || p.cracker || p.finds || p.food && !cord && !(rides && isSled(p.food))) && !wave && !p.climbing && !p.swimming
    flung += dt
    drawn += ((carrying && p.pull || 0) - drawn) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 12))
    if (pinch) pinch.visible = false
    for (const limb of limbs) {
      const { side, arm, fore, fist, leg, shin, foot } = limb
      const swing = side * walk
      if (!rides) {
        leg.rotation.set(bend + swing * 0.62 + (p.jumping ? 0.32 : 0) + 1.62 * tuck, 0, p.onShoulders ? side * 0.16 : 0)
        shin.rotation.x = -bend * 2 - Math.max(0, -swing) * 0.54 - (p.jumping ? 0.65 : 0) - 1.53 * tuck
        foot.rotation.x = -leg.rotation.x - shin.rotation.x
      }
      arm.rotation.x = -swing * 0.57 + duck * 0.98 + 0.81 * tuck
      fore.rotation.x = 0.24 + pace * 0.48 + duck * 0.48 + 0.82 * tuck
      arm.rotation.y = fore.rotation.z = 0
      arm.rotation.z = side * 0.093
      if (p.swimming) {
        leg.rotation.x = T.MathUtils.lerp(-1.26 + swing * 0.27, 0.5 + swing * 0.3, treading)
        shin.rotation.x = T.MathUtils.lerp(-0.2, -0.8, treading)
        foot.rotation.x = 0.36
        arm.rotation.x = T.MathUtils.lerp(2.38 + swing * 0.46, 0.45, treading)
        arm.rotation.z = side * T.MathUtils.lerp(0.85 + Math.cos(phase) * 0.47, 1.15, treading)
      }
      // Your own right arm is already there when it holds something.
      if (own) arm.visible = side < 0 || !p.busy
      if (rides) holdOn(limb, leads, !!p.disc)
      else if (seated) {
        leg.rotation.x = Math.PI / 2
        shin.rotation.x = -1.45
        foot.rotation.x = -leg.rotation.x - shin.rotation.x
        arm.rotation.x = 0.24
        arm.rotation.z = -side * 0.125
        fore.rotation.x = 0.84
      }
      if (p.lying) {
        leg.rotation.x = shin.rotation.x = 0
        foot.rotation.x = 0.2
        arm.rotation.x = -0.02
        arm.rotation.z = side * 0.12
        fore.rotation.x = 0.06
        if (snowy) {
          arm.rotation.x = fore.rotation.x = 0
          arm.rotation.z = side * (armAngle(swept) + .6 * Math.sin(Math.PI * fallen))
          leg.rotation.z = side * legAngle(swept)
        }
      }
      if (p.climbing) {
        arm.rotation.x = 2.45
        if (!p.hang && !p.grip) {
          // Hand over hand: one arm reaches for the next hold while the other knee comes up.
          const reach = Math.sin(p.y * 5.6 + (side > 0 ? Math.PI : 0) + 1.7 * (p.x + p.z))
          arm.rotation.x = 2.3 + .4 * reach
          fore.rotation.x = .62 - .42 * reach
          leg.rotation.x = .72 - .45 * reach
          shin.rotation.x = -1.15 + .55 * reach
          foot.rotation.x = .3
        }
      }
      else if (cord && side === 1 && !seated && !p.swimming && !p.onShoulders) {
        // Pulled along, with the arm behind.
        arm.rotation.x = -.5 + .5 * duck - .08 * swing
        fore.rotation.x = .1
        arm.rotation.z = .16
      }
      // The gloves stay on until the arm has come down from a throw.
      fist.material = material(carrying || snowy || rides || cord || flung < swingTime ? navy : skin)
      if (side === 1) {
        if (carrying) {
          if (p.lens && !binoculars) {
            binoculars = binocularHands()
            chest.add(binoculars)
          }
          if (p.rocket && !rocket) {
            rocket = carryHand(true)
            rocket.position.set(-.035, -.338, -.023)
            rocket.rotation.x = -1.5
            fore.add(rocket)
          }
          if (p.sparkler && !wand) {
            spark = sparklerModel()
            wand = carryHand(true, spark.stick)
            wand.position.set(-.035, -.338, -.023)
            fore.add(wand)
          }
          if (p.can && !tins.has(p.can)) {
            const tin = sprayHand(p.can)
            tin.position.set(-.035, -.338, -.03)
            tins.set(p.can, tin)
            fore.add(tin)
          }
          if (p.cracker && !bangers[p.cracker]) {
            const hand = bangers[p.cracker] = crackerHand(p.cracker)
            hand.position.set(-.035, -.338, -.023)
            fore.add(hand)
          }
          if (p.finds && !gathered[p.finds]) {
            const palm = gathered[p.finds] = findsHand(p.finds)
            fore.add(palm)
          }
          if (p.food && !meals[p.food]) fore.add(meals[p.food] = foodHand(p.food))
          if (p.food) {
            // A gulp takes a moment, and a new bottle is full at once.
            if (p.food !== previous?.food || p.left > poured || reduced) poured = p.left
            else poured += (p.left - poured) * (1 - Math.exp(-7 * dt))
            meals[p.food].userData.show(food(p.food).way === 'drink' ? poured : p.left, p.eating && meal.open, (p.toast ?? 0) / 20)
          }
          puffed = p.blowing ? puffed + dt : 0
          if (p.finds === 'clocks') gathered.clocks.userData.show(fluffLeft(p.fluff ?? 2, p.blowing ? puffed : undefined))
          else if (p.finds) gathered[p.finds].userData.show(mouthful[p.finds] > 1 ? 11 : p.finds === 'sticks' ? 5 : p.finds === 'leaves' ? 2 : 4, p.dry)
          if (p.snowball && !snowball) {
            const snow = ball(fore, 0xeef6ff, 0, 0, 0, .079, .079, .079)
            snowball = carryHand('ball', snow)
            fore.add(snowball)
          }
          const reachDown = p.reaching ? 0 : T.MathUtils.smoothstep(pickup, 0, .3)
          arm.rotation.x = p.reaching ? 1.18 - .56 * p.pitch : .34 + .15 * reachDown
          // Reaching brings the burning tip across onto the line of sight.
          arm.rotation.z = p.reaching ? -.2 : .17
          fore.rotation.x = (p.reaching ? .35 : p.rocket ? 1.16 : 1.3) - chest.rotation.x - .98 * reachDown
          // Keep the tin upright however the arm is bent.
          if (p.can) tins.get(p.can).rotation.x = -arm.rotation.x - fore.rotation.x - chest.rotation.x
          if (p.cracker) {
            // Held up and away from the coat once it is burning.
            burnt = p.lit ? burnt + dt : 0
            if (p.lit) arm.rotation.x += .5
            bangers[p.cracker].rotation.x = -1.5
            bangers[p.cracker].userData.show(p.lit ? Math.max(.1, crackerKinds[p.cracker].fuse - burnt) : 0, reduced)
          }
          if (p.sparkler) {
            wand.rotation.x = p.reaching ? -2.83 - .32 * p.pitch : -1.68
            spark.update(p.sparkTime, reduced)
          }
          const cupped = p.snowball ? snowball : p.finds && gathered[p.finds]
          raise += ((p.food ? meal.raise : p.eating || p.blowing || p.finds === 'leaves' && p.sore === 3 ? 1 : p.finds === 'leaves' ? strike : 0) - raise) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * (p.food ? 30 : 13)))
          peer += ((p.looking ? 1 : 0) - peer) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 10))
          if (cupped) bring(limbs[1], cupped, p.finds === 'clocks' ? upright : p.finds === 'leaves' ? leafy : p.finds === 'sticks' ? bundled : palmUp, reachDown, p.lying)
          else if (p.food) {
            const hand = meals[p.food]
            held += ((p.roasting ? 1 : 0) - held) * (snap || instant || reduced ? 1 : 1 - Math.exp(-dt * 7))
            if (hand.userData.kind === 'rod') holdRod(hand, p, facing, dt, snap || instant || reduced)
            else holdFood(hand, p.lying)
            bring(limbs[1], hand, mealPoses, reachDown, p.lying)
            if (p.eating && (way === 'bag' || meal.reach)) nibble(hand, meal)
          }
          else if (p.lens) peerThrough(reachDown)
        } else raise = peer = held = 0
        if (morsel && !(carrying && p.food && p.eating && meals[p.food].userData.way === 'bag')) morsel.visible = false
        limbs[0].fist.visible = !(carrying && p.lens) && !pinch?.visible
        const angling = carrying && p.food === rodId
        if (angling) leftOnRod(p, reduced)
        else {
          root.userData.tackle = null
          for (const id in palms) palms[id].visible = false
        }
        if (binoculars) binoculars.visible = carrying && !!p.lens
        if (rocket) rocket.visible = carrying && !!p.rocket
        if (wand) wand.visible = carrying && !!p.sparkler
        if (snowball) snowball.visible = carrying && !!p.snowball
        for (const [id, tin] of tins) tin.visible = carrying && p.can === id
        for (const id in bangers) bangers[id].visible = carrying && p.cracker === id
        for (const id in gathered) gathered[id].visible = carrying && p.finds === id
        for (const id in meals) meals[id].visible = carrying && p.food === id
        if ((flung < swingTime || (drawn > .01 && !p.lens)) && !wave && !p.climbing && !p.swimming) throwing(limbs[1])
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
          // The palm goes up and out to the friend in front.
          reachFor(limbs[1], target.set(.2 - .08 * lift, .08 + .56 * lift, -.16 - .17 * lift - .2 * strike), aside.set(.55, -1, .35))
          attach(limbs[1], hand, want.identity(), join.set(0, 0, 0))
        } else {
          hand.position.set(0, -.273, 0)
          hand.rotation.set(0, 0.43, Math.PI + 0.17 * swing)
        }
        hand.visible = lift > 0.16
        fist.visible = !hand.visible && !carrying
      }
    }
    if (p.hang) {
      const bar = p.y + p.hang[0] - pos.y
      hangFrom(bar, T.MathUtils.clamp((hangDrop + 1.77 - p.crouch - bar) / pullHeight, 0, 1))
      for (const { leg, shin, foot } of limbs) {
        leg.rotation.x = .1 + bend
        shin.rotation.x = -.24 - bend * 2
        foot.rotation.x = -.3
      }
    }
    if (p.grip) onHolds(p, dt, snap || instant || reduced)
    const pointing = !!aim && !wave && !carrying && !p.climbing && pointAt(limbs[1], aim)
    if (p.swimming || p.climbing || rides || p.lying || p.food === rodId || p.lens || heave || stoop) sorely = 0
    else if (p.sore > 1 || sorely) nurse(limbs[0], p, dt, snap || instant || reduced)
    if (poultice && !sorely) poultice.visible = false
    if (stoop) strokeCat(limbs[carrying ? 0 : 1])
    if (heave) hold()
    if (finger) finger.visible = pointing
    if (pointing) limbs[1].fist.visible = false
    previous = p
    if (measured) root.matrixWorldNeedsUpdate = true
    measured = false
    // Don't draw the rider's boots through the supporting player's eyes. On a
    // short bench two people sit half a metre apart and still see each other.
    root.visible = !camera || (p.onShoulders
      ? Math.hypot(camera.x - pos.x, camera.z - pos.z) > 0.75
      : camera.riding || Math.hypot(camera.x - pos.x, camera.z - pos.z, camera.y - pos.y) > (rides ? .2 : seated ? .45 : .55))
  }
  return { root, chest, head, limbs, collar, update, touch, wear, fluff,
    fling() { if (!reduced) flung = 0 } }
}
