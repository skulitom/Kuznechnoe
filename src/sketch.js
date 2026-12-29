import { Check, Eraser, PencilLine, Undo2 } from 'lucide'
import { tr, english } from './language.js'
import { discarded, ownKey, story } from './gameMode.js'
import { markerColor } from './partyPlayers.js'
import { bends, grain, long, mergeSketch, sketchBook, tracer } from './sketchPlan.js'
import { mapContext } from './mapLayout.js'
import { nudge } from './nudge.js'
import './sketch.css'

// Drawing on the map. Whoever is on the walk sees it at once, each line in the colour of the one who
// drew it. My own lines are there again on the next visit.
const { exp, floor, hypot, max, min, round } = Math
const dark = '#152d30'

export function sketchMap({ s, chart, icon, bar, reduced, mouse, padded, friends, walker, drew, refresh, browser = window }) {
  const file = ownKey('sketch.v1')
  const el = id => document.getElementById(id), app = el('app'), root = el('sketch'), c = mapContext(root)
  let opened, mark
  const book = sketchBook(stored()), paths = new WeakMap(), history = [], aliases = new Map()
  let previous = book.mineToKeep
  let tool = null, unsaved = false
  // The finger, mouse or stick that draws or rubs just now.
  let hand = null
  let painted = 0, lively = false, seen = Date.now(), dyed
  // On a walk my colour goes with my number.
  function dye() {
    const n = book.number()
    if (n !== dyed) app.style.setProperty('--crayon', markerColor(dyed = n))
  }
  dye()

  function stored() {
    try {
      try { opened = browser.localStorage[file] } catch { opened = browser.localStorage[file] }
      const kept = opened == null ? null : JSON.parse(opened)
      mark = kept?.mark
      return kept
    } catch { /* Nothing has been drawn yet, or the browser keeps nothing. */ }
  }
  function save() {
    if (!unsaved || discarded) return true
    try {
      const mine = book.mineToKeep
      if (mine) {
        const current = browser.localStorage[file]
        let next = mine
        if (current !== opened) {
          if (current == null) return false
          const other = JSON.parse(current)
          if (mark && mark !== other?.mark) return false
          next = mergeSketch(previous, mine, other, aliases)
          if (!next) {
            full()
            return false
          }
        }
        const written = JSON.stringify(next)
        browser.localStorage[file] = written
        if (hand?.id || hand?.rubbed.length) hand.saved = true
        mark = next.mark
        // A combined file still contains strokes this window never saw.
        previous = mine
        opened = next === mine ? written : JSON.stringify(mine)
      }
      unsaved = false
      return true
    } catch { return false }
  }
  browser.addEventListener('pagehide', save)
  document.addEventListener('visibilitychange', () => document.hidden && save())
  // The map has no room for another line: the pen refuses, and the rubber lights up.
  function full() {
    nudge(el('pen'))
    app.classList.add('sketchFull')
    setTimeout(() => app.classList.remove('sketchFull'), 3200)
  }

  // `quick` is a stroke without a pen in hand. Then a mere tap is still a tap on the map.
  function start(kind, x, y, quick = false) {
    hand = { kind, quick, from: chart.unproject(x, y), at: performance.now(), rested: 0, rubbed: [] }
    if (kind === 'rubber') go(x, y)
  }
  function begin() {
    const id = book.begin(...hand.from)
    if (!id) {
      hand = null
      full()
      return
    }
    unsaved = true
    // What bends by less than a pixel is a straight line.
    const stroke = hand
    stroke.id = id
    stroke.trace = tracer((x, z) => { stroke.over ||= !book.extend(stroke.id, x, z) }, max(.75 / chart.view.scale, .3))
    stroke.trace.move(...stroke.from)
    return stroke
  }
  function go(x, y) {
    const [mx, mz] = chart.unproject(x, y), [ax, az] = hand.tip ?? hand.from
    hand.screen = [x, y]
    if (hand.kind === 'rubber') {
      for (const id of book.near(ax, az, (mouse() ? 9 : 14) / chart.view.scale, mx, mz)) {
        const line = book.rub(id)
        if (line) hand.rubbed.push(line)
        else {
          // Only whoever drew it can rub it out. Their number comes up beside it.
          book.lines.get(id).kept = Date.now()
          if (hand.refused !== (hand.refused = true)) nudge(el('rubber'))
        }
      }
      hand.tip = [mx, mz]
      return
    }
    if (!hand.id && (hypot(mx - hand.from[0], mz - hand.from[1]) * chart.view.scale < 3 || !begin())) return
    hand.trace.move(mx, mz)
    hand.tip = [mx, mz]
    if (!hand.over) return
    end()
    full()
  }
  // Says whether something has been drawn or rubbed out.
  function end() {
    const done = hand
    if (!done || done.kind === 'pen' && !done.id && (done.quick || !begin())) return void (hand = null)
    hand = null
    if (done.kind === 'pen') {
      done.trace.rest()
      history.push({ drew: done.id })
      drew?.()
    } else if (done.rubbed.length) history.push({ rubbed: done.rubbed })
    unsaved = true
    save()
    if (tool) label()
    return true
  }
  function restore(line) {
    const id = book.putBack(line)
    if (id && id !== line.id) {
      unsaved = true
      // A further Undo can still reach the original pen stroke.
      const stroke = history.find(entry => entry.drew === line.id)
      if (stroke) stroke.drew = id
    }
    return id
  }
  // A second finger moves the map. What the first one has only just begun was not meant.
  function drop() {
    if (!hand) return
    const { id, rubbed, at, saved } = hand, done = id || rubbed.length
    if (done && performance.now() - at > 350) return end()
    hand = null
    if (id) book.rub(id)
    rubbed.forEach(restore)
    // The page may have saved this gesture just before it lost focus.
    if (saved) unsaved = true
    if (saved || rubbed.length) save()
  }
  function undo() {
    if (hand) return
    for (let last; (last = history.pop());) {
      if (last.drew ? !book.rub(last.drew) : !last.rubbed.filter(restore).length) continue
      unsaved = true
      save()
      break
    }
    if (tool) label()
  }
  function rubMine() {
    const rubbed = [...book.lines.keys()].filter(book.mine).map(book.rub).filter(Boolean)
    if (rubbed.length) history.push({ rubbed })
    unsaved = true
    save()
    label()
  }
  function take(next) {
    drop()
    tool = next
    refresh()
  }

  // The tools take the place of the bar below the map.
  function show() {
    const button = (id, shape, key, name, pressed) => `<button id="${id}" class="round" title="${name} · ${key}" aria-label="${name}" aria-keyshortcuts="${key === 'Ctrl+Z' ? 'Control+Z Meta+Z' : key}"${pressed == null ? '' : ` aria-pressed="${pressed}"`}>${icon(shape, 20)}</button>`
    bar.className = 'sketchBar glass'
    bar.innerHTML = button('pen', PencilLine, 'P', tr('Карандаш', 'Pen'), tool === 'pen') + button('rubber', Eraser, 'X', tr('Ластик', 'Rubber'), tool === 'rubber') +
      button('undoSketch', Undo2, 'Ctrl+Z', tr('Отменить', 'Undo')) + '<div><b></b><small></small></div>' +
      `<button id="rubMine" class="pill quiet"${tool === 'rubber' ? '' : ' hidden'}>${tr('Стереть всё моё', 'Clear my lines')}</button>` +
      `<button id="penAway" class="round" title="${tr('Готово', 'Done')} · Esc" aria-label="${tr('Готово', 'Done')}">${icon(Check, 21)}</button>`
    el('pen').onclick = () => take('pen')
    el('rubber').onclick = () => take('rubber')
    el('undoSketch').onclick = undo
    el('rubMine').onclick = rubMine
    el('penAway').onclick = () => take(null)
    label()
  }
  function label() {
    const [line, how] = bar.querySelectorAll('.sketchBar b, .sketchBar small')
    if (!line) return
    const metres = hand?.id && long(book.lines.get(hand.id) ?? { points: [] })
    line.textContent = metres > 20 ? metres < 995 ? round(metres / 10) * 10 + tr(' м', ' m') : (metres / 1000).toLocaleString(english ? 'en' : 'ru', { maximumFractionDigits: 1 }) + tr(' км', ' km')
      : tool === 'pen' ? tr('Рисуйте на карте', 'Draw on the map') : tr('Проведите по линии', 'Wipe over a line')
    how.textContent = padded() ? tr('Правый курок рисует, левый стирает', 'The right trigger draws, the left one rubs out')
      : mouse() ? tr('Правая кнопка двигает карту', 'The right button moves the map') : tr('Карту двигают двумя пальцами', 'Two fingers move the map')
    el('undoSketch').disabled = !history.length
    el('rubMine').disabled = ![...book.lines.keys()].some(book.mine)
  }

  function pathOf(line) {
    const { points, shown } = line, all = points.length / 2, whole = shown >= all || all < 2, old = paths.get(line)
    if (whole && old?.all === all) return old.path
    let run = points
    if (!whole) {
      // On the way from one point to the next.
      const i = max(1, floor(shown)), part = max(0, shown - i), [x, z, X, Z] = points.slice(2 * i - 2, 2 * i + 2)
      run = [...points.slice(0, 2 * i), x + (X - x) * part, z + (Z - z) * part]
    }
    const path = new Path2D()
    path.moveTo(run[0], run[1])
    // A single point is drawn as well.
    if (run.length < 4) path.lineTo(run[0] + .01, run[1])
    for (const part of bends(run)) path.bezierCurveTo(...part)
    path.tip = run.slice(-2)
    if (whole) paths.set(line, { all, path })
    return path
  }
  function inView({ points, box }, edge) {
    const [left, top] = chart.unproject(-edge, -edge), [right, bottom] = chart.unproject(innerWidth + edge, innerHeight + edge)
    return points.length && box[0] < right * grain && box[2] > left * grain && box[1] < bottom * grain && box[3] > top * grain
  }
  // When it grew, or when somebody else tried to rub it out.
  const fresh = line => max(line.grown, line.kept ?? 0)
  function paint(now) {
    const d = min(devicePixelRatio, 2), { scale } = chart.view, px = grain / scale, tips = []
    if (root.width !== floor(innerWidth * d) || root.height !== floor(innerHeight * d)) {
      root.width = innerWidth * d
      root.height = innerHeight * d
    }
    c.setTransform(d, 0, 0, d, 0, 0)
    c.clearRect(0, 0, innerWidth, innerHeight)
    chart.onto(c, d)
    c.scale(1 / grain, 1 / grain)
    for (const line of book.lines.values()) {
      const { id, points } = line
      if (!inView(line, 12)) {
        if (points.length && now - line.grown < 1300 && !book.mine(id)) tips.push([points.slice(-2), line])
        continue
      }
      const path = pathOf(line), wide = points.length < 4 ? 9 : 4.5
      c.lineWidth = (wide + 2.4) * px
      c.strokeStyle = dark
      c.stroke(path)
      c.lineWidth = wide * px
      c.strokeStyle = markerColor(book.number(id))
      c.stroke(path)
      if (now - fresh(line) < 1300 && !book.mine(id)) tips.push([path.tip, line])
    }
    // From the last bend to where the pen is.
    const mine = hand?.id && book.lines.get(hand.id)
    if (mine) {
      const at = mine.points.slice(-2), to = hand.tip.map(v => v * grain)
      for (const [wide, color] of [[6.9, dark], [4.5, markerColor(book.number())]]) {
        c.beginPath()
        c.moveTo(...at)
        c.lineTo(...to)
        c.lineWidth = wide * px
        c.strokeStyle = color
        c.stroke()
      }
    }
    const others = friends()?.shown ?? []
    chart.people(c, d, walker(), others, others.length ? markerColor(book.number()) : undefined, story())
    // Whose pen it is, for as long as it moves. Out of sight it waits at the edge on that side.
    c.setTransform(d, 0, 0, d, 0, 0)
    c.textAlign = 'center'
    c.font = '750 13px "Onest Variable", sans-serif'
    for (const [[x, z], line] of tips) {
      const [U, V] = chart.point(x / grain, z / grain), n = book.number(line.id), age = now - fresh(line)
      const u = max(24, min(innerWidth - 24, U)), v = max(min(150, innerHeight * .3), min(innerHeight - min(130, innerHeight * .3), V)), way = Math.atan2(V - v, U - u)
      if (u !== U || v !== V) {
        c.globalAlpha = min(1, (1300 - age) / 300)
        c.beginPath()
        c.moveTo(u + 19 * Math.cos(way), v + 19 * Math.sin(way))
        c.lineTo(u + 10 * Math.cos(way + 1), v + 10 * Math.sin(way + 1))
        c.lineTo(u + 10 * Math.cos(way - 1), v + 10 * Math.sin(way - 1))
        c.fillStyle = markerColor(n)
        c.fill()
      }
      c.globalAlpha = min(1, (1300 - age) / 300)
      c.beginPath()
      c.arc(u, v, 10, 0, 7)
      c.fillStyle = markerColor(n)
      c.fill()
      c.lineWidth = 2
      c.strokeStyle = dark
      c.stroke()
      c.fillStyle = dark
      c.fillText(n + 1, u, v + 5)
      c.globalAlpha = 1
    }
    // A stick draws through the middle of the map.
    if (padded() && !s.picking) {
      const [u, v] = [innerWidth / 2, innerHeight * .48]
      for (const [wide, color] of [[5, dark], [2.5, markerColor(book.number())]]) {
        c.beginPath()
        c.arc(u, v, 8, 0, 7)
        c.lineWidth = wide
        c.strokeStyle = color
        c.stroke()
      }
    }
    painted = book.version
  }
  // Each frame while the map is open. `redrawn` if the map below has just been drawn again.
  function step(dt, redrawn) {
    const now = Date.now(), time = performance.now(), before = lively
    // Whatever else needs the bar takes the pen away.
    if (tool && !bar.classList.contains('sketchBar')) tool = null
    app.classList.toggle('sketching', !!tool)
    app.classList.toggle('rubbing', tool === 'rubber')
    app.classList.remove('sketched')
    dye()
    seen = now
    // The map can also move under a hand that rests.
    if (hand?.pad) go(innerWidth / 2, innerHeight * .48)
    else if (hand?.screen && redrawn) go(...hand.screen)
    if (hand?.id && time - hand.rested > 140) {
      hand.trace.rest()
      hand.rested = time
      if (tool) label()
    }
    lively = !!hand
    for (const line of book.lines.values()) {
      const all = line.points.length / 2
      // Friends' lines come in pieces, and grow evenly all the same.
      if (line.shown < all) {
        line.shown = reduced ? all : min(all, line.shown + max((all - line.shown) * (1 - exp(-dt / .12)), 8 * dt))
        lively = true
      } else if (now - fresh(line) < 1300 && !book.mine(line.id)) lively = true
    }
    if (redrawn || lively || before || painted !== book.version) paint(now)
  }

  // Somebody else has drawn while I was looking at the town. Their number's colour is on the Map button
  // until I have seen it, and there is a pencil at their number while they draw.
  function news(who, live) {
    const now = Date.now(), map = s.mode === 'map'
    if (!map) {
      app.style.setProperty('--sketcher', markerColor(who))
      app.classList.add('sketched')
    }
    if (live && s.mode === 'walk') friends().mark?.(who, 'pen', 2.4)
  }

  return {
    show,
    step,
    take,
    undo,
    drop,
    get tool() { return tool },
    // The map is closed.
    close() {
      drop()
      tool = null
    },
    // A finger, the mouse or a pen comes down on the map. `many` if it is not the first.
    down(e, many) {
      // A held trigger draws at the centre while a finger moves the map.
      if (hand?.pad) return
      if (many) return drop()
      if (s.picking) return
      const pen = e.pointerType === 'pen', rubs = pen && (e.button === 5 || e.buttons & 32)
      if (rubs || tool && e.button === 0 && !e.shiftKey) start(rubs ? 'rubber' : tool, e.clientX, e.clientY)
      else if (!tool && (pen ? e.button === 0 : e.button === 2)) start('pen', e.clientX, e.clientY, true)
      if (hand) hand.pointer = e.pointerId
    },
    // These say whether the pointer draws, so that it does nothing else.
    move(e) {
      if (!hand || hand.pointer !== e.pointerId) return false
      // Between two frames a quick hand comes a long way.
      const steps = e.getCoalescedEvents?.() ?? []
      for (const { clientX, clientY } of steps.length ? steps : [e]) if (hand) go(clientX, clientY)
      return true
    },
    up: e => hand?.pointer === e.pointerId && !!end(),
    cancel: e => hand?.pointer === e.pointerId && drop(),
    // A gamepad draws with the right trigger and rubs with the left one, wherever the map is moved to.
    press(kind) {
      if (hand || s.picking) return
      start(kind, innerWidth / 2, innerHeight * .48)
      hand.pad = true
    },
    lift(kind, interrupted = false) {
      if (!hand?.pad || hand.kind !== kind) return
      return interrupted ? drop() : end()
    },
    key(e, k) {
      const control = e.ctrlKey || e.metaKey
      if (control && k === 'z' && !e.shiftKey) undo()
      else if (control) return false
      else if (k === 'p' || k === 'x') e.repeat || take(tool === (k === 'p' ? 'pen' : 'rubber') ? null : k === 'p' ? 'pen' : 'rubber')
      else return false
      return true
    },
    // Where friends have drawn since I last looked, in metres: left, top, right, bottom.
    get unseen() {
      const box = [Infinity, Infinity, -Infinity, -Infinity]
      for (const line of book.lines.values()) if (line.grown > seen && !book.mine(line.id)) box.forEach((v, i) => { box[i] = (i < 2 ? min : max)(v, line.box[i] / grain) })
      return box[0] < Infinity ? box : null
    },
    // From here on it is about the others on the walk.
    next(link, guest, me) {
      book.own = me
      return book.next(link, guest)
    },
    receive(text, link, guest, who, me) {
      book.own = me
      const { drew, more, full: lost, renamed } = book.receive(text, link, guest, who)
      if (renamed) {
        if (hand?.id) hand.id = renamed.get(hand.id) ?? hand.id
        for (const entry of hand ? [...history, hand] : history) {
          if (entry.drew) entry.drew = renamed.get(entry.drew) ?? entry.drew
          for (const line of entry.rubbed ?? []) line.id = renamed.get(line.id) ?? line.id
        }
      }
      for (const n of drew) news(n, true)
      for (const n of more) news(n, false)
      if (lost) full()
    },
    begin(host) {
      book.renew()
      if (host) book.own = 0
    },
    left: who => book.left(who),
    // Nobody else is here any more, or they all say anew who they are.
    alone: () => book.alone(),
    save, keep: () => book.othersToKeep,
    bringBack: kept => book.bringBack(kept),
    status() {
      const by = [0, 0, 0, 0]
      for (const id of book.lines.keys()) by[book.number(id)]++
      return { lines: book.lines.size, by, mine: [...book.lines.keys()].filter(book.mine).length, own: book.number(), tool, drawing: !!hand?.id,
        metres: round([...book.lines.values()].reduce((sum, line) => sum + long(line), 0)) }
    },
  }
}
