// The birds around the walker: they feed, swim, watch out and fly up when somebody comes too
// close. Whoever stands still with bread in the hand soon has company, and pigeons come from
// all around for a handful of sunflower seeds.
import { beggars, birds, block, catches, crew, crumbs, groundFlock, homeSquares, inWedge, isAbout, pigeonSpots, wedge } from './birdPlan.js'
import { calmAfter, dice, lieFor, lingers, middle, mostGuests, mostSeeds, near, newcomers, notices, oneMeal, seedId, seedsOf, skyway } from './feedPlan.js'
import { trackPace } from './walkerPace.js'
import { inRange } from './disturbance.js'
import { raining } from './conditions.js'
import { building, nestSite } from './birdNests.js'
import { lowBank, scramble } from './ducklings.js'
import { animalFloor } from './snowDepth.js'

const { PI, atan2, cos, exp, floor, hypot, max, min, sin } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const ease = t => t * t * (3 - 2 * t)
// Where a flock turns up and where it is forgotten.
export const sight = { ground: 75, water: 130, air: 260 }
const rest = 75

// `where` names the ground, `water` the level of open water, `crown` finds a tree to
// hide in and `clear` whether the way there is free of houses.
export function flocks({ ponds = [], puddles, soaring = [], roofs = [], ledges = [], beside = [], spots = pigeonSpots, cranes, trees, where, water, ground, snowDepth, crown = () => null, clear = () => true, reduced = false, random = Math.random }) {
  const live = new Map(), gone = new Map(), last = new Map(), place = (x, z, kind) => open(x, z) && where(x, z, kind)
  // Seeds on the ground, and the meals they belong to.
  let grain = [], meals = [], served = 0, wetUntil = 0, nest
  let list = [], time = 0, close = false, setting, asked, scraps = [], shed = 0, calls = [], company = 0, mirrored = false, over, open = () => true, drawn = () => undefined
  const between = (a, b) => a + (b - a) * random()

  // Paving lies a little above the soil, and small feet would vanish in it.
  function stand(x, z) {
    const y = ground(x, z)
    return drawn(x, y, z) ?? y
  }
  // Only the bare ground can be cached. Even a resting bird follows a thaw
  // or the taper of the snow mesh as the walker comes closer.
  let eye
  function plant(b, hop = 0, base = stand(b.x, b.z)) {
    b.base = base
    b.floor = animalFloor(snowDepth, eye, b.x, b.z, base, b.kind)
    b.y = b.floor + hop
  }
  function touchdown(x, z) {
    const base = stand(x, z)
    return { x, y: base, z, base }
  }
  // Whoever has an eye on them learns that they are not there any more.
  function forget(f) {
    for (const b of f.members) b.gone = true
  }

  function bird(kind, flock, x, z, y) {
    const b = { kind, flock, x, y, z, yaw: 2 * PI * random(), pitch: 0, roll: 0, head: 0, flap: 0, open: 0, legs: birds[kind].on === 'ground' ? 1 : 0, speed: 0,
      size: between(.94, 1.06) * (kind === 'duckling' ? .8 + .3 * flock.seed : 1), tone: between(.9, 1.08), seed: 100 * random(), mode: 'stand', age: 0, wait: between(0, 3) }
    b.glance = 0
    b.nextPreen = time + 1 + b.seed % 11
    if (birds[kind].on === 'water') b.mode = 'swim'
    flock.members.push(b)
    return b
  }
  const from = (f, r) => {
    const a = 2 * PI * random(), d = r * Math.sqrt(random())
    return [f.x + cos(a) * d, f.z + sin(a) * d]
  }
  function settle(plan, s) {
    const flock = { ...plan, members: [], alarm: 0 }
    if (plan.ledge) {
      for (const { x, y, z } of plan.ledge) Object.assign(bird(plan.kind, flock, x, z, y), {
        mode: 'perch', yaw: plan.out + between(-1.1, 1.1), peck: -1, look: between(-.8, .8),
      })
    } else if (plan.level !== undefined && !plan.air) {
      crew(plan, s.season).forEach((kind, i) => {
        const [x, z] = i ? from(flock, kind === 'duckling' ? 1.2 : 3) : [flock.x, flock.z], spot = water(x, z) ? [x, z] : [flock.x, flock.z]
        bird(kind, flock, ...spot, plan.level).order = i
      })
      flock.goal = { x: flock.x, z: flock.z }
      if (!reduced && flock.members[1]?.kind === 'duckling') flock.bank = lowBank(plan, s, water, stand, clear)
    } else if (plan.air) {
      for (let i = 0; i < plan.count; i++) Object.assign(bird(plan.kind, flock, plan.x, plan.z, 0), { mode: 'circle', open: 1, legs: 0, order: i, phase: 2 * PI * random(), turn: random() < .5 ? -1 : 1 })
    } else for (let i = 0; i < plan.count; i++) for (let go = 0; go < 6; go++) {
      const [x, z] = from(flock, .6 + .55 * plan.count + (plan.kind === 'crow' ? 5 : plan.kind === 'crane' ? 4 : 0))
      // Pigeons do not mind somebody in their midst.
      if (!place(x, z, plan.kind) || plan.kind === 'pigeon' && near(s, { x, z }, 2.2)) continue
      const b = bird(plan.kind, flock, x, z, stand(x, z))
      b.base = b.y
      b.order = i
      break
    }
    live.set(plan.id, flock)
    return flock
  }
  // Behind the walker's back or too far off to notice, so that nothing appears out of thin air.
  function hidden(p, s, least) {
    const d = hypot(p.x - s.x, p.z - s.z)
    return d > least || d > 16 && (sin(s.yaw) * (s.x - p.x) + cos(s.yaw) * (s.z - p.z)) / d < .15
  }
  function gather(s, fresh) {
    const plans = []
    for (const [a, b] of homeSquares(s, block, sight.ground)) {
      const id = `${a}.${b}`
      if (live.has(id) || time < (gone.get(id) ?? 0)) continue
      const plan = groundFlock(a, b, s, place)
      if (plan && !(plan.kind === 'pigeon' && spots.some(p => near(p, plan, 34)))) plans.push([plan, sight.ground, 42])
    }
    for (const p of beside) {
      if (live.has(p.id) || hypot(p.x - s.x, p.z - s.z) > sight.ground) continue
      const kind = p.kinds.find(k => isAbout(k, s)), spot = kind && p.sides.find(([x, z]) => place(x, z, kind))
      if (spot) plans.push([{ ...p, kind, x: spot[0], z: spot[1] }, sight.ground, 42])
    }
    if (isAbout('pigeon', s)) for (const p of spots) {
      if (!live.has(p.id) && near(p, s, sight.ground) && place(p.x, p.z, 'pigeon')) plans.push([p, sight.ground, 42])
    }
    if (isAbout('pigeon', s)) for (const p of ledges) plans.push([p, sight.ground, 42])
    for (const p of ponds) if (isAbout(p.swans ? 'swan' : 'duck', s)) plans.push([p, sight.water, 60])
    for (const p of soaring) if (isAbout('gull', s)) plans.push([{ ...p, kind: 'gull', air: true }, sight.air, 0])
    for (const p of roofs) if (isAbout('swift', s)) plans.push([{ ...p, kind: 'swift', air: true }, sight.air, 0])
    if (cranes && isAbout('crane', s)) plans.push([cranes, 210, 110])
    for (const [plan, far, least] of plans) {
      if (live.has(plan.id) || time < (gone.get(plan.id) ?? 0)) continue
      const d = hypot(plan.x - s.x, plan.z - s.z)
      if (d < far && (fresh ? plan.ledge || d > (plan.air || plan.kind === 'pigeon' ? 0 : birds[plan.kind ?? 'duck'].shy + 3) : hidden(plan, s, least))) settle(plan, s)
    }
    if (puddles && !reduced && time < wetUntil && isAbout('sparrow', s)) visitPools(s)
    revisit(s)
    if (nest && !near(s, nest, 65)) {
      live.delete('nest')
      nest = null
    }
    if (trees && !reduced && !nest && s.season === 0 && isAbout('magpie', s) && !raining(s.weather) && s.weather !== 'snow') {
      nest = nestSite(s, trees, place, stand, clear)
      if (nest) {
        const { x, y, z, yaw, seed } = nest, f = { id: 'nest', nest, x, z, seed, kind: 'magpie', members: [] }
        const b = bird(f.kind, f, x + .19 * sin(yaw), z + .19 * cos(yaw), y)
        b.yaw = yaw + PI
        live.set(f.id, f)
      }
    }
  }

  // After a shower a few sparrows come down to drink. Sit on alternating
  // sides of the hollow, close enough for the bill to reach the water.
  function visitPools(s) {
    const id = 'puddle'
    if (live.has(id) || gone.get(id) > time) return
    const distance = p => hypot(p.x - s.x, p.z - s.z)
    const nearby = puddles.sites.filter(p => distance(p) > 4 && distance(p) < 50).sort((a, b) => distance(a) - distance(b))
    for (const p of nearby) {
      const { x, z, long, wide, dx, dz } = p, way = skyway([x, z], clear, random)
      if (!way) continue
      const spots = []
      for (const [u, v] of [[-.42, .4], [0, -.5], [.42, .4]]) {
        const a = x + dx * u * long - dz * v * wide, b = z + dz * u * long + dx * v * wide, y = p.level(a, b)
        if (open(a, b) && Math.abs(y - stand(a, b)) < .28 && spots.every(o => hypot(o.x - a, o.z - b) > .2)) spots.push({ x: a, z: b, y })
      }
      if (spots.length < 2) continue
      const f = { id, kind: 'sparrow', x, z, pool: p, way, members: [], seed: random(), until: time + between(20, 29) }
      for (const spot of spots) {
        const b = bird(f.kind, f, way.x + between(-2, 2), way.z + between(-2, 2), p.y + way.up + between(-1, 1))
        depart(b, spot, between(.92, 1.15), 2.5)
        b.yaw = atan2(spot.x - b.x, spot.z - b.z)
        b.open = 1
      }
      live.set(id, f)
      return
    }
  }
  function drink(b, f, dt) {
    b.yaw = wrap(b.yaw + wrap(atan2(f.x - b.x, f.z - b.z) - b.yaw) * (1 - exp(-8 * dt)))
    const t = (b.age - .55 - b.seed % 1.1) % (2.1 + b.seed % 2)
    const down = ease(max(0, min(1, t * 4, (.64 - t) * 4))), swallow = max(0, 1 - Math.abs(t - .9) * 4)
    b.lean = -.73 * down
    b.bow = .32 * down - .44 * swallow
    b.glance = (1 - down) * .48 * sin(3.2 * b.age + b.seed)
    if (t >= .25 && t - dt < .25) puddles.ripple({ x: b.x + .07 * sin(b.yaw), y: b.y, z: b.z + .07 * cos(b.yaw) }, .32)
  }

  // ----- On the wing -----
  function depart(b, to, hurry = 1, over) {
    const d = hypot(to.x - b.x, to.z - b.z), { pace } = birds[b.kind]
    let rise = over ?? 1.2 + .13 * d
    for (const f of [.3, .5, .7]) rise = max(rise, ground(b.x + (to.x - b.x) * f, b.z + (to.z - b.z) * f) + 2 - b.y - (to.y - b.y) * f)
    // In a curve, unless a house is in it.
    let turn = between(-.16, .16)
    const x = (b.x + to.x) / 2 + (to.z - b.z) * turn, z = (b.z + to.z) / 2 - (to.x - b.x) * turn
    if (!clear(b.x, b.z, x, z) || !clear(x, z, to.x, to.z)) turn = 0
    Object.assign(b, { mode: 'fly', age: 0, preen: null, squabble: null, lean: 0, bow: 0, stepping: 0, from: [b.x, b.y, b.z], to, rise: to.hide ? rise * .35 : rise, bend: turn * d, time: .55 + d / (pace * hurry), stay: 0 })
  }
  // A single bird can raise the alarm. Take off on the next step, when the
  // wing sounds are collected. Swans and mothers with young swim away together.
  function disturb(event) {
    for (const f of live.values()) {
      if (f.air || f.fled || !f.members.some(b => b.mode !== 'fly' && inRange(b, event))) continue
      f.alarm = event
      f.quiet = time + (event.kind === 'blast' ? 4 : 2)
    }
  }
  // Another patch of the same ground, away from whoever came. Or into a tree and out of sight.
  function flee(f, p) {
    if (f.fled) return
    f.fled = true
    if (f.pool) f.pool = f.way = null
    if (f.nest) {
      f.nest.carrier = null
      f.nest = null
    }
    // One launches from the eaves and the others peel off after it, taking
    // the same heading out over the street with a little room between wings.
    if (f.ledge) {
      f.members.forEach((b, i) => {
        const a = f.out + .42 * (f.seed - .5) + .055 * (i - 2), far = between(116, 126)
        b.alarm = i * .11 + between(0, .08)
        b.escape = { x: b.x + far * sin(a), y: b.y + between(21, 28), z: b.z + far * cos(a), hide: true }
      })
      calls.push({ kind: f.kind, x: f.x, z: f.z, wings: true, count: f.members.length })
      return
    }
    f.scares = (f.scares ?? 0) + 1
    // Friends see them come down in the same place.
    const same = dice(floor(1e6 * f.seed) + 7919 * f.scares), chance = (a, b) => a + (b - a) * same(), { meal } = f
    if (meal) {
      f.meal = null
      f.wary = time + chance(...calmAfter)
      for (const o of [...live.values()]) if (o.meal === meal) {
        // Those still on the way take another turn over the roofs.
        if (o.due?.length) o.due = o.due.map(at => at + 9)
        if (o.members.length) flee(o, p)
      }
    }
    const water_ = birds[f.members[0].kind].on === 'water', far = f.kind === 'crane' ? 150 : water_ ? 45 : f.kind === 'pigeon' || f.kind === 'sparrow' ? 14 : 28
    let goal = null
    for (let i = 0; i < 18 && !goal && !f.storm; i++) {
      const wide = i < 12 ? 1.1 : 2.2, a = atan2(f.x - p.x, f.z - p.z) + chance(-wide, wide), d = far * chance(.8, 1.5), x = f.x + sin(a) * d, z = f.z + cos(a) * d
      if (water_ ? water(x, z)?.level === f.level && water(x + 3, z) && water(x - 3, z) && water(x, z + 3) && water(x, z - 3) : place(x, z, f.kind) && clear(f.x, f.z, x, z)) goal = { x, z }
    }
    let tree = !water_ && !f.air && (f.storm || f.kind !== 'pigeon') && f.kind !== 'crane' && (!goal || random() < .45) ? crown(f.x, f.z, 45) : null
    // Nobody flies through a house on the way.
    if (tree && !f.members.every(b => clear(b.x, b.z, tree.x, tree.z))) tree = null
    f.members.forEach((b, i) => {
      b.alarm = between(0, .14) + .05 * min(i, 8)
      b.aim = b.bite = b.squabble = null
      if (tree) b.escape = { x: tree.x + between(-.6, .6), y: tree.y + between(-1, 1), z: tree.z + between(-.6, .6), hide: true }
      else if (goal) {
        const spread = 1 + .5 * f.members.length
        let x = goal.x + between(-spread, spread), z = goal.z + between(-spread, spread)
        if (water_ ? !water(x, z) : !place(x, z, f.kind) || !clear(b.x, b.z, x, z)) [x, z] = [goal.x, goal.z]
        b.escape = water_ ? { x, z, y: f.level } : touchdown(x, z)
      } else {
        // By the time there are more houses it is above them.
        let a, tries = 0
        do a = atan2(f.x - p.x, f.z - p.z) + between(-.5, .5) * (1 + .4 * tries)
        while (!clear(b.x, b.z, b.x + sin(a) * 50, b.z + cos(a) * 50) && tries++ < 12)
        b.escape = { x: b.x + sin(a) * 120, y: b.y + 34, z: b.z + cos(a) * 120, hide: true }
      }
    })
    calls.push({ kind: water_ ? 'duck' : f.kind, x: f.x, z: f.z, wings: true, count: f.members.length })
    if (goal && !tree) Object.assign(f, goal, { goal })
  }
  function flying(b, dt) {
    const u = min(1, b.age / b.time), e = .22 * u + .78 * ease(u), [x, y, z] = b.from, { to } = b, dx = to.x - x, dz = to.z - z, d = hypot(dx, dz) || 1
    const side = b.bend * sin(PI * e), X = x + dx * e + dz / d * side, Z = z + dz * e - dx / d * side
    // Ease into the live surface on final approach. Water, canopy and
    // eaves have their own fixed heights and never get this correction.
    if (to.base !== undefined && u > .5) {
      const top = animalFloor(snowDepth, eye, to.x, to.z, to.base, b.kind)
      to.y = to.base + (top - to.base) * ease(2 * u - 1)
    }
    const Y = y + (to.y - y) * ease(u) + b.rise * sin(PI * min(1, u ** .8)) ** .8
    move(b, X, Y, Z, dt, 9)
    if (b.glance) b.glance = damp(b.glance, 0, 20, dt)
    b.open = min(1, b.open + dt * 9)
    b.floor = u < .5 ? b.from[1] : to.y
    b.legs = u < .1 || u > .88 && !to.hide ? birds[b.kind].on === 'ground' ? 1 : 0 : 0
    // The small contact shadow crosses the slope before the feet arrive.
    if (b.legs && u < 1 && snowDepth && eye.season === 3 && (u < .5 ? b.base : to.base) !== undefined)
      b.floor = animalFloor(snowDepth, eye, X, Z, stand(X, Z), b.kind)
    // It brakes with the body upright before it lands.
    if (u > .85 && !to.hide) b.pitch = damp(b.pitch, .6, 10, dt)
    beat(b, dt, u < .3 || u > .8 ? 1 : .8, b.kind === 'crow' || b.kind === 'gull' || b.kind === 'pigeon' ? .12 : b.kind === 'magpie' ? .3 : 0)
    if (u < 1) return
    if (to.hide) b.gone = true
    else Object.assign(b, { stride: null, mode: birds[b.kind].on === 'water' ? 'swim' : 'stand', age: 0, wait: between(.6, 3), open: 0, pitch: 0, roll: 0, y: to.y, base: to.base, speed: 0 })
  }
  function move(b, x, y, z, dt, quick) {
    const vx = x - b.x, vy = y - b.y, vz = z - b.z, flat = hypot(vx, vz)
    if (flat > .0005) {
      const turn = wrap(atan2(vx, vz) - b.yaw)
      b.yaw = wrap(b.yaw + turn * (1 - exp(-quick * dt)))
      b.roll = damp(b.roll, -max(-.8, min(.8, turn * 1.4)), 4, dt)
      b.pitch = damp(b.pitch, max(-.6, min(.7, atan2(vy, flat) * .7)), 5, dt)
    }
    b.speed = flat / max(dt, .001)
    b.x = x
    b.y = y
    b.z = z
  }
  // Small birds shut their wings between bursts, large ones hold them out and glide.
  function beat(b, dt, power, glide) {
    b.phase2 = (b.phase2 ?? b.seed) + dt * 2 * PI * birds[b.kind].beat * (.92 + .16 * ((b.seed * 7) % 1))
    const held = glide && sin(.9 * time + b.seed) > 1 - 2 * glide
    b.flap = held ? damp(b.flap, .12, 8, dt) : .08 + .85 * power * sin(b.phase2)
  }
  function circling(b, f, dt) {
    const gull = b.kind === 'gull', wide = gull ? 13 + 9 * f.seed + 3 * b.order : 24 + 16 * f.seed, pace = birds[b.kind].pace * (gull ? .62 : 1)
    b.phase += b.turn * dt * pace / wide
    const slow = time * .045 + 7 * f.seed, cx = f.x + 26 * sin(slow), cz = f.z + 26 * cos(1.3 * slow)
    const lift = gull ? 9 + 5 * f.seed + 1.7 * b.order + 1.6 * sin(.31 * time + b.seed) : 21 + 5 * sin(.4 * time + f.seed * 9) + 1.4 * sin(1.1 * time + b.seed)
    const late = gull ? 0 : b.order * .16, a = b.phase - b.turn * late, r = wide * (1 + (gull ? .2 : .42) * sin(2 * a + b.seed % 1))
    const base = f.base ??= gull ? f.level : ground(f.x, f.z)
    move(b, cx + cos(a) * r + (gull ? 0 : sin(b.seed) * 2), base + lift, cz + sin(a) * r + (gull ? 0 : cos(b.seed) * 2), dt, 8)
    b.open = 1
    beat(b, dt, gull ? .5 : .55, gull ? .62 : .5)
  }

  // On a quiet pause, turn back over one shoulder and draw the bill through
  // the feathers two or three times. A bird can look up between strokes.
  function preen(b, f, people, dt, quiet) {
    if (reduced) return 0
    if (b.preen || time >= b.nextPreen) {
      if (!quiet || f.meal || f.alarm || f.fled || people.some(p => near(p, b, birds[b.kind].shy * (p.pace > .35 ? 2 * p.stepReach : 1)))) {
        b.preen = null
        b.nextPreen = max(b.nextPreen, time + 1 + b.seed % 3)
      } else if (!b.preen) {
        const length = between(1.9, 2.8)
        b.preen = { start: time, length, side: random() < .5 ? 1 : -1 }
        b.nextPreen = time + between(16, 34)
        if (b.mode === 'stand') {
          b.wait = length + .2
          b.peck = undefined
        }
      }
    }
    let glance = quiet && b.peck < 0 ? b.look * (1 + .36 * sin(3.1 * time + b.seed)) : 0, bow = 0
    if (b.preen) {
      const { start, length, side } = b.preen, t = (time - start) / length
      if (t >= 1) b.preen = null
      else {
        const turn = ease(min(1, 4 * t, 4 * (1 - t))), stroke = 2 * PI * (time - start) * 1.65
        glance = side * turn * (2.54 - .15 * cos(stroke))
        bow = turn * (.28 + .19 * sin(stroke))
      }
    }
    b.glance = damp(b.glance, glance, 16, dt)
    if (Math.abs(b.glance) < .001) b.glance = 0
    return bow
  }

  // ----- On the water -----
  const afloat = (x, z, level) => water(x, z)?.level === level
  function swimming(b, f, s, people, dt) {
    const lead = f.members[0], bold = !f.alarm && beggars.has(b.kind), food = bold ? scrap(b, 9) : null
    let gx, gz, want = 0
    const wary = f.alarm ? b === lead && f.alarm : people.find(p => hypot(p.x - b.x, p.z - b.z) < (p.offer && bold ? 1.3 : birds[b.kind].shy * p.stepReach * (p.pace > 5 ? 1.5 : p.pace > .35 ? 1 : .55)))
    const host = bold && !wary && people.find(p => p.offer && p.still > 1.2 && hypot(p.x - b.x, p.z - b.z) < 34)
    if (b.climb) return scramble(b, f, f.alarm || wary || host, dt, time, stand)
    if (b === lead && f.bank && (wary || food || host || b.age > 52) && !f.members[1].climb) f.bank = null
    if (wary) {
      const a = atan2(b.x - wary.x, b.z - wary.z)
      gx = b.x + 4 * sin(a)
      gz = b.z + 4 * cos(a)
      want = .95
    } else if (food) {
      gx = food.x
      gz = food.z
      want = .8
    } else if (host) {
      // In front of whoever feeds them, where there is water. Otherwise as near as they are.
      const r = 3.3 + .45 * (b.order % 4), ahead = PI + host.yaw + .5 * sin(5 * b.seed) + .15 * sin(.23 * time + b.seed)
      const a = afloat(host.x + r * sin(ahead), host.z + r * cos(ahead), f.level) ? ahead : atan2(b.x - host.x, b.z - host.z) + .35 * sin(b.seed)
      gx = host.x + r * sin(a)
      gz = host.z + r * cos(a)
      want = hypot(gx - b.x, gz - b.z) > .5 ? .7 : 0
    } else if (f.bank && (b === lead || b.order === 1 && near(lead, f.bank, 1.7))) {
      const { x, z, dx, dz } = f.bank, mother = b === lead
      gx = x - (mother ? dx : 0)
      gz = z - (mother ? dz : 0)
      const d = hypot(gx - b.x, gz - b.z)
      want = d < .09 ? 0 : min(mother ? .59 : .84, d * 1.5)
      if (!mother && d < .1) {
        b.mode = 'climb'
        b.climb = { start: time, up: 0, x: b.x, z: b.z }
      }
    } else if (b !== lead && f.members.includes(lead)) {
      // The brood follows in a line, the others stay together loosely.
      const line = b.kind === 'duckling', behind = line ? .42 + .26 * b.order : 1.1 + .6 * b.order, off = line ? .1 * sin(1.3 * time + b.seed) : 1.1 * sin(b.seed + .1 * time)
      gx = lead.x - sin(lead.yaw) * behind + cos(lead.yaw) * off
      gz = lead.z - cos(lead.yaw) * behind - sin(lead.yaw) * off
      const d = hypot(gx - b.x, gz - b.z)
      want = d < .15 ? 0 : min(line ? .9 : .7, d * 1.1)
    } else {
      if (!f.goal || hypot(f.goal.x - b.x, f.goal.z - b.z) < 1 || b.age > 26) {
        b.age = 0
        b.wait = between(2, 9)
        const [x, z] = from({ x: f.x, z: f.z }, 11)
        if (afloat(x, z, f.level) && afloat((x + b.x) / 2, (z + b.z) / 2, f.level)) f.goal = { x, z }
      }
      b.wait -= dt
      gx = f.goal.x
      gz = f.goal.z
      want = b.wait > 0 ? 0 : b.kind === 'swan' ? .42 : .34
    }
    b.speed = damp(b.speed, want, 1.6, dt)
    if (want > .02) b.yaw = wrap(b.yaw + max(-2.4 * dt, min(2.4 * dt, wrap(atan2(gx - b.x, gz - b.z) - b.yaw))))
    // Nobody swims through a neighbour.
    let px = 0, pz = 0
    for (const o of f.members) if (o !== b && o.mode === 'swim') {
      const d = hypot(b.x - o.x, b.z - o.z), room = b.kind === 'duckling' || o.kind === 'duckling' ? .2 : b.kind === 'swan' ? 1.3 : .5
      if (d < room && d > .001) {
        px += (b.x - o.x) / d * (room - d)
        pz += (b.z - o.z) / d * (room - d)
      }
    }
    const x = b.x + sin(b.yaw) * b.speed * dt + px * min(1, 3 * dt), z = b.z + cos(b.yaw) * b.speed * dt + pz * min(1, 3 * dt)
    if (afloat(x, z, f.level)) {
      b.x = x
      b.z = z
    } else {
      b.speed = 0
      b.yaw = wrap(b.yaw + 1.5 * dt)
      if (b === lead) f.goal = { x: f.x, z: f.z }
    }
    b.y = f.level + .006 * sin(1.7 * time + b.seed)
    b.roll = .03 * sin(1.3 * time + b.seed)
    b.open = 0
    if (food && hypot(food.x - b.x, food.z - b.z) < (b.kind === 'duckling' ? .16 : .32)) {
      food.eaten = true
      b.dip = 0
    }
    // Now and then a duck puts its head under and tips up.
    b.dip ??= -between(4, 30)
    b.dip += dt
    const tips = b.kind !== 'swan' && b.kind !== 'duckling' && b.seed % 1 < .6 && want < .1 && !host
    if (b.dip > (tips || b.kind === 'swan' ? 3.4 : .9)) b.dip = -between(7, 34)
    if (b.kind === 'swan') b.bow = damp(b.bow ?? 0, b.dip > 0 ? 2.1 : .1 * sin(.4 * time + b.seed), 2.2, dt)
    else if (b.kind !== 'duckling') {
      const quiet = want < .1 && b.speed < .15 && !host && !wary && b.dip < 0
      b.bow = damp(b.bow ?? 0, preen(b, f, people, dt, quiet), 16, dt)
    }
    b.pitch = b.dip > 0 && b.kind !== 'swan' ? tips ? -1.25 * min(1, b.dip * 2.4, (3.4 - b.dip) * 2.4) : -.28 * sin(PI * b.dip / .9) : damp(b.pitch, 0, 6, dt)
    b.head = damp(b.head, b.speed > .2 ? .35 * sin(9 * time + b.seed) : .5 * sin(.7 * time + b.seed) ** 9, 8, dt)
  }

  // ----- On the ground -----
  const gait = { pigeon: 'walk', crow: 'walk', crane: 'walk', wagtail: 'walk', magpie: 'hop', sparrow: 'hop', tit: 'hop', bullfinch: 'hop' }
  // Two pigeons reach the same crumb. One lunges, the other jumps back
  // with a clap of its wings. The first keeps its claim until the peck.
  let peace = 0
  function contest(b, f) {
    if (reduced || b.kind !== 'pigeon' || time < peace || f.fled) return
    const other = f.members.find(o => o !== b && o.mode === 'stand' && !o.bite && o.alarm === undefined && near(o, b.bite, .68))
    if (!other) return
    peace = time + 7 + b.seed % 5
    for (const [bird, rival] of [[b, other], [other, b]]) {
      bird.preen = null
      bird.squabble = { start: time, yaw: bird.yaw, rival }
    }
    calls.push({ kind: 'pigeon', x: b.x, z: b.z, wings: true, count: 2 })
  }
  function squabble(b, dt) {
    const { start, yaw, rival } = b.squabble, t = (time - start) / .84
    const back = !b.bite, dx = rival.x - b.x, dz = rival.z - b.z, d = hypot(dx, dz) || 1
    const face = t < .65 ? atan2(dx, dz) : yaw, hop = sin(PI * max(0, min(1, (t - (back ? .36 : .24)) * 3)))
    b.yaw = wrap(b.yaw + wrap(face - b.yaw) * (1 - exp(-16 * dt)))
    b.head = back ? -hop : 1.8 * hop
    b.lean = (back ? .27 : -.44) * hop
    b.glance = b.bow = b.stepping = b.speed = 0
    b.open = (back ? 1 : .65) * hop
    b.flap = .6 + .46 * sin(27 * t)
    if (back) {
      const x = b.x - dx / d * hop * dt, z = b.z - dz / d * hop * dt
      if (place(x, z, b.kind)) { b.x = x; b.z = z }
      plant(b, .085 * hop)
    } else plant(b, 0, b.base)
    if (t >= 1) b.squabble = null
  }
  function standing(b, f, people, dt) {
    if (b.squabble) return squabble(b, dt)
    const { length } = birds[b.kind], big = b.kind === 'crane', begs = beggars.has(b.kind), food = !begs || b.bite ? null : b.aim && !b.aim.eaten ? b.aim : scrap(b, f.meal ? 8 : 6, people)
    const host = begs && people.find(p => p.offer && p.still > 1 && hypot(p.x - b.x, p.z - b.z) < 22)
    b.wait -= dt
    const grooming = big ? 0 : preen(b, f, people, dt, !b.stride && !food && !host && !b.bite)
    const stop = () => {
      b.stride = null
      b.wait = big ? between(2, 7) : between(.3, 2.2)
      b.peck = random() < (f.kind === 'magpie' ? .4 : .72) ? 0 : -1
      b.look = between(-.9, .9)
    }
    if (food && !b.stride && time > (b.busy ?? 0)) b.wait = min(b.wait, .12)
    if (b.wait <= 0 && !b.stride) {
      let goal = food
      if (!goal && host) {
        const ahead = PI + host.yaw, a = ahead + max(-.8, min(.8, wrap(atan2(b.x - host.x, b.z - host.z) - ahead))) + between(-.35, .35), r = b.kind === 'sparrow' ? between(2.3, 3.4) : between(1.5, 3)
        goal = { x: host.x + r * sin(a), z: host.z + r * cos(a) }
      }
      if (!goal) {
        const wide = big ? 13 : .8 + .55 * f.members.length + (b.kind === 'crow' ? 4 : b.kind === 'wagtail' ? 4 : 0), [x, z] = from(f, wide)
        const step = min(1, (big ? 5 : b.kind === 'wagtail' ? 3 : 1.4) / (hypot(x - b.x, z - b.z) || 1))
        goal = { x: b.x + (x - b.x) * step, z: b.z + (z - b.z) * step }
      }
      if (place(goal.x, goal.z, b.kind) || food && hypot(food.x - b.x, food.z - b.z) < 2) {
        b.stride = { x: goal.x, z: goal.z, hop: 0 }
        // Nobody else goes for the same one.
        if (food) (b.aim = food).by = b
      } else stop()
    }
    if (b.stride) {
      const dx = b.stride.x - b.x, dz = b.stride.z - b.z, d = hypot(dx, dz), turn = wrap(atan2(dx, dz) - b.yaw), hops = gait[b.kind] === 'hop'
      const pace = (hops ? 5.2 : b.kind === 'wagtail' ? 5.4 : 1.5) * length * (b.aim?.meal ? 2.2 : b.aim || host ? 1.7 : 1) * (big ? .5 : 1)
      b.yaw = wrap(b.yaw + max(-9 * dt, min(9 * dt, turn)))
      b.stride.hop += dt * (hops ? 4.6 : pace / length * 2.4)
      const step = hops ? pace * 1.6 * max(0, sin(2 * PI * b.stride.hop)) : pace, go = min(d, step * dt * max(.15, cos(turn)))
      b.x += sin(b.yaw) * go
      b.z += cos(b.yaw) * go
      plant(b, hops ? .22 * length * max(0, sin(2 * PI * b.stride.hop)) : 0)
      // A pigeon holds its head still and lets the body catch up.
      const u = b.stride.hop % 1
      b.head = hops ? 0 : (b.kind === 'pigeon' || b.kind === 'wagtail' || big ? .8 : .3) * (u < .3 ? u / .3 : 1 - (u - .3) / .7)
      b.lean = damp(b.lean ?? 0, 0, 10, dt)
      b.bow = damp(b.bow ?? 0, 0, 10, dt)
      b.speed = pace
      b.stepping = hops ? 0 : b.stride.hop
      const there = d < .05 + (b.aim ? .3 : .1) * length
      if (there || b.aim?.eaten || (b.stride.age = (b.stride.age ?? 0) + dt) > 6) {
        const { aim } = b
        stop()
        b.aim = null
        if (aim) {
          b.peck = there ? 0 : -1
          b.bite = there ? aim : null
          if (b.bite) contest(b, f)
          // A bird turns a seed about in its bill before it goes for the next one.
          b.wait = aim.meal ? between(.6, 1.7) : .55
          b.busy = time + (aim.meal ? b.wait : .4)
        }
      }
    } else {
      b.speed = 0
      b.stepping = 0
      plant(b, 0, b.base)
      // Peck a few times, then look round.
      if (b.peck >= 0) b.peck += dt
      if (b.bite && b.peck > .19) {
        if (b.kind === 'pigeon') remember(b.bite)
        b.bite.eaten = true
        b.bite = null
      }
      const down = b.peck >= 0 && b.wait > .15 ? max(0, sin(b.peck * (big ? 2.2 : 7.5))) ** 2 : 0
      b.lean = damp(b.lean ?? 0, -(big ? .5 : .72) * down, 16, dt)
      b.bow = damp(b.bow ?? 0, grooming + (big ? 2.3 : .3) * down, 16, dt)
      b.head = damp(b.head, 0, 6, dt)
      if (big && b.peck < 0) b.yaw = wrap(b.yaw + b.look * dt * (sin(3.1 * time + b.seed) > .55 ? 3 : 0))
      // A wagtail never keeps its tail still.
      if (b.kind === 'wagtail') b.lean += .12 * max(0, sin(16 * time + b.seed)) * (sin(1.7 * time + b.seed) > -.2)
    }
    b.open = 0
    b.roll = 0
    b.pitch = 0
    b.legs = 1
  }
  function scrap(b, reach, people = []) {
    const swims = birds[b.kind].on === 'water'
    let best = null, least = reach
    for (const all of [scraps, grain]) for (const c of all) {
      if (c.fall > 0 || c.eaten || c.lost || c.wet !== swims || c.by && c.by !== b && (c.by.aim === c || c.by.bite === c) && !c.by.gone) continue
      const d = hypot(c.x - b.x, c.z - b.z)
      // Not from under somebody's feet.
      if (d > least || c.meal && people.some(p => near(p, c, .7))) continue
      least = d
      best = c
    }
    return best
  }

  // A single handful counts once, however many seeds the flock finds.
  // Remember a few successful feeding places for the rest of this walk.
  const favourites = []
  function remember({ x, z, offer }) {
    if (!offer || offer.tasted) return
    offer.tasted = true
    const i = favourites.findIndex(p => near(p, { x, z }, oneMeal))
    const visits = i < 0 ? 0 : favourites.splice(i, 1)[0].visits
    favourites.unshift({ x, z, visits: visits + 1 })
    if (favourites.length > 6) favourites.pop()
  }
  function revisit(s) {
    for (const p of favourites) {
      if (!near(p, s, 60)) p.away = true
      if (!p.away || p.visits < 2 || !near(p, s, 17) || !isAbout('pigeon', s)) continue
      // Fresh food already has its own invitation.
      p.away = false
      if (live.has('regulars') || meals.some(m => m.left && near(m, p, oneMeal)) || !place(p.x, p.z, 'pigeon')) continue
      const { x, z } = p, way = skyway([x, z], clear, random)
      if (!way) continue
      live.set('regulars', { id: 'regulars', kind: 'pigeon', x, z, seed: random(), members: [], way,
        due: [time + .8, time + 1.3, time + 1.8], expect: time + 25 })
    }
  }

  // ----- Sunflower seeds -----
  function foodLevel(x, z, base) {
    return animalFloor(snowDepth, eye, x, z, base, 'scrap')
  }
  function foodSpot(x, z, lake, height) {
    const base = lake ? lake.level : stand(x, z)
    const y = lake ? base : foodLevel(x, z, base)
    return { base, height, to: [x, y + height, z], wet: !!lake }
  }
  // A player's hand may be lower in the snow. Only shot.hand itself
  // identifies a handful from a window, which the flock won't remember.
  function strew(shot, handY) {
    const [x, z] = middle(shot)
    const hand = shot.hand ?? handY ?? foodLevel(shot.x, shot.z, stand(shot.x, shot.z)) + 1.05
    const at = [shot.x - .4 * sin(shot.yaw), hand, shot.z - .4 * cos(shot.yaw)]
    let meal = meals.find(m => near(m, { x, z }, oneMeal))
    if (!meal) meals.push(meal = { id: `m${served++}`, x, z, handfuls: 0, left: 0 })
    Object.assign(meal, { x, z, last: time, handfuls: meal.handfuls + 1, seed: shot.seed })
    const onLand = place(x, z, 'pigeon'), offer = shot.hand == null ? {} : null
    for (const { x, z, wait, time: t, arc, turn } of seedsOf(shot)) {
      const lake = water(x, z)
      grain.push({ from: at, ...foodSpot(x, z, lake, .006), x: at[0], y: at[1], z: at[2], wait, fall: t, time: t, arc, turn, age: 0, lost: !lake && !place(x, z, 'pigeon'), meal, offer })
    }
    if (grain.length > mostSeeds) grain.splice(0, grain.length - mostSeeds)
    if (onLand) meal.call = true
  }
  // Pigeons live where the shops and the blocks of flats are.
  function inTown(m) {
    if (m.town === undefined) {
      m.town = where(m.x, m.z, 'pigeon') === 'square'
      for (const r of [18, 36]) for (let i = 0; i < 6 && !m.town; i++) m.town = where(m.x + r * sin(i * PI / 3), m.z + r * cos(i * PI / 3), 'pigeon') === 'square'
    }
    return m.town
  }
  // Some more have seen it from a roof.
  function invite(m, s) {
    if (hypot(m.x - s.x, m.z - s.z) > sight.ground) return
    m.call = false
    if (!isAbout('pigeon', s) || !inTown(m)) return
    let here = 0
    for (const f of live.values()) if (f.kind === 'pigeon' && !f.ledge && (f.meal === m || f.called === m || near(f, m, notices.pigeon) && !f.called)) here += f.members.length + (f.due?.length ?? 0)
    const roll = dice(m.seed ^ 0x2c1b3c6d), count = min(mostGuests - here, newcomers(m.handfuls, m.seed)), way = count > 0 && skyway([m.x, m.z], clear, roll)
    if (!way) return
    const id = `${m.id}.${m.handfuls}`, wait = 1.5 + 2.5 * roll()
    live.set(id, { id, kind: 'pigeon', x: m.x, z: m.z, seed: roll(), members: [], alarm: 0, called: m, meal: m, way, due: Array.from({ length: count }, (_, i) => time + wait + .35 * i + .3 * roll()) })
  }
  // A free place to come down, beside the seeds and not at anybody's feet.
  function landing(b, m, people, from = b) {
    for (let i = 0; i < 10; i++) {
      const a = 2 * PI * random(), r = between(.5, 1.9), x = m.x + r * sin(a), z = m.z + r * cos(a)
      if (place(x, z, b.kind) && !people.some(p => near(p, { x, z }, 1.3)) && clear(from.x, from.z, x, z)) return touchdown(x, z)
    }
  }
  function arrive(f, people) {
    while (f.due?.length && time >= f.due[0]) {
      f.due.shift()
      const { x, z, up } = f.way, y = ground(f.x, f.z) + up, b = bird('pigeon', f, x + between(-2, 2), z + between(-2, 2), y + between(-1, 1))
      const spot = landing(b, f, people, f)
      if (!spot) {
        b.gone = true
        continue
      }
      b.order = f.members.length
      b.legs = 0
      depart(b, spot, 1, 2.5)
      b.yaw = atan2(spot.x - b.x, spot.z - b.z)
      b.open = 1
    }
  }
  // Home, or back over the roofs, once there is nothing more to be had.
  function leave(f) {
    const { home, way } = f
    f.meal = f.called = f.home = null
    if (way) {
      f.fled = true
      for (const b of f.members) {
        b.alarm = between(0, 1.6)
        b.escape = { x: way.x + between(-4, 4), y: ground(f.x, f.z) + way.up, z: way.z + between(-4, 4), hide: true }
      }
      f.due = []
    } else if (home && clear(f.x, f.z, home.x, home.z)) {
      const close = near(home, f, 9)
      Object.assign(f, home)
      if (close) return
      f.fled = true
      for (const b of f.members) {
        let x = home.x + between(-2.5, 2.5), z = home.z + between(-2.5, 2.5)
        if (!place(x, z, f.kind) || !clear(b.x, b.z, x, z)) ({ x, z } = home)
        b.alarm = between(0, 1.2)
        b.escape = touchdown(x, z)
      }
    }
  }
  function dine(f, people, dt) {
    const reach = notices[f.kind], done = m => !m.left && time > m.last + lingers
    if (!reach || f.air || f.ledge || f.pool || f.level !== undefined || f.fled) return
    if (f.called && done(f.called) || f.meal && done(f.meal)) return leave(f)
    if (f.meal) {
      f.x = f.meal.x
      f.z = f.meal.z
    } else if (time > (f.wary ?? 0) && time > (f.looked ?? 0)) {
      f.looked = time + .4
      const meal = meals.find(m => m.left && near(m, f, reach) && clear(f.x, f.z, m.x, m.z))
      if (!meal) {
        if (f.home && time > (f.wary ?? 0) + lingers) leave(f)
        return
      }
      f.home ??= { x: f.x, z: f.z }
      Object.assign(f, { meal, x: meal.x, z: meal.z })
      // One lifts its head, and then they all come.
      f.members.forEach((b, i) => b.notice = between(.3, .9) + between(.12, .4) * i)
    }
    if (!f.meal) return
    for (const b of f.members) {
      if (b.notice === undefined || (b.notice -= dt) > 0 || b.mode !== 'stand') continue
      b.notice = undefined
      const spot = !near(b, f, b.kind === 'sparrow' ? 2.5 : 6) && landing(b, f, people)
      if (!spot) {
        b.wait = 0
        continue
      }
      depart(b, spot)
      if (time > (f.clapped ?? 0)) calls.push({ kind: b.kind, x: b.x, z: b.z, wings: true, count: 2 })
      f.clapped = time + 1.2
    }
  }
  function fallen(dt) {
    if (!grain.length && !meals.length) return
    for (const m of meals) m.left = 0
    for (const c of grain) {
      if (c.wait > 0) c.wait -= dt
      else drop(c, dt, c.arc)
      if (!c.eaten && !c.lost && !c.wet) c.meal.left++
    }
    grain = grain.filter(c => !c.eaten && c.age < lieFor)
    meals = meals.filter(m => m.left || time < m.last + lingers + 2)
  }
  function drop(c, dt, arc) {
    // The same seed may still be here after the snow has settled.
    if (snowDepth && eye.season === 3 && !c.wet) c.to[1] = foodLevel(c.to[0], c.to[2], c.base) + c.height
    if (c.fall <= 0) {
      c.y = c.to[1]
      c.age += dt
      return
    }
    c.fall -= dt
    const u = 1 - max(0, c.fall) / c.time
    c.x = c.from[0] + (c.to[0] - c.from[0]) * u
    c.z = c.from[2] + (c.to[2] - c.from[2]) * u
    c.y = c.from[1] + (c.to[1] - c.from[1]) * u * u + arc * sin(PI * u)
  }
  // Now and then one of them coos over its food.
  let quiet = 3
  function coo(dt) {
    if (!meals.length || (quiet -= dt) > 0) return
    const eating = list.filter(b => b.kind === 'pigeon' && b.mode === 'stand' && b.flock.meal)
    quiet = eating.length ? between(2.2, 5.5) : 1
    if (!eating.length) return
    const b = eating[floor(random() * eating.length)]
    calls.push({ kind: 'pigeon', x: b.x, z: b.z, coo: true })
  }
  // Birds at one meal do not walk through each other.
  function apart(dt) {
    const all = list.filter(b => b.mode === 'stand' && b.flock?.meal)
    for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) {
      const a = all[i], b = all[j], dx = a.x - b.x, dz = a.z - b.z, d = hypot(dx, dz), room = .42 * (birds[a.kind].length + birds[b.kind].length)
      if (d >= room || d < .001) continue
      const push = min(.5, 5 * dt) * (room - d) / d / 2
      for (const [q, way] of [[a, 1], [b, -1]]) {
        const x = q.x + way * push * dx, z = q.z + way * push * dz
        if (!place(x, z, q.kind)) continue
        q.x = x
        q.z = z
        plant(q, q.y - q.floor)
      }
    }
  }

  // Crumbs fall by themselves while birds are close and the hand holds something.
  function feed(people, dt) {
    for (const c of scraps) drop(c, dt, .45)
    scraps = scraps.filter(c => !c.eaten && c.age < 40)
    shed -= dt
    const host = people.find(p => p.offer && p.still > 1.5)
    company = 0
    if (!host) return
    const guests = list.filter(b => beggars.has(b.kind) && b.mode !== 'fly' && b.mode !== 'perch' && !b.flock.pool && hypot(b.x - host.x, b.z - host.z) < 6.5)
    company = guests.length
    // Seeds are thrown on purpose.
    if (!company || shed > 0 || scraps.length > 14 || host.food === seedId) return
    shed = between(1.8, 3.4)
    // Towards one of them, a little short of it.
    const guest = guests[floor(random() * guests.length)], swims = birds[guest.kind].on === 'water', offer = {}
    const hand = host.y + 1.05 + (host.id === 'me' ? eye.snowLift || 0 : 0)
    for (let i = 0; i < 3; i++) {
      for (let go = 0; go < 5; go++) {
        const a = atan2(guest.x - host.x, guest.z - host.z) + between(-.4, .4), r = min(4.6, hypot(guest.x - host.x, guest.z - host.z)) * between(.75, 1.05), x = host.x + sin(a) * r, z = host.z + cos(a) * r
        const lake = water(x, z), swim = !!lake
        if (swim !== swims || !swim && !place(x, z)) continue
        const t = between(.4, .6)
        scraps.push({ from: [host.x + sin(a) * .35, hand, host.z + cos(a) * .35], ...foodSpot(x, z, lake, swim ? .008 : .012), x: host.x, y: hand - .05, z: host.z, fall: t, time: t, age: 0, seed: random(), offer })
        break
      }
    }
  }

  // `cats` are those about: where each one is, its `pace`, and whether it creeps up `low`.
  function step(s, dt, others = [], clock = time, cats = []) {
    calls = []
    close = mirrored = false
    if (s.mode !== 'walk' || s.target) return false
    eye = s
    time += dt
    if (s.season === 3 || s.weather === 'snow') wetUntil = 0
    else if (raining(s.weather)) wetUntil = time + 90
    const now = `${s.season} ${s.weather} ${s.timeOfDay}`, jumped = !asked || hypot(asked.x - s.x, asked.z - s.z) > 45, fresh = jumped || now !== setting
    if (fresh) {
      nest = null
      for (const [id, f] of live) {
        if (!jumped && !reduced && s.weather === 'thunderstorm' && f.members.length) {
          // A flock already in view bolts for the nearest canopy instead
          // of vanishing with the weather. Broods stay together on the lake.
          f.meal = f.called = f.due = null
          f.storm = true
          if (f.members.every(b => birds[b.kind].pace)) {
            f.fled = false
            flee(f, s)
          } else {
            f.alarm = { x: s.x, z: s.z }
            f.quiet = time + 4
          }
        } else {
          forget(f)
          live.delete(id)
        }
      }
      if (now !== setting) gone.clear()
      scraps = []
      // Whoever comes back finds the seeds still there, but not those from another day.
      if (now !== setting) [grain, meals] = [[], []]
      for (const m of meals) m.call = m.left > 0
      setting = now
    }
    if (fresh || hypot(asked.x - s.x, asked.z - s.z) > 5 || time > asked.time + 4) {
      asked = { x: s.x, z: s.z, time }
      gather(s, fresh)
    }
    const people = [{ id: 'me', x: s.x, z: s.z, y: ground(s.x, s.z), yaw: s.yaw, crouch: s.crouch ?? 0, food: s.food },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, y: p.y ?? 0, yaw: p.yaw ?? 0, crouch: p.crouch ?? 0, food: p.food }))]
    trackPace(people, last, dt, s, (p, old) => {
      p.still = p.pace < .3 ? (old?.still ?? 0) + dt : 0
      p.offer = crumbs(p.food)
    })

    fallen(dt)
    for (const m of meals) if (m.call && time > m.last + .5) invite(m, s)
    list = []
    for (const [id, f] of live) {
      const far = hypot(f.x - s.x, f.z - s.z), reach = f.air ? sight.air + 60 : f.level !== undefined ? sight.water + 40 : f.kind === 'crane' ? 260 : sight.ground + 45
      if (far > reach) {
        forget(f)
        live.delete(id)
        continue
      }
      arrive(f, people)
      if (f.pool && !f.fled && time >= f.until) leave(f)
      const flies = !f.air && f.members.every(b => birds[b.kind].pace)
      if (f.alarm && flies) flee(f, f.alarm)
      if (f.alarm && (flies || time >= f.quiet)) f.alarm = null
      dine(f, people, dt)
      if (f.expect && !f.fled && !f.meal && time >= f.expect) leave(f)
      const prowling = f.air || f.ledge || f.level !== undefined ? [] : cats.filter(c => hypot(c.x - f.x, c.z - f.z) < 20)
      if (f.ledge && !f.fled) {
        if (!reduced && far < 50) f.launch ??= time + 4 + 12 * f.seed
        if (time >= f.launch || people.some(p => near(p, f, 5) && Math.abs(p.y - f.ledge[0].y) < 2.5)) flee(f)
      } else if (flies && !f.fled) for (const b of f.members) {
        if (b.mode === 'fly') continue
        const shy = f.nest ? 3.6 : birds[b.kind].shy
        const scare = people.find(p => {
          const d = hypot(p.x - b.x, p.z - b.z), offer = p.offer && beggars.has(b.kind) && p.pace < 2
          // While there is food they put up with a good deal, but not with being run at.
          const reach = shy * p.stepReach
          const bold = f.meal ? reach * (p.pace > 5 ? 2.6 : p.pace > 2.2 ? .8 : p.pace > .35 ? .5 : .3) : Infinity
          return d < min(bold, offer ? .7 : b.mode === 'swim' ? p.pace > 5 ? reach * .8 : 1.1 : reach * (p.pace > 5 ? 2.6 : p.pace > .35 ? 1 : .6) * (p.crouch > .3 ? .6 : 1))
        }) ?? prowling.find(c => hypot(c.x - b.x, c.z - b.z) < (c.low ? 1 : c.pace > 1.6 ? 3.6 : c.pace > .2 ? 2 : .8) * (catches.has(b.kind) ? 1 : .6))
        if (scare) {
          flee(f, scare)
          break
        }
      }
      for (const b of f.members) {
        b.age += dt
        if (b.alarm !== undefined && (b.alarm -= dt) < 0) {
          depart(b, b.escape)
          b.alarm = undefined
        }
        if (b.mode === 'fly') flying(b, dt)
        else if (b.mode === 'perch') b.bow = damp(b.bow ?? 0, preen(b, f, people, dt, true), 16, dt)
        else if (b.mode === 'circle') circling(b, f, dt)
        else if (b.mode === 'swim' || b.mode === 'climb') swimming(b, f, s, people, dt)
        else if (f.pool) drink(b, f, dt)
        else if (f.nest) {
          if (f.nest.built === f.nest.sticks.length && b.age > 2) {
            // Tend the finished nest, glancing about between preens.
            b.peck = -1
            b.look = .68 * sin(1.3 * time + b.seed)
            b.bow = damp(b.bow ?? 0, preen(b, f, people, dt, true), 16, dt)
          } else building(b, f.nest, dt, depart)
        }
        else standing(b, f, people, dt)
      }
      f.members = f.members.filter(b => !b.gone)
      if (f.fled && f.members.every(b => b.mode !== 'fly' && b.alarm === undefined)) f.fled = false
      if (!f.members.length && !f.due?.length) {
        live.delete(id)
        gone.set(id, time + rest)
        continue
      }
      list.push(...f.members)
    }
    if (meals.length) apart(dt)
    feed(people, dt)
    // The wedge passes over the part of town where the walker is.
    const high = reduced ? null : wedge(clock, s)
    if (!high) over = null
    else {
      if (over?.n !== high.n || hypot(over.x - s.x, over.z - s.z) > 900) {
        const x = 300 * Math.round(s.x / 300), z = 300 * Math.round(s.z / 300)
        over = { n: high.n, x, z, y: ground(x, z) }
      }
      const { way, along, aside, height, count } = high, c = cos(way), w = sin(way)
      for (let i = 0; i < count; i++) {
        const [side, back, up] = inWedge(i, clock), a = along + back * 1.15, q = aside + side * 1.15
        list.push({ kind: 'crane', high: true, x: over.x + w * a + c * q, y: over.y + height + up, z: over.z + c * a - w * q, yaw: way, pitch: 0, roll: 0, head: 0, open: 1, legs: 0, size: 1, tone: 1,
          flap: sin(.35 * clock + i) > .5 ? .1 : .08 + .5 * sin(2 * PI * 1.9 * clock + i * .7), seed: i, mode: 'circle', speed: 12 })
      }
    }
    for (const b of list) {
      const x = b.x - s.x, z = b.z - s.z, d = hypot(x, z)
      close ||= d < (b.mode === 'fly' ? 30 : 13)
      // Close enough, and in front, for somebody to see its mirror image move.
      mirrored ||= b.flock?.level !== undefined && !b.high && d < 28 && b.y - b.flock.level < 6 && -sin(s.yaw) * x - cos(s.yaw) * z > .35 * d
    }
    coo(dt)
    return list.length > 0 || grain.some(c => c.fall > 0)
  }
  return {
    step, strew, disturb,
    get grain() { return grain },
    get nest() { return nest },
    get meals() { return meals },
    // How many have come down at a place where seeds were thrown.
    feeding(x, z) {
      const m = meals.find(m => near(m, { x, z }, oneMeal))
      return m ? list.filter(b => b.kind === 'pigeon' && b.mode === 'stand' && b.flock.meal === m && near(b, m, 4)).length : 0
    },
    get list() { return list },
    get scraps() { return scraps },
    // Wings that have just gone up, for the ears.
    get calls() { return calls },
    get close() { return close },
    get mirrored() { return mirrored },
    get company() { return company },
    about: (kind, s, reach) => list.some(b => b.kind === kind && near(b, s, reach)),
    // Whether anybody would come for what was thrown there.
    visited(shot) {
      const [x, z] = middle(shot), m = meals.find(m => near(m, { x, z }, oneMeal))
      return !!m && (inTown(m) || [...live.values()].some(f => f.kind === 'pigeon' && !f.ledge && near(f, m, notices.pigeon)))
    },
    // The nearest one on the ground that a cat might creep up on.
    prey(x, z, reach) {
      let best = null
      for (const b of list) {
        const d = catches.has(b.kind) && b.mode === 'stand' && b.alarm === undefined ? hypot(b.x - x, b.z - z) : reach
        if (d < reach) [best, reach] = [b, d]
      }
      return best
    },
    // Somewhere for the far calls to come from.
    heard(kind) {
      const all = list.filter(b => b.kind === kind || kind === 'duck' && b.kind === 'drake')
      return all.map(b => [b.x, b.z])
    },
    status(s) {
      const kinds = {}
      for (const b of list) kinds[b.kind] = (kinds[b.kind] ?? 0) + 1
      // The nearest of each kind.
      const nearest = {}
      for (const b of list) {
        const d = hypot(b.x - s.x, b.z - s.z)
        if (!(nearest[b.kind]?.d <= d)) nearest[b.kind] = { d, mode: b.mode, x: b.x, y: b.y, z: b.z }
      }
      return { kinds, scraps: scraps.length, nearest, seeds: grain.length, ...(meals.length && { meals: meals.map(m => ({ x: m.x, z: m.z, handfuls: m.handfuls, left: m.left, birds: list.filter(b => b.flock?.meal === m && b.mode === 'stand').length, coming: list.filter(b => b.flock?.meal === m && b.mode === 'fly').length })) }) }
    },
    // Where a walker could stand too, known once there is one.
    explore(land) {
      open = land.open
      ground = land.level
      drawn = land.drawn ?? drawn
    },
  }
}
