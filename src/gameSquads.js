// A small battle for the computer in the study: four squads in heavy armour
// hold beacons among ruins against four others.
import { tr } from './language.js'

const { abs, atan2, ceil, cos, floor, hypot, max, min, sin } = Math
export const tile = 20, across = 16, down = 10
const rows = [
  '................',
  '..##......##....',
  '..#........#....',
  '......##........',
  '....#......#....',
  '....#......#....',
  '........##......',
  '....#........#..',
  '....##......##..',
  '................',
]
const beaconsAt = [[8, 1], [3, 5], [8, 5], [12, 4], [7, 8]]
const bases = [{ x: 1.2, y: 8.6 }, { x: 14.8, y: 1.4 }]
const range = 3.1, goal = 100
const wall = (x, y) => (rows[floor(y)]?.[floor(x)] ?? '#') === '#'

// The way round the ruins, as the middles of the squares to go through.
export function route(from, to) {
  const at = (x, y) => floor(y) * across + floor(x), start = at(from.x, from.y), goalCell = at(to.x, to.y), before = new Map([[start, -1]]), queue = [start]
  if (wall(to.x, to.y)) return []
  while (queue.length && !before.has(goalCell)) {
    const c = queue.shift(), x = c % across, y = floor(c / across)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const u = x + a, v = y + b, n = v * across + u
      if (u < 0 || v < 0 || u >= across || v >= down || before.has(n) || wall(u + 0.5, v + 0.5)) continue
      if (a && b && (wall(x + a + 0.5, y + 0.5) || wall(x + 0.5, y + b + 0.5))) continue
      before.set(n, c)
      queue.push(n)
    }
  }
  if (!before.has(goalCell)) return []
  const way = [{ x: to.x, y: to.y }]
  for (let c = before.get(goalCell); c > -1 && c !== start; c = before.get(c)) way.unshift({ x: c % across + 0.5, y: floor(c / across) + 0.5 })
  return way
}
// Walk through the squares the sight line actually enters. Even a short
// diagonal across the corner of a ruin puts it between the two squads.
function clear(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, lastX = floor(b.x), lastY = floor(b.y)
  let x = floor(a.x), y = floor(a.y)
  while (x !== lastX || y !== lastY) {
    const tx = x === lastX ? Infinity : (x + (dx > 0 ? 1 : 0) - a.x) / dx
    const ty = y === lastY ? Infinity : (y + (dy > 0 ? 1 : 0) - a.y) / dy
    // At an exact corner, step along both axes together.
    if (tx <= ty + 1e-10) x += Math.sign(dx)
    if (ty <= tx + 1e-10) y += Math.sign(dy)
    if (wall(x, y)) return false
  }
  return true
}

export function squads(random = Math.random) {
  const beacons = beaconsAt.map(([x, y]) => ({ x: x + 0.5, y: y + 0.5, side: -1, hold: 0 })), all = []
  for (const side of [0, 1]) for (let i = 0; i < 4; i++) {
    const s = side ? -1 : 1
    all.push({ side, i, x: bases[side].x + s * (i % 2) * 1.3, y: bases[side].y - s * floor(i / 2) * 1.2, health: 100, way: [], face: side ? Math.PI * 0.8 : -0.4, fire: 0, away: 0, at: null })
  }
  const points = [0, 0], cursor = { x: 2, y: 8, on: false }
  let state = 'play', time = 0, chosen = all[0], think = 5, flag = null
  const living = side => all.filter(s => s.side === side && !s.away)
  function order(s, to) {
    // Somewhere beside the others, so that the squads do not stand in one another.
    for (const [a, b] of [[0, 0], [0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.9, 0.9], [-0.9, -0.9]]) {
      const p = { x: max(0.4, min(across - 0.4, to.x + a)), y: max(0.4, min(down - 0.4, to.y + b)) }
      if (wall(p.x, p.y) || living(s.side).some(o => o !== s && hypot((o.way.at(-1) ?? o).x - p.x, (o.way.at(-1) ?? o).y - p.y) < 0.7)) continue
      s.way = route(s, p)
      return true
    }
  }
  function point(x, y) {
    if (state !== 'play') return
    const near = living(0).reduce((a, s) => (hypot(s.x - x, s.y - y) < (a ? hypot(a.x - x, a.y - y) : 0.7) ? s : a), null)
    if (near) chosen = near
    else if (chosen && !chosen.away && order(chosen, { x, y })) flag = { x, y, time: 0.7 }
  }
  function plan() {
    for (const s of living(1)) {
      if (s.health < 32) order(s, bases[1])
      else if (!s.way.length && !(beacons.some(b => hypot(b.x - s.x, b.y - s.y) < 1 && (b.side !== 1 || b.hold < 1)))) {
        const free = beacons.filter(b => b.side !== 1 && !living(1).some(o => o !== s && o.way.length && hypot(o.way.at(-1).x - b.x, o.way.at(-1).y - b.y) < 1.4))
        const to = free.sort((a, b) => hypot(a.x - s.x, a.y - s.y) - hypot(b.x - s.x, b.y - s.y))[random() < 0.75 ? 0 : min(1, free.length - 1)]
        if (to) order(s, to)
      }
    }
  }
  function step(dt, { x = 0, y = 0, act, second, choose } = {}) {
    if (state !== 'play') return
    time += dt
    if (choose !== undefined) {
      const s = all[choose]
      if (s && !s.away) chosen = s
    }
    // Without a mouse the arrows move a cursor and the space bar presses.
    if (x || y) {
      cursor.on = true
      cursor.x = max(0.3, min(across - 0.3, cursor.x + x * dt * 7))
      cursor.y = max(0.3, min(down - 0.3, cursor.y - y * dt * 7))
    }
    if (act && cursor.on) point(cursor.x, cursor.y)
    if (second) {
      const own = living(0)
      chosen = own[(own.indexOf(chosen) + 1) % own.length] ?? chosen
    }
    if (flag && (flag.time -= dt) < 0) flag = null
    if ((think -= dt) < 0) {
      think = 3.5
      plan()
    }
    for (const s of all) {
      if (s.away) {
        // A fresh squad arrives at the base.
        if ((s.away = max(0, s.away - dt)) === 0) Object.assign(s, { ...bases[s.side], health: 100, way: [] })
        continue
      }
      const next = s.way[0]
      if (next) {
        const d = hypot(next.x - s.x, next.y - s.y), go = dt * 1.35
        s.face = atan2(next.y - s.y, next.x - s.x)
        if (d <= go) {
          Object.assign(s, next)
          s.way.shift()
        } else {
          s.x += (next.x - s.x) / d * go
          s.y += (next.y - s.y) / d * go
        }
      }
      if (hypot(bases[s.side].x - s.x, bases[s.side].y - s.y) < 2.4) s.health = min(100, s.health + 14 * dt)
      s.at = living(1 - s.side).filter(o => hypot(o.x - s.x, o.y - s.y) < range && clear(s, o)).sort((a, b) => hypot(a.x - s.x, a.y - s.y) - hypot(b.x - s.x, b.y - s.y))[0] ?? null
      s.fire += dt
      if (s.at) {
        s.face = atan2(s.at.y - s.y, s.at.x - s.x)
        // Whoever stands still aims better.
        s.at.health -= dt * (s.way.length ? 4 : 7.5) * (s.side ? 0.66 : 1)
        if (s.at.health <= 0) Object.assign(s.at, { away: 9, health: 0, way: [] })
      }
    }
    for (const b of beacons) {
      const by = [0, 1].map(side => living(side).some(s => hypot(s.x - b.x, s.y - b.y) < 1.15))
      if (by[0] !== by[1]) {
        const side = by[0] ? 0 : 1
        if (b.side === side) b.hold = min(1, b.hold + dt / 3)
        else if ((b.hold -= dt / 3) <= 0) Object.assign(b, { side, hold: 0 })
      }
      if (b.side > -1 && b.hold >= 1) points[b.side] += dt * 0.16
    }
    if (points[0] >= goal) state = 'won'
    else if (points[1] >= goal) state = 'lost'
  }

  let ground
  function paint() {
    let seed = 4409
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    ground = document.createElement('canvas')
    ground.width = across * tile
    ground.height = down * tile
    const g = ground.getContext('2d'), rect = (c, ...at) => {
      g.fillStyle = c
      g.fillRect(...at)
    }
    rect('#6b5f4c', 0, 0, ground.width, ground.height)
    for (let i = 0; i < 1500; i++) rect(['#74684f', '#625743', '#7b6e57', '#5a503f'][(rand() * 4) | 0], rand() * ground.width, rand() * ground.height, 1 + rand() * 4, 1 + rand() * 2)
    for (let i = 0; i < 16; i++) {
      const x = rand() * ground.width, y = rand() * ground.height, r = 3 + rand() * 7
      for (const [c, k] of [['#574c3c', 1], ['#463d31', 0.65]]) {
        g.fillStyle = c
        g.beginPath()
        g.ellipse(x, y, r * k, r * k * 0.7, 0, 0, 7)
        g.fill()
      }
    }
    rows.forEach((r, v) => [...r].forEach((c, u) => {
      if (c !== '#') return
      const x = u * tile, y = v * tile
      rect('#0004', x + 3, y + 5, tile, tile - 2)
      rect('#77756c', x, y - 7, tile, tile + 4)
      rect('#96948a', x, y - 7, tile, 11)
      rect('#5a5850', x + 5, y + 7, 5, 8)
      for (let i = 0; i < 9; i++) rect(['#a9a79b', '#6a685f', '#87857b'][i % 3], x + rand() * 16, y - 7 + rand() * 20, 1 + rand() * 4, 2)
    }))
  }
  const own = ['#3767b0', '#8c3a2e'], light = ['#6b9be0', '#c0654f']
  function draw(g) {
    if (!ground) paint()
    g.drawImage(ground, 0, 0)
    const rect = (c, ...at) => {
      g.fillStyle = c
      g.fillRect(...at)
    }
    const ring = (x, y, r, c, w = 1, part = 1) => {
      g.strokeStyle = c
      g.lineWidth = w
      g.beginPath()
      g.ellipse(x, y, r, r * 0.6, 0, -Math.PI / 2, -Math.PI / 2 + part * 2 * Math.PI)
      g.stroke()
    }
    bases.forEach((b, side) => ring(b.x * tile, b.y * tile, 34, own[side] + 'a0', 1.5))
    for (const b of beacons) {
      const x = b.x * tile, y = b.y * tile
      ring(x, y, 20, '#0005', 3)
      if (b.side > -1) ring(x, y, 20, light[b.side], 2, max(0.02, b.hold))
      rect('#2e2c29', x - 4, y - 3, 8, 6)
      rect('#b9b3a2', x - 1, y - 22, 2, 20)
      const wave = sin(time * 4 + x) * 1.2
      rect(b.side < 0 ? '#c9c4b3' : own[b.side], x + 1, y - 22 + wave * 0.3, 11, 7)
      rect('#fff4', x + 1, y - 22 + wave * 0.3, 11, 2)
    }
    if (flag) ring(flag.x * tile, flag.y * tile, 6 + flag.time * 9, '#d9f0a0', 1.5)
    if (chosen && !chosen.away) ring(chosen.x * tile, chosen.y * tile + 2, 13, '#d9f0a0', 1.5)
    for (const s of all.filter(s => !s.away).sort((a, b) => a.y - b.y)) {
      const many = ceil(s.health / 25)
      for (let k = 0; k < many; k++) {
        const x = s.x * tile + [-6, 5, -1, 8][k], y = s.y * tile + [-2, -4, 4, 3][k], walk = s.way.length ? sin(time * 11 + k * 2) * 1.3 : 0, left = cos(s.face) < 0 ? -1 : 1
        rect('#0005', x - 4, y + 3, 9, 2)
        rect('#2b2d31', x - 2, y + walk * 0.5, 2, 4)
        rect('#2b2d31', x + 1, y - walk * 0.5, 2, 4)
        rect(own[s.side], x - 2, y - 6, 5, 6)
        // Broad round shoulders make them.
        rect(light[s.side], x - 4, y - 7, 3, 4)
        rect(light[s.side], x + 2, y - 7, 3, 4)
        rect('#d9d4c4', x - 1, y - 9, 3, 3)
        rect('#1d1f22', x + (left > 0 ? 1 : -4), y - 3, 5, 2)
        if (s.at && (s.fire * 5 + k * 0.7) % 1 < 0.25) {
          rect('#ffe28a', x + left * 5 + (left > 0 ? 0 : 1), y - 3, 2, 2)
          g.strokeStyle = '#ffe9a566'
          g.lineWidth = 1
          g.beginPath()
          g.moveTo(x + left * 6, y - 2)
          g.lineTo(s.at.x * tile, s.at.y * tile - 3)
          g.stroke()
        }
      }
      rect('#1a1a1a', s.x * tile - 9, s.y * tile - 16, 18, 3)
      rect(light[s.side], s.x * tile - 8, s.y * tile - 15, 16 * s.health / 100, 1)
    }
    if (cursor.on) {
      const x = cursor.x * tile, y = cursor.y * tile
      rect('#fff', x - 5, y, 11, 1)
      rect('#fff', x, y - 5, 1, 11)
    }
  }
  return {
    step, draw, point, all, beacons, points, order,
    // Where on the field a press on the picture falls.
    press: (x, y) => point(x / tile, y / tile),
    get state() { return state }, get chosen() { return chosen }, get score() { return floor(time) },
    status: () => tr('Синие ', 'Blue ') + floor(points[0]) + ' · ' + tr('Красные ', 'Red ') + floor(points[1]) + ' · ' + tr('до ', 'first to ') + goal,
  }
}
