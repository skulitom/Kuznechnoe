import { armSaving } from './ailments.js'
import { story } from './gameMode.js'

// Nettles sting, and every child in the yard knew what came next: find a plantain
// by the path, put a leaf on the place, and it hurts less.
const { hypot, max, min } = Math

// The worse of the two conditions limits grip and recovery. Neither
// takes strength away instantly or stops someone walking to a plantain.
export function gripFactor(s) {
  if (!story()) return 1
  if (s.shocked > 0) return .5
  return s.sore === 'sting' && s.smart > 0 ? .75 : 1
}

// Thirst slows recovery without loosening a hold. Only the strongest
// slowdown counts, even when a thirsty climber has stung hands.
export function armRecovery(s) {
  if (!story()) return 1
  const recovery = s.dehydrated > 0 ? .5 : gripFactor(s)
  return s.secondWind > 0 ? 2 * recovery : recovery
}

export function climbingEffort(s) {
  if (!story()) return 1
  const effort = s.feverish > 0 ? 1.25 : 1
  return s.strongArms > 0 ? effort * (1 - armSaving / 100) : effort
}

// Seconds until it has passed by itself.
export const smartTime = 75
// The hand comes up to be looked at for this long.
export const lookTime = 2.6
// Laying the leaf on: when it touches, when the other hand lets go, and the end.
export const layTime = 3.8, pressAt = 1, letGo = 2.1
// Once the leaf touches, the treatment has been paid for. A reload
// during the rest of the animation must not bring back the sting.
export const stingSeconds = s => s.sore === 'sting' && !(s.laying >= pressAt && s.laying < layTime)
  ? Math.ceil(s.smart * smartTime - 1e-9) : 0
// Whoever wades through a whole bed is stung once, not at every stalk.
const quiet = 9
// One slip in three ends with a scraped hand.
const scrapes = 1 / 3

// How close a leg or a hand comes to the leaves. The young ones of spring are low.
export const brushes = (p, season) => p.kind === 'nettle' && season < 3 ? (season ? .46 : .34) * p.size : 0

// What friends see: 1 it smarts, 2 the hand is shaken, 3 a leaf is on it.
export const soreness = s => s.laying < layTime ? 3 : s.ache < lookTime ? 2 : s.smart > 0 ? 1 : 0

// `near` lists the plants around the player. `said` hears of each new hurt and
// `cried` of a friend's close by.
export function remedyPlay({ s, player, near = () => [], friends = () => [], sound = () => {}, said = () => {}, eased = () => {}, cried = () => {}, random = Math.random, paused = () => false }) {
  let rest = 0, last = { x: s.x, z: s.z }, slips = s.slips ?? 0, stung = 0, healed = 0
  const sorry = new Set()
  if (!story() || s.sore !== 'sting') Object.assign(s, { sore: null, smart: 0 })
  Object.assign(s, { ache: lookTime, laying: layTime, tended: false })
  const free = () => s.mode === 'walk' && !s.swimming && !player.climbing && !s.wave && !s.binoculars

  function hurt(kind) {
    if (kind === 'graze' && s.gloves || kind === 'sting' && s.gaiters) return false
    rest = quiet
    // Another stalk while the first still smarts only keeps it going.
    const fresh = s.smart < .5 || story() && kind === 'sting' && s.sore === 'graze'
    s.smart = 1
    if (!fresh || s.laying < layTime) return
    s.sore = kind
    stung++
    if (free()) s.ache = 0
    sound(kind === 'graze' ? 'graze' : 'sting', s)
    said(kind)
    return true
  }
  function brush() {
    const { x, z } = last, moved = hypot(s.x - x, s.z - z)
    last = { x: s.x, z: s.z }
    // Standing among them is safe. A jump by link or map does not count as wading in.
    if (rest > 0 || moved < .004 || moved > 2 || s.mode !== 'walk' || s.season === 3 || s.seat || s.jump || s.onShoulders || s.swimming || player.climbing || player.onRoof) return
    for (const p of near()) if (hypot(p.x - s.x, p.z - s.z) < brushes(p, s.season)) return hurt('sting')
  }

  const ready = (pocket = false) => s.smart > 0 && (pocket || s.finds === 'leaves') && s.leaves > 0 && s.laying >= layTime && free()
  // Lay a leaf on your own hand. 'well' means that nothing hurts.
  function lay() {
    if (s.finds !== 'leaves' || !s.leaves || s.laying < layTime || !free()) return
    if (!s.smart) return 'well'
    s.laying = 0
    s.tended = false
    s.ache = lookTime
    return true
  }
  // A friend has laid one on.
  function tend() {
    if (!s.smart || s.laying < layTime) return
    s.laying = 0
    s.tended = true
    s.ache = lookTime
    return true
  }
  // One for a friend.
  function spend() {
    if (s.leaves) s.leaves--
  }

  function listen() {
    for (const p of friends()) {
      if (p.sore !== 2) sorry.delete(p.slot)
      else if (!sorry.has(p.slot)) {
        sorry.add(p.slot)
        if (s.mode === 'walk' && hypot(p.x - s.x, p.z - s.z) < 30) cried(p)
      }
    }
  }

  function step(dt) {
    listen()
    if (s.sore === 'sting' && story() && (s.mode !== 'walk' || s.seat?.woken || paused())) return false
    rest = max(0, rest - dt)
    let moving = brush()
    if ((s.slips ?? 0) !== slips) {
      slips = s.slips
      // In winter there are mittens, and snow to land in.
      if (s.season !== 3 && !rest && !s.smart && random() < scrapes) moving = hurt('graze')
    }
    if (s.laying < layTime) {
      const before = s.laying
      // Put away before it touched: the leaf is kept.
      if (before < pressAt && !s.tended && (s.finds !== 'leaves' || !free())) s.laying = layTime
      else {
        s.laying += dt
        if (before < pressAt && s.laying >= pressAt) {
          if (!s.tended) spend()
          sound('soothe', s)
        }
        s.smart = min(s.smart, max(0, 1 - (s.laying - pressAt) / (layTime - pressAt - .5)))
        if (s.laying >= layTime) {
          const by = s.tended
          Object.assign(s, { smart: 0, sore: null, tended: false })
          healed++
          eased(by)
        }
      }
      moving = true
    } else if (s.smart) {
      s.smart = max(0, s.smart - dt / smartTime)
      if (!s.smart) s.sore = null
    }
    if (s.ache < lookTime) {
      s.ache += dt
      moving = true
    }
    // Both hands are needed on a rock or a roof.
    if (player.climbing) {
      s.ache = lookTime
      if (s.laying >= pressAt) s.laying = max(s.laying, layTime - .1)
    }
    return !!moving
  }
  return {
    step, lay, tend, spend, ready, hurt,
    clear() {
      rest = 0
      Object.assign(s, { sore: null, smart: 0, ache: lookTime, laying: layTime, tended: false })
    },
    status: () => ({ sore: s.sore, smart: Math.round(s.smart * 100) / 100, showing: soreness(s), stung, healed }),
  }
}
