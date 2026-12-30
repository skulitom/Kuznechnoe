import { clearLine } from './clearLine.js'
import { cycleStands } from './cyclePlan.js'
import { logLength } from './heavyPlan.js'
import { loadHomes } from './loadPlan.js'
import { openGround } from './outskirts.js'
import { boxEdge, boxGap, boxOverlap, pathsOverlap } from './solid.js'

const { sin, cos, abs, hypot, min, PI } = Math
const cm = n => Math.round(n * 100) / 100
const codes = new Map(loadHomes.map(home => [home.code, home.id]))
const labels = {
  crate: ['Подвинуть ящик', 'Push crate'], barrow: ['Толкнуть тачку', 'Push wheelbarrow'],
  chair: ['Подвинуть стул', 'Push chair'], table: ['Подвинуть стол', 'Push table'],
  tyre: ['Подвинуть шину', 'Push tyre'], barrel: ['Подвинуть бочку', 'Push barrel'],
  drum: ['Катнуть бочку', 'Roll barrel'], log: ['Катнуть бревно', 'Roll log'],
}

export function pushLoads({ s, player, friends, guest, sound, reduced, send = () => {}, ask = () => false,
  indoors = () => false, loose = () => {}, bikes = () => {}, syncSupports = () => {} }) {
  const level = (x, z) => player.stand?.(x, z).level ?? player.snowGround(x, z)
  const moving = new Map(), homes = new Map(loadHomes.map(p => [p.id, p]))
  // Use the same axes and half-widths as the solid boxes for dropped items.
  const box = ({ id, kind, x, z, width, depth, h, turn }) => {
    const y = level(x, z)
    return { id, kind, x, y, z, a: PI / 2 - turn, s: cos(turn), c: sin(turn), u: width / 2, v: depth / 2, low: y, top: y + h, h, solid: true,
      get sliding() { return moving.has(id) } }
  }
  const loads = s.heavy.loads = loadHomes.map(box), boxes = loads.map(b => [b.id, b])
  const log = () => box({ ...s.heavy.log, id: 'log', kind: 'log', width: logLength, depth: .3, h: .3, turn: s.heavy.log.a })
  const freeLog = () => !s.heavy.log.fire && s.hold !== 'log' && !friends().some(p => p.hold === 'log')
  const close = (b, p) => abs(b.x - p.x) < 3.6 && abs(b.z - p.z) < 3.6
  function target(p = s) {
    if (p.hold || p.tied || p.offer || p.target || p.fling < Infinity || p.seat || p.ride || p.cycle || p.seatYaw != null || p.climbing || p.swimming || p.wading || p.onShoulders ||
        p.jump || p.jumping || p.hang || p.up || p.roof || p.busy === 'away' || p.pitch < -.38) return
    let best, score = Infinity
    function check(b) {
      if (moving.has(b.id)) return
      // Ends still offer the two-person lift. A shove rolls the middle.
      if (b.id === 'log' && abs((b.x - p.x) * b.s + (b.z - p.z) * b.c) > .7) return
      const gap = boxGap(b, p.x, p.z)
      if (gap < .02 || gap > 1.35) return
      const y = p === s ? player.surface(p.x, p.z) : p.y
      if (abs(b.y - y) > .68) return
      const at = boxEdge(b, p.x, p.z), dx = at.x - p.x, dz = at.z - p.z
      const toward = (-dx * sin(p.yaw) - dz * cos(p.yaw)) / gap, distance = gap + 1 - toward
      if (toward < .48 || distance >= score || !clearLine(player.wallAt, p, at, y + .94, b.y + b.h * .72)) return
      score = distance
      best = { act: 'push', id: b.id, kind: b.kind, label: labels[b.kind], at, y: b.h * .72 }
    }
    for (const b of loads) if (close(b, p)) check(b)
    if (close(s.heavy.log, p) && freeLog()) check(log())
    return best
  }

  function put(b, x, z) {
    b.x = x
    b.z = z
    b.low = b.y = level(x, z)
    b.top = b.y + b.h
  }
  function slide(b, x, z) {
    const far = hypot(x - b.x, z - b.z)
    moving.delete(b.id)
    if (far < .001 || far > 1.05) return put(b, x, z)
    sound(b.kind === 'barrel' || b.kind === 'barrow' ? 'clunk' : 'stoneSlide', b, .6)
    if (reduced) return put(b, x, z)
    const goal = { ...b, b, fromX: b.x, fromZ: b.z, age: 0, duration: .2 + far * .23 }
    put(goal, x, z)
    moving.set(b.id, goal)
  }
  // A diagonal shove sweeps its corners outside both footprints. Check
  // the remaining trip in the same short steps as the original push.
  function pathGap(m, x, z) {
    const dx = m.x - m.b.x, dz = m.z - m.b.z
    let gap = boxGap(m.b, x, z)
    for (let i = 1, n = Math.ceil(hypot(dx, dz) / .05); i <= n; i++) {
      gap = min(gap, boxGap(m.b, x - dx * i / n, z - dz * i / n))
    }
    return gap
  }
  // Reserve the path without letting somebody stand on a cart before
  // it gets there. Anyone caught by a late update can still walk out.
  function incoming(x, z, low, high, wide) {
    if (!moving.size) return false
    for (const m of moving.values()) {
      if (m.top <= low || m.y >= high || !close(m, { x, z })) continue
      const gap = pathGap(m, x, z)
      if (gap < wide && gap <= pathGap(m, s.x, s.z)) return true
    }
    return false
  }
  function blocks(x, z, low = -Infinity, high = Infinity, wide = .25) {
    for (const b of loads) {
      if (abs(b.x - x) > 3.6 || abs(b.z - z) > 3.6) continue
      const m = moving.get(b.id)
      if (b.top > low && b.y < high && boxGap(b, x, z) < wide ||
          m && m.top > low && m.y < high && pathGap(m, x, z) < wide) return true
    }
    return false
  }
  function finish(m) {
    put(m.b, m.x, m.z)
    moving.delete(m.b.id)
  }
  function step(dt) {
    if (!moving.size) return false
    for (const m of moving.values()) {
      const t = min(1, (m.age += dt) / m.duration), ease = t * t * (3 - 2 * t)
      if (t < 1) put(m.b, m.fromX + (m.x - m.fromX) * ease, m.fromZ + (m.z - m.fromZ) * ease)
      else finish(m)
      // Someone still rising can clear the load. On the way down, check
      // the corner as it arrives under their feet, not its future position.
      if (s.mode === 'walk' && s.jump && boxGap(m.b, s.x, s.z) < .2 && player.velocity?.().up < 0)
        player.giveWay?.(undefined, friends(), blocks)
    }
    return true
  }

  // Sweep the leading edges in short steps. Corners alone would pass
  // through a gatepost, and the centre alone would miss a narrow ditch.
  function landing(b, p) {
    let dx = -sin(p.yaw), dz = -cos(p.yaw)
    const along = dx * b.s + dz * b.c, across = dx * b.c - dz * b.s
    let travel = .58
    if (b.kind === 'log' || b.kind === 'drum' && abs(across) > .38) {
      dx = Math.sign(across) * b.c
      dz = -Math.sign(across) * b.s
      travel = .88 * abs(across)
    } else if (b.kind === 'barrow') travel = .48 + .55 * abs(along)
    else if (b.kind === 'crate') travel = b.u > 1 ? .36 : .52
    const edges = []
    const line = (u, v, endU, endV) => {
      const n = Math.ceil(hypot(endU - u, endV - v) / .17)
      for (let i = 0; i <= n; i++) {
        const U = u + (endU - u) * i / n, V = v + (endV - v) * i / n
        edges.push([b.s * U + b.c * V, b.c * U - b.s * V])
      }
    }
    if (abs(dx * b.s + dz * b.c) > .001) line(Math.sign(along) * b.u, -b.v, Math.sign(along) * b.u, b.v)
    if (abs(across) > .001) line(-b.u, Math.sign(across) * b.v, b.u, Math.sign(across) * b.v)
    // A friend may still be walking or wheeling a bike towards the last
    // position we heard. Leave space at both ends, on this floor.
    const people = [s, ...friends().flatMap(q => q.told ? [q, q.told] : [q])].filter(q => {
      if (q === p || !close(b, q)) return false
      const y = q === s ? player.surface(s.x, s.z) : q.y
      return y == null || abs(b.y - y) < 2
    })
    const fleet = bikes(), status = fleet?.status(), cycles = []
    function bicycle(q) {
      if (!q || !close(b, q)) return
      const yaw = q.seatYaw ?? q.yaw
      cycles.push({ x: q.x, z: q.z, s: sin(yaw), c: cos(yaw), u: .93, v: .31 })
    }
    if (fleet) {
      for (const [id, stand] of cycleStands.entries()) {
        if (!stand || fleet.visible && !fleet.visible[id] || fleet.occupied?.(id) || fleet.left?.(id)) continue
        const [x, z, turn] = stand
        bicycle({ x, z, yaw: PI / 2 - turn })
      }
      for (const q of status.parked) bicycle(q)
      bicycle(status.riding)
      for (const q of people) if (q.cycle) bicycle(q)
    }
    const nearby = loads.filter(q => q !== b && close(b, q))
    if (b.id !== 'log' && close(b, s.heavy.log)) nearby.push(log())
    const solid = loose()
    const spot = { ...b }
    const clear = ([u, v]) => {
      const x = spot.x + u, z = spot.z + v
      return openGround(x, z) && !indoors(x, z) && !player.waterAt?.(x, z) && abs(player.snowGround(x, z) - spot.y) < .21 &&
        !player.wallAt(x, spot.y + .14, z) && !player.wallAt(x, spot.top - .06, z)
    }
    let last
    for (let i = 1, n = Math.ceil(travel / .05); i <= n; i++) {
      const x = cm(b.x + dx * travel * i / n), z = cm(b.z + dz * travel * i / n), y = spot.y
      put(spot, x, z)
      if (abs(spot.y - y) > .17 || player.waterAt?.(x, z) || !edges.every(clear) ||
          nearby.some(q => pathsOverlap(b, spot, q, moving.get(q.id))) || solid?.obstructs(spot) ||
          people.some(q => boxGap(spot, q.x, q.z) < .27) || cycles.some(q => boxOverlap(spot, q))) break
      last = { x, z }
    }
    return last && hypot(last.x - b.x, last.z - b.z) >= .08 ? last : undefined
  }
  // A snapshot contains destinations, so even a join halfway through a
  // push converges without sending a stream of intermediate positions.
  // Numeric codes and integer centimetres keep the entire town within
  // walkParty's 440 character packet, including the "home loads " prefix.
  const row = () => JSON.stringify(loads.flatMap(b => {
    const { x, z } = moving.get(b.id) ?? b, home = homes.get(b.id)
    return x === home.x && z === home.z ? [] : [[home.code, Math.round(x * 100), Math.round(z * 100)]]
  }))
  // Include the old centre to reject a second request for the same push.
  // Only the host calculates and commits a destination.
  const request = b => [b.id, cm(b.x), cm(b.z)].join(' ')
  function use(job, p = s, expected) {
    if (typeof job?.id !== 'string' || target(p)?.id !== job.id) return false
    const b = job.id === 'log' ? log() : loads.find(q => q.id === job.id)
    if (expected !== undefined && expected !== request(b)) return false
    const at = landing(b, p)
    if (!at) return false
    if (guest()) return ask(request(b))
    if (b.id === 'log') {
      // Already part of the shared car/log state. Never create a second log.
      Object.assign(s.heavy.log, at)
      sound('logDrop', b, .5)
    } else {
      slide(b, at.x, at.z)
      send(row())
    }
    return true
  }
  function requested(text, pose) {
    if (guest() || typeof text !== 'string' || text.length > 48 || !pose || ![pose.x, pose.y, pose.z, pose.yaw].every(Number.isFinite)) return false
    return use({ id: text.split(' ', 1)[0] }, pose, text)
  }
  function match(text) {
    if (typeof text !== 'string' || text.length > 429) return false
    let rows
    try { rows = JSON.parse(text) } catch { return false }
    if (!Array.isArray(rows) || rows.length > loads.length) return false
    const changes = new Map()
    for (const entry of rows) {
      if (!Array.isArray(entry) || entry.length !== 3 || !entry.every(Number.isInteger)) return false
      const id = codes.get(entry[0]), x = entry[1] / 100, z = entry[2] / 100
      if (!id || changes.has(id) || !openGround(x, z) || indoors(x, z) || player.waterAt?.(x, z)) return false
      changes.set(id, { x, z })
    }
    let nearby = false, instant = false, changed = false
    for (const b of loads) {
      const to = changes.get(b.id) ?? homes.get(b.id), was = moving.get(b.id) ?? b
      if (was.x === to.x && was.z === to.z) continue
      changed = true
      const near = close(b, s) || close(to, s)
      slide(b, to.x, to.z)
      if (near) {
        nearby = true
        if (!moving.has(b.id)) instant = true
      }
    }
    // A guest may receive consecutive shoves together, or see motion
    // where the host plays without it. Finish a conflicting slide at
    // the shared destination before drawing the next one.
    if (changed) for (const m of moving.values()) {
      if (!loads.some(q => q !== m.b && close(m.b, q) && pathsOverlap(m.b, m, q, moving.get(q.id)))) continue
      if (close(m.b, s) || close(m, s)) nearby = instant = true
      finish(m)
    }
    // The guest can have entered the path after the host checked it.
    // Instant arrivals can support a landing before the next simulation tick.
    if (nearby && s.mode === 'walk') {
      if (instant) syncSupports()
      if (instant || !s.jump) player.giveWay?.(undefined, friends(), blocks)
    }
    return true
  }
  function fresh() {
    moving.clear()
    for (const b of loads) put(b, homes.get(b.id).x, homes.get(b.id).z)
  }
  return {
    target, use, step, row, requested, match, fresh, boxes, incoming, blocks,
    status: () => loads.map(({ id, kind, x, y, z }) => ({ id, kind, x, y, z, moving: moving.has(id) })),
  }
}
