import { away } from './sheet.js'

// The brick and the concrete of the old water tower. Workers paint both while the town is built.
export const numbers = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const towerBricks = (surface) => away(surface, 'towerBricks')(1024, 1024, bricks)
export const towerBoards = (surface) => away(surface, 'towerBoards')(1024, 512, boards)

// Old brick in every shade from burnt to salty, short and long ones mixed, in deep dark joints.
function bricks(c, w, h) {
  const rand = numbers(1958), courses = 28, half = w / 16, b = h / courses
  c.fillStyle = '#686050'
  c.fillRect(0, 0, w, h)
  const burnt = [[172, 114, 86], [184, 130, 100], [160, 102, 82], [180, 116, 80], [146, 94, 76], [190, 152, 126], [166, 108, 90], [134, 96, 78], [198, 176, 154], [114, 80, 66], [168, 156, 138]]
  return (function* () {
    for (let i = 0; i < 2600; i++) { c.fillStyle = rand() < .5 ? 'rgba(28,24,18,.3)' : 'rgba(150,142,122,.3)'; c.fillRect(w * rand(), h * rand(), 3 + 9 * rand(), 1 + 3 * rand()) }
    for (let j = 0; j < courses; j++) {
      for (let i = 0; i < 16;) {
        // Any two halves may be one long brick.
        const long = i < 15 && rand() < .17 ? 2 : 1
        const [r, g, u] = burnt[Math.floor(rand() ** 1.35 * burnt.length)], k = .78 + .36 * rand()
        const x = (i + (j % 2) / 2) * half + 2 + 3 * rand(), y = j * b + 2 + 2.4 * rand(), bw = long * half - 6 - 5 * rand(), bh = b - 7.5 - 4 * rand()
        i += long
        const worn = Array.from({ length: 8 }, () => 3.4 * rand()), chip = rand(), at0 = rand(), at1 = rand(), size = rand()
        for (const at of x + bw > w ? [x, x - w] : [x]) {
          const shape = () => {
            c.beginPath()
            c.moveTo(at + 2 + worn[0], y + worn[1] / 2); c.lineTo(at + bw - 2 - worn[2], y + worn[3] / 2)
            c.lineTo(at + bw - worn[4] / 2, y + 3); c.lineTo(at + bw - worn[5] / 2, y + bh - 3 - worn[5])
            c.lineTo(at + bw - 3 - worn[6], y + bh - worn[6] / 2); c.lineTo(at + 2 + worn[7], y + bh - worn[7] / 2)
            c.lineTo(at + worn[4] / 2, y + bh - 4); c.lineTo(at + worn[2] / 2, y + 3)
            c.closePath()
          }
          c.fillStyle = 'rgba(24,18,14,.6)'
          c.save(); c.translate(1, 3); shape(); c.fill(); c.restore()
          const tone = c.createLinearGradient(0, y, 0, y + bh)
          tone.addColorStop(0, `rgb(${r * k * 1.08 | 0},${g * k * 1.08 | 0},${u * k * 1.08 | 0})`)
          tone.addColorStop(1, `rgb(${r * k * .84 | 0},${g * k * .82 | 0},${u * k * .8 | 0})`)
          c.fillStyle = tone
          shape(); c.fill()
          // Frost has split the faces of some, and mortar was smeared over others.
          if (chip < .4) {
            c.fillStyle = chip < .15 ? 'rgba(62,36,28,.5)' : chip < .27 ? 'rgba(206,190,164,.42)' : 'rgba(104,96,78,.5)'
            c.beginPath(); c.ellipse(at + bw * at0, y + bh * at1, bw * (.1 + .25 * size), bh * (.14 + .24 * size), 0, 0, 6.3); c.fill()
          }
        }
      }
      if (j % 4 === 3) yield
    }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = rand() < .6 ? 'rgba(30,20,14,.2)' : 'rgba(236,216,192,.13)'
      c.fillRect(rand() * w, rand() * h, 1 + 3 * rand(), 1 + 2 * rand())
    }
    for (let i = 0; i < 90; i++) {
      c.fillStyle = rand() < .6 ? 'rgba(46,42,30,.07)' : 'rgba(214,200,176,.06)'
      c.beginPath(); c.ellipse(w * (.1 + .8 * rand()), h * (.1 + .8 * rand()), 20 + 70 * rand(), 14 + 50 * rand(), 3 * rand(), 0, 6.3); c.fill()
    }
  })()
}
// Rough boards held the wet concrete and left their grain in it.
function boards(c, w, h) {
  const rand = numbers(1961), rows = 8
  return (function* () {
    for (let j = 0; j < rows; j++) {
      const y = j * h / rows, high = h / rows
      for (let x = -w * rand(); x < w;) {
        const long = w * (.4 + .5 * rand()), k = 146 + 20 * rand()
        c.fillStyle = `rgb(${k | 0},${k * .965 | 0},${k * .89 | 0})`
        c.fillRect(x, y, long, high)
        for (let i = 0; i < 13; i++) {
          c.strokeStyle = rand() < .6 ? 'rgba(52,46,36,.1)' : 'rgba(232,228,214,.09)'
          c.lineWidth = .8 + 1.6 * rand()
          const v = y + high * rand(), bend = 1.6 * (rand() - .5)
          c.beginPath(); c.moveTo(x, v); c.bezierCurveTo(x + long * .3, v + bend, x + long * .6, v - bend, x + long, v); c.stroke()
        }
        c.fillStyle = 'rgba(40,35,28,.3)'
        c.fillRect(x + long - 2, y, 2, high)
        x += long
      }
      c.fillStyle = 'rgba(38,34,28,.28)'
      c.fillRect(0, y + high - 2, w, 2)
      c.fillStyle = 'rgba(236,232,218,.2)'
      c.fillRect(0, y, w, 1.6)
      yield
    }
    for (let i = 0; i < 16; i++) {
      c.fillStyle = rand() < .7 ? 'rgba(38,37,26,.05)' : 'rgba(226,222,206,.04)'
      c.fillRect(w * rand(), 0, 3 + 40 * rand() ** 2, h)
    }
    for (let i = 0; i < 2600; i++) { c.fillStyle = rand() < .7 ? 'rgba(32,29,23,.3)' : 'rgba(240,236,224,.2)'; c.fillRect(w * rand(), h * rand(), 1 + 2 * rand(), 1 + 1.6 * rand()) }
  })()
}
