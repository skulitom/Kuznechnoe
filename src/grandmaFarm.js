import { flatStep } from './flatPlan.js'
import { story } from './gameMode.js'
import { grandmaSees, grandmaStops } from './grandmaPaths.js'
import { partySize } from './partyPlayers.js'
import { flatRoom } from './stairPlan.js'

const grow = [65, 85, 75] // carrots, cabbages, strawberries
const level = grandmaStops.bedroom.y
const limit = 1e9
const stage = n => n % 4

// Pick what is ripe first, then water seedlings before planting new ones.
export function nextBed(plots) {
  for (const task of [3, 1, 0]) {
    const i = plots.indexOf(task)
    if (i !== -1) return i
  }
  return -1
}

// Each bed counts its own turns. Four turns make a harvest. A second
// request for the same turn is stale even after the next crop ripens.
export function grandmaFarm({ s, guest = () => false, friends = () => [], slot = () => 0,
  send = () => {}, ask = () => false, changed = () => {} }) {
  let day = 0, turns = [1, 2, 3], age = [0, 0, 0], elapsed = 0
  s.farmPlots = turns.map(stage)
  function refresh() {
    s.farmPlots = turns.map(stage)
    changed()
  }
  const active = () => s.mode === 'walk' || friends().some(p => !p.hid && p.busy !== 'away')
  const state = () => ({ day: day + 1, plots: s.farmPlots.slice(), harvest: turns.reduce((sum, n) => sum + Math.floor(n / 4), 0) })
  const ready = () => story() && nextBed(s.farmPlots) !== -1
  const row = () => JSON.stringify([day, ...turns, ...age.map((t, i) => Math.min(grow[i] * 1000 - 1, Math.round(t * 1000)))])
  function restore(next, beds, seconds) {
    const update = next !== day || beds.some((n, i) => n !== turns[i])
    day = next
    turns = beds
    age = seconds
    elapsed = 0
    if (update) refresh()
    return true
  }
  function match(text) {
    if (!story() || typeof text !== 'string' || text.length > 80) return false
    let list
    try { list = JSON.parse(text) } catch { return false }
    if (!Array.isArray(list) || list.length !== 7 || !list.every(n => Number.isInteger(n) && n >= 0 && n < limit)) return false
    const beds = list.slice(1, 4), seconds = list.slice(4).map(ms => ms / 1000)
    if (seconds.some((t, i) => stage(beds[i]) === 2 ? t >= grow[i] : t !== 0)) return false
    return restore(list[0], beds, seconds)
  }
  function fresh() {
    restore(0, [1, 2, 3], [0, 0, 0])
  }
  function nextMorning() {
    restore((day + 1) % limit, turns.map(n => stage(n) === 2 ? n + 1 : n), [0, 0, 0])
  }
  function publish() {
    if (friends().length) send(row())
    refresh()
    return true
  }
  function advance(i) {
    age[i] = 0
    turns[i] = (turns[i] + 1) % limit
  }
  function step(dt) {
    if (!story() || !Number.isFinite(dt) || dt <= 0 || !active()) return false
    if (guest()) {
      elapsed = Math.min(Math.max(...grow), elapsed + dt)
      return false
    }
    let ripe = false
    for (let i = 0; i < 3; i++) {
      if (stage(turns[i]) !== 2) continue
      age[i] += dt
      if (age[i] < grow[i]) continue
      advance(i)
      ripe = true
    }
    return ripe && publish()
  }
  // Together calls this just before the guest becomes host. Leave any
  // ripening for the next host tick so everybody hears about it.
  function adopt() {
    age = age.map((t, i) => stage(turns[i]) === 2 ? Math.min(grow[i] - .001, t + elapsed) : 0)
    elapsed = 0
  }
  function near(p) {
    const g = s.grandma
    if (!g || !p || p.hid || p.busy === 'away' || p.lying || p.seat?.lying) return false
    if (p === s && (s.mode !== 'walk' || s.stairStep !== flatStep)) return false
    const y = p === s && p.y == null ? level : p.y
    return [p.x, p.z, y].every(Number.isFinite) && Math.abs(y - level) < .85 && flatRoom(p.x, p.z) &&
      Math.hypot(g.x - p.x, g.z - p.z) <= 2.8 && grandmaSees(g, p)
  }
  const available = i => Number.isInteger(i) && i >= 0 && i < 3 && stage(turns[i]) !== 2
  const request = i => day + ' ' + i + ' ' + turns[i]
  function tap(i) {
    advance(i)
    return publish()
  }
  function use(i) {
    if (!story() || !available(i) || !near(s)) return false
    return guest() ? ask(request(i)) : tap(i)
  }
  function requested(text, visitor, by) {
    if (!story() || guest() || !Number.isInteger(by) || by < 0 || by >= partySize || by === slot() ||
        typeof text !== 'string' || text.length > 21 || !near(visitor)) return false
    const i = Number(text.split(' ')[1])
    return available(i) && text === request(i) && tap(i)
  }
  function tend() {
    if (!story() || guest() || !active()) return false
    const i = nextBed(s.farmPlots)
    return i !== -1 && tap(i)
  }
  return { row, match, fresh, nextMorning, adopt, step, tend, use, requested, ready, state }
}
