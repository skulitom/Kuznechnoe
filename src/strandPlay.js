import { story } from './gameMode.js'
import { foldButton, foldInside, foldRoom, foldStep } from './foldRoomPlan.js'
import { rescueSites, reelBeside } from './strandRescue.js'
import { surveyPoint } from './surveyPlan.js'
import { bridgeEnds } from './wireCrossing.js'
import { openGround } from './outskirts.js'
import { reach, strandKind } from './strandTools.js'
import { practiceRings, rescueRings, strandSites, wireEnds } from './strandSites.js'

const { cos, sin, hypot, min, max } = Math
const button = { ...foldButton, act: 'fold' }
const outdoor = [...practiceRings, ...rescueRings, ...bridgeEnds, surveyPoint]
const targets = [...strandSites, button]
const operatedBy = { rescue: 'hook', latch: 'hook', anchor: 'hook', wire: 'wire', span: 'wire', survey: 'wire' }
const landing = site => site.land.y ?? (site.powered ? foldRoom.balcony : foldRoom.y)
const wire = { kind: 'wire', from: wireEnds[0], to: wireEnds[1], wire: true }
const span = { kind: 'wire', from: bridgeEnds[0], to: bridgeEnds[1], wire: true }
const arched = site => site?.act === 'wire' || site?.act === 'span' || site === surveyPoint
const between = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const clamp = u => max(0, min(1, u))

// The last sample still on this side of the edge. Even at a junction the
// line has to stay on open ground for its whole length.
export function traceStrand(from, to, blocked, arc = false) {
  const steps = Math.ceil(between(from, to) / .1)
  let last = from
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, x = from.x + t * (to.x - from.x), z = from.z + t * (to.z - from.z)
    const y = from.y + t * (to.y - from.y) + (arc ? 8 * t * (1 - t) : 0)
    if (!openGround(x, z)) return { to: last, edge: true }
    if (blocked(x, y, z)) return { to: last, wall: true }
    last = { x, y, z }
  }
  return { to }
}

export function strandPlay({ s, player, learned, eye, friends, sound, reduced, folded }) {
  let shot
  const feet = () => player.surface(s.x, s.z) + s.jump
  const start = () => ({ x: s.x, y: eye(), z: s.z })
  const free = () => story() && s.mode === 'walk' && !s.swimming && !s.ride && !s.seat && !player.climbing &&
    !s.hold && !s.offer && !s.onShoulders && !shot && !player.reeling && !(s.fling < Infinity)
  const close = () => hypot(s.x - foldRoom.x, s.z - foldRoom.z) < 67
  const byRing = p => (s.x - p.x) ** 2 + (s.z - p.z) ** 2 < 48 ** 2
  function sync() {
    s.strandPower = !!(s.strandWire || s.strandA && s.strandB)
    s.foldOpen = s.strandPower && !!s.strandLatch
  }
  function hand(site, d) {
    if (d > 2.5) return false
    if (site === surveyPoint) return d <= 2
    if (site === button) return s.foldOpen && foldInside(s.x, s.z) && feet() < foldRoom.balcony
    if (site.act === 'latch') return feet() >= foldRoom.balcony - .12 && d <= 2.4
    return site.act === 'a' || site.act === 'b'
  }
  function available(site) {
    switch (site.act) {
      case 'span': return !s.strandSpan
      case 'rescue':
      case 'survey': return true
      case 'a': return !s.strandA && !s.strandPower
      case 'b': return !s.strandB && !s.strandPower
      case 'wire': return !s.strandPower
      case 'latch': return !s.strandLatch
      case 'anchor':
        return (!site.powered || s.strandPower) &&
          (hypot(site.land.x - s.x, site.land.z - s.z) >= .8 || Math.abs(feet() - landing(site)) >= .4)
      case 'fold': return s.foldOpen
    }
  }
  function target() {
    if (!free()) return
    const yard = close(), kind = strandKind(s.food)
    const friendsInReach = kind === 'hook' && friends().awake?.length && rescueSites(s, player, friends().awake)
    if (!yard && !friendsInReach?.length && !outdoor.some(byRing)) return
    const fixed = yard ? targets : outdoor, from = start(), c = cos(s.pitch)
    let best, score = -1
    for (const site of friendsInReach?.length ? fixed.concat(friendsInReach) : fixed) {
      const { act, x, y, z } = site, d = between(from, site)
      if (!d || !available(site)) continue
      const touch = hand(site, d)
      if (!touch && (!kind || kind !== operatedBy[act] || d > reach[kind])) continue
      const dot = (-(x - s.x) * sin(s.yaw) * c - (y - from.y) * sin(s.pitch) - (z - s.z) * cos(s.yaw) * c) / d
      if (dot < (touch ? .76 : cos(.067 + min(.26, .42 / d))) || dot <= score) continue
      if (traceStrand(from, site, player.snowBlocked, !touch && arched(site)).to !== site) continue
      score = dot
      best = site
    }
    return best
  }
  function hit(site) {
    if (site.act === 'rescue') reelBeside(site, s, player, friends().awake ?? [])
    if (site.act === 'a') s.strandA = true
    if (site.act === 'b') s.strandB = true
    if (site === surveyPoint) s.surveyOn = !s.surveyOn
    if (site.act === 'span') s.strandSpan = true
    if (site.act === 'wire') s.strandWire = true
    if (site.act === 'latch') s.strandLatch = true
    if (site === button && s.foldOpen) {
      s.foldOn = !s.foldOn
      if (s.foldOn) folded?.()
    }
    if (site.act === 'anchor' && (!site.powered || s.strandPower))
      player.reelTo(site.land, landing(site))
    sync()
    if (site === button || site === surveyPoint) sound('upend', site)
    else if (arched(site) || site.act === 'anchor') sound('membrane', site, .65)
    else sound('clunk', site, .7)
    friends().moved(true)
  }
  function fire(expected) {
    if (!free()) return false
    const from = start(), kind = strandKind(s.food), site = target()
    if (expected && expected !== site && !(site?.act === 'rescue' && expected.act === 'rescue' && site.slot === expected.slot)) return false
    if (site && hand(site, between(from, site))) {
      hit(site)
      return true
    }
    if (!kind) return false
    const length = reach[kind], flat = length * cos(s.pitch)
    const miss = { x: s.x - flat * sin(s.yaw), y: from.y - length * sin(s.pitch), z: s.z - flat * cos(s.yaw) }
    const { to, edge } = site ? { to: site } : traceStrand(from, miss, player.snowBlocked)
    const duration = .16 + between(from, to) / 54
    shot = { kind, site, edge, to, age: 0, duration }
    s.cast = [to.x, to.y, to.z, 0, arched(site) ? -2 : -1]
    sound(kind === 'wire' ? 'unspool' : 'windIn', s)
    friends().moved(true)
    return true
  }
  function clear() {
    if (!shot) return
    shot = s.cast = null
    friends().moved(true)
  }
  function step(dt) {
    const power = s.strandPower, open = s.foldOpen, slide = s.foldSlide, bloom = s.foldBloom
    sync()
    const near = s.mode === 'walk' && close()
    if (near || slide || bloom) foldStep(s, dt, reduced, friends().others, feet())
    if (!shot) return power !== s.strandPower || open !== s.foldOpen || slide !== s.foldSlide || bloom !== s.foldBloom ||
      !reduced && s.mode === 'walk' && (near || !!strandKind(s.food) || outdoor.some(byRing))
    const { duration, site, edge, kind } = shot
    if (kind !== strandKind(s.food) || s.mode !== 'walk' || s.seat || player.climbing || between(start(), shot.to) > reach[kind] + 4) {
      clear()
      return true
    }
    const before = shot.age
    shot.age += dt
    const elapsed = shot.age - duration, hold = edge ? 1.2 : .24
    if (before < duration && elapsed >= 0) {
      if (site) {
        hit(site)
        learned?.(kind)
      }
      else if (edge) sound('membrane', shot.to)
      else sound('clunk', shot.to, .24)
    }
    if (player.reeling) shot.age = duration
    else if (elapsed > hold + duration * .65) clear()
    if (shot) {
      s.cast[3] = clamp(min(shot.age / duration, 1 - (shot.age - duration - hold) / (duration * .65)))
      if (edge && elapsed >= 0) s.cast[4] = clamp(elapsed / hold)
    }
    return true
  }
  return { step, target, fire, clear }
}

// Only the appearance of another person's cast travels with their pose.
// Shared contacts travel by the same route as doors and switches.
export function strandShots(s, others, camera, muzzle) {
  const shots = []
  if (s.mode !== 'walk') return shots
  if (s.strandPower && hypot(s.x - foldRoom.x, s.z - foldRoom.z) < 96) shots.push(wire)
  if (s.strandSpan && hypot(s.x - bridgeEnds[0].x, s.z - bridgeEnds[0].z) < 96) shots.push(span)
  function add(p, y) {
    const kind = strandKind(p.food)
    if (!kind || !p.cast) return
    const [x, top, z, progress, effect] = p.cast
    const forward = .48 * cos(p.pitch), side = .24
    const from = p === s && muzzle || { x: p.x + side * cos(p.yaw) - forward * sin(p.yaw), y: y - .18 - .48 * sin(p.pitch),
      z: p.z - side * sin(p.yaw) - forward * cos(p.yaw) }
    shots.push({ kind, from, to: { x, y: top, z }, progress, arc: effect === -2, edge: effect >= 0, edgeProgress: effect })
  }
  add(s, camera.y)
  for (const p of others) add(p, p.y + 1.68 - (p.crouch || 0))
  return shots
}
