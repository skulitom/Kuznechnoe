// Dragonflies and damselflies around the walker. Hawkers and emeralds fly up and down along the bank,
// chasers and darters dash out from their post and come back to it, and damselflies flit from one stem
// to the next, low over the water.
import { abroad, pick, seatOf } from './dragonflyPlan.js'
import { eyeHeight } from './walk.js'
import { trackPace } from './walkerPace.js'
import { stirPerches } from './disturbance.js'

const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sign, sin } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const smooth = t => t * t * (3 - 2 * t)

// How far around somebody they are kept, and how far away new ones turn up.
export const range = { keep: 26, from: 11, to: 19 }
// Metres a second on the beat, and the height over the water.
const beats = { hawker: { speed: 4.6, low: 1.1, high: 2.6, halts: .15 }, emerald: { speed: 3, low: .45, high: .95, halts: .5 } }
// Wings at rest: how far up, how far down the hind ones, and how far forward or back over the tail.
const folded = { chaser: [.06, .02, .08], whiteface: [-.1, -.16, .3], spreadwing: [.5, .45, -.72], demoiselle: [1.5, 1.5, -1.2] }
const restOf = ({ id, narrow }) => folded[id] ?? (narrow ? [1.5, 1.5, -1.45] : [-.2, -.28, .34])

export function dragonflyLife({ places, water, ground, clear = () => true, reduced = false, random = Math.random }) {
  let list = [], near = [], offers = {}, looked = null, met = null, close = false, time = 0
  const last = new Map()
  const between = (a, b) => a + (b - a) * random()
  const taken = (spot, me) => list.some(b => b !== me && b.seat === spot)
  const surface = (x, z) => water(x, z)?.level ?? ground(x, z)
  const overWater = (x, z) => water(x, z) ?? water.shore(x, z)

  // Out of the way of whoever is looking, or too far off to notice.
  function unseen(x, z, s) {
    const d = hypot(x - s.x, z - s.z)
    return d > range.from || d > 5 && (sin(s.yaw) * (s.x - x) + cos(s.yaw) * (s.z - z)) / d < .1
  }
  function add(s, first) {
    const sort = pick(s, s.x, s.z, offers, random(), id => list.reduce((n, b) => n + (b.sort.id === id), 0))
    if (!sort) return
    const b = { sort, size: between(.94, 1.06), seed: 100 * random(), x: 0, y: 0, z: 0, yaw: 2 * PI * random(), pitch: 0, roll: 0, fore: 0, hind: 0, sweep: 0, seat: null }
    if (sort.life === 'beat') {
      for (let i = 0; i < 24; i++) {
        const a = 2 * PI * random(), d = between(first ? 4 : 8, range.to), x = s.x + sin(a) * d, z = s.z + cos(a) * d, lake = water(x, z)
        if (!lake || !first && !unseen(x, z, s)) continue
        const { low, high } = beats[sort.id]
        Object.assign(b, { x, y: lake.level + between(low, high), z, v: [0, 0, 0] })
        if (!turn(b, s)) continue
        list.push(b)
        return b
      }
      return
    }
    // Where its kind was photographed, that is where it sits first.
    const own = near.filter(spot => spot.kind === sort.id && !taken(spot))
    for (let i = 0; i < 24; i++) {
      const from = own.length && i < 12 ? own : near, spot = from[floor(random() * from.length)], d = hypot(spot.x - s.x, spot.z - s.z)
      if (!sort.sits.includes(spot.sort) || d > range.to || (first ? d < 1.5 : !unseen(spot.x, spot.z, s)) || taken(spot)) continue
      b.seat = spot
      sit(b)
      b.rest *= random()
      list.push(b)
      return b
    }
  }

  // Dragonflies stand level on the end of a stem or flat on a leaf. A damselfly holds on to the side
  // of a stem with its tail hanging down behind it.
  function posture(b) {
    const [x, y, z] = seatOf(b.seat), { length, narrow } = b.sort, hangs = narrow && b.seat.sort === 'stalk'
    const up = b.seat.sort === 'pad' || b.seat.sort === 'bare' ? 0 : hangs ? .55 + .35 * sin(b.seed) : b.seat.sort === 'leaf' ? .3 : .1 + .12 * sin(b.seed)
    const back = hangs ? .16 * length : 0, foot = hangs ? -.12 * b.seat.high : .1 * length
    return { x: x - sin(b.yaw) * cos(up) * back, y: y + foot - sin(up) * back, z: z - cos(b.yaw) * cos(up) * back, pitch: up }
  }
  function sit(b) {
    Object.assign(b, { mode: 'sit', age: 0, roll: 0, rest: b.sort.life === 'post' ? between(3, 14) : between(2.5, 11) }, posture(b))
    if (reduced) b.rest = Infinity
  }
  // Out after a midge, a halt in the air, and back in a bow to the same stem.
  function sally(b) {
    const reach = between(1.2, 3.6), ashore = !overWater(b.x, b.z)
    for (let i = 0; i < 8; i++) {
      const course = 2 * PI * random(), x = b.x + sin(course) * reach, z = b.z + cos(course) * reach
      if (!clear(b.x, b.z, x, z) || !ashore && !overWater(x, z)) continue
      Object.assign(b, { mode: 'sally', age: 0, course, reach, lift: between(.25, 1.1), bow: between(-.8, .8), time: .9 + .55 * reach + between(0, .8), from: [b.x, b.y, b.z] })
      return true
    }
  }
  function fly(b, spot, hurry = 1) {
    const [x, y, z] = seatOf(spot), d = hypot(x - b.x, y - b.y, z - b.z)
    Object.assign(b, { mode: 'fly', seat: spot, age: 0, from: [b.x, b.y, b.z], phase: 6 * random(),
      time: (.4 + d / (b.sort.narrow ? between(.9, 1.5) : between(2.4, 3.8))) / hurry, lift: b.sort.narrow ? .06 + .05 * d : .2 + .12 * d })
  }
  // The next place to sit, away from anybody who came too near.
  function next(b, scare) {
    const least = scare ? 2.5 : .5, most = b.sort.narrow ? scare ? 7 : 4.5 : 11
    const choice = near.filter(spot => {
      const d = hypot(spot.x - b.x, spot.z - b.z)
      return spot !== b.seat && b.sort.sits.includes(spot.sort) && d > least && d < most
    })
    for (let i = 0; i < 12 && choice.length; i++) {
      const spot = choice[floor(random() * choice.length)]
      if (taken(spot, b) || !clear(b.x, b.z, spot.x, spot.z)) continue
      if (scare && hypot(spot.x - scare.x, spot.z - scare.z) < 2.5) continue
      return spot
    }
  }
  // The next leg of a beat: on along the bank, over the water rather than the land, and not too far off.
  function turn(b, s) {
    const { low, high } = beats[b.sort.id]
    let best = -Infinity, found
    for (let i = 0; i < 40 && (i < 12 || !found); i++) {
      // On a small pond it has to turn round before long.
      const a = b.yaw + (i < 12 && random() < .75 ? between(-.9, .9) : between(-PI, PI)), d = between(i < 12 ? 3.5 : 1.8, 9), x = b.x + sin(a) * d, z = b.z + cos(a) * d
      const away = hypot(x - s.x, z - s.z), lake = water(x, z), half = [(b.x + x) / 2, (b.z + z) / 2]
      if (away > range.keep - 3 || away < 1.3 || !lake && !water.shore(x, z) || !overWater(...half) || !clear(b.x, b.z, x, z)) continue
      const good = .6 * random() - .5 * abs(wrap(a - b.yaw)) + (lake ? lake.depth > .98 ? .1 : .7 : -.6) - .14 * max(0, away - 12)
      if (good > best) best = good, found = [x, (lake ?? water.shore(x, z)).level + between(low, high), z]
    }
    if (found) Object.assign(b, { mode: 'beat', goal: found, halt: 0 })
    return !!found
  }
  function leave(b, scare) {
    const course = scare ? atan2(b.x - scare.x, b.z - scare.z) + between(-.6, .6) : b.yaw
    Object.assign(b, { mode: 'leave', seat: null, age: 0, course, from: [b.x, b.y, b.z], phase: 6 * random() })
  }

  const travel = {
    sally(b) {
      const u = min(1, b.age / b.time), e = u < .36 ? smooth(u / .36) : u < .56 ? 1 : 1 - smooth((u - .56) / .44), to = posture(b), [x, y, z] = b.from
      const side = b.bow * sin(PI * e) * (u < .5 ? .5 : -1), out = e * b.reach, sway = .05 * sin(5 * b.age + b.seed) * e, over = sin(PI * min(1, u)) ** .6
      return [x + (to.x - x) * u + sin(b.course) * (out + sway) + cos(b.course) * side, max(y + (to.y - y) * u + b.lift * over, floorAt(b, over)), z + (to.z - z) * u + cos(b.course) * (out + sway) - sin(b.course) * side, u === 1]
    },
    fly(b) {
      const u = min(1, b.age / b.time), e = smooth(u), over = sin(PI * u) ** .7, to = posture(b), [x, y, z] = b.from, dx = to.x - x, dz = to.z - z, d = hypot(dx, dz) || 1
      // A damselfly dithers on its way.
      const side = (b.sort.narrow ? .12 : .3) * min(1, d) * sin(2.6 * b.age + b.phase) * over, bob = b.sort.narrow ? .035 * sin(7 * b.age + b.phase) * over : 0
      return [x + dx * e - dz / d * side, max(y + (to.y - y) * e + b.lift * over + bob, floorAt(b, over)), z + dz * e + dx / d * side, u === 1]
    },
    leave(b) {
      const t = b.age, far = (b.sort.narrow ? 1.6 : 3.6) * (t - .4 * (1 - exp(-2.5 * t))), side = .3 * sin(2 * t + b.phase) * min(1, t), [x, y, z] = b.from
      return [x + sin(b.course) * far + cos(b.course) * side, y + .55 * far ** .75, z + cos(b.course) * far - sin(b.course) * side, far > 24]
    },
  }
  // Nobody flies through the water or the turf on the way.
  const floorAt = (b, over) => surface(b.x, b.z) + .1 * over

  function steer(b, s, dt) {
    const { speed, halts } = beats[b.sort.id], [x, y, z] = b.goal
    const dx = x - b.x, dy = y - b.y, dz = z - b.z, d = hypot(dx, dy, dz)
    if (b.halt > 0) {
      b.halt -= dt
      if (b.halt <= 0 && !turn(b, s)) leave(b)
    } else if (d < .7) {
      if (random() < halts) b.halt = between(.4, 1.6)
      else if (!turn(b, s)) return leave(b)
    }
    // It stands in the air for a moment, trembling, or makes for the next corner of its beat.
    const pace = b.halt > 0 ? 0 : speed * (.75 + .25 * sin(.7 * time + b.seed)), rate = b.halt > 0 ? 5 : 2.6
    const want = [dx / (d || 1) * pace, dy / (d || 1) * pace, dz / (d || 1) * pace]
    b.v = b.v.map((v, i) => damp(v, want[i], rate, dt))
    const shake = b.halt > 0 ? .02 * sin(9 * time + b.seed) : 0
    return [b.x + b.v[0] * dt + shake * dt * 6, max(b.y + b.v[1] * dt, surface(b.x, b.z) + .25), b.z + b.v[2] * dt, false]
  }

  function live(b, s, people, dt) {
    b.age += dt
    const { sort } = b, away = hypot(b.x - s.x, b.z - s.z)
    if (b.mode === 'sit') {
      const [fore, hind, sweep] = restOf(sort)
      // Now and then a closed pair of wings opens for a moment.
      const flick = sort.narrow && sort.id !== 'spreadwing' ? max(0, sin(1.3 * b.age + b.seed) - .985) * 45 : 0
      b.fore = damp(b.fore, fore - flick, 14, dt)
      b.hind = damp(b.hind, hind - flick, 14, dt)
      b.sweep = damp(b.sweep, sweep, 12, dt)
      const shy = sort.narrow ? .5 : 1
      const scare = b.alarm || people.find(p => {
        const reach = p.pace > 5 ? 3 : p.pace > .35 ? p.crouch > .3 ? .8 : 1.8 : .45
        return hypot(p.x - b.x, p.z - b.z, (p.y - b.y) / 2) < shy * p.stepReach * reach
      })
      b.alarm = null
      if (scare || b.age > b.rest) {
        const spot = scare || random() < (sort.life === 'post' ? .25 : .8) ? next(b, scare) : null
        if (spot) fly(b, spot, scare ? 1.4 : 1)
        else if (scare) leave(b, scare)
        else if (!sally(b)) b.rest += 5
      }
      return away < 5 && flick > 0
    }
    const flown = b.mode === 'beat' ? steer(b, s, dt) : travel[b.mode](b)
    if (!flown) return true
    let [x, y, z, there] = flown
    // Round a face, not into it.
    const eye = people[0].y + eyeHeight(s), rx = x - s.x, ry = y - eye, rz = z - s.z, d = hypot(rx, ry, rz)
    if (d < .6 && b.mode !== 'leave') {
      const push = (.6 - d) / max(.05, d)
      x += rx * push
      y += ry * push
      z += rz * push
    }
    const vx = x - b.x, vz = z - b.z, run = hypot(vx, vz) / max(dt, .001), swerve = run > .2 ? wrap(atan2(vx, vz) - b.yaw) : 0
    b.yaw = wrap(b.yaw + swerve * (1 - exp(-(sort.narrow ? 7 : 11) * dt)))
    b.roll = damp(b.roll, -.7 * sign(swerve) * min(1, abs(swerve)), 6, dt)
    b.pitch = damp(b.pitch, sort.narrow ? .22 : .04, 5, dt)
    b.x = x
    b.y = y
    b.z = z
    b.sweep = damp(b.sweep, 0, 16, dt)
    // The pairs of wings beat against each other, too fast to follow. Big ones glide in between.
    if (sort.id === 'hawker' && b.halt <= 0 && sin(1.1 * time + b.seed) > .25) b.fore = damp(b.fore, .14, 15, dt), b.hind = damp(b.hind, .1, 15, dt)
    else if (sort.id === 'demoiselle') {
      b.beat = (b.beat ?? 0) + 74 * dt
      b.fore = .45 + 1.05 * sin(b.beat)
      b.hind = .45 + 1.05 * sin(b.beat + 1.6)
    } else {
      b.fore = between(-.5, .8)
      b.hind = between(-.5, .8)
    }
    if (there) {
      if (b.mode === 'leave') b.gone = true
      else sit(b)
    }
    return true
  }

  function step(s, dt, others = []) {
    if (s.mode !== 'walk' || s.target) return false
    time += dt
    const weather = `${s.season} ${s.weather} ${s.timeOfDay}`
    const jumped = !looked || hypot(looked.x - s.x, looked.z - s.z) > 40, turned = weather !== met, before = list.length
    if (jumped || turned || hypot(looked.x - s.x, looked.z - s.z) > 3) {
      looked = { x: s.x, z: s.z }
      // Seats are worked out in every weather, because the stalks are there on any day.
      near = places.around(s.x, s.z, range.to + 3)
      offers = {}
      for (const { sort } of near) offers[sort] = (offers[sort] ?? 0) + 1
    }
    met = weather
    if (jumped || turned) list = []
    list = list.filter(b => !b.gone && hypot(b.x - s.x, b.z - s.z) < range.keep)
    const want = abroad(s, near.length), fresh = jumped || turned
    for (let n = list.length; n < want && (fresh || random() < dt * .9); n++) if (!add(s, fresh)) break
    close = false
    if (!list.length) {
      last.clear()
      return before > 0
    }
    const people = [{ id: 'me', x: s.x, z: s.z, y: ground(s.x, s.z), crouch: s.crouch ?? 0 },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, y: p.y ?? 0, crouch: p.crouch ?? 0 }))]
    trackPace(people, last, dt, s)
    let moving = fresh
    for (const b of list) {
      if (!live(b, s, people, dt)) continue
      moving = true
      if (hypot(b.x - s.x, b.z - s.z) < 11) close = true
    }
    return moving
  }
  return {
    step,
    disturb: event => stirPerches(list, event),
    get list() { return list },
    // Stalks and leaves to sit on, for the picture. They stay where they are.
    get seats() { return near },
    // Something is on the wing nearby, so every frame counts.
    get close() { return close },
    status(s) {
      const kinds = {}
      for (const b of list) kinds[b.sort.id] = (kinds[b.sort.id] ?? 0) + 1
      return { places: near.length, kinds, nearest: [...list].sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z)).slice(0, 4)
        .map(b => ({ id: b.sort.id, mode: b.mode, on: b.seat?.sort, x: b.x, y: b.y, z: b.z })) }
    },
  }
}
