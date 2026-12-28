// The watchdogs at the garages and the sheds. One lies by its kennel until somebody comes near.
// Then it gets up and growls, and whoever comes closer has it rushing out to the end of its
// chain, along its wire or against the inside of its door. It frightens, and never bites. Something
// with meat in it makes a friend of it for as long as the game is open.
import { eats } from './animalPlan.js'
import { roundLength, stillness } from './animalPose.js'
import { indoors, watchdogs as places } from './backyardPlan.js'
import { hash } from './fallenSticks.js'

const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sin } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const clamp = (v, a, b) => max(a, min(b, v))
const near = 125, rays = 40
// From how far off it hears somebody, and from where on it comes out, beyond what it can reach.
export const hears = 9.5, rushes = 4.2
// Whoever stands quite still for so long no longer interests it.
export const patience = 13

// `ground` is the soil that the kennels and doors stand on, and `stand` what lies on top of it.
export function kennels({ ground, stand = ground, snowDepth, clear = () => true, random = Math.random, reduced = false }) {
  const live = new Map(), trust = new Map(), eaten = new Set()
  let open = () => true, list = [], sounds = [], calls = [], cleared = [], close = false, time = 0
  let nextAnswer = 0
  const between = (a, b) => a + (b - a) * random()
  const say = (name, c, level = 1, more) => sounds.push({ name, x: c.x, z: c.z, level, big: c.size, ...more })

  // How far it can get from the ring in every direction, before a wall or a fence.
  function room(p) {
    const [x, z] = p.ring, k = p.kennel
    return Array.from({ length: rays }, (_, i) => {
      const a = 2 * PI * i / rays
      for (let r = .5; r <= p.chain; r += .35) {
        const u = x + r * sin(a), v = z + r * cos(a)
        if (!k.contains(u, v, .55) && !open(u, v)) return max(.4, r - .6)
      }
      return p.chain - .3
    })
  }
  function wake(p, s) {
    const inside = p.kind !== 'hole' && (indoors(s) || s.timeOfDay === 'night'), [x, z] = p.kind === 'hole' ? behind(p, .75) : inside ? p.inside : p.home
    const y = inside && snowDepth && s.season === 3 ? ground(x, z) + .06 : stand(x, z)
    const c = { kind: 'dog', id: 'dog ' + p.id, place: p, variant: p.coat, coat: '', size: p.size, x, y, z, yaw: -p.a, pitch: 0, speed: 0, seed: 40 * hash(p.ring?.[0] ?? p.hole?.[0] ?? p.run.x, 1, 651), seen: 1, up: null, ahead: null, mode: 'rest', age: 0, bark: 0, next: 0, anger: 0, bored: 0, tug: 0, full: 0, petted: 0, pose: stillness(), chain: p.kind === 'chain' ? p.chain : 0, ring: p.ring }
    Object.assign(c.pose, { seed: c.seed, lie: p.kind === 'hole' ? 0 : 1 })
    if (p.ring) c.room = room(p)
    if (p.kind === 'hole') c.sill = max(...[-.5, 0, .5].map(t => ground(p.door[0] + cos(p.a) * t * p.wide - sin(p.a) * .1, p.door[1] + sin(p.a) * t * p.wide + cos(p.a) * .1))) + .06
    live.set(c.id, c)
    return c
  }
  const behind = (p, deep, along = 0) => [p.hole[0] + sin(p.a) * deep + cos(p.a) * along, p.hole[1] - cos(p.a) * deep + sin(p.a) * along]
  // The nearest spot it can get to.
  function within(c, x, z) {
    const p = c.place
    if (p.kind === 'run') {
      const dx = x - p.run.x, dz = z - p.run.z, u = dx * cos(p.a) + dz * sin(p.a), v = -dx * sin(p.a) + dz * cos(p.a)
      return p.run.point(clamp(u, -p.w / 2 + .45, p.w / 2 - .45), clamp(v, -p.d / 2 + .45, p.d / 2 - .62))
    }
    const [a, b] = p.ring, dx = x - a, dz = z - b, r = hypot(dx, dz), i = ((atan2(dx, dz) / (2 * PI) + 1) % 1) * rays, f = i % 1, reach = c.room[floor(i)] * (1 - f) + c.room[(floor(i) + 1) % rays] * f
    return r <= reach ? [x, z] : [a + dx / r * reach, b + dz / r * reach]
  }
  // Round its own kennel, not through it.
  function round(c, x, z) {
    const k = c.place.kennel, side = (X, Z) => { const dx = X - k.x, dz = Z - k.z; return [dx * cos(k.a) + dz * sin(k.a), -dx * sin(k.a) + dz * cos(k.a)] }
    const [l, d] = [k.w / 2 + .3, k.d / 2 + .3], [u, v] = side(c.x, c.z), [q, w] = side(x, z)
    // Does the straight way cut the kennel?
    let cuts = false
    for (let i = 1; i < 12 && !cuts; i++) { const t = i / 12, m = u + (q - u) * t, n = v + (w - v) * t; cuts = abs(m) < l - .05 && abs(n) < d - .05 }
    if (!cuts) return [x, z]
    const h = (abs(u) > .1 ? u : q) < 0 ? -1 : 1
    // Once past the corner, follow the side towards the opening instead
    // of circling the corner on the way home from the end of the chain.
    if (abs(u) >= l - .05 && abs(w) >= d - .05) return k.point(h * (l + .14), w > 0 ? d + .15 : -d - .15)
    return v > d - .1 ? k.point(h * (l + .12), min(v, d) - .1) : v < -d + .1 ? k.point(h * (l + .12), -d - .1) : k.point(h * (l + .14), w > v ? d + .15 : -d - .15)
  }

  // Look towards the sound straight away, but let the whistle or bark finish
  // before answering. Remember where it came from as the caller moves on.
  function listen(c, { x, z, id }, whistle, replies) {
    if (c.quietUntil > time || c.alarm || c.full || c.petted || c.mode === 'rush' || c.mode === 'fetch') return
    c.listen = { x, z, whistle, id, replies, barkAt: time + between(.9, 1.3), until: time + (whistle ? 4.5 : 2.5) }
    if (replies === undefined) c.quietUntil = time + 7
  }
  // At dusk one sometimes starts of its own accord. Only the two that
  // started the exchange answer, and a visitor at either gate breaks it off.
  function acrossYards(s) {
    if (time < nextAnswer || s.timeOfDay !== 'evening' || indoors(s)) return
    const quiet = c => c.mode === 'rest' && c.age > 12 && !(c.quietUntil > time)
    for (const c of list) if (quiet(c) && hypot(s.x - c.x, s.z - c.z) < 65) {
      const other = list.find(o => o !== c && quiet(o) && hypot(c.x - o.x, c.z - o.z) < 60)
      if (!other) continue
      listen(c, other, false, 3)
      nextAnswer = time + between(72, 126)
      break
    }
  }
  function whistle(at) {
    let nearest, least = 35
    for (const c of list) {
      const d = hypot(c.x - at.x, c.z - at.z)
      if (d < least) [nearest, least] = [c, d]
    }
    if (nearest) listen(nearest, at, true)
  }
  function bark(c, reply = false) {
    c.bark = 1
    calls.push({ kind: 'dog', x: c.x, y: c.y, z: c.z, take: c.size > 1.03 ? 8 + floor(4 * random()) : floor(4 * random()), big: c.size, shut: c.place.kind === 'hole' })
    // A neighbouring kennel may answer once. A reply never starts another
    // exchange, and a long bout of barking only gets one chance.
    if (reply || time < nextAnswer) return
    const other = list.find(o => o !== c && o.mode === 'rest' && hypot(c.x - o.x, c.z - o.z) < 60)
    if (other) {
      nextAnswer = time + between(18, 28)
      if (random() < .5) listen(other, c, false)
    }
  }
  function speak(c, dt, eager) {
    c.next -= dt
    if (c.next > 0) return
    bark(c)
    // Two or three in a row, and a breath between them.
    c.row = (c.row ?? 0) + 1
    const pause = c.row > 2 + 2 * random()
    if (pause) c.row = 0
    c.next = pause ? between(.75, 1.7) / eager : between(.26, .42)
  }

  function dog(c, s, people, drops, cats, dt) {
    const { pose, place: p } = c, caged = p.kind === 'hole', [mx, mz] = caged ? p.hole : p.ring ?? [c.x, c.z], reach = caged ? 0 : p.kind === 'chain' ? p.chain : 0, friend = trust.has(c.id)
    const ease = (key, aim, rate) => { pose[key] = damp(pose[key] ?? 0, aim, rate, dt) }
    c.age += dt
    c.full = max(0, c.full - dt)
    c.petted = max(0, c.petted - dt)
    c.bark = max(0, c.bark - 5.5 * dt)
    c.tug = max(0, c.tug - 1.9 * dt)
    // The one that worries it most.
    let who = null, least = Infinity
    for (const q of people) {
      // Only somebody in front of the door is heard through it.
      const d = p.kind === 'run' ? hypot(...within(c, q.x, q.z).map((v, i) => v - [q.x, q.z][i])) : hypot(q.x - mx, q.z - mz) - reach
      const loud = d * (q.pace > 3.1 ? .72 : q.crouch > .3 ? 1.5 : 1)
      if (loud < least) [who, least] = [q, loud]
    }
    // Something to eat on the ground within its reach.
    const meat = drops.find(q => eats('dog', q.k) && !eaten.has(q.id) && hypot(q.x - mx, q.z - mz) < reach + 6 && (caged ? hypot(q.x - mx, q.z - mz) < .9 : hypot(...within(c, q.x, q.z).map((v, i) => v - [q.x, q.z][i])) < .35))
    if (who && least < hears && !friend) c.bored = who.still > 1 ? min(patience + 2, c.bored + dt) : who.pace > .3 ? max(0, c.bored - 5 * dt) : c.bored
    else c.bored = 0
    const dull = c.bored > patience
    let mode = 'rest', spin = 0
    // Face the noise and bark, even at a familiar visitor's feet. Trust stays.
    if (c.alarm) {
      who = c.alarm
      if (who.by != null) c.offender = { id: who.by, until: time + 16 }
      mode = 'watch'
    } else if (c.full > 0) mode = 'eat'
    else if (meat && !caged) mode = 'fetch'
    else if (who && c.offender?.until > time && c.offender.id === who.id && least < hears) mode = 'watch'
    else if (friend) mode = who && least < (trust.get(c.id).has(who.id) ? hears : 7) ? 'greet' : 'rest'
    else if (least < (c.mode === 'rush' ? rushes + 1.6 : rushes) && !dull) mode = 'rush'
    else if (least < hears) mode = 'watch'
    if (c.listen) {
      // A visitor at the gate, a meal or a fright takes precedence over
      // a distant bark. Only a whistle can call a friendly dog over.
      const busy = c.alarm || c.petted || meat || c.full || mode === 'rush' || mode === 'greet'
      if (time >= c.listen.until || busy || !c.listen.whistle && (mode !== 'rest' || indoors(s))) c.listen = null
      else {
        who = c.listen
        mode = friend && who.whistle ? 'greet' : 'watch'
      }
    }
    // Follow along the inside of the wire. A cat that sits down eventually
    // stops being interesting, and one bark is enough for the whole pass.
    if (!caged && !c.listen && !c.alarm && !c.petted && (mode === 'rest' || mode === 'watch')) {
      const cat = cats.find(q => (q.pace > .08 || c.mode === 'trail' && c.age < 4) &&
        hypot(q.x - c.x, q.z - c.z) < (c.mode === 'trail' ? 12 : 9) && clear(c.x, c.z, q.x, q.z))
      if (cat) {
        who = cat
        mode = 'trail'
      }
    }
    // Only play after a good long quiet spell. Find room in front of the
    // kennel first, so even the outside of the turn stays clear of the walls.
    if (mode === 'rest' && !caged && !reduced && !indoors(s) && s.timeOfDay !== 'night') {
      if (c.mode === 'rest' && c.age > 18 + c.seed % 20 && !(c.playAfter > time)) {
        mode = 'chase'
        c.playAfter = time + between(50, 90)
        c.spinning = 0
      } else if (c.mode === 'chase' && c.age < 7 && (!c.spinning || c.spinning > time)) mode = 'chase'
    }
    // A rumble sends it back under cover even with a passer-by at the gate.
    if (s.weather === 'thunderstorm' && !c.alarm) {
      mode = 'rest'
      c.listen = null
    }
    if (mode !== c.mode) {
      if (mode === 'watch' && c.mode === 'rest') { c.growl = .1; c.next = .6 }
      if (mode === 'rush') { c.next = c.mode === 'rest' ? .15 : 0; c.row = 0; c.thump = .35 }
      if (mode === 'greet') say('whine', c, .8)
      c.mode = mode
      c.age = 0
    }
    if (meat && caged) dine(c, meat)

    let to = null, haste = 1.2, face = null, lie = 0, sit = 0, snarl = 0, alert = 0
    if (caged) {
      // Shut in, with nothing but its nose at the gap.
      const out = mode === 'rush' ? .33 : mode === 'watch' ? .44 : mode === 'greet' || mode === 'eat' ? .36 : 1.5
      const jab = mode === 'rush' ? .1 * c.bark : 0
      c.out = damp(c.out ?? 1.5, out - jab, mode === 'rush' ? 9 : 3, dt)
      const [x, z] = behind(p, c.out, .03 * sin(1.7 * time + c.seed))
      Object.assign(c, { x, z, y: c.sill - .15 * c.size, yaw: wrap(-p.a + (who && mode !== 'rest' ? .14 * clamp(wrap(atan2(who.x - x, who.z - z) + p.a), -1, 1) : 0)) })
      ease('lie', 1, 20)
      ease('low', 1, 20)
      snarl = mode === 'rush' ? 1 : mode === 'watch' ? .8 : 0
      if (mode === 'rush') {
        speak(c, dt, 1.2)
        c.thump = (c.thump ?? .4) - dt
        if (c.thump < 0) { c.thump = between(1.1, 2.6); say('thump', c); c.bark = max(c.bark, .7) }
      }
      ease('wags', mode === 'greet' || mode === 'eat' ? 1 : 0, 4)
      ease('eat', mode === 'eat' ? .35 : 0, 6)
    } else {
      if (mode === 'eat') { ease('eat', 1, 7); face = c.dish } else if (mode === 'fetch') {
        to = [meat.x, meat.z]
        haste = 4
        if (hypot(to[0] - c.x, to[1] - c.z) < .72) dine(c, meat)
      } else if (mode === 'greet') {
        const d = hypot(who.x - c.x, who.z - c.z)
        to = within(c, who.x + (c.x - who.x) / (d || 1) * 1.05, who.z + (c.z - who.z) / (d || 1) * 1.05)
        haste = 2.6
        face = [who.x, who.z]
        sit = c.petted > 0 || who.still > 2.5 && d < 2.2 ? 1 : 0
      } else if (mode === 'chase') {
        to = p.run ? p.run.point(0, 0) : p.kennel.point(0, 2.2)
        if (!c.spinning && hypot(c.x - to[0], c.z - to[1]) < .26) c.spinning = time + between(2, 3.2)
        if (c.spinning) {
          spin = floor(c.seed) % 2 ? 1 : -1
          haste = 4
        }
      } else if (mode === 'trail') {
        const d = hypot(who.x - c.x, who.z - c.z) || 1
        to = within(c, who.x + (c.x - who.x) / d * 1.25, who.z + (c.z - who.z) / d * 1.25)
        face = [who.x, who.z]
        haste = 3.6
        alert = 1
        if (c.age > .55 && c.age - dt <= .55 && !(c.catQuiet > time)) {
          bark(c)
          c.catQuiet = time + 22
        }
      } else if (mode === 'rush') {
        // Straight at them, though never nearer than its own length.
        const d = hypot(who.x - c.x, who.z - c.z), ahead = d < 1.35 ? c : who
        to = within(c, ahead.x + (c.x - ahead.x) / (d || 1) * (ahead === c ? 0 : 1.3), ahead.z + (c.z - ahead.z) / (d || 1) * (ahead === c ? 0 : 1.3))
        if (d < 1) to = within(c, c.x + (c.x - who.x) / d, c.z + (c.z - who.z) / d)
        // Up and down at the end of its reach.
        const w = .8 * sin(1.5 * time + c.seed), [ax, az] = [(who.z - c.z) / (d || 1), -(who.x - c.x) / (d || 1)]
        to = within(c, to[0] + ax * w, to[1] + az * w)
        haste = 6.4
        face = [who.x, who.z]
        snarl = 1
        speak(c, dt, 1.25)
      } else if (mode === 'watch') {
        face = [who.x, who.z]
        const step = p.kind === 'chain' && !dull ? .35 : 0
        to = c.listen ? p.home : indoors(s) || step ? within(c, p.home[0] + (who.x - p.home[0]) * step * .3, p.home[1] + (who.z - p.home[1]) * step * .3) : null
        haste = 1
        snarl = dull ? 0 : .75
        alert = 1
        sit = dull ? 1 : 0
      } else {
        const wet = indoors(s) || s.timeOfDay === 'night'
        to = wet ? p.inside : p.home
        haste = 1.1
        lie = 1
      }
    }
    // The growl starts low, long before it comes out.
    if (c.alarm) {
      speak(c, dt, 1)
      if ((c.wary -= dt) <= 0) c.alarm = null
    } else if (c.listen) {
      snarl = 0
      if (mode === 'watch' && c.listen.barkAt && time >= c.listen.barkAt) {
        bark(c, !c.listen.whistle)
        c.listen.barkAt = 0
        if (c.listen.replies) {
          const other = live.get(c.listen.id)
          if (other && (other.mode === 'rest' || other.listen?.id === c.id)) listen(other, c, false, c.listen.replies - 1)
        }
      }
    } else if (snarl > .5 && mode === 'watch') {
      c.growl = (c.growl ?? 0) - dt
      if (c.growl < 0) { say('growl', c); c.growl = between(1.9, 3.4) }
    } else if (dull) c.growl = 4

    if (!caged) {
      const home = to === p.inside, d = to ? hypot(to[0] - c.x, to[1] - c.z) : 0, moving = to && d > (pose.go > .2 ? .1 : .28)
      let turn = 0, want = 0
      // It gets up before it goes.
      const up = 1 - (pose.lie ?? 0), about = 1 - (pose.sit ?? 0)
      if (spin) {
        turn = spin * 5 * dt
        want = 1.8
      } else if (moving) {
        // Straight in, once it is in front of the opening.
        const dx = c.x - p.kennel.x, dz = c.z - p.kennel.z, before = abs(dx * cos(p.a) + dz * sin(p.a)) < .34 && -dx * sin(p.a) + dz * cos(p.a) > 0
        const [x, z] = home && !before && !p.kennel.contains(c.x, c.z, -.05) ? round(c, ...p.home) : p.kennel.contains(c.x, c.z, -.05) && !home ? p.home : home ? to : round(c, ...to)
        turn = wrap(atan2(x - c.x, z - c.z) - c.yaw)
        want = haste * clamp(1.5 * up - .4, 0, 1) * clamp(1.4 * about - .3, 0, 1) * (.15 + .85 * max(0, cos(turn))) * min(1, .22 + d * .9)
      } else if (home) turn = wrap(-p.a - c.yaw)
      else if (lie) turn = wrap(-p.a + .9 - c.yaw)
      else if (face) turn = wrap(atan2(face[0] - c.x, face[1] - c.z) - c.yaw)
      const quick = haste > 3 ? 8 : 3.4
      if (up > .4) c.yaw = wrap(c.yaw + clamp(turn, -quick * dt, quick * dt))
      c.speed = damp(c.speed, want, want > c.speed ? 5 : 12, dt)
      if (c.speed < .02) c.speed = 0
      const x = c.x + sin(c.yaw) * c.speed * dt, z = c.z + cos(c.yaw) * c.speed * dt, inDoor = p.kennel.contains(x, z, .3)
      const [a, b] = home || inDoor ? [x, z] : within(c, x, z)
      if (hypot(a - x, b - z) > .004 && c.speed > 2.2) {
        // The chain pulls it up short, or the wire does.
        c.tug = min(1.2, c.speed / 4)
        say(p.kind === 'chain' ? 'chain' : 'wire', c)
        c.speed = 0
      }
      c.x = a
      c.z = b
      const inside = p.kennel.contains(a, b, .02)
      c.y = damp(c.y, inside ? ground(a, b) + .06 : stand(a, b), 18, dt)
      const level = inside && snowDepth && s.season === 3 ? ground : stand
      const l = .3, slope = atan2(level(a + l * sin(c.yaw), b + l * cos(c.yaw)) - level(a - l * sin(c.yaw), b - l * cos(c.yaw)), 2 * l)
      c.pitch = damp(c.pitch, clamp(slope, -.5, .5), 8, dt)
      const settled = !moving && c.speed < .1
      if (p.kind === 'chain' && c.speed > .6 && random() < dt * 1.4) say('chain', c, .45)
      pose.gait = c.speed > 3 ? 'bound' : c.speed > 1.35 ? 'trot' : 'walk'
      pose.phase = (pose.phase + c.speed * dt / (c.size * roundLength('dog', pose.gait))) % 1
      pose.go = damp(pose.go, min(1, c.speed / .4), 10, dt)
      ease('lie', lie && settled && abs(turn) < .3 ? 1 : 0, lie ? 2.6 : 7)
      ease('sit', sit && settled ? 1 : 0, 4)
      ease('low', mode === 'watch' && !dull && !c.listen ? .55 : mode === 'rush' && settled ? .3 : 0, 5)
      // Hauled up on its hind legs.
      ease('rear', p.kind === 'chain' || p.kind === 'run' ? clamp(1.3 * c.tug - .15, 0, .8) : 0, 13)
      ease('curl', spin, 8)
      ease('wags', mode === 'greet' || mode === 'eat' || mode === 'chase' ? 1 : 0, 4)
      if (mode !== 'eat') ease('eat', 0, 7)
      ease('pant', mode === 'greet' || mode === 'chase' || friend && mode === 'rest' && s.season === 1 ? 1 : 0, 3)
    }
    pose.look = damp(pose.look, face || caged && who && mode !== 'rest' ? clamp(wrap(atan2((face?.[0] ?? who.x) - c.x, (face?.[1] ?? who.z) - c.z) - c.yaw), -1.1, 1.1) : 1.35 * spin, 6, dt)
    ease('snarl', snarl, 6)
    ease('alert', alert, 5)
    ease('doze', mode === 'rest' && c.age > 6 ? 1 : 0, .8)
    pose.bark = max(0, c.bark) ** .8
    pose.tip = c.petted > 0 ? .3 + .06 * sin(5 * time) : damp(pose.tip, 0, 6, dt)
    ease('cock', c.petted > 0 ? .8 * sin(1.3 * time) : c.listen && time < c.listen.barkAt ? 1 : 0, 6)
  }
  function dine(c, meat) {
    eaten.add(meat.id)
    cleared.push(meat.id)
    please(c, [meat.x, meat.z])
  }
  function please(c, at, by) {
    // Meat on the ground makes it friendly to all. A hand it remembers
    // gets a greeting even from further away, and a treat makes amends.
    if (!trust.has(c.id)) trust.set(c.id, new Set())
    if (by != null) {
      trust.get(c.id).add(by)
      if (c.offender?.id === by) c.offender = null
    }
    c.full = 3.4
    c.dish = at ?? [c.x + sin(c.yaw), c.z + cos(c.yaw)]
    c.bark = 0
    say('gobble', c)
  }
  // The dog that this hand could feed or pet.
  const canPet = c => trust.has(c.id) && !c.petted && c.place.kind !== 'hole'
  function reachable(q) {
    let best = null, least = Infinity
    for (const c of list) {
      const caged = c.place.kind === 'hole', [x, z] = caged ? c.place.hole : [c.x, c.z], d = hypot(x - q.x, z - q.z)
      if (d > (caged ? 2 : 2.6) || d > least || c.full > 0 || -sin(q.yaw) * (x - q.x) - cos(q.yaw) * (z - q.z) < .35 * d) continue
      least = d
      best = c
    }
    return best
  }

  return {
    whistle,
    step(s, dt, people, drops = [], cats = []) {
      sounds = []
      calls = []
      cleared = []
      close = false
      time += dt
      for (const p of places) {
        const [x, z] = p.ring ?? p.hole ?? [p.run.x, p.run.z], d = hypot(x - s.x, z - s.z), id = 'dog ' + p.id
        if (d < near && !live.has(id)) wake(p, s)
        else if (d > near + 15) live.delete(id)
      }
      list = [...live.values()]
      acrossYards(s)
      // What a friend holds out counts as well.
      for (const q of people) if (q.gave && eats('dog', q.gave)) {
        const c = reachable(q)
        if (c) please(c, [q.x, q.z], q.id)
      }
      for (const c of list) {
        c.pose.time = time
        dog(c, s, people, drops, cats, dt)
        close ||= (c.mode !== 'rest' || c.speed > .1) && hypot(c.x - s.x, c.z - s.z) < 60
      }
      return list.length > 0
    },
    action(s, accepts) {
      if (s.mode !== 'walk') return null
      const c = reachable(s)
      return c && (canPet(c) || (accepts ? accepts('dog') : eats('dog', s.food))) ? c : null
    },
    feed(s, food = s.food, expected) {
      const c = reachable(s)
      if (!c || expected && c !== expected || !eats('dog', food)) return null
      please(c, c.place.kind === 'hole' ? null : [s.x, s.z], 'me')
      return c
    },
    canPet,
    pet(c) {
      if (!canPet(c)) return false
      c.petted = 3.2
      say('whine', c, .6)
      return true
    },
    friendly: c => trust.has(c.id),
    explore(land) { open = land.open; for (const c of live.values()) if (c.ring) c.room = room(c.place) },
    blocks: (x, z) => list.some(c => c.place.kind !== 'hole' && hypot(c.x - x, c.z - z) < 1 && [-.2, .25].some(l => hypot(c.x + sin(c.yaw) * l - x, c.z + cos(c.yaw) * l - z) < .36)),
    get list() { return list }, get sounds() { return sounds }, get calls() { return calls }, get cleared() { return cleared }, get close() { return close },
  }
}
