// The rules of sledding: how a wooden sled on steel runners goes down a hill,
// and a plastic disc with a handle, a ledyanka. How a sled follows on its rope,
// how friends push off, steer together and hold on to each other in a train,
// and how the ones that friends ride are kept steady between two messages.
const { hypot, sin, cos, abs, sign, min, max, atan2, exp } = Math
const clamp = (v, a, b) => max(a, min(b, v))
export const wrap = a => atan2(sin(a), cos(a))

export const sledId = 'sanki', discId = 'ledyanka', discPrice = 190
export const isSled = id => id === sledId || id === discId
// Metres: the length and width of the seat, its height, and the rope.
export const sledLong = .92, sledWide = .34, sledHigh = .25, ropeLong = 1.15
// Whoever sits behind is this much further back.
export const behind = .37
// The eyes of somebody who sits on it.
export const sledEye = 1.02
// The disc, right on the snow.
export const discLong = .41, discWide = .37, discHigh = .025, discEye = .8
// Behind somebody you sit up and look over their hat, from a little further back.
export const over = .4, away = .26

const gravity = 9.81, fall = 12, half = sledLong / 2 - .06, tick = 1 / 120
// What the runners meet: how much they rub, and how well they hold sideways.
export const grounds = {
  snow: { rub: .035, hold: .8 },
  road: { rub: .055, hold: .75 },
  ice: { rub: .012, hold: .2 },
  grass: { rub: .2, hold: .9 },
  hard: { rub: .42, hold: .9 },
}
// Smooth plastic has no edge to hold on with. It slides sideways and turns
// round, and flies over ice.
const smooth = {
  snow: { rub: .044, hold: .3 },
  road: { rub: .04, hold: .27 },
  ice: { rub: .01, hold: .09 },
  grass: { rub: .24, hold: .5 },
  hard: { rub: .5, hold: .6 },
}
// `paddle` is how fast the feet can push it, `keen` how readily it comes round
// to the way it goes, and `twirl` how much a side slope turns it.
const makes = {
  [sledId]: { grounds, half, paddle: 2.5, keen: 1.6, twirl: 0 },
  [discId]: { grounds: smooth, half: .17, paddle: 2.1, keen: .9, twirl: .34 },
}
// The heels of each rider slow it down this much.
const heels = 4.4
// A knock faster than this throws you off, and so does getting up in full ride.
export const tumbles = 4.2
// A harder landing than this does too.
const hardest = 7.5

export const ahead = yaw => ({ x: -sin(yaw), z: -cos(yaw) })

export const sledAt = ({ x, z, y, yaw }, { x: vx = 0, z: vz = 0 } = {}, make = sledId) => ({
  make, x, z, y, yaw, vx, vz, vy: 0, spin: 0, held: hypot(vx, vz) < .5, air: 0, on: 'snow', skid: 0, heels: false, beat: 0, tip: 0, bank: 0,
})
export const speedOf = r => hypot(r.vx, r.vz)

// `turn` is -1 for left to 1 for right, and more when somebody behind leans the
// same way. `brake` counts whose heels are down, and `shove` is how fast someone
// pushes from behind, in metres per second. `crew` is how many it carries. `land` knows the ground: its `level`,
// the kind it is `on`, how `thick` the bushes are, what `stops` it, and
// `carry(x, z, y)`, which moves the sled and returns the level there, or nothing
// if something is in the way. Says what has happened: a `bump`, a `landing`, a `crash` or a `splash`.
export function ride(r, dt, { turn = 0, push = false, brake = 0, shove = 0 }, land, crew = 1) {
  const news = []
  brake = +brake
  r.heels = brake > 0 && !r.air
  if (push || shove > .3 || (turn && !brake && speedOf(r) > .3)) r.held = false
  while (dt > 1e-6) {
    const t = min(tick, dt)
    dt -= t
    glide(r, t, turn, push, brake, shove, land, crew, news)
    if (news.some(n => n.kind === 'crash' || n.kind === 'splash')) break
  }
  return news
}

function glide(r, t, turn, push, brake, shove, land, crew, news) {
  const { grounds, half, paddle, keen, twirl } = makes[r.make]
  const f = ahead(r.yaw), level = land.level(r.x, r.z)
  // The slope under the whole length of the runners, and from one to the other.
  // A fence or a bench beside it, which it cannot get up on, is no slope.
  const near = (a, b) => land.level(r.x + f.x * a - f.z * b, r.z + f.z * a + f.x * b)
  const slope = (a, b, far) => (a > level + .4 ? level - b : b > level + .4 ? a - level : (a - b) / 2) / far
  const along = slope(near(half, 0), near(-half, 0), half), across = slope(near(0, .3), near(0, -.3), .3)
  const steep = clamp(along, -1.6, 1.6), side = clamp(across, -1.6, 1.6), up = 1 / Math.sqrt(1 + steep * steep + side * side)
  const down = r.y - level < .035, speed = speedOf(r)
  let va = r.vx * f.x + r.vz * f.z, vs = r.vz * f.x - r.vx * f.z
  // Slope and turn show in how the sled lies.
  const settle = 1 - exp(-(down ? 14 : 2.5) * t)
  r.tip += (Math.atan(steep) - r.tip) * settle
  r.bank += (Math.atan(side) - r.bank) * settle
  r.air = down ? 0 : r.air + t
  if (down) {
    const { rub, hold } = grounds[r.on = land.on(r.x, r.z)], press = gravity * up
    if (r.held && speed < .25) va = vs = 0
    else {
      va -= gravity * steep * up * up * t
      vs -= gravity * side * up * up * t
      // Feet push in turns, a little harder at the start of each step.
      if (push && va < paddle) {
        r.beat += t
        va += (2 + 2 * max(0, sin(r.beat * 7))) * t
      } else r.beat = 0
      // Hands on the back, for as long as the legs behind keep up.
      if (shove > va) va = min(shove, va + 5.5 * t)
      const slow = (rub + min(1.7, brake) * heels / gravity) * press * t
      va -= sign(va) * min(abs(va), slow)
      const grip = hold * press * t
      r.skid = clamp(abs(vs) / 2.5, 0, 1)
      vs -= sign(vs) * min(abs(vs), grip)
      if (brake && hypot(va, vs) < .12) r.held = true
    }
    // Slowly it can be turned on the spot. Fast, it slides a little outwards.
    const quick = speedOf(r), can = min(2.1, 1.3 * max(.5, hold) * gravity / max(1, quick)) * (brake ? 1.25 : 1) * min(1, .35 + quick) * (crew > 1 ? .8 : 1)
    const straighten = turn || quick < 1 || va < 0 && !twirl ? 0 : keen * atan2(vs, twirl ? va : max(.5, va))
    r.spin += (turn * can + straighten + twirl * min(5, quick) * side - r.spin) * (1 - exp(-9 * t))
  } else {
    r.spin *= exp(-1.2 * t)
    r.skid *= exp(-6 * t)
  }
  const thick = land.thick?.(r.x, r.z) ?? 0
  // The wind holds two people back less than one, for what they weigh.
  const drag = (crew > 1 ? .0115 : .0145) * speed + (down ? 1.9 * thick : 0)
  va -= va * min(1, drag * t)
  vs -= vs * min(1, drag * t)
  r.brushed = thick * speed
  r.vx = va * f.x - vs * f.z
  r.vz = va * f.z + vs * f.x
  r.yaw = wrap(r.yaw - r.spin * t)
  if (r.held && !r.vx && !r.vz && down) {
    r.y = level
    r.vy = 0
    return
  }

  const go = (vx, vz) => {
    const pace = hypot(vx, vz) || 1, x = r.x + vx * t, z = r.z + vz * t
    // The curved front of the runners gets there first.
    if (land.stops?.(x + vx / pace * .3, z + vz / pace * .3, r.y)) return
    return land.carry(x, z, r.y)
  }
  let next = go(r.vx, r.vz)
  if (next === undefined && (r.vx || r.vz)) {
    // Past the side of a trunk it glances off. Straight into it, it stops.
    const pace = speedOf(r), way = atan2(r.vx, r.vz)
    for (const off of [.35, -.35, .7, -.7, 1.05, -1.05]) {
      const a = way + off, slower = pace * cos(off) * .86, x = slower * sin(a), z = slower * cos(a)
      if (pace * sin(abs(off)) > tumbles || (next = go(x, z)) === undefined) continue
      news.push({ kind: 'bump', force: pace * sin(abs(off)) })
      r.vx = x
      r.vz = z
      r.yaw = wrap(r.yaw + off)
      break
    }
    if (next === undefined) {
      news.push({ kind: pace > tumbles ? 'crash' : 'bump', force: pace, stop: true })
      r.vx *= -.12
      r.vz *= -.12
      r.held = pace < 1
      return
    }
  }
  if (next === undefined) return
  r.x += r.vx * t
  r.z += r.vz * t
  if (land.deep?.(r.x, r.z)) news.push({ kind: 'splash', force: speedOf(r) })
  // Thrown over a hump it flies, and the ground catches it again.
  const flown = r.air, sinking = r.vy - fall * t
  r.vy = sinking
  r.y += r.vy * t
  if (r.y > next) return
  const lifted = next - r.y
  r.y = next
  r.vy = clamp((next - level) / t, -14, 14)
  // It takes off no steeper than the last half metre of ground, however short the step is.
  if (r.vy > 0) {
    const pace = speedOf(r) || 1, back = .45 / pace
    r.vy = min(r.vy, pace * min(1, (next - land.level(r.x - r.vx * back, r.z - r.vz * back)) / .45))
  }
  if (abs(next - level) > .1) r.vy = 0
  if (lifted > .14) {
    r.vx *= .78
    r.vz *= .78
    news.push({ kind: 'bump', force: 2 + speedOf(r) * .3 })
  }
  if (flown > .12) {
    const force = r.vy - sinking
    if (force > hardest) news.push({ kind: 'crash', force, stop: false })
    else if (force > .8) news.push({ kind: 'landing', force, flown })
  }
}

// On its rope it follows whoever pulls it, and stays where it is while the rope
// hangs loose. `at` is where it lies.
export function tow(at, p, dt = .02) {
  const back = p.seatYaw ?? p.yaw, f = at && ahead(at.yaw)
  if (!at || hypot(p.x - at.x, p.z - at.z) > 5) {
    // Just taken out: behind the heels, a little to the right.
    const a = ahead(back)
    return { x: p.x - a.x * 1.15 - a.z * .28, z: p.z - a.z * 1.15 + a.x * .28, yaw: wrap(back), moved: 0 }
  }
  let nx = at.x + f.x * half, nz = at.z + f.z * half
  const dx = p.x - nx, dz = p.z - nz, far = hypot(dx, dz)
  let { x, z, yaw } = at
  if (far > ropeLong) {
    const k = (far - ropeLong) / far
    nx += dx * k
    nz += dz * k
    // The nose goes where the rope pulls, and the rest comes after it.
    const ax = nx - x, az = nz - z, l = hypot(ax, az) || 1
    yaw = atan2(-ax, -az)
    x = nx - ax / l * half
    z = nz - az / l * half
  }
  // Nobody stands in the middle of it.
  const ox = x - p.x, oz = z - p.z, near = hypot(ox, oz)
  if (near < .62) {
    const a = near > .02 ? { x: ox / near, z: oz / near } : { x: -ahead(back).x, z: -ahead(back).z }, k = min(1, 9 * dt)
    x += (p.x + a.x * .62 - x) * k
    z += (p.z + a.z * .62 - z) * k
  }
  return { x, z, yaw, moved: hypot(x - at.x, z - at.z) }
}

// Holding on to whoever slides in front. The arms are this long, and the tail
// swings out in a turn until the snow has slowed it down.
export const arms = .43, grasp = .16
export function trail(c, lead, dt) {
  const f = ahead(lead.yaw), px = lead.x - f.x * grasp, pz = lead.z - f.z * grasp
  if (!c || hypot(c.x - px, c.z - pz) > 3.5) return { x: px - f.x * arms, z: pz - f.z * arms, yaw: wrap(lead.yaw), vx: 0, vz: 0, wx: 0, wz: 0, bent: 0 }
  dt = max(1e-3, dt)
  const keep = exp(-2.6 * dt), nx = c.x + c.vx * keep * dt, nz = c.z + c.vz * keep * dt
  let dx = px - nx, dz = pz - nz, l = hypot(dx, dz)
  if (l < .02) [dx, dz, l] = [f.x, f.z, 1]
  const x = px - dx / l * arms, z = pz - dz / l * arms, yaw = atan2(-dx, -dz)
  // A new message can move the one in front all at once.
  const vx = (x - c.x) / dt, vz = (z - c.z) / dt, v = hypot(vx, vz), k = min(1, 14 / (v || 1))
  // `wx` and `wz` are the same speed without the jolts of single frames.
  const even = 1 - exp(-10 * dt), wx = c.wx ?? c.vx, wz = c.wz ?? c.vz
  return { x, z, yaw, vx: vx * k, vz: vz * k, wx: wx + (vx * k - wx) * even, wz: wz + (vz * k - wz) * even, bent: wrap(yaw - lead.yaw) }
}
// Bent this far round in full ride, nobody can hold on.
export const whip = 1.05

// The fastest of those who walk up behind somebody on a sled and face it. `pace` is how fast they go.
// Hands touch the back from this close.
export const reach = 1.25, touch = .8
export function behindBack(at, p) {
  const f = ahead(at.yaw), dx = at.x - p.x, dz = at.z - p.z, along = dx * f.x + dz * f.z, face = ahead(p.yaw)
  return along > .1 && along < reach && abs(dx * f.z - dz * f.x) < .5 && face.x * f.x + face.z * f.z > .5 ? along : 0
}
export function shoveOf(at, walkers, reachable) {
  const all = walkers.filter(p => {
    const along = p.pace > .4 && behindBack(at, p)
    return along && along < touch && (!reachable || reachable(at, p))
  }).map(p => p.pace)
  // Two push better than one.
  return all.length ? min(6, max(...all) + .4 * all.length) : 0
}

// Where a friend's sled is between two messages: it keeps its speed, and drifts
// to where the messages say it is.
export function chase(c, p, dt) {
  if (!c || hypot(p.x - c.x, p.z - c.z) > 6 || abs(p.y - c.y) > 5) return { x: p.x, y: p.y, z: p.z, yaw: p.seatYaw, vx: 0, vy: 0, vz: 0, spin: 0, since: 0, last: p }
  c.since += dt
  const old = c.last
  if (old.x !== p.x || old.z !== p.z || old.y !== p.y || old.seatYaw !== p.seatYaw || c.since > .25) {
    // Their page says when each step was made, or else only the arrival tells.
    const gap = p.t - old.t, t = gap > 0 && gap < 500 ? gap / 1000 : clamp(c.since, .02, .5)
    const k = .55
    c.vx += ((p.x - old.x) / t - c.vx) * k
    c.vy += ((p.y - old.y) / t - c.vy) * k
    c.vz += ((p.z - old.z) / t - c.vz) * k
    c.spin += (wrap(p.seatYaw - (old.seatYaw ?? p.seatYaw)) / t - c.spin) * k
    c.last = p
    c.since = 0
  }
  // Without news for a while it comes to rest rather than running on.
  const go = c.since < .3 ? 1 : max(0, 1 - 3 * (c.since - .3)), pull = 1 - exp(-7 * dt), lead = min(c.since, .3)
  const x = c.last.x + c.vx * lead, y = c.last.y + c.vy * lead, z = c.last.z + c.vz * lead, yaw = c.last.seatYaw + c.spin * lead
  c.x += c.vx * go * dt
  c.y += c.vy * go * dt
  c.z += c.vz * go * dt
  c.yaw += c.spin * go * dt
  c.x += (x - c.x) * pull
  c.y += (y - c.y) * pull
  c.z += (z - c.z) * pull
  c.yaw = wrap(c.yaw + wrap(yaw - c.yaw) * pull)
  return c
}

// Two grooves in the snow, one for each runner. A new piece starts whenever the
// sled has gone a little way, and friends' sleds leave them as well.
export const trackLife = 100, maxTrack = 1100, trackStep = .42
export function trackLog() {
  const pieces = [], lasts = new Map()
  let made = 0
  return {
    pieces,
    // `lies` is false in the air, indoors and where there is no snow.
    mark(key, { x, z, yaw }, lies, time, make = sledId) {
      const last = lasts.get(key)
      if (!lies) return void lasts.delete(key)
      if (!last || last.make !== make || hypot(x - last.x, z - last.z) > 3) return void lasts.set(key, { x, z, yaw, make })
      if (hypot(x - last.x, z - last.z) < trackStep) return
      pieces.push({ n: ++made, from: last, to: { x, z, yaw }, born: time, make })
      if (pieces.length > maxTrack) pieces.splice(0, pieces.length - maxTrack)
      lasts.set(key, { x, z, yaw, make })
    },
    // Keep the grooves in the snow, but stop drawing where a sled was picked up.
    finishFrame(sleds) {
      for (const key of lasts.keys()) if (!sleds.some(sled => sled.key === key)) lasts.delete(key)
    },
    melt(time) {
      let n = 0
      while (n < pieces.length && time - pieces[n].born > trackLife) n++
      if (n) pieces.splice(0, n)
    },
    clear() {
      pieces.length = 0
      lasts.clear()
    },
  }
}
