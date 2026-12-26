import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { shopPoint, courtFloor } from './shopPlan.js'
import { doorX, inSunShop, sunFloor } from './sunPlan.js'
import { raining } from './conditions.js'

const { atan2, cos, sin, hypot, min, max, abs } = Math
const { damp, smoothstep, clamp } = MathUtils
const turn = a => atan2(sin(a), cos(a))
const aim = (p, q) => atan2(p.x - q.x, p.z - q.z)
const envelope = (t, end, edge) => smoothstep(min(t, end - t), 0, edge)
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const point = (u, w) => {
  const [x, z] = shopPoint(u, w)
  return { x, z }
}

// One leg between stops. The short straight sections on either side of
// the sill keep the baskets clear of the two leaves of the door.
function leg(stop, ...points) {
  const path = new CatmullRomCurve3(points.map(([u, w]) => {
    const [x, z] = shopPoint(u, w)
    return new Vector3(x, 0, z)
  }))
  return { stop, path, long: path.getLength() }
}
const step = [doorX, 1.62], inside = [doorX, -1.55], till = [4.85, -4.01]
const through = [step, [doorX, 0], inside]
const aisle = [inside, [9.5, -2.44], [7.55, -2.91], [5.26, -3.13], till]
const rail = [9.23, 4.39], walk = [rail, [9.46, 3.23], [doorX, 2.18], step]
const vera = [32.23, 15.64], birch = [25.08, 12.61]
const talk = [6.79, 6.37], wait = [5.19, 6.16]
const food = point(24.78, 11.54)
const entrance = point(...step)
const speed = { vera: .92, tamara: 1.33, pavel: 1.07 }
const plans = {
  vera: () => [
    leg('feed', vera, [30.83, 13], [28, 11.87], birch),
    leg('door', birch, [24.19, 10.09], [22.05, 8.21], [16, 6.4], [11, 5.85], [9.52, 5.43], ...walk),
    leg('cross', ...through),
    leg('buy', ...aisle),
    leg('door', ...aisle.slice().reverse()),
    leg('cross', ...through.slice().reverse()),
    leg('home', ...walk.slice().reverse(), [9.74, 5.35], [14.85, 6.62], [21.85, 7.34], [27.7, 7.52], [31.15, 9.18], vera, [33.2, 15.56]),
  ],
  tamara: () => [
    leg('door', ...aisle.slice().reverse()),
    leg('cross', ...through.slice().reverse()),
    leg('chat', ...walk.slice().reverse(), [8.89, 5.47], talk),
    leg('home', talk, [4.82, 7.72], [.5, 8.67], [-4.73, 9.51], [-7.41, 11.7], [-7.48, 14.47], [-7.67, 15.04]),
  ],
  pavel: () => [
    leg('chat', [-7.48, 14.47], [-7.43, 11], [-6.9, 7.52], [-2.07, 6.87], wait),
    leg('home', wait, [2.49, 6.28], [-4.45, 6.53], [-11.96, 7.31], [-17.52, 8.35], [-20, 13.5], [-23.4, 14.15], [-23.46, 14.9]),
  ],
}

function shopper(id) {
  const route = plans[id](), first = route[0].path
  const { x, z } = first.getPoint(0)
  const p = { id, x, z, speed: 0, time: 0, wave: 0, talk: 0, feed: 0, look: 0, pitch: 0,
    flinch: 0, attention: 0, distance: 0, path: 0, foot: .29, loaded: false, route, pause: 0, reply: 0, familiar: false }
  p.yaw = aim(p, first.getPoint(.05))
  if (id === 'tamara') {
    p.action = 'buy'
    p.yaw = aim(p, point(4.86, -6))
  }
  return p
}

const pathPoint = new Vector3(), ahead = new Vector3()

// A first glimpse partway through a visit. Sample one leg directly,
// without simulating earlier footsteps, conversations or opening doors.
// If someone would be crossing a closed door, wait on the safe side.
function join(p, t, chat, feed) {
  function legAt(index, since, duration) {
    const { path, long, stop } = p.route[index]
    const amount = min(1, since / duration)
    p.path = index
    p.distance = amount * long
    p.action = amount === 1 ? stop : null
    p.pause = max(0, since - duration)
    const { x, z } = path.getPointAt(amount, pathPoint)
    p.x = x
    p.z = z
    p.yaw = aim(path.getPointAt(max(0, amount - .02), ahead), path.getPointAt(min(1, amount + .02), pathPoint))
  }
  if (p.id === 'vera') {
    p.loaded = t >= 52 + feed
    if (t < 10 + feed) legAt(0, t, 10)
    else if (t < 39 + feed) legAt(1, t - 10 - feed, 25)
    else if (t < 55 + feed) legAt(3, t - 39 - feed, 7)
    else if (t < 67 + feed) legAt(4, t - 55 - feed, 8)
    else legAt(6, t - 67 - feed, 37)
  } else if (t >= 18 + chat) {
    p.loaded = p.id === 'tamara'
    legAt(p.route.length - 1, t - 18 - chat, p.loaded ? 15 : 32)
  } else if (p.id === 'pavel') legAt(0, t, 18)
  else if (t < 4) p.pause = t
  else {
    p.loaded = true
    if (t < 13) legAt(0, t - 4, 5.5)
    else legAt(2, t - 13, 5)
  }
}

function walking(p, s, dt, ctx, startled) {
  const { path, stop, long } = p.route[p.path]
  const far = long - p.distance
  path.getPointAt(min(1, (p.distance + .41) / long), ahead)
  const angle = turn(aim(p, ahead) - p.yaw)
  p.yaw += clamp(angle, -3.35 * dt, 3.35 * dt)
  // Yield on a narrow path or the steps. Resume when the gap opens.
  const blocked = q => {
    const dx = q.x - p.x, dz = q.z - p.z
    return dx * dx + dz * dz < .94 && dx * sin(p.yaw) + dz * cos(p.yaw) < -.05 &&
      abs(dx * cos(p.yaw) - dz * sin(p.yaw)) < .5
  }
  const pass = stop !== 'cross' || s.sunSwing >= .96
  const wait = startled || !pass || (!s.sunUpper && !ctx.roof && blocked(s)) || ctx.others.some(blocked)
  const pace = speed[p.id] * (raining(s.weather) ? 1.17 : 1) * (p.winter ? .89 : 1)
  const target = wait ? 0 : min(Math.sqrt(3.6 * far), pace) * (1 - smoothstep(abs(angle), .46, 1.7))
  p.speed = damp(p.speed, target, wait ? 11 : 6, dt)
  if (p.speed < .01 && !target) p.speed = 0
  const metres = min(far, p.speed * dt)
  p.distance += metres
  p.foot -= metres
  path.getPointAt(min(1, p.distance / long), pathPoint)
  p.x = pathPoint.x
  p.z = pathPoint.z
  if (far <= metres) {
    p.action = stop
    p.speed = p.pause = 0
  }
}

function next(p) {
  // Tamara is already paying when we arrive, at the start of her first leg.
  if (p.action !== 'buy' || p.id !== 'tamara') p.path++
  p.distance = p.pause = 0
  p.action = null
}

// The gravel sits a little above the walker's terrain. Sample it by
// distance, and keep the fitted steps and interior on their own levels.
function soles(p, ctx) {
  const inside = sunFloor(p.x, p.z, false)
  if (inside != null) return inside
  const base = ctx.surface(p.x, p.z), level = courtFloor(p.x, p.z, base)
  if (!ctx.drawn || level !== base || distance(p, entrance) < 2) return level
  if (!p.ground || distance(p, p.ground) > .22 || p.time - p.ground.time > 1) {
    const y = ctx.drawn(p.x, level, p.z)
    p.ground = { x: p.x, z: p.z, time: p.time, lift: y > level && y < level + .16 ? y - level : 0 }
  }
  return level + p.ground.lift
}

// Wave back only to somebody looking this way on the same side of the
// wall. On later walks a familiar face can prompt the first hello.
function recognise(p, s, dt, ctx, waved) {
  const d = distance(p, s)
  if (d > 17) p.familiar = false
  p.reply = max(0, p.reply - dt)
  if (d > 11 || ctx.roof || s.sunUpper || s.target || p.action === 'feed' && p.pause < 3.2 ||
      p.action === 'door' || p.route[p.path].stop === 'cross' || p.action === 'home') return false
  const angle = turn(aim(p, s) - p.yaw)
  const seen = abs(angle) < 1.55 && cos(aim(s, p) - s.yaw) > .76 && ctx.clear(p.x, p.z, s.x, s.z)
  if (seen && waved) ctx.bag.greet(p.id)
  if (seen && !p.reply && (waved || !p.familiar && d < 7 && ctx.bag.greeted(p.id))) {
    p.reply = 2.6
    p.familiar = true
  }
  return p.reply > 0
}

// A sharper sound can interrupt a glance, but a string of firecrackers
// gets one flinch. Keep the source fixed even after the object moves on.
const priority = { wave: 1, paper: 2, bell: 2, whistle: 2, impact: 3, blast: 4 }
function listen(p, ctx, dt) {
  let r = p.reaction
  const event = ctx.notice?.(p)
  if (event && p.action !== 'door' && p.action !== 'home' && p.route[p.path].stop !== 'cross' && !inSunShop(p.x, p.z) &&
      (!r || priority[event.kind] > priority[r.kind])) {
    const { kind, x, y, z, radius } = event
    // Local waves use recognise(), including its persistent introductions.
    if (kind !== 'wave' || typeof event.by === 'number' && !p.reply && abs(turn(aim(p, event) - p.yaw)) < 1.55) {
      const close = 1 - smoothstep(hypot(x - p.x, (p.y ?? y) - y, z - p.z), 0, radius)
      const force = kind === 'blast' ? .28 + .72 * close : kind === 'impact' ? .12 + .4 * close : 0
      const span = kind === 'wave' ? 2.2 : kind === 'blast' ? 1.8 : kind === 'paper' ? .87 : 1.25
      r = p.reaction = { kind, x, y, z, age: 0, force, span }
    }
  }
  if (!r) return
  r.age += dt
  const active = r.age < r.span
  const brace = r.force * smoothstep(r.age, 0, .16) * (1 - smoothstep(r.age, .18 + .24 * r.force, .56 + .41 * r.force))
  p.flinch = max(brace, damp(p.flinch, 0, 7, dt))
  p.attention = damp(p.attention, active ? 1 : 0, 9, dt)
  if (r.age > r.span + 1) {
    p.reaction = null
    p.flinch = p.attention = 0
  }
  if (active) return r
}

export function shopErrands(reduced = false) {
  const people = []
  let period, waving = false, conversation, dish
  function clear(s) {
    people.length = 0
    period = conversation = null
    s.sunPassing = false
    if (dish) dish.gone = true
    dish = null
  }
  function step(s, dt, ctx) {
    const near = s.mode === 'walk' && ctx.outside !== false && distance(s, entrance) < 82
    // Moving the clock forward starts a new visit, even if we are still
    // on the same step. A passing shower just shortens the current one.
    if (!near || s.timeOfDay !== period || reduced && s.weather === 'thunderstorm') {
      if (period) clear(s)
      if (!near) return
    }
    const wet = raining(s.weather)
    const duration = wet ? 2.8 : ctx.day === 0 || ctx.day === 6 ? 23 : 15
    if (!period) {
      if (s.weather === 'thunderstorm' || s.timeOfDay === 'night') return
      period = s.timeOfDay
      if (period === 'morning') people.push(shopper('vera'))
      else people.push(shopper('tamara'), shopper('pavel'))
      if (reduced) {
        for (const p of people) {
          Object.assign(p, point(...(p.id === 'vera' ? birch : p.id === 'tamara' ? talk : wait)))
          p.yaw = aim(p, p.id === 'vera' ? food : point(...(p.id === 'tamara' ? wait : talk)))
          p.action = 'stand'
          p.loaded = p.id === 'tamara'
        }
      } else if (ctx.elapsed > .5) {
        const t = ctx.elapsed
        for (const p of people) {
          join(p, t, duration, wet ? 0 : ctx.led ? 4 : 12)
          if (p.action === 'home' && p.pause >= 1.4) {
            p.inside = true
            ctx.arrive?.(p, s)
          }
        }
        if (people.length === 2 && t >= 18 && t < 18 + duration) conversation = { age: t - 18, duration }
      }
    }
    if (people.every(p => p.inside)) return
    const waved = !!s.wave && !s.wave.five && !waving
    waving = !!s.wave
    if (dish) {
      dish.age += dt
      if (dish.age > 35 || wet || ctx.led) dish.gone = true
    }
    if (people.length === 2 && people.every(p => p.action === 'chat')) {
      conversation ??= { age: 0, duration }
      const before = conversation.age
      const t = conversation.age += dt
      if (!wet && t < 17 && (!before || Math.floor(t / 6) !== Math.floor(before / 6)))
        ctx.ambience.chat({ x: (people[0].x + people[1].x) / 2, z: (people[0].z + people[1].z) / 2 }, Math.floor(t / 6))
      if (t > conversation.duration || wet && t > 3) for (const p of people) next(p)
    }
    s.sunPassing = false
    for (const p of people) {
      if (p.inside) continue
      if (p.action === 'home' && p.pause >= 1.4) {
        p.inside = true
        ctx.arrive?.(p, s, ctx.ambience)
        continue
      }
      p.time += dt
      p.winter = s.season === 3 || s.weather === 'snow'
      const hello = recognise(p, s, dt, ctx, waved)
      const action = p.action
      const reaction = !reduced && listen(p, ctx, dt)
      const startled = reaction && reaction.force > .23 && reaction.age < .14 + reaction.force * .95
      let face, glance
      // A fright can delay the offer. Once Vera has reached down, let
      // the motion finish so the morsel always leaves her open palm.
      if (action && !(action === 'feed' && p.pause < .6 && startled)) p.pause += dt
      if (action === 'door') {
        const outside = !inSunShop(p.x, p.z)
        // Don't override a walker's door choice or start swinging it into
        // somebody. They can still open it and go through ahead of us.
        if (s.sunOpen || distance(s, entrance) > 2.8 || s.sunUpper || ctx.roof) {
          if (!s.sunSwing && !s.sunOpen) s.sunOut = !outside
          s.sunPassing = true
          if (s.sunSwing >= .96) next(p)
        }
      } else if (action === 'cross') next(p)
      else if (action === 'buy') {
        face = point(4.96, -6.25)
        if (p.pause > (p.id === 'tamara' ? 2 : 6)) p.loaded = true
        if (p.pause > (p.id === 'tamara' ? 4 : 9)) next(p)
      } else if (action === 'feed') {
        face = food
        // Only the walk leader directs Ryzhik. On a guest's own rounds
        // Vera looks for him by the birch without dropping a second meal.
        p.feed = wet || ctx.led ? 0 : envelope(p.pause - .6, 2.4, .87)
        if (!dish && p.feed > .97) {
          dish = { ...food, for: 'Ryzhik', age: 0 }
          ctx.ambience.forage('rustle', p, .48)
        }
        if (p.pause > (ctx.led ? 4 : 12) || wet) next(p)
      } else if (action === 'chat') {
        const other = people.find(q => q !== p)
        face = other
        if (conversation) {
          const speaking = (conversation.age + (p.id === 'tamara' ? 1.6 : 0)) % 3.2
          p.talk = envelope(speaking, 1.52, .35)
        }
      } else if (!action) {
        if (p.route[p.path].stop === 'cross') s.sunPassing = true
        walking(p, s, dt, ctx, startled && p.route[p.path].stop !== 'cross')
      }
      if (hello) {
        glance = s
        if (action) face = s
      }
      let wave = envelope(p.reply - .25, 2, .38)
      let pitch = face === food ? .57 : 0
      if (reaction && (reaction.force || !hello)) {
        glance = reaction
        if (action === 'chat' || action === 'feed' && p.pause > 3.2) face = reaction
        if (reaction.kind === 'wave' && !(action === 'feed' && p.pause < 3.2)) {
          wave = envelope(reaction.age, reaction.span, .42)
        }
        pitch = reaction.kind === 'wave' || reaction.kind === 'whistle' ? 0 :
          clamp(atan2((p.y ?? reaction.y) + 1.52 - reaction.y, distance(p, reaction)), -.51, .68)
      }
      p.wave = max(wave, damp(p.wave, 0, 14, dt))
      if (action !== 'chat' || hello) p.talk = damp(p.talk, 0, 10, dt)
      else p.talk *= 1 - p.attention
      if (face) p.yaw += clamp(turn(aim(p, face) - p.yaw), -2.9 * dt, 2.9 * dt)
      const look = glance ?? face
      p.look = damp(p.look, look ? clamp(turn(aim(p, look) - p.yaw), -.77, .77) : 0, 7, dt)
      p.pitch = damp(p.pitch, pitch, reaction ? 8 : 5, dt)
      const floor = soles(p, ctx)
      p.y = p.y == null ? floor : damp(p.y, floor, 12, dt)
      if (p.foot <= 0) {
        p.foot += (.75 + .47 * p.speed) / 2
        if (distance(p, s) < 14) {
          const surface = inSunShop(p.x, p.z) ? 'tile' : p.winter ? 'snow' : distance(p, entrance) < 3 ? 'concrete' : 'gravel'
          ctx.ambience.nearby({ surface, pace: p.speed }, p, ctx.surface(s.x, s.z) + (s.jump || 0), ctx.roof)
        }
      }
    }
  }
  return { people, step, get dish() { return dish } }
}
