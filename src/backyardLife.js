// The wild animals together with the hens and the dogs of the yards, as one list to draw,
// to hear and to feed.
import { startle, wildlife } from './animals.js'
import { kennels } from './watchdogs.js'
import { flock } from './hens.js'
import { henYards } from './backyardPlan.js'

const { exp, hypot } = Math

export function livestock(land, { yards = true } = {}) {
  let drawn
  const wild = wildlife(land), none = []
  if (!yards) return Object.assign(wild, { friendly: () => false, pet: () => false, whistle() {}, scraps: none, voices: none, cleared: none })
  // The trodden earth of the yards is drawn a little above the soil, and small feet would vanish in it.
  const stand = (x, z, kind = 'chain') => {
    const y = land.ground(x, z), base = drawn?.(x, y, z) ?? y
    if (!wild.snowFloor || (kind === 'hen' || kind === 'scrap') && henYards.some(yard => yard.coop.contains(x, z))) return base
    return Math.max(base, wild.snowFloor(x, z, kind, y))
  }
  const hens = flock({ ...land, ground: (x, z) => stand(x, z, 'hen') })
  const dogs = kennels({ ...land, stand: (x, z) => stand(x, z, 'dog') }), last = new Map()
  let list = none, voices = none
  // Who is about, how fast they go, how long they have stood still, and what they have just given away.
  function company(s, others, dt) {
    const people = [{ id: 'me', x: s.x, z: s.z, yaw: s.yaw, crouch: s.crouch ?? 0, food: s.food },
      ...others.map(p => ({ id: p.slot, x: p.x, z: p.z, y: p.y, yaw: p.yaw ?? 0, crouch: p.crouch ?? 0, food: p.food, left: p.left, eating: p.eating }))]
    for (const p of people) {
      const old = last.get(p.id), moved = old ? hypot(p.x - old.x, p.z - old.z) : 0
      p.y = p.id === 'me' ? 0 : wild.snowFloor && Number.isFinite(p.y) ? p.y : level(p.x, p.z)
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
      const winter = !!wild.snowFloor
      const about = wild.step(s, dt, others, clock)
      voices = none
      list = wild.list
      if (s.mode !== 'walk' || s.target) return about
      const people = company(s, others, dt), lying = drops?.size ? [...drops].map(([id, q]) => ({ ...q, id })).filter(q => q.k && q.b === undefined && !q.g) : none
      const a = hens.step(s, dt, people, clock, lying), b = dogs.step(s, dt, people, lying, cats)
      // Keep the arc of a thrown crumb. Once down it stays on the crust
      // through fresh snowfall, and returns to the yard at the thaw.
      if (winter || wild.snowFloor) for (const c of hens.scraps) {
        c.to[1] = stand(c.to[0], c.to[2], 'scrap') + .012
        if (c.fall <= 0) c.y = c.to[1]
      }
      if (a || b) list = [...wild.list, ...hens.list, ...dogs.list]
      voices = [...hens.sounds, ...dogs.sounds, ...hens.calls, ...dogs.calls]
      return about || a || b
    },
    disturb: event => startle(list, event),
    whistle: dogs.whistle,
    action: (s, accepts) => wild.action(s, accepts) ?? dogs.action(s, accepts) ?? hens.action(s, accepts),
    feed(s, food, expected) {
      const before = hens.scraps.length
      const fed = wild.feed(s, food, expected) ?? dogs.feed(s, food, expected) ?? hens.feed(s, food, expected)
      // The hand follows the walker's boots, the crumbs land on top.
      if (wild.snowFloor && hens.scraps.length > before) {
        const hand = level(s.x, s.z) + (s.snowLift || 0) + 1.1
        for (let i = before; i < hens.scraps.length; i++) hens.scraps[i].from[1] = hens.scraps[i].y = hand
      }
      return fed
    },
    pet: c => dogs.pet(c),
    canPet: c => c.kind === 'dog' && dogs.canPet(c),
    friendly: c => c.kind === 'dog' && dogs.friendly(c),
    get list() { return list },
    get voices() { return voices },
    get scraps() { return hens.scraps },
    // Food on the ground that a dog has just eaten.
    get cleared() { return dogs.cleared },
    ground: land.ground, stand,
    get snowFloor() { return wild.snowFloor },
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
