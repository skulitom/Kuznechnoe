import { mealTime, swallow } from './foodPlan.js'
import { walkerId } from './partyPlayers.js'
import { before, bubbleAt, dropAt, toyRelease } from './toyPlan.js'
import { eyeHeight, inBody } from './walk.js'

// Soap bubbles and water pistols. Friends only say that they are blowing or
// squirting, which they do anyway, and every screen makes its own bubbles and
// drops from that.
const { hypot, max, min, sin, cos, sqrt } = Math
const mostBubbles = 220, mostDrops = 560
const everyBubble = .062, everyJet = .034, jetSpeed = 9.5
// A thin wall can have just 3 cm of clearance on either side.
const spacing = .055, jetStep = spacing / (jetSpeed * 1.04)

export function toyPlay({ s, player, friends = () => [], sound = () => {}, splash = () => {}, impact = () => {}, random = Math.random }) {
  const bubbles = [], drops = [], hits = [], users = new Map(), fresh = { bubbles: [], drops: [] }, at = {}
  const nextSplash = new Map()
  let now = 0, blown = 0, squirted = 0, soaked = 0, nextPop = 0
  const wide = n => (random() * 2 - 1) * n
  // The water, the ground, a wall, a counter or what is overhead.
  function blocked(x, y, z) {
    const lake = player.waterAt?.(x, z), floor = player.surface(x, z)
    if (lake && y < lake.level && lake.level >= floor) return 'water'
    return y < floor ? 'ground' : player.snowBlocked(x, y, z) ? 'wall' : null
  }
  const add = (list, most, one) => {
    list.push(one)
    if (list.length > most) list.shift()
    const queue = fresh[list === bubbles ? 'bubbles' : 'drops']
    queue.push(one)
    if (queue.length > most) queue.shift()
  }

  // The tip itself can be clear but on the wrong side of a fence.
  function outlet(eyes, toy) {
    const from = before(eyes, ...toy.from)
    const n = Math.ceil(hypot(from.x - eyes.x, from.y - eyes.y, from.z - eyes.z) / spacing)
    const dx = (from.x - eyes.x) / n, dy = (from.y - eyes.y) / n, dz = (from.z - eyes.z) / n
    for (let i = 1; i <= n; i++) {
      const on = blocked(eyes.x + dx * i, eyes.y + dy * i, eyes.z + dz * i)
      if (on) return { from: { x: eyes.x + dx * (i - 1), y: eyes.y + dy * (i - 1), z: eyes.z + dz * (i - 1) }, on }
    }
    return { from, on: null }
  }

  function blow(eyes) {
    const { from, on } = outlet(eyes, toyRelease.soap), aim = before(eyes, wide(.32), .05 + wide(.26), 1.6), push = .75 + 1.35 * random()
    const l = hypot(aim.x - from.x, aim.y - from.y, aim.z - from.z)
    const one = { ...from, vx: (aim.x - from.x) / l * push, vy: (aim.y - from.y) / l * push + .1, vz: (aim.z - from.z) / l * push,
      seed: random() * 6.28, size: .012 + .034 * random() ** 2, born: now, life: 3.4 + 5.2 * random() }
    // It bursts on the first thing it touches.
    if (on) one.life = .005
    // Shorter steps while it is still moving quickly.
    for (let t = 0; !on && t < one.life;) {
      const previous = t
      t = min(one.life, t + (t < .7 ? .023 : .06))
      bubbleAt(one, t, at)
      if (blocked(at.x, at.y - one.size, at.z)) {
        one.life = max(.005, previous)
        break
      }
    }
    add(bubbles, mostBubbles, one)
    blown++
  }
  function squirt(eyes, who) {
    const { from, on: stop } = outlet(eyes, toyRelease.squirt), aim = before(eyes, 0, 0, 9), l = hypot(aim.x - from.x, aim.y - from.y, aim.z - from.z)
    const speed = jetSpeed * (1 + wide(.035)), way = { ...from, vx: (aim.x - from.x) / l * speed, vy: (aim.y - from.y) / l * speed + .55, vz: (aim.z - from.z) / l * speed }
    const people = [{ me: true, x: s.x, y: player.surface(s.x, s.z) + s.jump, z: s.z, crouch: s.crouch, seatYaw: s.seat?.yaw, lying: s.seat?.lying }, ...friends()].filter(p => (p.me ? 'me' : p.slot) !== who)
    let life = stop ? .001 : 2.6, on = stop
    for (let i = 1; i * jetStep < life && !on; i++) {
      const t = i * jetStep
      dropAt(way, t, at)
      // Check thin walls between the larger steps for people and terrain.
      if (i % 3) {
        if (player.wallAt(at.x, at.y, at.z)) on = 'wall'
      } else {
        const wet = people.find(p => inBody(p, at.x, at.y, at.z))
        on = wet ? wet.me ? 'me' : 'friend' : blocked(at.x, at.y, at.z)
      }
      if (on) life = on === 'wall' ? max(.001, t - jetStep) : t
    }
    const spread = on === 'wall' ? min(.16, .01 / life) : .16
    for (let i = 0; i < 3; i++) add(drops, mostDrops, { ...way, vx: way.vx + wide(spread), vy: way.vy + wide(spread), vz: way.vz + wide(spread), size: .009 + .011 * random(), born: now + i * everyJet / 3, life })
    if (!on) return
    dropAt(way, life, at)
    // On a wall the spray comes back towards the nozzle. A wide scatter
    // here would put some of the rebound on the far side of the wall.
    if (on !== 'water') for (let i = 0; i < 2; i++) {
      const a = random() * 6.28, out = on === 'wall' ? .04 : .35 + .9 * random()
      add(drops, mostDrops, { x: at.x, y: at.y + .02, z: at.z, vx: cos(a) * out - way.vx * .06, vy: .5 + 1.2 * random(), vz: sin(a) * out - way.vz * .06, size: .005 + .006 * random(), born: now + life, life: .16 + .2 * random() })
    }
    // A short jet can arrive before one already in the air.
    const due = now + life
    let i = hits.length
    while (i && hits[i - 1].at > due) i--
    hits.splice(i, 0, { at: due, x: at.x, y: at.y, z: at.z, on, by: who })
  }
  function use(id, way, age, eyes, dt, slot = id) {
    let user = users.get(id)
    if (!user || user.way !== way) users.set(id, user = { way, late: 0 })
    // From the breath or the trigger until the hand comes down.
    if (age < swallow[way] || age > toyRelease[way].until) return void (user.late = 0)
    const every = way === 'soap' ? everyBubble : everyJet
    user.late = min(user.late + dt, 4 * every)
    while (user.late >= every) {
      user.late -= every
      if (way === 'soap') blow(eyes())
      else squirt(eyes(), slot)
    }
    if (way === 'squirt') squirted += dt
  }
  const wayOf = id => id === 'puzyri' ? 'soap' : id === 'pistolet' ? 'squirt' : null

  function step(dt) {
    const previous = now
    now += dt
    const mine = s.mode === 'walk' && !(s.fling < Infinity) && wayOf(s.food)
    if (mine && s.mealAge < mealTime[mine]) use('me', mine, s.mealAge, () => ({ x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z, yaw: s.yaw, pitch: s.pitch }), dt)
    else users.delete('me')
    const here = new Set(['me'])
    for (const p of friends()) {
      const way = p.eating && wayOf(p.food)
      if (!way || hypot(p.x - s.x, p.z - s.z) > 70) continue
      const id = walkerId(p), was = users.get(id)
      here.add(id)
      const clock = (was?.way === way ? was.clock ?? 0 : 0) + dt
      // While they hold on, one breath runs into the next.
      const age = p.more && clock > swallow[way] ? swallow[way] + .01 : clock
      use(id, way, age, () => ({ x: p.x, y: p.y + (p.seatYaw != null ? 1.2 : 1.7) - (p.crouch || 0), z: p.z, yaw: p.yaw, pitch: p.pitch }), dt, p.slot)
      users.get(id).clock = clock
    }
    for (const who of users.keys()) if (!here.has(who)) users.delete(who)
    while (hits.length && hits[0].at <= now) {
      // Group splashes from one spray without silencing the other players.
      const hit = hits.shift(), key = hit.by + ' ' + hit.on
      if (hit.at < nextSplash.get(key)) continue
      nextSplash.set(key, hit.at + .13)
      if (hit.on === 'water') splash({ kind: 'bubble', size: .12, x: hit.x, y: hit.y, z: hit.z })
      if (hit.on === 'me') soaked++
      impact(hit)
      sound('spatter', hit, hit.on === 'me' ? 1 : .6)
    }
    // Bubbles can hit a wall out of order. Use the actual burst, not removal
    // from the queue, and leave space between pops even with several players.
    if (s.mode === 'walk' && now >= nextPop) {
      for (const b of bubbles) {
        const end = b.born + b.life
        if (end <= previous || end > now || now - end > .12) continue
        bubbleAt(b, b.life, at)
        if (hypot(at.x - s.x, at.z - s.z) >= 4) continue
        const ear = player.surface(s.x, s.z) + s.jump + eyeHeight(s)
        if (Math.abs(at.y - ear) > 2.5) continue
        sound('soapPop', { ...at }, b.size / .046)
        nextPop = now + .18
        break
      }
    }
    const alive = one => now < one.born + one.life
    while (bubbles.length && !alive(bubbles[0])) bubbles.shift()
    while (drops.length && !alive(drops[0])) drops.shift()
    return bubbles.some(alive) || drops.some(alive)
  }
  return {
    step, fresh, bubbles, drops,
    get now() { return now },
    status: () => ({ bubbles: bubbles.length, drops: drops.length, blown, squirted, soaked }),
  }
}
