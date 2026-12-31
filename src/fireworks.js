import { bounds, edgeNormal, openGround } from './outskirts.js'
import { story } from './gameMode.js'
import { partySize } from './partyPlayers.js'
import { canPickUp } from './tossPlan.js'
import { clearLine } from './clearLine.js'
import { club, clubPoint } from './plazas.js'
import { apart, freshSeed, isRareKind, paletteOf, styleOf } from './burstPlan.js'
import { isRare, rareNumber } from './rarePlan.js'

export const ascent = 1.55, lifetime = ascent + 2.85
const interval = .6
export const fuseTime = 2
export const maxShells = partySize * Math.ceil((fuseTime + lifetime) / interval)
// A row of a dozen still fits in one network message.
export const maxPlanted = 12

export function readDrop(raw) {
  let p
  try { p = JSON.parse(raw) } catch { return }
  if (!p) return
  const { x, y, z } = p
  if ([x, y, z].every(Number.isFinite) && x >= bounds.west && x <= bounds.east &&
      z >= bounds.north && z <= bounds.south && y >= -50 && y <= 300) return { x, y, z }
}

// The rockets someone has left standing, as sent to friends.
// A rare one has its number after its place.
export const writePlanted = points => JSON.stringify(points.map(({ x, y, z, rare }) =>
  [...[x, y, z].map(n => Math.round(n * 1000) / 1000), ...(rare ? [rare] : [])]))
export function readPlanted(text) {
  let list
  try { list = JSON.parse(text) } catch { return }
  if (!Array.isArray(list) || list.length > maxPlanted) return
  const points = list.map(p => {
    const at = Array.isArray(p) && readDrop(JSON.stringify({ x: p[0], y: p[1], z: p[2] }))
    return at && isRareKind(p[3]) ? { ...at, rare: p[3] } : at
  })
  if (points.every(Boolean)) return points
}

// From the floor up to a high shelf.
export const withinReach = (item, pose) => item && pose && item.y - pose.y > -.92 && item.y - pose.y < 1.75 &&
  Math.hypot(item.x - pose.x, item.z - pose.z) <= 2.15

// The nearest thing in front of you, once it has stopped. A swimmer can only
// reach what floats.
export function nearbyThing(drops, s, player, slot) {
  if (!drops.size || s.mode !== 'walk' || player.climbing || s.seat) return
  const pose = { x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump }
  let nearest, best = Infinity
  for (const [id, item] of drops) {
    if (id < 0 || item.b !== undefined || item.g || item.age < item.time || !canPickUp(item, slot) || (s.swimming && !item.w) || !withinReach(item, pose)) continue
    const dx = item.x - s.x, dz = item.z - s.z
    const d = Math.hypot(dx, dz)
    // Of those that lie on each other it is the upper one.
    if (d >= best + .03 || (d > best - .03 && item.y < drops.get(nearest).y) || (d > .65 && -dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw) < .42 * d)) continue
    if (player.wallAt && !clearLine(player.wallAt, s, item, pose.y + 1.12 - .5 * (s.crouch ?? 0), item.y + .12)) continue
    nearest = id
    best = d
  }
  return nearest
}

// A single launch describes the complete flight, burst and both sounds. The seed
// decides the colours. Without one they follow from the time of the launch, and a
// kind that this version does not know bursts like an ordinary one.
// Only the host may mark a shot as part of the town display.
export function readRocket(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { x, y, z, yaw, angle, at, seed = at % 0x100000000, rare } = p
  if (![x, y, z, yaw, angle].every(Number.isFinite) ||
      x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south ||
      y < -50 || y > 305 || Math.abs(yaw) > Math.PI || angle < .83 || angle > 1.52 ||
      !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isSafeInteger(at) || at < 0 || story() && !openGround(x, z)) return
  return { x, y, z, yaw, angle, seed, at, ...(isRareKind(rare) && { rare }), ...(p.celebration === true ? { celebration: true } : p.fuse === true && { fuse: true }) }
}

// The mouth of the tube, relative to the stick. The flight, the model and the
// trail all start here, even when the first contact comes during lift-off.
export const grip = .178, mouthOffset = [.02, .13, 0], liftTime = .26
export function liftOf(shot, age) {
  if (!shot.fuse || age >= liftTime) return 1
  const t = Math.max(0, age / liftTime)
  return t * t * (3 - 2 * t)
}
export function rocketPath(shot, age, out) {
  if (age >= shot.peakAt) return Object.assign(out, shot.peak)
  const f = Math.min(1, Math.max(0, age / ascent))
  const distance = .65 + 67 * f * (1.36 - .36 * f)
  const reach = distance * Math.cos(shot.angle)
  const drift = Math.sin(f * Math.PI) * 3.8
  out.x = shot.x - Math.sin(shot.yaw) * reach + Math.cos(shot.yaw) * drift
  out.y = shot.y + distance * Math.sin(shot.angle) + 7 * f * (1 - f)
  out.z = shot.z - Math.cos(shot.yaw) * reach - Math.sin(shot.yaw) * drift
  const ease = 1 - liftOf(shot, age)
  if (ease) {
    out.x += (shot.x + mouthOffset[0] - out.x) * ease
    out.y += (shot.y + grip + mouthOffset[1] - out.y) * ease
    out.z += (shot.z + mouthOffset[2] - out.z) * ease
  }
  return out
}

// The path can bow out across a lane and back in. Trace it once on receipt,
// independent of frame rate, then narrow the first crossing to a millimetre.
function burstTime(shot) {
  if (!story()) return ascent
  const point = {}, steps = Math.ceil((14 + 94 * Math.cos(shot.angle)) / .12)
  const inside = age => {
    rocketPath(shot, age, point)
    return openGround(point.x, point.z)
  }
  if (!inside(0)) return 0
  for (let i = 1; i <= steps; i++) {
    let high = ascent * i / steps
    if (inside(high)) continue
    let low = ascent * (i - 1) / steps
    for (let j = 0; j < 9; j++) {
      const mid = (high + low) / 2
      if (inside(mid)) low = mid
      else high = mid
    }
    return low
  }
  return ascent
}

export function fireworks({ s, player, bag, inside, sound, send, ringEars, friends = () => [] }) {
  const shells = [], recent = []
  if (s) s.planted ??= []
  let cooldown = 0
  let countdown = 5, volley = 0
  function burst({ peak, rare, seed }) {
    sound('burst', peak, rare, seed)
    if (!ringEars || s.mode !== 'walk' || (!player.onRoof && inside(s.x, s.z))) return
    // A launch at your feet is safe. Only the point of detonation counts,
    // including shells that burst early at the edge of the walkable map.
    const up = peak.y - player.surface(s.x, s.z) - s.jump
    const distance = Math.hypot(peak.x - s.x, up, peak.z - s.z)
    if (distance < 12) ringEars(distance < 5)
  }
  function receive(shot, slot) {
    // A small allowance for transit on synchronised clocks. If the clocks
    // differ substantially, begin on receipt instead of skipping the show.
    const delay = (Date.now() - shot.at) / 1000
    const age = delay > 0 && delay < .45 ? delay : 0
    if (shells.length >= maxShells) shells.shift()
    const peakAt = burstTime(shot), peak = rocketPath(shot, peakAt, {})
    // Even the mouth may overhang the last centimetre.
    if (!peakAt) Object.assign(peak, { x: shot.x, z: shot.z })
    if (!shot.rare) recent.push(paletteOf(shot.seed))
    if (recent.length >= apart) recent.shift()
    const shell = { ...shot, slot, age: age - (shot.fuse ? fuseTime : 0), peak, peakAt }
    if (peakAt < ascent) shell.edge = edgeNormal(peak.x, peak.z)
    shells.push(shell)
    sound(shot.fuse ? 'fuse' : 'launch', shot)
    if (shell.age >= peakAt) burst(shell)
  }
  // The rare one in your hand, by its number.
  const special = () => isRare(s.food) && bag.portions(s.food) > 0 ? rareNumber(s.food) : 0
  const spare = () => special() > 0 || bag.rockets > 0
  // The planted rocket in front of you. With another one ready in your hand
  // you have to look straight at it, so a row of them can stand close together.
  function target() {
    if (!s.planted.length || s.mode !== 'walk') return
    const pose = { x: s.x, y: player.surface(s.x, s.z), z: s.z }
    const direct = (s.rocket || special()) && spare()
    let nearest, best = Infinity
    for (const p of s.planted) {
      if (!withinReach(p, pose)) continue
      const dx = p.x - s.x, dz = p.z - s.z
      const d = Math.hypot(dx, dz)
      const ahead = d ? (-dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw)) / d : 1
      const score = d + 3 * (1 - ahead)
      if (score >= best || (d > (direct ? .3 : .6) && ahead < (direct ? .95 : 0)) || !clearLine(player.snowBlocked, s, p, p.y + .45)) continue
      nearest = p
      best = score
    }
    return nearest
  }
  // Leaves room around those still standing and those about to take off.
  function crowded(p) {
    const near = q => Math.abs(q.y - p.y) < 1 && Math.hypot(q.x - p.x, q.z - p.z) < .35
    return s.planted.some(near) || shells.some(h => h.age < 0 && near(h)) ||
      friends().some(f => f.planted?.some(near))
  }
  function take(p) {
    s.planted = s.planted.filter(q => q !== p)
  }
  function launch() {
    if (s.mode !== 'walk' || cooldown > 0) return
    const lit = target()
    if (!lit && !spare()) return s.planted.length ? 'closer' : 'empty'
    if (inside(s.x, s.z) && !player.onRoof) return 'inside'
    if (s.swimming || player.climbing || s.onShoulders) return 'ground'
    if (!lit) {
      if (s.planted.length >= maxPlanted) return 'enough'
      // Straight ahead, or a little to one side of whatever is there.
      const p = [0, .35, -.35, .7, -.7].map(turn => player.dropPoint(turn)).find(p => p &&
        (player.onRoof || !inside(p.x, p.z)) && Math.hypot(p.x - s.x, p.z - s.z) >= .55 && !crowded(p))
      if (!p) return 'blocked'
      const rare = special()
      if (!(rare ? bag.eatFood(s.food) : bag.useRocket())) return
      s.planted = [...s.planted, rare ? { ...p, rare } : p]
      return 'planted'
    }
    const shot = {
      ...lit, fuse: true, yaw: Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)), angle: 1.48,
      seed: freshSeed(recent), at: Date.now(),
    }
    take(lit)
    cooldown = interval
    receive(shot)
    send(shot)
    return 'lit'
  }
  // The host also runs the town display. Keep this on the normal launch
  // channel so time, pattern and sound match without a second clock.
  function celebrate(dt, scheduled) {
    if (!scheduled) {
      countdown = 5
      volley = 0
      return
    }
    countdown -= dt
    if (countdown > 0) return
    const [x, z] = clubPoint([4, 54, 23][volley], -42)
    const shot = {
      celebration: true, x, y: club.floor, z, yaw: -club.angle, angle: volley === 2 ? 1.36 : 1.22,
      seed: freshSeed(recent), at: Date.now(),
    }
    receive(shot)
    send(shot)
    volley = (volley + 1) % 3
    countdown = volley ? 1.2 : 57.6
  }
  function step(dt, host = true) {
    cooldown = Math.max(0, cooldown - dt)
    const active = s?.event === 'new-year' && (s.timeOfDay === 'evening' || s.timeOfDay === 'night')
    celebrate(dt, host && active)
    if (!shells.length) return false
    for (let i = shells.length - 1; i >= 0; i--) {
      const shell = shells[i], previous = shell.age
      if (shell.celebration && !active) {
        shells.splice(i, 1)
        continue
      }
      shell.age += dt
      if (previous < 0 && shell.age >= 0) sound('launch', shell)
      if (previous < shell.peakAt && shell.age >= shell.peakAt) burst(shell)
      if (shell.age >= shell.peakAt + styleOf(shell).lasts) shells.splice(i, 1)
    }
    return true
  }
  return { launch, receive, shells, step, target, take }
}
