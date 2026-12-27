// How the grass snakes behave. One lies still, tastes the air and watches
// whoever stops beside it. Come too fast and it slips away into the plants.
import { dayOf, dice, haunts, outOn, snakeLength, snakesOut } from './snakePlan.js'
import { eyeHeight } from './walk.js'
import { trackPace } from './walkerPace.js'
import { inRange } from './disturbance.js'

const { PI, sin, cos, min, max, hypot, atan2, floor, exp } = Math
const wrap = a => atan2(sin(a), cos(a))
const clamp = (v, a, b) => max(a, min(b, v))
const damp = (from, to, rate, dt) => to + (from - to) * exp(-rate * dt)

// The body follows exactly where the head has been, so its way is kept as one
// point for every centimetre.
const gap = .01, room = 1.1 * snakeLength
export const sight = 26, away = 30
// Metres at which someone frightens it. Crouch to come close.
const nerve = { crouching: .7, standing: 1.2, walking: 2.1, running: 4.4 }
const lying = { sway: 1.2, wave: .155 }, moving = { sway: .74, wave: .112 }
const crawl = .09, dash = .6
// How deep it goes into the roots, and how far it takes to get there.
const sunk = .07, slope = .09

export function grassSnakes({ ground, open = () => true, covers = () => [], today = () => Date.now() }) {
  let list = [], day, seen = 0
  const last = new Map()

  function lay(id) {
    const [x, z] = haunts[id], roll = dice(id * 7349 + day * 31)
    const c = { id, roll, coat: floor(roll() * 3), size: .93 + .14 * roll(), x, z }
    settle(c)
    return c
  }
  // Curls up around its spot.
  function settle(c) {
    const [hx, hz] = haunts[c.id], { roll } = c
    Object.assign(c, { mood: 'bask', start: 0, line: [], gone: 0, speed: 0, base: 2 * PI * roll(), phase: 2 * PI * roll(), ...lying,
      lift: 0, look: 0, tongue: 0, flick: 1 + 3 * roll(), rest: 14 + 26 * roll(), left: 0, burrow: Infinity, goal: null })
    const curl = (roll() < .5 ? -1 : 1) * (2.2 + 2.6 * roll())
    let pen = [0, 0]
    const raw = [pen]
    for (let i = 0; i < room / gap + 1; i++) {
      c.base += curl * gap / snakeLength
      pen = ahead(c, pen)
      raw.push(pen)
    }
    const mx = raw.reduce((sum, p) => sum + p[0], 0) / raw.length, mz = raw.reduce((sum, p) => sum + p[1], 0) / raw.length
    c.line = raw.map(p => at(hx + p[0] - mx, hz + p[1] - mz))
    c.gone = room
    head(c)
  }
  const at = (x, z) => [x, ground(x, z), z]
  // Snakes steer in even waves: the heading swings to either side of the way.
  function ahead(c, [x, z]) {
    c.phase += 2 * PI * gap / c.wave
    const a = c.base + c.sway * cos(c.phase)
    return [x + sin(a) * gap, z + cos(a) * gap]
  }
  function extend(c) {
    const [x, , z] = c.line.at(-1)
    if (c.goal) {
      const dx = c.goal[0] - x, dz = c.goal[1] - z
      c.base += clamp(wrap(atan2(dx, dz) - c.base), -13 * gap, 13 * gap)
      const along = c.start + (c.line.length - 1) * gap
      if (c.burrow === Infinity && (hypot(dx, dz) < .06 || along > c.limit)) c.burrow = along
    } else c.base += clamp(wrap(c.want - c.base), -9 * gap, 9 * gap)
    c.sway += (moving.sway - c.sway) * .09
    c.wave += (moving.wave - c.wave) * .09
    c.line.push(at(...ahead(c, [x, z])))
    // Forget the way once the tail has passed.
    const spare = floor((c.gone - room - c.start) / gap) - 2
    if (spare > 40) {
      c.line.splice(0, spare)
      c.start += spare * gap
    }
  }
  function head(c) {
    const p = point(c, 0)
    c.x = p[0]
    c.y = p[1]
    c.z = p[2]
  }
  // Where the body is, so many metres behind the tip of the nose.
  function point(c, back, out = [0, 0, 0]) {
    const along = c.gone - back, f = clamp((along - c.start) / gap, 0, c.line.length - 1), i = min(floor(f), c.line.length - 2)
    const a = c.line[i], b = c.line[i + 1], t = f - i
    for (let k = 0; k < 3; k++) out[k] = a[k] + (b[k] - a[k]) * t
    out[1] -= sunk * clamp((along - c.burrow) / slope, 0, 1)
    return out
  }
  function advance(c, dt) {
    c.gone += c.speed * dt
    while (c.start + (c.line.length - 1) * gap < c.gone + gap) extend(c)
    head(c)
  }

  // Away from everyone and into the nearest plants, over ground it can cross.
  function flee(c, people) {
    let fx = 0, fz = 0
    for (const p of people) {
      const d = max(.05, hypot(c.x - p.x, c.z - p.z))
      if (d > 9) continue
      fx += (c.x - p.x) / d ** 2
      fz += (c.z - p.z) / d ** 2
    }
    const off = atan2(fx, fz)
    const clear = (x, z) => {
      const d = hypot(x - c.x, z - c.z)
      let before = ground(c.x, c.z)
      for (let t = .25; t < d + .25; t += .25) {
        const f = min(1, t / d), u = c.x + (x - c.x) * f, v = c.z + (z - c.z) * f, y = ground(u, v)
        if (!open(u, v) || Math.abs(y - before) > .16) return false
        before = y
      }
      return true
    }
    const ways = [...covers(c.x, c.z)]
      .map(([x, z]) => ({ x, z, d: hypot(x - c.x, z - c.z) }))
      .filter(w => w.d > .9 && w.d < 5)
      .map(w => ({ ...w, score: 1.6 * cos(atan2(w.x - c.x, w.z - c.z) - off) - .22 * w.d }))
    for (let i = 0; i < 16; i++) {
      const a = off + i * PI / 8, d = 2.4
      ways.push({ x: c.x + sin(a) * d, z: c.z + cos(a) * d, d, score: 1.6 * cos(i * PI / 8) - 1.4 })
    }
    const way = ways.sort((a, b) => b.score - a.score).find(w => w.score > -1.6 && clear(w.x, w.z))
    c.mood = 'flee'
    const along = c.start + (c.line.length - 1) * gap
    // With nowhere to go it slips under the leaves right there.
    c.goal = way ? [way.x, way.z] : [c.x + sin(c.base) * .3, c.z + cos(c.base) * .3]
    c.limit = along + (way ? 2 * way.d + .4 : .3)
  }

  function live(c, people, dt) {
    let closest = Infinity, alarmed = false, watcher
    const body = [0, .5, 1].map(f => point(c, f * snakeLength))
    for (const p of people) {
      const d = min(...body.map(b => hypot(p.x - b[0], p.z - b[2], ((p.y ?? b[1]) - b[1]) / 2)))
      if (d < closest) [closest, watcher] = [d, p]
      const reach = p.pace > 5 ? nerve.running * p.stepReach : p.pace > .35 && p.crouch < .3 ? nerve.walking * p.stepReach
        : p.crouch > .3 ? nerve.crouching : nerve.standing
      if (d < reach) alarmed = true
    }
    if (c.mood === 'gone') {
      c.rest -= dt
      if (c.rest > 0 || closest < away) return false
      settle(c)
      return true
    }
    if (closest > sight) return false
    let changed = false
    if (c.mood !== 'flee' && alarmed) flee(c, people)
    const watching = c.mood !== 'flee' && closest < 5.5
    if (c.mood !== 'flee') {
      c.mood = watching ? 'watch' : c.left > 0 ? 'crawl' : 'bask'
      // Now and then an undisturbed one moves over a little.
      if (c.mood === 'bask' && (c.rest -= dt) <= 0) {
        const [hx, hz] = haunts[c.id], home = hypot(hx - c.x, hz - c.z) > .35
        c.want = home ? atan2(hx - c.x, hz - c.z) : c.base + (c.roll() - .5) * 2.4
        c.left = .2 + .3 * c.roll()
        c.rest = 18 + 30 * c.roll()
      }
    }
    const target = c.mood === 'flee' ? dash * (closest < 1 ? 1.25 : 1) : c.mood === 'crawl' ? min(crawl, .03 + c.left) : 0
    c.speed = damp(c.speed, target, c.mood === 'flee' ? 7 : 4, dt)
    if (c.speed < .002 && !target) c.speed = 0
    if (c.speed) {
      c.want ??= c.base
      advance(c, dt)
      if (c.left > 0) c.left = max(0, c.left - c.speed * dt)
      changed = true
    }
    if (c.gone - room > c.burrow + slope) {
      c.mood = 'gone'
      c.speed = 0
      c.rest = 110 + 130 * c.roll()
      return true
    }
    // Head up to see who it is.
    const lift = watching ? 1 : 0, nose = watcher && watching ? clamp(wrap(atan2(watcher.x - c.x, watcher.z - c.z) - facing(c)), -.9, .9) : 0
    const was = c.lift + c.look
    c.lift = damp(c.lift, lift, 2.6, dt)
    c.look = damp(c.look, nose, 3, dt)
    if (Math.abs(c.lift + c.look - was) > 1e-4) changed = true
    // Three quick licks of the air, more often with company.
    c.flick -= dt
    if (c.flick < -.55) c.flick = (watching ? .7 : 2.2) + (watching ? 1.6 : 4) * c.roll()
    const tongue = c.flick < 0 ? max(0, sin(-c.flick / .55 * PI)) : 0
    if (tongue !== c.tongue && closest < 8) changed = true
    c.tongue = tongue
    return changed
  }
  function facing(c) {
    const a = point(c, .06), b = point(c, 0)
    return atan2(b[0] - a[0], b[2] - a[2])
  }

  // Someone has to look right at it, not just walk by.
  function look(s, dt) {
    const eye = ground(s.x, s.z) + eyeHeight(s) + (s.jump ?? 0), zoom = 73 / (s.fov ?? 73)
    const hit = list.some(c => {
      if (c.mood === 'gone') return false
      const [x, y, z] = point(c, snakeLength / 2), dx = x - s.x, dy = y - eye, dz = z - s.z, d = hypot(dx, dy, dz)
      if (d > min(sight, 4.6 * zoom)) return false
      return (-dx * sin(s.yaw) * cos(s.pitch) - dy * sin(s.pitch) - dz * cos(s.yaw) * cos(s.pitch)) / d > cos(.38 / zoom)
    })
    seen = hit ? seen + dt : 0
  }

  function step(s, dt, others = []) {
    const now = dayOf(today())
    if (!snakesOut(s)) {
      const shown = list.length > 0
      list = []
      day = undefined
      seen = 0
      return shown
    }
    // A new day finds them elsewhere, but never while someone is watching.
    if (now !== day && !list.some(c => hypot(c.x - s.x, c.z - s.z) < away)) {
      day = now
      list = outOn(day).map(lay)
    }
    if (s.mode !== 'walk' || s.target) return false
    const near = list.filter(c => hypot(c.x - s.x, c.z - s.z) < away + 8)
    if (!near.length) {
      last.clear()
      seen = 0
      return false
    }
    const people = [{ id: 'me', x: s.x, z: s.z, y: ground(s.x, s.z), crouch: s.crouch ?? 0 },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, y: p.y, crouch: p.crouch ?? 0 }))]
    trackPace(people, last, dt, s)
    let changed = false
    for (const c of near) if (live(c, people, dt)) changed = true
    look(s, dt)
    return changed
  }
  return {
    step, point,
    disturb(event) {
      // Only a vibration close to the ground. A paper plane is too light.
      if (event.kind === 'paper') return
      for (const c of list) if (c.mood !== 'gone' && c.mood !== 'flee' && inRange(c, event, 6)) flee(c, [event])
    },
    get list() { return list },
    // Someone has had a good look at one.
    get noticed() { return seen > .7 },
    status(s) {
      const c = list.filter(c => c.mood !== 'gone').sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0]
      return { out: list.length, nearest: c && { haunt: c.id, x: c.x, z: c.z, distance: hypot(c.x - s.x, c.z - s.z), mood: c.mood } }
    },
  }
}
