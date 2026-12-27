// Butterflies and bees around the walker. They go from flower to flower, and
// nobody has to be afraid of the bees: they only care about the flowers.
import { abroad, bees, butterflies, pick } from './insectPlan.js'
import { eyeHeight } from './walk.js'
import { trackPace } from './walkerPace.js'
import { stirPerches } from './disturbance.js'

const { PI, sin, cos, min, max, hypot, atan2, exp, abs, sign } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const smooth = t => t * t * (3 - 2 * t)

// How far around someone they are kept, and how far away new ones turn up.
export const range = {
  butterflies: { keep: 21, from: 12, to: 17, hop: 7 },
  bees: { keep: 12, from: 7, to: 10, hop: 3.2 },
}
const closed = 1.44, open = .12

export function insects({ heads, ground, clear = () => true, breeze = { value: 0 }, reduced = false, random = Math.random }) {
  let list = [], near = [], looked = null, counted = null, landings = 0, plucked = () => 0, time = 0, close = false, met = null
  const last = new Map(), spot = { x: 0, y: 0, z: 0 }
  const between = (a, b) => a + (b - a) * random()
  const gone = h => h.plant && plucked(h.plant) >> h.k & 1
  const busy = (h, me) => gone(h) || list.some(b => b !== me && b.goal === h)

  // Out of the way of whoever is looking, or too far off to notice.
  function unseen(kind, x, z, s) {
    const d = hypot(x - s.x, z - s.z)
    return d > range[kind].from || (d > 4 && (sin(s.yaw) * (s.x - x) + cos(s.yaw) * (s.z - z)) / d < .1)
  }
  function add(kind, s, first) {
    const { to } = range[kind], sort = pick(kind, s, random())
    if (!sort) return
    for (let i = 0; i < 24; i++) {
      const h = near[Math.floor(random() * near.length)], d = hypot(h.x - s.x, h.z - s.z)
      if (d > to || (first ? d < 2.5 : !unseen(kind, h.x, h.z, s)) || busy(h)) continue
      const b = { kind, sort, goal: h, size: between(.92, 1.08), tone: between(.9, 1.08), seed: 100 * random(),
        x: 0, y: 0, z: 0, yaw: 2 * PI * random(), pitch: 0, roll: 0, flap: 0, visits: 0 }
      sit(b, s)
      b.rest *= random()
      Object.assign(b, heads.place(h, breeze.value, s, spot))
      list.push(b)
      return b
    }
  }
  function sit(b) {
    b.mode = 'sit'
    b.age = 0
    b.visits++
    b.pitch = 0
    b.roll = 0
    b.rest = b.kind === 'bees' ? between(1.2, 4.5) : between(4, 13)
    if (reduced) b.rest = Infinity
  }
  function fly(b, goal, s, hurry = 1) {
    const to = heads.place(goal, breeze.value, s, spot), d = hypot(to.x - b.x, to.y - b.y, to.z - b.z)
    const bee = b.kind === 'bees'
    // Clear the ground and the grass on the way.
    let rise = bee ? .1 + .1 * d : .3 + .15 * d * between(.6, 1.4)
    for (const f of [.25, .5, .75]) {
      const y = ground(b.x + (to.x - b.x) * f, b.z + (to.z - b.z) * f) + (bee ? .3 : .5)
      rise = max(rise, (y - b.y - (to.y - b.y) * f) / sin(PI * f) ** .6)
    }
    Object.assign(b, { mode: 'fly', goal, age: 0, from: [b.x, b.y, b.z], rise, d, time: (bee ? .7 + d / between(1.5, 2.4) : .5 + d / between(1.1, 1.9)) / hurry, phase: 6 * random() })
  }
  const steep = (b, h) => abs(h.y - b.y) > 1.2 + .5 * hypot(h.x - b.x, h.z - b.z)
  // The next flower, away from anybody who came too near.
  function next(b, s, scare) {
    const { hop } = range[b.kind], reach = scare ? hop * 1.6 : hop, choice = near.filter(h => {
      const d = hypot(h.x - b.x, h.z - b.z)
      return d > (scare ? 2.5 : b.kind === 'bees' ? .12 : .8) && d < reach
    })
    for (let i = 0; i < 14 && choice.length; i++) {
      const h = choice[Math.floor(random() * choice.length)]
      if (busy(h, b) || steep(b, h) || !clear(b.x, b.z, h.x, h.z)) continue
      if (scare && ((h.x - b.x) * (b.x - scare.x) + (h.z - b.z) * (b.z - scare.z) < 0 || hypot(h.x - scare.x, h.z - scare.z) < 2.2)) continue
      return h
    }
  }
  function leave(b, scare) {
    const a = scare ? atan2(b.x - scare.x, b.z - scare.z) + between(-.6, .6) : 2 * PI * random()
    Object.assign(b, { mode: 'leave', goal: null, age: 0, phase: 6 * random(), from: [b.x, b.y, b.z], course: a })
  }

  const travel = {
    fly(b, s) {
      const u = min(1, b.age / b.time), bee = b.kind === 'bees', t = b.age, p = b.phase
      const e = bee ? smooth(min(1, u / .86)) : .45 * u + .55 * smooth(u), over = sin(PI * u) ** .6
      const to = heads.place(b.goal, breeze.value, s, spot), [x, y, z] = b.from, dx = to.x - x, dz = to.z - z, d = hypot(dx, dz) || 1
      const wide = min(1, d / 1.6) * over
      const side = bee ? .05 * sin(9 * t + p) * over + .1 * wide * sin(3.1 * t + p) : wide * (.24 * sin(4.7 * t + p) + .14 * sin(8.3 * t + 2 * p))
      // A bee stops above the flower for a moment before it settles.
      const lift = bee ? b.rise * over + .05 * (1 - smooth(max(0, (u - .86) / .14))) * min(1, u * 5) + .012 * sin(13 * t) * over
        : b.rise * over + over * (.09 * sin(6.1 * t + p) + .05 * sin(10.7 * t))
      return [x + dx * e - dz / d * side, y + (to.y - y) * e + lift, z + dz * e + dx / d * side, u === 1]
    },
    leave(b) {
      const t = b.age, bee = b.kind === 'bees', far = (bee ? 2.6 : 1.7) * (t - .5 * (1 - exp(-2 * t))), wave = bee ? .1 : .34, [x, y, z] = b.from
      const side = wave * (sin(4.7 * t + b.phase) - sin(b.phase)) * min(1, t)
      return [x + sin(b.course) * far + cos(b.course) * side, y + .8 * far ** .8 + (bee ? 0 : .1 * sin(6 * t) * min(1, t)), z + cos(b.course) * far - sin(b.course) * side, far > 22]
    },
  }

  function live(b, s, people, dt) {
    b.age += dt
    const bee = b.kind === 'bees', away = hypot(b.x - s.x, b.z - s.z)
    if (b.mode === 'sit') {
      heads.place(b.goal, breeze.value, s, spot)
      if (bee) {
        // It walks about on the flower while it drinks.
        const a = b.seed + .9 * sin(.8 * b.age + b.seed)
        b.x = spot.x + .006 * cos(2.3 * a)
        b.y = spot.y
        b.z = spot.z + .006 * sin(2.3 * a)
        b.yaw += dt * .9 * sin(1.7 * b.age + b.seed)
        b.flap = 0
      } else {
        Object.assign(b, spot)
        const pump = .5 + .5 * sin(1.1 * b.age + b.seed) * min(1, b.age)
        const rest = b.sort.basks ? open + (b.goal.kind === 'ground' ? .25 : .9) * pump ** 3 : closed - .5 * max(0, pump - .8)
        b.flap = damp(b.flap, rest, 5, dt)
      }
      const scare = b.alarm || !bee && people.find(p => {
        const reach = p.pace > 5 ? 2.4 * p.stepReach : p.pace > .35 ? p.crouch > .3 ? .55 : 1.3 * p.stepReach : .4
        return hypot(p.x - b.x, p.z - b.z, (p.y - b.y) / 2) < reach
      })
      b.alarm = null
      if (scare || gone(b.goal) || b.age > b.rest) {
        const h = !scare && bee && b.visits > 9 + b.seed % 8 ? null : next(b, s, scare)
        if (h) fly(b, h, s, scare ? 1.5 : 1)
        else if (scare || gone(b.goal) || bee) leave(b, scare)
        else b.rest += 4
      }
      return away < 6 && !bee
    }
    let [x, y, z, there] = travel[b.mode](b, s)
    // Round a face, not into it.
    const eye = people[0].y + eyeHeight(s), rx = x - s.x, ry = y - eye, rz = z - s.z, d = hypot(rx, ry, rz)
    if (d < .55) {
      const push = (.55 - d) / max(.05, d)
      x += rx * push
      y += ry * push
      z += rz * push
    }
    const vx = x - b.x, vz = z - b.z, run = hypot(vx, vz) / max(dt, .001)
    const turn = run > .15 ? wrap(atan2(vx, vz) - b.yaw) : 0
    b.yaw = wrap(b.yaw + turn * (1 - exp(-(bee ? 12 : 7) * dt)))
    b.roll = damp(b.roll, -.5 * sign(turn) * min(1, abs(turn)), 5, dt)
    b.pitch = damp(b.pitch, bee ? .12 : .35, 4, dt)
    b.x = x
    b.y = y
    b.z = z
    if (bee) b.flap = between(-.35, 1.1)
    else {
      // Short glides between the beats, longer in the big ones.
      const beat = 58 - 260 * b.sort.span, glide = b.sort.basks && sin(1.9 * time + b.seed) > (b.sort.span > .05 ? .45 : .8)
      b.beat = (b.beat ?? 0) + beat * dt
      b.flap = glide ? damp(b.flap, .3, 12, dt) : .42 + .88 * sin(b.beat)
    }
    if (there) {
      if (b.mode === 'leave') b.gone = true
      else sit(b)
    }
    return true
  }

  function step(s, dt, others = [], play) {
    if (s.mode !== 'walk' || s.target) return false
    time += dt
    plucked = play?.taken ?? (() => 0)
    const weather = `${s.season} ${s.weather} ${s.timeOfDay}`
    const jumped = !looked || hypot(looked.x - s.x, looked.z - s.z) > 40, turned = weather !== met
    if (jumped || turned || hypot(looked.x - s.x, looked.z - s.z) > 4) {
      looked = { x: s.x, z: s.z }
      near = abroad(s, 1000).butterflies + abroad(s, 1000).bees ? heads.around(s.x, s.z, range.butterflies.to + 5, s.season) : []
      counted = null
    }
    const before = list.length, fresh = jumped || turned
    met = weather
    if (fresh) list = []
    const count = kind => list.reduce((n, b) => n + (b.kind === kind), 0)
    list = list.filter(b => !b.gone && hypot(b.x - s.x, b.z - s.z) < range[b.kind].keep)
    // Those on their way out make room for others.
    // There can be thousands of flowers, so count them again only after a step.
    if (!counted || hypot(counted.x - s.x, counted.z - s.z) > .5) {
      counted = { x: s.x, z: s.z }
      landings = 0
      for (const h of near) if (h.kind !== 'ground' && hypot(h.x - s.x, h.z - s.z) < range.bees.to) landings++
    }
    const places = { butterflies: near.length, bees: landings }
    for (const kind of ['butterflies', 'bees']) {
      const want = abroad(s, places[kind])[kind]
      for (let n = count(kind); n < want && (fresh || random() < dt * 1.5); n++) if (!add(kind, s, fresh)) break
    }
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
      if (hypot(b.x - s.x, b.z - s.z) < 7) close = true
    }
    return moving
  }
  return {
    step,
    disturb: event => stirPerches(list, event),
    get list() { return list },
    // Something is on the wing nearby, so every frame counts.
    get close() { return close },
    status(s) {
      const kinds = {}
      for (const b of list) kinds[b.sort.id] = (kinds[b.sort.id] ?? 0) + 1
      const b = [...list].sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))
      const tell = kind => b.filter(b => b.kind === kind).slice(0, 3).map(b => ({ id: b.sort.id, mode: b.mode, on: b.goal?.kind, x: b.x, y: b.y, z: b.z }))
      return { places: near.length, kinds, butterflies: tell('butterflies'), bees: tell('bees') }
    },
  }
}
