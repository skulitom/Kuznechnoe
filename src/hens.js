// The hens in the yards: they scratch and peck, crowd round whoever has crumbs, scatter when
// somebody runs at them, and their rooster crows. Where each of them goes comes from the
// clock, so friends see the same flock doing the same things.
import { eats } from './animalPlan.js'
import { roundLength, stillness } from './animalPose.js'
import { bowl, crowing, henHours, henShelter, henYards, trough } from './backyardPlan.js'
import { hash } from './fallenSticks.js'

const { PI, atan2, cos, exp, floor, hypot, max, min, sin } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const clamp = (v, a, b) => max(a, min(b, v))
const near = 95
// How long a crow lasts, and how often one may come.
export const crowTime = 2.3, crowSlot = 10
const kinds = ['peck', 'peck', 'scratch', 'peck', 'look', 'scratch', 'peck', 'preen']

// Does the rooster of this yard crow in this slot, and how far into it?
export function crowIn(k, slot, s) {
  const chance = crowing(s)
  return hash(k + 3, slot, 611) < chance ? 1 + (crowSlot - crowTime - 1.5) * hash(k + 3, slot, 612) : null
}

export function flock({ ground, random = Math.random }) {
  let open = () => true, live = new Map(), list = [], scraps = [], sounds = [], calls = [], close = false, crowed = new Map(), time = 0, setting, was
  const between = (a, b) => a + (b - a) * random()

  // Somewhere in the run, given as shares of its width and depth.
  function spot(y, u, v, tight = false) {
    if (y.w) return y.run.point((u - .5) * (y.w - .9), (v - .5) * (y.d - .9))
    const { run } = y
    return run.point((u - .5) * (tight ? 4 : 8), -1 + (v - .5) * (tight ? 3.4 : 5.4))
  }
  const inRun = (y, x, z, pad) => {
    const dx = x - y.run.x, dz = z - y.run.z, c = cos(y.a), s = sin(y.a), [l, d] = y.w ? [y.w / 2 - pad, y.d / 2 - pad] : [6.5, 5]
    return y.run.point(clamp(dx * c + dz * s, -l, l), clamp(-dx * s + dz * c, -d, d))
  }
  const under = (y, i) => y.coop.point(-.75 + .3 * (i % 6), -.45 + .28 * floor(i / 6) + .3 * (i % 2))
  // What one of them is about in this stretch of time.
  function errand(c, s, clock) {
    const long = 7 + 5 * hash(c.n, c.k, 621), slot = floor(clock / long + 10 * hash(c.n, c.k, 622)), roll = m => hash(slot % 100003, c.n + 40 * c.k, m), y = c.yard
    if (henShelter(s)) return { slot, at: under(y, c.i), what: roll(623) < .3 ? 'preen' : 'look', sit: roll(624) < .5 }
    const choice = roll(625)
    if (choice < .1) return { slot, at: near2(trough(y), roll(626), .36), to: trough(y), what: 'peck' }
    if (choice < .16) return { slot, at: near2(bowl(y), roll(626), .32), to: bowl(y), what: 'drink' }
    // In the snow they do not go far.
    if (s.season === 3) { const [x, z] = y.coop.point(-.5 + 2.6 * (roll(627) - .5), 1.5 + 1.3 * roll(628)); return { slot, at: inRun(y, x, z, .4), what: kinds[floor(8 * roll(629))], sit: roll(624) < .2 } }
    return { slot, at: spot(y, roll(627), roll(628)), what: kinds[floor(8 * roll(629))], sit: s.timeOfDay === 'daytime' && roll(624) < .1 }
  }
  const near2 = ([x, z], t, r) => [x + r * sin(2 * PI * t), z + r * cos(2 * PI * t)]

  function hatch(y, k, s, clock) {
    const add = (i, variant, size, more) => {
      const n = 31 * k + i, c = { kind: 'hen', id: `hen ${y.id} ${i}`, i, n, k, yard: y, variant, coat: '', size, x: 0, y: 0, z: 0, yaw: 2 * PI * hash(n, 1, 631), pitch: 0, speed: 0, seed: 40 * hash(n, 2, 631), seen: 1, up: null, ahead: null, mode: 'walk', age: 0, fear: 0, pose: stillness(), ...more }
      c.pose.seed = c.seed
      const { at: [x, z] } = c.chick ? { at: under(y, i) } : errand(c, s, clock)
      Object.assign(c, { x, z, y: ground(x, z) })
      live.set(c.id, c)
      return c
    }
    y.hens.forEach((coat, i) => add(i, coat, .94 + .12 * hash(i, k, 632)))
    add(y.hens.length, 'rooster ' + y.rooster, 1.22, { rooster: true })
    const mother = live.get(`hen ${y.id} 0`)
    for (let i = 0; i < (y.chicks && s.season < 2 ? y.chicks : 0); i++) {
      const c = add(y.hens.length + 1 + i, 'chick', .4, { chick: true, mother })
      Object.assign(c, { x: mother.x + .3 * sin(i), z: mother.z + .3 * cos(i) })
    }
  }

  const say = (name, c, level = 1) => sounds.push({ name, x: c.x, z: c.z, level })
  // Grain or crumbs thrown from a hand towards the hens.
  function strew(p, flockOf) {
    const [cx, cz] = inRun(flockOf, p.x - sin(p.yaw) * 1.9, p.z - cos(p.yaw) * 1.9, .5)
    for (let i = 0; i < 9; i++) {
      const a = 2 * PI * random(), r = .75 * random() ** .5, [x, z] = inRun(flockOf, cx + r * sin(a), cz + r * cos(a), .35), t = between(.42, .66)
      scraps.push({ from: [p.x - sin(p.yaw) * .4, p.y + 1.1, p.z - cos(p.yaw) * .4], to: [x, ground(x, z) + .012, z], x: p.x, y: p.y + 1.1, z: p.z, fall: t, time: t, age: 0, wet: false, seed: random() })
    }
  }
  function crumbs(dt) {
    for (const c of scraps) if (c.fall > 0) {
      c.fall -= dt
      const u = 1 - max(0, c.fall) / c.time
      for (const [key, i] of [['x', 0], ['y', 1], ['z', 2]]) c[key] = c.from[i] + (c.to[i] - c.from[i]) * u
      c.y += .5 * sin(PI * u)
    } else c.age += dt
    scraps = scraps.filter(c => !c.eaten && c.age < 60)
  }

  function hen(c, s, people, thrown, clock, dt) {
    const { pose, yard: y } = c, big = c.chick ? 0 : 1
    let to = null, haste = .42, what = 'look', face = null, sit = false
    // Who frightens it, and who has something for it.
    let scare = null, host = null, least = Infinity
    for (const p of people) {
      const d = hypot(p.x - c.x, p.z - c.z)
      if (d < (p.pace > 3.1 ? 4.2 : p.pace > .5 ? 1 : .42) && d < least) [scare, least] = [p, d]
      if (eats('hen', p.food) && p.still > .6 && d < 9 && !henShelter(s)) host = p
    }
    if (c.alarm) scare = c.alarm
    if (scare) {
      const wild = !!c.alarm || scare.pace > 3.1
      c.alarm = null
      if (wild && c.fear < .5) {
        say(random() < .55 ? 'cackle' : 'flutter', c)
        if (c.rooster) say('cackle', c, .7)
      }
      c.fear = max(c.fear, wild ? between(1.4, 2.4) : .35)
      const away = atan2(c.x - scare.x, c.z - scare.z) + (hash(c.n, floor(time), 641) - .5) * 1.5
      c.flee = inRun(y, c.x + 3 * sin(away), c.z + 3 * cos(away), .35)
      // Out of a corner it goes past them.
      if (hypot(c.flee[0] - c.x, c.flee[1] - c.z) < .5) c.flee = spot(y, hash(c.n, floor(time * .7), 642), hash(c.n, floor(time * .7), 643))
      c.wild = wild
    }
    c.fear = max(0, c.fear - dt)
    let crumb = null
    if (!c.fear) {
      let reach = 7
      for (const q of scraps) {
        const d = hypot(q.to[0] - c.x, q.to[2] - c.z)
        if (q.fall < .2 && d < reach) [crumb, reach] = [q, d]
      }
    }
    const loaf = !c.fear && !crumb && thrown.find(q => hypot(q.x - c.x, q.z - c.z) < 7 && hypot(...inRun(y, q.x, q.z, .3).map((v, i) => v - [q.x, q.z][i])) < .05)
    const crow = c.rooster && c.crow > 0
    if (c.fear) {
      to = c.flee
      haste = c.wild ? 2.7 : 1
    } else if (crow) c.crow -= dt
    else if (crumb) {
      to = [crumb.to[0], crumb.to[2]]
      haste = 1.5
      what = 'peck'
      if (crumb.fall <= 0 && hypot(to[0] - c.x, to[1] - c.z) < .2 * c.size + .06) {
        c.bite = (c.bite ?? 0) + dt
        if (c.bite > .45) { crumb.eaten = true; c.bite = 0; if (random() < .4) say('peck', c) }
      }
    } else if (loaf) {
      to = near2([loaf.x, loaf.z], c.n * .137, .24)
      haste = 1.5
      what = 'peck'
      face = [loaf.x, loaf.z]
    } else if (host) {
      const turn = 2 * PI * ((c.n * .381) % 1), r = .75 + .55 * ((c.n * .617) % 1)
      to = inRun(y, host.x + r * sin(turn), host.z + r * cos(turn), .3)
      haste = 1.1
      face = [host.x, host.z]
      what = hash(c.n, floor(time / 1.7), 644) < .4 ? 'peck' : 'look'
    } else if (c.chick) {
      const m = c.mother, turn = m.yaw + PI + (c.i % 5 - 2) * .75 + .5 * sin(.4 * time + c.seed), r = .26 + .1 * (c.i % 3)
      to = [m.x + r * sin(turn), m.z + r * cos(turn)]
      haste = .75
      what = 'peck'
    } else {
      const e = errand(c, s, clock)
      to = e.at
      what = e.what
      sit = e.sit
      face = e.to
    }
    // Legs.
    const d = to ? hypot(to[0] - c.x, to[1] - c.z) : 0, stop = crumb ? .13 * c.size : c.chick ? .1 : .16
    let turn = 0, want = 0
    if (to && d > (pose.go > .2 ? stop : stop + .12)) {
      let way = atan2(to[0] - c.x, to[1] - c.z)
      // They keep out of each other's way.
      for (const o of list) if (o !== c && o.yard === y) {
        const a = o.x - c.x, b = o.z - c.z, r = hypot(a, b), room = .24 * (c.size + o.size) / 2
        if (r < room && r > .001) { c.x -= a / r * (room - r) * 3 * dt; c.z -= b / r * (room - r) * 3 * dt }
      }
      if (c.off) way += c.off * c.way
      turn = wrap(way - c.yaw)
      want = haste * (.35 + .65 * max(0, cos(turn))) * min(1, .3 + d * 1.6)
    } else if (face) turn = wrap(atan2(face[0] - c.x, face[1] - c.z) - c.yaw)
    c.yaw = wrap(c.yaw + clamp(turn, -(want ? 6 : 3) * dt, (want ? 6 : 3) * dt))
    c.speed = damp(c.speed, want, want > c.speed ? 7 : 11, dt)
    if (c.speed < .01) c.speed = 0
    const x = c.x + sin(c.yaw) * c.speed * dt, z = c.z + cos(c.yaw) * c.speed * dt
    // On the farm there are other things in the way. Fear alone does not take it through a wall.
    if (y.w || open(x, z) || !open(c.x, c.z)) { c.x = x; c.z = z; c.off = max(0, (c.off ?? 0) - 1.2 * dt) } else { c.off = 1.7; c.way ??= c.n % 2 ? 1 : -1; c.speed *= .3 }
    if (y.w && !c.chick) [c.x, c.z] = inRun(y, c.x, c.z, .16)
    c.y = damp(c.y, ground(c.x, c.z), 20, dt)
    const slope = atan2(ground(c.x + .1 * sin(c.yaw), c.z + .1 * cos(c.yaw)) - ground(c.x - .1 * sin(c.yaw), c.z - .1 * cos(c.yaw)), .2)
    c.pitch = damp(c.pitch, clamp(slope, -.5, .5), 8, dt)
    pose.gait = c.speed > .9 ? 'trot' : 'walk'
    pose.phase = (pose.phase + c.speed * dt / (c.size * roundLength('hen', pose.gait))) % 1
    pose.go = damp(pose.go, min(1, c.speed / .2), 12, dt)
    const ease = (key, aim, rate) => { pose[key] = damp(pose[key] ?? 0, aim, rate, dt) }
    const idle = !want && !crow, turnOf = floor(time / (1.1 + 1.3 * hash(c.n, 5, 645)) + c.seed), busy = hash(turnOf, c.n, 646)
    c.mode = c.fear ? 'flee' : crow ? 'crow' : crumb || loaf ? 'eat' : host ? 'beg' : want ? 'walk' : what
    ease('peck', idle && (what === 'peck' && busy < .72 || what === 'drink' && busy < .55 || what === 'scratch' && busy > .62) ? what === 'drink' ? .8 : 1 : 0, 9)
    ease('scratch', idle && what === 'scratch' && busy < .5 ? 1 : 0, 10)
    ease('flap', c.fear && c.wild ? 1 : 0, 9)
    ease('sit', idle && sit && !host ? 1 : 0, 3)
    ease('alert', idle && what === 'look' || c.fear ? 1 : 0, 5)
    const u = crow ? 1 - c.crow / crowTime : 0
    ease('crow', crow ? min(1, 5 * u, 7 * (1 - u)) : 0, 10)
    pose.gape = crow && u > .1 && u < .82 ? 1 : c.fear && c.wild ? .5 + .5 * sin(22 * time) : 0
    pose.look = damp(pose.look, idle ? host && face ? clamp(wrap(atan2(face[0] - c.x, face[1] - c.z) - c.yaw), -1, 1) : (hash(turnOf, c.n, 647) - .5) * 1.8 * (1 - pose.peck) : 0, 9, dt)
    // Now and then one of them says something under its breath.
    if (!c.chick && random() < dt * (host || crumb ? .16 : .035)) say('cluck', c, between(.6, 1))
    if (c.chick && random() < dt * (c.fear ? .9 : .09)) say('cheep', c, between(.6, 1))
    return big
  }

  // Would this flock take what the hand holds?
  function hungry(s, accepts) {
    if (s.mode !== 'walk') return null
    let best = null, least = 5
    for (const c of list) {
      const d = hypot(c.x - s.x, c.z - s.z)
      if (d > least || -sin(s.yaw) * (c.x - s.x) - cos(s.yaw) * (c.z - s.z) < .35 * d) continue
      least = d
      best = c
    }
    return best && (accepts ? accepts('hen') : eats('hen', s.food)) ? best : null
  }

  return {
    step(s, dt, people, clock, drops = []) {
      sounds = []
      calls = []
      close = false
      time += dt
      const now = `${s.season} ${s.weather} ${s.timeOfDay}`, moved = !was || hypot(was.x - s.x, was.z - s.z) > 45
      if (now !== setting || moved) live.clear()
      setting = now
      was = { x: s.x, z: s.z }
      const out = henHours(s)
      henYards.forEach((y, k) => {
        const d = hypot(y.x - s.x, y.z - s.z), id = `hen ${y.id} 0`
        if (out && d < near && !live.has(id)) hatch(y, k, s, clock)
        else if (live.has(id) && d > near + 15) for (const [key, c] of live) if (c.yard === y) live.delete(key)
        // Every rooster crows by the same clock for everybody, seen or not.
        const slot = floor(clock / crowSlot), at = crowIn(k, slot, s), into = clock - slot * crowSlot
        if (at === null || into < at || into > at + .6 || crowed.get(y.id) === slot) return
        crowed.set(y.id, slot)
        const cock = [...live.values()].find(c => c.yard === y && c.rooster)
        if (cock?.fear || cock?.alarm) return
        if (cock) cock.crow = crowTime
        calls.push({ kind: 'cock', x: cock?.x ?? y.coop.x, z: cock?.z ?? y.coop.z, take: 2 * (k % 2) + floor(2 * hash(k, slot, 613)), shut: !cock })
      })
      list = [...live.values()]
      if (!list.length) { scraps = []; return false }
      crumbs(dt)
      // A friend throws them some too.
      for (const p of people) if (p.gave && eats('hen', p.gave)) {
        const c = list.find(c => hypot(c.x - p.x, c.z - p.z) < 5)
        if (c) strew(p, c.yard)
      }
      const thrown = drops.filter(q => eats('hen', q.k))
      for (const c of list) {
        c.pose.time = time
        hen(c, s, people, thrown, clock, dt)
        close ||= hypot(c.x - s.x, c.z - s.z) < 26
      }
      return true
    },
    action: hungry,
    feed(s, food = s.food, expected) {
      const c = hungry(s, () => eats('hen', food))
      if (expected && c !== expected) return null
      if (c) strew({ ...s, y: ground(s.x, s.z) }, c.yard)
      return c
    },
    explore(land) { open = land.open },
    get list() { return list }, get scraps() { return scraps }, get sounds() { return sounds }, get calls() { return calls }, get close() { return close },
  }
}
