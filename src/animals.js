// The animals around the walker. All but the cows are shy: whoever walks up to them sees them
// go, and whoever stands still sees them come back. With something they like in the hand, the
// squirrel, the hedgehog and the cows come by themselves.
import { animals, coatOf, eats, elkOut, gardenRound, hiding, homeIn, homes, isAbout } from './animalPlan.js'
import { homeSquares } from './birdPlan.js'
import { roundLength, stillness, strides } from './animalPose.js'
import { herdMiddle, herdSize, herdSpot } from './herdPlan.js'
import { dayOf } from './snakePlan.js'
import { coatNames } from './animalCoats.js'
import { trackPace } from './walkerPace.js'
import { inRange } from './disturbance.js'
import { animalFloor } from './snowDepth.js'

const { PI, abs, atan2, cos, exp, floor, hypot, max, min, sin, sqrt } = Math
const wrap = a => atan2(sin(a), cos(a))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)
const clamp = (v, a, b) => max(a, min(b, v))
const rest = 80
// How long the squirrel sits on the hand, and the leaps there and back.
export const onHand = { up: .42, stay: 6.5, down: .4 }

// Mark only those present at the impact. The next step gives each animal a
// chance to interrupt its meal, run or call out through its usual behaviour.
export function startle(list, event) {
  for (const c of list) if (inRange(c, event)) {
    c.alarm = event
    c.wary = event.kind === 'blast' ? 3 : 1.5
  }
}

// `where` tells whether a spot suits a kind, `trees` holds every tree, `edges` are the places
// for an elk and `clear` whether the way is free of houses. `stem` gives the middle and the radius of a
// trunk at any height.
export function wildlife({ ground, snowDepth, where = () => true, trees, edges = () => [], clear = () => true, trunk = tall => .012 * tall + .19, stem = (x, z) => () => ({ x, z, r: .17 }), random = Math.random, now = Date.now }) {
  const live = new Map(), gone = new Map(), last = new Map()
  let open = () => true, drawn, list = [], time = 0, setting, asked, sounds = [], close = false, herder = null, elks, held = null
  const between = (a, b) => a + (b - a) * random()
  // Most spots are ruled out by the kind of land, and that is much quicker to tell than what stands in the way.
  const free = (x, z, kind) => where(x, z, kind) && open(x, z)

  function animal(kind, id, x, z, seed) {
    const c = { kind, id, x, y: 0, z, lift: 0, yaw: 2 * PI * random(), pitch: 0, speed: 0, seed: 40 * seed, home: { x, z }, mode: 'rest', age: 0, wait: between(1, 4), size: 1, seen: 1, up: null, ahead: null, pose: stillness(), goal: null }
    c.pose.seed = c.seed
    stand(c)
    live.set(id, c)
    return c
  }
  const become = (c, mode, wait = 0) => Object.assign(c, { mode, age: 0, wait })

  // Behind the walker's back or far off, so that nothing appears out of thin air.
  function hidden(p, s, least) {
    const d = hypot(p.x - s.x, p.z - s.z)
    return d > least || d > 13 && (sin(s.yaw) * (s.x - p.x) + cos(s.yaw) * (s.z - p.z)) / d < .1
  }
  function nearestTree(x, z, r, wish = () => 0) {
    let best = null, least = Infinity
    trees.each(x, z, r, (a, b, tall) => {
      const d = hypot(a - x, b - z)
      if (tall < 8 || d > r) return
      const cost = d + wish(a, b)
      if (cost < least) {
        least = cost
        best = { x: a, z: b, tall }
      }
    })
    const at = best && stem(best.x, best.z)
    return at ? { ...best, y: ground(best.x, best.z), r: at(.25).r, at } : null
  }
  function gather(s, fresh) {
    for (const kind in homes) {
      if (!isAbout(kind, s)) continue
      const { cell } = homes[kind], { sight, shy } = animals[kind]
      for (const [a, b] of homeSquares(s, cell, sight)) {
        const id = `${kind} ${a} ${b}`
        if (live.has(id) || time < (gone.get(id) ?? 0)) continue
        const p = homeIn(kind, a, b, s, free)
        if (!p) continue
        const d = hypot(p.x - s.x, p.z - s.z)
        if (d > sight || !(fresh ? d > shy + 3 : hidden(p, s, .62 * sight))) continue
        const c = animal(kind, id, p.x, p.z, p.seed)
        if (p.garden) {
          c.gardenStop = 1
          c.yaw = atan2(gardenRound[1].x - c.x, gardenRound[1].z - c.z)
        }
        if (kind === 'squirrel') {
          const tree = nearestTree(p.x, p.z, 16)
          if (!tree) live.delete(id)
          else climbOn(c, tree, between(.8, 2.6), 2 * PI * random())
        }
        if (kind === 'hare' && hiding(s)) become(c, 'form')
      }
    }
    if (isAbout('elk', s)) {
      const day = dayOf(now())
      if (elks?.day !== day) elks = { day, out: elkOut(edges(), day) }
      for (const p of elks.out) {
        if (live.has(p.id) || time < (gone.get(p.id) ?? 0)) continue
        const d = hypot(p.x - s.x, p.z - s.z)
        if (d < animals.elk.sight && (fresh ? d > 45 : hidden(p, s, 120))) {
          const c = animal('elk', p.id, p.x, p.z, p.seed)
          Object.assign(c, { to: p.to, bull: p.seed < .5, yaw: p.to + between(1.2, 2) * (random() < .5 ? -1 : 1) })
        }
      }
    }
  }
  function herd(s, clock) {
    const mid = herdMiddle(clock), here = isAbout('cow', s) && hypot(mid.x - s.x, mid.z - s.z) < animals.cow.sight
    if (!here) {
      if (herder) for (let i = 0; i < herdSize; i++) live.delete('cow ' + i)
      herder = null
      return
    }
    if (herder) return
    herder = { ...herdSpot(herdSize, clock), yaw: 0, speed: 0 }
    herder.yaw = atan2(herder.dx, herder.dz)
    for (let i = 0; i < herdSize; i++) {
      const p = herdSpot(i, clock), c = animal('cow', 'cow ' + i, p.x, p.z, i / herdSize)
      Object.assign(c, { order: i, coat: coatNames[[0, 1, 0, 2, 1, 0, 3, 0, 1][i]], yaw: atan2(p.dx, p.dz), size: .94 + .1 * ((i * .37) % 1) })
    }
  }

  // ----- Getting about -----
  function face(c, x, z, rate, dt) {
    const turn = wrap(atan2(x - c.x, z - c.z) - c.yaw)
    c.yaw = wrap(c.yaw + clamp(turn, -rate * dt, rate * dt))
    return abs(turn)
  }
  // Round the trunks in the way.
  function aside(c, x, z, reach, wide) {
    let turn = 0
    trees?.each(c.x, c.z, reach, (a, b, tall) => {
      const dx = a - c.x, dz = b - c.z, ahead = dx * sin(c.yaw) + dz * cos(c.yaw), off = dx * cos(c.yaw) - dz * sin(c.yaw), room = trunk(tall) + wide
      if (ahead > 0 && ahead < reach && abs(off) < room) turn += (off > 0 ? -1 : 1) * (1 - abs(off) / room) * (1.4 - ahead / reach)
    })
    return turn
  }
  // The ground under the feet follows the snow, but tree trunks still
  // start on the soil. The animal's stride supplies the lift on each leap.
  let eye
  const snowFloor = (x, z, kind, y = ground(x, z)) => animalFloor(snowDepth, eye, x, z, y, kind)
  function stand(c, dt = Infinity) {
    const y = ground(c.x, c.z)
    c.lift = damp(c.lift, (drawn?.(c.x, y, c.z) ?? y) - y, 13, dt)
    c.y = y + c.lift
    if (eye) c.y = max(c.y, snowFloor(c.x, c.z, c.kind, y))
  }
  function walk(c, dt, want, quick, gait) {
    c.speed = damp(c.speed, want, quick, dt)
    if (c.speed < .004) c.speed = 0
    c.x += sin(c.yaw) * c.speed * dt
    c.z += cos(c.yaw) * c.speed * dt
    stand(c, dt)
    const { pose } = c, full = strides[c.kind][gait] ? gait : Object.keys(strides[c.kind])[0]
    pose.gait = full
    const phase = pose.phase + c.speed * dt / roundLength(c.kind, full)
    // The two hind feet land half a stride apart in both the walk and trot.
    if (c.kind === 'elk' && c.mode === 'leave' && c.speed > .5 && c.seen > .4 && floor(phase * 2) !== floor(pose.phase * 2)) {
      sounds.push({ name: 'hoof', x: c.x, y: c.y, z: c.z })
    }
    pose.phase = phase % 1
    pose.go = damp(pose.go, min(1, c.speed / ({ squirrel: .5, hedgehog: .08, hare: full === 'bound' ? 2 : .3, elk: .5, cow: .35 })[c.kind]), 9, dt)
    slope(c, dt)
  }
  function slope(c, dt) {
    const l = { squirrel: .06, hedgehog: .07, hare: .2, elk: .75, cow: .75 }[c.kind]
    const dx = sin(c.yaw) * l, dz = cos(c.yaw) * l
    const a = eye ? snowFloor(c.x + dx, c.z + dz, c.kind) : ground(c.x + dx, c.z + dz)
    const b = eye ? snowFloor(c.x - dx, c.z - dz, c.kind) : ground(c.x - dx, c.z - dz)
    c.pitch = damp(c.pitch, clamp(atan2(a - b, 2 * l), -.7, .7), 8, dt)
  }
  const ease = (c, key, to, rate, dt) => { c.pose[key] = damp(c.pose[key], to, rate, dt) }
  function regard(c, p, much, dt) {
    ease(c, 'look', p ? clamp(wrap(atan2(p.x - c.x, p.z - c.z) - c.yaw), -1.25, 1.25) * much : 0, 5, dt)
  }
  function nearest(c, people, test = () => true) {
    let best = null, least = Infinity
    for (const p of people) {
      const d = hypot(p.x - c.x, p.z - c.z)
      if (d < least && test(p, d)) {
        least = d
        best = p
      }
    }
    return best
  }
  // How close this one lets somebody come just now.
  function shyOf(c, p) {
    const { shy } = animals[c.kind]
    if (eats(c.kind, p.food) && p.pace < 2.2) return (p.pace < .35 ? .1 : .35) * shy
    return shy * p.stepReach * (p.pace > 5 ? 2.3 : p.pace > .35 ? 1 : .42) * (p.crouch > .3 ? .6 : 1)
  }

  // ----- The squirrel -----
  function climbOn(c, tree, h, a, way = 1) {
    Object.assign(c, { tree, h, a, way, goal: null, speed: 0 })
    become(c, 'trunk', between(1, 5))
    cling(c)
  }
  function cling(c) {
    const { tree } = c, { x, z, r } = tree.at(c.h), n = [sin(c.a), 0, cos(c.a)]
    c.x = x + n[0] * (r + .004)
    c.y = tree.y + c.h
    c.z = z + n[2] * (r + .004)
    c.up = n
    // It turns round by way of the side.
    const side = sqrt(max(0, 1 - c.way * c.way))
    c.ahead = [n[2] * side, c.way, -n[0] * side]
  }
  function squirrel(c, s, people, dt) {
    if (c.alarm && c === held) drop(c, people.find(p => p.id === c.guest))
    const { pose } = c, scare = c.alarm || c.mode !== 'hand' && c.mode !== 'leap' && nearest(c, people, (p, d) => d < shyOf(c, p) && !(c.mode === 'trunk' && c.h > 4.5))
    const host = !scare && nearest(c, people, (p, d) => eats('squirrel', p.food) && p.still > 1.1 && d < 38)
    ease(c, 'cling', c.mode === 'trunk' ? 1 : 0, 12, dt)
    ease(c, 'flick', c.mode === 'trunk' && c.wait > 0 && sin(.8 * time + c.seed) > .5 || c.mode === 'flee' ? 1 : 0, 6, dt)
    if (c.mode === 'trunk') {
      ease(c, 'sit', 0, 9, dt)
      ease(c, 'eat', 0, 9, dt)
      if (scare && !c.fled && (c.goal === null || c.goal < 5)) {
        // Up, and round to the far side of the trunk.
        c.goal = between(5.5, 8)
        c.fled = true
        c.wait = 0
        sounds.push({ name: 'scratch', x: c.x, y: c.y, z: c.z })
      }
      const from = scare || c.fled && nearest(c, people, (p, d) => d < 16)
      if (from) c.a = wrap(c.a + clamp(wrap(atan2(c.tree.x - from.x, c.tree.z - from.z) - c.a), -2.4 * dt, 2.4 * dt))
      if (c.goal !== null) {
        const way = Math.sign(c.goal - c.h) || 1, quick = c.fled ? 2.6 : 1.1, jerk = c.fled || sin(9 * time + c.seed) > -.35 ? 1 : 0
        c.h += way * min(abs(c.goal - c.h), quick * jerk * dt)
        // Step off a trunk when the paws reach the snow, even if the
        // usual last quarter metre of bark is buried.
        if (eye && c.goal < .3 && c.tree.y + c.h <= snowFloor(c.x, c.z, c.kind)) return down(c)
        pose.phase = (pose.phase + quick * jerk * dt / .42) % 1
        pose.go = damp(pose.go, jerk, 12, dt)
        c.way = clamp(c.way + 7 * dt * way, -1, 1)
        if (abs(c.goal - c.h) < .02) {
          c.goal = null
          c.wait = c.fled ? between(9, 15) : between(1, 5)
          if (c.h < .3) return down(c)
        }
      } else {
        pose.go = damp(pose.go, 0, 10, dt)
        c.wait -= dt
        regard(c, null, 0, dt)
        pose.tip = .35 * sin(.9 * time + c.seed) ** 3
        if (host && !scare) c.wait = min(c.wait, c.fled ? 2.5 : .5)
        if (c.wait < 0 && !scare) {
          const near = nearest(c, people, (p, d) => (d < 3 || d < 8 && p.still < 9) && !eats('squirrel', p.food))
          c.fled = false
          c.goal = near ? between(3, 5.5) : host || random() < .55 ? .25 : between(.6, 3.4)
        }
      }
      return cling(c)
    }
    if (c.mode === 'leap') return leap(c, s, people, dt)
    if (c.mode === 'hand') return sitOnHand(c, s, people, dt)
    // On the ground everything goes by leaps, with a stop after a few of them.
    const away = scare || c.mode === 'flee'
    if (scare && c.mode !== 'flee') {
      become(c, 'flee')
      c.to = nearestTree(c.x, c.z, 32, (a, b) => 1.3 * max(0, 9 - hypot(a - scare.x, b - scare.z)))
      sounds.push({ name: 'rustle', x: c.x, y: c.y, z: c.z })
    }
    let goal = null, quick = 2.1
    if (away) {
      quick = animals.squirrel.pace
      if (!c.to) return void (c.lost = true)
      goal = c.to
    } else if (c.mode === 'carry') goal = c.to
    else if (host) {
      // A little to the right, where the hand is, just out of reach at first.
      const near = c.near ? .62 : 1.05, a = host.yaw - .3 + PI, x = host.x + near * sin(a), z = host.z + near * cos(a)
      goal = hypot(x - c.x, z - c.z) > .16 ? { x, z } : null
      c.host = host
    } else {
      c.host = null
      c.known = 0
      c.near = false
      if (c.mode !== 'forage') become(c, 'forage', between(1, 3))
      if (c.age > 38 && !c.goal) {
        c.to = nearestTree(c.x, c.z, 20)
        if (c.to) become(c, 'carry')
      }
      if (!c.goal && (c.wait -= dt) < 0) for (let go = 0; go < 5 && !c.goal; go++) {
        const a = 2 * PI * random(), d = between(1, 6), x = c.home.x + d * sin(a), z = c.home.z + d * cos(a)
        if (free(x, z, 'squirrel')) c.goal = { x, z }
      }
      goal = c.goal
    }
    c.up = null
    if (goal) {
      const d = hypot(goal.x - c.x, goal.z - c.z), tree = goal.r, turn = face(c, goal.x, goal.z, 9, dt)
      if (!tree) c.yaw += aside(c, c.x, c.z, .7, .1) * 6 * dt
      c.burst = (c.burst ?? 0) - dt
      if (c.burst < -(away ? .02 : host ? .25 : .7) * (1 + sin(c.seed + 3 * time))) c.burst = between(.5, 1.1)
      walk(c, dt, (away || c.burst > 0 || d < .3) && turn < 1.2 ? min(quick, .4 + 3.5 * d) : 0, 14, 'bound')
      ease(c, 'sit', c.speed < .15 && !away && c.burst < 0 ? .75 : 0, 12, dt)
      ease(c, 'eat', 0, 9, dt)
      if (tree && d < tree + .14) {
        climbOn(c, goal, eye ? max(.22, c.y - goal.y) : .22, atan2(c.x - goal.x, c.z - goal.z))
        c.goal = away ? between(5.5, 8) : between(1.4, 4)
        c.fled = !!away
        c.wait = 0
        if (away) sounds.push({ name: 'scratch', x: c.x, y: c.y, z: c.z })
      } else if (!tree && d < .14) {
        c.goal = null
        c.wait = between(2.5, 7)
      }
      return
    }
    // Sitting up: it eats what it has found, or looks at the hand with the seeds.
    walk(c, dt, 0, 14, 'bound')
    if (host) {
      // After a while it dares to come right up.
      c.known = (c.known ?? 0) + dt
      if (c.known > 2.5) c.near = true
      face(c, host.x, host.z, 5, dt)
    }
    ease(c, 'sit', 1, 9, dt)
    ease(c, 'eat', host ? 0 : c.wait > 1 ? 1 : 0, 8, dt)
    ease(c, 'alert', host ? 1 : 0, 5, dt)
    regard(c, host, .6, dt)
    pose.tip = host ? -.32 : 0
  }
  function down(c) {
    const { a, tree } = c
    c.x = tree.x + sin(a) * (tree.r + .16)
    c.z = tree.z + cos(a) * (tree.r + .16)
    stand(c)
    Object.assign(c, { yaw: a, up: null, ahead: null, home: { x: c.x, z: c.z }, goal: null, tree: null })
    become(c, 'forage', between(.3, 1))
  }
  // Up on the hand of whoever offered. It is drawn there, so it moves with the arm.
  function leap(c, s, people, dt) {
    const p = people.find(p => p.id === c.guest)
    if (!p || p.pace > 3) return drop(c, p)
    ease(c, 'go', 1, 20, dt)
    ease(c, 'sit', 0, 14, dt)
    c.pose.phase = .15
    c.up = null
    if (c.age > onHand.up) become(c, 'hand')
  }
  function sitOnHand(c, s, people, dt) {
    const p = people.find(p => p.id === c.guest)
    c.pose.go = damp(c.pose.go, 0, 16, dt)
    ease(c, 'sit', 1, 12, dt)
    ease(c, 'eat', c.age > .5 ? 1 : 0, 8, dt)
    c.pose.tip = .1 * sin(1.7 * time)
    c.pose.look = .35 * sin(.8 * time) ** 3
    if (!p) return drop(c)
    // Keep its hearing with the hand even if the walker has moved.
    c.x = p.x - sin(p.yaw - .3) * .5
    c.z = p.z - cos(p.yaw - .3) * .5
    c.y = p.y + 1.15 - .45 * p.crouch
    if (c.age > .6 && floor(c.age * 1.1) !== floor((c.age - dt) * 1.1)) sounds.push({ name: 'gnaw', x: p.x, y: p.y + 1.2, z: p.z })
    if (c.age > onHand.stay || p.pace > 2.6) drop(c, p)
  }
  function drop(c, p) {
    held = null
    if (p) {
      c.x = p.x - sin(p.yaw - .3) * .75
      c.z = p.z - cos(p.yaw - .3) * .75
      c.yaw = p.yaw + PI
    }
    stand(c)
    c.fall = p ? { left: onHand.down, high: 1.15 - .45 * p.crouch } : null
    c.home = { x: c.x, z: c.z }
    c.known = 0
    c.near = false
    c.to = nearestTree(c.x, c.z, 24)
    become(c, c.to ? 'carry' : 'forage', 2)
  }

  // ----- The hedgehog -----
  // Scurry back under the garden wire or into cover by the nearest trunk.
  // When the way is blocked, curl up where it is.
  function shelter(c, dt) {
    const p = c.cover, d = p && hypot(p.x - c.x, p.z - c.z)
    if (!p || d < (p.r ?? 0) + .18 || !open(c.x + .2 * (p.x - c.x) / d, c.z + .2 * (p.z - c.z) / d)) {
      c.cover = null
      return hedgehog(c, [], dt)
    }
    if (c.mode !== 'shelter') become(c, 'shelter')
    const turn = face(c, p.x, p.z, 3, dt)
    walk(c, dt, turn < .7 ? .52 : 0, 8, 'walk')
    ease(c, 'ball', 0, 6, dt)
    ease(c, 'tip', -.15, 6, dt)
  }
  function hedgehog(c, people, dt) {
    const scare = c.alarm || nearest(c, people, (p, d) => d < shyOf(c, p)), host = !scare && nearest(c, people, (p, d) => eats('hedgehog', p.food) && p.still > 1.6 && d < 9)
    if (scare && c.mode !== 'ball') {
      become(c, 'ball', 3.2)
      sounds.push({ name: 'huff', x: c.x, y: c.y, z: c.z })
    }
    ease(c, 'ball', c.mode === 'ball' ? 1 : 0, c.mode === 'ball' ? 9 : 2.2, dt)
    if (c.mode === 'ball') {
      walk(c, dt, 0, 16, 'walk')
      // It waits until nothing has moved near it for a while.
      if (scare) c.wait = 3.2
      else if ((c.wait -= dt) < 0) become(c, 'rest', 1.5)
      return
    }
    if (c.mode === 'eat') {
      walk(c, dt, 0, 12, 'walk')
      ease(c, 'tip', -.3 + .12 * sin(9 * time), 9, dt)
      if (floor(c.age * .8) !== floor((c.age - dt) * .8)) sounds.push({ name: 'snuffle', x: c.x, y: c.y, z: c.z })
      if (c.age > 7) become(c, 'rest', 2)
      return
    }
    let goal = c.goal, quick = .17
    if (host) {
      const a = host.yaw + PI, x = host.x + .62 * sin(a), z = host.z + .62 * cos(a)
      // An outstretched hand can be on the other side of the garden wire.
      const d = hypot(x - c.x, z - c.z)
      goal = d > .2 && (c.gardenStop == null || open(c.x + .2 * (x - c.x) / d, c.z + .2 * (z - c.z) / d)) ? { x, z } : null
      c.goal = null
      c.host = host
      quick = .34
    } else {
      c.host = null
      if (!goal && (c.wait -= dt) < 0) {
        if (c.gardenStop != null) {
          goal = c.goal = gardenRound[c.gardenStop]
          c.age = 0
        } else {
          const a = c.yaw + between(-1.5, 1.5), d = between(1, 4), x = c.x + d * sin(a), z = c.z + d * cos(a), far = hypot(x - c.home.x, z - c.home.z) > 13
          if (far) goal = c.goal = { ...c.home }
          else if (free(x, z, 'hedgehog')) goal = c.goal = { x, z }
          else c.yaw = wrap(c.yaw + .8)
        }
      }
    }
    if (goal) {
      const turn = face(c, goal.x, goal.z, 1.9, dt)
      c.yaw += aside(c, c.x, c.z, .8, .14) * 3 * dt
      walk(c, dt, turn < 1 ? quick : .05, 6, 'walk')
      if (floor(c.age * .45) !== floor((c.age - dt) * .45)) sounds.push({ name: 'snuffle', x: c.x, y: c.y, z: c.z })
      if (hypot(goal.x - c.x, goal.z - c.z) < .12 || c.goal && c.age > 40) {
        if (c.gardenStop != null && c.goal) c.gardenStop = (c.gardenStop + 1) % gardenRound.length
        c.goal = null
        become(c, 'rest', between(1.5, 5))
      }
    } else {
      walk(c, dt, 0, 8, 'walk')
      if (host) face(c, host.x, host.z, 2, dt)
    }
    const sniff = c.gardenStop != null && !host && !goal && c.wait < 1.5
    if (sniff && c.wait + dt >= 1.5) sounds.push({ name: 'snuffle', x: c.x, y: c.y, z: c.z })
    ease(c, 'tip', goal ? -.05 : host ? .22 : sniff ? -.32 + .13 * sin(11 * time) : -.18, 4, dt)
    ease(c, 'look', goal ? 0 : .5 * sin(.8 * time + c.seed), 4, dt)
  }

  // ----- The hare -----
  function hare(c, people, dt) {
    const { pose } = c, lies = c.mode === 'form', scare = c.alarm || nearest(c, people, (p, d) => d < shyOf(c, p) * (lies ? .34 : 1)), wary = !lies && nearest(c, people, (p, d) => d < 2.3 * shyOf(c, p) + 6)
    if (c.mode === 'flee') {
      // Away in a zigzag, faster than anybody could follow.
      const from = c.alarm || nearest(c, people), side = .75 * sin(c.age * 3.1 + c.seed)
      let way = from ? atan2(c.x - from.x, c.z - from.z) : c.yaw
      if (c.bend === undefined || (c.look2 = (c.look2 ?? 0) - dt) < 0) {
        c.look2 = .3
        c.bend = [0, .5, -.5, 1, -1, 1.6, -1.6].find(b => {
          const x = c.x + 9 * sin(way + b), z = c.z + 9 * cos(way + b)
          return open(x, z) && clear(c.x, c.z, x, z)
        }) ?? 2.4
      }
      way += c.bend + side
      c.yaw = wrap(c.yaw + clamp(wrap(way - c.yaw), -5 * dt, 5 * dt) + aside(c, c.x, c.z, 4, .35) * 7 * dt)
      walk(c, dt, animals.hare.pace * (c.age > 5 ? .8 : 1), 5, 'bound')
      for (const [key, to] of [['crouch', 0], ['sit', 0], ['eat', 0], ['alert', 0], ['look', 0]]) ease(c, key, to, 14, dt)
      if (c.age > 6) c.seen = max(0, c.seen - dt / 1.5)
      if (c.seen <= 0) c.lost = true
      return
    }
    if (scare) {
      become(c, 'flee')
      c.goal = null
      sounds.push({ name: 'bound', x: c.x, y: c.y, z: c.z })
      return
    }
    if (lies) {
      walk(c, dt, 0, 10, 'walk')
      ease(c, 'crouch', 1, 6, dt)
      regard(c, null, 0, dt)
      return
    }
    if (wary) {
      if (c.mode !== 'listen') become(c, 'listen')
      c.wait = 2.5
    } else if (c.mode === 'listen' && (c.wait -= dt) < 0) become(c, 'rest', between(1, 3))
    const up = c.mode === 'listen' || c.wait > 0 && sin(.27 * time + c.seed) > .72
    if (c.mode !== 'listen' && !c.goal && (c.wait -= dt) < 0) {
      const a = c.yaw + between(-1.2, 1.2), d = between(.6, 3), x = c.x + d * sin(a), z = c.z + d * cos(a)
      if (hypot(x - c.home.x, z - c.home.z) > 16) c.goal = { ...c.home }
      else if (free(x, z, 'hare')) c.goal = { x, z }
      else c.yaw += 1
      c.wait = between(2, 7)
    }
    if (c.goal && c.mode !== 'listen') {
      const turn = face(c, c.goal.x, c.goal.z, 3, dt)
      walk(c, dt, turn < .9 ? .5 : 0, 7, 'walk')
      if (hypot(c.goal.x - c.x, c.goal.z - c.z) < .2) c.goal = null
    } else walk(c, dt, 0, 9, 'walk')
    ease(c, 'sit', up && !c.goal ? 1 : 0, 5, dt)
    ease(c, 'alert', up ? 1 : 0, 6, dt)
    ease(c, 'crouch', 0, 5, dt)
    ease(c, 'eat', !up && !c.goal ? 1 : 0, 5, dt)
    regard(c, wary, .8, dt)
    pose.tip = 0
  }

  // ----- The elk -----
  function elk(c, people, dt) {
    const near = nearest(c, people), d = near ? hypot(near.x - c.x, near.z - c.z) : Infinity, shy = near ? shyOf(c, near) : 0
    // A quiet walker cannot mask a louder companion farther away.
    const scare = d < shy ? near : near?.stepReach < 1 && nearest(c, people, (p, distance) => distance < shyOf(c, p))
    if (c.mode !== 'leave' && (c.alarm || scare)) {
      become(c, 'leave')
      c.hurry = !!c.alarm || scare.pace > 4 || d < 20
      c.from = { x: c.x, z: c.z }
    }
    if (c.mode === 'leave') {
      const way = c.to + .35 * sin(.4 * c.age + c.seed), far = hypot(c.x - c.from.x, c.z - c.from.z)
      c.yaw = wrap(c.yaw + clamp(wrap(way - c.yaw), -1.1 * dt, 1.1 * dt) + aside(c, c.x, c.z, 6, .8) * 1.9 * dt)
      const trots = c.hurry || d < 26
      walk(c, dt, trots ? animals.elk.pace : 1.7, 1.6, trots ? 'trot' : 'walk')
      ease(c, 'eat', 0, 4, dt)
      ease(c, 'alert', .4, 2, dt)
      regard(c, null, 0, dt)
      // Between the trunks it is soon lost from sight.
      c.seen = clamp(1 - (far - 42) / 16, 0, 1)
      if (c.seen <= 0) c.lost = true
      return
    }
    const sees = d < 2.2 * shy + 14
    if (sees) c.watch = 3.5
    else c.watch = (c.watch ?? 0) - dt
    const up = c.watch > 0
    if (!up && !c.goal && (c.wait -= dt) < 0) {
      const a = c.to + PI / 2 * (random() < .5 ? -1 : 1) + between(-.4, .4), l = between(2, 6), x = c.x + l * sin(a), z = c.z + l * cos(a)
      if (hypot(x - c.home.x, z - c.home.z) < 15 && free(x, z, 'elk')) c.goal = { x, z }
      c.wait = between(6, 16)
    }
    if (c.goal && !up) {
      face(c, c.goal.x, c.goal.z, .8, dt)
      c.yaw += aside(c, c.x, c.z, 3, .8) * dt
      walk(c, dt, .75, 1.6, 'walk')
      if (hypot(c.goal.x - c.x, c.goal.z - c.z) < .7) c.goal = null
    } else walk(c, dt, 0, 2.4, 'walk')
    ease(c, 'eat', up || c.goal ? 0 : sin(.21 * time + c.seed) > -.5 ? 1 : 0, 1.8, dt)
    ease(c, 'alert', up ? 1 : 0, 3, dt)
    regard(c, up ? near : null, 1, dt)
  }

  // ----- The cows -----
  const trunkOfCow = [-.75, 0, .75]
  function cow(c, people, clock, dt) {
    const spot = herdSpot(c.order, clock), near = nearest(c, people), d = near ? hypot(near.x - c.x, near.z - c.z) : Infinity
    const host = c.alarm ? null : nearest(c, people, (p, far) => eats('cow', p.food) && p.still > 1 && far < 16)
    let goal = spot, room = .7
    c.host = host
    if (host && c.mode !== 'eat') {
      // Two or three come up, each from its own side. The others stay where they are.
      const far = o => hypot(o.x - host.x, o.z - host.z), herd = list.filter(o => o.kind === 'cow' && o !== c), taken = herd.filter(o => o.seat !== undefined).map(o => o.seat)
      if (c.seat === undefined && taken.length < 3 && !herd.some(o => o.seat === undefined && far(o) < far(c))) {
        const from = atan2(c.x - host.x, c.z - host.z)
        c.seat = from + [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6, 2.2, -2.2, 3].find(a => taken.every(b => abs(wrap(from + a - b)) > 1.05))
      }
      if (c.seat !== undefined) {
        goal = { x: host.x + 2.2 * sin(c.seat), z: host.z + 2.2 * cos(c.seat) }
        room = .25
      } else c.host = null
    }
    if (!host) c.seat = undefined
    if (c.mode === 'eat' && (c.alarm || c.age > 5)) become(c, 'rest')
    const far = hypot(goal.x - c.x, goal.z - c.z), at = atan2(goal.x - c.x, goal.z - c.z)
    // Somebody in the way is let past.
    const ahead = near && d < 2.6 && !c.host && abs(wrap(atan2(near.x - c.x, near.z - c.z) - c.yaw)) < .9
    // First the head comes up, then the feet go.
    const wants = far > (c.speed > .1 ? room : room + 1.1) && !ahead && c.mode !== 'eat', moves = wants && (c.speed > .1 || c.pose.eat < .3)
    let turn = moves ? wrap(at - c.yaw) : c.host ? wrap(atan2(c.host.x - c.x, c.host.z - c.z) - c.yaw) : 0
    if (abs(turn) < .06) turn = 0
    c.yaw = wrap(c.yaw + clamp(turn, -.75 * dt, .75 * dt) + (moves ? aside(c, c.x, c.z, 4, .7) * dt : 0))
    walk(c, dt, moves ? clamp(.35 * far, .3, far > 14 ? 1.7 : 1.15) * max(.25, cos(clamp(turn, -1.4, 1.4))) : 0, 1.8, 'walk')
    // They give way to one another and to people along the whole of the body.
    const give = (x, z, room) => {
      const gap = hypot(x, z)
      if (gap > room || gap < .01) return
      c.x += x / gap * (room - gap) * min(1, 2 * dt)
      c.z += z / gap * (room - gap) * min(1, 2 * dt)
    }
    for (const l of trunkOfCow) {
      const x = c.x + sin(c.yaw) * l, z = c.z + cos(c.yaw) * l
      for (const o of list) if (o.kind === 'cow' && o !== c && hypot(c.x - o.x, c.z - o.z) < 3.2) for (const m of trunkOfCow) give(x - o.x - sin(o.yaw) * m, z - o.z - cos(o.yaw) * m, 1.05)
      if (near && d < 3) give(x - near.x, z - near.z, .85)
    }
    const looks = c.alarm || (near && d < 9 && (d < 4 || sin(.3 * time + c.seed) > .2) ? near : null)
    ease(c, 'eat', c.mode === 'eat' || !wants && !c.host && !looks && c.speed < .1 && sin(.13 * time + 2.3 * c.seed) > -.75 ? c.mode === 'eat' ? .12 : 1 : 0, 1.6, dt)
    ease(c, 'alert', looks || c.host ? 1 : 0, 2.4, dt)
    regard(c, c.host ?? looks, .85, dt)
    c.pose.tip = c.host && c.mode !== 'eat' ? -.12 : 0
    if (c.order === 0) {
      // The bell rings with every other step, and now and then while grazing.
      c.ring = (c.ring ?? 0) + dt * (c.speed > .2 ? 1.15 : .22)
      if (c.ring > 1) {
        c.ring -= 1 + .35 * random()
        sounds.push({ name: 'bell', x: c.x, y: c.y + 1, z: c.z })
      }
    }
    if (c.pose.eat > .8 && random() < .22 * dt) sounds.push({ name: 'grazing', x: c.x, y: c.y, z: c.z })
  }
  function drive(clock, dt) {
    const p = herdSpot(herdSize, clock), far = hypot(p.x - herder.x, p.z - herder.z), go = far > (herder.speed > .1 ? .3 : 1.2)
    if (far > 40) Object.assign(herder, { x: p.x, z: p.z })
    herder.speed = damp(herder.speed, go ? clamp(.7 * far, .3, 1.35) : 0, 3, dt)
    const mid = herdMiddle(clock), at = go ? atan2(p.x - herder.x, p.z - herder.z) : atan2(mid.x - herder.x, mid.z - herder.z)
    herder.yaw = wrap(herder.yaw + clamp(wrap(at - herder.yaw), -1.6 * dt, 1.6 * dt))
    herder.x += sin(herder.yaw) * herder.speed * dt
    herder.z += cos(herder.yaw) * herder.speed * dt
    herder.y = ground(herder.x, herder.z)
  }

  const acts = { squirrel, hedgehog: (c, s, people, dt) => hedgehog(c, people, dt), hare: (c, s, people, dt) => hare(c, people, dt), elk: (c, s, people, dt) => elk(c, people, dt) }
  function step(s, dt, others = [], clock = now() / 1000) {
    sounds = []
    close = false
    if (s.mode !== 'walk' || s.target) return false
    eye = snowDepth && s.season === 3 ? s : null
    time += dt
    const jumped = !asked || hypot(asked.x - s.x, asked.z - s.z) > 45
    const fresh = jumped || setting !== `${s.season} ${s.weather} ${s.timeOfDay}`
    if (fresh) {
      if (setting !== `${s.season} ${s.weather} ${s.timeOfDay}`) gone.clear()
      if (!jumped && s.weather === 'thunderstorm') {
        for (const c of live.values()) {
          if (c.kind === 'cow' || c.storm) continue
          c.storm = time
          c.alarm = { x: s.x, z: s.z }
          c.wary = 18
          if (c.kind === 'hedgehog') {
            const cover = c.gardenStop != null ? gardenRound[0] : trees && nearestTree(c.x, c.z, 6)
            if (cover && clear(c.x, c.z, cover.x, cover.z)) c.cover = cover
          }
        }
      } else {
        live.clear()
        herder = held = null
      }
      setting = `${s.season} ${s.weather} ${s.timeOfDay}`
    }
    if (fresh || hypot(asked.x - s.x, asked.z - s.z) > 5 || time > asked.time + 4) {
      asked = { x: s.x, z: s.z, time }
      gather(s, fresh)
      herd(s, clock)
    }
    const people = [{ id: 'me', x: s.x, z: s.z, y: ground(s.x, s.z) + (s.snowLift || 0), yaw: s.yaw, crouch: s.crouch ?? 0, food: s.food },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, y: p.y ?? 0, yaw: p.yaw ?? 0, crouch: p.crouch ?? 0, food: p.food }))]
    trackPace(people, last, dt, s, (p, old) => {
      p.still = p.pace < .3 ? (old?.still ?? 0) + dt : 0
    })

    list = [...live.values()]
    for (const c of list) {
      c.age += dt
      c.pose.time = time
      c.variant = coatOf(c.kind, s) && (c.kind !== 'elk' || c.bull)
      if (c.storm && c.kind === 'hedgehog') shelter(c, dt)
      else if (c.kind === 'cow') cow(c, people, clock, dt)
      else acts[c.kind](c, s, people, dt)
      if (c.storm && (time > c.storm + 15 || c.mode === 'ball' && c.age > 2 || c.mode === 'trunk' && c.h > 5)) {
        c.seen = max(0, c.seen - .65 * dt)
        if (!c.seen) c.lost = true
      }
      if (c.alarm && (c.wary -= dt) <= 0) c.alarm = null
      if (c.fall && (c.fall.left -= dt) <= 0) c.fall = null
      const d = hypot(c.x - s.x, c.z - s.z)
      if (c.lost || c.kind !== 'cow' && d > animals[c.kind].sight + 35) {
        live.delete(c.id)
        if (c.lost) gone.set(c.id, time + rest * (c.kind === 'elk' ? 8 : 1))
      }
      close ||= d < { squirrel: 14, hedgehog: 9, hare: 34, elk: 90, cow: 60 }[c.kind]
    }
    if (herder) drive(clock, dt)
    list = [...live.values()]
    return list.length > 0
  }

  // Who would take something from this hand just now.
  function action(s, accepts) {
    if (s.mode !== 'walk' || !s.food && !accepts || held) return null
    let best = null, least = Infinity
    for (const c of list) {
      if (c.alarm) continue
      const d = hypot(c.x - s.x, c.z - s.z), reach = c.kind === 'cow' ? 2.7 : 1.45
      if (d > reach || d > least || c.mode === 'ball' || c.mode === 'eat' || c.mode === 'flee' || c.mode === 'trunk' || c.mode === 'carry' || c.pose.go > .5) continue
      if (-sin(s.yaw) * (c.x - s.x) - cos(s.yaw) * (c.z - s.z) < .3 * d) continue
      if (!(accepts ? accepts(c.kind) : eats(c.kind, s.food))) continue
      least = d
      best = c
    }
    return best
  }
  function feed(s, food = s.food, expected) {
    const c = action(s, kind => eats(kind, food))
    if (!c || expected && c !== expected) return null
    if (c.kind === 'squirrel') {
      held = c
      c.guest = 'me'
      c.from = [c.x, c.y, c.z]
      become(c, 'leap')
    } else become(c, 'eat')
    return c
  }

  return {
    step, action, feed,
    disturb: event => startle(list, event),
    get list() { return list },
    get herder() { return herder },
    get held() { return held },
    get snowFloor() { return eye && snowFloor },
    get sounds() { return sounds },
    get close() { return close },
    // Nobody walks through a cow or an elk.
    blocks: (x, z) => list.some(c => (c.kind === 'cow' || c.kind === 'elk') && hypot(c.x - x, c.z - z) < 1.7 && [-.55, .1, .7].some(l => hypot(c.x + sin(c.yaw) * l - x, c.z + cos(c.yaw) * l - z) < .52)),
    status(s) {
      const kinds = {}, nearest = {}
      for (const c of list) {
        const d = hypot(c.x - s.x, c.z - s.z)
        kinds[c.kind] = (kinds[c.kind] ?? 0) + 1
        if (!(nearest[c.kind]?.d <= d)) nearest[c.kind] = { d: +d.toFixed(2), mode: c.mode, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2) }
      }
      return { kinds, nearest, held: !!held, offer: action(s)?.kind ?? null, ...(herder && { herder: { x: +herder.x.toFixed(2), z: +herder.z.toFixed(2) } }) }
    },
    explore(land) {
      open = land.open
      ground = land.level
      drawn = land.drawn
    },
  }
}
