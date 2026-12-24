import { eyeHeight } from './walk.js'
import { binAhead } from './bins.js'
import { isPart } from './partPlan.js'
import { count, food, isFood, isRest, left, roomFor, single } from './foodPlan.js'
import { handful, isFind, mouthful } from './foragePlan.js'
import { heldItem } from './pocket.js'
import { isCan } from './sprayPlan.js'
import { isSkewer } from './firePlan.js'
import { isCracker, throwTime as crackerTime } from './crackerPlan.js'
import { popperId } from './popperPlan.js'
import { eatTime, throwTime as burTime } from './forage.js'
import { blowTime, puffs } from './dandelion.js'
import { along, flingTime, gliders, knocks, loft, power, speedOf, standing, tapTime } from './tossPlan.js'

const tick = 1 / 120, gravity = 9.81
export const thick = .05
const { hypot, sin, cos, min, max, sqrt, abs, floor } = Math

// Follow a throw to where it comes to rest. The whole way is worked out once,
// by whoever throws, so everybody sees the same arcs and the same landing.
export function flight({ x, y, z, vx, vy, vz }, { surface, wallAt, roofTop, room = () => {}, touch = () => {}, waterAt = () => {}, bodies = [], snow = false, lively = false, bins = [], air }) {
  const legs = [], feeler = {}, rebound = lively ? -.6 : -.28, hop = lively ? .8 : .55
  let from = { x, y, z, vx, vy, vz }, t = 0, total = 0, knocks = 0, drops = 0, floats = false, landed = false, struck, bin
  // `air` is the pull on something that glides, until it first touches anything.
  let [ax, ay, az] = air ?? [0, -gravity, 0]
  const place = () => [from.x + from.vx * t + ax / 2 * t * t, from.y + from.vy * t + ay / 2 * t * t, from.z + from.vz * t + az / 2 * t * t]
  const turnTo = (vx, vy, vz) => {
    if (t) legs.push([from.x, from.y, from.z, from.vx, from.vy, from.vz, t, ...air ? [ax, ay, az] : []])
    total += t
    from = { x, y, z, vx, vy, vz }
    t = ax = az = 0
    ay = -gravity
    air = null
  }
  const lake = (x, z, ground) => {
    const water = !snow && waterAt(x, z)
    return water && water.level >= ground - .01
  }
  const slope = (at, x, z) => {
    const a = (at(x + .15, z) - at(x - .15, z)) / .3, b = (at(x, z + .15) - at(x, z - .15)) / .3
    // A kerb or a step is not a slope.
    return hypot(a, b) < .9 ? [a, b] : [0, 0]
  }
  while (total + t < (air ? 8.4 : 7) && legs.length < 7) {
    t += tick
    const [nx, ny, nz] = place(), vx = from.vx + ax * t, vz = from.vz + az * t, fall = from.vy + ay * t
    // Down through the opening of a litter bin.
    bin = fall < 0 && bins.find(b => y >= b.y && ny < b.y + .03 && hypot(nx - b.x, nz - b.z) < b.r)
    if (bin) {
      x = nx
      y = ny
      z = nz
      turnTo(0, 0, 0)
      landed = true
      x = bin.x
      y -= .2
      z = bin.z
      legs.push([nx, ny, nz, 0, -1, 0, .08])
      total += .08
      break
    }
    // Indoors it meets the walls, counters and shelves you see. Before they are
    // measured, a counter is a wall.
    const here = room(x, y, z), at = room(nx, ny, nz) ?? here, bounce = lively ? snow && !at ? .34 : .64 : snow && !at ? .1 : .3
    let ground = at?.floor ?? surface(nx, nz), seen = false
    if (here) {
      const speed = hypot(vx, fall, vz) || 1, dx = vx / speed, dy = fall / speed, dz = vz / speed
      const hit = touch(feeler, x - dx * .04, y - dy * .04, z - dz * .04, dx, dy, dz, .04 + thick + hypot(nx - x, ny - y, nz - z))
      seen = hit !== undefined
      if (hit && hit.ny <= .5) {
        const into = min(0, vx * hit.nx + fall * hit.ny + vz * hit.nz) * (lively ? 1.6 : 1.3)
        if (++knocks > 9) break
        t -= tick
        turnTo(vx - into * hit.nx, fall - into * hit.ny, vz - into * hit.nz)
        continue
      }
      if (seen && fall <= 0) {
        const under = touch(feeler, nx, y + .04, nz, 0, -1, 0, y - ny + .04 + thick)
        if (under?.ny > .5) ground = max(ground, under.y)
      }
      if (fall > 0 && ny > here.ceiling - thick) {
        turnTo(vx * .7, -.2 * fall, vz * .7)
        continue
      }
    }
    const roof = roofTop(nx, nz), above = y > roof - .02
    const wall = (a, b) => {
      const top = roofTop(a, b)
      // The edge of a roof, a step or a kerb is a wall as well.
      return (!(seen && room(a, ny, b)) && wallAt(a, ny, b)) || (at ? at.floor : surface(a, b)) + thick > max(ny, y + .16) || (roofTop(x, z) < y - 1 && ny <= top && ny > top - .3 && y <= top)
    }
    const body = !struck && bodies.find(p => hypot(nx - p.x, nz - p.z) < .28 && ny > p.y && ny < p.y + 1.86 - (p.crouch || 0) && hypot(x - p.x, z - p.z) >= .28)
    if (body) {
      struck = body
      turnTo(vx * rebound * .57, max(0, fall * .3) + .5, vz * rebound * .57)
      continue
    }
    if (wall(nx, nz)) {
      const across = wall(nx, z), ahead = wall(x, nz), both = !across && !ahead, still = ++knocks > 2
      turnTo(still ? 0 : vx * (across || both ? rebound : .7), still ? min(0, fall) : fall * .75, still ? 0 : vz * (ahead || both ? rebound : .7))
      if (still && knocks > 6) break
      continue
    }
    const high = above && ny <= roof + thick && roof > ground + .3, base = high ? roof : ground
    if (ny > base + thick) {
      x = nx
      y = ny
      z = nz
      continue
    }
    // Back to the moment it touched.
    if (fall < -.5) t -= min(tick, (base + thick - ny) / -fall)
    ;[x, , z] = place()
    y = base + thick
    if (!high && lake(x, z, ground)) {
      floats = landed = true
      turnTo(0, 0, 0)
      break
    }
    const lies = high ? roofTop : !at ? surface : !seen ? () => ground
      // The floor itself may be missing, with the bare earth seen under it.
      : (a, b) => max(at.floor, touch(feeler, a, y + .1, b, 0, -1, 0, .5)?.y ?? -Infinity)
    const [a, b] = at && !high ? [0, 0] : slope(lies, x, z), long = hypot(a, 1, b)
    const into = (vx * -a + fall - vz * b) / long
    const [tx, ty, tz] = [vx + into * a / long, fall - into / long, vz + into * b / long]
    if (-into * bounce > 1.1 && legs.length < (lively ? 5 : 3)) {
      turnTo(tx * hop - bounce * into * -a / long, ty * hop - bounce * into / long, tz * hop - bounce * into * -b / long)
      continue
    }
    turnTo(0, 0, 0)
    // It slides a little further, or down a sloping roof and off the edge.
    const steep = hypot(a, b), slips = high && steep > .1
    let speed = slips ? 0 : hypot(tx, tz) * (lively ? .8 : .5), ux = slips ? -a / steep : tx / (hypot(tx, tz) || 1), uz = slips ? -b / steep : tz / (hypot(tx, tz) || 1)
    const pull = slips ? gravity * steep * .5 : lively ? snow ? -4 : -1.4 : snow ? -11 : -5.5, far = slips ? 14 : min(lively ? 4 : 1.6, speed * speed / -2 / pull)
    let gone = 0, over = false
    while (gone < far) {
      const c = x + ux * .04, d = z + uz * .04, next = lies(c, d)
      if (!(next > y - thick - .2)) {
        over = true
        break
      }
      if (next > y - thick + .14 || (!high && (seen ? touch(feeler, x, y, z, ux, 0, uz, .1) : wallAt(c, next + .1, d)))) break
      gone += .04
      x = c
      z = d
      y = next + thick
      if (!high && lake(x, z, next)) {
        floats = true
        break
      }
    }
    if (gone > .02) {
      const end = sqrt(max(0, speed * speed + 2 * pull * gone)), span = 2 * gone / max(.05, speed + end)
      legs.push([from.x, from.y, from.z, span, slips ? -1 : min(1, end / speed)])
      total += span
      speed = end
    }
    if (!over) {
      landed = true
      break
    }
    if (++drops > 3) break
    // Clear of the edge, and of the wall under it.
    for (let i = 0; i < 10; i++) {
      x += ux * .1
      z += uz * .1
      if (i > 1 && (seen || !wallAt(x, y - .4, z))) break
    }
    from = { x, y, z, vx: ux * min(3, max(.5, speed)), vy: 0, vz: uz * min(3, max(.5, speed)) }
  }
  if (!landed) {
    // Wedged in a corner: straight down from here.
    turnTo(0, 0, 0)
    const base = max(room(x, y, z)?.floor ?? surface(x, z), y > roofTop(x, z) ? roofTop(x, z) : -Infinity) + thick
    if (y > base) legs.push([x, y, z, 0, 0, 0, sqrt((y - base) * 2 / gravity)])
    y = base
  }
  // The place is where its underside rests.
  for (const leg of legs) {
    leg[0] -= x
    leg[1] -= y
    leg[2] -= z
  }
  return { x, y: y - thick, z, legs, floats, struck, ...(bin && { bin: bin.i }) }
}

// Holding the button draws the arm back, and letting go throws what is in the
// hand. It then belongs to whoever picks it up.
// `hold` takes something else in hand, `stop` ends a meal after this mouthful,
// and `drops` is everything lying about.
export function tossPlay({ s, player, bag, rooms, hold, stop = () => {}, drops, send, crack = () => {}, prick = () => {}, lob = () => {}, sound = () => {}, friends = () => [], drawn, hosting = () => true, remove = () => {}, bins = [], fits = () => true, self = () => 0, take = () => {}, random = Math.random }) {
  s.pull = 0
  s.fling = Infinity
  let held, pressed = false, late = false, after, thrown = 0, waiting = false
  const time = () => held ?? 0
  const quiet = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.wave && !s.binoculars
  const eating = () => s.eating < eatTime || s.blowing < blowTime || s.burThrow < burTime || (s.food && s.mealAge < Infinity)

  // What is in the hand now, and what is left of it.
  function inHand() {
    if (s.lens) return { k: 'lens' }
    if (s.rocket) return bag.rockets ? { k: 'rockets' } : undefined
    if (s.sparkler) return s.sparkTime || bag.sparklers ? { k: 'sparklers', r: max(0, s.sparkTime || 0) } : undefined
    if (s.can) return { k: s.can }
    if (s.cracker) return s.crackerLit > 0 ? { k: s.cracker, lit: true } : !(s.crackerThrow < crackerTime) && bag.crackers(s.cracker) ? { k: s.cracker } : undefined
    if (s.finds) {
      if (!s[s.finds]) return
      return { k: s.finds, ...(mouthful[s.finds] > 1 && { n: min(mouthful[s.finds], s[s.finds]) }), ...(s.finds === 'clocks' ? { r: s.fluff } : s.finds === 'burs' && { r: s.burDry ? 1 : 0 }) }
    }
    if (s.food) return s.foodLeft ? { k: s.food, r: s.foodLeft, ...(isSkewer(s.food) && { t: s.toasts?.[s.food] ?? 0 }) } : undefined
    if (s.snowball) return { k: 'snowball' }
  }
  // One leaves the bag. Says what the hand holds next.
  function part({ k, n = 1, r }) {
    if (k === 'lens') bag.useLens()
    else if (k === 'rockets') {
      bag.useRocket()
      return bag.rockets ? 'rocket' : null
    } else if (k === 'sparklers') {
      if (r) s.sparkTime = s.sparkReach = 0
      else bag.useSparkler()
      return bag.sparklers ? 'sparkler' : null
    } else if (isCan(k)) bag.cans.delete(k)
    else if (isCracker(k)) {
      bag.useCracker(k)
      return bag.crackers(k) ? k : null
    } else if (isFind(k)) {
      s[k] -= n
      if (k === 'clocks') s.fluff = s.clocks ? puffs : 0
      return s[k] ? k : null
    } else if (isFood(k)) {
      bag.eatFood(k, r)
      // Standing at a bin, the next empty one comes to hand.
      return bag.portions(k) ? k : isRest(k) ? bag.rests()[0] ?? null : k === 'samolyotik' && bag.portions('tetrad') ? 'tetrad' : null
    } else if (k === 'snowball') s.hasSnowball = false
    return null
  }

  function press() {
    pressed = true
    late = false
    // Finish the mouthful first.
    if (eating()) return stop()
    begin()
  }
  function begin() {
    if (held !== undefined || s.fling < Infinity || eating() || !quiet() || !inHand()) return
    held = 0
    return true
  }
  function cancel() {
    pressed = late = false
    held = undefined
  }
  function release() {
    if (!pressed) return
    pressed = false
    if (held === undefined) {
      late = eating()
      return
    }
    return go(power(held))
  }
  function launch(force, glide) {
    const y = player.surface(s.x, s.z) + s.jump + eyeHeight(s), up = s.pitch - loft(glide ? 1 : force) * cos(s.pitch) ** 2, run = player.velocity()
    // No two throws are quite the same, so a handful does not land in a pile.
    const yaw = s.yaw + (random() - .5) * (.18 - .145 * force), speed = (glide?.speed ?? speedOf)(force) * (1 + (random() - .5) * (.16 - .1 * force))
    let x = s.x - sin(s.yaw) * .42 + cos(s.yaw) * .17, z = s.z - cos(s.yaw) * .42 - sin(s.yaw) * .17
    if (player.wallAt(x, y - .16, z)) ({ x, z } = s)
    return {
      x, y: y - .16, z,
      vx: -sin(yaw) * cos(up) * speed + .6 * run.x, vy: -sin(up) * speed * (glide && up < 0 ? glide.climb : 1), vz: -cos(yaw) * cos(up) * speed + .6 * run.z,
    }
  }
  // Across the way it flies, to one side or the other.
  function drift({ sink, drift }) {
    const aside = (random() * 2 - 1) * drift
    return [cos(s.yaw) * aside, -sink, -sin(s.yaw) * aside]
  }
  function go(force) {
    held = undefined
    const thing = quiet() && !eating() && inHand()
    if (!thing) return
    thrown++
    const { k, lit } = thing
    // These have throws of their own: a burning fuse, hooks that cling to a
    // coat, and snow that bursts.
    if (lit) return crack(.36 + 1.2 * force), k
    if (k === 'burs' && force && prick(.55 + .75 * force)) return k
    if (k === 'snowball' && force && lob(6 + 13 * force)) return k
    const glide = gliders[k], shot = launch(force, glide), end = flight(shot, {
      air: glide && drift(glide),
      surface: player.surface, wallAt: player.wallAt, roofTop: player.roofTop, waterAt: player.waterAt, room: player.room, touch: rooms?.touch, snow: s.season === 3, bodies: friends(), lively: k === 'myach', bins: isRest(k) || isFind(k) ? bins : [],
    })
    const item = { ...thing, x: end.x, y: end.y, z: end.z, legs: end.legs, a: glide ? Math.atan2(-shot.vx, -shot.vz) : random() * 6.28 - 3.14, s: floor(random() * 1e6), ...(end.floats && { w: 1 }), ...(end.bin !== undefined && { b: end.bin }) }
    if (!send(item)) return 'full'
    after = part(thing)
    s.fling = 0
    sound('toss', s)
    return k
  }
  // Into the hands of the friend in front of you, and to their feet if they
  // have no room for it. `given` is something that was not in the hand itself.
  function give(friend, given) {
    const thing = given ?? (quiet() && !eating() && inHand())
    if (!thing || thing.lit) return
    const from = launch(0), y = friend.y, x = friend.x + (s.x - friend.x) * .3, z = friend.z + (s.z - friend.z) * .3, chest = 1.12 - .5 * (friend.crouch ?? 0)
    const t = .34, fall = sqrt(2 * chest / gravity), up = [from.x - x, from.y - y, from.z - z]
    const item = { ...thing, x, y, z, to: friend.slot, a: random() * 6.28 - 3.14, s: floor(random() * 1e6),
      legs: [[...up, -up[0] / t, (chest - up[1]) / t + gravity / 2 * t, -up[2] / t, t], [0, chest, 0, 0, 0, 0, fall]] }
    if (!send(item)) return
    if (!given) {
      after = part(thing)
      s.fling = 0
    }
    sound('toss', s)
    return thing.k
  }
  // Meant for this player, or thrown to them while they look up with nothing
  // in their hands.
  function caught(item) {
    if (item.asked || item.b !== undefined || item.by === undefined || item.by === self() || s.mode !== 'walk' || s.swimming || player.climbing || refuses(item)) return
    const age = item.age ?? 0
    if (item.to === self()) return age >= item.legs?.[0][6] && age < item.time + 2
    if (item.to !== undefined || !item.legs || age >= item.time || age < .12 || inHand() || heldItem(s) || !quiet()) return
    const { x, y, z } = along(item, age, spot), dx = x - s.x, dz = z - s.z, far = hypot(dx, dz), high = y - player.surface(s.x, s.z) - s.jump
    const [a, , b] = item.legs[0], fx = item.x + a - s.x, fz = item.z + b - s.z
    return far < .95 && high > .35 && high < 2.15 && (-fx * sin(s.yaw) - fz * cos(s.yaw)) / hypot(fx, fz) > .3
  }
  // Everything empty goes into the bin in front of you, a few of them in sight.
  const empties = () => bag.rests().reduce((n, id) => n + bag.portions(id), 0)
  const bin = () => quiet() && held === undefined && !eating() && empties() ? binAhead(bins, { x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z }, s.yaw, s.pitch) : undefined
  function tidy() {
    const to = bin()
    if (!to) return
    let n = 0
    for (const k of [...(isRest(s.food) ? [s.food] : []), ...bag.rests()]) while (bag.eatFood(k)) {
      if (n >= 5) continue
      const from = launch(0), t = .4 + .13 * n++, y = to.y - .2
      send({ k, r: 1, x: to.x, y, z: to.z, b: to.i, a: random() * 6.28 - 3.14, s: floor(random() * 1e6),
        legs: [[from.x - to.x, from.y - y, from.z - to.z, (to.x - from.x) / t, (y - from.y) / t + gravity / 2 * t, (to.z - from.z) / t, t]] })
    }
    if (isRest(s.food)) {
      s.fling = 0
      after = null
    }
    return true
  }
  // Something else is in the hand now.
  function changed() {
    s.fling = Infinity
    s.pull = 0
    held = undefined
    after = undefined
  }

  const spot = {}
  function step(dt) {
    let moving = false
    if (held !== undefined) {
      moving = true
      if (!quiet() || !inHand()) cancel()
      else held += dt
    } else if (pressed && begin()) moving = true
    else if (late && !eating()) {
      late = false
      if (go(0)) moving = true
    }
    const pull = held > tapTime * .6 ? .35 + .65 * power(held) : 0
    if (pull || s.pull > .002) {
      s.pull += (pull - s.pull) * (1 - Math.exp(-dt * (pull ? 13 : 26)))
      moving = true
    } else s.pull = 0
    if (s.fling < Infinity) {
      moving = true
      s.fling += dt
      if (s.fling >= flingTime) hold(after ?? null)
    }
    waiting = false
    for (const [id, item] of drops()) {
      if (!item.k) continue
      const before = item.age ?? 0
      item.age = before + dt
      const flying = before < (item.time ?? 0)
      if (id > 0 && caught(item)) {
        item.asked = item.age
        sound('plop', s, .5)
        take(id)
      }
      if (flying || standing[item.k] && before < (item.touch ?? 0) + standing[item.k]) moving = true
      // A bell inside the doll, and the hum of a top.
      if (standing[item.k] && item.legs && !item.w && before < item.touch && item.age >= item.touch) sound(item.k === 'yula' ? 'hum' : 'tinkle', item)
      if (item.legs && flying) {
        item.knocks ??= knocks(item)
        for (const { at, hard, last } of item.knocks) if (before < at && item.age >= at) sound(last && item.w ? 'splash' : last && item.b !== undefined ? landing(item.k) === 'clunk' ? 'bin' : 'rustle' : landing(item.k), along(item, at, spot), hard)
      }
      if (!item.w && item.seen === undefined && hypot(item.x - s.x, item.z - s.z) < 38) {
        if (rooms && !rooms.ready) waiting = true
        else settle(item)
      } else if (item.lift !== item.seen) {
        moving = true
        item.lift ??= 0
        if (abs(item.seen - item.lift) < .002) item.lift = item.seen
        else item.lift += (item.seen - item.lift) * min(1, 9 * dt)
      }
      if (item.r && item.k === 'sparklers') moving = true
      // Snow melts and a sparkler burns down, wherever they lie. A bin keeps what it gets.
      if (hosting() && id > 0 && (item.b !== undefined && item.age > (item.time ?? 0) || item.k === 'snowball' && s.season !== 3 || item.k === 'sparklers' && item.r > 0 && item.age >= item.r)) remove(id)
    }
    return moving
  }
  // Rest on the snow or paving you see, not on the simplified ground.
  function settle(item) {
    const ground = player.surface(item.x, item.z)
    // A roof, a counter or the floor of a room is drawn where it is.
    const seen = abs(item.y - ground) > .1 || player.room?.(item.x, item.y + .5, item.z) ? item.y : drawn?.(item.x, ground, item.z)
    item.seen = Number.isFinite(seen) ? max(-.03, min(.16, seen - item.y)) : 0
    // Still on its way: nobody will see it move.
    if (item.age < item.touch) item.lift = item.seen
  }

  // Why it cannot be picked up, if so.
  function refuses({ k, n = 1 }) {
    // One of each on a stick at a time.
    if ((isSkewer(k) || single(k)) && bag.portions(k)) return 'hand'
    if (!fits(k)) return 'bag'
    if (isFind(k)) return s[k] + n > handful[k] && 'hand'
    if (isFood(k)) return bag.foods().reduce((sum, id) => sum + count(id, bag.portions(id)), 0) >= roomFor && 'bag'
    if (isCan(k)) return bag.cans.has(k) && 'can'
    if (k === 'snowball') return s.hasSnowball && 'snowball'
  }
  // Into the bag. Says what to hold, and what to show in the bar.
  function collect({ k = 'rockets', n = 1, r, t = 0, age = 0 }) {
    if (k === 'lens') bag.takeLens()
    else if (k === 'rockets') bag.takeRockets(1)
    else if (k === 'sparklers') {
      const burning = (r || 0) - age
      if (r) return { item: burning > 0 ? 'sparkler' : null, burning: max(0, burning), gained: {} }
      bag.takeSparklers(1)
    } else if (isCan(k)) bag.cans.add(k)
    else if (isCracker(k)) bag.takeCrackers(k, 1)
    else if (isFind(k)) {
      s[k] = min(handful[k], s[k] + n)
      if (k === 'clocks') s.fluff = r
      if (k === 'burs') s.burDry = !!r
    } else if (isFood(k)) {
      bag.buyFood(k, r)
      if (isSkewer(k)) {
        if (s.toasts) s.toasts[k] = t
        bag.keepToast(k, t)
      }
    }
    else if (k === 'snowball') {
      if (s.season !== 3) return { item: null, gained: {} }
      s.hasSnowball = true
    }
    return { item: k === 'rockets' ? 'rocket' : k === 'sparklers' ? 'sparkler' : k, gained: { [k]: n } }
  }
  return {
    press, release, cancel, step, changed, refuses, give, collect, inHand, bin, tidy, empties,
    get charging() { return held !== undefined },
    // The drawn ground and rooms are measured a little at a time, ahead of a
    // throw and while something new lies near.
    get needed() { return waiting || held !== undefined || !!(player.room?.(s.x, player.surface(s.x, s.z) + s.jump + 1, s.z) && inHand()) },
    get force() { return held === undefined ? 0 : power(held) },
    status: () => ({
      charging: held !== undefined, force: power(time()), thrown, hand: inHand()?.k ?? null,
      lying: Array.from(drops(), ([id, { k = 'rockets', n = 1, r, x, y, z, w, age = 0, time = 0, by }]) => ({ id, k, n, r, x, y, z, floats: !!w, flying: age < time, by })),
    }),
  }
}
const metal = new Set(['lens', 'sparklers'])
const landing = k => k === 'myach' ? 'bounce' : isPart(k) ? 'clunk' : ['samolyotik', 'tetrad', 'leaves', popperId].includes(k) ? 'patter' : food(k)?.way === 'play' || k === 'pistolet' ? 'clunk' : isRest(k) ? ['bottle', 'tin', 'jar'].includes(food(k).kind) ? 'clunk' : 'patter' : isFood(k) ? food(k).way === 'drink' ? 'clunk' : 'plop' : isCan(k) || metal.has(k) ? 'clunk' : k === 'sticks' ? 'stick' : isFind(k) ? 'patter' : 'plop'
