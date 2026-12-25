import { tr } from './language.js'
import { heldItem } from './pocket.js'
import { bark } from './cragField.js'
import { apart } from './ropePath.js'

// Top rope, the way people climb on the rocks round Kuznechnoe. One of two friends holds the rope
// that hangs there, from the edge or from the foot of the rock. The other ties in and climbs up on it,
// with the boots on the rock. Every fall ends on the rope, and there the arms can rest.
//
// Only the jerk at the end of a fall is a message of its own. Everybody sees who holds a rope and
// who is tied in, and finds out alone which rope that is: the nearest one.
const { abs, atan2, cos, hypot, max, min, round, sin, PI } = Math
// Whoever stands right at a rope uses it alone. A step or two to the side is the place to hold it from.
const above = [.9, 3.2], below = [1.5, 4.8]
// How near the end of the rope a climber ties in, and how far from it a friend may be for that.
const handy = 3, team = 9
// Below the edge a climber gets this far to the side. A rope that leans more would slip along the rock.
const free = 1.5, slope = .6
export const waist = 1.02
// A climber ties in at the front, this far ahead of the back.
const front = .2, thick = .016
const flat = (a, b) => hypot(a.x - b.x, a.z - b.z)

// Where somebody is, seen from the edge: how far to the side, how far out, and how far below it the waist is.
export function stance({ lip, dx, dz }, { x, y, z }) {
  const X = x - lip.x, Z = z - lip.z
  return { aside: X * dz - Z * dx, out: X * dx + Z * dz, deep: lip.y - y - waist }
}
// How much further to the side the rope lets a climber go. Below nothing it has already gone too far.
export function room(path, at) {
  const { aside, deep } = stance(path, at)
  return free + slope * max(0, deep) - abs(aside)
}
export const knotOf = ({ dx, dz }, { x, y, z }) => ({ x: x - front * dx, y: y + waist, z: z - front * dz })

// The way of the tight rope from the edge down to a point: straight, but out round every bulge.
export function tight({ lip, dx, dz }, to, faces = () => {}) {
  const high = lip.y - to.y, X = to.x - lip.x, Z = to.z - lip.z, side = X * dz - Z * dx, out = X * dx + Z * dz, spots = []
  for (let i = 1, n = min(60, round(high / .4)); i < n; i++) spots.push({ f: i / n, a: side * i / n, h: lip.y - high * i / n, r: -Infinity })
  if (spots.length) faces(min(lip.x, to.x) - 1.5, to.y, min(lip.z, to.z) - 1.5, max(lip.x, to.x) + 1.5, lip.y, max(lip.z, to.z) + 1.5, (ax, ay, az, bx, by, bz, cx, cy, cz, kind) => {
    if (kind === bark) return
    const a = (x, z) => (x - lip.x) * dz - (z - lip.z) * dx, r = (x, z) => (x - lip.x) * dx + (z - lip.z) * dz
    const a0 = a(ax, az), a1 = a(bx, bz) - a0, a2 = a(cx, cz) - a0, h1 = by - ay, h2 = cy - ay, area = a1 * h2 - a2 * h1
    if (abs(area) < 1e-7) return
    const r0 = r(ax, az), r1 = r(bx, bz) - r0, r2 = r(cx, cz) - r0
    for (const spot of spots) {
      const u = ((spot.a - a0) * h2 - a2 * (spot.h - ay)) / area, v = (a1 * (spot.h - ay) - (spot.a - a0) * h1) / area
      if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue
      const far = r0 + u * r1 + v * r2
      if (far > spot.r && far < out + 1.5) spot.r = far
    }
  })
  // It only touches what sticks out the most.
  const line = []
  for (const p of [{ f: 0, a: 0, h: lip.y, r: 0 }, ...spots, { f: 1, a: side, h: to.y, r: out }]) {
    const next = p.f % 1 ? { ...p, r: p.r + thick } : p
    if (next.r === -Infinity) continue
    for (let a, b; line.length > 1; line.pop()) {
      a = line.at(-2)
      b = line.at(-1)
      if ((b.f - a.f) * (next.r - a.r) < (b.r - a.r) * (next.f - a.f)) break
    }
    line.push(next)
  }
  return line.map(({ a, h, r }) => ({ x: lip.x + dx * r + dz * a, y: h, z: lip.z + dz * r - dx * a }))
}

// Who hangs on which rope: as many as there are ropes for, and each as near to its line as that
// allows. Two teams that climb side by side stay the teams they `were`.
const fits = ({ way: { path } }, c) => room(path, c) > -2.5 && stance(path, c).out < 7
function share([h, ...rest], climbers, were) {
  if (!h) return { count: 0, far: 0, teams: [] }
  let best = share(rest, climbers, were)
  for (const c of climbers) if (fits(h, c)) {
    const { count, far, teams } = share(rest, climbers.filter(other => other !== c), were)
    const total = far + abs(stance(h.way.path, c).aside) - (were.get(c.slot) === h.p.slot ? 4 : 0)
    if (count + 1 > best.count || count + 1 === best.count && total < best.far) best = { count: count + 1, far: total, teams: [[h, c], ...teams] }
  }
  return best
}

// The knots on it, counted from its lower end, since that end moves with the climber. A little
// more than that hangs below for whoever wants to be let down.
export function knotsOn(line, more = 0) {
  const knots = [], end = line.at(-1)
  for (let d = apart; d < more; d += apart) knots.push({ x: end.x, y: end.y - d, z: end.z })
  for (let i = line.length - 1, gone = 0, next = 0; i; i--) {
    const a = line[i], b = line[i - 1], long = hypot(b.x - a.x, b.y - a.y, b.z - a.z)
    for (; next <= gone + long; next += apart) {
      const f = long ? (next - gone) / long : 0
      knots.push({ x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f })
    }
    gone += long
  }
  return knots
}

export function belayPlay({ s, player, ropes = () => null, faces, friends = () => [], slot = () => 0, nameOf = () => '', sign = () => {}, sound = () => {}, say = () => {}, hint = () => {}, moved = () => {}, held = () => {} }) {
  const teams = new Map()
  let line = null, partner = null, last = 0, taken = 0, waited = 0, warned = 0, known = null, jerk = 0, told = null, faint = 0, breath = 0
  s.tied = null
  const here = () => ({ x: s.x, y: s.climb ? s.climb.y : player.surface(s.x, s.z) + s.jump, z: s.z, slot: slot(), me: true, climbing: !!s.climb || !!s.press, jumping: !!s.jump })
  const hung = () => ropes()?.hung ?? []
  // Free to do something with a rope. A step down over a bump of rock takes both feet off the ground
  // for a moment, and is no reason to let go of one.
  const idle = (hop = 0) => s.mode === 'walk' && !s.seat && !s.hang && !(s.jump > hop) && !s.swimming && !s.onShoulders && !s.ride && !s.hold && !s.binoculars && !player.climbing
  const willing = p => !p.swimming && !p.onShoulders && !p.hang && !p.hold && p.ride == null && p.seatYaw == null && p.up !== 'belay'
  // To the edge and down again it takes twice the length.
  const doubles = ({ rope, path }) => path.end.landed && path.tied + 2 * path.drop + 1 < rope.length

  // The rope of somebody who holds one, whether they stand at its upper end, and how far from that end.
  function wayOf(p) {
    let best, least = 5.4
    for (const way of hung()) {
      const { lip, end } = way.path, top = p.y > (lip.y + end.y) / 2, from = top ? lip : end, far = flat(from, p)
      if (far >= least || abs(from.y - p.y) > 3.4 || !top && !end.landed) continue
      least = far
      best = { way, top, far }
    }
    return best
  }
  // Everybody who holds a rope, each with whoever is tied to it. Asked often, so it is kept until
  // the next step.
  function pairs() {
    if (known) return known
    known = []
    const mine = s.offer === 'belay' || s.tied ? here() : null, all = friends()
    if (!hung().length || !mine && !all.some(p => p.up === 'belay')) return known
    const tied = [...(s.tied ? [mine] : []), ...all.filter(p => p.up === 'tied')]
    const holders = [...(s.offer === 'belay' ? [mine] : []), ...all.filter(p => p.up === 'belay')].sort((a, b) => a.slot - b.slot)
    for (const p of holders) {
      const h = { p, ...wayOf(p) }
      // One holds it. Whoever else has their hands on it only looks on.
      if (h.way && !known.some(other => other.way === h.way)) known.push(h)
    }
    const found = share(known, tied, teams).teams
    teams.clear()
    for (const [h, c] of found) {
      h.climber = c
      teams.set(c.slot, h.p.slot)
    }
    return known
  }
  const mine = () => s.offer === 'belay' ? pairs().find(h => h.p.me) : undefined
  const over = () => s.tied ? pairs().find(h => h.climber?.me) : undefined
  const looks = to => (to.x - s.x) * -sin(s.yaw) + (to.z - s.z) * -cos(s.yaw) > .3 * flat(to, s)
  const onWall = p => !!p && (p.climbing || p.jumping)

  // What E would do here.
  function target() {
    if (s.offer === 'belay') return { act: 'rest', friend: mine()?.climber }
    if (!hung().length || !idle()) return
    if (s.tied) return { act: 'untie' }
    const me = here(), at = pairs()
    const foot = way => way.path.end.landed && abs(way.path.end.y - me.y) < 1.6 ? flat(way.path.end, me) : Infinity
    const waiting = at.find(h => !h.climber && foot(h.way) < handy && (foot(h.way) < .8 || looks(h.way.path.end)))
    if (waiting) return { act: 'tie', friend: waiting.p }
    for (const way of hung()) {
      if (at.some(h => h.way === way)) continue
      const { lip, end } = way.path, up = abs(lip.y - me.y) < 1.6 ? flat(lip, me) : Infinity, down = doubles(way) ? foot(way) : Infinity
      const top = up > above[0] && up < above[1]
      if (!top && !(down > below[0] && down < below[1]) || !looks(top ? lip : end)) continue
      // Not for somebody whom another friend holds already.
      const friend = friends().filter(p => willing(p) && !at.some(h => h.climber?.slot === p.slot) && p.y < lip.y - 1.6 && flat(p, end) < team && abs(stance(way.path, p).aside) < team).sort((a, b) => flat(a, end) - flat(b, end))[0]
      if (friend) return { act: 'belay', friend }
    }
  }
  function letGo() {
    if (s.offer === 'belay') s.offer = null
    partner = s.guard = known = null
    last = taken = 0
  }
  function use(to = target()) {
    if (!to) return
    if (to.act === 'rest') letGo()
    else if (to.act === 'belay') {
      s.offer = 'belay'
      waited = last = taken = 0
      sound('cord', s)
      say(tr('Верёвка у вас в руках. Внизу может привязаться ', 'You have the rope. It is ready at the foot for ') + nameOf(to.friend.slot), 4200)
    } else if (to.act === 'tie') {
      s.tied = { alone: 0 }
      sound('cord', s)
      say(tr('Вы привязаны, лезьте по верёвке. Её держит ', 'You are tied in, so climb the rope. It is held by ') + nameOf(to.friend.slot), 4600)
    } else s.tied = line = null
    known = null
    moved()
    return to.act
  }

  // For walk.js, when a climber takes hold of the rope or has fallen a little way: it is tight now.
  function stop(x, y, z) {
    const h = over()
    if (!h || y > h.way.path.lip.y - 1.3) return
    const { path } = h.way
    // Behind the edge it goes on along the ground, for the last pull.
    const knots = knotsOn(tight(path, knotOf(path, { x, y, z }), faces), 6).concat(path.knots.filter(k => k.y > path.lip.y - .05))
    return line = { lip: path.lip, dx: path.dx, dz: path.dz, knots }
  }
  // It holds. The friend at the other end feels that as well.
  function caught() {
    const h = over()
    if (!h) return
    sign('held', h.p.slot)
    sound('cord', s)
    sound('kick', s, .7)
    hint('held', nameOf(h.p.slot) + tr(' держит. Отдохните на верёвке и лезьте дальше', ' has you. Rest on the rope, then climb on'), 4200, 3)
  }
  function met(friend) {
    const h = mine()
    if (!h) return
    jerk = 1
    sound('cord', s)
    say(tr('Срыв! Верёвка держит. На ней ', 'A fall! The rope holds ') + nameOf(friend.slot), 2600)
    held(friend, !h.top)
  }

  // Whoever holds the rope can take careful steps near its end, to see the climber better. The
  // walker keeps them off the edge, see `fits` in walk.js. Nobody walks off while a friend is up on
  // the rock.
  function steer(right, back) {
    if (s.offer !== 'belay' || hypot(right, back) < .1) return [right, back]
    const h = mine(), c = cos(s.yaw), k = sin(s.yaw)
    if (h) {
      const end = h.top ? h.way.path.lip : h.way.path.end, far = flat(end, { x: s.x + .45 * (c * right + k * back), z: s.z + .45 * (c * back - k * right) })
      if (far < (h.top ? above : below)[1] || far < flat(end, s)) return [.55 * right, .55 * back]
      if (onWall(h.climber)) {
        warn()
        return [0, 0]
      }
    }
    letGo()
    moved()
    return [right, back]
  }
  function warn() {
    if (!warned) hint('belaying', tr('Друг на скале, держите верёвку', 'Your friend is up on the rock, so hold the rope'), 3200, 3)
    warned = 4
  }
  // Before a jump. Says whether both hands have something better to do.
  function clings() {
    if (s.offer !== 'belay') return false
    if (onWall(mine()?.climber)) warn()
    else {
      letGo()
      moved()
    }
    return s.offer === 'belay'
  }

  // While a climber hangs on it, it goes through both hands.
  const fists = () => s.climb?.rope && line ? s.climb.limbs.filter(limb => limb.hand && limb.cord && limb.t === 1).sort((a, b) => b.y - a.y).map(({ x, y, z }) => ({ x, y, z })) : []

  // Two hands on the rope: one where it comes in, and one that brakes at the hip. They take turns
  // while there is rope to take in. A figure stands where it is drawn, `at`.
  function hands(p = here(), at = p) {
    if (p.me ? s.offer !== 'belay' : p.up !== 'belay') return null
    const h = wayOf(p)
    if (!h) return null
    // Towards the edge, but never behind the back.
    const { lip } = h.way.path, yaw = p.me ? s.yaw : p.yaw, way = atan2(at.x - lip.x, at.z - lip.z) - yaw, turn = yaw + max(-1, min(1, atan2(sin(way), cos(way))))
    const ux = -sin(turn), uz = -cos(turn), k = p.me ? sin(taken * PI / .5) : 0
    const put = (on, aside, y) => ({ x: at.x + ux * on - uz * aside, y: at.y + y, z: at.z + uz * on + ux * aside })
    return h.top ? [put(.44 + .08 * k, -.06, 1.08), put(.24 - .06 * k, .17, .93)] : [put(.4, -.07, 1.48 + .09 * k), put(.27, .16, 1 - .06 * k)]
  }

  function guard(dt) {
    const h = mine()
    if (!h || !idle(.6) || heldItem(s) || h.far > (h.top ? above : below)[1] + .7) {
      if (partner !== null) say(tr('Верёвка выскользнула из рук! Без страховки: ', 'The rope slipped out of your hands! Nobody holds ') + nameOf(partner), 3600)
      letGo()
      moved()
      return true
    }
    const { climber, way: { path } } = h
    if (climber) {
      if (partner !== climber.slot) {
        partner = climber.slot
        last = 0
        say(nameOf(partner) + tr(' на верёвке. Держите!', ' is on the rope. Hold it!'), 3200)
        sound('cord', climber)
      }
      waited = 0
      // A shaking leg and loud breath: a fall may come at any moment.
      if (climber.weak && climber.climbing) {
        if (!faint) say(nameOf(partner) + tr(' еле держится. Сейчас может быть срыв!', ' is barely holding on. A fall may come!'), 2600)
        faint = 8
        if ((breath -= dt) <= 0) {
          breath = 1.5
          sound('pant', climber)
        }
      }
    } else if (partner !== null) {
      // They untie at once. Their body is seen a moment later, still on its way over the edge.
      const p = friends().find(p => p.slot === partner)
      if (!onWall(p)) {
        if (p?.y > path.lip.y - 1) say(nameOf(partner) + tr(' наверху!', ' is up!'), 2600)
        partner = null
      }
    }
    // Nobody wants to climb after all.
    if (!climber && (waited += friends().some(p => willing(p) && flat(p, path.end) < 1.6 * team) ? 0 : dt) > 6) {
      letGo()
      moved()
      return true
    }
    const long = climber ? hypot(climber.x - path.lip.x, climber.y + waist - path.lip.y, climber.z - path.lip.z) : 0, change = last && long ? last - long : 0
    last = long
    taken += change
    const [a, b] = hands(), high = h.top ? path.lip : { ...path.lip, y: path.lip.y + 1 }
    s.guard = [{ ...a, to: high }, { ...b, to: a }]
    return abs(change) > .0004
  }
  function climb(dt) {
    const h = over(), y = here().y
    if (h) {
      s.tied.alone = 0
      // Up over the edge, on firm ground.
      if (idle() && y > h.way.path.lip.y - .7) {
        s.tied = null
        say(tr('Вы наверху! Верёвка отвязана', 'You are up! The rope is untied'), 2600)
      } else if (s.swimming || s.ride || s.seat && !s.seat.fallen) s.tied = null
    } else if ((s.tied.alone += dt) > 1.2) {
      s.tied = null
      say(pairs().some(h => !h.climber) ? tr('Верёвка отвязана', 'The rope is untied') : tr('Верёвку больше никто не держит', 'Nobody holds the rope any more'), 2600)
    }
    if (s.tied) return false
    known = null
    moved()
    return true
  }
  // Somebody has taken the rope for whoever is at the foot of the rock.
  function invite() {
    const h = s.tied || s.offer === 'belay' ? undefined : pairs().find(({ p, climber, way: { path } }) => !climber && !p.me && path.end.landed && abs(path.end.y - here().y) < 2 && flat(path.end, s) < team)
    if ((h?.p.slot ?? null) === told) return
    told = h?.p.slot ?? null
    if (h) say(nameOf(told) + tr(' держит верёвку. Привяжитесь у её нижнего конца', ' holds the rope. Tie in at its lower end'), 4600)
  }
  function step(dt) {
    known = null
    warned = max(0, warned - dt)
    faint = max(0, faint - dt)
    let lively = jerk > 0
    jerk = max(0, jerk - dt / .5)
    if (s.offer === 'belay') lively = guard(dt) || lively
    else if (s.guard) {
      // The hands have found something else to do.
      letGo()
      moved()
      lively = true
    }
    if (s.tied) lively = climb(dt) || lively
    if (s.mode === 'walk') invite()
    // Back on the rock, or down on the ground.
    if (line && (s.climb ? !s.climb.rope && s.climb.age > .3 : !s.jump)) line = null
    return lively
  }
  return {
    target, use, steer, clings, step, stop, caught, met, hands, cancel() {
      letGo()
      s.tied = line = null
    },
    // The knots in front of whoever hangs on the tight rope.
    knots(x, y, z, add) {
      if (line) for (const k of line.knots) if (k.y > y - 1 && k.y < y + 3.2 && hypot(k.x - x, k.z - z) < 1.8) add(k.x, k.y, k.z)
      return !!line
    },
    // A tight rope draws a climber back under the place where it goes over the edge: which way, and
    // how firmly. The nearer the edge, the less room there is to the side.
    draws(x, y, z) {
      const h = over(), left = h ? room(h.way.path, { x, y, z }) : Infinity
      if (left > .5) return null
      const { dx, dz } = h.way.path, way = stance(h.way.path, { x, y, z }).aside > 0 ? -1 : 1
      return { x: way * dz, z: -way * dx, firm: min(1, 2 * (.5 - left)) }
    },
    // A rope that somebody holds hangs there for nobody else.
    holds: id => pairs().some(h => h.way.id === id),
    busy: path => pairs().some(h => h.way.path === path && h.climber),
    // What there is to draw: the hands on each rope that is held, and who is tied in.
    strung: () => pairs().map(({ p, way, top, climber }) => ({ id: way.id, path: way.path, top, p: p.me ? here() : p, climber: climber?.me ? { ...here(), fists: fists() } : climber })),
    // The view of whoever holds the rope tips as it goes tight.
    kick: () => jerk ? { pitch: .05 * jerk * sin(PI * jerk), roll: .012 * jerk * sin(3 * PI * jerk) } : null,
    status: () => ({ holding: s.offer === 'belay', tied: !!s.tied, ropes: pairs().map(({ p, top, way, climber }) => ({ rope: way.id, by: p.slot, top, climber: climber?.slot ?? null })) }),
  }
}
