// The same narrow, rather hurried capitals on plaster and timber. Each
// stroke can be traced twice, including on machines without Cyrillic fonts.
const letters = {
  A: 'M0 12L4 0 7 12M1 8L7 7',
  B: 'M1 12L0 0C9 -2 8 5 1 6C9 4 10 12 0 12',
  C: 'M7 1C0 -4 -3 16 7 11',
  D: 'M1 12L0 0C10 -1 9 12 0 12',
  E: 'M7 0L1 1 0 12 7 11M0 6L5 5',
  F: 'M0 12L1 1 7 0M0 6L5 5',
  G: 'M7 1C0 -4 -3 16 7 11L7 6 4 7',
  H: 'M0 0L1 12M7 0L6 12M0 7L7 5',
  I: 'M1 0L.5 12',
  J: 'M7 0Q8 17 0 11',
  K: 'M0 0L1 12M7 0L1 6 8 12',
  L: 'M1 0L0 12 7 11',
  M: 'M0 12L1 0 4 8 7 0 8 12',
  N: 'M0 12L0 0 7 12 7 0',
  O: 'M5 0C-1 -1 -2 13 3 12C8 12 9 0 4 0',
  P: 'M1 12L0 1C9 -3 10 7 1 6',
  R: 'M1 12L0 1C9 -3 10 7 1 6L8 12',
  S: 'M7 1C3 -3 -4 3 3 6S7 14 0 11',
  T: 'M0 1L8 0M4 1L3 12',
  U: 'M0 0C0 6 -1 13 4 12Q8 12 7 0',
  W: 'M0 0L1 12 5 4 7 12 9 0',
  X: 'M0 0L7 12M7 0L0 12',
  Y: 'M0 0L4 6 7 0M4 6L3 12',
  Б: 'M7 0L0 1 1 12C10 13 9 4 1 6',
  Г: 'M0 12L1 1 7 0',
  Д: 'M0 14L0 11 9 11 9 14M1 11Q3 6 3 1L7 0 8 11',
  Ё: 'M7 0L1 1 0 12 7 11M0 6L5 5M2 -2V-2.6M6 -2V-2.7',
  Ж: 'M0 0L5 6 10 0M0 12L5 6 10 12M5 0L5 12',
  З: 'M0 1C7 -3 10 4 2 6C10 4 8 14 0 11',
  И: 'M0 0L0 12 7 0 7 12',
  Й: 'M0 0L0 12 7 0 7 12M1 -3Q3 0 6 -3',
  Л: 'M0 12Q2 11 3 1L7 0 7 12',
  П: 'M0 12L0 1 7 0 7 12',
  У: 'M0 0L4 7M7 0Q4 12 0 12',
  Ш: 'M0 0L0 12 9 11 9 0M4 1L4 11',
  Ц: 'M0 0L0 11 8 10 8 14M7 0L6 10',
  Ч: 'M0 0Q-1 8 7 5M7 0L6 12',
  Ы: 'M0 0L1 12C7 12 8 5 1 6M9 0L9 12',
  Ь: 'M0 0L1 12C9 12 10 4 1 6',
  Ю: 'M0 0L1 12M0 7L4 6M8 0C3 -1 2 13 7 12C12 12 12 0 8 0',
  Я: 'M6 12L7 0C-1 0 -3 7 6 6M5 6L0 12',
  0: 'M4 0C-1 0 -1 12 3 12C8 12 9 0 4 0M1 10L6 2',
  1: 'M0 4L4 0 4 12',
  2: 'M0 3C4 -4 12 0 0 12L8 11',
  3: 'M0 1L7 0 3 5C10 4 8 14 0 11',
  4: 'M4 0L0 8 8 7M6 4L6 12',
  5: 'M7 0L1 1 0 6C10 0 9 15 0 11',
  6: 'M6 0C-1 3 -1 13 4 12C10 10 6 3 1 7',
  7: 'M0 1L7 0 2 12M2 6L7 5',
  8: 'M4 5C-2 3 3 -2 6 1S0 6 0 9S6 13 7 10Q8 8 4 5',
  9: 'M6 5C-1 11 -2 1 3 0Q12 0 2 12',
  ':': 'M1 3v1M0 10v1',
  '’': 'M1 -1L0 2',
  '.': 'M0 11L.2 12',
}
const alike = { А: 'A', В: 'B', Е: 'E', К: 'K', Х: 'X', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T' }
const widths = { I: 4, ':': 5, Ш: 12, '.': 4, '’': 4, ' ': 8, Ж: 13, Ы: 12, Ю: 13, W: 12, Д: 12 }
const advance = c => widths[c] ?? 10

// A carbon copy preserves every wobble, including single dots and the
// gaps where the player lifted the chalk. Keep it beside the five cuts.
function drawing(g, line, copy) {
  g.save()
  g.translate(107, 173)
  g.scale(.68, .68)
  g.beginPath()
  let fresh = true
  for (const n of line) {
    if (n === -1) { fresh = true; continue }
    const x = n % 256, y = n >> 8
    if (fresh) g.moveTo(x - .01, y)
    g.lineTo(x, y)
    fresh = false
  }
  g.lineWidth = 6
  g.globalAlpha = .56
  g.strokeStyle = copy ? '#fff5cf' : '#184c55'
  g.stroke()
  g.globalAlpha = .98
  g.lineWidth = 3.6
  g.strokeStyle = copy ? '#114551' : '#97eee4'
  g.stroke()
  g.restore()
}

export function scribble(g, id, words, chalk, snow) {
  const [ink, accent] = id === 'knock' || id === 'hiss' || id === 'reply' ? ['#1d2027', '#872b20']
    : id === 'line' ? ['#c4b99c', '#db9164'] : ['#fff2cf', '#ffbd86']
  g.lineCap = g.lineJoin = 'round'
  function trace(d, colour, width) {
    const path = new Path2D(d)
    g.strokeStyle = colour
    g.lineWidth = width
    g.globalAlpha = .88
    g.stroke(path)
    g.save()
    g.translate(-.45 * width, .33 * width)
    g.rotate(-.012)
    g.lineWidth = width * .63
    g.globalAlpha = .45
    g.stroke(path)
    g.restore()
  }
  let seed = id.charCodeAt(0)
  const jitter = () => Math.sin(++seed * 37.2)
  words.toUpperCase().split('/').forEach((line, row) => {
    const length = [...line].reduce((n, c) => n + advance(c), 0)
    const size = Math.min(3, 251 / length)
    g.save()
    g.translate(162 - length * size / 2 + 6 * jitter(), 32 + row * 47)
    g.rotate(.024 * jitter())
    g.transform(size, 0, -.28, 2.34, 0, 0)
    for (const c of line) {
      if (c !== ' ') {
        g.save()
        g.translate(.24 * jitter(), .86 * jitter())
        g.rotate(.079 * jitter())
        g.scale(1, 1 + .067 * jitter())
        trace(letters[alike[c] ?? c], ink, 1.18 + .17 * jitter())
        g.restore()
      }
      g.translate(advance(c), 0)
    }
    if (row === 2) trace(`M${-length} 15q${length / 2} -1 ${length + 2} -1l${-length * .8} 2`, accent, .81)
    g.restore()
  })
  // Four cuts, then that same long slash, even where the count starts over.
  trace('M53 185l-2 26m11 -29l-1 31m9 -29l1 26m9 -30l-1 31M43 208l47 -21', ink, 2.4)
  if (id === 'knock') {
    trace('M133 210l68 -20c12 -19 43 -12 29 0q-9 9 -27 4l-67 20z', ink, 2.6)
    trace('M245 185l10 -8m-8 17l15 -4M246 201l9 6', accent, 3)
  } else if (id === 'seat') {
    trace('M147 188l95 -9q-8 14 0 23l-94 12q5 -12 -1 -26M177 187l1 7m1 5v8', ink, 2)
    trace('M201 190c-12 1 -11 13 0 11c10 -2 7 -13 -1 -11M221 188c-11 1 -11 13 0 11c9 -1 8 -14 -1 -11', accent, 3)
  } else if (id === 'line') {
    trace('M142 188c-17 1 -15 22 0 19c15 -4 10 -21 -1 -19M139 183v-6m-12 11l-7 -6m5 18l-9 3m14 3l-5 7m26 -27l6 -8M244 181c-34 8 -12 47 10 20q-19 1 -10 -20', ink, 2.4)
    trace('M156 197l12 -1c14 24 16 -23 6 -3s22 14 12 -1s-4 24 10 10s-9 -18 -2 -7q9 9 24 0', accent, 2)
  } else if (id === 'count') {
    trace('M121 198l22 -2 16 -11 1 23M180 198l29 -2 -9 -7m9 7 -9 8', ink, 2.4)
    trace('M229 181l-3 31M244 178l-4 32', accent, 3.7)
  } else if (id === 'hiss') {
    trace('M155 189l69 -5 2 25 -70 3zM161 192l55 -3M164 198v10m7 -10v9m7 -9v9m7 -10v10M210 196c-9 1 -7 11 0 9c8 -1 6 -11 0 -9M157 189l-24 -16', ink, 2.1)
    trace('M236 188q12 5 2 15m7 -22q19 13 1 28', accent, 2.6)
  } else if (id === 'reply' || id === 'witness' && chalk && !chalk.wiped) {
    if (chalk) drawing(g, chalk.line, id === 'reply')
    if (snow) {
      for (let i = 0; i < 48; i++) {
        const x = 111 + i * 3.5, y = 216 + jitter() * 4
        trace(`M${x} ${y}l1 0`, '#e2fff8', 1.7 + .7 * jitter())
      }
    }
  } else if (id === 'witness') {
    if (chalk?.wiped) {
      g.save()
      g.globalAlpha = .23
      g.strokeStyle = '#9cded3'
      for (let i = 0; i < 8; i++) {
        g.lineWidth = 3 + jitter() * 2
        g.stroke(new Path2D(`M${115 + jitter() * 18} ${181 + i * 5}q86 -14 ${135 + jitter() * 22} -4`))
      }
      g.restore()
    }
    trace('M139 198q41 -39 97 -4q-46 38 -97 4M177 185c-14 34 36 26 20 -3M185 188l1 14m4 -15l-1 15', ink, 2.4)
    trace('M157 181l-6 -8m24 4 -3 -6m23 5 3 -6m16 9 9 -7', accent, 2)
  } else if (id === 'june') {
    // The same nick in the four on every calendar leaf.
    for (const x of [116, 172, 228]) {
      g.save()
      g.translate(x, 183 + 3 * jitter())
      trace('M0 8l10 -8v28M26 0l-11 19h6m4 0h12M31 7l-2 23', ink, 2.8)
      g.restore()
    }
    trace('M106 206l113 -21m-109 5l98 17M223 194c5 -27 63 -21 50 8q-8 18 -48 11q-8 -2 -2 -23', accent, 2.1)
  }
}
