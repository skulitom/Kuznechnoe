import * as T from 'three'
import { fitIds, handling } from './fitPlan.js'
import { cassetteModel, deckModel, hinge, partOn, places, tapeSize, wide } from './tapeModel.js'
import { cassettes, swapping } from './tapePlan.js'

// The cassettes in the hands, and how one of them gets into the player. Everything is measured
// from the player, which is held low in front with its front to the eyes. The left hand has the
// cassettes, one behind the other with all their titles showing. For a new one the right hand
// takes the old cassette out, the left puts the new one in, shuts the little door and presses play.
const { PI, sin, cos, min, max } = Math
const ease = T.MathUtils.smoothstep, mix = T.MathUtils.lerp
const pose = (place, turn) => ({ at: new T.Vector3(...place), turn: new T.Quaternion().setFromEuler(new T.Euler(...turn)) })
const [w, h, d] = tapeSize, step = [0.0035, 0.0172, -0.0125]
// The foremost of the cassettes, the new one while the old one still comes out, and what goes away.
const front = pose([-0.012, 0.158, 0.135], [-0.3, 0.05, 0.03]), waits = pose([-0.115, 0.185, 0.115], [-0.25, 0.3, 0.16]), away = pose([0.34, -0.12, 0.16], [-0.3, -0.5, -0.5])
const inSlot = 0.036 + 0.004, clear = 0.088
export const farthest = 4

export function tapeHands(camera, root, { forearm, pinch, edge }) {
  const body = deckModel()
  camera.add(root)
  root.add(body.group)
  root.visible = false
  const models = cassettes.map(() => null), model = i => {
    if (!models[i]) root.add(models[i] = cassetteModel(i))
    return models[i]
  }
  const loose = {}, piece = n => {
    const id = fitIds[n]
    if (!loose[id]) root.add(loose[id] = partOn(id))
    return loose[id]
  }
  function arm(side) {
    const whole = new T.Group(), sleeve = forearm(whole), small = pinch(side)
    small.userData.torn.visible = false
    whole.add(small)
    root.add(whole)
    return { whole, sleeve, small, side, joint: small.userData.joint }
  }
  const left = arm(-1), right = arm(1)
  // The right hand holds the player by its side.
  const grip = edge(body.group)
  root.add(grip.whole)
  const turn = new T.Quaternion(), tilt = new T.Quaternion(), at = new T.Vector3(), euler = new T.Euler(), spare = pose([0, 0, 0], [0, 0, 0]), other = pose([0, 0, 0], [0, 0, 0]), x = new T.Vector3(1, 0, 0)
  const sleeves = { [-1]: new T.Quaternion().setFromEuler(new T.Euler(-0.55, 0, -0.62)), 1: new T.Quaternion().setFromEuler(new T.Euler(-0.55, 0, 0.72)) }
  // A cassette `out` of the open door, or all the way in it.
  function slotted(target, open, out) {
    tilt.setFromAxisAngle(x, wide * open)
    target.at.set(0, inSlot + clear * out, 0.0012).applyQuaternion(tilt).add(at.set(...hinge))
    target.turn.copy(tilt)
    return target
  }
  const blend = (a, b, f, to) => {
    to.at.lerpVectors(a.at, b.at, f)
    to.turn.slerpQuaternions(a.turn, b.turn, f)
    return to
  }
  function lay(i, { at, turn }) {
    const one = model(i)
    one.position.copy(at)
    one.quaternion.copy(turn)
    one.visible = true
  }
  // The finger and thumb of a hand meet at `place`.
  function reachTo(hand, place, how, facing) {
    hand.whole.position.copy(place)
    hand.whole.quaternion.setFromEuler(euler.set(...how))
    hand.sleeve.position.copy(hand.joint)
    hand.sleeve.quaternion.copy(turn.copy(facing).multiply(hand.whole.quaternion).invert()).multiply(sleeves[hand.side])
  }
  const queue = (k, to) => {
    to.at.copy(front.at).add(at.set(step[0] * k, step[1] * k, step[2] * k))
    to.turn.setFromEuler(euler.set(-0.3 - 0.02 * k, 0.05, 0.03 - 0.012 * k))
    return to
  }
  const finger = new T.Vector3(), hold = new T.Vector3()
  const corner = [-w / 2 + 0.012, -h / 2 + 0.016, d / 2 - 0.002]

  // A part on its way to its place, or away from it: `f` is 1 where it belongs. The hand has it from above.
  function bring(n, f, facing, low) {
    const one = piece(n), [to, turned] = places[fitIds[n]], drop = ease(f, 0.62, 1), side = 1 - ease(f, 0, 0.7)
    one.position.set(to[0] - 0.13 * side, to[1] + 0.05 * (1 - drop) - 0.3 * side * side + low, to[2] + 0.07 * side + 0.02 * (1 - drop))
    one.rotation.set(turned[0] - 0.5 * side, turned[1] + 0.4 * side, turned[2] + 0.35 * side)
    one.visible = true
    finger.copy(one.position).add(hold.set(-0.028, 0.012, 0.012))
    reachTo(left, finger, [-0.35, 0.3, -0.85], facing)
  }

  // `up` goes from 0, where the player still hangs from the fist, to 1. `from` is where it hangs.
  // `drop` is how far down they are out of sight.
  function draw(s, up, { size, x: u, y: v, drop }, from) {
    const { tapes, deck } = s, t = deck.swap > 0 ? swapping - deck.swap : tapes?.stage === 'insert' ? swapping : -1
    root.visible = up > 0
    if (!root.visible) return
    const f = ease(up, 0, 1), nearer = t < 0 ? 0 : ease(t, 0, 0.4)
    root.scale.setScalar(size)
    root.position.set(u, v - size * 0.03 * nearer, -0.43)
    root.quaternion.setFromEuler(euler.set(0.42 - 0.08 * nearer, -0.04, 0))
    root.position.lerpVectors(from.at, root.position, f)
    root.quaternion.slerpQuaternions(from.turn, turn.copy(root.quaternion), f)
    for (const one of models) if (one) one.visible = false
    for (const id in loose) loose[id].visible = false
    const facing = root.quaternion, open = ease(t, 0.38, 0.62) * (1 - ease(t, 1.9, 2.1))
    const low = -0.32 * (1 - f)
    // What was chosen, and what waits behind it. The one in front goes round to the back.
    let held = null
    if (tapes && tapes.stage !== 'fit') {
      const { list, slide, stage } = tapes, n = list.length, sunk = low - (stage === 'insert' ? drop * ease(t, 0.02, 0.5) : 0)
      if (stage === 'look' || t < 0.5) list.forEach((i, k) => {
        const place = ((k - slide) % n + n) % n, last = place > n - 1 ? n - place : 0
        if (stage === 'insert' && i === tapes.chosen || i === deck.tape && stage === 'look') return
        if (!last && place > farthest) return
        const to = queue(last ? 0 : place, spare)
        if (last) {
          blend(to, queue(min(n - 1, farthest + 1), other), last, to)
          const arc = sin(PI * last)
          to.at.x -= 0.075 * arc
          to.at.y -= 0.05 * arc
          to.at.z += 0.022 * arc
        }
        to.at.y += sunk
        lay(i, to)
      })
      held = queue(0, spare)
      held.at.y += low
    }
    const pressing = t > 1.6
    if (t >= 0 && tapes?.chosen != null) {
      const i = tapes.chosen
      if (t < 1.6) {
        const over = ease(t, 1.08, 1.36), into = ease(t, 1.34, 1.58)
        held = blend(queue(0, other), waits, ease(t, 0, 0.4), spare)
        if (over > 0) held = blend(held, slotted(other, open, 1 - into), over, spare)
        lay(i, held)
      }
      // The old one comes out and goes down beside the player.
      if (deck.old != null && t > 0.8 && t < 1.35) {
        const out = ease(t, 0.78, 1.02), gone = ease(t, 0.98, 1.32)
        lay(deck.old, blend(slotted(other, open, out), away, gone, { at: finger.clone(), turn: new T.Quaternion() }))
      }
    }
    // The left hand.
    left.whole.visible = !!held || pressing
    if (pressing) {
      // It pushes the door shut from its upper edge, goes up to the key, and presses it.
      const shut = ease(t, 1.62, 1.86), to = ease(t, 2.1, 2.42), leaves = ease(t, 2.68, swapping)
      tilt.setFromAxisAngle(x, wide * open)
      hold.set(0.01, 0.07, 0.013).applyQuaternion(tilt).add(at.set(...hinge))
      finger.copy(slotted(other, 1, 0).at).add(at.set(-0.03, 0.034, 0.012)).lerp(hold, shut)
      hold.set(0.0346, 0.1735 - 0.0042 * ease(t, 2.5, 2.58), 0.018)
      finger.lerp(hold, to)
      finger.y += 0.02 * sin(PI * to)
      finger.lerp(hold.set(-0.3, -0.16, 0.16), leaves)
      reachTo(left, finger, [mix(-0.5, -0.9, to), 0.4, -0.9 + 0.35 * to], facing)
    } else if (held) {
      finger.set(...corner).applyQuaternion(held.turn).add(held.at)
      const top = ease(t, 0.9, 1.2)
      // In the door only the upper edge can be held.
      finger.lerp(hold.set(-0.028, h / 2 - 0.006, 0).applyQuaternion(held.turn).add(held.at), top)
      reachTo(left, finger, [-0.25, 0.3, mix(-1.15, -0.75, top)], facing)
    }
    // The old part comes out, and the new one goes in with a push.
    body.waits = false
    if (tapes?.stage === 'fit') {
      const { age, old, part } = tapes, { out, into } = handling(old, part), at = max(0, age - 0.12)
      body.waits = part === null || age < into
      left.whole.visible = age < into + 0.3
      if (old !== null && age < out) bring(old, 1 - ease(at, 0, out - 0.12), facing, low)
      else if (part !== null && age < into) bring(part, ease(age, out, into), facing, low)
      else if (left.whole.visible) {
        const [to] = places[fitIds[part ?? old]], leaves = ease(age, into, into + 0.3)
        finger.set(to[0] - 0.028 - 0.2 * leaves, to[1] + 0.012 - 0.25 * leaves, to[2] + 0.012 + 0.08 * leaves)
        reachTo(left, finger, [-0.35, 0.3, -0.85], facing)
      }
    }
    // The right hand.
    const busy = t > 0.12 && t < 1.62
    grip.whole.visible = !busy
    right.whole.visible = busy
    if (busy) {
      const comes = ease(t, 0.12, 0.6), out = ease(t, 0.78, 1.02), gone = ease(t, 0.98, 1.32), back = ease(t, 1.36, 1.62)
      const old = blend(slotted(other, open, out), away, gone, spare)
      hold.set(0.03, h / 2 - 0.006, 0).applyQuaternion(old.turn).add(old.at)
      finger.set(0.17, 0.05, 0.03).lerp(hold, comes).lerp(at.set(0.17, 0.05, 0.03), back)
      reachTo(right, finger, [-0.25, -0.3, mix(0.95, 0.7, comes)], facing)
    } else {
      grip.sleeve.quaternion.copy(turn.copy(facing).multiply(grip.whole.quaternion).invert()).multiply(sleeves[1])
    }
  }
  return { draw, hide() { root.visible = false } }
}
