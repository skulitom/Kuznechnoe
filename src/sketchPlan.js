// What everybody on a walk has drawn on the map. Each has a copy of all lines, and whoever leads the
// walk passes them on. A line belongs to whoever drew it and wears the colour of their number. Its
// name begins with a mark that only its author uses, so it stays theirs after a refresh, on the next
// walk, and when a friend takes over the lead.
//
// Messages cross on the way, and whoever leads may change at any moment. So every line counts its
// turns: rubbed out is one more, brought back another one. The higher turn is the newer state, and of
// the same turn the longer line. That way all copies end up the same, in whatever order they hear of it.
const { abs, floor, hypot, max, min, round } = Math
const signs = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const worth = new Map([...signs].map((sign, i) => [sign, i]))

export const grain = 4 // points for every metre, in both directions
const reach = 6000 * grain // nobody draws further out than this
const hop = 2047 // from one point to the next, in points
const middle = 2 ** 17
const markLong = 4
const lastTurn = 62
// One person’s share, and what a host accepts of one person and altogether.
export const most = { lines: 400, points: 12000 }
const allowed = { lines: 500, points: 15000 }, inAll = { lines: 2400, points: 60000 }
// Messages of more than 440 characters are thrown away, and this one still gets a word in front.
export const longest = 428

function write(n, size) {
  let text = ''
  for (; size--; n = floor(n / 64)) text = signs[n % 64] + text
  return text
}
function read(text, at, size) {
  let n = 0
  while (size--) n = n * 64 + worth.get(text[at++])
  return n
}
// A run of points: the first counted from the middle of the town, each other from the one before.
export function writeRun(points, from = 0, to = points.length / 2) {
  let text = write(points[2 * from] + middle, 3) + write(points[2 * from + 1] + middle, 3)
  for (let i = 2 * from + 2; i < 2 * to; i += 2) text += write(points[i] - points[i - 2] + hop + 1, 2) + write(points[i + 1] - points[i - 1] + hop + 1, 2)
  return text
}
export function readRun(text) {
  if (typeof text !== 'string' || text.length < 6 || text.length % 4 !== 2 || !/^[\w-]+$/.test(text)) return
  let x = read(text, 0, 3) - middle, z = read(text, 3, 3) - middle
  const points = [x, z]
  for (let i = 6; i < text.length; i += 4) {
    x += read(text, i, 2) - hop - 1
    z += read(text, i + 2, 2) - hop - 1
    points.push(x, z)
  }
  return points.every(v => abs(v) <= reach) ? points : undefined
}
const any = size => Array.from({ length: size }, () => signs[floor(Math.random() * 64)]).join('')
export const newMark = () => any(markLong)

// How far (x, z) is from the way between two points, all in the same measure.
export function apart(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, long = dx * dx + dz * dz
  const t = long && max(0, min(1, ((x - ax) * dx + (z - az) * dz) / long))
  // The map bounds both coordinates. This distance is measured up to
  // 64 times for each movement of the pen, even when it barely moves.
  const side = x - ax - t * dx, rise = z - az - t * dz
  return Math.sqrt(side * side + rise * rise)
}
// A hand gives many more points than its line needs. This keeps those where the line bends by more
// than `fine`, and with rest() the one where the pen is just now.
export function tracer(add, fine) {
  let last, since = []
  return {
    move(x, z) {
      if (!last) return void add(...(last = [x, z]))
      if (since.some(p => apart(p[0], p[1], last[0], last[1], x, z) > fine)) {
        add(...(last = since.at(-1)))
        since = []
      }
      since.push([x, z])
      // A pen that rests says nearly the same again and again. Every second place will do then.
      if (since.length > 64) since = since.filter((_, i) => i % 2 === 0)
    },
    rest() {
      const tip = since.at(-1)
      if (!tip || hypot(tip[0] - last[0], tip[1] - last[1]) < 2 * fine) return
      add(...(last = tip))
      since = []
    },
  }
}

// `kept` is what mineToKeep gave on the last visit, if there was one.
export function sketchBook(kept) {
  let own = typeof kept?.mark === 'string' && /^[\w-]{4}$/.test(kept.mark) ? kept.mark : newMark(), begun = new Set()
  const lines = new Map(), gone = new Map(), numbers = new Map([[own, 0]]), links = new WeakMap()
  let here = new Set([own]), version = 1, borrowed = false
  const markOf = id => id.slice(0, markLong)
  const length = line => line.points.length / 2
  const turnOf = id => lines.get(id)?.turn ?? gone.get(id) ?? -1
  // `shown` is how much of a friend's line has been drawn here, which runs after what has arrived,
  // and `grown` when the pen was last at it.
  const fresh = (id, turn = 0) => ({ id, turn, points: [], box: [Infinity, Infinity, -Infinity, -Infinity], shown: Infinity, grown: -Infinity })

  function put(id, turn) {
    const line = fresh(id, turn)
    lines.delete(id)
    gone.delete(id)
    lines.set(id, line)
    version++
    return line
  }
  function remove(id, turn) {
    lines.delete(id)
    gone.delete(id)
    gone.set(id, turn)
    if (gone.size > 4000) gone.delete(gone.keys().next().value)
    version++
  }
  // A name for a new line. Counting would give the same one twice when a page ends before it has written
  // down its last line, or in two windows.
  function newName(who = own) {
    let id
    do id = who + any(3)
    while (turnOf(id) >= 0)
    if (who === own) begun.add(id)
    return id
  }
  function append(line, points) {
    const { box } = line
    for (let i = 0; i < points.length; i += 2) {
      const x = points[i], z = points[i + 1]
      line.points.push(x, z)
      box[0] = min(box[0], x)
      box[1] = min(box[1], z)
      box[2] = max(box[2], x)
      box[3] = max(box[3], z)
    }
    version++
  }
  // What one person has drawn, or with no mark everybody.
  function used(of) {
    const sum = { lines: 0, points: 0 }
    for (const line of lines.values()) if (!of || markOf(line.id) === of) {
      sum.lines++
      sum.points += length(line)
    }
    return sum
  }
  const over = (sum, limit) => sum.lines > limit.lines || sum.points > limit.points
  // Older lines of people who are gone make room for new ones.
  function fits(id, more) {
    const plus = sum => ({ lines: sum.lines + !lines.has(id), points: sum.points + more })
    if (over(plus(used(markOf(id))), allowed)) return false
    let all = plus(used())
    for (const old of over(all, inAll) ? [...lines.values()] : []) {
      if (!over(all, inAll)) break
      if (old.id === id || here.has(markOf(old.id))) continue
      remove(old.id, old.turn + 1)
      all = { lines: all.lines - 1, points: all.points - length(old) }
    }
    return !over(all, inAll)
  }
  // Somebody else's line can only be rubbed out once they have left.
  const free = id => markOf(id) === own || !here.has(markOf(id))

  // For each connection: what the other side has, so that each only says what is missing there.
  function known(link) {
    let k = links.get(link)
    if (!k) links.set(link, k = { told: new Map(), names: new Map(), refused: new Set(), version: 0, sent: -Infinity, open: false, done: false, taken: false, mark: null, claimed: null })
    return k
  }
  // The next message for this connection, if there is anything to say. A guest first says which lines
  // are theirs. Then the host sends everything there is, the guest whatever the host has not got, and
  // from then on both whatever changes.
  function nextFor(link, guest, now = Date.now()) {
    const k = known(link)
    if (guest && k.claimed !== own) {
      // Who else is here, the host tells.
      if (!k.claimed) here = new Set()
      here.add(k.claimed = own)
      return '=' + numbers.get(own) + own
    }
    if (k.taken) {
      k.taken = false
      return '!'
    }
    if (!k.open || k.version === version) return
    const words = [], then = []
    let room = longest - 2, more = false
    function say(word, after) {
      if (word.length + 1 > room) return !(more = true)
      room -= word.length + 1
      words.push(word)
      then.push(after)
      return true
    }
    if (!guest) for (const [who, n] of numbers) {
      const name = (here.has(who) ? '=' : '~') + n
      if (k.names.get(who) !== name && !say(name + who, () => k.names.set(who, name))) break
    }
    if (!more) for (const id of k.refused) if (!say('x' + id, () => k.refused.delete(id))) break
    if (!more) for (const [id, [turn]] of k.told) {
      const last = lines.has(id) ? 0 : gone.get(id)
      if (last === undefined) k.told.delete(id)
      else if (last > turn && !say('-' + id + signs[last], () => k.told.set(id, [last, 0]))) break
    }
    if (!more) for (const line of lines.values()) {
      const { id, turn, points } = line, [t, to] = k.told.get(id) ?? [-1, 0], from = t === turn ? to : 0, all = length(line), who = markOf(id)
      // No higher turn fits after the final erasure. A returning
      // artist's copy still takes precedence on the other pages.
      const returning = !guest && t > lastTurn && who !== k.mark && here.has(who)
      if (t > turn && !returning || from >= all) continue
      // A host who has just taken over may not know yet whose lines these are.
      if (guest && who !== own && !k.names.has(who) && !say('~' + (numbers.get(who) ?? 0) + who, () => k.names.set(who, '~'))) break
      const head = (now - line.grown < 5000 ? '+' : ':') + id + signs[turn] + from.toString(36) + '.', place = floor((room - 1 - head.length - 6) / 4) + 1
      // Rather another message than crumbs of a line.
      if (place < min(all - from, 12)) {
        more = true
        break
      }
      const end = min(all, from + place)
      say(head + writeRun(points, from, end), () => k.told.set(id, [turn, end]))
      if (end < all) more = true
      if (more) break
    }
    // A line that is just being drawn comes in a few larger pieces.
    if (k.done && !more && longest - room < 160 && now - k.sent < 100) return
    for (const after of then) after()
    if (!more) {
      k.version = version
      if (!k.done && !guest) words.push('.')
      k.done = true
    }
    if (!words.length) return
    k.sent = now
    return words.join(' ')
  }

  // A guest says which lines are theirs.
  function claim(k, who, n) {
    k.open = true
    k.version = 0
    // Two windows of one browser have the same mark, so the second one has to take another.
    if (who !== k.mark && here.has(who)) return void (k.taken = true)
    if (k.mark && k.mark !== who) here.delete(k.mark)
    for (const other of [...numbers.keys()]) if (!here.has(other) && other !== who && !used(other).lines) numbers.delete(other)
    k.mark = who
    here.add(who)
    numbers.set(who, n)
    version++
  }
  // Nobody changes the lines of somebody who is here. The host's own state becomes the newer one.
  function insist(id, turn) {
    const line = lines.get(id), next = turn + 1 + !(turn % 2)
    if (!line) return void (turn % 2 || remove(id, turn + 1))
    if (next > lastTurn) return
    line.turn = next
    version++
  }
  // The other side has this much of a line.
  function hear(k, guest, id, turn, start, points, live, now, news) {
    const who = markOf(id), mine = turnOf(id), theirs = start + points.length / 2, newer = turn > mine
    let line = lines.get(id)
    k.version = 0
    // Only the author, or the host speaking for a present author,
    // can bring back a line over its last erasure.
    const returning = mine > lastTurn && !start && (guest ? who !== own && here.has(who) : who === k.mark)
    if (turn < mine && !returning) return void k.told.set(id, [turn, theirs])
    // An earlier copy or a friend's undo can arrive even after the
    // first exchange. I know which of my strokes remain, even after
    // clearing more than 300 of them.
    if (guest && who === own && !line) {
      k.told.set(id, [turn, theirs])
      return remove(id, turn + 1)
    }
    if (!guest && who !== k.mark && here.has(who)) {
      if (newer || theirs > length(line)) insist(id, turn)
      if (turnOf(id) >= 0) k.told.set(id, [turn, theirs])
      return
    }
    const has = line && (!newer || who === own) ? length(line) : 0, more = points.slice(2 * max(0, has - start))
    // The beginning is missing here. A guest hears of it again, and says the whole line anew.
    if (start > has) return guest ? undefined : (k.told.set(id, [turn, theirs]), remove(id, turn + 1))
    if (!guest && !fits(id, more.length / 2)) {
      if (line || gone.has(id)) remove(id, turn + 1)
      k.told.set(id, [turn + 1, 0])
      if (k.refused.size < 1000) k.refused.add(id)
      return
    }
    k.told.set(id, [turn, theirs])
    if (!line || newer && who !== own) line = put(id, turn)
    else if (newer) {
      line.turn = turn
      version++
    }
    if (more.length) append(line, more)
    if (!numbers.has(who)) numbers.set(who, 0)
    if (!more.length || who === own) return
    news[live ? 'drew' : 'more'].add(numbers.get(who))
    if (!live) return
    line.shown = min(line.shown, has)
    line.grown = now
  }
  // The other side has rubbed a line out.
  function lost(k, guest, id, turn) {
    const who = markOf(id), line = lines.get(id)
    k.version = 0
    if (turnOf(id) < 0) return
    k.told.set(id, [turn, 0])
    if (turn <= turnOf(id)) return
    if (guest) {
      // A friend has tidied up while I was away. It is still mine, and here it is again.
      if (!line || who !== own || turn >= lastTurn) return remove(id, turn)
      line.turn = turn + 1
      version++
    } else if (who === k.mark || !here.has(who)) remove(id, turn)
    else insist(id, turn)
  }
  // `n` is the number of whoever is at the other end. Says which numbers are drawing just now, whose
  // older lines came along, and whether one of my own did not find room at the host.
  function receive(text, link, guest, n, now = Date.now()) {
    const k = known(link), news = { drew: new Set(), more: new Set(), full: false }
    for (const word of text.split(' ')) {
      const [, kind, by, who] = /^([=~])([0-3])([\w-]{4})$/.exec(word) ?? []
      if (kind) {
        if (guest) {
          k.names.set(who, kind)
          numbers.set(who, +by)
          if (kind === '=') here.add(who)
          else if (who !== own) here.delete(who)
          version++
        } else if (kind === '=') claim(k, who, n)
        else if (k.open && !numbers.has(who) && numbers.size < 200) {
          numbers.set(who, +by)
          version++
        }
        continue
      }
      if (!guest && !k.open) continue
      const [, how, id, turn, at, run] = /^([+:])([\w-]{7})([\w-])([\da-z]{1,3})\.([\w-]+)$/.exec(word) ?? []
      const points = id && worth.get(turn) % 2 === 0 && readRun(run)
      if (points) hear(k, guest, id, worth.get(turn), parseInt(at, 36), points, how === '+', now, news)
      const [, rubbed, after] = /^-([\w-]{7})([\w-])$/.exec(word) ?? []
      if (rubbed && worth.get(after) % 2) lost(k, guest, rubbed, worth.get(after))
      if (!guest) continue
      const [, unwanted] = /^x([\w-]{7})$/.exec(word) ?? []
      if (unwanted && lines.has(unwanted)) {
        news.full ||= markOf(unwanted) === own
        remove(unwanted, turnOf(unwanted) + 1)
        k.told.delete(unwanted)
      } else if (word === '!') {
        // My other window has this mark, and all the lines that go with it. What I have drawn in this
        // one stays mine.
        const old = own, moved = begun
        do own = newMark()
        while (numbers.has(own))
        here.delete(old)
        here.add(own)
        numbers.set(own, numbers.get(old))
        begun = new Set()
        borrowed = true
        // The pen may still be down. Its line and even a stroke that
        // only survives in Undo must change names along with the page.
        news.renamed = new Map()
        for (const id of moved) {
          const next = newName(), line = lines.get(id)
          news.renamed.set(id, next)
          if (line) {
            lines.delete(id)
            append(put(next, 0), line.points)
          } else if (gone.delete(id)) remove(next, 1)
        }
        version++
      } else if (word === '.') {
        // Now I have seen all that is on the host's map. Whoever is here sees to their own lines, and
        // what is missing of them was rubbed out while I was away. The rest I can add.
        k.open = true
        k.version = 0
        for (const line of [...lines.values()]) {
          const who = markOf(line.id), to = k.told.get(line.id)?.[1] ?? 0
          if (who === own || !here.has(who)) continue
          if (!to) lines.delete(line.id)
          else line.points.length = min(line.points.length, 2 * to)
          version++
        }
      }
    }
    return news
  }

  const book = {
    lines,
    get version() { return version },
    get mark() { return own },
    // The number whose colour a line wears, or with no line my own.
    number: id => numbers.get(id ? markOf(id) : own) ?? 0,
    mine: id => markOf(id) === own,
    free,
    get full() {
      const { lines, points } = used(own)
      return lines >= most.lines || points >= most.points
    },
    // A new line that begins here, unless the map is full.
    begin(x, z, now) {
      if (book.full) return
      const id = newName()
      put(id, 0)
      book.extend(id, x, z, now)
      return id
    },
    // On to this point, in metres. Says whether there was room for it.
    extend(id, x, z, now = Date.now()) {
      const line = lines.get(id), room = most.points - used(own).points
      if (!line || room <= 0) return false
      const [a, b] = [x, z].map(v => max(-reach, min(reach, round(v * grain)))), [u, v] = line.points.slice(-2)
      if (a === u && b === v) return true
      const parts = u === undefined ? 1 : Math.ceil(max(abs(a - u), abs(b - v)) / hop), on = []
      for (let i = 1; i <= min(parts, room); i++) on.push(i === parts ? a : round(u + (a - u) * i / parts), i === parts ? b : round(v + (b - v) * i / parts))
      append(line, on)
      line.grown = now
      return parts <= room
    },
    rub(id) {
      const line = lines.get(id)
      if (!line || !free(id)) return
      remove(id, line.turn + 1)
      return line
    },
    putBack({ id, points }) {
      if (lines.has(id) || !free(id)) return false
      // The last character on the wire still means erased. Leave that
      // erasure in place for old copies and restore under a fresh name.
      const turn = turnOf(id) + 1
      const line = turn > lastTurn ? put(newName(markOf(id)), 0) : put(id, turn)
      append(line, points)
      return line.id
    },
    // Lines within `wide` metres of the way from one point to another, or of a single point.
    near(x, z, wide, X = x, Z = z) {
      const found = [], w = wide * grain, steps = max(1, Math.ceil(hypot(X - x, Z - z) / wide))
      for (const { id, points, box } of lines.values()) {
        if (max(x, X) * grain < box[0] - w || min(x, X) * grain > box[2] + w || max(z, Z) * grain < box[1] - w || min(z, Z) * grain > box[3] + w) continue
        search: for (let k = 0; k <= steps; k++) {
          const a = (x + (X - x) * k / steps) * grain, b = (z + (Z - z) * k / steps) * grain
          for (let i = 0; i < points.length; i += 2) {
            const j = max(0, i - 2)
            if (apart(a, b, points[j], points[j + 1], points[i], points[i + 1]) > w) continue
            found.push(id)
            break search
          }
        }
      }
      return found
    },
    next: nextFor,
    receive,
    // My number on this walk.
    set own(n) {
      if (numbers.get(own) === n) return
      numbers.set(own, n)
      version++
    },
    // The host says that whoever had this number has left. Their lines stay, for everybody to rub out.
    left(n) {
      for (const who of [...here]) if (who !== own && numbers.get(who) === n && here.delete(who)) version++
    },
    // From here on nobody else is there, or nobody has said yet who they are.
    alone() {
      here = new Set([own])
      version++
    },
    // Another walk begins, with what I have drawn myself.
    renew() {
      for (const list of [lines, gone]) for (const id of [...list.keys()]) if (markOf(id) !== own) list.delete(id)
      for (const who of [...numbers.keys()]) if (who !== own) numbers.delete(who)
      book.alone()
    },
    // My own lines for the next visit, unless my other window sees to them. Friends may still have some
    // that I have rubbed out since we met.
    get mineToKeep() {
      return borrowed ? null : { mark: own, lines: written(book.mine), rubbed: rubbedOut(book.mine) }
    },
    // The others' for a refresh.
    get othersToKeep() {
      const others = id => !book.mine(id)
      return { numbers: [...numbers].filter(([who]) => who !== own).map(([who, n]) => who + n), lines: written(others), rubbed: rubbedOut(others) }
    },
    // Whatever comes out of the browser's storage may have been written by another version.
    bringBack(from) {
      for (const name of Array.isArray(from?.numbers) ? from.numbers.slice(0, 200) : []) {
        if (typeof name !== 'string') continue
        const [, who, n] = /^([\w-]{4})([0-3])$/.exec(name) ?? []
        if (who && who !== own) numbers.set(who, +n)
      }
      let sum = used().points
      for (const item of Array.isArray(from?.lines) ? from.lines.slice(0, inAll.lines) : []) {
        if (!Array.isArray(item)) continue
        const [id, run, turn] = item
        if (typeof id !== 'string' || !/^[\w-]{7}$/.test(id) || lines.has(id)) continue
        // Six characters for the first point, then four each. A broken
        // line must not spend the space needed by the rest of the map.
        if (typeof run !== 'string' || run.length > 2 + 4 * (inAll.points - sum)) continue
        const points = readRun(run)
        if (!points) continue
        sum += points.length / 2
        append(put(id, Number.isInteger(turn) && turn > 0 && turn <= lastTurn && turn % 2 === 0 ? turn : 0), points)
        if (!numbers.has(markOf(id))) numbers.set(markOf(id), 0)
      }
      for (const item of Array.isArray(from?.rubbed) ? from.rubbed.slice(0, 300) : []) {
        if (typeof item !== 'string') continue
        const [, id, turn] = /^([\w-]{7})([\w-])$/.exec(item) ?? []
        if (id && !lines.has(id) && worth.get(turn) % 2) gone.set(id, worth.get(turn))
      }
    },
  }
  const written = which => [...lines.values()].filter(({ id }) => which(id)).map(({ id, points, turn }) => [id, writeRun(points), ...turn ? [turn] : []])
  const rubbedOut = which => [...gone].filter(([id]) => which(id)).slice(-300).map(([id, turn]) => id + signs[turn])
  book.bringBack({ lines: kept?.lines, rubbed: kept?.rubbed })
  return book
}

// Two windows can draw independently, even before either has saved its
// mark. Apply just the edits since this window's last successful save.
// An unchanged line may have been erased in the meantime.
export function mergeSketch(before, mine, other, aliases) {
  const kept = sketchBook(other).mineToKeep
  function rows({ lines, rubbed }) {
    const out = new Map()
    for (const [id, run, turn = 0] of lines) out.set(id, { run, turn })
    for (const item of rubbed) out.set(item.slice(0, -1), { turn: worth.get(item.at(-1)) })
    return out
  }
  const was = rows(before), local = rows(mine), saved = rows(kept)
  const same = (a, b) => a?.turn === b?.turn && a?.run === b?.run
  const name = id => aliases.get(id) ?? kept.mark + id.slice(markLong)
  // Wiping a full map can erase more than the 300 remembered erasures.
  for (const [id, old] of was) {
    if (!local.has(id) && same(saved.get(name(id)), old)) saved.delete(name(id))
  }
  for (const [id, row] of local) {
    const old = was.get(id)
    if (same(row, old)) continue
    let key = name(id)
    const there = saved.get(key)
    if (!old && there && !same(there, row)) {
      // The three random letters after the mark can coincide. Remember
      // the replacement so an undo still addresses the right stroke.
      do key = kept.mark + any(3)
      while (saved.has(key) || local.has(mine.mark + key.slice(markLong)))
      aliases.set(id, key)
    } else if (there && (there.turn > row.turn || there.turn === row.turn &&
      (there.run?.length ?? 0) >= (row.run?.length ?? 0))) continue
    saved.delete(key)
    saved.set(key, row)
  }
  const lines = [], rubbed = []
  let points = 0
  for (const [id, { run, turn }] of saved) {
    if (run) {
      points += (run.length - 2) / 4
      lines.push([id, run, ...turn ? [turn] : []])
    } else rubbed.push(id + signs[turn])
  }
  if (lines.length > most.lines || points > most.points) return null
  return { mark: kept.mark, lines, rubbed: rubbed.slice(-300) }
}
// Metres along a line.
export function long({ points }) {
  let sum = 0
  for (let i = 2; i < points.length; i += 2) sum += hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1])
  return sum / grain
}
// A smooth curve through all points: for each part two handles and its end. Sharp corners stay sharp.
export function bends(points) {
  const n = points.length / 2, out = [], way = []
  for (let i = 1; i < n; i++) {
    const x = points[2 * i] - points[2 * i - 2], z = points[2 * i + 1] - points[2 * i - 1], far = hypot(x, z) || 1
    way.push([x / far, z / far, far / 3])
  }
  function through(i, own) {
    const a = way[i - 1], b = way[i]
    if (!a || !b || a[0] * b[0] + a[1] * b[1] < .5) return own
    const x = a[0] + b[0], z = a[1] + b[1], far = hypot(x, z)
    return [x / far, z / far]
  }
  for (let i = 0; i < n - 1; i++) {
    const [x, z, X, Z] = points.slice(2 * i, 2 * i + 4), third = way[i][2], from = through(i, way[i]), to = through(i + 1, way[i])
    out.push([x + from[0] * third, z + from[1] * third, X - to[0] * third, Z - to[1] * third, X, Z])
  }
  return out
}
