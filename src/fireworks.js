import { bounds } from './walk.js'
import { partySize } from './partyPlayers.js'
import { club, clubPoint } from './plazas.js'

export const ascent = 1.55, lifetime = ascent + 2.85
const interval = .85
export const maxShells = partySize * Math.ceil(lifetime / interval)

export function readDrop(raw) {
  let p
  try { p = JSON.parse(raw) } catch { return }
  if (!p) return
  const { x, y, z } = p
  if ([x, y, z].every(Number.isFinite) && x >= bounds.west && x <= bounds.east &&
      z >= bounds.north && z <= bounds.south && y >= -50 && y <= 300) return { x, y, z }
}

export const withinReach = (item, pose) => item && pose && Math.abs(item.y - pose.y) < .92 &&
  Math.hypot(item.x - pose.x, item.z - pose.z) <= 2.15

export function nearbyRocket(drops, s, player) {
  if (!drops.size || s.mode !== 'walk' || s.swimming || player.climbing || s.seat) return
  const pose = { x: s.x, z: s.z, y: player.surface(s.x, s.z) + s.jump }
  let nearest, best = Infinity
  for (const [id, item] of drops) {
    if (!withinReach(item, pose)) continue
    const dx = item.x - s.x, dz = item.z - s.z
    const d = Math.hypot(dx, dz)
    if (d >= best || (d > .65 && -dx * Math.sin(s.yaw) - dz * Math.cos(s.yaw) < .42 * d)) continue
    nearest = id
    best = d
  }
  return nearest
}

// A single launch describes the complete flight, burst and both sounds.
// Only the host may mark a shot as part of the town display.
export function readRocket(text) {
  let p
  try { p = JSON.parse(text) } catch { return }
  if (!p) return
  const { x, y, z, yaw, angle, seed, at } = p
  if (![x, y, z, yaw, angle].every(Number.isFinite) ||
      x < bounds.west || x > bounds.east || z < bounds.north || z > bounds.south ||
      y < -50 || y > 305 || Math.abs(yaw) > Math.PI || angle < .83 || angle > 1.52 ||
      !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isSafeInteger(at) || at < 0) return
  return { x, y, z, yaw, angle, seed, at, ...(p.celebration === true && { celebration: true }) }
}

export function rocketPath(shot, age, out) {
  const f = Math.min(1, Math.max(0, age / ascent))
  const distance = .65 + 67 * f * (1.36 - .36 * f)
  const reach = distance * Math.cos(shot.angle)
  const drift = Math.sin(f * Math.PI) * 3.8
  out.x = shot.x - Math.sin(shot.yaw) * reach + Math.cos(shot.yaw) * drift
  out.y = shot.y + distance * Math.sin(shot.angle) + 7 * f * (1 - f)
  out.z = shot.z - Math.cos(shot.yaw) * reach - Math.sin(shot.yaw) * drift
  return out
}

export function fireworks({ s, player, bag, inside, sound, send }) {
  const shells = []
  let cooldown = 0
  let countdown = 5, volley = 0
  function receive(shot) {
    // A small allowance for transit on synchronised clocks. If the clocks
    // differ substantially, begin on receipt instead of skipping the show.
    const delay = (Date.now() - shot.at) / 1000
    const age = delay > 0 && delay < .45 ? delay : 0
    if (shells.length >= maxShells) shells.shift()
    const peak = rocketPath(shot, ascent, {})
    shells.push({ ...shot, age, peak })
    sound('launch', shot)
  }
  function launch() {
    if (s.mode !== 'walk' || cooldown > 0) return
    if (!bag.rockets) return 'empty'
    if (bag.stored.has('rockets')) return 'stored'
    if (!player.onRoof && inside()) return 'inside'
    if (s.swimming || player.climbing || s.seat || s.jump > 0 || s.onShoulders) return 'ground'
    const shot = {
      x: s.x, y: player.surface(s.x, s.z) + 1.18 - s.crouch, z: s.z,
      yaw: Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw)),
      angle: Math.max(.83, Math.min(1.52, -s.pitch)),
      seed: Math.floor(Math.random() * 0x100000000), at: Date.now(),
    }
    if (!bag.useRocket()) return
    cooldown = interval
    receive(shot)
    send(shot)
    return 'launched'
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
      seed: Math.floor(Math.random() * 0x100000000), at: Date.now(),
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
      if (previous < ascent && shell.age >= ascent) sound('burst', shell.peak)
      if (shell.age >= lifetime) shells.splice(i, 1)
    }
    return true
  }
  return { launch, receive, shells, step }
}
