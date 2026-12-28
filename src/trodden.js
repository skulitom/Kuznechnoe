import { ownKey } from './gameMode.js'

// Where somebody has walked, for the map that only shows that. The town is divided into squares of
// `cell` metres, and those within `sight` of a walker count as seen. They are kept in the order in
// which they were seen, and written as rows: the row, and the runs in it as start-length.
const { floor, min, max, hypot } = Math
export const cell = 16, side = 350, half = cell * side / 2, sight = 36
const reach = Math.ceil(sight / cell)
// What goes into one message. The parts are complete in themselves and may come in any order, twice too.
const longest = 900
const row = /^([0-9a-z]{1,2})((?::[0-9a-z]{1,2}-[0-9a-z]{1,2})+)$/

export const cellAt = (x, z) => {
  const i = floor((x + half) / cell), j = floor((z + half) / cell)
  return i >= 0 && j >= 0 && i < side && j < side ? j * side + i : -1
}
export function writeCells(cells) {
  const rows = new Map(), parts = []
  for (const at of [...cells].sort((a, b) => a - b)) {
    const j = floor(at / side), i = at % side, runs = rows.get(j) ?? rows.set(j, []).get(j), last = runs.at(-1)
    if (last && last[0] + last[1] === i) last[1]++
    else runs.push([i, 1])
  }
  let part = ''
  for (const [j, runs] of rows) for (let k = 0; k < runs.length; k += 60) {
    const text = j.toString(36) + runs.slice(k, k + 60).map(run => ':' + run.map(v => v.toString(36)).join('-')).join('')
    if (part && part.length + text.length >= longest) {
      parts.push(part)
      part = ''
    }
    part += (part && ' ') + text
  }
  return part ? [...parts, part] : parts
}
// Undefined for anything but rows of squares that exist.
export function readCells(text) {
  if (typeof text !== 'string' || text.length > longest + 600) return
  const cells = []
  for (const each of text.split(' ')) {
    const [, at, runs] = row.exec(each) ?? [], j = parseInt(at, 36)
    if (!(j < side)) return
    for (const run of runs.slice(1).split(':')) {
      const [i, n] = run.split('-').map(v => parseInt(v, 36))
      if (!n || i + n > side) return
      for (let k = 0; k < n; k++) cells.push(j * side + i + k)
    }
  }
  return cells
}

export function trodden({ storage = () => localStorage } = {}) {
  const key = ownKey('walked.v1'), seen = new Uint8Array(side * side), order = []
  let unsaved = 0, lastAt = new Map(), stored = null
  function add(cells) {
    let fresh = 0
    for (const at of cells) if (!seen[at]) {
      seen[at] = 1
      order.push(at)
      fresh++
    }
    unsaved += fresh
    return fresh > 0
  }
  function load(text) {
    if (text === stored) return
    let parts
    try { parts = JSON.parse(text) } catch { /* Keep exploring with the cells we have. */ }
    if (Array.isArray(parts)) for (const part of parts) add(readCells(part) ?? [])
    stored = text
  }
  try { load(storage().getItem(key)) } catch { /* Retry when saving. */ }
  unsaved = 0
  // Somebody stands there. `who` tells walkers apart, so that standing still costs nothing.
  function mark(x, z, who = 0) {
    const here = cellAt(x, z), i = here % side, j = floor(here / side)
    const quarter = here < 0 ? -1 : floor((x + half) / 4) * 2000 + floor((z + half) / 4)
    if (here < 0 || lastAt.get(who) === quarter) return false
    lastAt.set(who, quarter)
    const cells = []
    for (let b = max(0, j - reach); b <= min(side - 1, j + reach); b++) for (let a = max(0, i - reach); a <= min(side - 1, i + reach); a++) {
      const far = hypot((a + .5) * cell - half - x, (b + .5) * cell - half - z)
      if (far < sight) cells.push([far, b * side + a])
    }
    return add(cells.sort(([a], [b]) => a - b).map(([, at]) => at))
  }
  return {
    order, mark,
    known: (x, z) => seen[cellAt(x, z)] === 1,
    has: at => seen[at] === 1,
    // For friends, and what they send.
    news: () => writeCells(order),
    merge(text) {
      const cells = readCells(text)
      return !!cells && add(cells)
    },
    save() {
      if (!unsaved) return true
      try {
        // Another walk may have explored a different road. Seen squares
        // only accumulate, so combine the two maps before writing either.
        const store = storage()
        load(store.getItem(key))
        const text = JSON.stringify(writeCells(order))
        store.setItem(key, text)
        stored = text
        unsaved = 0
        return true
      } catch { return false }
    },
  }
}
