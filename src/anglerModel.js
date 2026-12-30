import * as T from 'three'
import { pieces } from './pickerModel.js'
import { roadsterTint as enamel, visit } from './anglerPath.js'
import { bodyView } from './bodyView.js'
import { ankleHeight, hipX, shoulderX, shoulderY, neckY, calf, thigh, upperArm, handDown } from './bodyShape.js'

const { PI, sin, cos, min, max, sqrt } = Math
const { smoothstep: ease, lerp } = T.MathUtils
const sides = [-1, 1], metal = 0xd9dace, rubber = 0x292626, hide = 0x71402a, ochre = 0xf1ae40
const paint = new T.MeshLambertMaterial({ vertexColors: true, userData: { late: true } })
function joint(parent, geometry) {
  const node = geometry ? new T.Mesh(geometry, paint) : new T.Group()
  node.castShadow = node.receiveShadow = true
  parent.add(node)
  return node
}

// A low step-through roadster with the tackle box strapped to its carrier.
function bicycle(root) {
  const bike = joint(root), frame = pieces(), fork = pieces(), crank = pieces(), wheel = pieces()
  bike.name = 'Roadster'
  for (const [ink, r, w] of [[rubber, .32, .025], [metal, .299, .012]])
    wheel.ring(ink, 0, 0, 0, r, w).rotateY(PI / 2)
  wheel.rod(metal, [-.07, 0, 0], [.07, 0, 0], .026)
  for (let i = 0; i < 16; i++) {
    const a = i * PI / 8
    wheel.rod(metal, [i % 2 ? -.033 : .033, 0, 0], [0, .3 * cos(a), .3 * sin(a)], .003, .003, 4)
  }
  wheel.slab(ochre, 0, .23, .047, .015, .026, .067)
  const axle = [0, .31, .04], seat = [0, .81, .155], stem = [0, .8, -.409]
  frame.rod(enamel, axle, seat, .023)
  frame.rod(enamel, axle, [0, .67, -.44], .024)
  frame.rod(enamel, [0, .41, .063], stem, .019)
  frame.oval(hide, 0, .814, .153, .108, .038, .128)
  frame.oval(hide, 0, .813, .062, .049, .03, .098)
  frame.slab(metal, 0, .737, .52, .18, .024, .432)
  frame.slab(0xd87423, 0, .839, .53, .34, .174, .327)
  frame.slab(ochre, 0, .938, .53, .35, .04, .337)
  frame.slab(0xcc3623, 0, .723, .742, .085, .055, .025)
  frame.ring(metal, 0, 0, 0, .096, .012).rotateY(PI / 2).translate(.067, .31, .04)
  fork.rod(metal, [0, 0, 0], [0, .656, .148], .017)
  fork.oval(rubber, 0, .545, .046, .048, .049, .083)
  fork.oval(0xfff6cf, 0, .545, -.018, .044, .045, .029)
  for (const s of sides) {
    const rear = [s * .055, .345, .52]
    frame.rod(enamel, rear, seat, .012)
    frame.rod(enamel, rear, axle, .013)
    frame.rod(metal, rear, [s * .067, .74, .66], .008)
    frame.slab(hide, s * .1, .861, .53, .027, .206, .344)
    frame.rod(rubber, [.067, .31 + s * .096, .04], [.067, .345 + s * .04, .52], .006)
    crank.rod(metal, [0, 0, 0], [s * .102, 0, 0], .022)
    crank.rod(metal, [s * .102, 0, 0], [s * .102, s * .155, 0], .015)
    fork.rod(enamel, [s * .055, 0, 0], [0, .46, .114], .016)
    fork.wire(metal, .013, [0, .656, .148], [s * .16, .666, .151], [s * .26, .693, .195])
    fork.rod(hide, [s * .216, .685, .175], [s * .315, .7, .217], .019)
  }
  joint(bike, frame.finish())
  const steering = joint(bike, fork.finish()), chain = joint(bike, crank.finish())
  steering.name = 'Fork'
  steering.position.set(0, .345, -.52)
  chain.position.set(...axle)
  const rim = wheel.finish(), front = joint(steering, rim), back = joint(bike, rim)
  back.position.set(0, .345, .52)
  const pad = pieces()
  pad.slab(rubber, 0, 0, 0, .102, .022, .085)
  const sole = pad.finish(), pedals = sides.map(() => joint(bike, sole))
  const prop = pieces()
  for (const s of sides) {
    prop.rod(metal, [s * .04, 0, 0], [s * .143, -.337, 0], .011)
    prop.slab(rubber, s * .143, -.337, 0, .042, .018, .068)
  }
  const stand = joint(bike, prop.finish())
  stand.position.set(0, .32, .223)
  return (p, off) => {
    bike.visible = !p.taken
    bike.position.set(p.x, p.y, p.z)
    bike.rotation.set(p.pitch, p.yaw, p.lean, 'YXZ')
    steering.rotation.y = p.steer
    stand.rotation.x = -.5 * PI * (1 - ease(off, .14, .7))
    chain.rotation.x = -p.crank
    front.rotation.x = back.rotation.x = -p.wheel
    return pedals.map((pedal, i) => pedal.position.set(sides[i] * .154,
      .31 + sides[i] * .155 * cos(p.crank), .04 - sides[i] * .155 * sin(p.crank)))
  }
}

// Meet a moving pedal or handle with both limb lengths held constant.
const down = new T.Vector3(0, -1, 0), axis = new T.Vector3(), pole = new T.Vector3()
function reach(start, bend, end, a, b) {
  axis.subVectors(end.position, start.position)
  const d = max(.08, min(a + b - .001, axis.length()))
  axis.normalize()
  const along = (d * d + a * a - b * b) / (2 * d)
  pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  bend.position.copy(start.position).addScaledVector(axis, along).addScaledVector(pole, sqrt(a * a - along * along))
  end.position.copy(start.position).addScaledVector(axis, d)
  start.quaternion.setFromUnitVectors(down, axis.subVectors(bend.position, start.position).normalize())
  bend.quaternion.setFromUnitVectors(down, axis.subVectors(end.position, bend.position).normalize())
}

// Turn towards the source as it was when he noticed it. In particular,
// don't whip his head around as he rides past someone on the verge.
function look(p, man, notice) {
  const event = notice?.(man.position)
  if (!event) return
  const { kind, x, z } = event
  const shock = kind === 'blast' ? 1 : kind === 'impact' ? .59 : 0
  if (p.reply && shock <= p.reply.shock) return
  const bearing = Math.atan2(man.position.x - x, man.position.z - z) - man.rotation.y
  const turn = T.MathUtils.clamp(Math.atan2(sin(bearing), cos(bearing)), -1.13, 1.13)
  // A blast can cut a nod short. Start the flinch from the current look.
  p.reply = { kind, turn, shock, age: 0, oldYaw: p.reply?.yaw ?? 0, oldPitch: p.reply?.pitch ?? 0 }
}

export function anglerModel(root, rod, floor, bank) {
  const ride = bicycle(root), man = joint(root), hips = joint(man), chest = joint(hips), head = joint(chest)
  man.name = 'Kolya'
  head.name = 'Head'
  rod.group.name = 'Rod'
  man.add(rod.group)
  head.position.y = neckY
  const limbs = sides.map(side => ({ side, leg: joint(man), shin: joint(man), foot: joint(man),
    arm: joint(man), fore: joint(man), fist: joint(man) }))
  limbs[0].fist.name = 'Left hand'
  limbs[1].fist.name = 'Right hand'
  const view = bodyView(man, { hips, chest, head, limbs }, { coat: 0xab622e, hatless: true })
  view.dress(2)
  // A canvas fishing hat, red and yellow flies pinned through its band.
  const cap = pieces()
  cap.turn(0x646d41, 0, 0, 0, [[.13, .213], [.21, .189], [.212, .203], [.15, .232], [.136, .322], [.101, .34], [0, .333]])
  cap.turn(hide, 0, 0, 0, [[.153, .226], [.149, .26]])
  for (const s of sides) {
    cap.oval(0x593323, .029 * s, .079, -.146, .04, .016, .017, -.27 * s)
    cap.oval(s < 0 ? ochre : 0xcc3623, -.147, .259, s * .019, .012, .038, .017, .32)
  }
  joint(head, cap.finish())
  const target = new T.Vector3()
  return (p, u, shore, now, windup, angle, reel, notice) => {
    const { loss } = p, age = loss?.age ?? 0, aside = ease(age, 0, .5)
    const protest = ease(age, .43, .91) - ease(age, 1.56, 2.32)
    const riding = 1 - ease(u, .2, 1.7), off = 1 - riding * (1 - aside)
    const move = ease(u, 2, 2.75), steps = shore * 3
    const walk = (lerp(steps, Math.round(steps), aside) + (loss?.walk ?? 0) / .67) * PI
    const pedals = ride(p, off), stopped = 1 - ease(p.pace, .025, .32)
    const shift = .64 * (1 - riding), take = max(ease(u, 1.5, 2), aside), breath = .007 * sin((now + age) * 2.4)
    man.position.set(p.x, p.y, lerp(p.z + shift, bank.z, shore))
    let facing = lerp(p.yaw, PI, move)
    if (loss) {
      // Step out to the left of the departing wheel. Look back towards
      // the missing bike, then turn east and go home along the road.
      const side = .6 * riding * aside * (1 - ease(loss.road, 0, 1.5))
      man.position.x = p.x - side * cos(p.yaw)
      man.position.z = p.z + side * sin(p.yaw) + max(0, loss.rise - loss.walk)
      const glance = lerp(p.yaw - .92, 0, 1 - riding)
      facing = lerp(facing, glance, ease(age, .18, 1.12))
      const home = p.yaw + (now <= visit ? PI : 0), turn = home - facing
      facing += Math.atan2(sin(turn), cos(turn)) * ease(age, 2.05 + loss.rise / 1.45, 2.95 + loss.rise / 1.45)
    }
    if (off) man.position.y = lerp(p.y, floor(man.position.x, man.position.z) + .017, off)
    man.rotation.set(p.pitch * (1 - off), facing, p.lean * (1 - aside), 'YXZ')
    look(p, man, notice)
    const { kind, age: t = 4, turn = 0, shock = 0 } = p.reply ?? {}
    const greet = kind === 'wave', paper = kind === 'paper'
    const dip = shock * (ease(t, 0, .1) - ease(t, .16, .77))
    const glance = ease(t, shock ? .17 : 0, .48) - ease(t, paper ? .79 : 1.33, paper ? 1.33 : 2.05)
    const nod = greet ? ease(t, .38, .6) - ease(t, .6, .93) : 0
    const recover = 1 - ease(t, 0, .25)
    const pitch = (paper ? -.19 : kind === 'whistle' ? .23 : .14) * glance - .35 * nod - .32 * dip + (p.reply?.oldPitch ?? 0) * recover
    const yaw = turn * glance * (.72 + .28 * off) + (p.reply?.oldYaw ?? 0) * recover
    if (p.reply) {
      p.reply.yaw = yaw
      p.reply.pitch = pitch
    }
    hips.position.set(-.061 * stopped, .935 - .047 * off - .071 * sin(PI * off) + .016 * sin(walk) ** 2 - .052 * stopped - .083 * dip * shore, .155 * (1 - off))
    // Lean into the outside grip in a bend, and over the reel at the bank.
    chest.rotation.x = lerp(-.38 - .13 * Math.abs(p.steer), -.087 + breath + .16 * windup - .1 * take, off) - .145 * dip
    head.rotation.set(-chest.rotation.x - .15 * off + .28 * windup + pitch + .23 * protest,
      -.26 * sin(PI * move) * (1 - aside) + .05 * sin(now + age) + yaw, (paper ? .14 : -.07) * glance + .13 * protest)
    view.face.squint = .22 + (paper ? .64 : shock * .28) * glance
    view.face.closed = max(ease(sin(now * 1.62), .991, .999), dip)
    view.face.brow = (paper ? -.38 : .55) * glance - .74 * protest
    view.face.smile = .24 + .28 * windup + (greet ? .65 : paper || shock ? -.58 : 0) * glance - .59 * protest - .22 * aside
    angle = lerp(angle + .17 * dip, -.53, aside)
    rod.group.position.set(-.264 + shift, 1.041, -.325).lerp(target.set(.143, 1.134 + .254 * windup + breath, -.37 + .17 * windup), take)
    rod.group.rotation.x = lerp(-.18, angle, take)
    rod.wind(reel)
    const [kx, ky, kz, r] = rod.knob
    for (const [i, { side: s, leg, shin, foot, arm, fore, fist }] of limbs.entries()) {
      const step = max(s < 0 ? ease(u, .08, .85) : ease(u, .67, 1.76), ease(age, s < 0 ? 0 : .18, s < 0 ? .33 : .57))
      const high = sin(PI * step), stride = s * sin(walk)
      leg.position.set(hipX * s, 0, 0).add(hips.position)
      foot.position.copy(pedals[i])
      foot.position.y += ankleHeight + .012
      foot.position.z += .054
      foot.position.x += shift
      if (s < 0 && stopped) foot.position.lerp(target.set(-.26, ankleHeight - .035, .02), stopped)
      const walking = loss ? max(sin(PI * shore) * (1 - aside), ease(loss.walk, 0, .28)) : sin(PI * shore)
      foot.position.lerp(target.set(s * .123, ankleHeight + .107 * max(0, stride), .05 * s + .195 * cos(walk) * s * walking), step)
      foot.position.y += (s > 0 ? lerp(.405, .082, ease(age, 0, .18)) : .082) * high
      foot.position.z -= .198 * high
      // The two soles can be several centimetres apart on the sloping bank.
      if (off) {
        target.copy(foot.position).applyQuaternion(man.quaternion).add(man.position)
        foot.position.y += off * (floor(target.x, target.z) - man.position.y + .005)
      }
      pole.set(.22 * s, .07, -1)
      reach(leg, shin, foot, thigh, calf)
      arm.position.set(shoulderX * s, shoulderY, 0).applyQuaternion(chest.quaternion).add(hips.position)
      fist.position.set(s * .264, .692, .195).applyAxisAngle(T.Object3D.DEFAULT_UP, p.steer)
      fist.position.y += .345
      fist.position.z -= .52
      fist.position.x += shift
      if (s > 0) target.copy(rod.group.position)
      else target.set(kx, ky - r * sin(reel), kz + r * cos(reel)).applyQuaternion(rod.group.quaternion).add(rod.group.position)
      fist.position.lerp(target, max(ease(u, s > 0 ? .63 : 1.39, s > 0 ? 1.5 : 2.3), aside))
      if (s < 0 && protest) fist.position.lerp(target.set(-.39, 1.67 + .05 * sin(14 * age), -.36), protest)
      pole.set(.75 * s, -1, .5)
      reach(arm, fore, fist, upperArm, handDown)
      fist.quaternion.copy(fore.quaternion)
    }
  }
}
