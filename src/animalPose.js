import { Euler, Matrix4, Quaternion, Vector3 } from 'three'

// Moves the bones of an animal. A pose turns the spine joint by joint and says where the
// feet are, and the legs bend to reach them.
const { PI, cos, hypot, max, min, sin, sqrt } = Math
const mix = (a, b, t) => a + (b - a) * t
export const smooth = (t, a = 0, b = 1) => {
  const u = max(0, min(1, (t - a) / (b - a)))
  return u * u * (3 - 2 * u)
}

// ----- The bones -----
export function animalRig(rest) {
  const bones = rest.pieces.map(() => new Matrix4()), euler = new Euler(0, 0, 0, 'YXZ'), turn = new Quaternion(), shift = new Matrix4()
  const a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), way = new Vector3(), pole = new Vector3(), knee = new Vector3(), was = new Vector3(), now = new Vector3()
  const at = (p, out) => out.set(p[0], p[1], p[2])
  // Turns a bone about its first joint, which has moved from `from` to `to`.
  function place(bone, from, to, pitch, yaw = 0, roll = 0) {
    bones[bone].makeRotationFromEuler(euler.set(-pitch, yaw, roll)).setPosition(to).multiply(shift.makeTranslation(-from[0], -from[1], -from[2]))
  }
  // The piece from one joint to the next now runs from p to q.
  function stretch(bone, [from, to], p, q) {
    was.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize()
    now.subVectors(q, p).normalize()
    bones[bone].makeRotationFromQuaternion(turn.setFromUnitVectors(was, now)).setPosition(p).multiply(shift.makeTranslation(-from[0], -from[1], -from[2]))
  }
  function leg(n, foot, tilt) {
    const [A, B, C, D] = rest.legs[n], first = 12 + 3 * n
    at(A, a).applyMatrix4(bones[n < 2 ? 2 : 0])
    d.set(...foot)
    const y = C[1] - D[1], z = C[2] - D[2]
    c.set(C[0] - D[0], y * cos(tilt) - z * sin(tilt), y * sin(tilt) + z * cos(tilt)).add(d)
    const upper = hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), lower = hypot(C[0] - B[0], C[1] - B[1], C[2] - B[2])
    way.subVectors(c, a)
    let far = way.length()
    way.divideScalar(far || 1)
    const most = .998 * (upper + lower), least = 1.02 * Math.abs(upper - lower)
    if (far > most || far < least) {
      far = max(least, min(most, far))
      c.copy(a).addScaledVector(way, far)
    }
    const along = (upper * upper - lower * lower + far * far) / (2 * far), out = sqrt(max(0, upper * upper - along * along))
    pole.set((n % 2 ? -1 : 1) * .25, 0, n < 2 ? -1 : 1).addScaledVector(way, -pole.dot(way)).normalize()
    knee.copy(a).addScaledVector(way, along).addScaledVector(pole, out)
    stretch(first, [A, B], a, knee)
    stretch(first + 1, [B, C], knee, c)
    // Where the foot cannot reach, it hangs from the leg.
    stretch(first + 2, [C, D], c, b.copy(d).sub(c).normalize().multiplyScalar(hypot(D[0] - C[0], D[1] - C[1], D[2] - C[2])).add(c))
  }
  const point = new Vector3()
  function pose({ lift = 0, shift: ahead = 0, bend = [0, 0, 0, 0, 0], yaw = [0, 0, 0, 0, 0], roll = 0, ears = [0, 0], fan = [0, 0], rise = [0, 0], tail, wag = 0, feet, tuck = 0, mouth = 0, jaw = 0 }) {
    let pitch = 0, side = 0
    point.set(0, rest.spine[0][1] + lift, rest.spine[0][2] + ahead)
    for (let i = 0; i < 5; i++) {
      pitch += bend[i]
      side += yaw[i]
      place(i, rest.spine[i], point, pitch, side, i === 4 ? roll : 0)
      if (i < 4) at(rest.spine[i + 1], point).applyMatrix4(bones[i])
    }
    if (rest.jaw) place(24, rest.jaw, at(rest.jaw, point).applyMatrix4(bones[4]), pitch - jaw, side, roll)
    // Wings lie along the body. They open to the side and lift.
    if (rest.wings !== undefined) for (const i of [0, 1]) {
      const k = i ? -1 : 1, sum = turns => turns.slice(0, rest.wings + 1).reduce((a, b) => a + b, 0)
      at(rest.ears[i], point).applyMatrix4(bones[rest.wings])
      place(5 + i, rest.ears[i], point, sum(bend) + ears[i], sum(yaw) - k * fan[i], k * rise[i])
    } else for (const i of [0, 1]) {
      at(rest.ears[i], point).applyMatrix4(bones[4])
      place(5 + i, rest.ears[i], point, pitch + ears[i], side + (i ? -1 : 1) * fan[i], (i ? -1 : 1) * fan[i] * .4)
    }
    at(rest.tail[0], point).applyMatrix4(bones[0])
    for (let i = 0; i < 5; i++) {
      place(7 + i, rest.tail[i], point, tail[i], wag * (i + 1) * .4)
      at(rest.tail[i + 1], point).applyMatrix4(bones[7 + i])
    }
    // Forepaws that hold something to the mouth go wherever the head is.
    if (mouth) for (const n of [0, 1]) {
      const [, y, z] = rest.spine[5]
      point.set((n ? -1 : 1) * .0075, y - .011, z - .001).applyMatrix4(bones[4])
      put(feet[n], point.x, point.y, point.z, -1.9, mouth)
    }
    for (let n = 0; n < 4; n++) leg(n, feet[n], feet[n][3] ?? 0)
    // Curled up: the head and the feet are drawn in.
    if (tuck) for (let i = 0; i < bones.length; i++) {
      const m = bones[i].elements, goal = (i < 3 ? shift.makeScale(1.02, 1.1, .86).multiply(bones[i]) : shift.makeScale(.16, .16, .16).setPosition(0, .045, 0)).elements
      for (let k = 0; k < 16; k++) m[k] = mix(m[k], goal[k], tuck)
    }
    return bones
  }
  return { bones, pose }
}

// ----- How they walk -----
// When each foot comes down: front left, front right, hind left and hind right. `ground` is how
// long it stays down and `step` how far it reaches in that time, in metres.
export const gaits = {
  walk: { at: [.25, .75, 0, .5], ground: .64 },
  trot: { at: [.5, 0, 0, .5], ground: .46 },
  bound: { at: [.02, .1, .52, .57], ground: .3 },
}
export const strides = {
  squirrel: { bound: { step: .085, lift: .03 } },
  hedgehog: { walk: { step: .036, lift: .011 } },
  hare: { bound: { step: .3, lift: .12 }, walk: { step: .1, lift: .03 } },
  elk: { walk: { step: .82, lift: .16 }, trot: { step: 1.05, lift: .34 } },
  cow: { walk: { step: .58, lift: .1 } },
  dog: { walk: { step: .36, lift: .07 }, trot: { step: .46, lift: .1 }, bound: { step: .5, lift: .15 } },
  hen: { walk: { step: .15, lift: .05 }, trot: { step: .24, lift: .07 } },
}
// Metres covered in one round of all four feet.
export const roundLength = (kind, gait) => strides[kind][gait].step / gaits[gait].ground * (gait === 'bound' ? 1.5 : 1)

export function stepping(rest, kind, gait, phase, much, out) {
  const { step, lift } = strides[kind][gait], { at, ground } = gaits[gait]
  for (let n = 0; n < 4; n++) {
    const [x, y, z] = rest.legs[n][3], p = (phase - at[n] + 2) % 1, down = p < ground, u = down ? p / ground : (p - ground) / (1 - ground)
    // A leap swings the hind feet forward low, under the body.
    const under = gait === 'bound' && n > 1 ? .4 : 1, reach = step * much * (down ? .5 - u : -.5 + smooth(u)), up = down ? 0 : lift * under * much * sin(PI * u ** .8)
    const push = down ? max(0, u - .62) * (gait === 'bound' ? 1.6 : .5) : sin(PI * min(1, u * 1.15)) * (gait === 'bound' ? .9 * under : 1.15) + (1 - u) * .2
    const foot = out[n] ??= [0, 0, 0, 0]
    foot[0] = x
    foot[1] = y + up
    foot[2] = z + reach
    foot[3] = push * much * (n < 2 ? .9 : .75)
  }
  return out
}

// ----- What each animal does with its body -----
// Every animal is told by a few numbers from 0 to 1: `go` how much it is moving, `phase` where in
// the step, `sit`, `eat`, `alert`, `look` and `tip` which way the head turns.
const none = { go: 0, phase: 0, gait: '', sit: 0, eat: 0, alert: 0, look: 0, tip: 0, crouch: 0, ball: 0, time: 0, flick: 0, seed: 0, reach: 0, cling: 0 }
export const stillness = () => ({ ...none })
export const put = (foot, x, y, z, tilt, t) => {
  foot[0] = mix(foot[0], x, t)
  foot[1] = mix(foot[1], y, t)
  foot[2] = mix(foot[2], z, t)
  foot[3] = mix(foot[3], tilt, t)
}
const feet = []

export const bodies = {
  squirrel(b, rest) {
    const { go, phase, sit, eat, alert, look, tip, time, flick, cling } = b, wave = 2 * PI * phase, hop = go * (1 - sit)
    stepping(rest, 'squirrel', 'bound', phase, go, feet)
    const flex = hop * sin(wave + .5), nibble = eat * (.5 + .5 * sin(38 * time)) * (sin(2.1 * time + b.seed) > -.6 ? 1 : 0)
    // Upright on its haunches, with the paws at the mouth or against the chest.
    for (const n of [0, 1]) {
      const x = n ? -1 : 1
      put(feet[n], x * .013, .098, .004, -1.6, sit)
      put(feet[n + 2], x * .034, .004, -.022, 0, sit)
    }
    const curl = smooth(sit), wag = flick * sin(17 * time)
    return {
      lift: -.026 * curl + hop * .024 * max(0, sin(wave - .6)) - .012 * (1 - hop) * (1 - sit) - .02 * cling, shift: .008 * curl,
      bend: [mix(.04 - .32 * flex, .92, curl), mix(.5 * flex, .22, curl), mix(.1 * flex - .08 * hop, -.12, curl), mix(.02 - .15 * hop + .4 * alert, -.35 - .15 * eat, curl), mix(-.08 + .1 * hop, -.55 - .06 * nibble, curl) + tip],
      yaw: [0, 0, 0, .4 * look, .6 * look], ears: [-.25 * hop + .1 * sin(3 * time) * alert, -.25 * hop], fan: [.7, .7], mouth: eat * sit,
      // Streaming behind on the run, up the back when it sits.
      tail: [-.35, -.2, -.05, .1, .2].map((v, i) => mix(mix(-.75 - .25 * i, v * .6 - .14 * sin(wave - .7 * i), hop), [-1.55, -1.75, -1.8, -1.45, -.75][i], curl) + wag * .12 * (i + 1)), wag: .5 * wag, feet,
    }
  },
  hedgehog(b, rest) {
    const { go, phase, look, tip, time, ball, alert } = b, wave = 2 * PI * phase
    stepping(rest, 'hedgehog', 'walk', phase, go, feet)
    const sniff = (1 - ball) * (.05 * sin(11 * time) * (1 - go) + .03 * sin(2 * wave) * go)
    return { lift: .0018 * go * sin(2 * wave) - .012 * alert - .036 * ball, bend: [.02 * go * sin(wave) + .22 * ball, -.1 * ball, -.02 * go * sin(wave) - 1.5 * ball, -.05 + tip * .5, .02 + sniff + tip * .5], yaw: [.04 * go * sin(wave), 0, 0, .45 * look, .55 * look], roll: .03 * go * sin(wave), tail: [0, 0, 0, 0, 0], feet, tuck: smooth(ball) }
  },
  hare(b, rest) {
    const { go, phase, sit, alert, look, tip, time, crouch, eat, gait } = b, wave = 2 * PI * phase, fast = gait === 'walk' ? 0 : go
    stepping(rest, 'hare', gait === 'walk' ? 'walk' : 'bound', phase, go, feet)
    const flex = fast * sin(wave + .4), up = smooth(sit), low = smooth(crouch) * (1 - go), rests = (1 - go) * (1 - up)
    for (const n of [0, 1]) {
      const x = n ? -1 : 1
      // At ease the hind feet lie flat under the haunches and the forefeet close to them.
      put(feet[n], x * .035, .009, mix(.075, .02, up) + .03 * low, 0, (1 - go))
      put(feet[n + 2], x * .072, .01, mix(-.045, -.07, up), 0, (1 - go))
    }
    const chew = eat * .05 * sin(19 * time), ear = mix(.12 * sin(.7 * time + b.seed), 0, alert)
    return {
      lift: -.075 * rests - .055 * low - .115 * up * (1 - go) + fast * (.12 * max(0, sin(wave - .7)) - .05), shift: .03 * up,
      bend: [mix(mix(.06, -.05, low), .72, up) - .5 * flex, mix(-.16, .2, up) + .85 * flex, mix(-.05, .05, up) - .1 * flex, mix(mix(.02, -.42, low), -.2, up) - .5 * eat * (1 - up) - .42 * fast, mix(mix(.1, .3, low), -.62, up) + .3 * fast + chew + tip],
      yaw: [0, 0, 0, .35 * look, .65 * look],
      // Upright when it listens, along the back when it hides or runs.
      ears: [-.35 * rests - 1.05 * max(low, fast) + ear, -.35 * rests - 1.05 * max(low, fast) - ear], fan: [.12 + .3 * (1 - alert) * rests, .12 + .3 * (1 - alert) * rests],
      tail: [-.5 * fast, -.5 * fast, 0, 0, 0], feet,
    }
  },
  elk(b, rest) {
    const { go, phase, gait, alert, look, tip, time, eat } = b, wave = 2 * PI * phase, trot = gait === 'trot' ? go : 0
    stepping(rest, 'elk', gait === 'trot' ? 'trot' : 'walk', phase, go, feet)
    const nod = go * .035 * sin(2 * wave + .6), chew = eat * .03 * sin(7 * time)
    return {
      lift: -.02 * go + (.012 * go + .035 * trot) * sin(2 * wave), bend: [.012 * go * sin(2 * wave), 0, 0, mix(-.12, .28, alert) - .75 * eat + nod - .1 * trot, mix(-.1, -.2, alert) + .28 * eat - .6 * nod + .28 * trot + chew + tip],
      yaw: [.02 * go * sin(wave), 0, -.02 * go * sin(wave), .55 * look, .45 * look], roll: 0,
      // One ear forward, one back, unless something has caught its attention.
      ears: [0, 0], fan: [mix(-.2 + .5 * sin(.8 * time + b.seed) ** 5, .5, alert), mix(-.2 + .5 * sin(.63 * time + 2 + b.seed) ** 5, .5, alert)], tail: [0, 0, 0, 0, 0], feet,
    }
  },
  cow(b, rest) {
    const { go, phase, look, tip, time, eat, alert } = b, wave = 2 * PI * phase, swish = sin(.9 * time + b.seed) > .35 ? sin(3.4 * time + b.seed) : .15 * sin(1.1 * time + b.seed)
    stepping(rest, 'cow', 'walk', phase, go, feet)
    // Grazing, the head goes right down to the grass and tears at it.
    const tear = eat * .06 * sin(5.2 * time + b.seed), nod = go * .04 * sin(2 * wave + .4)
    return {
      lift: -.012 * go + .01 * go * sin(2 * wave) - .02 * eat, bend: [.01 * go * sin(2 * wave), 0, -.09 * eat, mix(-.05, .16, alert) - 1.42 * eat + nod, mix(-.02, .05, alert) + .34 * eat - .5 * nod + tear + tip],
      yaw: [.025 * go * sin(wave), 0, -.025 * go * sin(wave), (.55 - .2 * eat) * look, .45 * look + .12 * eat * sin(.8 * time + b.seed)],
      ears: [.15 * sin(2.3 * time + b.seed) ** 7, .15 * sin(1.9 * time + 1 + b.seed) ** 7], fan: [.12 + .3 * alert, .12 + .3 * alert], tail: [0, .02 * swish, .05 * swish, .1 * swish, .14 * swish], wag: .42 * swish, feet,
    }
  },
}
