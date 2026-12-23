// The rules of Minesweeper and the sums of the calculator, without a screen.
export const levels = {
  easy: { wide: 9, tall: 9, mines: 10 },
  medium: { wide: 16, tall: 16, mines: 40 },
}

export function minefield({ wide, tall, mines }, random = Math.random) {
  const size = wide * tall
  const mine = new Uint8Array(size), open = new Uint8Array(size), flag = new Uint8Array(size)
  let state = 'ready', left = size - mines
  function around(i) {
    const x = i % wide, y = (i / wide) | 0, list = []
    for (let v = Math.max(0, y - 1); v <= Math.min(tall - 1, y + 1); v++)
      for (let u = Math.max(0, x - 1); u <= Math.min(wide - 1, x + 1); u++) if (u !== x || v !== y) list.push(v * wide + u)
    return list
  }
  const count = i => around(i).reduce((sum, k) => sum + mine[k], 0)
  // The mines are laid after the first cell opens, never on it or beside it.
  function lay(first) {
    const clear = new Set([first, ...around(first)])
    const free = Array.from({ length: size }, (_, i) => i).filter(i => !clear.has(i))
    for (let n = 0; n < mines; n++) mine[free.splice(Math.floor(random() * free.length), 1)[0]] = 1
    state = 'playing'
  }
  function dig(i) {
    if (state === 'won' || state === 'lost' || open[i] || flag[i]) return
    if (state === 'ready') lay(i)
    if (mine[i]) {
      open[i] = 1
      state = 'lost'
      return
    }
    const queue = [i]
    while (queue.length) {
      const k = queue.pop()
      if (open[k] || flag[k]) continue
      open[k] = 1
      left--
      if (!count(k)) queue.push(...around(k).filter(n => !open[n]))
    }
    if (!left) state = 'won'
  }
  return {
    wide, tall, size, dig, count,
    mark(i) {
      if (state !== 'won' && state !== 'lost' && !open[i]) flag[i] ^= 1
    },
    // Open the rest around a number once its mines are all marked.
    chord(i) {
      if (!open[i] || state !== 'playing') return
      const near = around(i)
      if (count(i) && near.reduce((sum, k) => sum + flag[k], 0) === count(i)) for (const k of near) dig(k)
    },
    cell: i => ({ mine: !!mine[i], open: !!open[i], flag: !!flag[i], near: open[i] && !mine[i] ? count(i) : 0 }),
    get state() { return state },
    get unmarked() { return mines - flag.reduce((sum, v) => sum + v, 0) },
  }
}

const digits = 14
export function calculator() {
  // The display rounds. The result behind it keeps every digit.
  let shown = '0', exact = 0, held = null, sign = null, again = null, typing = false, failed = false
  const value = () => (typing ? Number(shown) : exact)
  function show(n) {
    failed = !Number.isFinite(n)
    if (failed) held = sign = again = null
    exact = n
    shown = failed ? 'error' : String(Number(n.toPrecision(digits - 1)))
    typing = false
  }
  const work = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => (b ? a / b : NaN) }
  const alone = { root: n => (n < 0 ? NaN : Math.sqrt(n)), over: n => (n ? 1 / n : NaN), minus: n => -n }
  function clear() {
    shown = '0'
    exact = 0
    held = sign = again = null
    typing = failed = false
  }
  function press(key) {
    if (key === 'C') return clear()
    if (failed) {
      if (!/^\d$/.test(key)) return
      clear()
    }
    if (/^\d$/.test(key)) {
      if (!typing) shown = key
      else if (shown.replace(/\D/g, '').length < digits) shown = shown === '0' ? key : shown === '-0' ? '-' + key : shown + key
      typing = true
    } else if (key === '.') {
      if (!typing) shown = '0'
      if (!shown.includes('.')) shown += '.'
      typing = true
    } else if (key === 'back') {
      if (typing) shown = /^-?.$/.test(shown) ? '0' : shown.slice(0, -1)
    } else if (key === 'CE') {
      shown = '0'
      typing = true
    } else if (key === 'minus' && typing) shown = shown[0] === '-' ? shown.slice(1) : '-' + shown
    else if (alone[key]) {
      show(alone[key](value()))
    } else if (key === '%') show(held === null ? 0 : held * value() / 100)
    else if (work[key]) {
      if (sign && typing) show(work[sign](held, value()))
      if (failed) return
      held = exact = value()
      sign = key
      again = null
      typing = false
    } else if (key === '=') {
      const second = sign ? value() : again?.[1], act = sign ?? again?.[0]
      if (!act) return show(value())
      show(work[act](sign ? held : value(), second))
      if (!failed) again = [act, second]
      held = sign = null
    }
  }
  return { press, get shown() { return shown }, get failed() { return failed } }
}
