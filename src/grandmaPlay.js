import { isDevice } from './foodPlan.js'
import { flatStep } from './flatPlan.js'
import { story } from './gameMode.js'
import { grandmaBlocked, grandmaPath, grandmaPrevious, grandmaSees, grandmaStops as stops } from './grandmaPaths.js'
import { grandmaSync } from './grandmaSync.js'
import { powered } from './powerCut.js'
import { flatRoom } from './stairPlan.js'
import { glass, hot } from './teaPlan.js'

const { abs, atan2, cos, hypot, min, max, sin, PI } = Math
const arc = a => atan2(sin(a), cos(a))
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z)
const bearing = (a, b) => atan2(b.x - a.x, b.z - a.z)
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
  night: ['bedroom', 'window', 'sofa', 'lounge', 'cat'],
}
const tasks = {
  bedroom: 'watch', cactus: 'watch', window: 'watch', cat: 'watch',
  lounge: 'knit', desk: 'mend', sofa: 'knit', hall: 'idle',
  cupboard: 'listen', kettle: 'listen', kitchen: 'stir', table: 'offer',
}
const responses = { greet: 'wave', show: 'point', tea: 'offer', help: 'offer', sew: 'mend', farm: 'farm' }

// The walker in the bed still has to be able to get up with a single press.
export function grandmaPlay({ s, bag, aid, eye, sound, read, changed, farm, screen, friends = () => [], guest = () => false, slot = () => 0, reduced, send, ask }) {
  const pose = s.grandma = {}
  let route, previous, dwell, next, interruption, attention, greeting, nearby, resting, listening
  const helpers = new Map()
  let nextCheck, tapping, tap, away, needed
  let hour, rain, power, boiling, cooking, pulse, waiting, watched, clock, lastAct
  const inFlat = () => s.mode === 'walk' && s.stairStep === flatStep && flatRoom(s.x, s.z)
  const here = p => p ? !p.hid && !p.lying && p.busy !== 'away' && floor(p) : inFlat() && !s.hid && !s.seat?.lying
  const atHome = () => inFlat() || friends().some(p => p.busy !== 'away' && floor(p))
  function resume() {
    helpers.clear()
    tapping = tap = away = 0
    nextCheck = 5.5
    needed = false
    route = []
    previous = grandmaPrevious(pose)
    dwell = 8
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
    const { x, y, z, yaw } = stops.bedroom
    Object.assign(pose, { x, y, z, yaw, stop: 'bedroom', turn: 0, tilt: 0, walk: 0,
      stride: 0, time: 0, act: 'watch', progress: 0, cup: true })
    resume()
  }
  reset()

  function near(p) {
    return here(p) && distance(pose, p || s) < 2.4 && grandmaSees(pose, p || s)
  }
  function respond(act, who, duration, station, cup = true) {
    Object.assign(pose, { act, cup, progress: 0 })
    attention = { act, who, duration, remaining: duration, station, cup }
  }
  function wave(visitor) {
    const p = visitor ?? s
    if (!story() || guest() || !here(visitor) || distance(pose, p) >= 3.8 || !grandmaSees(pose, p) || attention || listening) return
    respond(s.timeOfDay === 'night' ? 'shush' : 'wave', null, 1.9, p)
    greeting = 22
  }
  function perform(act, visitor, by) {
    if (!story() || !Object.hasOwn(responses, act) || !near(visitor)) return false
    const p = visitor || s
    if (act === 'tea' && !tea(p) || act === 'show' && !device(p) ||
        act === 'sew' && !s.foldOn && !s.surveyOn) return false
    if (act === 'farm') {
      if (!farm || visitor?.seatYaw != null) return false
      // Allow time for the visitor's open screen to appear in their next pose.
      helpers.set(by, 3)
      tapping = 0
      return true
    }
    if (act !== 'help' && attention?.who != null && attention.duration - attention.remaining < .65) return false
    respond(act === 'greet' && s.timeOfDay === 'night' ? 'shush' : responses[act], by,
      act === 'sew' ? 3.7 : act === 'greet' ? 2 : 2.8, p, act !== 'help')
    return true
  }
  function acknowledge(act) {
    if (act === 'farm') {
      if (near(null)) screen.open()
      return
    }
    if (act === 'help' && !aid.receive()) return
    const before = bag.kerchief
    const cloth = bag.stitch(act)
    const pocket = cloth?.pocket && !before?.pocket
    if (pocket) aid.enlarge()
    changed(act, pocket)
  }
  function target() {
    if (!story() || s.binoculars || s.jump || s.wave || !near(null)) return
    // Only the first toast can take the place of standing up at the table.
    if (s.seat && (!atTable(s) || bag.kerchief?.tea)) return
    const d = distance(pose, s)
    if (d <= .3) return
    const across = abs(arc(bearing(pose, s) - s.yaw))
    const up = eye() - level
    const cloth = bag.kerchief
    const pocket = farm && cloth && !s.seat
    const height = up - d * Math.tan(s.pitch)
    const phone = pocket && height < (pose.act === 'farm' ? 1.41 : .88)
    const pitch = max(0, atan2(up - 1.54, d) - s.pitch, s.pitch - atan2(up - (pocket ? .62 : .83), d))
    const off = hypot(max(0, across - atan2(.21, d)), pitch)
    if (off > .16 || across > 1) return
    const act = aid.status().bleeding ? 'help'
      : tea(s) && !cloth?.tea ? 'tea'
      : device(s) && !cloth?.mark ? 'show'
      : (s.foldOn || s.surveyOn) && !cloth?.inside ? 'sew'
      : tea(s) ? 'tea' : !cloth ? 'greet' : phone ? 'farm' : 'read'
    return { kind: 'grandma', what: act, off, at: { x: pose.x, y: level + (act === 'farm' && pose.act !== 'farm' ? .78 : 1.22), z: pose.z } }
  }
  // Leave the aisle to someone carrying a hot pot. Always reach the next
  // corner before changing rooms, even if the destination changes on the way.
  function choose(visitors) {
    const list = routines[hour] ?? routines.daytime
    const busy = visitors.some(p => !seated(p) && flatRoom(p.x, p.z) === 'kitchen')
    if (busy && stops[interruption]?.room === 'kitchen') interruption = 'cupboard'
    for (let i = 0; i <= list.length; i++) {
      const name = interruption || list[next++ % list.length]
      interruption = undefined
      if (busy && stops[name].room === 'kitchen' || visitors.some(p => distance(stops[name], p) < .62)) continue
      if (name === pose.stop) break
      const path = grandmaPath(pose.stop, name, s.fort?.list)
      if (!path.length) continue
      route = path
      return
    }
    dwell = 4
  }
  function observe(dt, visitors) {
    const ready = !!s.tea && hot(s.tea)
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
    if (interruption) {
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
  function move(dt, visitors) {
    let goal = stops[pose.stop], d = distance(pose, goal)
    if (d < .001) {
      if ((dwell -= dt) > 0) return
      if (!route.length) choose(visitors)
      if (!route.length) return
      previous = pose.stop
      goal = route.shift()
      pose.stop = goal.name
      d = distance(pose, goal)
    }
    const by = bearing(pose, goal), step = min(d, .86 * dt)
    const x = pose.x + step * sin(by), z = pose.z + step * cos(by)
    if (grandmaBlocked(x, z, s.fort?.list) || visitors.some(p =>
      distance(p, { x, z }) < .58 && distance(p, pose) > distance(p, { x, z }))) {
      if (previous && distance(pose, stops[previous]) > .001) {
        pose.stop = previous
        previous = goal.name
      } else if (previous) pose.stop = previous
      route = []
      dwell = 3
      return
    }
    pose.x = x
    pose.z = z
    pose.stride = (pose.stride + step * 2 * PI / .91) % (2 * PI)
    if (d <= step + .001 && !route.length) dwell = goal.room === 'kitchen' ? 9 : 14
    return by
  }

  // Check between jobs, sometimes even before anything has grown. A visitor
  // holding the phone gets first pick, including in another player's flat.
  function checking(dt, visitors) {
    if (!farm) return false
    for (const [by, remaining] of helpers) {
      const me = by === slot(), visitor = me ? null : visitors.find(p => p.slot === by)
      if ((!me && !visitor) || !near(visitor)) helpers.delete(by)
      else if (me ? screen.active() : visitor.busy === 'phone') helpers.set(by, .6)
      else if (remaining > dt) helpers.set(by, remaining - dt)
      else helpers.delete(by)
    }
    if (helpers.size) {
      nextCheck = 14
      return true
    }
    const ready = farm.ready()
    if (ready && !needed) nextCheck = min(nextCheck, 5.5)
    needed = ready
    nextCheck -= dt
    if (attention || interruption || listening) {
      if (tapping) nextCheck = 6
      tapping = 0
      return false
    }
    if (nextCheck <= 0 && !route.length && dwell > 0 && distance(pose, stops[pose.stop]) < .01) {
      tapping = ready ? 8 : 3.6
      tap = 2.6
      nextCheck = tapping + (hour === 'night' ? 12 : ready ? 16 : 24)
    }
    if (tapping <= 0) return false
    tapping -= dt
    if ((tap -= dt) <= 0) {
      farm.tend()
      tap = 3.2
    }
    return true
  }

  function simulate(dt) {
    if (!story()) return false
    if (!atHome()) {
      if (farm && s.mode === 'walk' && (away += dt) >= 30) {
        away = 0
        farm.tend()
      }
      return false
    }
    away = 0
    const visitors = friends().filter(here)
    if (here(null)) visitors.unshift(s)
    observe(dt, visitors)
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
    if (!watched) nearby = 0
    else {
      if (nearby === 0 && greeting <= 0 && !attention && !listening) {
        respond(hour === 'night' ? 'shush' : 'wave', null, 1.9, watched)
        greeting = 22
      }
      nearby += dt
    }
    const who = attention?.who
    const focus = who == null ? watched : who === slot() ? s : visitors.find(p => p.slot === who)
    const engaged = watched && !(atTable(watched) && route.length) && distance(pose, watched) < 2.45 && nearby < (tea(watched) || device(watched) ? 10 : 4)
    const stop = stops[pose.stop]
    const gaming = checking(dt, visitors)
    const by = !gaming && !attention && !engaged && !listening ? move(dt, visitors) : undefined
    const walking = by !== undefined
    const still = !walking && distance(pose, stop) < .02
    const at = who != null ? focus : attention?.station ?? focus
    let yaw = gaming ? pose.yaw : by ?? stop.yaw
    if (at && (attention || engaged)) yaw = bearing(pose, at)
    const speed = 3.2 * dt
    pose.yaw = arc(pose.yaw + max(-speed, min(speed, arc(yaw - pose.yaw))))
    const look = !gaming && focus && !listening && (attention || nearby < 6)
    const turn = look ? arc(bearing(pose, focus) - pose.yaw) : 0
    const tilt = look ? atan2(1.38 - (seated(focus) ? 1.08 : 1.65 - (focus.crouch || 0)), max(.4, distance(pose, focus))) : 0
    const ease = reduced ? 1 : min(1, 7 * dt)
    pose.walk += (Number(walking) - pose.walk) * ease
    pose.turn += (max(-.88, min(.88, turn)) - pose.turn) * ease
    pose.tilt += (max(-.35, min(.45, tilt)) - pose.tilt) * ease
    const act = attention?.act || (listening ? 'listen' : gaming ? 'farm' : walking ? 'idle' : engaged ? 'watch' :
      still && !route.length && abs(arc(stop.yaw - pose.yaw)) < .08 ? tasks[pose.stop] ?? 'idle' : 'idle')
    if (resting !== act) {
      resting = act
      pose.progress = 0
    }
    pose.progress = attention ? 1 - attention.remaining / attention.duration : (pose.progress + dt / 4) % 1
    pose.time += dt
    pose.act = act
    pose.cup = attention?.cup ?? true
    return true
  }

  const shared = grandmaSync({ pose, guest, slot, simulate, perform, acknowledge, resume, reset, send, ask, friends, reduced })
  return {
    ...shared, target, wave,
    use(act) {
      if (act !== target()?.what) return false
      if (act === 'read') return read()
      return shared.use(act)
    },
    step(dt) {
      farm?.step(dt)
      const active = shared.step(dt)
      if (screen?.active() && !near(null)) screen.close()
      const visible = !!inFlat()
      const update = visible !== pose.visible
      pose.visible = visible
      if (visible && pose.act !== lastAct) {
        if (pose.act === 'farm' && !screen?.active()) sound('buzz', pose, .45)
        if (pose.act === 'offer') sound(pose.cup ? 'clink' : 'rip', pose, .36)
        if (pose.act === 'mend') sound('rip', pose, .22)
        if (pose.act === 'point') sound('pickup', pose, .32)
      }
      lastAct = pose.act
      return update || visible && active
    },
  }
}
