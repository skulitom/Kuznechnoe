import { indoors } from './ambience.js'
import { bodySpan, eyeHeight } from './walk.js'
import { walkers, partySize } from './partyPlayers.js'
import { isCan } from './sprayPlan.js'
import { isCracker } from './crackerPlan.js'
import { food, isFood, isRest, staysInHand } from './foodPlan.js'
import { isFind } from './foragePlan.js'
import { isPaper } from './paperPlan.js'
import { isApparel } from './apparel.js'
import { story } from './gameMode.js'
import { fall } from './rooms.js'
import { leavesAt, swingTime } from './throwPose.js'
import { contactTime, paperGlance, pickupTime } from './carryMotion.js'
import { pawPrints } from './pawPrints.js'
import { packedDepth } from './snowDepth.js'

export const printLife = 180
export const maxPrints = 256
export const sparkLife = 45, markLife = 65, maxMarks = 2048
export const radius = 0.079
export const gravity = 9.81
const speed = 17
const burstLife = 0.43
const hitRadius = .30 + radius

// A small local camera impulse. Only the most recent hit drives the view,
// so a volley cannot add up to a violent shake or change the player's aim.
export function snowKick(age, side, reduced) {
  if (reduced || age < 0 || age >= .32) return null
  const fade = (1 - age / .32) ** 2
  return {
    pitch: .019 * fade * Math.sin(42 * age),
    roll: .012 * side * fade * Math.sin(34 * age),
  }
}

// Sample distance independently of sound playback, screen refresh and network messages.
export function trail(press) {
  let last, distance = 0, side = 1
  return (pose) => {
    const prev = last
    last = pose
    if (!pose || !prev || pose.jumping || pose.onShoulders || pose.climbing || pose.roof || pose.seatYaw != null) {
      distance = 0
      return
    }
    const dx = pose.x - prev.x, dz = pose.z - prev.z
    const length = Math.hypot(dx, dz)
    if (length > 1.8 || prev.seatYaw != null || prev.roof || prev.onShoulders || prev.climbing) {
      distance = 0
      return
    }
    if (prev.jumping) {
      for (const foot of [-1, 1]) press(pose.x, pose.z, pose.yaw, foot)
      return
    }
    if (!length || pose.sliding) return
    const stride = pose.crouch > 0.3 ? 0.54 : 0.81
    distance += length
    while (distance >= stride) {
      distance -= stride
      side *= -1
      press(pose.x - dx * distance / length, pose.z - dz * distance / length, pose.yaw, side)
    }
  }
}

export const stance = (s, player) => ({
  x: s.x, z: s.z, yaw: s.yaw, jumping: !!s.jump, crouch: s.crouch,
  seatYaw: s.seat?.yaw, climbing: player.climbing, roof: player.onRoof, sliding: player.sliding,
})

const refusal = .42

export function snowPlay(s, player, sound = () => {}, reduced = false, rooms, impact = () => {}) {
  const prints = [], balls = [], bursts = [], marks = []
  const paws = pawPrints(s, player, printLife)
  const snowTop = player.snowTop ?? player.snowGround
  // A falling ball meets the loose snow first. Keep the normal support
  // surface for bridges and the narrower soil test for measured objects.
  const landing = Object.create(player)
  if (player.snowTop) {
    landing.surface = (x, z) => Math.max(player.surface(x, z), snowTop(x, z))
    if (player.soil) landing.soil = (x, z) => Math.max(player.soil(x, z), snowTop(x, z))
  }
  const tips = new Map()
  const previous = new Map()
  let struck, aimed
  let markRevision = 0
  function stowSparkler() {
    s.sparkler = false
    s.sparkTime = s.sparkReach = 0
    releaseSparkler()
  }
  function releaseSparkler() {
    s.reaching = false
    tips.delete('local')
  }
  // A friend can also start this without making the player hold out a hand.
  function igniteSparkler(bag) {
    if (!s.sparkler || s.sparkTime || !bag.useSparkler()) return false
    s.sparkTime = sparkLife
    s.sparkReach = 0
    return true
  }
  function lightSparkler(bag) {
    if (!s.sparkler || s.mode !== 'walk' || s.wave || s.swimming || player.climbing) return false
    if (!s.sparkTime && !igniteSparkler(bag)) return false
    s.reaching = true
    s.stroke = ((s.stroke || 0) + 1) % 256
    return true
  }
  let time = 0, picked = -1, thrown = -1, refused = -1, revision = 0
  let pickup = 'pocket', pickupOrigin, contact
  function liftFrom(source, at) {
    picked = time
    pickup = source
    contact = undefined
    // The world model can be recycled immediately after a successful pickup.
    pickupOrigin = undefined
    if (!reduced && at && source !== 'pocket' && [at.x, at.y, at.z].every(Number.isFinite)) {
      pickupOrigin = { x: at.x, y: at.y, z: at.z }
      if (at.rotation) pickupOrigin.rotation = { ...at.rotation }
    }
  }
  // Pickups always replace the current grip, even when picking up a second
  // item of the same kind. Only the explicit use actions consume stock.
  function takeInHand(item, source = 'pocket', at) {
    const emptied = source !== 'reach' && isRest(item) && food(item).of === s.food && staysInHand(s.food)
    if (item !== 'sparkler') stowSparkler()
    s.lens = item === 'lens'
    s.rocket = item === 'rocket'
    s.sparkler = item === 'sparkler'
    s.snowball = item === 'snowball'
    s.can = isCan(item) ? item : null
    s.cracker = isCracker(item) ? item : null
    s.finds = isFind(item) ? item : null
    s.food = isFood(item) ? item : null
    s.paper = isPaper(item) && story() ? item : null
    s.apparel = isApparel(item) ? item : null
    thrown = -1
    // An empty bottle is already in the hand.
    if (!emptied) liftFrom(source, item && at)
  }
  function press(x, z, yaw, side) {
    x += Math.cos(yaw) * side * 0.112
    z -= Math.sin(yaw) * side * 0.112
    if (indoors(x, z)) return
    const base = player.snowGround(x, z)
    if (Math.abs(player.surface(x, z) - base) > .18) return
    // A boot flicks a few grains out to the side of the fresh hollow.
    if (!reduced && player.snowTop) {
      const y = snowTop(x, z), depth = y - base
      if (depth > .13) {
        if (bursts.length >= 10) bursts.shift()
        bursts.push({ x, y, z, born: time, step: Math.min(1, (depth - .13) / .34), side, yaw })
      }
    }
    if (prints.length >= maxPrints) prints.shift()
    prints.push({ x, z, yaw: yaw - side * 0.11, side, born: time })
    revision++
  }
  const localTrail = trail(press), trails = Array.from({ length: partySize }, () => trail(press))
  function clear() {
    if (prints.length) revision++
    prints.length = balls.length = bursts.length = marks.length = 0
    paws.clear()
    tips.clear()
    previous.clear()
    struck = null
    markRevision++
    if (s.snowball) picked = -1
    pickupOrigin = contact = undefined
    thrown = -1
    s.hasSnowball = s.snowball = false
    localTrail(null)
    for (const track of trails) track(null)
  }
  // Test the snow at the hand's destination, even when the walker is
  // standing on a cleared path. A white roof or packed trail has no powder.
  function loose(x, z) {
    const top = snowTop(x, z), base = player.snowGround(x, z)
    if (!(top > base && top >= player.surface(x, z))) return false
    return player.snowDepth ? player.snowDepth(x, z) > packedDepth : top > base + packedDepth
  }
  function action(at) {
    if (s.mode !== 'walk' || s.season !== 3 || s.wave || s.binoculars || s.lens || s.rocket || s.sparkler || s.can || s.cracker || s.finds || s.food || s.paper || s.apparel ||
        s.swimming || player.climbing) return
    if (s.snowball) return 'throw'
    const spot = !player.onRoof && !s.jump && !indoors(s.x, s.z) && snowTarget(s)
    if (!spot || !loose(spot.x, spot.z)) return
    if (at) Object.assign(at, spot, { y: snowTop(spot.x, spot.z) + radius })
    return 'scoop'
  }
  // Intersect the same sightline for snowballs and drawing. Interpolate the
  // final step so shallow curves don't snap between 10 cm sample rings.
  function snowTarget(p) {
    if (p.pitch < .32) return
    const y = p === s ? player.surface(p.x, p.z) + eyeHeight(p) : p.y + 1.77 - p.crouch
    const dx = -Math.sin(p.yaw), dz = -Math.cos(p.yaw)
    const slope = Math.tan(p.pitch)
    let previous = y - snowTop(p.x, p.z)
    for (let d = .1; d <= 2.61; d += .1) {
      const a = p.x + dx * d, b = p.z + dz * d, h = y - slope * d
      const ground = snowTop(a, b)
      if (player.snowBlocked(a, Math.max(h, ground), b) || indoors(a, b)) return
      if (player.surface(a, b) > Math.max(ground + .18, h)) return
      const gap = h - ground
      if (gap <= 0) {
        const r = d + .1 * gap / Math.max(.001, previous - gap)
        return { x: p.x + dx * r, z: p.z + dz * r }
      }
      previous = gap
    }
  }
  function draw(id, p) {
    const prev = tips.get(id)
    const tip = p?.sparkTime && p.reaching && !p.swimming && !p.wave && !p.seat && p.seatYaw == null &&
      !p.jumping && !p.jump && !p.onShoulders && !p.roof && !p.climbing &&
      !(p === s && (player.climbing || player.onRoof)) && !indoors(p.x, p.z) && snowTarget(p)
    if (!tip) {
      tips.delete(id)
      return
    }
    const length = prev && p.stroke === prev.stroke ? Math.hypot(tip.x - prev.x, tip.z - prev.z) : Infinity
    if (length < .023) return
    // Sample by distance, never bridge separate presses or teleports.
    const steps = length < 1.15 ? Math.ceil(length / .035) : 1
    for (let i = steps - 1; i >= 0; i--) {
      const x = i ? tip.x + (prev.x - tip.x) * i / steps : tip.x
      const z = i ? tip.z + (prev.z - tip.z) * i / steps : tip.z
      const y = snowTop(x, z)
      if (indoors(x, z) || player.surface(x, z) > y + .18 || player.snowBlocked(x, y + .08, z)) continue
      marks.push({ x, y, z, born: time })
      markRevision++
    }
    tips.set(id, { ...tip, stroke: p.stroke })
  }
  // The soles can be supported above the winter ground even at rest.
  const feet = () => player.surface(s.x, s.z) + s.jump + (s.snowLift || 0)
  function launch(p, remote, source) {
    if (s.season !== 3 || balls.length >= 10 || p.swimming || p.climbing) return
    const fast = p.speed ?? speed, horizontal = fast * Math.cos(p.pitch)
    balls.push({
      x: p.x, z: p.z, y: p.y + (p.seat || p.seatYaw != null ? .7 : 1.63 - p.crouch),
      vx: -Math.sin(p.yaw) * horizontal, vy: -Math.sin(p.pitch) * fast, fast,
      vz: -Math.cos(p.yaw) * horizontal, remote, source, age: 0,
      // Drawn from the hand, a little to the right of the eyes. Your own leaves it a moment later.
      held: remote ? 0 : leavesAt('arm', s.flung), aside: [.17 * Math.cos(p.yaw), -.16, -.17 * Math.sin(p.yaw)],
    })
    if (s.mode === 'walk') sound('throw', remote ? p : undefined)
    return true
  }
  // Part of the run goes into the throw, as with everything else.
  function aim(fast = speed) {
    const run = player.velocity?.() ?? { x: 0, z: 0 }, flat = fast * Math.cos(s.pitch)
    const x = .6 * run.x - Math.sin(s.yaw) * flat, y = -Math.sin(s.pitch) * fast, z = .6 * run.z - Math.cos(s.yaw) * flat
    return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(-y, Math.hypot(x, z)), speed: Math.hypot(x, y, z) }
  }
  // `fast` is for a throw with the arm drawn back.
  function use(fast) {
    const at = {}, choice = action(at)
    if (choice === 'scoop') {
      s.hasSnowball = true
      takeInHand('snowball', 'scoop', at)
      sound('scoop')
    } else if (choice === 'throw') {
      aimed = aim(fast)
      if (!fast) s.flung = 1
      if (!launch({ ...s, y: feet(), ...aimed }, false)) return
      s.hasSnowball = s.snowball = false
      thrown = time
    }
    return choice
  }
  // Follow the space a walker crossed between samples, including jumps.
  // Never sweep a body across the map after a teleport or a change of seat.
  function body(p, local = false) {
    const slot = local ? 'local' : (p.slot ?? 0)
    const { x, z } = p
    const y = local ? feet() : p.y
    const [low, high] = bodySpan(local ? { crouch: s.crouch, seatYaw: s.seat?.yaw, lying: s.seat?.lying } : p), top = y + high, bottom = y + low
    const now = { slot, x, z, top, bottom }
    const last = previous.get(slot)
    previous.set(slot, now)
    const from = last && Math.hypot(last.x - x, last.z - z, last.bottom - bottom) < 1.8 ? last : now
    return { ...now, dx: from.x - x, dz: from.z - z, low: from.bottom - bottom, high: from.top - top }
  }
  function fly(ball, dt, targets) {
    const duration = dt
    // Short substeps avoid tunnelling through narrow walls even at low frame rates.
    while (dt > 0) {
      const h = Math.min(dt, 1 / 180)
      dt -= h
      ball.age += h
      ball.vy -= gravity * h / 2
      // It bursts on whatever it meets, indoors on the shelf or the counter you see.
      const blocked = fall(ball, h, radius, landing, rooms?.touch), { x, y, z } = ball
      ball.vy -= gravity * h / 2
      const remaining = dt / duration
      const hit = !blocked && targets.find(p => {
        if (p.slot === 'local' ? !ball.remote : ball.remote && p.slot === ball.source) return false
        const dx = x - p.x - p.dx * remaining, dz = z - p.z - p.dz * remaining
        return dx * dx + dz * dz <= hitRadius * hitRadius &&
          y + radius >= p.bottom + p.low * remaining && y - radius <= p.top + p.high * remaining
      })
      const man = !blocked && !hit && play.men?.struck(ball, radius)
      if (man && !ball.remote) play.men.hit(man)
      if (blocked || hit || man) {
        const burst = { x, y: Math.max(y, Math.min(y + radius, blocked?.y ?? y)), z, born: time, hit: !!hit, mine: !ball.remote, by: ball.remote ? ball.source : 'me' }
        if (hit) {
          burst.target = hit.slot
          burst.outX = -ball.vx / ball.fast
          burst.outZ = -ball.vz / ball.fast
          if (hit.slot === 'local') {
            const side = ball.vx * Math.cos(s.yaw) - ball.vz * Math.sin(s.yaw)
            struck = { time, side: side < 0 ? -1 : 1 }
          }
        }
        if (bursts.length >= 10) bursts.shift()
        bursts.push(burst)
        impact(burst)
        if (s.mode === 'walk') {
          // Snowmen crumble like the ground. Walls and indoor surfaces give a sharper slap.
          const hard = blocked && (blocked.ny <= .5 || player.room?.(x, y, z))
          sound(hit ? 'coat' : hard ? 'wall' : 'powder', hit?.slot === 'local' ? undefined : burst)
        }
        return true
      }
    }
    return ball.age > 5
  }
  function step(dt, other, cats) {
    // Fresh flakes fill old impressions faster, independently of
    // snowball flight, sparkler timing and the walker's stride.
    if (s.weather === 'snow' && s.season === 3)
      for (const track of [prints, paws.prints]) for (const p of track) p.born -= 4 * dt
    const pawed = paws.step(dt, cats)
    const burning = !!s.sparkTime
    if (s.reaching && (s.mode !== 'walk' || s.swimming || player.climbing || s.wave)) releaseSparkler()
    if (burning) {
      s.sparkTime -= dt
      if (s.sparkTime <= 0 || s.swimming) stowSparkler()
      else s.sparkReach += (Number(s.reaching) - s.sparkReach) * (1 - Math.exp(-18 * dt))
    }
    const liftTime = !reduced && s.paper && pickup === 'reach' ? paperGlance : pickupTime
    const lifting = time - picked < liftTime || time - refused < refusal + .05
    time += dt
    if (contact && time - picked >= contactTime) {
      const grip = contact
      contact = undefined
      if (s.mode === 'walk') grip()
    }
    if (s.season !== 3) {
      if (s.hasSnowball || s.snowball || balls.length || prints.length || bursts.length || marks.length) clear()
      return burning || lifting || pawed
    }
    const old = revision, oldMarks = markRevision
    const walking = s.mode === 'walk'
    if (!walking || (struck && time - struck.time >= burstLife)) struck = null
    // Felt slippers carry their wearer over powder without breaking it.
    localTrail(walking && s.shoes !== 'felt' ? stance(s, player) : null)
    const friends = walkers(other)
    if (s.reaching || tips.has('local')) draw('local', s)
    trails.forEach((track, slot) => {
      const p = friends.find(p => (p.slot ?? 0) === slot)
      // Friends already send the height of their soles. They can be
      // walking on top of a drift without us knowing their footwear.
      const top = p && player.snowTop?.(p.x, p.z)
      const above = p && !p.jumping && p.y >= top - .015 && top - player.snowGround(p.x, p.z) > .08
      track(above ? null : p)
      if (p?.reaching || tips.has(slot)) draw(slot, p)
    })
    while (marks.length > maxMarks || (marks.length && time - marks[0].born >= markLife)) {
      marks.shift()
      markRevision++
    }
    while (prints.length && time - prints[0].born >= printLife) {
      prints.shift()
      revision++
    }
    const moving = balls.length || bursts.length || lifting || time - thrown < swingTime + .05
    while (bursts.length && time - bursts[0].born >= burstLife) bursts.shift()
    if (balls.length) {
      const targets = friends.map(p => body(p))
      if (walking && balls.some(b => b.remote)) targets.push(body(s, true))
      for (const slot of previous.keys()) {
        if (!targets.some(p => p.slot === slot)) previous.delete(slot)
      }
      for (let i = balls.length - 1; i >= 0; i--) {
        if (fly(balls[i], dt, targets)) balls.splice(i, 1)
      }
      if (!balls.length) previous.clear()
    }
    const fading = (prints.length && time - prints[0].born > printLife - 7) ||
      (marks.length && (time - marks[0].born > markLife - 10 || time - marks.at(-1).born < 1.5))
    return burning || !!moving || pawed || old !== revision || oldMarks !== markRevision ||
      !!(fading && Math.floor(time * 12) !== Math.floor((time - dt) * 12))
  }
  // Powder thrown up where somebody lands.
  function puff({ x, y, z }) {
    if (bursts.length >= 10) bursts.shift()
    bursts.push({ x, y, z, born: time, fine: true })
  }
  const kick = () => struck ? snowKick(time - struck.time, struck.side, reduced) : null
  const play = {
    // Snowmen, which get in the way of a snowball.
    men: null,
    prints, paws, balls, bursts, puff, step, action: () => action(), use, clear, loose, ground: player.snowGround, kick,
    replacePrints(rows) {
      prints.splice(0, prints.length, ...rows)
      localTrail(null)
      for (const track of trails) track(null)
      revision++
    },
    marks, lightSparkler, igniteSparkler, releaseSparkler, stowSparkler, takeInHand,
    get markRevision() { return markRevision },
    // Which way and how fast the last snowball left the hand, for friends.
    get aimed() { return aimed },
    receive: (pose, slot) => launch(pose, true, slot ?? pose.slot ?? 0),
    get time() { return time },
    get revision() { return revision },
    get lift() { return time - picked },
    get stride() { return player.stride },
    get speed() {
      const v = player.velocity?.()
      return v ? Math.hypot(v.x, v.z) : 0
    },
    // Use the reach clock, so a switch or leaving the walk cancels
    // a pending contact. With reduced motion the grip is immediate.
    onGrip(fn) {
      if (reduced || time - picked >= contactTime) fn()
      else contact = fn
    },
    get pickup() { return pickup },
    // When drawing a snack from the pocket the grip starts below
    // the picture. A bite or an opening wrapper is already an action.
    get liftingSnack() {
      return !reduced && pickup === 'pocket' && time - picked < contactTime &&
        s.mealAge === Infinity && !!s.food && food(s.food).way === 'bite'
    },
    get pickupOrigin() { return time - picked < pickupTime ? pickupOrigin : undefined },
    // Picking into an occupied palm leaves its contents and any ongoing action alone.
    gatherMore(at) { if (time - picked >= pickupTime) liftFrom('more', at) },
    get release() { return time - thrown },
    // The hand shakes when something cannot be done here.
    refuse() { refused = time },
    get refusal() { return refused < 0 ? 1 : Math.min(1, (time - refused) / refusal) },
    get climbing() { return player.climbing },
    status: () => ({
      footprints: prints.length, pawprints: paws.prints.length, held: !!s.snowball, available: !!s.hasSnowball, action: action() ?? null,
      marks: marks.length, drawing: tips.has('local'), lastMark: marks.at(-1),
      flying: balls.map(({ x, y, z, remote }) => ({ x, y, z, remote })),
      bursts: bursts.length, hit: bursts.some(b => b.hit), hitYou: !!struck, kick: kick(),
    }),
  }
  return play
}
