// Two small games seen through the player's eyes, for the computer in the study.
// One goes through an underground laboratory with a crowbar. The other crosses an
// evening town with a tool that pulls things in and throws them. Every room,
// picture and creature here is made for this town.
import { tr } from './language.js'

const { abs, atan2, cos, floor, hypot, max, min, PI, sin } = Math
export const screen = { wide: 320, tall: 200 }
const reach = 1.25, thick = 0.22

const plans = {
  lab: {
    rows: [
      '####################',
      '#..c#......#...h..c#',
      '#...#..cc..#.......#',
      '#...+......+..tt...#',
      '#s..#...h..#.......#',
      '##+###+#####+###+###',
      '#......#....c..#...#',
      '#..h...+.......#.c.#',
      '#......#..h....+...#',
      '#.c....#.......#.h.#',
      '#####+####+#####+###',
      '#c....h..#....t....#',
      '#........+.h.......L',
      '#..tt....#.....c...#',
      '####################',
    ],
    ceiling: ['#2b3432', '#59625e'], floor: ['#6d6a5e', '#34332e'], dark: 13,
  },
  town: {
    rows: [
      '%%%%%%%%%%%%%%%%%%%%',
      '%s..b....%%....h...%',
      '%........%%..b.....%',
      '%..%%%%......%%%%..%',
      '%..%%%%..h...%%%%..%',
      '%....b.......%%%%..%',
      '%=====..=====...b..%',
      '%...h..........h...%',
      '%.b....%%%%%.......%',
      '%......%%%%%..b.%%%%',
      '%..h...%%%%%....%%%%',
      '%....b........h....G',
      '%.........b........%',
      '%%%%%%%%%%%%%%%%%%%%',
    ],
    ceiling: ['#3b4a78', '#f0a567'], floor: ['#7d6a50', '#38322b'], dark: 15,
  },
}
const solid = c => c !== '.' && c !== '+'

// The first wall from (x, y) along (dx, dy): how far, which one, and where across it.
export function cast(rows, x, y, dx, dy, far = 40) {
  let u = floor(x), v = floor(y), side = 0
  const su = dx < 0 ? -1 : 1, sv = dy < 0 ? -1 : 1, lu = abs(1 / dx), lv = abs(1 / dy)
  let tu = (dx < 0 ? x - u : u + 1 - x) * lu, tv = (dy < 0 ? y - v : v + 1 - y) * lv
  for (;;) {
    const away = min(tu, tv)
    if (tu < tv) {
      u += su
      tu += lu
      side = 0
    } else {
      v += sv
      tv += lv
      side = 1
    }
    const cell = rows[v]?.[u] ?? '#'
    if (solid(cell) || away > far) {
      const at = side ? x + dx * away : y + dy * away
      return { away, side, cell, across: at - floor(at) }
    }
  }
}

export function rooms(kind, random = Math.random) {
  const plan = plans[kind], lab = kind === 'lab', things = [], rows = plan.rows.map(r => r.replace(/[a-z]/g, '.'))
  const me = { x: 1.5, y: 1.5, a: 0.5, health: 100, swing: 0, step: 0, hurt: 0 }
  let state = 'play', held = null, found = 0, down = 0, struck = false, time = 0
  plan.rows.forEach((r, y) => [...r].forEach((c, x) => {
    const at = { x: x + 0.5, y: y + 0.5 }
    if (c === 's') Object.assign(me, at)
    else if (c === 'c') things.push({ kind: 'crate', ...at, left: 2 })
    else if (c === 'b') things.push({ kind: 'barrel', ...at })
    else if (c === 'h') things.push({ kind: 'hopper', ...at, wait: 0.6 + random(), jump: 0 })
    else if (c === 't') things.push({ kind: 'tank', ...at })
  }))
  // Every other crate has a battery inside, and there are always four.
  const crates = things.filter(t => t.kind === 'crate')
  crates.forEach((c, i) => { c.battery = i % 2 === 0 })
  const need = lab ? min(4, crates.filter(c => c.battery).length) : things.filter(t => t.kind === 'hopper').length
  const blocks = t => t.kind === 'crate' || t.kind === 'barrel' || t.kind === 'tank'
  const wall = (x, y) => solid(rows[floor(y)]?.[floor(x)] ?? '#')
  function open(x, y, r) {
    for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) if (wall(x + a, y + b)) return false
    return true
  }
  function free(x, y, r, but) {
    return open(x, y, r) && !things.some(t => t !== but && t !== held && !t.fly && blocks(t) && hypot(t.x - x, t.y - y) < r + 0.28)
  }
  function move(o, dx, dy, r = thick) {
    const fits = o === held ? open : free
    const n = Math.ceil(hypot(dx, dy) / 0.15) || 1
    let moved = true
    for (let i = 0; i < n; i++) {
      if (fits(o.x + dx / n, o.y, r, o)) o.x += dx / n
      else moved = false
      if (fits(o.x, o.y + dy / n, r, o)) o.y += dy / n
      else moved = false
    }
    return moved
  }
  // The tool can hold a barrel right against us at a wall. Let it roll
  // aside on release. The single square at the gate must stay open too.
  function settle(t) {
    const clear = (x, y) => rows[floor(y)]?.[floor(x) + 1] !== 'G' &&
      hypot(me.x - x, me.y - y) >= thick + .28 && free(x, y, .2, t)
    if (clear(t.x, t.y)) return true
    const from = hypot(me.x - t.x, me.y - t.y) < thick + .28 ? me : t
    for (const d of [.6, .9, 1.2]) for (let k = 0; k < 16; k++) {
      const a = me.a + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * PI / 8
      const x = from.x + d * cos(a), y = from.y + d * sin(a)
      if (!clear(x, y) || cast(rows, from.x, from.y, cos(a), sin(a)).away < d) continue
      Object.assign(t, { x, y })
      return true
    }
    return false
  }
  const sees = (a, b) => {
    const d = hypot(b.x - a.x, b.y - a.y) || 1e-6
    return cast(rows, a.x, a.y, (b.x - a.x) / d || 1e-9, (b.y - a.y) / d || 1e-9).away > d - 0.3
  }
  // The nearest thing ahead within `far`, no further aside than `wide`.
  function ahead(far, wide, wanted) {
    let best, near = far
    for (const t of things) {
      const d = hypot(t.x - me.x, t.y - me.y), aside = atan2(sin(atan2(t.y - me.y, t.x - me.x) - me.a), cos(atan2(t.y - me.y, t.x - me.x) - me.a))
      if (wanted(t) && d < near && abs(aside) < wide + 0.25 / max(d, 0.4) && sees(me, t)) {
        best = t
        near = d
      }
    }
    return best
  }
  const remove = t => things.splice(things.indexOf(t), 1)
  function knock(t) {
    if (t.kind === 'hopper') {
      remove(t)
      down++
    } else if (t.kind === 'crate' && --t.left <= 0) {
      remove(t)
      if (t.battery) things.push({ kind: 'battery', x: t.x, y: t.y })
    }
  }

  function step(dt, { x = 0, y = 0, turn = 0, act, second } = {}) {
    if (state !== 'play') return
    time += dt
    me.a += x * 2.6 * dt + turn
    const go = y * (y < 0 ? 1.7 : 2.7) * dt
    if (go) {
      move(me, cos(me.a) * go, sin(me.a) * go)
      me.step += abs(go)
    }
    me.hurt = max(0, me.hurt - dt * 2)
    if (lab) {
      if (act && !me.swing) {
        me.swing = 0.36
        struck = false
      }
      me.swing = max(0, me.swing - dt)
      if (!struck && me.swing && me.swing < 0.24) {
        struck = true
        const t = ahead(reach, 0.35, t => t.kind === 'crate' || t.kind === 'hopper')
        if (t) knock(t)
      }
    } else {
      if (second) {
        if (held) {
          if (settle(held)) held = null
        } else held = ahead(5, 0.18, t => t.kind === 'barrel' && !t.fly) ?? null
      }
      if (held) {
        // It comes to the tool and hangs in front of it.
        const far = min(0.85, cast(rows, me.x, me.y, cos(me.a), sin(me.a)).away - 0.25), pull = min(1, dt * 9)
        // Lift over the other barrels. At a corner pull it in close
        // before reaching past the wall again.
        const dx = (me.x + cos(me.a) * far - held.x) * pull, dy = (me.y + sin(me.a) * far - held.y) * pull
        if (open(held.x + dx, held.y + dy, .2)) move(held, dx, dy, .2)
        else move(held, (me.x - held.x) * pull, (me.y - held.y) * pull, .2)
        if (act) {
          held.fly = { x: cos(me.a) * 11, y: sin(me.a) * 11 }
          me.swing = 0.25
          held = null
        }
      }
      me.swing = max(0, me.swing - dt)
      for (const t of things.filter(t => t.fly)) {
        const n = 4
        for (let i = 0; i < n && t.fly; i++) {
          const hit = things.find(o => o.kind === 'hopper' && hypot(o.x - t.x, o.y - t.y) < 0.5)
          if (hit) knock(hit)
          const x = t.x + t.fly.x * dt / n, y = t.y + t.fly.y * dt / n
          if (!free(x, y, .2, t) || hypot(t.fly.x, t.fly.y) < 1) t.fly = null
          else Object.assign(t, { x, y })
          if (t.fly) t.fly = { x: t.fly.x * (1 - 1.1 * dt / n), y: t.fly.y * (1 - 1.1 * dt / n) }
        }
        // Against a packed corner the shot can stop at our feet with
        // nowhere to roll. Keep it on the tool so we can try another way.
        if (!t.fly && !settle(t) && !held && hypot(me.x - t.x, me.y - t.y) < thick + .28) held = t
      }
    }
    for (const t of things.filter(t => t.kind === 'hopper')) {
      const d = hypot(me.x - t.x, me.y - t.y)
      if (t.jump > 0) {
        t.jump -= dt
        move(t, t.dx * dt * 2.9, t.dy * dt * 2.9, 0.15)
        if (d < 0.5 && !t.bit) {
          t.bit = true
          me.health = max(0, me.health - 12)
          me.hurt = 1
        }
      } else if (d < 6 && sees(t, me) && (t.wait -= dt) < 0) {
        const lean = (random() - 0.5) * 0.5, a = atan2(me.y - t.y, me.x - t.x) + lean
        Object.assign(t, { jump: 0.45, wait: 0.9 + random() * 0.8, dx: cos(a), dy: sin(a), bit: false })
      }
    }
    for (const t of things.filter(t => t.kind === 'battery')) if (hypot(t.x - me.x, t.y - me.y) < 0.55) {
      remove(t)
      found++
      me.health = min(100, me.health + 20)
    }
    if (!me.health) state = 'lost'
    const gate = cast(rows, me.x, me.y, 1, 1e-9)
    if ((lab ? found : down) >= need && 'LG'.includes(gate.cell) && gate.away < 0.9) state = 'won'
  }

  // Pictures of 64 × 64, painted once.
  let art
  function paint() {
    let seed = lab ? 811 : 2311
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const sheet = draw => {
      const c = document.createElement('canvas')
      c.width = c.height = 64
      const g = c.getContext('2d'), box = (colour, ...at) => {
        g.fillStyle = colour
        g.fillRect(...at)
      }
      draw(box, g)
      return c
    }
    const grain = (box, n, tones, h = 64) => { for (let i = 0; i < n; i++) box(tones[(rand() * tones.length) | 0], (rand() * 64) | 0, (rand() * h) | 0, 1 + (rand() * 2 | 0), 1) }
    const round = (g, colour, x, y, a, b) => {
      g.fillStyle = colour
      g.beginPath()
      g.ellipse(x, y, a, b, 0, 0, 7)
      g.fill()
    }
    art = {
      '#': sheet(box => {
        box('#8d938d', 0, 0, 64, 64)
        grain(box, 420, ['#868c86', '#969c95', '#7c827d'])
        box('#5e6662', 0, 0, 64, 4)
        box('#a86f2c', 0, 34, 64, 5)
        box('#6d7570', 0, 39, 64, 1)
        box('#565d5a', 0, 58, 64, 6)
        box('#6f7672', 31, 4, 1, 54)
      }),
      L: sheet(box => {
        box('#3a4144', 0, 0, 64, 64)
        for (const x of [5, 33]) {
          box('#9aa4a6', x, 6, 26, 58)
          box('#b7bfc0', x, 6, 2, 58)
        }
        for (let i = 0; i < 8; i++) box(i % 2 ? '#22262a' : '#d9b233', i * 8, 0, 8, 5)
        box('#7fe07a', 29, 28, 6, 6)
      }),
      '%': sheet(box => {
        box('#b99a72', 0, 0, 64, 64)
        grain(box, 380, ['#b19168', '#c3a57e', '#a5865f'])
        box('#6f4b36', 0, 0, 64, 5)
        for (const x of [8, 38]) {
          box('#e8ddc6', x, 14, 18, 25)
          box('#2d3340', x + 2, 16, 14, 21)
          box('#e8ddc6', x + 8, 16, 2, 21)
          if (x > 20) box('#f3c765', x + 2, 16, 6, 10)
        }
        box('#7a6954', 0, 55, 64, 9)
      }),
      '=': sheet(box => {
        for (let x = 0; x < 64; x += 8) {
          box(['#7a6a55', '#857560', '#6e5f4c'][(x / 8) % 3], x, 18, 7, 46)
          box('#4a4036', x + 7, 20, 1, 44)
        }
        box('#5d5040', 0, 28, 64, 3)
      }),
      G: sheet(box => {
        box('#4b5a4a', 0, 0, 64, 64)
        for (let x = 2; x < 64; x += 10) box('#5f7160', x, 4, 7, 60)
        box('#d8d3c0', 20, 24, 24, 9)
      }),
      crate: sheet(box => {
        box('#8a6a3e', 6, 16, 52, 48)
        for (let y = 20; y < 62; y += 9) box('#a9834f', 9, y, 46, 7)
        box('#74572f', 6, 16, 4, 48)
        box('#74572f', 54, 16, 4, 48)
        box('#5f4725', 6, 16, 52, 3)
        box('#c9b48a', 24, 34, 16, 9)
      }),
      barrel: sheet((box, g) => {
        box('#39627c', 15, 14, 34, 48)
        box('#4d7d9a', 19, 14, 6, 48)
        box('#294a5f', 42, 14, 7, 48)
        round(g, '#5b8ba6', 32, 14, 17, 4)
        round(g, '#294a5f', 32, 61, 17, 3)
        for (const y of [28, 45]) box('#23404f', 15, y, 34, 2)
        box('#a4572e', 26, 33, 9, 5)
      }),
      tank: sheet((box, g) => {
        box('#4d5854', 14, 2, 36, 8)
        box('#4d5854', 14, 56, 36, 8)
        box('#4fae72', 17, 10, 30, 46)
        box('#7fd79b', 20, 10, 5, 46)
        for (const [x, y] of [[30, 20], [37, 33], [28, 44], [40, 17]]) round(g, '#b5f2c4', x, y, 2, 2)
      }),
      battery: sheet(box => {
        box('#d77f28', 24, 44, 16, 18)
        box('#f3a94a', 26, 44, 3, 18)
        box('#3b3f43', 27, 40, 10, 4)
        box('#2c2f33', 24, 51, 16, 4)
      }),
      // A round thing on four legs that hops: more hedgehog than monster.
      hopper: sheet((box, g) => {
        for (const x of [15, 24, 39, 48]) box('#7a5a3d', x, 52, 3, 11)
        round(g, '#a67c55', 32, 47, 18, 11)
        round(g, '#c09669', 30, 43, 12, 6)
        for (let i = 0; i < 9; i++) box('#6d4d33', 17 + i * 3.5, 34 + abs(4 - i), 2, 5)
        box('#231a14', 22, 47, 4, 4)
        box('#231a14', 36, 47, 4, 4)
        box('#f3ead8', 23, 47, 1, 1)
        box('#f3ead8', 37, 47, 1, 1)
      }),
    }
  }
  const depth = new Float32Array(screen.wide / 2)
  function draw(g) {
    if (!art) paint()
    const { wide, tall } = screen, half = tall / 2 + sin(me.step * 7) * 1.5, zoom = 175
    const wash = (from, to, [a, b]) => {
      const f = g.createLinearGradient(0, from, 0, to)
      f.addColorStop(0, a)
      f.addColorStop(1, b)
      g.fillStyle = f
      g.fillRect(0, from, wide, to - from)
    }
    g.imageSmoothingEnabled = false
    wash(0, half, plan.ceiling)
    wash(half, tall, plan.floor)
    if (!lab) {
      // Far roofs and bare trees against the evening sky.
      g.fillStyle = '#7b5a63'
      for (let i = 0; i < 26; i++) {
        const a = atan2(sin(i / 26 * 2 * PI - me.a), cos(i / 26 * 2 * PI - me.a)), x = wide / 2 + a * zoom
        g.fillRect(x, half - 9 - (i * 37 % 11), i % 3 ? 17 : 2, 22)
      }
    }
    for (let i = 0; i < depth.length; i++) {
      const lean = (i * 2 + 1 - wide / 2) / zoom, dx = cos(me.a) - sin(me.a) * lean, dy = sin(me.a) + cos(me.a) * lean
      const { away, side, cell, across } = cast(rows, me.x, me.y, dx || 1e-9, dy || 1e-9), high = zoom / max(away, 0.05)
      depth[i] = away
      g.drawImage(art[cell] ?? art['#'], floor(across * 64), 0, 1, 64, i * 2, half - high / 2, 2, high)
      const shade = min(0.86, away / plan.dark + side * 0.16)
      g.fillStyle = lab ? `rgba(8,12,12,${shade})` : `rgba(58,40,48,${shade * 0.8})`
      g.fillRect(i * 2, half - high / 2 - 1, 2, high + 2)
    }
    const seen = things.map(t => {
      const dx = t.x - me.x, dy = t.y - me.y
      return { t, z: dx * cos(me.a) + dy * sin(me.a), u: -dx * sin(me.a) + dy * cos(me.a) }
    }).filter(v => v.z > 0.2).sort((a, b) => b.z - a.z)
    for (const { t, z, u } of seen) {
      const high = zoom / z * (t.kind === 'tank' ? 0.95 : 0.62), hop = t.jump > 0 ? sin(t.jump / 0.45 * PI) * 0.3 : t === held || t.fly ? 0.22 : 0
      const left = wide / 2 + u / z * zoom - high / 2, top = half + zoom / z * (0.5 - hop) - high
      for (let i = max(0, floor(left / 2)); i < min(depth.length, (left + high) / 2); i++) if (depth[i] > z) {
        const at = floor((i * 2 - left) / high * 64)
        if (at >= 0 && at < 64) g.drawImage(art[t.kind], at, 0, 1, 64, i * 2, top, 2, high)
      }
    }
    const sway = sin(me.step * 3.5) * 4, box = (colour, ...at) => {
      g.fillStyle = colour
      g.fillRect(...at)
    }
    g.save()
    if (lab) {
      // The crowbar, in a work glove.
      const s = me.swing ? sin(me.swing / 0.36 * PI) : 0
      g.translate(236 + sway - s * 70, 206 + abs(sway) - s * 26)
      g.rotate(-0.32 - s * 0.95)
      box('#7d2a22', -5, -104, 10, 100)
      box('#a83c30', -5, -104, 3, 100)
      box('#7d2a22', -5, -112, 24, 9)
      box('#c9c3b8', 15, -112, 9, 13)
      box('#39424a', -12, -34, 25, 34)
      box('#4b5660', -12, -34, 8, 34)
    } else {
      const s = me.swing * 40
      g.translate(212 + sway, 206 + abs(sway) + s)
      box('#4a5157', -20, -46, 44, 46)
      box('#6b747b', -20, -46, 44, 7)
      box('#30363b', -7, -66, 18, 24)
      box(held ? '#ffd39a' : '#d9842f', -4, -72, 12, 9)
      for (const x of [-22, 20]) box('#8b949a', x, -70, 6, 28)
      box('#39424a', 18, -24, 26, 24)
    }
    g.restore()
    if (me.hurt) box(`rgba(170,30,20,${me.hurt * 0.3})`, 0, 0, wide, tall)
    box('#e9dfc288', wide / 2 - 1, tall / 2 - 1, 2, 2)
  }
  return {
    step, draw, me, things, rows, need,
    get state() { return state },
    get held() { return held },
    get score() { return Math.round(time) },
    status: () => tr('Здоровье ', 'Health ') + me.health + ' · ' + (lab ? tr('Батареи ', 'Batteries ') + min(found, need) + '/' + need
      + (found >= need ? tr(' · идите к лифту', ' · go to the lift') : '') : tr('Прыгуны ', 'Hoppers ') + down + '/' + need + (down >= need ? tr(' · идите к воротам', ' · go to the gate') : '')),
  }
}
