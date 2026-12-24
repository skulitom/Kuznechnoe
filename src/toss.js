import { eyeHeight, inBody } from './walk.js'
import { binAhead } from './bins.js'
import { isPart } from './partPlan.js'
import { count, food, isFood, isRest, left, roomFor, single } from './foodPlan.js'
import { handful, isFind, mouthful } from './foragePlan.js'
import { heldItem } from './pocket.js'
import { isCan } from './sprayPlan.js'
import { isSkewer } from './firePlan.js'
import { isCracker, throwTime as crackerTime } from './crackerPlan.js'
import { popperId } from './popperPlan.js'
import { isRare } from './rarePlan.js'
import { eatTime, throwTime as burTime } from './forage.js'
import { blowTime, puffs } from './dandelion.js'
import { along, flingTime, gliders, knocks, loft, mostNumbers, power, share, speedOf, standing, tapTime } from './tossPlan.js'
import { hand, meets, rebound } from './rooms.js'

const gravity = 9.81
export const thick = .05
const { hypot, sin, cos, min, max, sqrt, abs, floor } = Math

// Where to cut the way of something that rolls into straight pieces, so few and so that whoever
// sees only those sees it close to where it was. Above or below the ground shows more than to one
// side. A point has a place, a time and a speed.
function cuts(way, most) {
  for (let slack = .05; ; slack *= 1.4) {
    const list = [0]
    for (let i = 2; i < way.length; i++) {
      const first = list.at(-1), a = way[first], b = way[i]
      for (let j = first + 1; j < i; j += 1 + (i - first >> 3)) {
        const p = way[j], f = share((p[3] - a[3]) / (b[3] - a[3]), gain(a, b))
        if (hypot((a[0] + (b[0] - a[0]) * f - p[0]) * .4, a[1] + (b[1] - a[1]) * f - p[1], (a[2] + (b[2] - a[2]) * f - p[2]) * .4) <= slack) continue
        list.push(i - 1)
        break
      }
    }
    if (list.length <= most) return list
  }
}
const gain = (a, b) => (b[4] + .05) / (a[4] + .05)

// Follow a throw to where it comes to rest. The whole way is worked out once,
// by whoever throws, so everybody sees the same arcs and the same landing.
export function flight({ x, y, z, vx, vy, vz }, { surface, soil = surface, wallAt, roofTop, room = () => {}, touch, waterAt = () => {}, ice = () => false, bodies = [], snow = false, lively = false, bins = [], air }) {
  const legs = [], feeler = {}, seen = touch?.(feeler, x, y, z, 0, -1, 0, .1) !== undefined, ground = seen ? soil : surface, hop = lively ? .8 : .55
  let from = { x, y, z, vx, vy, vz }, t = 0, total = 0, knocks = 0, drops = 0, floats = false, landed = false, struck, bin
  // `air` is the pull on something that glides, until it first touches anything.
  let [ax, ay, az] = air ?? [0, -gravity, 0]
  const spare = () => mostNumbers - legs.flat().length
  const place = () => [from.x + from.vx * t + ax / 2 * t * t, from.y + from.vy * t + ay / 2 * t * t, from.z + from.vz * t + az / 2 * t * t]
  const turnTo = (vx, vy, vz) => {
    if (t) legs.push([from.x, from.y, from.z, from.vx, from.vy, from.vz, t, ...air ? [ax, ay, az] : []])
    total += t
    from = { x, y, z, vx, vy, vz }
    t = ax = az = 0
    ay = -gravity
    air = null
  }
  const lake = (x, z, level) => {
    const water = !snow && waterAt(x, z)
    return water && water.level >= level - .01
  }
  const slope = (at, x, z) => {
    // Next to a kerb or an edge only the flatter side counts.
    const here = at(x, z), lean = (up, down) => (abs(up - down) < .06 ? (up + down) / 2 : abs(up) < abs(down) ? up : down) / .15
    return [lean(at(x + .15, z) - here, here - at(x - .15, z)), lean(at(x, z + .15) - here, here - at(x, z - .15))]
  }
  // The height of whatever a thing falls on from `h`: a floor or the ground, a roof, a shelf or
  // the bonnet of a car. A floor may be missing among the faces, with the bare earth seen under it.
  const level = (a, h, b, inside, deep) => {
    const roof = inside ? -Infinity : roofTop(a, b), face = deep > 0 && touch?.(feeler, a, h, b, 0, -1, 0, deep)
    return max(inside ? inside.floor : ground(a, b), roof < h ? roof : -Infinity, face?.ny > .5 ? face.y : -Infinity)
  }
  // In a room there is nothing but what you see, except for the glass on the way in or out. The
  // edge of a roof, a step or a kerb is a wall as well, and until the town is measured any roof.
  const solid = (a, h, b, seen) => {
    const here = room(x, y, z), at = room(a, h, b), top = roofTop(a, b)
    return (!(seen && here && at) && wallAt(a, h, b, seen)) || ((at ?? here)?.floor ?? ground(a, b)) + thick > max(h, y + .16) || (h <= top && y <= top && (roofTop(x, z) < y - 1 ? h > top - .3 : !seen && h > top - .25))
  }
  while (total + t < 18 && spare() > 13) {
    // Twelve centimetres at a time.
    const tick = min(1 / 30, .12 / hypot(from.vx + ax * t, from.vy + ay * t, from.vz + az * t))
    t += tick
    let [nx, ny, nz] = place()
    const v = { vx: from.vx + ax * t, vy: from.vy + ay * t, vz: from.vz + az * t }
    // Down through the opening of a litter bin.
    bin = v.vy < 0 && bins.find(b => y >= b.y && ny < b.y + .03 && hypot(nx - b.x, nz - b.z) < b.r)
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
    const hurt = !struck && bodies.find(p => inBody(p, nx, ny, nz) && !inBody(p, x, y, z))
    if (hurt) {
      struck = hurt
      turnTo(v.vx * -.16, max(0, v.vy * .3) + .5, v.vz * -.16)
      continue
    }
    const here = room(x, y, z)
    let at = room(nx, ny, nz) ?? here
    const way = hypot(nx - x, ny - y, nz - z) || 1e-9, dx = (nx - x) / way, dy = (ny - y) / way, dz = (nz - z) / way
    const hit = meets(touch, solid, feeler, x - dx * .04, y - dy * .04, z - dz * .04, dx, dy, dz, .04 + thick + way), wall = hit?.ny <= .5
    if (wall) {
      // Back to the moment it touched.
      t -= tick * (1 - max(0, min(1, (hit.distance - .04 - thick) / way)))
      ;[nx, ny, nz] = place()
    } else if (here && v.vy > 0 && ny > here.ceiling - thick) {
      turnTo(v.vx * .7, -.2 * v.vy, v.vz * .7)
      continue
    }
    const base = level(nx, y + .04, nz, at, v.vy > 0 ? 0 : y - ny + .04 + thick)
    if (ny > base + thick) {
      x = nx
      y = ny
      z = nz
      if (!wall) continue
      if (++knocks > 9) break
      rebound(v, hit, lively ? .6 : .3, lively ? .9 : .75)
      turnTo(v.vx, v.vy, v.vz)
      continue
    }
    if (v.vy < -.5) t -= min(tick, (base + thick - ny) / -v.vy)
    ;[x, , z] = place()
    y = base + thick
    // On top of something, and not on the floor or the ground itself.
    let high = base > (at ? at.floor : ground(x, z)) + .3
    if (!high && lake(x, z, base)) {
      floats = landed = true
      turnTo(0, 0, 0)
      break
    }
    const lies = (a, b) => level(a, y + .1, b, at, .5)
    const [a, b] = high ? slope(lies, x, z) : at ? [0, 0] : slope(ground, x, z), long = hypot(a, 1, b)
    const into = (v.vx * -a + v.vy - v.vz * b) / long
    const [tx, ty, tz] = [v.vx + into * a / long, v.vy - into / long, v.vz + into * b / long]
    const deep = snow && !at && !ice(x, z), bounce = lively ? deep ? .34 : .64 : deep ? .1 : .3
    if (-into * bounce > 1.1 && legs.length < (lively ? 5 : 3)) {
      turnTo(tx * hop - bounce * into * -a / long, ty * hop - bounce * into / long, tz * hop - bounce * into * -b / long)
      continue
    }
    turnTo(0, 0, 0)
    // From here it slides or rolls, slower uphill and faster downhill, until friction has the better of it.
    const track = [[x, y, z, 0, hypot(tx, tz) * (lively ? .8 : .5)]], pull = gravity * (lively || high ? .6 : 1)
    let speed = track[0][4], ux = tx / (hypot(tx, tz) || 1), uz = tz / (hypot(tx, tz) || 1), age = 0, asked = 0, grip, over = false
    for (let n = 0; n < 900 && total + age < 18; n++) {
      if (n % 8 === 0 || !speed) {
        at = room(x, y + .1, z)
        high = y - thick > (at ? at.floor : ground(x, z)) + .3
        const [a, b] = high ? slope(lies, x, z) : at ? [0, 0] : slope(ground, x, z), steep = hypot(a, b)
        // Everything comes off a sloping roof, and grass and stones stop a ball in the end.
        grip = high && steep > .1 ? 0 : !high && lake(x, z, y - thick) ? 12 : (snow && !at ? ice(x, z) ? 1.2 : lively ? 4 : 11 : lively ? 1.4 : 5.5) + .02 * age * age
        if (!speed && pull * steep <= grip) break
        // It turns downhill.
        const wx = ux * speed - pull * a * (age - asked + .01), wz = uz * speed - pull * b * (age - asked + .01), l = hypot(wx, wz)
        ux = wx / l
        uz = wz / l
        asked = age
        speed ||= .1
      }
      const step = max(.03, min(.08, speed / 50)), c = x + ux * step, d = z + uz * step, next = lies(c, d), hit = meets(touch, solid, feeler, x, y, z, ux, 0, uz, step + thick), wall = hit?.ny <= .5 && hit
      if (!(next > y - thick - .2)) {
        // With no leg left to fall on, it stays at the edge.
        over = spare() > 11
        break
      }
      if (wall || next > y - thick + .14) {
        if (++knocks > 9 || speed < .3) break
        const back = { vx: ux * speed, vy: 0, vz: uz * speed }
        rebound(back, wall || { nx: -ux, ny: 0, nz: -uz }, lively ? .6 : .3, lively ? .9 : .75)
        speed = hypot(back.vx, back.vz)
        ux = back.vx / speed
        uz = back.vz / speed
        continue
      }
      // A foot stops it.
      if (bodies.some(p => inBody(p, c, y, d))) break
      const was = speed
      speed = sqrt(max(0, was * was - 2 * step * (grip + (lively ? .08 * was * was : 0)) - 2 * pull * max(-step, next + thick - y)))
      // Nothing creeps the last centimetres.
      if (speed < .1) speed = 0
      age += 2 * step / (was + speed)
      x = c
      y = next + thick
      z = d
      track.push([x, y, z, age, speed])
    }
    cuts(track, max(1, floor((spare() - (over ? 14 : 0)) / 5))).forEach((i, n, all) => {
      const a = track[i], b = track[all[n + 1] ?? track.length - 1]
      if (b !== a) legs.push([a[0], a[1], a[2], b[3] - a[3], gain(a, b)])
    })
    total += age
    if (!over) {
      floats = !high && lake(x, z, y - thick)
      landed = true
      break
    }
    if (++drops > 3) break
    // Clear of the edge, and of the wall under it.
    for (let i = 0; i < 10; i++) {
      x += ux * .1
      z += uz * .1
      if (i > 1 && !solid(x, y - .4, z, seen)) break
    }
    from = { x, y, z, vx: ux * max(.5, speed), vy: 0, vz: uz * max(.5, speed) }
  }
  if (!landed) {
    // Wedged in a corner: straight down from here.
    turnTo(0, 0, 0)
    const base = level(x, y, z, room(x, y, z), .8) + thick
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
    return {
      ...hand(rooms?.touch, player.wallAt, { x: s.x, y, z: s.z, yaw: s.yaw }),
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
      surface: player.surface, soil: player.soil, wallAt: player.wallAt, roofTop: player.roofTop, waterAt: player.waterAt, ice: player.sled?.ice, room: player.room, touch: rooms?.touch, snow: s.season === 3, bodies: friends(), lively: k === 'myach', bins: isRest(k) || isFind(k) ? bins : [],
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
    // Whatever is drawn is measured a little at a time, ahead of a throw and
    // while something new lies near.
    get needed() { return waiting || held !== undefined || !!inHand() },
    get force() { return held === undefined ? 0 : power(held) },
    status: () => ({
      charging: held !== undefined, force: power(time()), thrown, hand: inHand()?.k ?? null,
      lying: Array.from(drops(), ([id, { k = 'rockets', n = 1, r, x, y, z, w, age = 0, time = 0, by }]) => ({ id, k, n, r, x, y, z, floats: !!w, flying: age < time, by })),
    }),
  }
}
const metal = new Set(['lens', 'sparklers'])
const landing = k => k === 'myach' ? 'bounce' : isRare(k) ? 'stick' : isPart(k) ? 'clunk' : ['samolyotik', 'tetrad', 'leaves', popperId].includes(k) ? 'patter' : food(k)?.way === 'play' || k === 'pistolet' ? 'clunk' : isRest(k) ? ['bottle', 'tin', 'jar'].includes(food(k).kind) ? 'clunk' : 'patter' : isFood(k) ? food(k).way === 'drink' ? 'clunk' : 'plop' : isCan(k) || metal.has(k) ? 'clunk' : k === 'sticks' ? 'stick' : isFind(k) ? 'patter' : 'plop'
