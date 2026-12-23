import { painter } from './hospital.js'
import { away } from './sheet.js'

const size = 1024
// Twelve metres of plaster from 1.2 m below the floor to 3 m above it, then the small pictures.
export const limeWide = 12, limeLow = -1.2, limeHigh = 3
export const tiles = {
  lime: [0, 0, 1024, 352], white: [0, 358, 150, 180], brown: [156, 358, 150, 180], dark: [312, 358, 150, 160], steel: [468, 358, 106, 230], red: [580, 358, 106, 230],
  plank: [692, 358, 106, 230], sheet: [804, 358, 214, 214], plinth: [390, 600, 630, 160], stone: [0, 600, 380, 414], rough: [390, 768, 240, 246],
}
// Corners of a picture, or of a part of it given as shares from its left and top.
export const part = ([x, y, w, h], a = 0, b = 1, top = 0, low = 1) => {
  const l = (x + 1 + a * (w - 2)) / size, r = (x + 1 + b * (w - 2)) / size
  const hi = 1 - (y + 1 + top * (h - 2)) / size, lo = 1 - (y + 1 + low * (h - 2)) / size
  return [l, lo, r, lo, r, hi, l, hi]
}

export function southRoadPaint(surface) {
  return away(surface, 'southRoadPaint')(size, size, c => {
    const { random, rect, blot } = painter(c, 1907)
    const within = ([x, y, w, h], draw) => {
      c.save()
      c.beginPath()
      c.rect(x, y, w, h)
      c.clip()
      draw(x, y, w, h)
      c.restore()
    }
    // Lime over plaster: soft clouds, rain streaks under the eaves, splashed dirt near the ground
    // and places where the coat has come away.
    within(tiles.lime, (x, y, w, h) => {
      rect(x, y, w, h, '#f1ece1')
      const wrap = (px, draw) => { for (const k of [-w, 0, w]) if (px + k > -160 && px + k < w + 160) draw(px + k) }
      for (let i = 0; i < 260; i++) {
        const px = random() * w, py = y + random() * h, rx = 14 + random() * 90, ry = 8 + random() * 34, tone = random() < .5 ? '#ffffff12' : '#8d7f6a14'
        wrap(px, u => blot(x + u, py, rx, ry, tone))
      }
      for (let i = 0; i < 150; i++) {
        const px = random() * w, long = 20 + random() * 120
        const g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, random() < .6 ? '#6f665738' : '#fffaf030')
        g.addColorStop(1, '#6f665700')
        rect(x + px, y, 1 + random() * 5, long, g)
      }
      for (let i = 0; i < 150; i++) {
        const px = random() * w, py = y + h - 100 - 34 * random() ** 2, r = 5 + random() * 24
        wrap(px, u => blot(x + u, py, r * 1.7, r * .55, '#5d554716'))
      }
      for (let i = 0; i < 9; i++) {
        const px = random() * w, py = y + (random() < .6 ? h - 130 - random() * 50 : 16 + random() * 150), r = 4 + random() * 10
        wrap(px, u => {
          for (let k = 0; k < 7; k++) blot(x + u + (random() - .5) * 2.4 * r, py + (random() - .5) * 1.4 * r, r * (.4 + .6 * random()), r * (.3 + .4 * random()), '#a59d8e')
          for (let k = 0; k < 4; k++) blot(x + u + (random() - .5) * 1.8 * r, py + (random() - .5) * r, r * .5, r * .3, '#8c8375a0')
        })
      }
      c.strokeStyle = '#6a605160'
      for (let i = 0; i < 20; i++) {
        let px = x + random() * w, py = y + random() * h * .6
        c.lineWidth = .7 + random() * .7
        c.beginPath()
        c.moveTo(px, py)
        for (let k = 0; k < 7; k++) c.lineTo(px += (random() - .5) * 15, py += 5 + random() * 14)
        c.stroke()
      }
    })
    within(tiles.plinth, (x, y, w, h) => {
      rect(x, y, w, h, '#a49c8d')
      for (let i = 0; i < 420; i++) blot(x + random() * w, y + random() * h, 3 + random() * 30, 2 + random() * 11, ['#7f786a30', '#c4bcab30', '#5c5a4c28', '#6d73502c'][i % 4])
      for (let i = 0; i < 1300; i++) rect(x + random() * w, y + random() * h, 1.4, 1.4, random() < .5 ? '#4d483f50' : '#d7d0c150')
    })
    const pane = (x, y, w, h) => {
      const g = c.createLinearGradient(0, y, 0, y + h)
      for (const [t, colour] of [[0, '#93a5ac'], [.4, '#56645f'], [1, '#2c332f']]) g.addColorStop(t, colour)
      rect(x, y, w, h, g)
      rect(x, y, w, 3, '#10161890')
      rect(x, y, 2, h, '#10161870')
    }
    // Two casements with a small pane above the bar in each, and a net curtain behind.
    for (const [name, frame, edge, curtain] of [['white', '#e9e8df', '#b9b5a8', .52], ['brown', '#6f4634', '#4c3025', .4]]) {
      const [x, y, w, h] = tiles[name]
      rect(x, y, w, h, edge)
      rect(x + 3, y + 3, w - 6, h - 6, frame)
      for (const k of [0, 1]) {
        const l = x + 11 + k * (w / 2 - 6), wide = w / 2 - 17
        pane(l, y + 11, wide, h * .25)
        pane(l, y + 11 + h * .25 + 8, wide, h * .75 - 31)
        for (let i = 0; i < 9; i++) rect(l + i * wide / 9, y + 19 + h * .25, wide / 9 * (.4 + .5 * random()), (h * .75 - 31) * curtain, '#e6e2d44a')
      }
      for (let i = 0; i < 40; i++) rect(x + random() * w, y + random() * h, 1 + random() * 2, 3 + random() * 14, name === 'white' ? '#8b84741e' : '#d9c3a51e')
    }
    {
      const [x, y, w, h] = tiles.dark
      rect(x, y, w, h, '#1e201d')
      for (let i = 0; i < 14; i++) blot(x + random() * w, y + random() * h, 10 + random() * 22, 6 + random() * 24, '#3a3f3760')
      for (const [a, b, m, n] of [[0, 0, w, 8], [0, 0, 8, h], [w - 8, 0, 8, h], [0, h - 8, w, 8], [w / 2 - 3, 0, 6, h]]) rect(x + a, y + b, m, n, '#8b8272')
    }
    {
      const [x, y, w, h] = tiles.steel
      rect(x, y, w, h, '#4d3b33')
      rect(x + 5, y + 5, w - 10, h - 10, '#6d5648')
      for (const v of [.08, .54]) { rect(x + 16, y + h * v, w - 32, h * .37, '#5f4a3e'); rect(x + 16, y + h * v, w - 32, 2, '#8a7263') }
      rect(x + w - 24, y + h * .5, 9, 22, '#c1bbae')
    }
    for (const [name, wood, gap] of [['red', '#96453a', '#5d2720'], ['plank', '#81715d', '#4b4034']]) {
      const [x, y, w, h] = tiles[name]
      rect(x, y, w, h, gap)
      for (let i = 0; i < 6; i++) {
        rect(x + 4 + i * (w - 8) / 6, y + 4, (w - 8) / 6 - 2, h - 4, wood)
        for (let k = 0; k < 16; k++) rect(x + 4 + (i + random()) * (w - 8) / 6 - 1, y + random() * h, 1, 12 + random() * 50, random() < .5 ? '#2a1d1630' : '#f4dfc424')
      }
      for (const v of [.14, .8]) rect(x + 4, y + h * v, w - 8, 14, gap + '90')
      rect(x + w - 22, y + h * .5, 6, 26, '#2c2a27')
    }
    // One sheet of profiled steel, two metres wide with ten ribs. Fences tint it.
    {
      const [x, y, w, h] = tiles.sheet, rib = w / 10
      for (let i = 0; i < 10; i++) {
        const g = c.createLinearGradient(x + i * rib, 0, x + (i + 1) * rib, 0)
        for (const [t, tone] of [[0, '#8d8d8d'], [.12, '#ffffff'], [.3, '#e4e4e4'], [.62, '#dadada'], [.74, '#8b8b8b'], [.9, '#a4a4a4'], [1, '#8d8d8d']]) g.addColorStop(t, tone)
        rect(x + i * rib, y, rib + 1, h, g)
      }
      for (let i = 0; i < 30; i++) rect(x + random() * w, y + h - random() * 40, 2 + random() * 8, 20, '#6b583e24')
    }
    // Red granite of the quarry, dressed for the letters and rough at the back.
    const flecks = (x, y, w, h, n) => {
      const colours = ['#3b3331', '#5b443d', '#dcc6b8', '#f0ddcd', '#8f5a4c', '#a86d5a', '#c98a74', '#b6978a']
      for (let i = 0; i < n; i++) {
        const r = .8 + 2.5 * random() ** 2.4
        blot(x + random() * w, y + random() * h, r * (1 + .5 * random()), r * .8, colours[Math.floor(8 * random())])
      }
    }
    within(tiles.stone, (x, y, w, h) => {
      rect(x, y, w, h, '#96736a')
      flecks(x, y, w, h, 9000)
      rect(x, y, w, h, '#885f5684')
      c.font = 'bold 62px Georgia, "Times New Roman", serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      const fit = Math.min(1, w * .87 / c.measureText('КУЗНЕЧНОЕ').width)
      c.translate(x + w / 2, y + h * .38)
      c.scale(fit, 1.16)
      // Cut letters: a dark hollow with light on its lower lip.
      c.fillStyle = '#f0d9c8b0'
      c.fillText('КУЗНЕЧНОЕ', 1.6, 1.8)
      c.fillStyle = '#2c211e'
      c.fillText('КУЗНЕЧНОЕ', 0, 0)
    })
    within(tiles.rough, (x, y, w, h) => {
      rect(x, y, w, h, '#93685a')
      flecks(x, y, w, h, 3600)
      for (let i = 0; i < 40; i++) blot(x + random() * w, y + random() * h, 8 + random() * 30, 5 + random() * 14, random() < .5 ? '#3f2f2a30' : '#eacfbf26')
      for (let i = 0; i < 16; i++) blot(x + random() * w, y + random() * h, 4 + random() * 9, 3 + random() * 7, '#8d9a6a50')
    })
  })
}
