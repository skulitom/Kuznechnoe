import * as T from 'three'
import { shopperModel } from './shopperModel.js'
import { stepwise } from './frameBudget.js'
import { footwork } from './gait.js'
import { calf, handDown, hipX, thigh, upperArm } from './bodyShape.js'

const { min, max, sin, cos, exp, hypot, sqrt, PI } = Math
const { lerp, smoothstep } = T.MathUtils
const down = new T.Vector3(0, -1, 0)

// Aim two joint-local pieces at a point in the figure's frame. Knees point
// ahead, elbows out and back. Keep the wrists attached at full extension.
function limbs() {
  const axis = new T.Vector3(), pole = new T.Vector3(), segment = new T.Vector3()
  return (upper, lower, end, a, b, px, py, pz) => {
    const origin = upper.position, target = end.position
    axis.subVectors(target, origin)
    const d = min(a + b - .001, max(.06, axis.length()))
    axis.normalize()
    target.copy(origin).addScaledVector(axis, d)
    pole.set(px, py, pz)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
    const along = (a * a - b * b + d * d) / (2 * d)
    lower.position.copy(origin).addScaledVector(axis, along).addScaledVector(pole, sqrt(max(0, a * a - along * along)))
    upper.quaternion.setFromUnitVectors(down, segment.subVectors(lower.position, origin).normalize())
    lower.quaternion.setFromUnitVectors(down, segment.subVectors(target, lower.position).normalize())
  }
}

function rig(id, { geometry, names, size }) {
  const root = new T.Group()
  root.name = id
  root.scale.setScalar(size)
  const joints = {}, bones = names.map(name => {
    const bone = new T.Bone()
    bone.name = name
    joints[name] = bone
    return bone
  })
  const { coat, head, eyes, mouth, scarf, hat, parcel, goods } = joints
  root.add(...bones)
  coat.add(head, scarf)
  head.add(eyes, mouth)
  if (hat) head.add(hat)
  if (goods) parcel.add(goods)
  head.position.set(0, .603, -.022)
  // The pieces have already been modelled in joint coordinates. No rest
  // offsets to undo, even for the features in the frame of the head.
  const body = new T.SkinnedMesh(geometry, new T.MeshLambertMaterial({
    vertexColors: true, side: T.DoubleSide, transparent: true, forceSinglePass: true, userData: { late: true },
  }))
  body.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4())
  body.boundingSphere = new T.Sphere(new T.Vector3(0, .96, 0), 1.28)
  body.castShadow = body.receiveShadow = true
  root.add(body)
  return { root, joints, body }
}

// Make each joint in a separate pause. Reserve the prepared skeleton for
// the first view. Any subsequent view can still reuse its geometry.
const models = new Map()
const byShop = { getWorldPosition: to => to.set(1195, 28, 70) }
const builders = Object.fromEntries(['vera', 'tamara', 'pavel'].map(id => [id, stepwise(function* () {
  const model = yield* shopperModel(id)
  const first = rig(id, model)
  models.set(id, { model, first })
  return first.root
}, byShop)]))
export const shopperViews = Object.values(builders)

// In a startle Vera brings her free hand to her chest, Tamara shields
// her face with her forearm and Pavel catches the paper in both hands.
const guard = {
  vera: { duck: .21, lean: .13, hand: [.085, .39, -.28], tilt: -.7 },
  tamara: { duck: .39, lean: .28, hand: [.145, .665, -.374], tilt: -.34 },
  pavel: { duck: .32, lean: .23, hand: [.1, .529, -.45], tilt: -1.27 },
}

export function shopperView(id, reduced = false) {
  const brace = guard[id]
  builders[id]()
  const entry = models.get(id), { size, width } = entry.model
  const { root, joints, body } = entry.first ?? rig(id, entry.model)
  entry.first = null
  const { hips, coat, head, eyes, mouth, scarf, hat, handL, handR, parcel, goods } = joints
  const vera = id === 'vera', pavel = id === 'pavel', phase = vera ? .71 : pavel ? 2.97 : 1.58
  const legs = ['L', 'R'].map((suffix, i) => ({
    side: i * 2 - 1, arm: joints['arm' + suffix], fore: joints['fore' + suffix], hand: joints['hand' + suffix],
    leg: joints['leg' + suffix], shin: joints['shin' + suffix], boot: joints['boot' + suffix],
  }))
  const solve = limbs(), steps = footwork(reduced)
  let placed = false, swing = 0, weight = 0
  function update(p, dt) {
    const { x, y, z, yaw, loaded, winter, pitch = 0, look = 0, feed = 0, wave = 0, talk = 0, speed = 0 } = p
    // The stair door is static. Ease out at the sill, bag and all.
    body.material.opacity = p.action === 'home' ? 1 - smoothstep(p.pause, .68, 1.4) : 1
    // Drive the stride with displacement, including turns and the last step
    // at a stop. A neighbour reappearing out of the shop starts on both feet.
    const dx = (x - root.position.x) / size, dz = (z - root.position.z) / size
    const snap = !placed || hypot(dx, dz) > max(.8, 4 * dt) || dt > .35
    const attention = reduced ? 0 : p.attention ?? 0
    const flinch = reduced ? 0 : (p.flinch ?? 0) * (1 - feed)
    const duck = .57 * feed + brace.duck * flinch
    const gait = steps.walk({ x: x / size, z: z / size, dx, dz, dt, facing: yaw, snap, duck })
    placed = true
    root.position.set(x, y, z)
    root.rotation.y = yaw
    const time = reduced ? 0 : p.time + phase
    const breath = sin(time * 1.59), idle = 1 - max(talk, wave, feed, attention)
    const moving = smoothstep(speed, .04, .85)
    const reading = pavel && !reduced ? idle * (1 - moving) * smoothstep(cos(.68 * time), -.18, .56) : 0
    const h = gait.hips
    swing += (gait.swing[0] - swing) * (snap || reduced ? 1 : 1 - exp(-17 * dt))
    weight += ((loaded ? 1 : 0) - weight) * (snap || reduced ? 1 : 1 - exp(-4 * dt))
    hips.position.set(h.x, h.y, .096 * feed + .037 * flinch)
    hips.rotation.set(.68 * feed + .22 * flinch, h.turn + h.twist, h.roll, 'YXZ')
    coat.position.copy(hips.position)
    const lean = (vera ? -.11 : pavel ? -.058 : -.014) - .039 * moving - .74 * feed - .052 * reading - brace.lean * flinch
    coat.rotation.set(lean + .009 * breath, h.turn * .45 - h.twist + .14 * look + .055 * talk * sin(2 * time),
      -.66 * h.roll - .024 * weight + .037 * wave, 'YXZ')
    const glance = idle * .04 * sin(.81 * time)
    head.rotation.set(-pitch - .46 * reading - coat.rotation.x * (1 - .88 * feed) - .082 * feed - .12 * flinch + .065 * talk * sin(4.6 * time),
      look - coat.rotation.y + glance, -coat.rotation.z + .065 * talk + .03 * sin(time), 'YXZ')
    const blink = reduced ? 0 : smoothstep(cos(1.46 * time + .37 * sin(2.14 * time)), .992, .9993)
    eyes.position.set(-.006 * sin(look * 2), .144 - .004 * reading, 0)
    eyes.scale.y = 1 - .93 * max(blink, flinch * .8)
    const speech = talk * (.55 + .28 * sin(13 * time) + .17 * sin(21 * time))
    mouth.position.set(0, .064 - .004 * speech, 0)
    mouth.scale.set(1 + .13 * wave - .22 * speech, 1 + 1.42 * speech + .23 * wave, 1)
    scarf.scale.setScalar(winter ? 1 : 0)
    if (hat) hat.scale.setScalar(winter ? 1 : 0)
    if (goods) goods.scale.setScalar(loaded ? 1 : 0)

    // Left hand carries the weight. The bag stays upright and trails the
    // arm. Pavel holds the paper up to read and lowers it to greet someone.
    if (pavel) {
      const hold = 1 - moving
      handL.position.set(-.322 + .145 * hold, h.y - .084 + .258 * hold + .107 * reading, -.105 + .123 * swing - .316 * hold)
      const paper = handL.position
      paper.set(lerp(paper.x, -.129, flinch), lerp(paper.y, h.y + .525, flinch), lerp(paper.z, -.445, flinch))
      parcel.rotation.set(lerp(-2.48 + 2.05 * hold - .19 * reading, -.13, flinch),
        lerp(-1.17 + 1.34 * hold, .012, flinch), .05 + .12 * moving)
    } else {
      handL.position.set(-(vera ? .418 : .352) + h.x, h.y - .058 - .017 * weight + .017 * swing, -.086 + .156 * swing - .088 * feed)
      handL.position.y += .152 * flinch
      handL.position.z -= .082 * flinch
      parcel.rotation.set(-.11 * swing + .019 * moving * sin(time * 4), .08, -.032 * swing)
    }
    // Open hand, fingers up in a wave, palm offered in conversation. To
    // feed a cat the knees soften first and the hand reaches beyond them.
    const beat = .5 + .5 * sin(4.24 * time + .7 * sin(1.3 * time)), wag = sin(9.3 * time)
    const lift = talk * (.51 + .38 * beat), shoulder = width - .014
    const hand = handR.position
    hand.set(shoulder + .084 + h.x, h.y - .086 + .061 * swing ** 2, -.098 - .237 * swing)
    hand.x = lerp(hand.x, .276 + .082 * sin(2.3 * time), lift)
    hand.y = lerp(hand.y, h.y + .43, lift)
    hand.z = lerp(hand.z, -.543, lift)
    hand.x = lerp(lerp(hand.x, .421 + .081 * wag, wave), .205, feed)
    hand.y = lerp(lerp(hand.y, h.y + .711, wave), .519, feed)
    hand.z = lerp(lerp(hand.z, -.288, wave), -.757, feed)
    handR.rotation.set(lerp(lerp(-2.96 + .51 * swing + 1.57 * lift, -.08, wave), -2.48, feed),
      (1 - max(wave, feed)) * (-1.05 + .69 * lift), -.29 * wag * wave + .14 * lift, 'ZXY')

    if (flinch) {
      const [across, up, forward] = brace.hand
      hand.set(lerp(hand.x, across, flinch), lerp(hand.y, h.y + up, flinch), lerp(hand.z, forward, flinch))
      const fingers = handR.rotation
      fingers.set(lerp(fingers.x, brace.tilt, flinch), lerp(fingers.y, -.19, flinch), lerp(fingers.z, .18, flinch), 'ZXY')
    }

    for (const [i, { side, arm, fore, hand, leg, shin, boot }] of legs.entries()) {
      const foot = gait.feet[i]
      leg.position.set(side * hipX, 0, 0).applyQuaternion(hips.quaternion).add(hips.position)
      boot.position.set(foot.x, foot.y, foot.z)
      boot.rotation.set(-foot.tip, foot.yaw, 0, 'YXZ')
      solve(leg, shin, boot, thigh, calf, side * (.11 + .17 * feed), 0, -1)
      arm.position.set(side * shoulder, .488, 0).applyQuaternion(coat.quaternion).add(coat.position)
      solve(arm, fore, hand, upperArm, handDown, side * .73, -1, .71)
    }
    parcel.position.copy(handL.position)
  }
  return { root, hand: handR, update }
}
