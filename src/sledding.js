import { softGround } from './footing.js'
import { ahead, behind, behindBack, chase, discEye, discId, isSled, ride, shoveOf, sledAt, sledEye, sledId, speedOf, tow, trackLog, trail, tumbles, over, whip, wrap } from './sledPlan.js'

// Sledding. One press sits down on the sled or the disc in hand, or jumps on
// at a run, and the next pushes off. From there the hill does it: left and
// right steer, forward pushes, back digs the heels in. Friends push off from
// behind and jump on. Behind on the sled they lean, brake and push as well, and
// on discs they hold on to each other in a train. A sled comes back up on its
// rope, with somebody on it if they like.
const { hypot, sin, cos, atan, abs, max, min } = Math

export function sledPlay({ s, player, friends = () => [], slot = () => 0, indoors = () => false, underfoot = () => 'grass', drawn = () => {}, sound = () => {}, puff = () => {}, splash = () => {}, reduced = false }) {
  // `r` is your own ride, and `lead` the friend whose sled you are on or whom
  // you hold on to. Then `tail` is your own disc.
  let r = null, lead = null, tail = null, seat = null, kick = 0, shove = 0, time = 0, wasBack = false, from = null, joined = 0, told = '', runs = 0, start = null, rushed = 0, strain = 0
  const towed = new Map(), seen = new Map(), trails = new Map(), walks = new Map(), log = trackLog(), sleds = []
  const advanced = new Map()
  s.ride = null

  const winter = () => s.season === 3
  let spot = '', kind = 'snow'
  function groundAt(x, z) {
    const key = `${Math.round(2 * x)} ${Math.round(2 * z)} ${s.season} ${player.onRoof}`
    if (key === spot) return kind
    spot = key
    if (winter() && player.sled.ice(x, z)) return kind = 'ice'
    if (indoors(x, z)) return kind = 'hard'
    if (player.onRoof) return kind = winter() ? 'snow' : 'hard'
    const what = underfoot(x, z)
    return kind = softGround(what, s.season) ? winter() ? 'snow' : 'grass' : winter() ? 'road' : 'hard'
  }
  // Roads are drawn a few centimetres above the simplified ground. The runners are long enough to
  // make a ramp of an edge.
  const shown = (x, z, y) => player.onRoof || indoors(x, z) ? y : drawn(x, y, z) ?? y
  // The runners bear on the higher of the road and the snow. Ice already
  // has its own level, as do bridges, floors and roofs.
  const snowAt = (x, z) => winter() && player.snowTop && !player.sled.ice(x, z) ? player.snowTop(x, z) : -Infinity
  const supported = (x, z, y) => !winter() || !player.snowTop || player.onRoof || indoors(x, z) ? y : max(y, snowAt(x, z))
  function trackHeight(x, z, paved) {
    const top = snowAt(x, z)
    if (!paved && Number.isFinite(top)) return top + .016
    return max(player.snowGround(x, z) + (paved ? .106 : .016), top + .016)
  }
  function rise(x, z) {
    const f = ahead(r.yaw)
    return [-.4, .4].reduce((sum, a) => { const at = [x + a * f.x, z + a * f.z], y = player.sled.level(...at); return sum + (shown(...at, y) - y) / 2 }, 0)
  }
  const land = {
    ...player.sled, on: groundAt,
    level: (x, z) => supported(x, z, player.sled.level(x, z) + rise(x, z)),
    carry(x, z, y) {
      const level = player.sled.carry(x, z, y)
      return level === undefined ? level : supported(x, z, level + rise(x, z))
    },
    deep: (x, z) => !winter() && player.waterAt(x, z)?.depth > .35 && player.sled.level(x, z) <= player.waterAt(x, z).level + .05,
  }
  const free = () => s.mode === 'walk' && !s.seat && !s.ride && !s.jump && !s.swimming && !player.climbing && !player.reeling &&
    !s.hang && !s.onShoulders && !s.hold && !s.wave && !s.binoculars && !(s.fling < Infinity)
  const has = p => p.food === sledId
  const rides = p => p.ride != null && p.seatYaw != null
  const owns = p => rides(p) && p.ride === p.slot
  // On a disc of their own, with their arms round somebody in front.
  const holds = p => rides(p) && p.ride !== p.slot && !!p.disc
  const makeOf = p => p.disc ? discId : sledId
  const next = (who, before = Infinity) => friends().find(p => p.ride === who && p.slot !== who && p.slot < before && p.seatYaw != null)
  // Everybody behind somebody, one after the other.
  function train(who) {
    const list = []
    for (let p = next(who); p && !list.includes(p); p = next(p.slot)) list.push(p)
    return list
  }

  function sit(at, yaw, disc, last) {
    seat = { x: at.x, z: at.z, y: at.y, yaw, lookYaw: s.yaw, pitch: s.pitch, eye: (disc ? discEye : sledEye) + (last ? over : 0), sled: true, exit: { x: at.x, z: at.z } }
    player.rest(seat)
    sound(disc ? 'plop' : 'creak', s)
  }
  function mount() {
    if (!free()) return
    const disc = s.food === discId
    const { x: vx, z: vz } = player.velocity(), f = ahead(s.yaw), pace = max(0, vx * f.x + vz * f.z)
    const y = supported(s.x, s.z, player.surface(s.x, s.z))
    from = towed.get('me')
    joined = time
    r = sledAt({ x: s.x, z: s.z, y, yaw: wrap(s.yaw) }, pace > 1 ? { x: f.x * pace, z: f.z * pace } : {}, disc ? discId : sledId)
    r.level = player.sled.level(s.x, s.z)
    lead = null
    wasBack = true
    start = { x: s.x, z: s.z }
    runs++
    sit(r, r.yaw, disc)
    s.ride = { at: slot(), own: true, disc, heels: false, turn: 0, tip: 0, bank: 0, speed: pace, skid: 0 }
    return pace > 1 ? 'go' : 'sit'
  }
  // Click or tap with the sled in hand.
  function press() {
    if (r && s.seat === seat) {
      kick = .5
      r.held = false
      return 'push'
    }
    if (tail && s.seat === seat) return letGo()
    if (!isSled(s.food)) return
    // Right behind somebody on a sled, sitting down means holding on to them.
    const to = target()
    return to?.act === 'train' ? join(to) && 'train' : mount()
  }

  // Only suggest sitting down when stopped at the head of a run. Test
  // short sections to avoid treating one high step as a snowy slope.
  function downhill() {
    if (!winter() || !free() || s.seatMotion || player.onRoof || s.onIce || s.pitch < .4 ||
        groundAt(s.x, s.z) !== 'snow' || target()) return false
    const v = player.velocity()
    if (hypot(v.x, v.z) >= .3) return false
    const f = ahead(s.yaw), start = player.sled.level(s.x, s.z)
    let y = start
    for (let i = 1; i <= 4; i++) {
      const x = s.x + f.x * i, z = s.z + f.z * i
      const level = player.sled.level(x, z)
      if (level > y + .08 || level < y - .5 || groundAt(x, z) !== 'snow' ||
          player.sled.stops(x, z, level) || player.snowDepth?.(x, z) < .02) return false
      y = level
    }
    return start - y >= .4
  }

  // Both ends can be clear with a fence or another floor between them.
  function clear(at, far, y = player.surface(s.x, s.z), from = s) {
    const steps = max(1, Math.ceil(max(far, abs(at.y - y)) / .15))
    for (let i = 1; i <= steps; i++) {
      const t = i / steps
      if (player.sled.stops(from.x + (at.x - from.x) * t, from.z + (at.z - from.z) * t, y + (at.y - y) * t)) return false
    }
    return true
  }
  const hitch = front => trail({ x: s.x, z: s.z, vx: 0, vz: 0 }, front, .1)
  // A friend's sled with room behind them, right here and no faster than your legs.
  function target(pocketDisc = false) {
    if (!free()) return
    let best, least = 2.1
    const mine = player.velocity?.() ?? { x: 0, z: 0 }
    for (const p of friends()) {
      const act = owns(p) && !p.disc ? 'behind' : rides(p) ? (s.food === discId || pocketDisc) && 'train' : has(p) && 'pulled'
      if (!act || next(p.slot)) continue
      const at = act === 'train' ? spotOf(p.slot) : placeOf(p.slot), vx = at?.vx ?? 0, vz = at?.vz ?? 0
      if (!at || abs(at.y - player.surface(s.x, s.z)) > .9 || hypot(vx, vz) > (act === 'pulled' ? 1.6 : 5.5) || hypot(vx - mine.x, vz - mine.z) > 2.6) continue
      const dx = at.x - s.x, dz = at.z - s.z, far = hypot(dx, dz)
      if (far > least || far > .7 && (-dx * sin(s.yaw) - dz * cos(s.yaw)) < .55 * far) continue
      if (!clear(at, far)) continue
      // A rider approaching from the side can reach the driver even
      // when the back seat, or the disc at arm's length, is in a wall.
      const place = act === 'train' ? { ...hitch(at), y: at.y } : riderAt(p.slot)
      if (!clear(place, hypot(place.x - s.x, place.z - s.z))) continue
      least = far
      best = { slot: p.slot, act, far }
    }
    return best
  }
  function join(who = target()) {
    if (!who) return false
    const current = target()
    if (!current || current.slot !== who.slot || current.act !== who.act) return false
    const disc = who.act === 'train'
    lead = who.slot
    r = null
    rushed = strain = 0
    joined = time
    wasBack = true
    let at
    if (disc) {
      const front = spotOf(lead)
      tail = hitch(front)
      // Start at the speed of the person in front, even after a long step into reach.
      tail.vx = tail.wx = front.wx ?? front.vx ?? 0
      tail.vz = tail.wz = front.wz ?? front.vz ?? 0
      at = { ...tail, y: front.y }
    } else at = riderAt(lead)
    sit(at, at.yaw, disc, who.act !== 'pulled')
    s.ride = { at: lead, own: false, disc, last: who.act !== 'pulled', heels: false, turn: 0, tip: 0, bank: 0, speed: 0, skid: 0 }
    return true
  }

  // Where a friend's sled is, whether they are on it or pull it.
  function placeOf(who) {
    const p = friends().find(p => p.slot === who)
    if (!p) return
    // They may have sat down or got up since the last frame.
    if (owns(p)) return seen.get(who) ?? towed.get(who)
    if (has(p)) return towed.get(who)
  }
  // Whoever sits behind on it, or has it to themselves while it is pulled.
  function riderAt(who) {
    const me = who === slot(), at = me ? r ?? (has(s) ? towed.get('me') : null) : placeOf(who)
    if (!at) return
    const f = ahead(at.yaw), off = (me ? r : owns(friends().find(p => p.slot === who))) ? behind : .08
    return { x: at.x - f.x * off, z: at.z - f.z * off, y: at.y - sin(at.tip ?? 0) * off, yaw: at.yaw, tip: at.tip ?? 0, bank: at.bank ?? 0, vx: at.vx ?? 0, vz: at.vz ?? 0, speed: hypot(at.vx ?? 0, at.vz ?? 0) }
  }
  // Where somebody sits, on whatever it is.
  function spotOf(who) {
    if (who === slot()) return r ?? (tail ? { ...tail, y: s.seat?.y ?? 0 } : s.ride && lead != null ? riderAt(lead) : undefined)
    const p = friends().find(p => p.slot === who)
    if (p && rides(p)) return owns(p) ? seen.get(who) ?? trails.get(who) : p.disc ? trails.get(who) ?? seen.get(who) : riderAt(p.ride)
  }
  // Lose hold of whoever is in front, and slide on alone.
  function letGo() {
    r = sledAt({ x: s.x, z: s.z, y: s.seat.y, yaw: seat.yaw }, { x: tail.wx, z: tail.wz }, discId)
    r.held = false
    r.level = player.sled.level(s.x, s.z)
    Object.assign(r, { tip: s.ride.tip, bank: s.ride.bank })
    lead = tail = null
    seat.eye = discEye
    start = { x: s.x, z: s.z }
    s.ride = { ...s.ride, at: slot(), own: true, last: false, lean: 0 }
    return 'go'
  }
  function end() {
    // Somebody may still sit on it, and needs to know how high and how steep it is.
    if (r?.make === sledId) towed.set('me', { x: r.x - .1, y: r.y, z: r.z, yaw: r.yaw, tip: r.tip, bank: r.bank, moved: 0, pace: 0 })
    r = lead = tail = seat = s.ride = null
    kick = 0
  }
  // Head over heels into the snow. Elsewhere there is only a stumble.
  function tumble(force, yaw) {
    const { x, z } = s, y = player.surface(x, z), base = player.snowGround(x, z)
    const snow = winter() && !player.onRoof && !indoors(x, z) && abs(base - player.sled.level(x, z)) < .25
    sound('flop', s)
    if (snow) {
      const ground = supported(x, z, base)
      // On your back with the feet towards where you came from: that way is free.
      player.rest({ x, z, y: ground, yaw: wrap(yaw + Math.PI), pitch: -.42, eye: .36, lying: true, snow: true, winter: true, exit: { x, z, yaw: wrap(yaw), pitch: .1 } })
      const f = ahead(yaw)
      for (const [a, b] of [[.3, 0], [.1, .5], [.1, -.5], [-.4, .3], [-.4, -.3], [-.9, 0]]) puff({ x: x + f.x * a - f.z * b, y: max(ground, y) + .05, z: z + f.z * a + f.x * b })
    } else {
      player.toggleSeat()
      if (!reduced) s.crouch = .67
    }
    end()
  }

  // Turn the view along with the sled, and keep the look around free.
  function settle(at) {
    s.yaw += wrap(at.yaw - seat.yaw)
    s.x = at.x
    s.z = at.z
    Object.assign(seat, { x: at.x, z: at.z, y: at.y, yaw: at.yaw })
    Object.assign(seat.exit, { x: at.x, z: at.z })
  }
  // `right` and `back` come from the keys or the stick.
  function drive(dt, right, back) {
    if (!seat) return false
    if (s.seat !== seat) {
      // Got up. Out of a fast ride that ends in the snow.
      const speed = r ? speedOf(r) : s.ride?.speed ?? 0, { yaw } = r ?? seat
      if (speed > tumbles && !s.seat && s.mode === 'walk') {
        seat = {}
        tumble(speed, yaw)
      } else end()
      return true
    }
    const pull = back > .35
    if (lead != null) return follow(dt, right, back, pull)
    kick = max(0, kick - dt)
    // Once it stands, another step back gets up.
    if (pull && !wasBack && r.held && speedOf(r) < .05) {
      player.toggleSeat()
      end()
      return true
    }
    wasBack = pull
    const was = [r.x, r.y, r.z, r.yaw, r.tip, r.bank].join()
    // Whoever sits behind leans along, everybody can dig their heels in or
    // push with their feet, and those on foot push whoever is last.
    const all = train(slot()), mate = all.find(p => p.ride === slot() && !p.disc)
    const walkers = onFoot()
    shove = max(shoveOf(r, walkers, reachable), ...all.map(p => { const at = spotOf(p.slot); return at ? shoveOf(at, walkers, reachable) : 0 }))
    const push = back < -.35 || kick > 0
    const news = ride(r, dt, { turn: max(-1, min(1, right)) + .75 * (mate?.lean ?? 0), push: push || all.some(p => p.feet), brake: +pull + .7 * all.filter(p => p.heels).length, shove }, land, 1 + all.length)
    settle(r)
    const speed = speedOf(r)
    Object.assign(s.ride, { heels: r.heels && speed > .2, tip: r.tip, bank: r.bank, speed, skid: r.skid, pushing: push && speed < 2.6, turn: s.ride.turn + (right - s.ride.turn) * (1 - Math.exp(-7 * dt)) })
    if (r.brushed > 2.5 && Math.random() < dt * 5) sound('rustle', s, .5)
    for (const { kind, force, stop } of news) {
      if (kind === 'crash') {
        tumble(force, r.yaw)
        return true
      }
      if (kind === 'splash') {
        splash({ kind: 'splash', size: min(1.4, .5 + force / 9), x: s.x, y: player.waterAt(s.x, s.z)?.level ?? s.seat.y, z: s.z })
        player.toggleSeat()
        end()
        return true
      }
      sound(kind === 'landing' ? 'thump' : stop ? 'knock' : 'thump', s, min(1, force / 6))
      if (kind === 'landing' && r.on === 'snow') for (const side of [-.2, .2]) puff({ x: s.x + cos(r.yaw) * side, y: r.y + .03, z: s.z - sin(r.yaw) * side })
    }
    return was !== [r.x, r.y, r.z, r.yaw, r.tip, r.bank].join()
  }
  // Behind somebody. Leaning, braking and pushing go out with the pose, and
  // whoever steers feels them.
  function help(dt, right, back, pull, speed) {
    Object.assign(s.ride, { heels: pull && speed > .2, pushing: back < -.35 && speed < 2.6, lean: abs(right) > .35 ? Math.sign(right) : 0, turn: s.ride.turn + (right - s.ride.turn) * (1 - Math.exp(-7 * dt)) })
    const up = pull && !wasBack && speed < .05
    wasBack = pull
    if (!up) return
    player.toggleSeat()
    end()
    return true
  }
  function hang(dt, right, back, pull) {
    const spot = spotOf(lead), before = tail
    if (!spot || hypot(spot.x - s.x, spot.z - s.z, spot.y - seat.y) > 7) return !!letGo()
    tail = trail(tail, spot, dt)
    // Swinging round, the last one is faster than the first, but not by a lot.
    const most = 1.4 * hypot(spot.vx ?? 0, spot.vz ?? 0) + 1.5, fast = hypot(tail.wx, tail.wz)
    if (fast > most) Object.assign(tail, { wx: tail.wx * most / fast, wz: tail.wz * most / fast })
    const speed = min(fast, most), at = { ...tail, ...lies(tail, spot.y) }
    // Something in the way, or a turn too sharp for the arms. One late picture or message is not a turn.
    strain = abs(tail.bent) > whip && speed > 5 ? strain + min(dt, .06) : 0
    const far = hypot(at.x - s.x, at.z - s.z)
    if (!clear(at, far, seat.y)) {
      tail = before
      return !!letGo()
    }
    if (strain > .16) return !!letGo()
    const moved = far > .001 || abs(at.y - seat.y) > .001 || abs(wrap(at.yaw - seat.yaw)) > .001
    settle(at)
    Object.assign(s.ride, { tip: at.tip, bank: at.bank, speed, skid: min(1, abs(sin(tail.bent)) * speed / 5) })
    return help(dt, right, back, pull, speed) || moved
  }
  function follow(dt, right, back, pull) {
    // As on a bicycle, simultaneous claims go to the lower slot once both poses arrive.
    const taken = next(lead, slot()), p = friends().find(p => p.slot === lead)
    if (p) advanceFriend(p, dt)
    if (tail) return taken ? !!letGo() : hang(dt, right, back, pull)
    const at = riderAt(lead)
    // Thrown off together. The news of it can come a moment after the stop.
    rushed = max(s.ride.speed, rushed - 6 * dt)
    const thrown = p?.sweep != null && rushed > 2.5
    // A late position can be a whole fence away. Get off at the last
    // clear position before moving the rider or their exit.
    const far = at ? hypot(at.x - s.x, at.z - s.z, at.y - seat.y) : Infinity
    if (thrown || taken || far > 7 || far > .001 && !clear(at, far, seat.y)) {
      if (thrown) tumble(rushed, seat.yaw)
      else {
        player.toggleSeat()
        end()
      }
      return true
    }
    const moved = far > .001 || abs(wrap(at.yaw - seat.yaw)) > .001
    settle(at)
    // An obstacle can appear behind an already seated passenger.
    // Keep the exit in the middle of the stationary sled in that case.
    if (far <= .001 && player.sled.stops(at.x, at.z, at.y)) {
      const { x, z } = placeOf(lead)
      Object.assign(seat.exit, { x, z })
    }
    // Whoever pulled you may sit down in front, or get up again.
    s.ride.last = owns(p)
    seat.eye = sledEye + (s.ride.last ? over : 0)
    Object.assign(s.ride, { tip: at.tip, bank: at.bank, speed: s.ride.speed + (at.speed - s.ride.speed) * min(1, 6 * dt) })
    return help(dt, right, back, pull, at.speed) || moved
  }

  // How fast the friends on foot go.
  const walking = p => p.seatYaw == null && !p.swimming && !p.climbing && !p.jumping && !p.onShoulders && !p.hang && !p.hold
  const onFoot = () => friends().map(p => p.told ?? p).filter(walking).map(p => ({ ...p, pace: walks.get(p.slot)?.pace ?? 0 }))
  // Test the same reach for the hands and the push, including the
  // rider at the far end of a train, who may be around a corner.
  function reachable(at, p) {
    return abs(at.y - p.y) < 1 && clear(at, hypot(at.x - p.x, at.z - p.z), p.y, p)
  }
  function pacing() {
    for (const p of friends()) {
      const w = walks.get(p.slot)
      if (!w) {
        walks.set(p.slot, { steps: [[time, p.x, p.z]], pace: 0 })
        continue
      }
      // Messages come in bursts, so it is measured over the last third of a second.
      w.steps.push([time, p.x, p.z])
      while (w.steps.length > 2 && time - w.steps[1][0] > .35) w.steps.shift()
      const [at, x, z] = w.steps[0]
      w.pace = time - at > .15 ? min(6, hypot(p.x - x, p.z - z) / (time - at)) : 0
    }
  }
  // Whose back is in front of somebody on foot, as long as their hands are free.
  function backOf(p) {
    let best, least = .98
    for (const q of [...friends().filter(rides), ...s.ride ? [{ slot: slot() }] : []]) {
      if (q.slot === p.slot) continue
      const at = spotOf(q.slot), along = at && behindBack(at, p)
      if (along && along < least && reachable(at, p)) {
        least = along
        best = { at, along, disc: q.slot === slot() ? s.ride?.disc : q.disc }
      }
    }
    return best
  }
  // The two spots on it where the hands go.
  const palms = ({ at, disc }) => {
    const f = ahead(at.yaw)
    return [-1, 1].map(side => ({ x: at.x - f.x * .17 - f.z * side * .15, y: at.y + (disc ? .56 : .78) + .3 * sin(at.tip ?? 0), z: at.z - f.z * .17 + f.x * side * .15 }))
  }
  // Nobody walks through the one they push.
  function keepBack() {
    pushed = null
    if (s.mode !== 'walk' || s.seat || s.swimming || s.jump || player.climbing || s.hang || s.hold || s.onShoulders) return
    const y = player.surface(s.x, s.z)
    const it = backOf({ slot: slot(), x: s.x, z: s.z, y, yaw: s.yaw })
    if (!it) return
    pushed = it
    const near = .6 - it.along, f = ahead(it.at.yaw), x = s.x - f.x * near, z = s.z - f.z * near
    if (near > 0 && clear({ x, z, y }, near, y)) Object.assign(s, { x, z })
  }
  let pushed = null

  // How a sled lies on the ground at some place.
  function lies(at, level) {
    const f = ahead(at.yaw), h = (a, b) => {
      const x = at.x + f.x * a - f.z * b, z = at.z + f.z * a + f.x * b, y = supported(x, z, shown(x, z, player.surface(x, z)))
      return level != null && abs(y - level) > 1.3 ? level : y
    }
    const front = h(.4, 0), back = h(-.4, 0)
    return { y: max(h(0, 0), (front + back) / 2), tip: atan((front - back) / .8), bank: atan((h(0, .17) - h(0, -.17)) / .34) }
  }
  function pulled(key, p, dt, level) {
    const at = tow(towed.get(key), p, dt), old = towed.get(key)
    const fresh = winter() ? Math.round((s.freshSnow || 0) * 100) : 0
    if (!old || at.moved > .0005 || abs(old.level - level) > .4 || old.season !== s.season || old.fresh !== fresh) Object.assign(at, lies(at, level), { level, season: s.season, fresh })
    else Object.assign(at, { y: old.y, tip: old.tip, bank: old.bank, level: old.level, season: old.season, fresh })
    at.pace = dt > 0 ? min(8, at.moved / dt) : 0
    // Friends arrive in steps, so their pace is evened out.
    at.pace = old ? old.pace + (at.pace - old.pace) * min(1, 9 * dt) : 0
    towed.set(key, at)
    return at
  }
  // drive() moves the local passenger before step() draws the sleds.
  // Advance every rider ahead of us first and reuse that same position
  // when drawing. A new pose may change a passenger into a driver in between.
  function advanceFriend(p, dt) {
    const role = owns(p) ? 'driver' : holds(p) ? 'train' : has(p) && !p.climbing ? 'rope' : 'other'
    if (advanced.get(p.slot) === role) return role
    advanced.set(p.slot, role)
    if (role === 'driver') {
      // Whoever has just let go keeps the way they had.
      const was = trails.get(p.slot), at = chase(seen.get(p.slot) ?? (was && { ...was, vx: was.wx, vz: was.wz, vy: 0, spin: 0, since: 0, last: p }), p, dt)
      const { tip, bank, y } = lies(at, p.y)
      const k = min(1, 14 * dt), air = at.y - y > .12
      at.tip = (at.tip ?? tip) + ((air ? at.tip ?? 0 : tip) - (at.tip ?? tip)) * k
      at.bank = (at.bank ?? bank) + ((air ? 0 : bank) - (at.bank ?? bank)) * k
      at.air = air
      seen.set(p.slot, at)
      towed.set(p.slot, { x: at.x, y: at.y, z: at.z, yaw: at.yaw, tip: at.tip, bank: at.bank, moved: 0, pace: 0 })
    } else {
      seen.delete(p.slot)
      if (role === 'rope') pulled(p.slot, p, dt, p.y)
      if (rides(p)) {
        const front = friends().find(friend => friend.slot === p.ride)
        if (front) advanceFriend(front, dt)
      }
    }
    if (role === 'train') {
      const spot = spotOf(p.ride) ?? { x: p.x, y: p.y, z: p.z, yaw: p.seatYaw }, old = trails.get(p.slot), at = trail(old, spot, dt), { y, tip, bank } = lies(at, spot.y), k = min(1, 14 * dt)
      Object.assign(at, { y, tip: old ? old.tip + (tip - old.tip) * k : tip, bank: old ? old.bank + (bank - old.bank) * k : bank })
      trails.set(p.slot, at)
    } else trails.delete(p.slot)
    return role
  }
  function show(key, at, more) {
    const open = winter() && !indoors(at.x, at.z), ground = open ? max(player.snowGround(at.x, at.z), snowAt(at.x, at.z)) : 0
    sleds.push({ key, x: at.x, y: at.y, z: at.z, yaw: at.yaw, tip: at.tip ?? 0, bank: at.bank ?? 0, speed: 0, skid: 0, ...more })
    log.mark(key, at, open && abs(at.y - ground) < .14, time, more.make)
  }
  function step(dt) {
    time += dt
    if (!winter() && log.pieces.length) log.clear()
    log.melt(time)
    sleds.length = 0
    const before = told, here = new Set(), snowy = winter() ? 'snow' : 'grass'
    if (s.mode !== 'walk' && seat && s.seat !== seat) end()
    pacing()
    if (r) {
      s.ride.at = slot()
      // It slips under you as you sit down.
      const k = from ? min(1, (time - joined) / .28) : 1
      if (k === 1) from = null
      const at = from && !reduced ? { ...r, x: from.x + (r.x - from.x) * k, z: from.z + (r.z - from.z) * k, yaw: from.yaw + wrap(r.yaw - from.yaw) * k } : r
      if (at !== r && winter() && player.snowTop) at.y = supported(at.x, at.z, from.y + (r.y - from.y) * k)
      show('me', at, { make: r.make, ridden: true, on: r.on, speed: speedOf(r), skid: r.skid, heels: s.ride?.heels, air: r.air, vx: r.vx, vz: r.vz })
      here.add('me')
    } else if (tail && s.ride) {
      show('me', { ...tail, y: s.seat?.y ?? 0, tip: s.ride.tip, bank: s.ride.bank }, { make: discId, ridden: true, on: groundAt(tail.x, tail.z), speed: s.ride.speed, skid: s.ride.skid, heels: s.ride.heels, vx: tail.wx, vz: tail.wz })
      here.add('me')
    } else if (has(s) && !(s.fling < Infinity) && !player.climbing) {
      const at = pulled('me', { x: s.x, z: s.z, yaw: s.yaw, seatYaw: s.seat?.yaw }, dt, player.surface(s.x, s.z) + s.jump)
      show('me', at, { make: sledId, rope: true, on: groundAt(at.x, at.z), speed: at.pace })
      here.add('me')
    }
    for (const p of friends()) {
      const role = advanceFriend(p, dt)
      if (role === 'driver') {
        const at = seen.get(p.slot)
        show(p.slot, at, { make: makeOf(p), ridden: true, on: winter() && player.sled.ice(at.x, at.z) ? 'ice' : snowy, speed: hypot(at.vx, at.vz), heels: p.heels, air: at.air ? 1 : 0, vx: at.vx, vz: at.vz })
        here.add(p.slot)
      } else if (role === 'rope') {
        const at = towed.get(p.slot)
        show(p.slot, at, { make: sledId, rope: true, on: snowy, speed: at.pace })
        here.add(p.slot)
      } else if (role === 'train') {
        const at = trails.get(p.slot)
        show(p.slot, at, { make: discId, ridden: true, on: winter() && player.sled.ice(at.x, at.z) ? 'ice' : snowy, speed: hypot(at.wx, at.wz), skid: min(1, abs(sin(at.bent)) * hypot(at.wx, at.wz) / 5), heels: p.heels, vx: at.wx, vz: at.wz })
      }
    }
    advanced.clear()
    log.finishFrame(sleds)
    for (const who of walks.keys()) if (!friends().some(p => p.slot === who)) {
      // Another player may join this slot on the next frame.
      walks.delete(who)
      seen.delete(who)
      trails.delete(who)
    }
    keepBack()
    for (const key of towed.keys()) if (!here.has(key) && !(key === 'me' && r)) towed.delete(key)
    told = sleds.map(a => [a.key, a.x.toFixed(3), a.y.toFixed(3), a.z.toFixed(3), a.yaw.toFixed(3), a.tip.toFixed(2)].join()).join(' ')
    if (pushed) told += ' push'
    return told !== before
  }

  return {
    press, target, join, drive, step, sleds, tracks: log, trackHeight, downhill,
    // Finish before changing walks. Getting up on the hill still goes
    // through drive(), where speed decides whether the rider tumbles.
    leave() {
      if (!seat) return
      if (s.seat === seat) player.toggleSeat()
      end()
    },
    sitDown: () => isSled(s.food) && downhill() && mount(),
    get time() { return time },
    // Put a friend on the sled where it is drawn, rather than where the last
    // message had them.
    shown(p) {
      if (p.ride == null || p.seatYaw == null) return p
      const at = spotOf(p.slot)
      return at ? { ...p, x: at.x, y: at.y, z: at.z, seatYaw: at.yaw, tip: at.tip, bank: at.bank } : p
    },
    // Where the hands go of a friend who pushes somebody, and your own.
    pushing: p => { const it = walking(p) && backOf(p); return it ? palms(it) : null },
    hands: () => pushed ? palms(pushed) : null,
    // Until the ride is over, even when somebody has just got up.
    get active() { return !!seat },
    status: () => ({ train: s.ride ? train(slot()).map(p => p.slot) : [], shove, pushes: !!pushed, bent: tail?.bent, riding: s.ride && { ...s.ride }, held: r?.held, on: r?.on, air: r?.air, rides: runs, sleds: sleds.map(a => ({ key: a.key, make: a.make, x: a.x, y: a.y, z: a.z, yaw: a.yaw, ridden: !!a.ridden, speed: a.speed })), tracks: log.pieces.length, far: start && r ? hypot(r.x - start.x, r.z - start.z) : 0 }),
  }
}
