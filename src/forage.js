import { bounds, eyeHeight } from './walk.js'
import { crops, dryBurs, findIds, finds, handful, mouthful, ripe } from './foragePlan.js'
import { story } from './gameMode.js'
import { firstMorning } from './partDays.js'
import { isPart } from './partPlan.js'
import { fall, hand } from './rooms.js'

export const eatTime = .82, throwTime = .5
export const berryBite = eatTime * .42
export const maxLoose = 72, maxWorn = 14
export const looseLife = 150, wornLife = 420
export const burThrow = 10.5
const tick = 1 / 120, gravity = 9.81, drag = .55
const { hypot, sin, cos, min, max, round, exp, floor } = Math
const trim = n => round(n * 1000) / 1000
const bits = mask => {
  let n = 0
  for (let m = mask; m; m &= m - 1) n++
  return n
}

// One message starts the flight for everybody. Whoever threw it sees whether
// it caught on someone, and tells them.
export function readBur(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { x, y, z, vx, vy, vz, dry, seed, at } = p
  if (![x, y, z, vx, vy, vz].every(Number.isFinite) || (dry !== 0 && dry !== 1) ||
      x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south || y < -50 || y > 305 ||
      hypot(vx, vy, vz) > 22 || !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isSafeInteger(at) || at < 0) return
  return { x, y, z, vx, vy, vz, dry, seed, at }
}

// Burs on clothes: the part of the body and a point on it in centimetres.
export const bodyParts = 11
const mark = b => [b.part, round(b.x * 100), round(b.y * 100), round(b.z * 100), b.dry ? 1 : 0]
function readMark(m) {
  if (!Array.isArray(m) || m.length !== 5 || !m.every(Number.isInteger)) return
  const [part, x, y, z, dry] = m
  if (part < 0 || part >= bodyParts || max(Math.abs(x), Math.abs(y), Math.abs(z)) > 90 || (dry !== 0 && dry !== 1)) return
  return { part, x: x / 100, y: y / 100, z: z / 100, dry: !!dry }
}
export const writeWorn = list => JSON.stringify(list.slice(-maxWorn).map(mark))
export function readWorn(text) {
  let list
  try { list = JSON.parse(text) } catch { return }
  if (!Array.isArray(list) || list.length > maxWorn) return
  const burs = list.map(readMark)
  if (burs.every(Boolean)) return burs
}
export const writeStick = (to, bur, seed) => `${to} ${seed} ${JSON.stringify(mark(bur))}`
export function readStick(text) {
  const parts = /^([0-3]) (\d{1,10}) \[(-?\d{1,3}(?:,-?\d{1,3}){4})\]$/.exec(text)
  if (!parts || Number(parts[2]) > 0xffffffff) return
  const bur = readMark(parts[3].split(',').map(Number))
  return bur && { to: Number(parts[1]), seed: Number(parts[2]), bur }
}

// Where the drawn plant offers its fruit: the middle and the size of the aim.
const heart = p => p.kind === 'apple' ? { low: p.y, high: p.y, wide: .1 } : p.kind === 'branch' ? { low: p.y + .03, high: p.y + .1, wide: .46 } : p.kind === 'part' ? { low: p.y + .01, high: p.y + .06, wide: .2 } : p.kind === 'mushroom' ? { low: p.y + .02, high: p.y + .13 * p.size, wide: .2 } : p.kind === 'burdock'
  ? { low: p.y + .34 * p.size, high: p.y + 1.4 * p.size, wide: .46 * p.size }
  : p.kind === 'raspberry' ? { low: p.y + .5 * p.size, high: p.y + 1.32 * p.size, wide: .44 }
    : p.kind === 'plantain' ? { low: p.y + .03, high: p.y + .1 * p.size, wide: .26 } : p.kind === 'dandelion' ? { low: p.y + .16 * p.size, high: p.y + .3 * p.size, wide: .24 }
      : p.kind === 'lingonberry' ? { low: p.y + .04, high: p.y + .17 * p.size, wide: .25 } : p.kind === 'blueberry' ? { low: p.y + .1, high: p.y + .27 * p.size, wide: .27 }
        : { low: p.y + .06, high: p.y + .16 * p.size, wide: .3 }

// Put the focus ring and the reaching fingers at the same height as the crop.
export function foragePosition(plant) {
  const { low, high } = heart(plant)
  return { x: plant.x, y: (low + high) / 2, z: plant.z }
}

// `more` finds what lies about in the forest near a place, and `basket` puts
// a mushroom or a part in with the food if there is room. What is `behind` a trunk is out of reach.
export function foragePlay({ s, player, bag, rooms, plants, fits = () => true, more = () => [], basket = () => false, swept = () => false, behind = () => false, clothes = [], friends = () => [], touch = () => {}, drawn,
  sound = () => {}, send = () => {}, stick = () => {}, leave, blow = () => {}, onStuck = () => {}, onCaught = () => {},
  onSnag = () => {}, onFreed = () => {}, tasted = () => {}, random = Math.random }) {
  const picked = new Map(), loose = [], brushed = new Map()
  let lastX = s.x, lastZ = s.z
  let time = 0, revision = 0, near = [], from = { x: Infinity, z: 0 }, season = s.season, stuck = 0, eaten = 0
  s.worn ??= []
  for (const id of findIds) s[id] ??= 0

  const eye = (soles = player.surface(s.x, s.z) + s.jump) => ({ x: s.x, y: soles + eyeHeight(s), z: s.z, yaw: s.yaw, pitch: s.pitch })
  const busy = () => s.mode !== 'walk' || s.swimming || player.climbing || !!s.wave || !!s.binoculars
  // The eye and the hand read the same mask. Keep the spots themselves
  // cached so a change of host or morning also works without moving.
  const day = () => story() ? s.watch?.day ?? 1 : Infinity
  let morning = day()
  function changedMorning() {
    const now = day()
    if (morning === now) return false
    morning = now
    revision++
    return true
  }
  const taken = p => p.kind === 'part' && (day() < firstMorning(p.food) || p.packKey && swept(p.packKey)) ? 1 : picked.get(p)?.mask ?? 0
  const left = p => ripe(p, s.season) & ~taken(p)
  function around() {
    if (hypot(s.x - from.x, s.z - from.z) > 3) {
      from = { x: s.x, z: s.z }
      near = plants.filter(p => hypot(p.x - s.x, p.z - s.z) < 8).concat(more(s.x, s.z, 8))
    }
    return near
  }

  // The plant closest to the line of sight that still has something on it.
  function target() {
    if (busy() || s.seat) return
    const aloft = s.jump || s.onShoulders
    let best, least = 1, soles, e, dx, dy, dz
    for (const p of around()) {
      if (!left(p)) continue
      const { reach, high: top } = crops[p.kind]
      // Only what hangs above is picked in the air.
      if (aloft && !top) continue
      const ax = p.x - s.x, az = p.z - s.z
      if (hypot(ax, az) > reach) continue
      // A turn over empty ground need not ask what is underfoot.
      if (!e) {
        soles = player.surface(s.x, s.z) + s.jump
        e = eye(soles)
        const c = cos(e.pitch)
        dx = -sin(e.yaw) * c
        dy = -sin(e.pitch)
        dz = -cos(e.yaw) * c
      }
      const { low, high, wide } = heart(p)
      if (top && low - soles > top) continue
      // Nearest point of the upright plant to the sightline, in a few steps.
      let closest = least
      for (let i = 0; i <= 4; i++) {
        const ay = low + (high - low) * i / 4 - e.y, along = ax * dx + ay * dy + az * dz
        if (along <= 0 || along > reach + .4) continue
        const x = ax - dx * along, y = ay - dy * along, z = az - dz * along, radius = wide + .035 * along
        if (Math.abs(x) > radius || Math.abs(y) > radius || Math.abs(z) > radius) continue
        const off = hypot(x, y, z) / radius
        if (off < closest) closest = off
      }
      // Look for a trunk in the way only if this plant would win.
      if (closest < least && !behind(e, p) && (!p.reachable || p.reachable(s.x, s.z))) {
        least = closest
        best = p
      }
    }
    return best
  }
  function pick(p = target()) {
    if (!p) return
    if (p.food) {
      if (!left(p)) return
      if (!basket(p.food, p.packKey)) return 'full'
      picked.set(p, { mask: 1, time })
      revision++
      sound(p.kind === 'part' ? 'clink' : 'pluck', p)
      if (isPart(p.food)) tasted(p.food)
      return p.food
    }
    const id = finds[p.kind], room = handful[id] - s[id] - (bag?.incoming?.get(id) ?? 0)
    if (room <= 0 || !fits(id)) return 'full'
    const crop = left(p), { bunch, most } = crops[p.kind]
    let mask = 0
    // A whole bunch of burs comes off together.
    for (let i = 0; i < most && !mask; i += bunch) mask = crop & ((1 << bunch) - 1) << i
    if (!mask) return
    picked.set(p, { mask: taken(p) | mask, time })
    revision++
    s[id] += min(room, bits(mask))
    if (id === 'burs') s.burDry = dryBurs(s.season)
    sound(id === 'burs' ? 'rip' : id === 'sticks' ? 'stick' : 'pluck', p)
    return id
  }

  function eat() {
    if (!s[s.finds] || s.eating < eatTime || busy()) return
    s.tasting = s.finds
    s.eating = 0
    return true
  }
  function toss(effort = 1) {
    if (s.finds !== 'burs' || !s.burs || s.burThrow < throwTime * .55 || busy() || s.seat?.lying) return
    const e = eye(), pitch = e.pitch - .12 * cos(e.pitch) ** 2, run = player.velocity()
    const { x, y, z } = hand(rooms?.touch, player.snowBlocked, e)
    // Start beside the eye, but fly to where the player is looking.
    const aim = 5.5, cp = cos(pitch), tx = e.x - sin(e.yaw) * cp * aim - x, ty = e.y - sin(pitch) * aim - y, tz = e.z - cos(e.yaw) * cp * aim - z
    const f = burThrow * effort / hypot(tx, ty, tz)
    const shot = {
      x: trim(x), y: trim(y), z: trim(z), vx: trim(tx * f + .6 * run.x), vy: trim(ty * f), vz: trim(tz * f + .6 * run.z),
      dry: s.burDry ? 1 : 0, seed: floor(random() * 0x100000000), at: Date.now(),
    }
    s.burs--
    s.burThrow = 0
    release(shot, true)
    sound('toss', shot)
    send(shot)
    return true
  }
  const use = () => mouthful[s.finds] ? eat() : s.finds === 'burs' ? toss() : s.finds === 'clocks' ? blow() : undefined

  function release(shot, own, source) {
    if (loose.length >= maxLoose) loose.splice(max(0, loose.findIndex(b => b.rest)), 1)
    const b = { ...shot, own, source, age: 0, born: time, turn: 0, yaw: shot.seed % 628 / 100, left: 1 }
    loose.push(b)
    const delay = own ? 0 : (Date.now() - shot.at) / 1000
    if (delay > 0 && delay < .5) advance(b, delay)
  }
  const receive = (shot, source) => release(shot, false, source)

  function settle(b) {
    if (b.settled || b.roof) return
    const ground = player.surface(b.x, b.z), seen = drawn?.(b.x, ground, b.z)
    if (!Number.isFinite(seen)) return
    b.y = max(ground - .03, min(ground + .16, seen)) + .02
    b.settled = true
  }
  function catches(b) {
    for (const p of friends()) {
      if (p.slot === b.source || hypot(p.x - b.x, p.z - b.z) > 1.1) continue
      const hit = touch(p.slot, b)
      if (!hit) continue
      if (b.own) {
        stick(p.slot, { ...hit, dry: !!b.dry }, b.seed)
        onStuck(p.slot)
        stuck++
      }
      sound('cling', b)
      return b.gone = true
    }
    // Shop staff wear theirs until the next shift.
    for (const c of clothes) {
      const dx = b.x - c.x, dz = b.z - c.z, d = hypot(dx, dz)
      if (d > c.r || !onFloor(c)) continue
      const y = b.y - player.surface(c.x, c.z)
      if (y < c.low || y > c.high) continue
      b.x = c.x + dx / max(d, .01) * c.r
      b.z = c.z + dz / max(d, .01) * c.r
      b.rest = b.cloth = true
      sound('cling', b)
      if (b.own) {
        stuck++
        onStuck()
      }
      return true
    }
    // Somebody else's throw ends here too. They say where it stuck.
    if (!b.own && s.mode === 'walk' && hypot(b.x - s.x, b.z - s.z) < .28) {
      const y = player.surface(s.x, s.z) + s.jump
      if (b.y > y && b.y < y + 1.85 - s.crouch) return b.gone = true
    }
  }
  const onFloor = c => c.upper === undefined || c.upper === !!s.sunUpper
  // Counters stop people at any height, but a bur can go over the top of one
  // to the person behind it. Past them it drops down behind the counter.
  function overCounter(b) {
    const near = clothes.some(c => onFloor(c) && hypot(b.x - c.x, b.z - c.z) < 2.1 &&
      (b.over || b.y - player.surface(c.x, c.z) > .9))
    if (!near && b.over && player.snowBlocked(b.x, b.y, b.z)) b.vx = b.vz = 0
    else b.over = near
    return b.over
  }
  function fly(b) {
    const slow = exp(-drag * tick)
    b.vx *= slow
    b.vz *= slow
    b.vy = b.vy * slow - gravity * tick
    b.turn += tick * 9
    const hit = fall(b, tick, .02, player, rooms?.touch, .16, !rooms?.ready && overCounter(b) ? () => false : undefined)
    if (catches(b)) return
    const water = s.season !== 3 && player.waterAt(b.x, b.z)
    if (water && b.y <= water.level + .02) {
      b.y = water.level
      b.rest = b.settled = true
      return
    }
    if (!hit) return
    // The hooks hold on to whatever it lands in, so it hardly rolls.
    b.y = hit.y + .02
    b.roof = hit.roof
    b.settled = hit.seen
    b.rest = true
    settle(b)
    if (b.age > .06) sound('patter', b)
    // One that missed lies there for anyone to pick up.
    if (b.own && leave?.({ k: 'burs', r: b.dry ? 1 : 0, x: b.x, y: hit.y, z: b.z, a: b.yaw % 6.28, s: b.seed })) b.gone = true
  }
  function advance(b, dt) {
    b.age += dt
    b.owed = (b.owed ?? 0) + dt
    while (b.owed >= tick && !b.rest && !b.gone) {
      b.owed -= tick
      fly(b)
    }
  }

  // Everyone keeps the list of what is on their own clothes.
  function wear(bur, seed) {
    const i = loose.findIndex(b => b.seed === seed && !b.own)
    if (i >= 0) loose.splice(i, 1)
    s.worn = [...s.worn.slice(1 - maxWorn), { ...bur, time }]
    sound('cling', s)
  }
  function pullOff() {
    if (!s.worn.length || busy()) return
    const count = s.worn.length
    s.burDry = s.worn.at(-1).dry
    s.burs = min(handful.burs, s.burs + count)
    s.worn = []
    if (story() && s.entangled) onFreed()
    sound('rip', s)
    return count
  }
  // Wading through the stalks leaves a bur or two on your trousers.
  function brush() {
    const stride = hypot(s.x - lastX, s.z - lastZ)
    lastX = s.x
    lastZ = s.z
    if (s.mode !== 'walk' || s.seat || s.jump || s.onShoulders || player.climbing) return
    if (story() && (s.swimming || s.ride || player.onRoof)) return
    for (const p of around()) {
      if (p.kind !== 'burdock') continue
      const d = hypot(p.x - s.x, p.z - s.z)
      if (d > 1.3) brushed.delete(p)
      if (d > .5 * p.size) continue
      const edge = brushed.get(p)
      if (edge === 'snagged' || !left(p)) continue
      // A glancing brush may miss. Crossing the middle catches reliably,
      // without taking a second bur or snaring someone arriving by map.
      if (story() && stride > 0 && stride <= 2 && d <= .3 * p.size) {
        brushed.set(p, 'snagged')
        if (!s.entangled && (edge !== 'caught' || s.worn.length)) onSnag()
        if (edge === 'caught' || s.worn.length >= maxWorn) continue
      } else {
        if (edge) continue
        brushed.set(p, 'missed')
        if (s.worn.length >= maxWorn || random() > .6) continue
        brushed.set(p, 'caught')
      }
      const crop = left(p), bit = crop & -crop
      picked.set(p, { mask: taken(p) | bit, time })
      revision++
      const side = random() < .5 ? 0 : 1, a = (random() - .5) * 2.4
      const leg = random() < .55
      wear({ part: (leg ? 7 : 3) + 2 * side, x: trim(sin(a) * .1), y: leg ? -.2 : -.16, z: trim(-cos(a) * .1), dry: dryBurs(s.season) })
      onCaught()
    }
  }

  function step(dt) {
    time += dt
    let moving = changedMorning()
    if (season !== s.season) {
      season = s.season
      picked.clear()
      brushed.clear()
      revision++
    }
    if (s.eating < eatTime) {
      const before = s.eating
      s.eating += dt
      moving = true
      const food = s.tasting
      if (before < berryBite && s.eating >= berryBite && s[food]) {
        s[food] = max(0, s[food] - mouthful[food])
        eaten++
        sound('munch', s)
        tasted(food)
      }
      if (s.eating >= eatTime) s.tasting = null
    }
    if (s.burThrow < throwTime) {
      s.burThrow += dt
      moving = true
    }
    for (let i = loose.length - 1; i >= 0; i--) {
      const b = loose[i]
      if (!b.rest) {
        moving = true
        advance(b, dt)
      } else if (!b.settled && !b.cloth && time - b.born < 6) settle(b)
      const age = time - b.born
      if (age > looseLife - 1) {
        b.left = looseLife - age
        moving = true
      }
      if (b.gone || age >= looseLife) {
        loose.splice(i, 1)
        moving = true
      }
    }
    for (const [p, { time: at }] of picked)
      if (time - at > crops[p.kind].regrow && hypot(p.x - s.x, p.z - s.z) > 9) {
        picked.delete(p)
        revision++
      }
    // A reload can restore the tangle without restoring loose burs.
    if (s.swimming && s.mode === 'walk' && story() && s.entangled) onFreed()
    if (s.worn.length) {
      const kept = s.swimming ? [] : s.worn.filter(b => time - b.time < wornLife)
      if (kept.length !== s.worn.length) {
        s.worn = kept
        moving = true
      }
    }
    const count = s.worn.length
    brush()
    return moving || s.worn.length !== count
  }
  return {
    target, pick, use, toss, step, around, receive, wear, pullOff, taken, loose,
    // A forager has a separate basket. The same cap still has to disappear
    // under their hand, and grow back on the usual schedule.
    gather({ x, z, food }) {
      const cap = more(x, z, .01).find(p => p.kind === 'mushroom' && p.food === food && hypot(p.x - x, p.z - z) < .01)
      if (!cap || !left(cap)) return false
      picked.set(cap, { mask: 1, time })
      revision++
      return true
    },
    // A bur has become something on the ground. This can come from inside a
    // step, so the list keeps its order until the next one.
    settled(seed) {
      const bur = loose.find(b => b.seed === seed)
      if (bur) bur.gone = true
    },
    // A new morning: everything has grown again.
    regrow() {
      picked.clear()
      revision++
    },
    get revision() { changedMorning(); return revision },
    status: () => {
      const p = target(), closest = plants.concat(more(s.x, s.z, 60)).reduce((a, q) => {
        if (!left(q)) return a
        const d = hypot(q.x - s.x, q.z - s.z)
        const kind = q.food ?? q.kind
        return !a[kind] || d < a[kind].distance ? { ...a, [kind]: { x: q.x, z: q.z, distance: d } } : a
      }, {})
      return {
        held: s.finds ?? null, ...Object.fromEntries(findIds.map(id => [id, s[id]])), worn: s.worn.length, stuck, eaten,
        aimed: p?.food ?? p?.kind ?? null, nearest: closest,
        flying: loose.filter(b => !b.rest).map(({ x, y, z }) => ({ x, y, z })), resting: loose.filter(b => b.rest).length,
      }
    },
  }
}
