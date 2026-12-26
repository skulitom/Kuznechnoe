import { fishingDay, park } from './anglerPath.js'
import { courtyard, playtime } from './courtyardPass.js'
import { raining } from './conditions.js'

// A round runs on walking time. Each household has a short time for
// going out, and spends the rest of the round behind its own door.
const round = 360, school = 135, fishing = 205, sweeping = 315
export const yard = { x: 981, z: 1093.25 }
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 < r * r

// Start a direct walk in time to see the local outing. Walking back and
// forth, looking at the map or changing the weather never restarts it.
function first(s) {
  if (near(s, courtyard, 48)) return school
  if (near(s, park, 154)) return fishing
  if (near(s, yard, 58)) return sweeping
  return 0
}

// Positions of the stair doors. Only the sound travels outside. Each
// row gives the start of a task, what happens, and an optional sound.
const flats = {
  vera: { site: [1210.7, 87.5], tasks: [
    [0, 'breakfast'], [135, 'putting groceries away', 'steps'], [207, 'tea', 'murmur'], [284, 'sewing'],
  ] },
  tamara: { site: [1171.8, 72.6], tasks: [
    [0, 'making tea'], [96, 'unpacking', 'steps'], [152, 'cooking'], [252, 'family meal', 'murmur'],
  ] },
  pavel: { site: [1157.2, 66.9], tasks: [
    [0, 'reading'], [118, 'crossword'], [220, 'television', 'tv'], [303, 'washing up', 'steps'],
  ] },
  children: { site: [1047.7, -345.9], tasks: [
    [0, 'drawing'], [117, 'finding the ball', 'steps'], [205, 'snack', 'murmur'], [276, 'reading'],
  ] },
  kolya: { site: [889.7, -32.8], tasks: [
    [0, 'reading'], [87, 'mending tackle'], [180, 'packing', 'steps'], [310, 'tea', 'murmur'],
  ] },
  keeper: { site: [964.1, 1102.1], tasks: [
    [0, 'tea'], [112, 'reading'], [242, 'television', 'tv'], [306, 'getting ready', 'steps'], [341, 'washing up'],
  ] },
}
const names = Object.keys(flats)

export function residentDay(day) {
  const activities = {}, home = new Set()
  let clock, hour, tick, season, weather, start, end
  const plan = { activities, elapsed: 0, remaining: 0, outing: null }

  function outdoors(s, t) {
    start = end = 0
    if (hour === 'night' || weather === 'thunderstorm') return
    if (t < school) {
      end = hour === 'morning' ? 130 : 94
      if (t < end) return 'shop'
    } else if (t < fishing) {
      start = school
      end = school + (season === 3 ? 56 : 64)
      if (t < end && playtime(s, day)) return 'school'
    } else if (t < sweeping) {
      start = fishing
      end = fishing + 96
      if (t < end && fishingDay(s, day)) return 'fishing'
    } else {
      start = sweeping
      end = sweeping + 26
      if (t < end && season !== 3 && !raining(weather) && weather !== 'snow') return 'yard'
    }
  }
  function task(s, name, t) {
    if (hour === 'night') return 'asleep'
    const out = plan.outing
    if (name === 'children') {
      if (out === 'school') return 'catch'
      if (s.season !== 1 && day !== 0 && day !== 6 && hour === 'daytime') return 'class'
      if (hour === 'evening' && t < 117) return 'homework'
      if (raining(weather) && t >= 117 && t < 205) return 'drawing'
    } else if (name === 'kolya') {
      if (out === 'fishing') return 'fishing'
      if (!fishingDay(s, day) && t >= 180 && t < 310) return 'mending tackle'
    } else if (name === 'keeper') {
      if (out === 'yard') return 'sweeping'
      if (t >= 306 && t < 341 && (season === 3 || raining(weather) || weather === 'snow')) return 'reading'
    } else if (out === 'shop' && (name === 'vera') === (hour === 'morning') && !home.has(name)) {
      return 'errand'
    } else if (name === 'vera') {
      if (hour !== 'morning' && t < 207) return 'sewing'
      if (home.has(name) && t < 135) return 'washing hands'
    } else if (name === 'tamara') {
      if (hour === 'morning' && t < 152) return 'making tea'
      if (home.has(name) && t < 96) return 'washing hands'
    }
    const tasks = flats[name].tasks
    for (let i = tasks.length - 1; i >= 0; i--) if (t >= tasks[i][0]) return tasks[i][1]
  }
  function step(s, dt, ambience) {
    if (s.mode !== 'walk') return
    const restart = hour !== s.timeOfDay
    if (restart) {
      hour = s.timeOfDay
      clock = first(s)
    }
    const t = clock
    clock = (clock + dt) % round
    const second = Math.floor(t)
    // No timers, models, collision queries or per-frame jobs per flat.
    if (restart || tick !== second || season !== s.season || weather !== s.weather) {
      if (restart || second < tick) home.clear()
      tick = second
      season = s.season
      weather = s.weather
      plan.outing = outdoors(s, t)
      for (const name of names) {
        const next = task(s, name, t)
        if (activities[name] === next) continue
        activities[name] = next
        if (restart || !ambience?.household) continue
        const { site, tasks } = flats[name]
        if ((s.x - site[0]) ** 2 + (s.z - site[1]) ** 2 > 25 ** 2) continue
        const cue = tasks.find(([at, id]) => at === second && id === next)?.[2]
        if (cue) ambience.household({ kind: cue, site, take: second % 3, rate: 1 })
      }
    }
    plan.elapsed = plan.outing ? t - start : 0
    plan.remaining = plan.outing ? end - t : 0
    return plan.outing
  }
  function arrive(p, s, ambience) {
    home.add(p.id)
    activities[p.id] = task(s, p.id, tick)
    if (near(s, p, 25)) ambience?.household?.({ kind: 'door', site: flats[p.id].site, take: 1, rate: 1 })
  }
  return Object.assign(plan, { step, arrive })
}
