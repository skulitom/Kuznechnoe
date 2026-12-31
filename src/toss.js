import { eyeHeight, inBody } from './walk.js'
import { binAhead, holds, restIn, roomy } from './bins.js'
import { blow, isGlass } from './glassPlan.js'
import { isPart } from './partPlan.js'
import { fitsFood, food, isDevice, isFood, isRest, left, remainder, single, softPacket } from './foodPlan.js'
import { balloons, blocks, boxes } from './presents.js'
import { dialId } from './dialPlan.js'
import { deckId, tapeIds } from './tapeList.js'
import { handful, isFind, mouthful } from './foragePlan.js'
import { rodId } from './fishPlan.js'
import { heldItem } from './pocket.js'
import { isHat } from './hats.js'
import { isApparel, isClothing, isLooseWear, isOnlyOne } from './apparel.js'
import { heldHelmet } from './powerHousePlan.js'
import { isPaper } from './paperPlan.js'
import { bareFor, placeReserved } from './lostPlan.js'
import { canChangeShoes } from './shoes.js'
import { isCan } from './sprayPlan.js'
import { isSkewer } from './firePlan.js'
import { isCracker, throwTime as crackerTime } from './crackerPlan.js'
import { popperId } from './popperPlan.js'
import { isRare } from './rarePlan.js'
import { eatTime, throwTime as burTime } from './forage.js'
import { blowTime, puffs } from './dandelion.js'
import { strewTime } from './feedPlan.js'
import { layTime } from './remedy.js'
import { stokeTime } from './campfire.js'
import { along, canPickUp, dropPose, flingTime, gliders, handoffGrace, isThing, knocks, loft, mostNumbers, power, share, speedOf, standing, tapTime } from './tossPlan.js'
import { aimHoop, meetRim, shootFrom } from './basketball.js'
import { hand, meets, rebound } from './rooms.js'
import { leavesAt, throwWay } from './throwPose.js'
import { sizeOf, solidThings } from './solid.js'
import { withinReach } from './fireworks.js'
import { clearLine } from './clearLine.js'
import { story } from './gameMode.js'
import { edgeNormal, openGround } from './outskirts.js'

const gravity = 9.81
const handReach = .95
export const thick = .05
export const rippleTime = .65
const { hypot, sin, cos, atan2, min, max, sqrt, abs, floor, PI } = Math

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
// A nearly vertical bounce can leave a trace of sideways speed. Stop
// before the first roll step too, or three centimetres can take minutes.
const rollingSpeed = speed => speed < .1 ? 0 : speed

// Follow a throw to where it comes to rest. The whole way is worked out once,
// by whoever throws, so everybody sees the same arcs and the same landing.
export function flight({ x, y, z, vx, vy, vz }, { surface, soil = surface, wallAt, roofTop, room = () => {}, touch, waterAt = () => {}, ice = () => false, bodies = [], snow = false, lively = false, rings, bins = [], air, balloon = false, brittle, solids, settle }) {
  const legs = [], feeler = {}, seen = touch?.(feeler, x, y, z, 0, -1, 0, .1) !== undefined, ground = seen ? soil : surface, hop = lively ? .8 : .55
  let net, swish
  let from = { x, y, z, vx, vy, vz }, t = 0, total = 0, knocks = 0, drops = 0, floats = false, landed = false, struck, bin, heap, broken
  // Paper and discs lose lift on contact. A balloon stays light after a
  // tap, including off a wall or a friend's shoulder. Reserve wire space
  // for a final landing even when it is bouncing round a tight corner.
  let [ax, ay, az] = air ?? [0, -gravity, 0]
  const spare = () => mostNumbers - legs.flat().length
  const place = () => [from.x + from.vx * t + ax / 2 * t * t, from.y + from.vy * t + ay / 2 * t * t, from.z + from.vz * t + az / 2 * t * t]
  const velocity = () => ({ vx: from.vx + ax * t, vy: from.vy + ay * t, vz: from.vz + az * t })
  // The last step can span twelve centimetres. End the incoming arc
  // and start the rebound at the same instant, just outside the surface.
  function contact(tick, inside) {
    let low = t - tick, high = t
    for (let i = 0; i < 8; i++) {
      t = (low + high) / 2
      if (inside(...place())) high = t
      else low = t
    }
    t = low
    ;[x, y, z] = place()
    return velocity()
  }
  const turnTo = (vx, vy, vz) => {
    if (t) legs.push([from.x, from.y, from.z, from.vx, from.vy, from.vz, t, ...air ? [ax, ay, az] : []])
    total += t
    from = { x, y, z, vx, vy, vz }
    t = ax = az = 0
    if (balloon && air && spare() > 20) air = [0, ay, 0]
    else {
      ay = -gravity
      air = null
    }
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
  const floorOf = (a, h, b, inside, deep) => {
    const roof = inside ? -Infinity : roofTop(a, b), face = deep > 0 && touch?.(feeler, a, h, b, 0, -1, 0, deep)
    return max(inside ? inside.floor : ground(a, b), roof < h ? roof : -Infinity, face?.ny > .5 ? face.y : -Infinity)
  }
  // Or something else that lies there.
  const level = (a, h, b, inside, deep) => max(floorOf(a, h, b, inside, deep), solids?.top(a, b, h) ?? -Infinity)
  // In a room there is nothing but what you see, except for the glass on the way in or out. The
  // edge of a roof, a step or a kerb is a wall as well, and until the town is measured any roof.
  const solid = (a, h, b, seen) => {
    const here = room(x, y, z), at = room(a, h, b), top = roofTop(a, b)
    return solids?.inside(a, h, b) || (!(seen && here && at) && wallAt(a, h, b, seen)) || ((at ?? here)?.floor ?? ground(a, b)) + thick > max(h, y + .16) || (h <= top && y <= top && (roofTop(x, z) < y - 1 ? h > top - .3 : !seen && h > top - .25))
  }
  // Glass that hits something too hard stays in pieces where it broke.
  const breaks = (into, along, limit) => {
    if (!limit || !(t || legs.length) || blow(into, along) < limit) return
    turnTo(0, 0, 0)
    return broken = legs.length
  }
  while (total + t < 18 && spare() > 13) {
    // Twelve centimetres at a time.
    const tick = min(1 / 30, .12 / hypot(from.vx + ax * t, from.vy + ay * t, from.vz + az * t))
    const previous = t
    t += tick
    let [nx, ny, nz] = place()
    const v = velocity()
    // Down through the opening of a litter bin.
    const above = v.vy < 0 && bins.find(b => b !== heap && y >= b.y && ny < b.y + .4 && hypot(nx - b.x, nz - b.z) < b.r)
    const open = above || heap && hypot(nx - heap.x, nz - heap.z) < heap.r + .04
    if (above && ny < above.y + .03) {
      x = nx
      y = ny
      z = nz
      if (above.full) {
        // It tumbles off the heap, back towards whoever threw it.
        heap = above
        const way = Math.atan2(-v.vx, -v.vz) + .4, a = sin(way), b = cos(way), p = x - heap.x, q = z - heap.z, along = p * a + q * b
        const up = 1 + 1.5 * heap.r, out = max(1.1, (sqrt(max(0, along ** 2 + heap.r ** 2 - p * p - q * q)) - along + .1) * gravity / 2 / up)
        turnTo(a * out, up, b * out)
        continue
      }
      bin = above
      const rest = bin.rest ?? { x: bin.x, y: y - .2 - thick, z: bin.z }
      if (!breaks(hypot(v.vx, v.vy, v.vz), 0, brittle?.wall)) turnTo(0, 0, 0)
      const drop = max(.02, y - rest.y - thick), fall = (sqrt(1 + 2 * gravity * drop) - 1) / gravity
      legs.push([x, y, z, (rest.x - x) / fall, -1, (rest.z - z) / fall, fall])
      total += fall
      landed = true
      x = rest.x
      y -= drop
      z = rest.z
      break
    }
    const hurt = !struck && bodies.find(p => inBody(p, nx, ny, nz) && !inBody(p, x, y, z))
    if (hurt) {
      struck = hurt
      const hit = contact(tick, (a, h, b) => inBody(hurt, a, h, b))
      turnTo(hit.vx * -.16, max(0, hit.vy * .3) + .5, hit.vz * -.16)
      continue
    }
    if (rings && !net) {
      const hit = meetRim(rings, from, t, tick, nx, ny, nz, v)
      if (hit) {
        t = Math.min(t, hit.at)
        ;[x, y, z] = place()
        if (hit.net) {
          // The net gives way and releases the ball back into the yard.
          net = hit.net
          turnTo((net.x - x) * 7 + .76 * net.fx, v.vy * .69, (net.z - z) * 7 + .76 * net.fz)
          swish ??= legs.length
        } else {
          if (++knocks > 9) break
          rebound(v, hit, .64, .87)
          turnTo(v.vx, v.vy, v.vz)
        }
        continue
      }
    }
    if (net) {
      // The drawn cords are flexible. They must not act as solid walls.
      if (ny > net.y - .52) {
        x = nx
        y = ny
        z = nz
        continue
      }
      net = null
    }
    const here = room(x, y, z)
    let at = room(nx, ny, nz) ?? here
    const way = hypot(nx - x, ny - y, nz - z) || 1e-9, dx = (nx - x) / way, dy = (ny - y) / way, dz = (nz - z) / way
    const hit = meets(touch, solid, feeler, x - dx * .04, y - dy * .04, z - dz * .04, dx, dy, dz, .04 + thick + way), wall = hit?.ny <= .5 && !open
    if (wall) {
      // Back to the moment it touched.
      t -= tick * (1 - max(0, min(1, (hit.distance - .04 - thick) / way)))
      ;[nx, ny, nz] = place()
    } else if (here && v.vy > 0 && ny > here.ceiling - thick) {
      const top = contact(tick, (_, h) => h > here.ceiling - thick)
      turnTo(top.vx * .7, -.2 * top.vy, top.vz * .7)
      continue
    }
    const base = open ? -Infinity : level(nx, y + .04, nz, at, v.vy > 0 ? 0 : y - ny + .04 + thick)
    if (ny > base + thick) {
      x = nx
      y = ny
      z = nz
      if (!wall) continue
      const into = -(v.vx * hit.nx + v.vy * hit.ny + v.vz * hit.nz)
      if (breaks(into, sqrt(max(0, v.vx ** 2 + v.vy ** 2 + v.vz ** 2 - into ** 2)), brittle?.wall)) {
        // The pieces drop down in front of the wall.
        const off = .16, a = x + hit.nx * off, b = z + hit.nz * off, low = level(a, y, b, room(a, y, b) ?? here, 6) + thick
        if (y > low + .02) {
          const fall = sqrt(2 * (y - low) / gravity)
          legs.push([x, y, z, (a - x) / fall, 0, (b - z) / fall, fall])
          total += fall
          x = a
          y = low
          z = b
        }
        landed = true
        break
      }
      if (++knocks > 9) break
      rebound(v, hit, lively ? .6 : .3, lively ? .9 : .75)
      turnTo(v.vx, v.vy, v.vz)
      continue
    }
    // The wall may already have shortened this step. A raised edge at
    // its foot cannot move the landing back into the previous step.
    if (v.vy < -.5) t = max(previous, t - (base + thick - ny) / -v.vy)
    ;[x, , z] = place()
    y = base + thick
    // On top of something, and not on the floor or the ground itself.
    let high = floorOf(x, y + .04, z, at, .5) > (at ? at.floor : ground(x, z)) + .3
    if (!high && lake(x, z, base)) {
      floats = landed = true
      turnTo(0, 0, 0)
      break
    }
    // What it can roll on to, and the slope of the floor under all that lies about.
    const onto = (a, b) => level(a, y + .1, b, at, .5), lies = (a, b) => floorOf(a, y + .1, b, at, .5)
    const [a, b] = high ? slope(lies, x, z) : at ? [0, 0] : slope(ground, x, z), long = hypot(a, 1, b)
    const into = (v.vx * -a + v.vy - v.vz * b) / long
    const [tx, ty, tz] = [v.vx + into * a / long, v.vy - into / long, v.vz + into * b / long]
    if (brittle && breaks(-into, hypot(tx, ty, tz), brittle.floor(x, z, high))) {
      landed = true
      break
    }
    const deep = snow && !at && !ice(x, z), bounce = lively ? deep ? .34 : .64 : deep ? .1 : .3
    if (-into * bounce > (balloon ? .6 : 1.1) && legs.length < (lively ? 5 : 3)) {
      turnTo(tx * hop - bounce * into * -a / long, ty * hop - bounce * into / long, tz * hop - bounce * into * -b / long)
      continue
    }
    turnTo(0, 0, 0)
    // From here it slides or rolls, slower uphill and faster downhill, until friction has the better of it.
    const track = [[x, y, z, 0, rollingSpeed(hypot(tx, tz) * (lively ? .8 : .5))]], pull = gravity * (lively || high ? .6 : 1)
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
      const step = max(.03, min(.08, speed / 50)), c = x + ux * step, d = z + uz * step, next = onto(c, d), hit = meets(touch, solid, feeler, x, y, z, ux, 0, uz, step + thick), wall = hit?.ny <= .5 && hit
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
      speed = rollingSpeed(sqrt(max(0, was * was - 2 * step * (grip + (lively ? .08 * was * was : 0)) - 2 * pull * max(-step, next + thick - y))))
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
      if (story() && !openGround(x + ux * .1, z + uz * .1)) break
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
  if (settle && !bin && !floats && !broken) {
    // On top of what lies there already, or beside it with one more little hop.
    const to = settle({ x, y: y - thick, z }, (a, b) => solid(a, y + .02, b, seen) ? Infinity : level(a, y + .05, b, room(a, y, b), .5)), dx = to.x - x, dy = to.y + thick - y, dz = to.z - z
    if (hypot(dx, dy, dz) > .002) {
      const time = .1 + .25 * hypot(dx, dz)
      if (spare() > 6) {
        legs.push([x, y, z, dx / time, dy / time + gravity / 2 * time, dz / time, time])
        total += time
      }
      x += dx
      y += dy
      z += dz
    }
  }
  // The place is where its underside rests.
  for (const leg of legs) {
    leg[0] -= x
    leg[1] -= y
    leg[2] -= z
  }
  return { x, y: y - thick, z, legs, floats, struck, ...(bin && { bin: bin.i }), ...(broken && { broken }), ...(rings?.length && { swish: swish ?? 0 }) }
}

// Holding the button draws the arm back, and letting go throws what is in the
// hand. It then belongs to whoever picks it up.
// `hold` takes something else in hand, `stop` ends a meal after this mouthful,
// and `drops` is everything lying about.
export function tossPlay({ s, player, bag, rooms, basketball, hold, recycled = () => {}, stop = () => {}, drops, send, crack = () => {}, prick = () => {}, lob = () => {}, impact = () => {}, sound = () => {}, friends = () => [], drawn, hosting = () => true, remove = () => {}, bases = () => [], bins = [], deck, fits = () => true, self = () => 0, take = () => {}, slingBusy = () => false, strength = () => 7.3, random = Math.random }) {
  s.pull = s.flung = 0
  s.fling = Infinity
  let held, pressed, late = false, after, thrown = 0, waiting = false, swept = 0, trod
  const measure = (k, r, n) => sizeOf(k, r, n, s.season === 3)
  const solid = solidThings(dropPose, measure)
  const throwSurface = (x, z) => player.throwSurface ? player.throwSurface(x, z) : player.surface(x, z)
  const time = () => held ?? 0
  const quiet = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.wave && !s.binoculars
  const eating = () => s.eating < eatTime || s.blowing < blowTime || s.burThrow < burTime || s.strewing < strewTime || (s.food && s.mealAge < Infinity)

  // What is in the hand now, and what is left of it.
  function inHand() {
    if (s.lens) return { k: 'lens' }
    if (s.rocket) return bag.rockets ? { k: 'rockets' } : undefined
    if (s.sparkler) return s.sparkTime || bag.sparklers ? { k: 'sparklers', r: max(0, s.sparkTime || 0) } : undefined
    if (s.can) return { k: s.can }
    if (s.cracker) return s.crackerLit > 0 ? { k: s.cracker, lit: true } : !(s.crackerThrow < crackerTime) && bag.crackers(s.cracker) ? { k: s.cracker } : undefined
    if (s.finds || s.food) return one(s.finds || s.food)
    if (s.apparel || s.paper) return one(s.apparel || s.paper)
    if (s.snowball) return { k: 'snowball' }
  }
  // A jacket lies there in its colour, and a helmet remembers its number.
  const loose = id => ({ k: bag.looseWear(id), ...(id === 'helmet' && { r: heldHelmet(s) }) })
  // While the host decides a swap, keep the outgoing cassette's place
  // free. Even giving a spare away can need that place on refusal.
  const ejecting = k => k === tapeIds[s.deck?.tape] && tapeIds.some(id => bag.installing?.has(id))
  // The next one of a kind, in the hand or in the bag.
  function one(k) {
    if (bag.lastForDeck?.(k) || ejecting(k)) return
    if (k === 'thermos' && bag.thermosReserved) return
    if (isApparel(k)) return bag.packed(k) > 0 ? loose(k) : undefined
    if (isPaper(k)) return bag.hasPaper(k) ? { k } : undefined
    if (isFind(k)) return s[k] ? { k, ...(mouthful[k] > 1 && { n: min(mouthful[k], s[k]) }), ...(k === 'clocks' ? { r: s.fluff } : k === 'burs' && { r: s.burDry ? 1 : 0 }) } : undefined
    if (isFood(k)) {
      const r = k === s.food ? s.foodLeft : left(k, bag.portions(k))
      return r ? { k, r, ...(k === dialId && { dial: bag.dial }), ...(isSkewer(k) && { t: s.toasts?.[k] ?? 0 }) } : undefined
    }
    if (k === 'sparklers') return bag.sparklers ? { k, r: 0 } : undefined
    if (k === 'lens' ? bag.lenses : k === 'rockets' ? bag.rockets : k === 'snowball' ? s.hasSnowball : isCan(k) ? bag.cans.has(k) : bag.crackers(k)) return { k }
  }
  // One leaves the bag. A handoff can fail to save (false), whereas a
  // successful transfer can leave the hand empty (null).
  function part({ k, n = 1, r }, required = false, source = s.apparel) {
    let removed = true, next = null
    if (isLooseWear(k)) {
      removed = bag.dropWear(source, true, required)
      if (bag.packed(source)) next = source
    } else if (isPaper(k)) removed = bag.crumple(k, required)
    else if (k === 'lens') removed = bag.useLens(required)
    else if (k === 'rockets') {
      removed = bag.useRocket(required)
      if (bag.rockets) next = 'rocket'
    } else if (k === 'sparklers') {
      if (r) s.sparkTime = s.sparkReach = 0
      else removed = bag.useSparkler(required)
      if (bag.sparklers) next = 'sparkler'
    } else if (isCan(k)) removed = bag.cans.delete(k, required)
    else if (isCracker(k)) {
      removed = bag.useCracker(k, required)
      if (bag.crackers(k)) next = k
    } else if (isFind(k)) {
      s[k] -= n
      if (required && !bag.save()) {
        s[k] += n
        return false
      }
      if (k === 'clocks') s.fluff = s.clocks ? puffs : 0
      return s[k] ? k : null
    } else if (isFood(k)) {
      removed = bag.eatFood(k, r, required)
      // Standing at a bin, the next empty one comes to hand.
      next = bag.portions(k) ? k : isRest(k) ? bag.rests()[0] ?? null : k === 'samolyotik' && bag.portions('tetrad') ? 'tetrad' : null
    } else if (k === 'snowball') s.hasSnowball = false
    return required && !removed ? false : next
  }

  // Keep the first button through a mouthful too. Another button may
  // come up or lose capture while this one is still aiming.
  function press(button = 'throw') {
    if (pressed) return
    pressed = button
    late = false
    // Finish the mouthful first.
    if (eating()) return stop()
    begin()
  }
  function begin() {
    if (held !== undefined || s.fling < Infinity || eating() || !quiet() || !inHand() || s.food === deckId && !deck?.ready()) return
    held = 0
    return true
  }
  function cancel(button) {
    if (button !== undefined && pressed !== button) return
    pressed = undefined
    late = false
    held = undefined
  }
  function release(button = 'throw') {
    if (pressed !== button) return
    pressed = undefined
    if (held === undefined) {
      late = eating()
      return
    }
    return go(power(held))
  }
  function launch(force, glide) {
    const y = player.surface(s.x, s.z) + s.jump + eyeHeight(s), up = s.pitch - (glide?.loft ?? loft(glide ? 1 : force)) * cos(s.pitch) ** 2, run = player.velocity()
    // No two throws are quite the same, so a handful does not land in a pile.
    const yaw = s.yaw + (random() - .5) * (.18 - .145 * force), speed = (glide?.speed ?? speedOf)(force) * (1 + (random() - .5) * (.16 - .1 * force))
    return {
      ...hand(rooms?.touch, player.wallAt, { x: s.x, y, z: s.z, yaw: s.yaw }),
      vx: -sin(yaw) * cos(up) * speed + .6 * run.x, vy: -sin(up) * speed * (glide && up < 0 ? glide.climb : 1), vz: -cos(yaw) * cos(up) * speed + .6 * run.z,
    }
  }
  // What lies in a bin already, and a place for the next thing on top of it.
  const filled = i => {
    let n = 0
    for (const [, item] of drops()) if (item.b === i) n++
    return n
  }
  const around = k => bins.filter(b => hypot(b.x - s.x, b.z - s.z) < 40 && (roomy(b) || k !== 'backpack' && food(k)?.way !== 'sled')).map(b => {
    const n = filled(b.i)
    return { ...b, rest: restIn(b, n), full: n >= holds(b) }
  })
  // A throw that would nearly go into a bin does.
  function towards(shot, list) {
    let best, least = Infinity, time
    for (const b of list) {
      const rise = shot.vy ** 2 + 2 * gravity * (shot.y - b.y), t = (shot.vy + sqrt(rise)) / gravity, far = hypot(b.x - shot.x, b.z - shot.z)
      const off = rise > 0 ? hypot(shot.x + shot.vx * t - b.x, shot.z + shot.vz * t - b.z) : Infinity
      if (off > min(1.15, .4 + .13 * far) || off >= least) continue
      best = b
      least = off
      time = t
    }
    if (!best) return shot
    const spread = .5 * best.r * random(), a = 6.28 * random()
    return { ...shot, vx: (best.x + spread * cos(a) - shot.x) / time, vz: (best.z + spread * sin(a) - shot.z) / time }
  }
  // Across the way it flies, to one side or the other.
  function drift({ sink, drift }) {
    const aside = (random() * 2 - 1) * drift
    return [cos(s.yaw) * aside, -sink, -sin(s.yaw) * aside]
  }
  const course = (shot, k, list, air, a, { r, n } = {}) => flight(shot, {
    air, balloon: !!balloons[k], solids: solid, settle: (at, level) => solid.rest(k, { ...at, a, r, n }, level, 1),
    surface: throwSurface, soil: player.soil, wallAt: player.wallAt, roofTop: player.roofTop, waterAt: player.waterAt, ice: player.sled?.ice, room: player.room, touch: rooms?.touch, snow: s.season === 3, bodies: friends(), lively: k === 'myach', bins: list,
    rings: k === 'myach' ? basketball?.rings : undefined,
    brittle: isGlass(k) && { wall: 7.3, floor: strength },
  })
  // In a bin a thing leans along the wall, not into it.
  const leaning = (b, { x, z }) => atan2(x - b.x, z - b.z) + PI / 2
  const anyWay = () => random() * 6.28 - 3.14
  const landed = (thing, end, a) => ({
    ...thing, x: end.x, y: end.y, z: end.z, legs: end.legs,
    a: end.bin === undefined ? a : leaning(bins.find(b => b.i === end.bin), end), s: floor(random() * 1e6),
    ...(end.floats && { w: 1 }), ...(end.bin !== undefined && { b: end.bin }),
    ...(end.broken && { g: end.broken }), ...(end.swish !== undefined && { swish: end.swish }),
  })
  function basket() {
    if (s.food !== 'myach' || !basketball || !quiet() || s.seat || s.jump || s.wading || s.fling < Infinity ||
        held !== undefined || eating() || !inHand()) return
    return aimHoop(basketball.rings, s, player.surface(s.x, s.z) + eyeHeight(s))
  }
  function shoot(id) {
    const aim = basket()
    if (aim && aim.id === id) return go(.65, aim)
  }
  // There is one cassette player for everybody, and it keeps its own place. A
  // tap puts it down, as with the key for that. It is too big for a bin.
  function flingDeck(force) {
    if (!deck?.ready()) return
    if (!force) return deck.put()
    const a = anyWay(), end = course(launch(force), deckId, [], undefined, a), { x, y, z, floats } = end
    if (story() && !openGround(x, z)) return
    s.fling = 0
    if (!deck.fling(floats ? undefined : { x, y, z, a })) {
      s.fling = Infinity
      return
    }
    thrown++
    s.flung = force
    after = null
    sound('toss', s)
    if (floats) sound('splash', end)
    return deckId
  }
  function go(force, aim) {
    held = undefined
    const thing = quiet() && !eating() && inHand()
    if (!thing) return
    if (thing.k === deckId) return flingDeck(force)
    // A snowball needs the force as it leaves the hand. Keep the last
    // successful throw in case there's no room to send this one.
    const previous = s.flung
    thrown++
    s.flung = force
    const { k, lit } = thing
    // These have throws of their own: a burning fuse, hooks that cling to a
    // coat, and snow that bursts.
    if (lit) return crack(.36 + 1.2 * force), k
    if (k === 'burs' && force && prick(.55 + .75 * force)) return k
    if (k === 'snowball' && force && lob(6 + 13 * force)) return k
    const glide = gliders[k], list = glide ? [] : around(k), start = launch(force, glide)
    const shot = aim ? shootFrom(start, aim) : towards(start, list), a = glide ? atan2(-shot.vx, -shot.vz) : anyWay(), end = course(shot, k, list, glide && drift(glide), a, thing)
    // A guest can get a refused throw back. Pay only after the host
    // confirms this particular flight, never from a replay or a saved drop.
    const active = s.overnight?.gear
    const pay = end.bin !== undefined && isRest(k) && bag.binCapacity(0, active)
      ? () => recycled(bag.recycle(1, active, k), end) : undefined
    const local = hosting()
    if (!send({ ...landed(thing, end, a), ...fromCell(k) }, local ? undefined : pay)) {
      thrown--
      s.flung = previous
      return 'full'
    }
    after = part(thing)
    if (local) pay?.()
    s.fling = 0
    sound('toss', s)
    return k
  }
  // Where clothes were in the pockets, in case the throw comes back. This
  // never travels to friends.
  function fromCell(k, source = s.apparel) {
    return isLooseWear(k) && source && { cell: bag.wearCell(source) }
  }
  // The jacket on the ground has a colour. In the bag an original jacket
  // and a jacket of that colour are still two separate choices.
  const heldKey = thing => isLooseWear(thing?.k) ? s.apparel : thing?.k
  // Laid down and not thrown: on whatever flat thing is looked at, on top of a pile, or else on the
  // ground ahead, and into a bin if that is what one looks into. `k` comes straight from the bag. Without it, it is
  // what the hand holds.
  const feeler = {}
  function spotAhead(thing, a) {
    const { k, r, n } = thing
    const y = player.surface(s.x, s.z) + s.jump + eyeHeight(s), c = cos(s.pitch), dx = -sin(s.yaw) * c, dy = -sin(s.pitch), dz = -cos(s.yaw) * c
    const hit = rooms?.touch?.(feeler, s.x, y, s.z, dx, dy, dz, 2.1), flat = hit?.ny > .8
    const pile = solid.seen(s.x, y, s.z, dx, dy, dz, 2.5)
    if (pile && !pile.box.round && !(hit?.distance < pile.distance)) return onTop(pile, thing, y - .1)
    // Looking at the wall behind a desk or over a table, it goes on what is under there.
    const far = flat ? hit.distance : hit ? max(.3, hit.distance - .14) : .85, x = s.x + dx * far, z = s.z + dz * far
    const under = flat ? hit : rooms?.touch?.(feeler, x, y + dy * far, z, 0, -1, 0, 2)
    if (under?.ny > .8) {
      const water = s.season !== 3 && player.waterAt(x, z)
      if (!water || under.y > water.level) return beside(k, { x, y: under.y, z, a, r, n })
    }
    // Before anything around here has been measured, the ground is where one looks.
    const ahead = hit === undefined && dy < 0 ? eyeHeight(s) * c / -dy : Infinity
    const at = ahead > .3 && ahead < 1.2 ? player.dropPoint(0, ahead) : player.dropPoint((random() - .5) * .5)
    return at && beside(k, { ...at, a, r, n })
  }

  // Nudge a letter into the row if its place is clear and level. Aiming
  // directly at another block still goes through onTop and builds a tower.
  function row(at, level) {
    let nearest = at, gap = .05
    solid.beside(at.x, at.z, at.y + .02, at.y + .05, (x, z, b) => {
      if (!blocks[b.k] || abs(b.y - at.y) > .012) return
      for (const side of [-.08, .08]) {
        const u = b.x + side * b.c, v = b.z - side * b.s
        const d = hypot(u - at.x, v - at.z)
        if (d >= gap) continue
        const y = level(u, v)
        if (abs(y - at.y) > .012) continue
        nearest = { x: u, y, z: v, a: b.a }
        gap = d
      }
    })
    return nearest
  }
  // Next to what lies there already, on the same floor and not in a wall.
  function beside(k, at) {
    const level = (x, z) => player.wallAt?.(x, at.y + .1, z) ? Infinity :
      max(rooms?.touch?.(feeler, x, at.y + .1, z, 0, -1, 0, .3)?.y ?? -Infinity,
        player.room?.(x, at.y + .1, z)?.floor ?? throwSurface(x, z), solid.top(x, z, at.y + .1))
    const spot = blocks[k] ? row(at, level) : at
    return { ...spot, ...solid.rest(k, spot, level) }
  }
  // Straight on to the thing that is looked at, with its sides along the sides of that one. On
  // something long it goes where one looks. `most` is as high as the hands reach.
  function onTop({ box, distance }, { k, r, n }, most) {
    const own = measure(k, r, n), c = cos(s.pitch), x = s.x - sin(s.yaw) * c * distance - box.x, z = s.z - cos(s.yaw) * c * distance - box.z
    const quarter = own.u > own.v * 1.3 === box.u > box.v * 1.3 ? 0 : PI / 2
    const a = blocks[k] && blocks[box.k] ? box.a : atan2(sin(box.a + quarter), cos(box.a + quarter)) + (random() - .5) * .16
    const [u, v] = quarter ? [own.v, own.u] : [own.u, own.v], keep = (way, room) => max(-room, min(room, way))
    const p = keep(x * box.s + z * box.c, max(0, box.u - u)), q = keep(x * box.c - z * box.s, max(0, box.v - v))
    const at = { x: box.x + p * box.s + q * box.c, y: box.top, z: box.z + p * box.c - q * box.s, a, r, n }, to = solid.rest(k, at, (x, z) => solid.top(x, z, at.y + .02))
    return to.y < most ? { ...to, a } : undefined
  }
  function put(k, packed = false) {
    // Straight off the body, or out of the hand or a pocket.
    const worn = !packed && isApparel(k)
    if (worn && (!bag.wears(k) || (isHat(k) ? s.helmet : isClothing(k) && !canChangeShoes(s)))) return
    const own = inHand(), mine = !worn && (k === undefined || k === heldKey(own))
    const thing = mine ? own : worn ? loose(k) : one(k)
    if (!thing || thing.lit || thing.k === deckId || !quiet() || held !== undefined || s.fling < Infinity) return
    if (mine && eating()) return stop()
    if (mine && binAhead(bins, { x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z }, s.yaw, s.pitch)) return go(0)
    // Set letters and covers down facing the reader. Throws still tumble.
    const a = blocks[thing.k] || boxes[thing.k] ? atan2(sin(s.yaw), cos(s.yaw)) : anyWay()
    const at = spotAhead(thing, a)
    if (!at || at.y > player.surface(s.x, s.z) + s.jump + 1.9 || story() && !openGround(at.x, at.z)) return 'nowhere'
    const origin = worn ? { cell: { id: k, worn: true } } : fromCell(thing.k, k)
    if (!send({ ...thing, ...at, s: floor(random() * 1e6), legs: null, ...origin })) return 'full'
    if (worn) bag.dropWear(k, false)
    else {
      const next = part(thing, false, k)
      if (mine) hold(next ?? null)
    }
    sound(landing(thing.k), at, .35)
    return thing.k
  }
  // Snapshot just one transferable item. Re-read it at payment time: the
  // player may have eaten, dropped or equipped it while waiting for a reply.
  function gift(k) {
    if (!isThing(k) && !isApparel(k) || isPaper(k) || !quiet() || held !== undefined || s.fling < Infinity || k === deckId || bag.lent?.has(k)) return
    const own = inHand(), mine = k === heldKey(own)
    if (mine && eating()) return
    const thing = mine ? own : one(k)
    if (!thing || thing.lit || k === 'sparklers' && thing.r > 0) return
    if (isFood(k) && !(bag.portions(k) >= thing.r)) return
    if (isCan(k) && !bag.cans.has(k) || k === 'lens' && !bag.lenses || k === 'snowball' && !s.hasSnowball) return
    return thing
  }
  function handOver(thing, source = thing.k) {
    const fresh = gift(source)
    if (!fresh || !['k', 'n', 'r', 'dial', 't'].every(key => fresh[key] === thing[key])) return false
    const mine = heldKey(inHand()) === source, next = part(thing, true, source)
    if (next === false) return false
    if (mine) hold(next ?? null)
    return true
  }
  // Into the hands of the friend in front of you, and to their feet if they
  // have no room for it. `given` is something that was not in the hand itself.
  function give(friend, given) {
    const thing = given ?? (quiet() && !eating() && inHand())
    if (!thing || thing.lit || thing.k === deckId) return
    const from = launch(0), y = friend.y, x = friend.x + (s.x - friend.x) * .3, z = friend.z + (s.z - friend.z) * .3, chest = 1.12 - .5 * (friend.crouch ?? 0)
    if (story() && !openGround(x, z)) return
    const t = .34, fall = sqrt(2 * chest / gravity), up = [from.x - x, from.y - y, from.z - z]
    const item = { ...thing, ...fromCell(thing.k), x, y, z, to: friend.slot, a: random() * 6.28 - 3.14, s: floor(random() * 1e6),
      legs: [[...up, -up[0] / t, (chest - up[1]) / t + gravity / 2 * t, -up[2] / t, t], [0, chest, 0, 0, 0, 0, fall]] }
    if (!send(item)) return
    if (!given) {
      after = part(thing)
      s.fling = s.flung = 0
    }
    sound('toss', s)
    return thing.k
  }
  // A catch has to reach the moving item from the chest. Check the drawn
  // room, things stacked on the floor, and the collision walls in between.
  function clearCatch(dx, high, dz, y) {
    const dy = high - 1.12 + .5 * (s.crouch ?? 0), from = y - dy, far = hypot(dx, dy, dz)
    if (far < .01) return true
    const ux = dx / far, uy = dy / far, uz = dz / far
    if (rooms?.touch?.(feeler, s.x, from, s.z, ux, uy, uz, far) || solid.seen(s.x, from, s.z, ux, uy, uz, far)) return false
    const blocked = player.snowBlocked ?? player.wallAt
    return !blocked || clearLine(blocked, s, { x: s.x + dx, z: s.z + dz }, from, y)
  }
  function slingFree(item) {
    if (item.lit || item.k === 'sparklers' && item.r > 0 || s.sparkTime || s.crackerLit > 0) return false
    if (s.busy || s.seat || s.ride || s.hold || s.hang || s.onShoulders || s.offer || s.tied ||
        s.use || s.spraying || s.reaching || s.tapes || s.cast || s.laserOn || s.roasting ||
        s.stoking < stokeTime || s.laying < layTime || s.fling < Infinity || held !== undefined ||
        s.crackerThrow < crackerTime || s.line && s.line.stage !== 'ready' ||
        eating() || slingBusy()) return false
    return !s.food || !['deck', 'sled', 'fish', 'tie', 'strand', 'map', 'dial'].includes(food(s.food)?.way)
  }
  // Direct handoffs keep their reservation. A free throw must come from
  // someone the player faces, at a height where it can be caught.
  function caught(item) {
    if (item.asked || item.missed || item.b !== undefined || item.g && item.age >= item.crash || item.by === undefined || item.by === self() || s.mode !== 'walk' || s.swimming || player.climbing || refuses(item)) return
    const age = item.age ?? 0
    if (item.to === self()) return age >= item.legs?.[0][6] && age < item.time + handoffGrace
    // What only falls because its pile gave way is no throw.
    if (item.to !== undefined || !item.legs || !(hypot(item.legs[0][3], item.legs[0][5]) > .4) || age >= item.time || age < .12 || !quiet()) return
    const { x, y, z } = along(item, age, spot), dx = x - s.x, dz = z - s.z, far = hypot(dx, dz), high = y - player.surface(s.x, s.z) - s.jump
    const [a, , b] = item.legs[0], fx = item.x + a - s.x, fz = item.z + b - s.z
    if (!(far < handReach + 1 && high > .35 && high < 2.15 && (-fx * sin(s.yaw) - fz * cos(s.yaw)) / hypot(fx, fz) > .3)) return
    const carrying = heldItem(s) || inHand()
    if (!carrying && far < handReach) return clearCatch(dx, high, dz, y)
    const grade = bag.craftGrade?.('sling')
    if (!grade || carrying && grade !== 2 || !slingFree(item)) return
    // Don't scoop up a sliding item or one that's already moving away.
    const before = along(item, age - .03, {})
    return item.legs[spot.leg].length !== 5 && hypot(before.x - s.x, before.z - s.z) > far && clearCatch(dx, high, dz, y)
  }
  // A pinned recipe can keep just one bottle from a whole stack.
  const empties = () => {
    let count = 0
    for (const n of bag.partsRoll().spare.values()) count += n
    return count
  }
  const bin = () => empties() ? opening() : undefined
  const opening = () => quiet() && held === undefined && !eating() ? binAhead(bins, { x: s.x, y: player.surface(s.x, s.z) + s.jump + eyeHeight(s), z: s.z }, s.yaw, s.pitch) : undefined
  // A deliberate reach to the rim. A full basket still bounces the pack out.
  function intoBin(to, k, lies, t) {
    const from = launch(0)
    if (lies >= holds(to)) {
      const over = { ...from, vx: (to.x - from.x) / t, vy: (to.y - from.y) / t + gravity / 2 * t, vz: (to.z - from.z) / t }
      const a = anyWay()
      return send(landed({ k, r: 1 }, course(over, k, [{ ...to, full: true }], undefined, a), a))
    }
    const { x, y, z } = restIn(to, lies)
    return send({ k, r: 1, x, y, z, b: to.i, a: leaning(to, { x, z }), s: floor(random() * 1e6),
      legs: [[from.x - x, from.y - y, from.z - z, (x - from.x) / t, (y - from.y) / t + gravity / 2 * t, (z - from.z) / t, t]] })
  }
  // Reaching for an ordinary bin with one thing in hand must never spend
  // the rest of the stack or a part set aside for a project.
  const spareEmpty = k => s.fling === Infinity && isRest(k) && bag.partsRoll().spare.has(k)
  const looseEmpty = () => spareEmpty(s.food) ? s.food : undefined
  function binOne(k, pocket = false) {
    const to = opening()
    if (!to || !spareEmpty(k) || (pocket ? isRest(s.food) : k !== s.food) || bag.binCapacity(0, s.overnight?.gear)) return
    if (!intoBin(to, k, filled(to.i), .4)) return 'full'
    bag.eatFood(k)
    if (!pocket) {
      s.fling = s.flung = 0
      after = null
    }
    return true
  }
  function tidy() {
    const to = bin()
    if (!to) return
    if (bag.binCapacity(0, s.overnight?.gear)) {
      const count = empties(), earned = bag.recycleEmpties(s.overnight?.gear)
      recycled(earned, to)
      if (!earned) return
      if (isRest(s.food) && !bag.portions(s.food)) hold(null)
      for (let i = 0; i < count; i++) bag.bin()
      return true
    }
    let n = 0
    const lies = filled(to.i)
    const { spare } = bag.partsRoll()
    const keys = [...spare.keys()].reverse()
    if (spare.has(s.food)) keys.unshift(...keys.splice(keys.indexOf(s.food), 1))
    // Show up to five throws but save each stack just once. If a shared
    // walk can't accept a throw, keep that pack and the rest of the bag.
    for (const k of keys) {
      const count = spare.get(k)
      let accepted = 0
      while (accepted < count && n < 5 && intoBin(to, k, lies + n, .4 + .13 * n)) {
        n++
        accepted++
      }
      if (n === 5) accepted = count
      if (accepted) bag.eatFood(k, accepted)
      if (accepted < count) break
    }
    if (isRest(s.food) && !bag.portions(s.food)) {
      s.fling = s.flung = 0
      after = null
    }
    return n > 0
  }
  // A visitor may have a working reader even if the host does not.
  // Clear shared empties on landing so a refund cannot be claimed twice.
  const collected = item => item.b !== undefined && isRest(item.k) && story() &&
    (s.overnight?.gear || friends().length || item.by !== undefined && item.by !== self())
  // What lies on top in the bin that you look down into. What you have just thrown away yourself
  // is left alone for a while.
  function top() {
    if (!quiet() || held !== undefined || s.jump || s.pitch < .3) return
    const b = binAhead(bins, { x: s.x, y: player.surface(s.x, s.z) + eyeHeight(s), z: s.z }, s.yaw, s.pitch)
    if (!b || hypot(b.x - s.x, b.z - s.z) > 1.5) return
    let best
    for (const [id, item] of drops()) if (id > 0 && item.b === b.i && !item.g && !collected(item) && !(item.age < item.time + (item.by === self() ? 6 : .3))) best = id
    return best
  }
  // Something else is in the hand now.
  function changed() {
    s.fling = Infinity
    s.pull = 0
    // Neither a held button nor a tap queued mid-bite belongs to the new item.
    cancel()
    after = undefined
  }

  // What lies about is solid, from the moment that it is on its way. When something is taken from
  // under other things, they come down, and whoever has the last word tells everybody where to.
  function solidify() {
    const was = []
    for (const [id, box] of bases()) {
      const old = base(id, box)
      if (old) was.push(old)
    }
    const list = drops()
    for (const id of solid.ids()) {
      const b = solid.get(id)
      if (b.of && list.get(id) !== b.of) was.push(solid.remove(id))
    }
    adopt(list, was)
    if (was.length && hosting()) letDown(was)
  }
  const frozen = new WeakMap()
  const afloat = (x, y, z) => s.season !== 3 && abs(player.waterAt?.(x, z)?.level - y) <= .01
  const adopt = (list, was) => {
    const winter = s.season === 3
    let rods
    for (const [id, item] of list) {
      if (item.b !== undefined || item.g) continue
      // An item can outlast the ice it was placed on. Check once on
      // arrival (including a save or late join), then only at a freeze or thaw.
      if (frozen.get(item) !== winter) {
        frozen.set(item, winter)
        if (winter && item.w) {
          delete item.w
          // Several things can float in the same place. Going from no
          // height to full height can lift one of them onto the others.
          if (item.k) was?.push({ ...solid.box(item.k, item), top: item.y, id, of: item })
        } else if (!item.w && afloat(item.x, item.y, item.z)) {
          item.w = 1
          // A saved winter pile may not have any colliders yet.
          if (item.k) was?.push(solid.remove(id) ?? { ...solid.box(item.k, item), id, of: item })
        } else if (item.k === rodId && !item.w) {
          // The ice rod is shorter. Keep its old box until the pile settles.
          const previous = solid.remove(id)
          if (previous) was?.push(previous)
          else if (was && hosting()) (rods ??= []).push(id)
        }
      }
      if (item.k && !item.w && !solid.has(id)) solid.add(id, { ...solid.box(item.k, item), of: item })
    }
    // The other drops in a save can arrive on either side of the rod.
    if (rods) for (const id of rods) {
      const previous = solid.savedRod(id)
      if (previous) was.push(previous)
    }
  }
  function letDown(was) {
    const moved = solid.falling(was, (x, z) => player.stand?.(x, z).level ?? player.snowGround?.(x, z), afloat)
    for (const { id, item, from, y, floats } of moved) {
      const { to, held, asked, swish, ...rest } = item
      const legs = from > y ? [[0, from - y, 0, 0, 0, 0, sqrt(2 * (from - y) / gravity)]] : undefined
      remove(id)
      solid.remove(id)
      send({ ...rest, y, ...(floats && { w: 1 }), ...(item.k === 'sparklers' && { r: max(0, item.r - item.age) }), legs })
    }
    if (moved.length) adopt(drops())
  }
  // Something big that things can lie on, such as a cushion or the stuck car: where it is now, or
  // nothing once somebody has it in their hands.
  function base(id, box) {
    const was = solid.get(id)
    if (was ? box && ['x', 'y', 'z', 'a', 'top', 'sliding'].every(k => was[k] === box[k]) : !box) return
    solid.remove(id)
    if (box) solid.add(id, { ...box, s: sin(box.a), c: cos(box.a), base: !box.solid })
    return was
  }
  // The thing that one looks at. In a pile it can be any of them.
  function aimed() {
    if (!quiet() || s.seat) return
    const feet = player.surface(s.x, s.z) + s.jump, y = feet + eyeHeight(s), c = cos(s.pitch), way = [-sin(s.yaw) * c, -sin(s.pitch), -cos(s.yaw) * c]
    const hit = solid.seen(s.x, y, s.z, ...way, 2.6)
    if (!hit || !(hit.box.id > 0) || drops().get(hit.box.id) !== hit.box.of || !canPickUp(hit.box.of, self()) || !withinReach(hit.box.of, { x: s.x, y: feet, z: s.z })) return
    const point = { x: s.x + way[0] * hit.distance, z: s.z + way[2] * hit.distance }
    const face = rooms?.touch?.(feeler, s.x, y, s.z, ...way, hit.distance), end = y + way[1] * hit.distance
    if (face?.distance < hit.distance - .05) return
    if (player.wallAt && !clearLine(player.wallAt, s, point, y, end) &&
        (face === undefined || !player.shelfReach?.(point, y, end))) return
    return hit.box.id
  }

  const spot = {}, alone = p => hypot(p.x - s.x, p.z - s.z) > 45 && !friends().some(q => hypot(p.x - q.x, p.z - q.z) < 45)
  function step(dt) {
    let moving = basketball?.step(dt) ?? false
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
      // The thumb tucks itself in under the next burr by itself.
      if (s.fling >= flingTime) after === 'burs' && s.finds === after ? changed() : hold(after ?? null)
    }
    waiting = false
    solidify()
    // Your own throw is still in the hand for a moment.
    const holding = s.fling < leavesAt(throwWay(s.finds || s.food), s.flung)
    const sweeping = (swept += dt) > 5
    if (sweeping) swept = 0
    for (const [id, item] of drops()) {
      if (!item.k) continue
      const before = item.age ?? 0
      item.age = before + dt
      item.held = holding && item.age < .2 && item.by === self()
      const flying = before < (item.time ?? 0)
      if (flying && item.age >= item.time && item.b !== undefined && item.by === self()) bag.bin(hypot(item.legs[0][0], item.legs[0][2]))
      if (id > 0 && caught(item)) {
        item.asked = item.age
        // A busy link may have room again before the throw passes us.
        if (take(id) === false) delete item.asked
        else sound(balloons[item.k] ? 'balloonTap' : 'plop', s, .5)
      }
      if (flying || standing[item.k] && before < (item.touch ?? 0) + standing[item.k]) moving = true
      // A bell inside the doll, and the hum of a top.
      if (standing[item.k] && item.legs && !item.w && before < item.touch && item.age >= item.touch) sound(item.k === 'yula' ? 'hum' : 'tinkle', item)
      if (item.legs && flying) {
        const goal = item.k === 'myach' ? basketball?.watch(item, before, id > 0, thick) : null
        item.knocks ??= knocks(item)
        for (const { at, hard, last } of item.knocks) if (before < at && item.age >= at) {
          if (goal != null && abs(at - goal) < .025) continue
          along(item, at, spot)
          // One startle per throw, even if it bounces many times. Glass
          // has its own instant of breaking, and a handoff is quiet.
          if (!item.g && item.to === undefined && !item.asked && at === item.knocks[0].at) impact(item, spot, hard)
          if (story()) {
            const { x, y, z } = spot, from = along(item, max(0, at - .03), {})
            const dx = x - from.x, dz = z - from.z, d = hypot(dx, dz)
            if (d > .01 && !openGround(x + dx / d * .15, z + dz / d * .15)) {
              const normal = edgeNormal(x, z)
              if (normal) item.ripple = { x, y: y + thick, z, at, ...normal }
            }
          }
          if (at > item.crash - .01) continue
          const hit = landing(item.k)
          const intoBin = last && item.b !== undefined
          sound(last && item.w ? 'splash' : intoBin ? (hardItems.has(hit) ? 'bin' : 'rustle') : hit, spot, hard)
        }
      }
      if (item.ripple && before < item.ripple.at + rippleTime) moving = true
      if (item.g && before < item.crash + 1.6) {
        moving = true
        if (before < item.crash && item.age >= item.crash) {
          if (item.by === self()) bag.unlock('glass')
          along(item, item.crash, spot)
          impact(item, spot, 1)
          sound(item.b === undefined ? 'shatter' : 'crash', spot)
        }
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
      // Pieces of glass crunch underfoot.
      if (item.g && item.b === undefined && item.age > item.time && hypot(item.x - s.x, item.z - s.z) < .6 && s.mode === 'walk' && !s.jump && !s.seat && abs(player.surface(s.x, s.z) - item.y) < .3 && !(trod && hypot(trod.x - s.x, trod.z - s.z) < .55)) {
        trod = { x: s.x, z: s.z }
        sound('shards', s, .4 + .6 * random())
      }
      // Snow melts and a sparkler burns down, wherever they lie. The bins are emptied and broken
      // glass is swept up while nobody is near.
      if (hosting() && id > 0 && collected(item) && item.age >= (item.time ?? 0)) remove(id)
      else if (hosting() && id > 0 && (sweeping && (item.b !== undefined && (isRest(item.k) || isFind(item.k) || item.g) && item.age > 240 || item.g && item.age > 420) && alone(item) || item.k === 'snowball' && s.season !== 3 || item.k === 'sparklers' && item.r > 0 && item.age >= item.r)) remove(id)
    }
    return moving
  }
  // Rest on the snow or paving you see, not on the simplified ground.
  function settle(item) {
    const under = solid.under(item)?.of
    if (under && under !== item) {
      if (under.seen === undefined) settle(under)
      item.seen = under.seen
      if (item.age < item.touch || !item.legs) item.lift = under.lift
      return
    }
    const ground = player.surface(item.x, item.z)
    // A roof, a counter or the floor of a room is drawn where it is.
    const seen = abs(item.y - ground) > .1 || player.room?.(item.x, item.y + .5, item.z) ? item.y : drawn?.(item.x, ground, item.z)
    item.seen = Number.isFinite(seen) ? max(-.03, min(.16, seen - item.y)) : 0
    // Still on its way: nobody will see it move.
    if (item.age < item.touch) item.lift = item.seen
  }

  // Why it cannot be picked up, if so.
  // A throw can still come back. The same amount has to fit when two
  // different things are picked up before the host answers either request.
  function reserve({ k = 'rockets', n = 1, r, cell }) {
    if (k === 'sparklers' && r) return
    if (isLooseWear(k)) return bag.reserve(cell?.id ?? bag.ownWear(k), n, cell?.worn)
    return bag.reserve(k, isFood(k) ? r : n)
  }
  function refuses({ k = 'rockets', n = 1, r }) {
    if (isLooseWear(k)) {
      const id = bag.ownWear(k)
      if (isOnlyOne(id) && (bag.owned(id) || bag.incoming?.has(id))) return 'hand'
      if (id === 'token' && !bag.tokenFits()) return 'unlinked'
      if (bag.packed(id)) return false
      // Even mid-jump or under a coat, a piece returning to the body
      // isn't a stack that a second pickup can join.
      if (placeReserved(s, bag, id)) return 'bag'
      if ((!isClothing(id) || canChangeShoes(s)) && bareFor(s, bag, id)) return false
      return !fits(id) && 'bag'
    }
    // Only whoever crumpled a sheet knows what it was.
    if (isPaper(k)) return !bag.crumpled(k) && 'hand'
    // One of each on a stick at a time.
    if ((isSkewer(k) || single(k)) && (bag.portions(k) || bag.incoming?.has(k) || ejecting(k))) return 'hand'
    if (story() && isDevice(k) && !bag.neural) return 'unlinked'
    if (!fits(k)) return 'bag'
    if (isFind(k)) return s[k] + n + (bag.incoming?.get(k) ?? 0) > handful[k] && 'hand'
    if (isFood(k) && !isDevice(k) && !isRest(k)) return !fitsFood(bag, k, r) && 'bag'
    if (isCan(k)) return (bag.cans.has(k) || bag.incoming?.has(k)) && 'can'
    if (k === 'snowball') return (s.hasSnowball || bag.incoming?.has(k)) && 'snowball'
  }
  // Into the bag. Says what to hold, and what to show in the bar.
  function collect(thing, returned = false, required = false) {
    const result = receive(thing, returned, required)
    // Two friends can reach for the same throw. Only the host's receipt
    // tells us who caught it. A handoff has its own recipient.
    if (result && !returned && thing.asked !== undefined && thing.to === undefined) bag.unlock('catch')
    return result
  }
  function receive(thing, returned, required) {
    const { k = 'rockets', n = 1, r, dial, t = 0, age = 0 } = thing
    if (isLooseWear(k)) {
      // A returning piece normally goes back on. If another pickup
      // needs that place and this copy fits its stack, let it join it.
      const cell = returned && thing.cell, id = cell?.id ?? bag.ownWear(k)
      const putBack = returned && (!cell || cell.worn) && !placeReserved(s, bag, id)
      // A backpack goes on the back at once, as the one by the campfire does.
      const equipped = bareFor(s, bag, id, cell?.worn) && (putBack || id === 'backpack' && !returned || !fits(id))
      if (bag.takeWear(id, equipped, required, cell, r) === false) return false
      if (!returned) sound('grasp', s)
      // A watch or torch may have found its free clip by itself.
      const worn = equipped || !bag.packed(id)
      return { item: worn ? null : id, equipped: worn, gained: { [id]: 1 } }
    }
    if (isPaper(k)) {
      if (!bag.unfold(k, required)) return false
      if (!returned) sound('rustle', s)
      return { item: k, gained: { [k]: 1 } }
    }
    let added = true
    if (k === 'lens') added = bag.takeLens(required)
    else if (k === 'rockets') added = bag.takeRockets(1, required)
    else if (k === 'sparklers') {
      const burning = (r || 0) - age
      if (r) return { item: burning > 0 ? 'sparkler' : null, burning: max(0, burning), gained: {} }
      added = bag.takeSparklers(1, required)
    } else if (isCan(k)) added = bag.cans.add(k, required)
    else if (isCracker(k)) added = bag.takeCrackers(k, 1, required)
    else if (isFind(k)) {
      const before = s[k]
      s[k] = min(handful[k], s[k] + n)
      if (required && !bag.save()) {
        s[k] = before
        return false
      }
      // A catch that goes straight into the bag leaves the dandelion
      // or bur already in the hand as it was.
      if (thing.asked === undefined || thing.to !== undefined || s.finds !== k) {
        if (k === 'clocks') s.fluff = r
        if (k === 'burs') s.burDry = !!r
      }
    } else if (isFood(k)) {
      added = k === dialId ? bag.takeDial(dial, required) : bag.buyFood(k, r, required, t)
      // A catch or handoff can top up the pack in hand mid-bite.
      // Leave an outgoing throw or an empty being lowered alone.
      if (added !== false && k === s.food && s.foodLeft && s.fling === Infinity) s.foodLeft = left(k, bag.portions(k))
    } else if (k === 'snowball') {
      if (s.season !== 3) return { item: null, gained: {} }
      s.hasSnowball = true
    }
    if (required && !added) return false
    if (isSkewer(k) && s.toasts) s.toasts[k] = t
    // A catch already sounded at contact. Returning an unsent item is silent.
    if (thing.k && !returned && thing.asked === undefined && thing.to === undefined && !isCan(k)) sound('grasp', s)
    return { item: k === 'rockets' ? 'rocket' : k === 'sparklers' ? 'sparkler' : k, gained: { [k]: n } }
  }
  return {
    press, release, cancel, step, changed, basket, shoot, reserve, refuses, give, gift, handOver, put, collect, inHand, bin, opening, looseEmpty, binOne, tidy, empties, top, aimed, solid, solidify,
    get button() { return pressed },
    get charging() { return held !== undefined },
    get usingItem() { return eating() },
    // Whatever is drawn is measured a little at a time, ahead of a throw and
    // while something new lies near.
    get needed() { return waiting || held !== undefined || !!inHand() },
    get force() { return held === undefined ? 0 : power(held) },
    status: () => ({
      charging: held !== undefined, force: power(time()), thrown, hand: inHand()?.k ?? null,
      lying: Array.from(drops(), ([id, { k = 'rockets', n = 1, r, x, y, z, w, age = 0, time = 0, by, g, crash }]) => ({
        id, k, n, r, x, y, z, floats: !!w, flying: age < time, by, ...(g && age >= crash && { broken: true }),
      })),
    }),
  }
}
const metal = new Set(['lens', 'sparklers', 'watch', 'token'])
const hardItems = new Set(['clunk', 'glassTap', 'plasticTap', 'tinTap'])
// The glove damps a container much more than a landing does. A full
// bottle gives a short muted knock, an empty one rings through the wool.
export function gripSound(k, portions) {
  if (!isCan(k) && !isFood(k)) return
  if (balloons[k]) return { kind: 'balloonTap', gain: .4, dull: 2800 }
  const item = food(k), shell = item?.kind ?? food(remainder(k))?.kind
  if (softPacket(item?.of ?? k) || shell === 'pack' || shell === 'carton' || shell === 'wrapper')
    return { kind: 'rustle', gain: .29, dull: 4400 }
  const kind = landing(k)
  if (kind !== 'glassTap' && kind !== 'plasticTap' && kind !== 'tinTap') return
  const fill = item?.of ? 0 : item?.portions ? min(1, (portions ?? item.portions) / item.portions) : 1
  return { kind, gain: .34 - .11 * fill, dull: 4200 - 2300 * fill }
}

function landing(k) {
  if (k === 'myach') return 'bounce'
  if (balloons[k]) return 'balloonTap'
  if (isRare(k) || k === 'sticks') return 'stick'
  if (isPart(k) || metal.has(k)) return 'clunk'
  if (isCan(k)) return 'tinTap'
  if (k === 'helmet' || k === 'light') return 'plasticTap'
  if (isPaper(k)) return 'patter'
  if (['samolyotik', 'tetrad', 'leaves', popperId].includes(k)) return 'patter'
  if (isGlass(k)) return 'glassTap'
  // A full container has the same shell as its empty counterpart.
  const kind = food(isRest(k) ? k : remainder(k))?.kind
  if (kind === 'tin') return 'tinTap'
  if (kind === 'bottle' || k === 'pistolet' || k === 'puzyri') return 'plasticTap'
  if (isRest(k) || isFind(k)) return 'patter'
  const way = food(k)?.way
  return way === 'play' || way === 'drink' ? 'clunk' : 'plop'
}
