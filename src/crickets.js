// Crickets and bush-crickets in the grass. By day the green ones rasp in the meadows, and from
// dusk through the summer night the brown ones chirp. Each sings from one spot, falls silent
// when somebody comes near and starts again once they stand still. Whoever nearly treads on
// one sees it leap to another leaf. Where they live is made up, but it comes from shared numbers
// and they sing by the clock, so friends hear the same one at the same moment.
import { hash } from './fallenSticks.js'
import { inRange } from './disturbance.js'

const { PI, atan2, cos, exp, floor, hypot, max, min, sin } = Math
// `cell` is a square of grass with one singer at most, and `reach` how far off one is heard, in metres.
export const cricketCell = 7, cricketReach = 30
// The length of the body in metres.
export const cricketSize = { cricket: .025, hopper: .036 }
const choir = {
  cricket: { many: .32, season: [.35, 1, .4, 0], hour: { morning: .1, daytime: 0, evening: 1, night: 1 }, sky: { clear: 1, overcast: .8, mist: .55 } },
  hopper: { many: .5, season: [0, 1, .6, 0], hour: { morning: .45, daytime: 1, evening: .25, night: 0 }, sky: { clear: 1, overcast: .45 } },
}
export const cricketKinds = Object.keys(choir)
// From 0, when none sing, to 1 on the best of days. Rain and snow silence them all.
export const singing = (kind, { season, timeOfDay, weather }) => (choir[kind].season[season] ?? 0) * (choir[kind].hour[timeOfDay] ?? 0) * (choir[kind].sky[weather] ?? 0)
// Seconds from one chirp to the next. The colder it is, the slower they get.
export function beat(kind, s, seed) {
  if (kind === 'hopper') return 2.1 + 1.5 * seed
  return (s.timeOfDay === 'evening' ? .4 : .52) * (s.season === 1 ? 1 : 1.45) * (.88 + .24 * seed)
}

export function singerIn(kind, i, j, s, place) {
  const salt = 901 + 20 * cricketKinds.indexOf(kind)
  if (hash(i, j, salt) > choir[kind].many * singing(kind, s)) return
  for (let go = 0; go < 4; go++) {
    const x = (i + hash(i * 5 + go, j, salt + 1)) * cricketCell, z = (j + hash(i * 5 + go, j, salt + 2)) * cricketCell
    if (!place(x, z)) continue
    const seed = hash(i, j, salt + 3), leaves = [[x, z]]
    // A few more leaves close by, to leap to.
    for (let n = 0; n < 3; n++) {
      const a = 2 * PI * (n / 3 + .25 * hash(i, j, salt + 4 + n) + seed), r = .8 + .8 * hash(i, j, salt + 8 + n), u = x + r * sin(a), v = z + r * cos(a)
      if (place(u, v)) leaves.push([u, v])
    }
    return { id: `${kind} ${i} ${j}`, kind, seed, n: (i * 73 + j * 31) % 9973, leaves: leaves.map(([x, z], n) => ({ x, z, yaw: 2 * PI * hash(i + n, j, salt + 12), size: .85 + .4 * hash(i, j + n, salt + 13) })) }
  }
}
// Whether it is in a bout of song at this moment.
export function inSong(c, clock) {
  const long = 11 + 9 * c.seed
  return hash(floor(clock / long + 7 * c.seed), c.n, 951) < .72
}

// Chirps are announced a moment ahead, so that their beat does not hang on the frame rate.
const airborne = .46, ahead = .12, heard = 3
// Halfway along the first leaf of the plant, in metres from its foot.
export const perch = { out: .056, up: .026 }
const seatOn = l => [l.x + perch.out * l.size * sin(l.yaw), l.y + perch.up * l.size, l.z + perch.out * l.size * cos(l.yaw)]
export function crickets({ ground, place }) {
  const known = new Map(), last = new Map()
  let list = [], here = '', mood = '', sounds = [], close = false

  function gather(s) {
    const weather = `${s.season} ${s.weather} ${s.timeOfDay}`, now = `${floor(s.x / 4)} ${floor(s.z / 4)}`
    if (now === here && weather === mood) return
    if (weather !== mood) { known.clear(); list = [] }
    here = now
    mood = weather
    const old = new Map(list.map(c => [c.id, c])), reach = cricketReach + 4
    list = []
    for (const kind of cricketKinds) {
      if (!singing(kind, s)) continue
      for (let i = floor((s.x - reach) / cricketCell); i <= (s.x + reach) / cricketCell; i++) for (let j = floor((s.z - reach) / cricketCell); j <= (s.z + reach) / cricketCell; j++) {
        const id = `${kind} ${i} ${j}`
        if (!known.has(id)) known.set(id, singerIn(kind, i, j, s, place) ?? null)
        const plan = known.get(id)
        if (!plan || hypot(plan.leaves[0].x - s.x, plan.leaves[0].z - s.z) > reach) continue
        const c = old.get(id) ?? { ...plan, on: 0, quiet: 0, rested: 0, leap: null, chirp: null, shake: 0, size: cricketSize[kind] * (.88 + .24 * plan.seed), pitch: 0 }
        if (!old.has(id)) {
          c.leaves = c.leaves.map(l => ({ ...l, y: ground(l.x, l.z) }))
          sit(c, 0)
        }
        list.push(c)
      }
    }
    if (known.size > 3000) known.clear()
  }
  function sit(c, n) {
    const l = c.leaves[n], [x, y, z] = seatOn(l)
    Object.assign(c, { on: n, x, y, z, yaw: l.yaw + (c.seed > .5 ? PI : 0) + .5 * (c.seed - .5), pitch: 0, leap: null })
  }
  // To the leaf that is farthest from whoever is coming.
  function leap(c, p) {
    let best = -1, most = .5
    c.leaves.forEach((l, n) => {
      const d = hypot(l.x - p.x, l.z - p.z)
      if (n !== c.on && d > most) { best = n; most = d }
    })
    if (best < 0) return
    const l = c.leaves[best]
    c.leap = { from: [c.x, c.y, c.z], to: best, t: 0, up: .3 + .2 * c.seed }
    c.yaw = atan2(l.x - c.x, l.z - c.z)
  }

  return {
    disturb(event) {
      // One patch goes quiet. Each singer comes back on its own beat.
      for (const c of list) if (inRange(c, event)) {
        c.quiet = max(c.quiet, (event.kind === 'blast' ? 6 : 2) + 4 * c.seed)
        c.shake = 0
        if (!c.leap && !c.rested && inRange(c, event, 1)) {
          leap(c, event)
          c.rested = 1.2
        }
      }
    },
    step(s, dt, others = [], clock = Date.now() / 1000) {
      sounds = []
      close = false
      if (s.mode !== 'walk' || s.target) {
        list = []
        here = ''
        return false
      }
      gather(s)
      if (!list.length) return false
      const people = [{ id: 'me', x: s.x, z: s.z, crouch: s.crouch ?? 0 }, ...others.map((p, i) => ({ id: p.slot ?? i, x: p.x, z: p.z, crouch: p.crouch ?? 0 }))]
      for (const p of people) {
        const was = last.get(p.id), gone = was ? hypot(p.x - was.x, p.z - was.z) : 0
        // Nobody walks so far in one step. They were set down somewhere else.
        const v = dt > 0 && gone < 1 + 12 * dt ? gone / dt : 0
        p.pace = was ? v + (was.pace - v) * exp(-6 * dt) : 0
      }
      last.clear()
      for (const p of people) last.set(p.id, p)

      const loud = []
      let moving = false
      for (const c of list) {
        c.quiet = max(0, c.quiet - dt)
        c.rested = max(0, c.rested - dt)
        c.shake = max(0, c.shake - dt)
        if (c.leap) {
          const [a, b, e] = seatOn(c.leaves[c.leap.to]), u = min(1, (c.leap.t += dt) / airborne), [x, y, z] = c.leap.from
          Object.assign(c, { x: x + (a - x) * u, y: y + (b - y) * u + 4 * c.leap.up * u * (1 - u), z: z + (e - z) * u, pitch: .9 * (1 - 2 * u) })
          if (u === 1) sit(c, c.leap.to)
        }
        for (const p of people) {
          const d = hypot(p.x - c.x, p.z - c.z), low = p.crouch > .3 ? .5 : 1
          if (p.pace > .4 && d < (p.pace > 3.1 ? 6 : 3.3) * low) c.quiet = max(c.quiet, 3.5 + 4 * c.seed)
          if (!c.leap && !c.rested && d < (p.pace > .35 ? 1.7 * low : .28)) {
            leap(c, p)
            c.quiet = 7 + 5 * c.seed
            c.rested = 1.2
          }
        }
        const d = c.d = hypot(c.x - s.x, c.z - s.z)
        close ||= !!c.leap && d < 8
        moving ||= c.leap ? d < 14 : c.shake > 0 && d < 5
        // Every chirp has its number, and the clock says when it comes.
        const every = beat(c.kind, s, c.seed), chirp = floor((clock + ahead) / every + c.seed)
        c.sings = !c.quiet && !c.leap && inSong(c, clock)
        if (chirp === c.chirp) continue
        const first = c.chirp === null
        c.chirp = chirp
        if (first || !c.sings || hash(chirp % 99991, c.n, 961) < .05) continue
        c.shake = c.kind === 'hopper' ? .8 : .25
        if (d < cricketReach) loud.push({ c, kind: c.kind, x: c.x, z: c.z, take: floor(3 * hash(chirp % 99991, c.n, 962)), pitch: .93 + .14 * c.seed, delay: max(0, (chirp - c.seed) * every - clock) })
      }
      // One can only tell the nearest few apart. The rest are in the hum of the meadow.
      for (const kind of loud.length ? cricketKinds : []) {
        const near = list.filter(c => c.kind === kind && c.sings).sort((a, b) => a.d - b.d).slice(0, heard)
        for (const { c, ...voice } of loud) if (near.includes(c)) sounds.push(voice)
      }
      return moving
    },
    get list() { return list },
    get sounds() { return sounds },
    get close() { return close },
    status(s) {
      let nearest = null
      for (const c of list) {
        const d = hypot(c.x - s.x, c.z - s.z)
        if (!(nearest?.d <= d)) nearest = { d: +d.toFixed(2), kind: c.kind, sings: !!c.sings, leaps: !!c.leap, x: +c.x.toFixed(2), y: +c.y.toFixed(3), z: +c.z.toFixed(2) }
      }
      return { count: list.length, singing: list.filter(c => c.sings).length, nearest }
    },
  }
}
