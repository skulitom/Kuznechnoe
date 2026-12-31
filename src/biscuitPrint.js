import { pen } from './classicPen.js'

// Illustrate the biscuit that is actually in each carton. Coordinates are
// relative to a 200 × 129 drawing, scaled into the existing atlas cell.
function shortbread({ rect, oval, lin }, milk) {
  rect(-34, -22, 68, 49, '#9b481e')
  rect(-34, -24, 68, 46, '#bf7a32')
  rect(-32, -22, 64, 42, lin(-31, -22, 29, 20, '#ffdb8d', milk ? '#e9bd73' : '#dfaa58', '#ce7c2e'))
  rect(-29, -19, 58, 36, null, '#efbb61', 2)
  rect(-27, -17, 54, 33, null, '#ac631f', 1)
  if (!milk) {
    oval(0, 0, 21, 14, null, 0, '#aa641f', 2)
    oval(0, -1, 21, 14, null, 0, '#ffe09a', 1)
  }
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    if (!milk && (i + j) % 2) continue
    const x = i * (milk ? 9 : 7), y = j * (milk ? 9 : 7)
    oval(x, y + .8, 1.5, 1.5, '#fdd882')
    oval(x, y, 1.5, 1.5, '#86400c')
  }
}

function layers({ waffle, rect, path }) {
  for (let i = 0; i < 6; i++) rect(-37, 13 + i * 2.4, 74, 2.5, i % 2 ? '#efd196' : '#69351f')
  waffle(-37, -15, 74, 30, 8)
  path('M-37 15 H37 V-15', null, '#ffdfa0', 1.3)
}

function roundBiscuit({ oval, say, rad }, key, sandwich) {
  const tea = key === 'tea', cream = key === 'oreoMilk' ? 11 : 5
  const edge = sandwich ? '#1e1010' : tea ? '#a65e21' : '#432015'
  const top = sandwich ? '#533332' : tea ? '#ffe093' : '#a2623f'
  if (sandwich) {
    oval(0, cream + 7, 35, 23, edge)
    oval(0, cream + 1, 34, 23, '#fff9ed')
    oval(0, 1, 34, 23, '#fff9ed')
  }
  oval(0, 2, 35, 23, edge)
  oval(0, -4, 35, 23, rad(-6, -6, 48, top, edge), 0, edge, 1)
  oval(0, -4, 28, 17, null, 0, top, 1)
  for (let j = 0; j < 24; j++) {
    const a = Math.PI * j / 12
    oval(31 * Math.cos(a), -4 + 20 * Math.sin(a), 1.5, 1.3, top)
  }
  if (sandwich) say('OREO', 0, 1, 13, '#9d7862', { width: 47, edge, weight: 1.8 })
  else for (let i = 0; i < 8; i++) {
    const a = Math.PI * i / 4
    oval(13 * Math.cos(a), -4 + 8 * Math.sin(a), 5, 2.5, top, a)
  }
}

function pie({ oval, path, lin }, key) {
  const banana = key === 'banana'
  const edge = banana ? '#ad5913' : key === 'cocoa' ? '#27120f' : '#3d1a10'
  const gloss = banana ? '#ffe58c' : key === 'cocoa' ? '#6a3d30' : '#a3603b'
  oval(0, 13, 37, 20, edge)
  oval(0, 8, 37, 20, lin(-35, 0, 35, 0, edge, gloss, edge))
  oval(0, 1, 36, 19, edge)
  oval(0, -3, 37, 20, lin(-37, -5, 36, 0, edge, gloss, edge))
  oval(0, -10, 36, 19, lin(-10, -32, 14, 6, gloss, edge))
  path('M-29 -15 Q-19 -26 8 -24', null, '#ffffff73', 1.8)
}

export function biscuitFace(c, key, name, flavour, color) {
  c.save()
  c.scale(1, 260 / 129)
  const t = pen(c, 129), { rect, oval, path, lin, say, at, gold } = t
  const cream = '#fff7df', glazed = name === 'Choco·Pie', sandwich = name === 'OREO'
  const base = key === 'tea' ? '#23735e' : color
  rect(0, 0, 200, 129, lin(16, 0, 163, 130, base, base, '#ffe2ad'))
  path('M0 84 Q55 114 127 44 Q160 10 200 10 V129 H0 Z', sandwich ? '#dff6ff' : '#fff3d2')
  if (glazed) {
    say('ORION', 58, 22, 11, cream)
    say(name, 55, 59, 31, 'white', { font: 'serif', width: 96, edge: '#84222c', weight: 2 })
  } else if (sandwich) {
    at(59, 50, -.13, () => {
      say(name, 0, 9, 37, 'white', { font: 'black', width: 94, edge: '#5dbbee', weight: 10 })
      say(name, 0, 9, 37, 'white', { font: 'black', width: 94, edge: '#0e2b72', weight: 4 })
    })
  } else {
    oval(60, 47, 52, 27, cream, -.05, gold, 2)
    say(name, 60, 54, 23, '#981825', { font: 'script', width: 94, tilt: -.05 })
  }
  rect(6, 79, 104, 19, sandwich ? '#0e387d' : '#77211a')
  say(flavour, 58, 93, 12, cream, { width: 94 })
  for (const i of [0, 1]) {
    const x = 148 + i * 7, y = 39 + i * 43
    oval(x, y + 10, 39, 24, '#34181139', -.14)
    at(x, y, i ? .19 : -.28, () => {
      if (glazed) pie(t, key)
      else if (key === 'wafers') layers(t)
      else if (key === 'jubilee' || key === 'vanilla') shortbread(t, key === 'vanilla')
      else roundBiscuit(t, key, sandwich)
    })
  }
  rect(2, 3, 196, 123, null, '#fff6', .9)
  c.restore()
}
