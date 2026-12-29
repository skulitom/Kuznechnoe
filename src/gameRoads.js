// Two small driving games for the computer in the study: a town seen from the
// roof tops, with errands from its pay phones, and a long road into the evening.
import { tr } from './language.js'

const { abs, atan2, cos, floor, hypot, max, min, PI, round, sin } = Math
const wide = 320, tall = 200
const dice = seed => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const turnTo = (a, b) => atan2(sin(b - a), cos(b - a))

// A town of square blocks. Streets run along every multiple of `block`.
export const block = 100, street = 26, size = 6
const span = block * size
export function plots() {
  const rand = dice(5119), list = []
  for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) {
    const x = u * block + street / 2 + 7, y = v * block + street / 2 + 7, w = block - street - 14, park = (u * 3 + v * 5) % 7 === 0
    if (park) list.push({ x, y, w, h: w, park, trees: Array.from({ length: 7 }, () => [x + rand() * w, y + rand() * w, 4 + rand() * 4]) })
    else {
      const cut = 0.4 + rand() * 0.25, tint = () => ['#8c7462', '#6f7d86', '#9a8a6c', '#7a6a78', '#7e8b74', '#a2765c'][(rand() * 6) | 0]
      if (rand() < 0.5) list.push({ x, y, w: w * cut - 3, h: w, up: 0.12 + rand() * 0.3, c: tint() }, { x: x + w * cut + 3, y, w: w * (1 - cut) - 3, h: w, up: 0.12 + rand() * 0.3, c: tint() })
      else list.push({ x, y, w, h: w * cut - 3, up: 0.12 + rand() * 0.3, c: tint() }, { x, y: y + w * cut + 3, w, h: w * (1 - cut) - 3, up: 0.12 + rand() * 0.3, c: tint() })
    }
  }
  return list
}

export function roofTops(random = Math.random) {
  const houses = plots(), walls = houses.filter(h => !h.park), cars = []
  const me = { x: 3 * block - 18, y: 3 * block + 30, a: 0, car: null, step: 0 }
  const goal = 5, errandTime = 48
  let state = 'play', time = 0, money = 0, done = 0, errand = null, notice = 0
  const paint = ['#b5352a', '#e2b23a', '#3b6fb0', '#d8d5cc', '#3f7d4f', '#7a4a86', '#23272d']
  for (let i = 0; i < 22; i++) {
    const along = i % 2, road = 1 + floor(random() * (size - 1)), dir = random() < 0.5 ? 1 : -1, at = 6 + random() * (span - 12)
    cars.push({ ...(along ? { x: at, y: road * block + dir * 6 } : { x: road * block - dir * 6, y: at }), a: along ? (dir > 0 ? 0 : PI) : dir * PI / 2, v: 0, c: paint[i % paint.length], goes: true, kind: i % 5 === 1 ? 'van' : 'car' })
  }
  // One stands ready by the pavement at the start.
  cars.push({ x: 3 * block - 7, y: 3 * block + 40, a: PI / 2, v: 0, c: '#d9822b', goes: false, kind: 'car' })
  const phones = [[3, 3], [1, 2], [5, 1], [4, 5], [2, 4]].map(([u, v]) => ({ x: u * block + street / 2 + 3, y: v * block + street / 2 + 3 }))
  const inside = (x, y, r) => x < r || y < r || x > span - r || y > span - r || walls.some(h => x > h.x - r && x < h.x + h.w + r && y > h.y - r && y < h.y + h.h + r)
  const phone = () => phones[done % phones.length]
  function take() {
    const from = phone()
    let to
    do to = { x: (1 + floor(random() * (size - 1))) * block, y: (1 + floor(random() * (size - 1))) * block + block / 2 }
    while (hypot(to.x - from.x, to.y - from.y) < 170 || to.y > span - 20)
    errand = { ...to, left: errandTime }
  }
  // Slide along the wall when only one way is blocked. The car must never be put
  // into a wall, because from there it could not drive out again.
  function shift(c, x, y) {
    const free = !inside(x, y, 6)
    if (free) Object.assign(c, { x, y })
    else if (!inside(x, c.y, 6)) c.x = x
    else if (!inside(c.x, y, 6)) c.y = y
    return free
  }
  function drive(c, gas, turn, dt) {
    c.v += gas * (gas * c.v < 0 ? 190 : 95) * dt
    c.v -= c.v * (gas ? 0.55 : 1.4) * dt
    c.v = max(-45, min(150, c.v))
    c.a += turn * dt * 2.9 * max(-1, min(1, c.v / 42))
    if (!shift(c, c.x + cos(c.a) * c.v * dt, c.y + sin(c.a) * c.v * dt)) c.v *= 1 - min(1, 5 * dt)
  }
  function traffic(c, dt) {
    const ux = cos(c.a), uy = sin(c.a)
    const others = [...cars, me.car ? null : me]
    const blocked = others.some(o => {
      if (!o || o === c) return false
      const f = (o.x - c.x) * ux + (o.y - c.y) * uy, s = abs((o.y - c.y) * ux - (o.x - c.x) * uy)
      return f > 0 && f < 26 && s < 7
    })
    // Nobody waits for ever at a crossing: after a moment the car squeezes through.
    c.wait = blocked ? (c.wait ?? 0) + dt : max(0, (c.wait ?? 0) - dt * 0.5)
    const held = blocked && c.wait < 1.6 + (c.x + c.y) % 1
    c.v += ((held ? 0 : 38) - c.v) * min(1, dt * (held ? 6 : 1.6))
    const along = abs(ux) > 0.5, before = along ? c.x : c.y
    c.x += round(ux) * c.v * dt
    c.y += round(uy) * c.v * dt
    // Only the inside lane of the outer street is on the map. Follow it clockwise.
    const now = along ? c.x : c.y, line = round(before / block) * block
    if (now <= 6 || now >= span - 6) {
      const low = now <= 6, lane = low ? 6 : span - 6
      if (along) Object.assign(c, { a: low ? -PI / 2 : PI / 2, x: lane })
      else Object.assign(c, { a: low ? 0 : PI, y: lane })
    } else if ((before - line) * (now - line) < 0 || before === line) {
      const pick = random()
      if (pick < 0.45) {
        const cross = round((along ? c.y : c.x) / block), sign = cross <= 1 ? 1 : cross >= size - 1 ? -1 : pick < 0.22 ? 1 : -1
        if (along) Object.assign(c, { a: sign * PI / 2, x: line - sign * 6 })
        else Object.assign(c, { a: sign > 0 ? 0 : PI, y: line + sign * 6 })
      }
    }
  }
  function step(dt, { x = 0, y = 0, act, second } = {}) {
    if (state !== 'play') return
    time += dt
    notice = max(0, notice - dt)
    if (act || second) {
      if (me.car) {
        // Out by whichever side is free.
        const c = me.car
        for (const side of [-PI / 2, PI / 2, PI, 0]) {
          const px = c.x + cos(c.a + side) * 12, py = c.y + sin(c.a + side) * 12
          if (inside(px, py, 2.5)) continue
          Object.assign(me, { x: px, y: py, car: null, a: c.a })
          c.goes = false
          c.v = 0
          break
        }
      } else {
        const near = cars.reduce((a, c) => (hypot(c.x - me.x, c.y - me.y) < (a ? hypot(a.x - me.x, a.y - me.y) : 22) ? c : a), null)
        if (near) {
          me.car = near
          // Always start driving within the map.
          Object.assign(near, { goes: false, x: max(6, min(span - 6, near.x)), y: max(6, min(span - 6, near.y)) })
        }
      }
    }
    if (me.car) {
      const c = me.car
      drive(c, y, x, dt)
      for (const o of cars) if (o !== c && hypot(o.x - c.x, o.y - c.y) < 13) {
        const a = atan2(o.y - c.y, o.x - c.x), push = 13 - hypot(o.x - c.x, o.y - c.y)
        if (!inside(o.x + cos(a) * push, o.y + sin(a) * push, 6)) {
          o.x += cos(a) * push
          o.y += sin(a) * push
        } else shift(c, c.x - cos(a) * push, c.y - sin(a) * push)
        c.v *= 0.9
        o.goes = false
      }
      Object.assign(me, { x: c.x, y: c.y })
    } else {
      me.a += x * 3.6 * dt
      const go = y * (y < 0 ? 22 : 40) * dt, nx = me.x + cos(me.a) * go, ny = me.y + sin(me.a) * go
      if (!inside(nx, me.y, 2.5)) me.x = nx
      if (!inside(me.x, ny, 2.5)) me.y = ny
      me.step += abs(go)
    }
    for (const c of cars) if (c.goes) traffic(c, dt)
    if (!errand) {
      if (hypot(phone().x - me.x, phone().y - me.y) < 17) take()
    } else {
      errand.left -= dt
      if (hypot(errand.x - me.x, errand.y - me.y) < 17) {
        money += 200 + round(errand.left) * 10
        done++
        errand = null
        notice = 2.5
        if (done >= goal) state = 'won'
      } else if (errand.left <= 0) errand = null
    }
  }
  function draw(g) {
    const rect = (c, x, y, w, h) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    // The view rises with speed.
    const fast = me.car ? min(1, abs(me.car.v) / 150) : 0, zoom = 1.75 - fast * 0.5
    const ox = me.x, oy = me.y, X = x => (x - ox) * zoom + wide / 2, Y = y => (y - oy) * zoom + tall / 2
    rect('#3c5a36', 0, 0, wide, tall)
    rect('#55585c', X(0), Y(0), span * zoom, span * zoom)
    for (let v = 0; v < size; v++) for (let u = 0; u < size; u++) rect('#8f8f88', X(u * block + street / 2), Y(v * block + street / 2), (block - street) * zoom, (block - street) * zoom)
    for (let k = 1; k < size; k++) for (let i = 0; i < span; i += 14) if (abs(i % block - 7) > 14 && abs(i % block - 93) > 8) {
      rect('#c9c6b4', X(k * block) - 0.5, Y(i), 1, 7 * zoom)
      rect('#c9c6b4', X(i), Y(k * block) - 0.5, 7 * zoom, 1)
    }
    const near = h => X(h.x + h.w) > -90 && X(h.x) < wide + 90 && Y(h.y + h.h) > -90 && Y(h.y) < tall + 90
    for (const h of houses) if (h.park && near(h)) rect('#5c8a45', X(h.x), Y(h.y), h.w * zoom, h.h * zoom)
    const mark = (at, c) => {
      const r = (9 + 2 * sin(time * 6)) * zoom
      g.strokeStyle = c
      g.lineWidth = 2
      g.beginPath()
      g.arc(X(at.x), Y(at.y), r, 0, 7)
      g.stroke()
    }
    for (const p of phones) {
      rect('#2c3f73', X(p.x) - 4, Y(p.y) - 4, 8, 8)
      rect('#a9c4e4', X(p.x) - 2, Y(p.y) - 2, 4, 4)
    }
    if (errand) mark(errand, '#ffe14d')
    else mark(phone(), '#7dff8a')
    const turned = (o, draw) => {
      g.save()
      g.translate(X(o.x), Y(o.y))
      g.rotate(o.a)
      g.scale(zoom, zoom)
      draw()
      g.restore()
    }
    for (const c of cars) if (X(c.x) > -30 && X(c.x) < wide + 30 && Y(c.y) > -30 && Y(c.y) < tall + 30) turned(c, () => {
      const l = c.kind === 'van' ? 11 : 9
      rect('#0005', -l + 1, -4, 2 * l, 10)
      rect(c.c, -l, -5, 2 * l, 10)
      rect('#ffffff28', -l, -5, 2 * l, 2)
      rect('#1b2530', c.kind === 'van' ? 4 : 2, -4, 3, 8)
      if (c.kind === 'car') rect('#1b2530', -6, -4, 2, 8)
      rect('#fff3b8', l - 1, -4, 1, 2)
      rect('#fff3b8', l - 1, 2, 1, 2)
      rect('#c62a1f', -l, -4, 1, 2)
      rect('#c62a1f', -l, 2, 1, 2)
    })
    if (!me.car) turned(me, () => {
      const s = sin(me.step * 0.5) * 1.6
      rect('#28324a', -1 + s, -2.4, 2.4, 1.8)
      rect('#28324a', -1 - s, 0.8, 2.4, 1.8)
      rect('#c24a35', -1.4, -3.2, 2.8, 6.4)
      rect('#e3b98f', -1.2, -1.3, 2.6, 2.6)
      rect('#4d3521', -1.4, -1.3, 1.5, 2.6)
    })
    // Roofs lean away from the middle of the view, the further out the more.
    const lift = (x, y, up) => [wide / 2 + (X(x) - wide / 2) * (1 + up), tall / 2 + (Y(y) - tall / 2) * (1 + up)]
    const face = (c, ...p) => {
      g.fillStyle = c
      g.beginPath()
      p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
      g.fill()
    }
    for (const h of houses) if (near(h)) {
      if (h.park) {
        for (const [x, y, r] of h.trees) for (const [up, c, k] of [[0, '#2c4a26', 1], [0.08, '#3f6b33', 1], [0.14, '#578a43', 0.6]]) {
          const [a, b] = lift(x, y, up)
          g.fillStyle = c
          g.beginPath()
          g.arc(a, b, r * k * zoom, 0, 7)
          g.fill()
        }
        continue
      }
      const a = [h.x, h.y], b = [h.x + h.w, h.y], c = [h.x + h.w, h.y + h.h], d = [h.x, h.y + h.h]
      const low = p => [X(p[0]), Y(p[1])], high = p => lift(...p, h.up)
      if (Y(h.y) > tall / 2) face('#5b4f47', low(a), low(b), high(b), high(a))
      if (Y(h.y + h.h) < tall / 2) face('#4a413c', low(d), low(c), high(c), high(d))
      if (X(h.x) > wide / 2) face('#6a5d53', low(a), low(d), high(d), high(a))
      if (X(h.x + h.w) < wide / 2) face('#54493f', low(b), low(c), high(c), high(b))
      face(h.c, high(a), high(b), high(c), high(d))
      const [x, y] = high(a), [x2, y2] = high(c)
      g.strokeStyle = '#0003'
      g.lineWidth = 1
      g.strokeRect(x + 2.5, y + 2.5, x2 - x - 5, y2 - y - 5)
      rect('#0000002e', x + (x2 - x) * 0.25, y + (y2 - y) * 0.3, 9, 7)
      rect('#ffffff22', x + (x2 - x) * 0.65, y + (y2 - y) * 0.6, 6, 6)
    }
    // An arrow at the edge of the view points the way.
    const to = errand ?? phone(), dx = to.x - me.x, dy = to.y - me.y
    if (hypot(dx, dy) > 55) {
      const a = atan2(dy, dx)
      g.save()
      g.translate(wide / 2 + cos(a) * 62, tall / 2 + sin(a) * 62)
      g.rotate(a)
      face('#1b1b1b', [11, 0], [-6, -8], [-6, 8])
      face(errand ? '#ffe14d' : '#7dff8a', [8, 0], [-4, -5], [-4, 5])
      g.restore()
    }
    if (notice) {
      g.fillStyle = '#ffe14d'
      g.font = '700 15px Verdana, sans-serif'
      g.textAlign = 'center'
      g.fillText('$ ' + money, wide / 2, 60 - (2.5 - notice) * 9)
    }
  }
  return {
    step, draw, me, cars, phones, inside,
    get state() { return state }, get errand() { return errand }, get done() { return done }, get target() { return errand ?? phone() },
    get score() { return money },
    status: () => '$ ' + money + ' · ' + tr('Поручения ', 'Errands ') + done + '/' + goal + ' · ' + (errand ? tr('к жёлтому кругу, секунд: ', 'to the yellow ring, seconds: ') + Math.ceil(errand.left) : tr('ответьте на звонок', 'answer the phone')),
  }
}

// The long road: bends and hills drawn strip by strip, the way old racing games did.
const strip = 200, view = 90
export function longRoad(random = Math.random) {
  const rand = dice(9203), road = [], lands = ['city', 'wood', 'desert', 'shore']
  let bend = 0, slope = 0, wantBend = 0, wantSlope = 0, height = 0
  const long = 2600
  for (let i = 0; i < long + view; i++) {
    if (i % 70 === 0) {
      wantBend = i < 100 ? 0 : (rand() - 0.5) * 5.4
      wantSlope = (rand() - 0.5) * 74
    }
    bend += (wantBend - bend) * 0.045
    slope += (wantSlope - slope) * 0.045
    height += slope
    height *= 0.996
    road.push({ bend, y: height, land: lands[min(3, floor(i / (long / 4)))], side: i % 7 === 0 ? (rand() < 0.5 ? -1 : 1) * (1.35 + rand() * 1.5) : 0, tall: 0.8 + rand() * 0.7 })
  }
  const others = Array.from({ length: 34 }, (_, i) => ({ at: 90 + i * (long - 160) / 34, x: [-0.5, 0.5][i % 2], v: i % 2 ? 9 + random() * 5 : 15 + random() * 6, c: ['#b5352a', '#3b6fb0', '#d8d5cc', '#e2b23a', '#3f7d4f'][i % 5] }))
  const me = { at: 2, x: 0.5, v: 0, lean: 0, air: 0, vy: 0 }, dusk = 130
  let state = 'play', time = 0, bump = 0
  function step(dt, { x = 0, y = 0, act } = {}) {
    if (state !== 'play') return
    time += dt
    bump = max(0, bump - dt)
    const off = abs(me.x) > 1.06, top = off ? 11 : 31, here = road[floor(me.at)]
    me.v += (y > 0 ? (top - me.v) * 0.55 : y < 0 ? -26 : -5) * dt
    if (me.v > top) me.v -= (me.v - top) * 2.5 * dt
    me.v = max(0, me.v)
    // A hop over whatever lies ahead.
    if (act && !me.air) me.vy = 3.4
    me.vy -= me.air || me.vy ? 9.5 * dt : 0
    me.air = max(0, me.air + me.vy * dt)
    if (!me.air) me.vy = 0
    const grip = min(1, me.v / 9)
    me.lean += (x - me.lean) * min(1, dt * 8)
    me.x += (x * 1.35 * grip - here.bend * (me.v / 31) ** 2 * 0.17) * dt
    me.x = max(-2, min(2, me.x))
    me.at = min(long, me.at + me.v * dt)
    for (const o of others) {
      o.at += o.v * dt * 0.55
      if (o.at > long) o.at = 40
      if (abs(o.at - me.at) < 1.3 && abs(o.x - me.x) < 0.42 && me.air < 0.5 && !bump) {
        me.v *= 0.35
        me.at = max(2, o.at - 2)
        bump = 0.8
      }
    }
    if (me.at >= long) state = 'won'
    else if (time > dusk) state = 'lost'
  }
  const mix = (a, b, k) => '#' + [1, 3, 5].map(i => round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')
  function draw(g) {
    const rect = (c, ...at) => {
      g.fillStyle = c
      g.fillRect(...at)
    }
    const late = min(1, time / dusk), base = floor(me.at), part = me.at - base, half = 92, eye = 1500, here = road[base], next = road[base + 1]
    const from = here.y + (next.y - here.y) * part + eye + me.air * 700
    const sky = g.createLinearGradient(0, 0, 0, half + 30)
    sky.addColorStop(0, mix('#5a6fb5', '#1b1f45', late))
    sky.addColorStop(0.65, mix('#f0a24f', '#93406a', late))
    sky.addColorStop(1, mix('#ffd98a', '#e2683f', late))
    g.fillStyle = sky
    g.fillRect(0, 0, wide, tall)
    let turn = 0
    for (let i = max(0, base - 400); i < base; i++) turn += road[i].bend * 0.1
    g.fillStyle = mix('#fff0b0', '#ff9a55', late)
    g.beginPath()
    g.arc(wide / 2 - ((turn + 400) % 60 - 30) * 1.5, half - 30 + late * 30, 15, 0, 7)
    g.fill()
    g.fillStyle = mix('#8a5a68', '#3a2748', late)
    g.beginPath()
    g.moveTo(0, tall)
    for (let x = 0; x <= wide; x += 8) g.lineTo(x, half - 9 - 9 * sin((x + turn * 5) * 0.021) - 4 * sin((x + turn * 5) * 0.067))
    g.lineTo(wide, tall)
    g.fill()
    const ground = { city: ['#7a7264', '#726a5d'], wood: ['#4f7a3a', '#487034'], desert: ['#c08d54', '#b7844d'], shore: ['#b8a06a', '#ae9762'] }
    const flat = [], shade = c => mix(c, '#241a35', late * 0.5)
    let dx = -part * here.bend, x = 0, low = tall
    for (let n = 0; n < view; n++) {
      const at = road[base + n], z = (n - part) * strip + 260, k = 210 / z
      flat.push({ sx: wide / 2 + (x - me.x * 760) * k, sy: half + (from - at.y) * k, w: 760 * k, k, n, at, low })
      x += dx
      dx += at.bend
      const p = flat[n], q = flat[n - 1]
      if (!q || p.sy >= low) continue
      const odd = floor((base + n) / 3) % 2, y0 = p.sy, y1 = min(low, q.sy) + 0.6
      rect(shade(ground[at.land][odd]), 0, y0, wide, y1 - y0)
      const face = (c, a, b) => {
        g.fillStyle = shade(c)
        g.beginPath()
        g.moveTo(p.sx + a * p.w, y0)
        g.lineTo(p.sx + b * p.w, y0)
        g.lineTo(q.sx + b * q.w, y1)
        g.lineTo(q.sx + a * q.w, y1)
        g.fill()
      }
      face(odd ? '#d8d2c2' : '#a03a2c', -1.12, 1.12)
      face(odd ? '#57595e' : '#525459', -1.04, 1.04)
      if (odd) face('#e4dfcd', -0.02, 0.02)
      low = y0
    }
    // From the far end to the near one: what grows by the road, then the cars.
    for (let i = flat.length - 1; i > 0; i--) {
      const p = flat[i], floorY = p.sy, hide = p.low
      if (p.at.side && floorY < hide + 40) plant(g, p.at.land, p.sx + p.at.side * p.w, min(floorY, hide), 1150 * p.k * p.at.tall, shade, rect)
      for (const o of others) if (floor(o.at) === base + i) car(rect, p.sx + o.x * p.w, min(floorY, hide), 520 * p.k, shade(o.c))
    }
    rider(g, rect, wide / 2 + me.lean * 5, 186 - me.air * 46 + (me.v > 1 && abs(me.x) > 1.06 ? sin(time * 50) * 1.5 : 0))
    if (bump) rect(`rgba(255,240,200,${bump * 0.3})`, 0, 0, wide, tall)
    rect('#0006', 8, 188, 90, 4)
    rect('#ffd24a', 8, 188, 90 * me.at / long, 4)
  }
  function plant(g, land, x, y, h, shade, rect) {
    if (h < 3 || x < -h || x > wide + h) return
    if (land === 'city' || land === 'shore') {
      // A palm.
      g.strokeStyle = shade('#7b5a3a')
      g.lineWidth = max(1, h * 0.05)
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + h * 0.03, y - h * 0.5, x + h * 0.09, y - h * 0.9)
      g.stroke()
      g.strokeStyle = shade('#3f7a3c')
      g.lineWidth = max(1, h * 0.045)
      for (let i = 0; i < 7; i++) {
        const a = -PI * (i / 6)
        g.beginPath()
        g.moveTo(x + h * 0.09, y - h * 0.9)
        g.quadraticCurveTo(x + h * 0.09 + cos(a) * h * 0.2, y - h * 0.98 + sin(a) * h * 0.13, x + h * 0.09 + cos(a) * h * 0.34, y - h * 0.8 + sin(a) * h * 0.08)
        g.stroke()
      }
    } else if (land === 'wood') {
      rect(shade('#54402c'), x - h * 0.03, y - h * 0.3, h * 0.06, h * 0.3)
      for (const [up, r, c] of [[0.2, 0.26, '#2c5a33'], [0.45, 0.2, '#356a3c'], [0.7, 0.13, '#407846']]) {
        g.fillStyle = shade(c)
        g.beginPath()
        g.moveTo(x - h * r, y - h * up)
        g.lineTo(x, y - h * (up + 0.42))
        g.lineTo(x + h * r, y - h * up)
        g.fill()
      }
    } else {
      const c = shade('#5b7a45')
      rect(c, x - h * 0.04, y - h * 0.6, h * 0.08, h * 0.6)
      rect(c, x - h * 0.2, y - h * 0.33, h * 0.2, h * 0.06)
      rect(c, x - h * 0.2, y - h * 0.5, h * 0.06, h * 0.2)
      rect(c, x, y - h * 0.26, h * 0.18, h * 0.06)
      rect(c, x + h * 0.13, y - h * 0.44, h * 0.06, h * 0.22)
    }
  }
  function car(rect, x, y, w, c) {
    if (w < 2) return
    const h = w * 0.42
    rect('#0004', x - w / 2, y - h * 0.1, w, h * 0.16)
    rect(c, x - w / 2, y - h * 0.72, w, h * 0.6)
    rect(c, x - w * 0.36, y - h * 1.1, w * 0.72, h * 0.42)
    rect('#1f2a36', x - w * 0.31, y - h * 1.03, w * 0.62, h * 0.3)
    rect('#e0402c', x - w * 0.46, y - h * 0.56, w * 0.13, h * 0.16)
    rect('#e0402c', x + w * 0.33, y - h * 0.56, w * 0.13, h * 0.16)
    rect('#17191c', x - w * 0.44, y - h * 0.16, w * 0.16, h * 0.18)
    rect('#17191c', x + w * 0.28, y - h * 0.16, w * 0.16, h * 0.18)
  }
  // The rider on a small bicycle, from behind.
  function rider(g, rect, x, y) {
    g.fillStyle = '#0004'
    g.beginPath()
    g.ellipse(wide / 2 + me.lean * 5, 187, 13, 3, 0, 0, 7)
    g.fill()
    g.save()
    g.translate(x, y)
    g.rotate(me.lean * 0.16)
    const t = sin(me.at * 1.7) * 4 * min(1, me.v / 4)
    rect('#17191c', -2, -17, 4, 17)
    rect('#c9ccd0', -11, -29, 22, 2)
    rect('#b5352a', -1.5, -24, 3, 9)
    rect('#33486e', -7, -24 + t * 0.5, 5, 15)
    rect('#33486e', 2, -24 - t * 0.5, 5, 15)
    rect('#f0efe9', -8, -10 + t * 0.5, 6, 4)
    rect('#f0efe9', 2, -10 - t * 0.5, 6, 4)
    rect('#e9e6dc', -8, -45, 16, 22)
    rect('#d4d0c4', -8, -45, 3, 22)
    rect('#8d5f42', -12, -42, 4, 14)
    rect('#8d5f42', 8, -42, 4, 14)
    rect('#8d5f42', -4, -53, 8, 9)
    rect('#2f6b3c', -5, -55, 10, 6)
    g.restore()
  }
  return {
    step, draw, me, road, others, long,
    get state() { return state }, get score() { return round(time) },
    status: () => round(me.v * 2.6) + tr(' км/ч', ' km/h') + ' · ' + tr('до заката, секунд: ', 'until sunset, seconds: ') + max(0, Math.ceil(dusk - time)) + ' · ' + floor(me.at / long * 100) + ' %',
  }
}
