import { heldItem } from './pocket.js'
import { apply, arms, bareOf, centres, crewOf, dots, finished, fitting, goesOn, grown, hats, height, heldBy, letGo, liftable, loose, pace, pieces, placed, readDeed, readList, smallest, spots, tall, thing, tips, within, worn, writeDeed, writeList } from './snowmanPlan.js'

const { sin, cos, hypot, abs, min, max, atan2, exp, sqrt, PI } = Math
const wrap = a => atan2(sin(a), cos(a))
// Small enough for one of them to make one eye.
const counted = id => ['blueberries', 'lingonberries', 'burs'].includes(id)
const decorations = ['sticks', 'carrot', ...dots.slice(1), ...hats.slice(1)]
const needed = (part, item) => counted(item) ? pieces[part] : 1
// Everything between two marks of a track, and how many marks are kept.
export const markEvery = .14, mostMarks = 1400
// How often friends hear where a ball is while it rolls, in seconds.
const news = .5

// Roll a ball of snow along the ground, put balls on top of each other, and dress what comes of
// it. The host has the last word on what there is. Whoever steers a ball knows where it is.
export function snowmanPlay({ s, player, offBy, soft = () => true, open = () => true, friends = () => [], slot = () => 0, guest = () => false, send = () => {}, ask = () => false, empty = () => {},
  whole = () => true, spend = () => {}, give = () => {}, fits = () => true, reserve = () => {}, moved = () => {}, sound = () => {}, puff = () => {}, tell = () => {}, done = () => {}, reduced = false }) {
  // Visiting a friend's walk only swaps in what stands there.
  let own = [], shared = [], waiting = 0, owed, receipts = false, push, follow, beat = 0, known, revision = 0
  let expired = 0
  const list = () => guest() ? shared : own
  const mine = () => s.season === 3 ? heldBy(list(), slot()) : undefined
  const place = h => h.at ?? h
  const snowTop = player.snowTop ?? player.snowGround
  const ahead = (yaw, far, from = s) => ({ x: from.x - far * sin(yaw), z: from.z - far * cos(yaw) })
  const handy = () => s.finds ?? s.food
  const busy = () => s.mode !== 'walk' || s.season !== 3 || !!s.seat || !!s.seatMotion || !!s.jump || s.swimming || !!s.hang || !!s.hold || s.onShoulders || s.binoculars || !!s.wave || !!s.ride || !!s.tied || s.offer === 'belay' || s.offer === 'hand' || player.climbing || player.onRoof

  // ---- Snow that has been rolled up already ----
  const marks = [], cells = new Map()
  let laid = 0, far = 0
  const cell = (x, z) => Math.floor(x / .6) + ' ' + Math.floor(z / .6)
  function mark(piece) {
    piece.n = laid++
    marks.push(piece)
    const key = cell(piece.x, piece.z), here = cells.get(key)
    if (here) here.push(piece)
    else cells.set(key, [piece])
    if (marks.length > mostMarks) {
      const old = marks.shift(), was = cell(old.x, old.z), rest = cells.get(was).filter(p => p !== old)
      if (rest.length) cells.set(was, rest)
      else cells.delete(was)
    }
  }
  // Whether there is snow to pick up here, for a ball that has come `along` that far.
  function snowy(x, z, id, along, r) {
    if (!soft(x, z)) return false
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++)
      for (const p of cells.get(cell(x + .6 * i, z + .6 * j)) ?? [])
        if (hypot(p.x - x, p.z - z) < p.w && !(p.id === id && p.along > along - 1.6 * r - .3)) return false
    return true
  }
  function wipe() {
    if (!marks.length) return
    marks.length = 0
    cells.clear()
    revision++
  }
  // Half the width of what it leaves behind.
  const print = r => .05 + .6 * r

  // ---- Where a ball can be ----
  let asking = false
  function room(x, z, r, but, from) {
    // The support check excludes steps and furniture, even in a deep drift.
    if (!open(x, z) || !(abs(player.surface(x, z) - player.snowGround(x, z)) < .2)) return false
    const y = snowTop(x, z)
    asking = true
    const wall = player.blockedAt(x, z, y + min(.5, r + .1))
    asking = false
    if (wall) return false
    if (from) {
      const far = hypot(x - from.x, z - from.z)
      if (far > .001 && abs(y - snowTop(from.x, from.z)) > .8 * far + .03) return false
    }
    if (list().some(h => h !== but && hypot(place(h).x - x, place(h).z - z) < .94 * (h.balls[0] + r))) return false
    return !friends().some(p => !but?.by.includes(p.slot) && hypot(p.x - x, p.z - z) < r + .3 && abs(p.y - y) < 1.5)
  }
  // Nobody walks through one, except above `high`. Whoever is too close already can still get out.
  function blocks(x, z, high = -Infinity) {
    if (asking || s.season !== 3 || player.onRoof) return false
    const held = mine()
    return list().some(h => {
      const at = place(h), need = h === held ? h.balls[0] + .14 : .85 * h.balls[0] + .2, d = hypot(at.x - x, at.z - z)
      return d < need && d < hypot(at.x - s.x, at.z - s.z) && !(h !== held && high > snowTop(at.x, at.z) + height(h.balls) - .15 * h.balls.at(-1))
    })
  }
  // How high a foot stands there on a ball that nobody is rolling, not counting what is above `below`.
  function footing(x, z, below) {
    let y = -Infinity
    if (asking || s.season !== 3) return y
    const held = mine()
    for (const h of list()) {
      const at = place(h), d = hypot(at.x - x, at.z - z)
      if (h === held || d > .8 * h.balls[0]) continue
      const ground = snowTop(at.x, at.z)
      centres(h.balls).forEach((up, i) => {
        const r = h.balls[i], top = ground + up + (d < .8 * r ? sqrt(r * r - d * d) : -Infinity)
        if (top <= below && top > y) y = top
      })
    }
    return y
  }

  // ---- What can be done ----
  function perform(deed) {
    if (guest()) {
      waiting = .8
      if (ask(writeDeed(deed))) return true
      waiting = 0
      return false
    }
    if (!apply(own, deed, slot())) return false
    tellAll()
    return true
  }
  const tellAll = () => send(writeList(own))
  // Straight in front of somebody, or a little to one side.
  function spare(r) {
    for (const turn of [0, .6, -.6, 1.1, -1.1, 1.7, -1.7]) {
      const at = ahead(s.yaw + turn, r + arms)
      if (room(at.x, at.z, r)) return at
    }
  }
  const towards = at => atan2(s.x - at.x, s.z - at.z)
  // One that this ball could go on.
  function below(ball) {
    const at = place(ball), [r] = ball.balls, me = towards(at)
    let best, least = .42
    for (const h of list()) {
      if (h === ball || crewOf(h) || h.balls.length >= tall || !bareOf(h)) continue
      const to = place(h), gap = hypot(to.x - at.x, to.z - at.z) - .94 * (h.balls[0] + r)
      if (gap < least && abs(wrap(towards(to) - me)) < 1.1) [best, least] = [h, gap]
    }
    return best
  }
  function decoration(h, item) {
    const fit = fitting(h, item)
    if (!fit || !whole(item, needed(fit[0], item))) return
    return { act: 'wear', id: h.id, part: fit[0], kind: fit[1], item, count: needed(fit[0], item) }
  }
  function target(pockets = false) {
    if (busy() || waiting > 0 || owed) return
    const ball = mine()
    if (ball) {
      const onto = below(ball), [r] = ball.balls
      if (!onto) return { act: 'drop', id: ball.id, off: 0 }
      return { act: 'top', id: ball.id, onto: onto.id, no: !goesOn(onto.balls.at(-1), r) ? 'big' : !liftable(r, crewOf(ball)) ? 'heavy' : undefined, off: 0 }
    }
    const item = handy()
    let best, least = Infinity
    // The one looked at most squarely. With `easy` it need not be looked at quite so well.
    const consider = (choice, at, reach, easy = 0) => {
      const off = offBy(at) - reach
      if (off < min(.2 + easy, least)) [best, least] = [{ ...choice, off: max(0, off - easy) }, off]
    }
    for (const h of list()) {
      const at = place(h), far = hypot(at.x - s.x, at.z - s.z), y = snowTop(at.x, at.z)
      if (far > h.balls[0] + 1.25 || abs(player.surface(s.x, s.z) - y) > 1.2) continue
      const up = centres(h.balls), head = up.length - 1, top = { x: at.x, y: y + up[head], z: at.z }, angle = r => atan2(r, max(.4, far))
      if (loose(h)) {
        // A ball at the feet is easy to take hold of, also with a friend close by.
        if (!item && crewOf(h) < 2) consider({ act: 'roll', id: h.id, help: crewOf(h) > 0 }, top, angle(h.balls[0]), .15)
        continue
      }
      const held = item && decoration(h, item)
      if (!held && h.tip) {
        if (!item) consider({ act: 'fix', id: h.id }, top, angle(h.balls[head]))
        continue
      }
      if (!item && bareOf(h)) consider({ act: 'off', id: h.id, no: liftable(h.balls[head]) ? undefined : 'heavy' }, top, angle(h.balls[head]))
      // Keep aiming at the exact decoration to remove it. A glance at
      // the body can instead add a piece directly from any pocket.
      let wear = held
      if (pockets && !wear) for (const id of decorations) {
        wear = decoration(h, id)
        if (wear) break
      }
      if (wear) for (let i = 0; i < up.length; i++) consider(wear, { x: at.x, y: y + up[i], z: at.z }, angle(h.balls[i]))
      if (item) continue
      const where = spots(h)
      let nearest = .1
      // Whatever of it is looked at comes off again.
      for (const part of worn) if (h[part]) for (const spot of part === 'arms' ? where.arms.slice(h.arms - 1, h.arms) : where[part]) {
        const off = offBy(placed({ ...at, yaw: h.yaw }, y, spot))
        if (off < nearest) {
          nearest = off
          ;[best, least] = [{ act: 'bare', id: h.id, part, kind: h[part], off }, off]
        }
      }
    }
    if (best) return best
    // A snowball in the hand can be patted into the start of a big one.
    if (s.snowball && s.pitch > .5) {
      const at = ahead(s.yaw, smallest + arms)
      if (room(at.x, at.z, smallest) && soft(at.x, at.z)) return { act: 'start', ...at, off: Infinity }
    }
  }
  function options(pockets) {
    const first = target(pockets)
    if (!first) return []
    const actions = [first]
    if (!pockets || !['wear', 'bare', 'off'].includes(first.act)) return actions
    const h = list().find(h => h.id === first.id)
    if (!h || h.tip) return actions
    for (const id of decorations) {
      if (first.item === id) continue
      const wear = decoration(h, id)
      if (wear) actions.push({ ...wear, off: first.off })
    }
    return actions
  }
  function use(to = target()) {
    if (!to || busy() || waiting > 0 || owed) return
    const { act, id, no } = to, h = list().find(h => h.id === id)
    // A friend may have moved, dismantled or redressed it since the
    // prompt appeared. Only use the piece the player actually chose.
    if (act !== 'start' && !h) return
    if (no) {
      tell(no)
      return
    }
    if (act === 'start') {
      if (!perform({ act, x: to.x, z: to.z })) return
      spend('snowball', 1)
      empty()
    } else if (act === 'drop') {
      if (h !== mine()) return
      release()
    } else if (act === 'top') {
      const at = list().find(h => h.id === to.onto)
      if (!at || mine() !== h) return
      if (push) report(h)
      if (!perform({ act, id, onto: to.onto, yaw: atan2(at.x - s.x, at.z - s.z) })) return
    } else if (act === 'off') {
      const at = spare(h.balls.at(-1))
      if (!at || !perform({ act, id, ...at })) return
      empty()
    } else if (act === 'wear') {
      const fit = decoration(h, to.item)
      if (!fit || fit.part !== to.part || fit.kind !== to.kind) return
      if (!settle(h, to.item, fit.count, { act, id, part: to.part, kind: to.kind, yaw: atan2(h.x - s.x, h.z - s.z) })) return
    } else if (act === 'bare') {
      if (!h[to.part] || h[to.part] !== to.kind) return
      const item = thing(to.part, to.kind), count = needed(to.part, item)
      if (!fits(item, count)) {
        tell('full')
        return
      }
      if (!settle(h, item, count, { act, id, part: to.part, ...(receipts && { kind: to.kind }) })) return
    } else {
      if (!perform({ act, id })) return
      if (act === 'roll') empty()
    }
    return act
  }
  // Only the guest whose request succeeded earns the decoration. While
  // the answer is travelling, keep the material out of other trades and
  // keep room for the item being removed or returned.
  function settle(h, item, count, deed) {
    const put = deed.act === 'wear', { part } = deed
    if (!guest()) {
      if (!perform(deed)) return false
      if (put) spend(item, count)
      else give(item, count)
      return true
    }
    const paid = receipts && put
    const release = receipts ? reserve(item, count) : null
    if (paid) spend(item, count)
    owed = {
      id: h.id, part, expected: put ? deed.kind : part === 'arms' ? h.arms - 1 : 0, release,
      finish(ok) {
        if (paid && !ok) give(item, count, true)
        if (ok && !put) give(item, count)
        if (ok && put && !paid) spend(item, count)
      },
    }
    if (perform(deed)) return true
    finish(false)
    return false
  }
  function clearTrade() {
    const request = owed
    owed = undefined
    waiting = 0
    request?.release?.()
    return request
  }
  function finish(ok) {
    clearTrade()?.finish(ok)
  }
  function dawn() {
    // The snow is fresh. Free the pocket without paying for a decoration
    // or letting the old receipt decide the next trade.
    if (clearTrade() && receipts) expired++
  }
  function disconnect() {
    finish(false)
    receipts = false
    expired = 0
  }
  function release() {
    const ball = mine()
    if (!ball) return
    report(ball, 'drop')
    push = follow = undefined
    // It lies still at once, even if the host takes a moment.
    if (guest()) letGo(ball, slot())
  }
  function report(ball, act = 'move') {
    told = 0
    const { x, z } = ball
    const deed = { act, id: ball.id, x, z, r: ball.balls[0] }
    if (guest()) ask(writeDeed(deed))
    else if (apply(own, deed, slot())) tellAll()
  }
  let told = 0

  // ---- Walking behind it ----
  function steer(right, back) {
    const ball = mine()
    if (!ball || hypot(right, back) < .1) return [right, back]
    // A step back lets go. Beside a friend, so does a step to the side.
    if (back > .35 || follow && abs(right) > .5) {
      release()
      return [right, back]
    }
    if (!push) return [0, 0]
    const far = hypot(right, back), dx = (right * cos(s.yaw) + back * sin(s.yaw)) / far, dz = (back * cos(s.yaw) - right * sin(s.yaw)) / far
    const at = place(ball), [r] = ball.balls, gap = hypot(at.x - s.x, at.z - s.z), closer = (at.x - s.x) * dx + (at.z - s.z) * dz > 0
    if (closer && (gap < r + arms - .12 || !room(at.x + dx * .1, at.z + dz * .1, r, ball, at))) return [0, 0]
    const k = pace(r, crewOf(ball)) / max(1, far)
    return [right * k, back * k]
  }
  function lead(ball, dt) {
    const [r] = ball.balls
    if (push?.id !== ball.id) push = { id: ball.id, bearing: atan2(s.x - ball.x, s.z - ball.z), x: s.x, z: s.z, last: { x: ball.x, z: ball.z }, creak: .3 }
    follow = undefined
    const walked = hypot(s.x - push.x, s.z - push.z), turn = wrap(s.yaw - push.bearing)
    push.x = s.x
    push.z = s.z
    if (walked > 1.5) return release()
    if (walked > .0004) {
      // Whoever turns round and walks away has let go.
      if (abs(turn) > 2.1) return release()
      push.bearing += max(-2.4 * walked, min(2.4 * walked, turn))
    }
    const to = ahead(push.bearing, r + arms), step = hypot(to.x - ball.x, to.z - ball.z)
    if (step > 1.6) return release()
    if (step < .0005) return
    // Little by little, so that it does not skip over anything thin.
    const n = Math.ceil(step / .08), from = { x: ball.x, z: ball.z }
    for (let i = 1; i <= n; i++) {
      const x = from.x + (to.x - from.x) * i / n, z = from.z + (to.z - from.z) * i / n
      if (!room(x, z, r, ball, ball)) break
      ball.x = x
      ball.z = z
    }
    const rolled = hypot(ball.x - from.x, ball.z - from.z)
    if (rolled) told += dt
    else if (step > .7) return release()
    if (told > news) report(ball)
    return rolled > 0
  }
  // At the shoulder of whoever steers.
  function besides(ball, dt) {
    const leader = friends().find(p => p.slot === ball.by[0])
    push = undefined
    if (!leader) return
    follow ??= { side: 0, lost: 0 }
    const at = place(ball), back = atan2(leader.x - at.x, leader.z - at.z), far = ball.balls[0] + arms
    follow.side ||= wrap(atan2(s.x - at.x, s.z - at.z) - back) < 0 ? -1 : 1
    const a = back + follow.side * min(1.2, .3 + .42 / far), x = at.x + far * sin(a), z = at.z + far * cos(a), gap = hypot(x - s.x, z - s.z)
    if (gap > 2.6 || (follow.lost = gap > 1 ? follow.lost + dt : 0) > 1.5) return release()
    if (gap < .004) return
    const k = min(1, (reduced ? 1 : 1 - exp(-10 * dt))), nx = s.x + (x - s.x) * k, nz = s.z + (z - s.z) * k
    if (player.blockedAt(nx, nz, player.surface(s.x, s.z) + .4)) return
    s.x = nx
    s.z = nz
    moved()
    return true
  }
  // Every ball that rolls picks up snow and leaves its track, whoever pushes it.
  function trace(h) {
    const at = place(h), r = h.balls[0], path = h.path ??= { x: at.x, z: at.z, along: far += 5, creak: .25, cx: at.x, cz: at.z }
    const d = hypot(at.x - path.x, at.z - path.z)
    if (d < .004) return
    if (d > 1.2) return void Object.assign(path, { x: at.x, z: at.z, cx: at.x, cz: at.z, before: undefined })
    path.x = at.x
    path.z = at.z
    path.along += d
    far = max(far, path.along)
    const side = [(path.z - path.cz), -(path.x - path.cx)], l = hypot(...side) || 1, w = print(r)
    let fresh = 0
    for (const k of [-.6, 0, .6]) fresh += snowy(at.x + side[0] / l * w * k, at.z + side[1] / l * w * k, h.id, path.along, r) / 3
    if (push?.id === h.id && h.by[0] === slot()) h.balls[0] = grown(r, d * fresh)
    if (hypot(at.x - path.cx, at.z - path.cz) >= markEvery) {
      mark({ x: at.x, z: at.z, w, id: h.id, along: path.along, from: path.before && hypot(path.before.x - at.x, path.before.z - at.z) < 4 * markEvery ? path.before : undefined, bare: soft(at.x, at.z) })
      path.before = marks.at(-1)
      path.cx = at.x
      path.cz = at.z
      revision++
    }
    path.creak -= d
    if (path.creak < 0) {
      // Dry snow packs with a creak now and then, not at every step.
      path.creak = .5 + .35 * Math.random()
      sound('pack', at, .45 + .9 * r)
    }
  }
  // Friends push from where they are drawn, between two words from the host.
  function carry(h, dt) {
    const p = h.by[0] >= 0 && h.by[0] !== slot() && friends().find(p => p.slot === h.by[0])
    if (!p) {
      delete h.at
      return
    }
    const r = h.balls[0], was = h.at ?? { x: h.x, z: h.z, yaw: atan2(p.x - h.x, p.z - h.z) }, turn = wrap(p.yaw - was.yaw), yaw = was.yaw + turn * (1 - exp(-3 * dt)), to = ahead(yaw, r + arms, p)
    // The host's word counts if the two are far apart, as against a wall.
    const off = hypot(to.x - h.x, to.z - h.z), k = off > 1.3 ? 0 : 1
    h.at = { yaw, x: h.x + (to.x - h.x) * k, z: h.z + (to.z - h.z) * k }
  }

  // Heard and seen by everybody, however they learnt of it.
  function notice() {
    const now = new Map(list().map(h => [h.id, { n: h.balls.length, held: crewOf(h), tip: h.tip, look: worn.map(part => h[part]).join(''), whole: finished(h) }]))
    if (known) for (const h of list()) {
      const was = known.get(h.id), is = now.get(h.id), at = place(h), top = () => ({ x: at.x, y: snowTop(at.x, at.z) + centres(h.balls).at(-1), z: at.z })
      if (hypot(at.x - s.x, at.z - s.z) > 40) continue
      if (!was) {
        if (is.held) sound('pat', at)
        continue
      }
      if (is.n > was.n) {
        sound('heap', at)
        puff({ ...top(), y: top().y - .8 * h.balls.at(-1) })
      } else if (is.n < was.n || is.look !== was.look || is.tip < was.tip) sound('pat', at)
      else if (is.tip > was.tip) sound('heap', at, .4)
      if (is.whole && !was.whole && hypot(at.x - s.x, at.z - s.z) < 7) done()
    }
    known = now
  }
  function step(dt) {
    waiting -= dt
    if (owed && !receipts && waiting <= 0) finish(false)
    if (!guest()) {
      if (owed || receipts) disconnect()
      shared = []
    }
    beat += dt
    if (s.season !== 3) {
      // They melt out of sight and are there again with the next snow.
      for (const h of list()) {
        h.by = [-1, -1]
        delete h.at
        delete h.path
      }
      push = follow = known = undefined
      wipe()
      return false
    }
    if (!guest()) {
      const here = new Set([slot(), ...friends().map(p => p.slot)])
      let gone = false
      for (const h of own) for (const by of [...h.by]) if (by >= 0 && !here.has(by)) {
        letGo(h, by)
        gone = true
      }
      if (gone) tellAll()
    }
    let ball = mine(), stirred = false
    if (ball && (busy() || heldItem(s))) {
      release()
      ball = undefined
    }
    if (!ball) push = follow = undefined
    else if (ball.by[0] === slot()) stirred = !!lead(ball, dt)
    else stirred = !!besides(ball, dt)
    for (const h of list()) {
      carry(h, dt)
      if (crewOf(h)) {
        const before = laid
        trace(h)
        stirred ||= !!h.at || before !== laid
      } else delete h.path
    }
    notice()
    return stirred || !!mine()
  }

  // ---- Friends ----
  function requested(text, pose, by, tell = send) {
    const deed = readDeed(text)
    if (!deed || s.season !== 3 || !within(own, deed, pose) || !apply(own, deed, by)) return false
    tell(writeList(own))
    return true
  }
  function match(text) {
    if (typeof text !== 'string') return false
    if (receipts && guest() && text === 'no') {
      if (expired) expired--
      else finish(false)
      return true
    }
    const first = guest() && text.startsWith('all ')
    const accepted = guest() && receipts && text.startsWith('yes ')
    const next = readList(first || accepted ? text.slice(4) : text)
    if (!next) return false
    if (accepted && expired) {
      expired--
      return true
    }
    if (!guest()) {
      // Back after a refresh. Nobody has hold of anything yet.
      own = next.map(h => ({ ...h, by: [-1, -1] }))
      return true
    }
    if (first) {
      finish(false)
      receipts = true
      expired = 0
    }
    const old = new Map(shared.map(h => [h.id, h]))
    shared = next
    if (!owed) waiting = 0
    for (const h of next) {
      const was = old.get(h.id)
      if (!was) continue
      Object.assign(h, { at: was.at, path: was.path })
      // The ball in front of me is where I have pushed it.
      if (push?.id === h.id && h.by[0] === slot()) Object.assign(h, { x: was.x, z: was.z, balls: was.balls })
    }
    // On older walks there is no private reply. Match only the exact
    // change requested. Other updates can arrive first on a busy walk.
    if (accepted) finish(true)
    else if (owed && !receipts && next.find(h => h.id === owed.id)?.[owed.part] === owed.expected) finish(true)
    return true
  }
  // The host has left, and those of the walk are looked after here from now on.
  function adopt() {
    disconnect()
    own = [...shared]
  }
  // A new morning finds the snow untouched.
  function fresh() {
    own = []
    push = follow = known = undefined
    wipe()
  }
  // A snowball in the air meets one of the balls, or the head of a snowman.
  function struck({ x, y, z }, r) {
    if (s.season !== 3) return
    for (const h of list()) {
      const at = place(h)
      if (hypot(at.x - x, at.z - z) > h.balls[0] + r) continue
      const ground = snowTop(at.x, at.z), i = centres(h.balls).findIndex((up, i) => hypot(at.x - x, ground + up - y, at.z - z) < .95 * h.balls[i] + r)
      if (i >= 0) return { id: h.id, head: i > 0 && i === h.balls.length - 1 }
    }
  }
  function hit({ id, head }) {
    const h = list().find(h => h.id === id)
    if (head && h && h.tip < tips) {
      const before = waiting
      perform({ act: 'hit', id })
      waiting = before
    }
  }
  // Both hands on the ball, for the arms of whoever pushes.
  function hands(p) {
    if (s.season !== 3) return null
    const h = heldBy(list(), p === s ? slot() : p.slot)
    if (!h) return null
    const at = place(h), [r] = h.balls, dx = p.x - at.x, dz = p.z - at.z, d = hypot(dx, dz) || 1, high = .42 * r, across = min(.15, .7 * r), out = .98 * Math.sqrt(max(0, r * r - high * high - across * across))
    const y = snowTop(at.x, at.z) + .9 * r + high
    return [-1, 1].map(side => ({ x: at.x + dx / d * out + side * across * dz / d, y, z: at.z + dz / d * out - side * across * dx / d }))
  }
  return {
    target, options, use, steer, step, release, blocks, footing, requested, match, adopt, fresh, dawn, disconnect, struck, hit, hands, marks, spots,
    row: () => writeList(own),
    get list() { return s.season === 3 ? list() : [] },
    get rolling() { return !!mine() },
    get revision() { return revision },
    get laid() { return laid },
    centre: place,
    status: () => ({ rolling: mine() ? { id: mine().id, r: +mine().balls[0].toFixed(3), leads: !!push, crew: crewOf(mine()) } : null, track: marks.length,
      list: s.season === 3 ? list().map(h => ({ id: h.id, x: +place(h).x.toFixed(2), z: +place(h).z.toFixed(2), balls: h.balls.map(r => +r.toFixed(3)), by: h.by, ...Object.fromEntries([...worn, 'tip'].filter(k => h[k]).map(k => [k, h[k]])) })) : [] }),
  }
}
