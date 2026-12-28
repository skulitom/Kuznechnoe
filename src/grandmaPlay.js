import { nearComputer } from './computer.js'
import { pieId } from './berryPie.js'
import { food, isDevice } from './foodPlan.js'
import { beds, flatStep, yardWindows } from './flatPlan.js'
import { story } from './gameMode.js'
import { grandmaForage } from './grandmaForage.js'
import { breakfastCue } from './grandmaLines.js'
import { grandmaPick } from './grandmaOutdoors.js'
import { grandmaBlocked, grandmaPath, grandmaPrevious, grandmaSees, grandmaStops as stops, grandmaTraffic } from './grandmaPaths.js'
import { grandmaSync } from './grandmaSync.js'
import { choices } from './offers.js'
import { powered } from './powerCut.js'
import { flatRoom } from './stairPlan.js'
import { glass, hot, spot } from './teaPlan.js'

const { abs, atan2, cos, hypot, min, max, sin, PI } = Math
const arc = a => atan2(sin(a), cos(a))
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
// She stirs facing the courtyard. Her hands stay out of the aisle even
// when she glances over at someone passing the cooker.
const stirYaw = bearing(stops.kettle, spot([yardWindows.kitchen.x, yardWindows.kitchen.outside]))
const level = stops.bedroom.y
const floor = p => Math.abs(level - p.y) < .85 && flatRoom(p.x, p.z)
const tea = p => p.food === glass || p.food === 'flask-tea'
const device = p => isDevice(p.food)
const seated = p => p.seat || p.seatYaw != null
const atTable = p => seated(p) && tea(p) && flatRoom(p.x, p.z) === 'kitchen'
const routines = {
  morning: ['kitchen', 'table', 'cat', 'window', 'bedroom', 'lounge'],
  daytime: ['window', 'desk', 'cat', 'kitchen', 'cactus', 'lounge'],
  evening: ['table', 'lounge', 'sofa', 'cat', 'window', 'bedroom'],
  night: ['quilt'],
}
const tasks = {
  bedroom: 'watch', cactus: 'watch', window: 'watch', cat: 'watch',
  lounge: 'knit', desk: 'mend', sofa: 'knit', hall: 'idle',
  cupboard: 'listen', kettle: 'listen', kitchen: 'stir', table: 'offer',
}
const strokeSeconds = 6, catVisit = 24
const pillow = spot(beds.find(b => b.room === 'nyusha').head)
const byPillow = p => distance(p, pillow) < .45
const responses = { greet: 'wave', show: 'point', tea: 'offer', help: 'offer', sew: 'mend', pie: 'taste' }

// The walker in the bed still has to be able to get up with a single press.
export function grandmaPlay({ s, bag, aid, eye, sound, speak, changed, nyusha = () => 'resting', friends = () => [], guest = () => false, slot = () => 0, reduced, send, ask,
  terrain, feet = () => s.y, gather, leave, hold, available = () => false, release }) {
  const pose = s.grandma = {}
  const outing = terrain && grandmaForage({ s, pose, terrain, feet, friends, gather, leave, reduced })
  let route, previous, dwell, next, interruption, attention, greeting, nearby, resting, listening
  let hour, rain, power, boiling, cooking, pulse, waiting, watched, clock, lastAct
  let visiting, bedside, stroking
  const traffic = grandmaTraffic()
  let yielding, retry, crowded
  const inFlat = () => s.mode === 'walk' && s.stairStep === flatStep && flatRoom(s.x, s.z)
  const here = p => p ? !p.hid && !p.lying && p.busy !== 'away' && floor(p) : inFlat() && !s.hid && !s.seat?.lying
  const atHome = () => inFlat() || friends().some(p => p.busy !== 'away' && floor(p))
  // Each walker hears nearby gestures. Personal replies wait for the
  // confirmation that changes this walker's bag, even on a guest's page.
  const repeat = new Map()
  let elapsed = 0, quietUntil = 0
  function say(key, reply = false) {
    if (!speak || !story() || !reply && elapsed < quietUntil || elapsed < repeat.get(key)) return
    if (distance(s, pose) >= 3.8) return
    if (!here(null) || !grandmaSees(pose, s)) return
    repeat.set(key, key === 'pulse' ? Infinity : elapsed + (reply ? 12 : 60))
    quietUntil = elapsed + 5
    speak(key)
  }
  // Nyusha keeps the near side. Leave the pillow to a walker who got there first.
  const taken = () => s.seat?.lying && s.stairStep === flatStep && byPillow(s) ||
    friends().some(p => p.lying && floor(p) && byPillow(p))
  function resume() {
    route = []
    traffic.update([], 0)
    yielding = false
    retry = crowded = 0
    previous = grandmaPrevious(pose)
    dwell = s.timeOfDay === 'night' ? 0 : pose.stop === 'cat' ? catVisit : 8
    visiting = bedside = 0
    stroking = pose.act === 'stroke' ? pose.progress * strokeSeconds : 0
    next = greeting = nearby = 0
    clock = .16
    resting = interruption = attention = watched = undefined
    lastAct = undefined
    listening = 0
    hour = s.timeOfDay
    power = powered(s)
    rain = s.weather
    boiling = cooking = pulse = waiting = false
  }
  function reset() {
    outing?.reset()
    repeat.clear()
    quietUntil = 0
    // The table is already laid when the sleepers open their eyes. Start
    // at the kettle, leaving the four places and the study doorway free.
    const laid = s.tea?.placemat
    const start = laid ? stops.kettle : stops.bedroom
    const yaw = laid ? stirYaw : start.yaw
    Object.assign(pose, { x: start.x, y: start.y, z: start.z, yaw, stop: start.name, turn: 0, tilt: 0, walk: 0,
      stride: 0, time: 0, act: laid ? 'spoon' : 'watch', progress: 0, cup: true, basket: false, picked: false })
    resume()
  }
  reset()
  function tuckIn(progress) {
    const { x, y, z, yaw } = stops.quilt
    Object.assign(pose, { x, y, z, yaw, stop: 'quilt', act: 'sleep', progress, turn: 0, tilt: 0, walk: 0, cup: false })
  }
  if (story() && hour === 'night' && !taken()) tuckIn(1)

  function sleep(dt, home) {
    const night = s.timeOfDay === 'night', occupied = taken()
    const before = pose.progress
    // A friend may already have been getting into bed when the host sent
    // the first frame. Yield immediately, even if that frame arrived late.
    if (occupied) pose.progress = 0
    else if (night) pose.progress = reduced ? 1 : min(1, before + dt / 4.5)
    else pose.progress = reduced ? 0 : max(0, before - dt / 4.5)
    if (!pose.progress && (occupied || !night)) {
      pose.act = 'idle'
      resume()
      dwell = 0
      return true
    }
    if (home) pose.time += dt
    return before !== pose.progress || home && !reduced
  }

  function near(p) {
    return pose.act !== 'sleep' && !outing?.way(pose.stop) && here(p) && distance(pose, p || s) < 2.4 && grandmaSees(pose, p || s)
  }
  function respond(act, who, duration, station, cup = true) {
    Object.assign(pose, { act, cup, progress: 0 })
    attention = { act, who, duration, remaining: duration, station, cup }
  }
  const greetingAct = () => hour === 'night' || pose.stop === 'cat' && nyusha() === 'asleep' ? 'shush' : 'wave'
  const canAsk = () => s.workshopKnown || s.foldOn || s.surveyOn
  function wave(visitor) {
    const p = visitor ?? s
    if (!story() || guest() || pose.act === 'sleep' || outing?.way(pose.stop) || !here(visitor) || distance(pose, p) >= 3.8 || !grandmaSees(pose, p) || attention || listening) return
    respond(greetingAct(), null, 1.9, p)
    greeting = 22
  }
  const size = food(pieId).portions
  const slice = () => !bag.gaveCorner && !bag.lent.has(pieId) && bag.portions(pieId) >= size && bag.portions(pieId) % size === 0
  const offering = () => s.food === pieId && s.foodLeft === size && !Number.isFinite(s.mealAge) && slice()
  let showing
  function putBack() {
    if (!showing) return
    const { id } = showing
    showing = undefined
    if (s.food === id) release(id)
  }
  function give() {
    if (!offering() || !bag.giveCorner()) return false
    if (!showing) hold(bag.portions(pieId) ? pieId : null, 'stow')
    changed('pie')
    return true
  }
  function perform(act, visitor, by) {
    if (!story() || !Object.hasOwn(responses, act) || !near(visitor)) return false
    const p = visitor || s
    if (act === 'tea' && !tea(p) || act === 'show' && !device(p) || act === 'sew' && !canAsk()) return false
    if (attention?.who != null && attention.duration - attention.remaining < .65) return false
    if (pose.act === 'taste' && act !== 'help') return false
    if (act === 'pie' && (visitor ? visitor.food !== pieId || visitor.left !== size || visitor.eating : !give())) return false
    respond(act === 'greet' ? greetingAct() : responses[act], by,
      act === 'pie' ? 5.6 : act === 'sew' ? 3.7 : act === 'greet' ? 2 : 2.8, p, act !== 'help' && act !== 'pie')
    return true
  }
  function acknowledge(act) {
    if (act === 'pie') {
      // Only the giver spends a piece. They may have started eating it
      // while waiting for the other end to answer.
      if (guest()) give()
      putBack()
      return
    }
    if (act === 'help' && !aid.receive()) return
    const before = bag.visits
    const visits = bag.rememberGrandma(act)
    const pocket = visits?.pocket && !before?.pocket
    if (pocket) aid.enlarge()
    changed(act, pocket)
    if (act === 'tea') {
      if (!before?.mark && (bag.linked || bag.knows?.('addressed')) && !bag.knows?.('hook-knot')) {
        say('askHook', true)
        bag.learn('hook-knot')
      } else if ((!before?.tea && !before?.mark) || elapsed >= quietUntil) say('toast', true)
      return
    }
    if (act === 'greet' && s.watch?.day > 1) return
    const cue = act === 'show' ? 'askQuarry' : act === 'greet' ? breakfastCue(s, bag) ?? 'askKettle' : act
    say(cue, true)
  }
  function target() {
    if (!story() || showing || s.binoculars || s.jump || s.wave || !near(null)) return
    // Only the first toast can take the place of standing up at the table.
    if (s.seat && (!atTable(s) || bag.visits?.tea)) return
    const d = distance(pose, s)
    if (d <= .3) return
    const across = abs(arc(bearing(pose, s) - s.yaw))
    const up = eye() - level
    const pitch = max(0, atan2(up - 1.54, d) - s.pitch, s.pitch - atan2(up - .83, d))
    const off = hypot(max(0, across - atan2(.21, d)), pitch)
    if (off > .16 || across > 1) return
    const visits = bag.visits
    const act = aid.status().bleeding ? 'help'
      : pose.act === 'taste' ? null
      : offering() ? 'pie'
      : tea(s) && !visits?.tea ? 'tea'
      : device(s) && !visits?.mark ? 'show'
      : canAsk() && (bag.linked || visits?.mark) && !visits?.inside ? 'sew'
      : tea(s) ? 'tea' : !visits?.met ? 'greet' : null
    // Give the monitor to the person looking straight at the glass.
    // A turn towards her face still offers a greeting beside the desk.
    if ((!act || act === 'greet') && nearComputer(s, true)) return
    const at = { x: pose.x, y: level + 1.22, z: pose.z }
    const offer = (what, id) => ({ kind: 'grandma', what, id, off, at, subject: 'grandma', intent: id ? what + '-' + id : what })
    const list = act ? [offer(act)] : []
    // A bandage, the first greeting and what is already in hand come
    // first. Do not replace getting up at the table or a bite in progress.
    if (act !== 'help' && pose.act !== 'taste' && !s.seat && available()) {
      const packed = id => bag.portions(id) > 0 && !bag.lent.has(id)
      const cup = !visits?.tea && !tea(s) && [glass, 'flask-tea'].find(packed)
      if (cup) list.push(offer('tea', cup))
      const instrument = !visits?.mark && !device(s) && bag.foods().find(id => isDevice(id) && packed(id))
      if (instrument) list.push(offer('show', instrument))
      if (s.food !== pieId && slice()) list.push(offer('pie', pieId))
    }
    return choices(list)
  }
  // Leave the aisle to someone carrying a hot pot. Always reach the next
  // corner before changing rooms, even if the destination changes on the way.
  function choose(visitors) {
    const list = hour === 'night' && taken() ? ['bedroom'] : routines[hour] ?? routines.daytime
    const busy = visitors.some(p => !seated(p) && flatRoom(p.x, p.z) === 'kitchen')
    for (let i = 0; i <= list.length; i++) {
      const name = interruption || list[next++ % list.length]
      interruption = undefined
      if (busy && stops[name].room === 'kitchen' || traffic.crowded(stops[name])) continue
      if (name === pose.stop) break
      const path = grandmaPath(pose.stop, name, s.fort?.list, traffic.open)
      if (!path.length) continue
      route = path
      return
    }
    dwell = 4
  }
  function observe(dt, visitors) {
    if (s.timeOfDay === 'night') {
      if (hour !== 'night') {
        // Look in on the sleeper in the study before going to bed.
        hour = 'night'
        route = []
        yielding = false
        greeting = nearby = next = listening = dwell = 0
        interruption = 'bedroom'
      }
      return
    }
    const ready = !!s.tea && hot(s.tea)
    // Join a visitor who lingers in Nyusha's room. Give them time to walk
    // through the doorway, and leave the bedside free if they are using it.
    if (!visitors.some(p => flatRoom(p.x, p.z) === 'nyusha')) visiting = 0
    else if (visiting < 2 && !visitors.some(p => distance(p, stops.cat) < .62)) {
      visiting += dt
      if (visiting >= 2 && pose.stop !== 'cat' && route.at(-1)?.name !== 'cat' && !interruption) interruption = 'cat'
    }
    if (s.timeOfDay !== hour) {
      hour = s.timeOfDay
      greeting = nearby = next = 0
      interruption = (routines[hour] ?? routines.daytime)[0]
    }
    if (s.weather !== rain && ['rain', 'snow', 'thunderstorm'].includes(s.weather)) interruption = 'window'
    if (power && !powered(s)) interruption = 'lounge'
    if (ready && !boiling) interruption = 'kettle'
    if (!cooking && s.pot) interruption = 'kitchen'
    const invited = visitors.some(atTable)
    if (invited && !waiting) interruption = 'table'
    waiting = invited
    if (interruption && !yielding) {
      route = []
      dwell = 0
    }
    rain = s.weather
    power = powered(s)
    boiling = ready
    cooking = !!s.pot
    if (!pulse && s.quarryPulse) listening = 4.2
    pulse = !!s.quarryPulse
    listening = max(0, listening - dt)
  }
  function makeRoom() {
    if (retry > 0) return
    retry = .45
    const path = traffic.aside(pose, previous, s.fort?.list)
    if (!path.length) return
    if (distance(pose, stops[pose.stop]) > .001) {
      const end = path.shift()
      if (end.name !== pose.stop) previous = pose.stop
      pose.stop = end.name
    }
    route = path
    yielding = true
    dwell = 0
  }
  function move(dt, visitors) {
    let goal = stops[pose.stop], d = distance(pose, goal)
    if (d < .001) {
      if ((dwell -= dt) > 0) return
      if (!route.length) choose(visitors)
      if (!route.length) return
      if (!yielding && !traffic.open(pose, route[0])) {
        makeRoom()
        return
      }
      previous = pose.stop
      goal = route.shift()
      pose.stop = goal.name
      d = distance(pose, goal)
    } else if (!yielding && !traffic.open(pose, goal)) {
      makeRoom()
      return
    }
    const by = bearing(pose, goal), step = min(d, (yielding ? 1.12 : .86) * dt)
    const x = pose.x + step * sin(by), z = pose.z + step * cos(by)
    if (grandmaBlocked(x, z, s.fort?.list) || visitors.some(p =>
      distance(p, { x, z }) < .58 && distance(p, pose) > distance(p, { x, z }))) {
      if (previous && distance(pose, stops[previous]) > .001) {
        pose.stop = previous
        previous = goal.name
      } else if (previous) pose.stop = previous
      route = []
      yielding = false
      dwell = 3
      return
    }
    pose.x = x
    pose.z = z
    pose.stride = (pose.stride + step * 2 * PI / .91) % (2 * PI)
    if (d <= step + .001 && !route.length) {
      dwell = yielding ? 12 : goal.name === 'cat' ? catVisit : goal.room === 'kitchen' ? 9 : 14
      yielding = false
      // When joining a visitor, give them the first turn with Nyusha.
      bedside = goal.name === 'cat' && visitors.some(p => flatRoom(p.x, p.z) === 'nyusha') ? -3 : 0
      stroking = 0
    }
    return by
  }

  // Wait for Nyusha to sit up in her own time. Leave a sleeping cat alone
  // and keep her company with the knitting instead.
  function keepCompany(dt, visitors) {
    const mood = nyusha()
    bedside += dt
    if (mood === 'busy' || mood === 'upset' || visitors.some(p => distance(pose, p) < .58)) return 'watch'
    if (mood === 'ready' && bedside > 1.4 && stroking < strokeSeconds && dwell > strokeSeconds - stroking) {
      stroking = min(strokeSeconds, stroking + dt)
      return 'stroke'
    }
    if (bedside < 3 || mood === 'resting' && stroking === 0) return 'watch'
    return 'knit'
  }

  function simulate(dt) {
    if (outing?.way(pose.stop)) {
      if (outing.step(dt)) resume()
      return true
    }
    const home = atHome()
    if (pose.act === 'sleep') return sleep(dt, home)
    const leaving = outing?.due(dt, home, bag?.visits)
    if (!home && !leaving && !(s.timeOfDay === 'night' && s.mode === 'walk')) {
      visiting = 0
      return false
    }
    const visitors = friends().filter(here)
    if (here(null)) visitors.unshift(s)
    traffic.update(visitors, dt)
    observe(dt, visitors)
    if (leaving) {
      if (pose.stop === 'hall' && distance(pose, stops.hall) < .001) {
        outing.start()
        return true
      }
      if (route.at(-1)?.name !== 'hall' && pose.stop !== 'hall') {
        route = []
        interruption = 'hall'
        dwell = 0
      }
    }
    clock += dt
    greeting -= dt
    if (attention && (attention.remaining -= dt) <= 0) attention = undefined
    if (clock >= .16 || watched && !visitors.includes(watched)) {
      clock = 0
      let closest, score = 3.8
      for (const p of visitors) {
        const d = distance(pose, p)
        if (d >= 3.8 || !grandmaSees(pose, p)) continue
        const rank = d - (tea(p) || device(p) ? 1 : 0)
        if (rank < score) {
          closest = p
          score = rank
        }
      }
      watched = closest
    }
    const stirring = s.tea?.placemat && s.routine?.stirring && hour === 'morning' &&
      pose.stop === 'kettle' && distance(pose, stops.kettle) < .01 && !route.length && !leaving
    if (!watched) nearby = 0
    else {
      if (!stirring && nearby === 0 && greeting <= 0 && !attention && !listening && pose.act !== 'stroke') {
        respond(greetingAct(), null, 1.9, watched)
        greeting = 22
      }
      nearby += dt
    }
    const who = attention?.who
    const focus = who == null ? watched : who === slot() ? s : visitors.find(p => p.slot === who)
    const passing = route.length || distance(pose, stops[pose.stop]) > .01
    const engaged = !passing && watched && pose.act !== 'stroke' &&
      distance(pose, watched) < 2.45 && nearby < (tea(watched) || device(watched) ? 10 : 3)
    // Let somebody lean in to stroke the cat and give them the bedside
    // if they stay. Elsewhere step aside as soon as paths converge.
    retry -= dt
    crowded = traffic.crowded(pose) ? crowded + dt : 0
    if (!yielding && who == null && crowded > (pose.stop === 'cat' ? 1.2 : 0)) makeRoom()
    if (stirring && !yielding && (!interruption || interruption === 'kitchen')) dwell = Math.max(dwell, .4)
    const waveOnMove = passing && who == null && attention?.act === 'wave'
    const by = yielding || waveOnMove || !attention && !engaged && !listening ? move(dt, visitors) : undefined
    const stop = stops[pose.stop]
    const walking = by !== undefined
    const still = !walking && distance(pose, stop) < .02
    const at = who != null ? focus : attention?.station ?? focus
    let yaw = by ?? (stirring ? stirYaw : stop.yaw)
    if (!walking && at && attention && !waveOnMove) yaw = bearing(pose, at)
    const speed = 3.2 * dt
    pose.yaw = arc(pose.yaw + max(-speed, min(speed, arc(yaw - pose.yaw))))
    const settled = still && !route.length && abs(arc(stop.yaw - pose.yaw)) < .08
    if (settled && hour === 'night' && pose.stop === 'quilt' && !attention && !engaged && !taken()) {
      tuckIn(reduced ? 1 : 0)
      return true
    }
    const withCat = settled && pose.stop === 'cat' && !attention && !engaged && !listening
    const look = !walking && focus && !withCat && !listening && (attention || nearby < 4)
    const turn = look ? arc(bearing(pose, focus) - pose.yaw) : 0
    const tilt = withCat ? .42 : look ?
      atan2(1.38 - (seated(focus) ? 1.08 : 1.65 - (focus.crouch || 0)), max(.4, distance(pose, focus))) : 0
    const ease = reduced ? 1 : min(1, 7 * dt)
    pose.walk += (Number(walking) - pose.walk) * ease
    pose.turn += (max(-.88, min(.88, turn)) - pose.turn) * ease
    pose.tilt += (max(-.35, min(.45, tilt)) - pose.tilt) * ease
    const act = attention?.act || (listening ? 'listen' : walking ? 'idle' : stirring ? 'spoon' : engaged ? 'watch' :
      withCat ? keepCompany(dt, visitors) : settled ? tasks[pose.stop] ?? 'idle' : 'idle')
    if (act !== 'stroke' && stroking < strokeSeconds) stroking = 0
    if (resting !== act) {
      resting = act
      pose.progress = 0
    }
    pose.progress = act === 'stroke' ? stroking / strokeSeconds :
      attention ? 1 - attention.remaining / attention.duration : (pose.progress + dt / 4) % 1
    pose.time += dt
    pose.act = act
    pose.cup = attention?.cup ?? true
    return true
  }

  const shared = grandmaSync({ pose, outing, guest, slot, simulate, perform, acknowledge, resume, reset, send, ask, friends, reduced })
  return {
    ...shared, target, wave,
    tasted(id) {
      if (!story() || !(s.watch?.day > 0) || !near(null)) return
      // A first sip together is the same toast as raising the glass by hand.
      if (id === glass && (bag.breakfast & 1) && !bag.visits?.tea && tea(s)) shared.use('tea')
    },
    use(act, id) {
      const first = target()
      if (!first) return false
      if (!id) return !first.id && act === first.what && shared.use(act)
      if (![first, ...first.more ?? []].some(o => o.what === act && o.id === id)) return false
      // The actual item must reach the hand before a guest sends a pose.
      // A pie stays there until the host's receipt, just like a held slice.
      hold(id, 'pocket', undefined, true)
      if (s.food !== id) return false
      showing = { id, until: elapsed + 1.8 }
      if (shared.use(act)) return true
      putBack()
      return false
    },
    step(dt) {
      elapsed += dt
      if (showing && (s.food !== showing.id || !shared.waiting() && elapsed >= showing.until)) putBack()
      const hadCap = pose.picked
      const active = shared.step(dt)
      const leg = outing?.way(pose.stop)
      pose.basket = !!leg
      pose.picked = !!leg?.picked
      const visible = leg ? s.mode === 'walk' && distance(s, pose) < 28 : !!inFlat()
      if (pose.picked && !hadCap) {
        if (guest()) gather(grandmaPick)
        if (visible && leg.gathering) {
          sound('pluck', pose, .4)
        }
      }
      const update = visible !== pose.visible
      pose.visible = visible
      if (visible && s.quarryPulse && pose.act === 'listen' && !repeat.has('pulse')) say('pulse')
      if (visible && pose.act !== lastAct) {
        if (pose.act === 'offer') sound(pose.cup ? 'clink' : 'rip', pose, .36)
        if (pose.act === 'mend') sound('rip', pose, .22)
        if (pose.act === 'point') sound('pickup', pose, .32)
      }
      lastAct = pose.act
      return update || visible && active
    },
  }
}
