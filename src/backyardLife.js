// The wild animals together with the hens and the dogs of the yards, as one list to draw,
// to hear and to feed.
import { startle, wildlife } from './animals.js'
import { kennels } from './watchdogs.js'
import { flock } from './hens.js'

const { exp, hypot } = Math

export function livestock(land, { yards = true } = {}) {
  let drawn
  // The trodden earth of the yards is drawn a little above the soil, and small feet would vanish in it.
  const stand = (x, z) => {
    const y = land.ground(x, z)
    return drawn?.(x, y, z) ?? y
  }
  const wild = wildlife(land), hens = yards && flock({ ...land, ground: stand }), dogs = yards && kennels({ ...land, stand }), last = new Map(), none = []
  if (!yards) return Object.assign(wild, { friendly: () => false, pet: () => false, whistle() {}, scraps: none, voices: none, cleared: none })
  let list = none, voices = none
  // Who is about, how fast they go, how long they have stood still, and what they have just given away.
  function company(s, others, dt) {
    const people = [{ id: 'me', x: s.x, z: s.z, yaw: s.yaw, crouch: s.crouch ?? 0, food: s.food },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, yaw: p.yaw ?? 0, crouch: p.crouch ?? 0, food: p.food, left: p.left, eating: p.eating }))]
    for (const p of people) {
      const old = last.get(p.id), moved = old ? hypot(p.x - old.x, p.z - old.z) : 0
      p.y = p.id === 'me' ? 0 : level(p.x, p.z)
      p.pace = old && dt > 0 && moved < 3 ? moved / dt + (old.pace - moved / dt) * exp(-6 * dt) : 0
      p.still = p.pace < .3 ? (old?.still ?? 0) + dt : 0
      // A portion that is gone and was not eaten went to somebody.
      if (p.id !== 'me' && old?.food && !p.eating && !old.eating && (p.food === old.food && p.left < old.left || !p.food && old.left === 1)) p.gave = old.food
    }
    last.clear()
    for (const p of people) last.set(p.id, p)
    return people
  }
  let level = land.ground
  return {
    step(s, dt, others = [], clock = Date.now() / 1000, drops, cats) {
      const about = wild.step(s, dt, others, clock)
      voices = none
      list = wild.list
      if (s.mode !== 'walk' || s.target) return about
      const people = company(s, others, dt), lying = drops?.size ? [...drops].map(([id, q]) => ({ ...q, id })).filter(q => q.k && q.b === undefined && !q.g) : none
      const a = hens.step(s, dt, people, clock, lying), b = dogs.step(s, dt, people, lying, cats)
      if (a || b) list = [...wild.list, ...hens.list, ...dogs.list]
      voices = [...hens.sounds, ...dogs.sounds, ...hens.calls, ...dogs.calls]
      return about || a || b
    },
    disturb: event => startle(list, event),
    whistle: dogs.whistle,
    action: s => wild.action(s) ?? dogs.action(s) ?? hens.action(s),
    feed: s => wild.feed(s) ?? dogs.feed(s) ?? hens.feed(s),
    pet: c => dogs.pet(c),
    friendly: c => c.kind === 'dog' && dogs.friendly(c),
    get list() { return list },
    get voices() { return voices },
    get scraps() { return hens.scraps },
    // Food on the ground that a dog has just eaten.
    get cleared() { return dogs.cleared },
    ground: land.ground, stand,
    get herder() { return wild.herder },
    get held() { return wild.held },
    get sounds() { return wild.sounds },
    get close() { return wild.close || hens.close || dogs.close },
    blocks: (x, z) => wild.blocks(x, z) || dogs.blocks(x, z),
    status(s) {
      const told = wild.status(s)
      for (const c of [...hens.list, ...dogs.list]) {
        const d = hypot(c.x - s.x, c.z - s.z)
        told.kinds[c.kind] = (told.kinds[c.kind] ?? 0) + 1
        if (!(told.nearest[c.kind]?.d <= d)) told.nearest[c.kind] = { d: +d.toFixed(2), id: c.id, mode: c.mode, x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2) }
      }
      told.offer ??= (dogs.action(s) ?? hens.action(s))?.kind ?? null
      return told
    },
    explore(ways) {
      level = ways.level
      drawn = ways.drawn
      wild.explore(ways)
      hens.explore(ways)
      dogs.explore(ways)
    },
  }
}
